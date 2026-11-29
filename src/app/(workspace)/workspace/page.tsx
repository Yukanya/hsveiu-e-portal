'use client';

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { DEMO_STUDENT_PROFILE, useRole } from '@/context/role-context';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { OverviewAndCertsModules } from '@/components/workspace/modules/overview-certs-modules';
import {
  OperationsAndMeetingsModules,
  VOTE_OPTION_LABELS,
} from '@/components/workspace/modules/ops-meetings-modules';
import {
  PLAN_STAGE_LABELS,
  Sv5tAndDocumentsModules,
} from '@/components/workspace/modules/sv5t-docs-modules';
import {
  BRANCH_UNITS,
  EVENT_ITEMS,
  NEWS_POSTS,
  OFFICE_206_ASSETS,
  OFFICIAL_DOCUMENTS,
  PLAN_SUBMISSIONS,
  STAFF_MEMBERS,
} from '@/data/mock-data';
import { escapeCsvCell } from '@/lib/domain-utils';
import {
  appendDynamicIssuedCerts,
  buildMergedSv5tCandidates,
  clearWorkspaceStoredState,
  getNextAvailableDecisionSeq,
  getServerEmptySnapshot,
  getStorageSnapshot,
  getWorkspaceStoredState,
  ISSUED_CERTS_KEY,
  mergeDynamicCertificatesRaw,
  PORTAL_STATE_KEY,
  PortalPersonaState,
  saveWorkspaceStoredState,
  subscribeStorageSync,
  Sv5tCandidateRecord,
  syncSv5tStageToPortal,
  VoiceTicketRecord,
  WORKSPACE_STATE_KEY,
  WorkspaceStoredState,
} from '@/lib/portal-storage';
import {
  WORKSPACE_MODULE_GROUPS,
  WORKSPACE_MODULES,
  WorkspaceModuleId,
} from '@/lib/workspace-config';
import type {
  FacultyCode,
  IssuedCertificateRecord,
  PlanSubmissionItem,
  StaffMember,
} from '@/types';
import { ArrowRight, Lock, RotateCcw } from 'lucide-react';

const DEFAULT_WORKSPACE_STATE: WorkspaceStoredState = {
  eventOverrides: {},
  candidateStages: {},
  planStages: {},
  assetOverrides: {},
  nextDecisionSeq: 36,
  votesByPersona: {},
};

type WorkspaceConfirmState =
  | {
      type: 'issue_decision';
      eventId: string;
      title: string;
      baseVolunteerDays: number;
      isUnionWorkMultiplierEligible: boolean;
    }
  | {
      type: 'sv5t_stage3';
      candId: string;
      fullName: string;
    }
  | {
      type: 'plan_btk';
      plan: PlanSubmissionItem;
    }
  | {
      type: 'unlock_vote';
    }
  | {
      type: 'reset_workspace';
    }
  | null;

function subscribeToHash(callback: () => void) {
  window.addEventListener('hashchange', callback);
  window.addEventListener('popstate', callback);
  return () => {
    window.removeEventListener('hashchange', callback);
    window.removeEventListener('popstate', callback);
  };
}

function getHashSnapshot(): string {
  return window.location.hash.replace(/^#/, '');
}

function isValidWorkspaceModule(val: string | null): val is WorkspaceModuleId {
  return Boolean(val && WORKSPACE_MODULES.some((m) => m.id === val));
}

interface DecisionRecipientEntry {
  member: StaffMember;
  multiplier: 1 | 2 | 3;
  roleTitle: string;
}

/**
 * Tuyển chọn danh sách nhận Quyết định QĐ 28/QĐ-HSV:
 * 1. Tách người ký Quyết định (không tự ký cấp GCN cho chính mình)
 * 2. Gán cố định vai trò Trưởng BTC (×3), Thành viên BTC (×2), Hội viên tham gia (×1) TRƯỚC
 * 3. Sắp xếp tăng dần theo MSSV 10 chữ số để đánh STT Phụ lục 1 chuẩn xác
 */
function buildDecisionRecipients(
  currentPersona: StaffMember,
  isUnionWorkMultiplierEligible: boolean
): DecisionRecipientEntry[] {
  const staffPool = STAFF_MEMBERS.filter(
    (m) => m.id !== currentPersona.id && /^\d{10}$/.test(m.studentId)
  );
  const candidates: StaffMember[] = [];
  const seen = new Set<string>();

  // Gắn 02 nhân sự Ban Tổ chức đầu tiên và kèm Hội viên mẫu để kiểm thử đối chiếu ngay trên /portal
  for (const m of staffPool) {
    if (!seen.has(m.studentId)) {
      seen.add(m.studentId);
      candidates.push(m);
    }
    if (candidates.length >= 3) break;
  }

  if (
    currentPersona.id !== DEMO_STUDENT_PROFILE.id &&
    !seen.has(DEMO_STUDENT_PROFILE.studentId)
  ) {
    seen.add(DEMO_STUDENT_PROFILE.studentId);
    candidates.push(DEMO_STUDENT_PROFILE);
  } else {
    for (const m of staffPool) {
      if (!seen.has(m.studentId)) {
        seen.add(m.studentId);
        candidates.push(m);
        break;
      }
    }
  }

  const withAssignedRoles: DecisionRecipientEntry[] = candidates
    .slice(0, 4)
    .map((member, roleOrderIdx) => {
      if (!isUnionWorkMultiplierEligible) {
        return {
          member,
          multiplier: 1,
          roleTitle: 'Sinh viên / Hội viên tham gia',
        };
      }
      if (roleOrderIdx === 0) {
        return {
          member,
          multiplier: 3,
          roleTitle: 'Trưởng Ban Tổ chức',
        };
      }
      if (roleOrderIdx === 1) {
        return {
          member,
          multiplier: 2,
          roleTitle: 'Thành viên Ban Tổ chức',
        };
      }
      return {
        member,
        multiplier: 1,
        roleTitle: 'Hội viên / Cộng tác viên tham gia',
      };
    });

  return withAssignedRoles.sort((a, b) =>
    a.member.studentId.localeCompare(b.member.studentId)
  );
}

function WorkspaceContent({
  initialModule,
}: {
  initialModule: WorkspaceModuleId;
}) {
  const {
    currentPersona,
    activePosition,
    setPersonaById,
    isDemoPersonaEnabled,
  } = useRole();

  const [moduleSelection, setModuleSelection] = useState<{
    base: WorkspaceModuleId;
    value: WorkspaceModuleId;
  }>({ base: initialModule, value: initialModule });
  const activeModule =
    moduleSelection.base === initialModule
      ? moduleSelection.value
      : initialModule;

  const [actionToast, setActionToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const contentTopRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // State bộ lọc & tìm kiếm theo phân hệ
  const [showPhuLuc1Table, setShowPhuLuc1Table] = useState(false);
  const [certSearch, setCertSearch] = useState('');
  const [sv5tSearch, setSv5tSearch] = useState('');
  const [onlyTop10Sv5t, setOnlyTop10Sv5t] = useState(false);
  const [branchFacultyFilter, setBranchFacultyFilter] = useState<
    'ALL' | FacultyCode
  >('ALL');
  const [branchSearch, setBranchSearch] = useState('');
  const [docSearch, setDocSearch] = useState('');
  const [cmsSearch, setCmsSearch] = useState('');
  const [confirmState, setConfirmState] = useState<WorkspaceConfirmState>(null);

  // Đồng bộ dữ liệu bền vững qua useSyncExternalStore
  const workspaceRaw = useSyncExternalStore(
    subscribeStorageSync,
    () => getStorageSnapshot(WORKSPACE_STATE_KEY),
    getServerEmptySnapshot
  );
  const issuedCertsRaw = useSyncExternalStore(
    subscribeStorageSync,
    () => getStorageSnapshot(ISSUED_CERTS_KEY),
    getServerEmptySnapshot
  );
  const portalRaw = useSyncExternalStore(
    subscribeStorageSync,
    () => getStorageSnapshot(PORTAL_STATE_KEY),
    getServerEmptySnapshot
  );

  const storedWorkspace = useMemo<WorkspaceStoredState>(() => {
    if (!workspaceRaw) return DEFAULT_WORKSPACE_STATE;
    try {
      const saved = JSON.parse(workspaceRaw) as Partial<WorkspaceStoredState>;
      return {
        ...DEFAULT_WORKSPACE_STATE,
        ...saved,
        eventOverrides: saved.eventOverrides || {},
        candidateStages: saved.candidateStages || {},
        planStages: saved.planStages || {},
        assetOverrides: saved.assetOverrides || {},
        votesByPersona: saved.votesByPersona || {},
        nextDecisionSeq: saved.nextDecisionSeq || 35,
      };
    } catch {
      return DEFAULT_WORKSPACE_STATE;
    }
  }, [workspaceRaw]);

  const allIssuedCerts = useMemo<IssuedCertificateRecord[]>(
    () => mergeDynamicCertificatesRaw(issuedCertsRaw),
    [issuedCertsRaw]
  );

  const sortedPhuLuc1Certs = useMemo(
    () =>
      [...allIssuedCerts].sort((a, b) =>
        a.studentId.localeCompare(b.studentId)
      ),
    [allIssuedCerts]
  );

  const canViewFeedbackBox =
    activePosition.roleLevel >= 6 ||
    currentPersona.bktRole !== 'Không' ||
    currentPersona.internalDeptCode === 'BAN-TGPT';

  const submittedVoiceTickets = useMemo(() => {
    if (!portalRaw || !canViewFeedbackBox) return [];
    try {
      const portalMap = JSON.parse(
        portalRaw
      ) as Record<string, PortalPersonaState>;
      const items: (VoiceTicketRecord & { personaKey: string })[] = [];
      for (const [personaKey, pState] of Object.entries(portalMap)) {
        if (pState && Array.isArray(pState.voiceTickets)) {
          for (const ticket of pState.voiceTickets) {
            const allowBkt =
              activePosition.roleLevel >= 6 ||
              currentPersona.bktRole !== 'Không';
            const allowTgpt =
              activePosition.roleLevel >= 6 ||
              currentPersona.internalDeptCode === 'BAN-TGPT';
            if (
              (ticket.recipient === 'BKT' && allowBkt) ||
              (ticket.recipient === 'BAN_TGPT' && allowTgpt)
            ) {
              items.push({ ...ticket, personaKey });
            }
          }
        }
      }
      return items.reverse();
    } catch {
      return [];
    }
  }, [
    portalRaw,
    canViewFeedbackBox,
    activePosition.roleLevel,
    currentPersona.bktRole,
    currentPersona.internalDeptCode,
  ]);

  const eventsState = useMemo(
    () =>
      EVENT_ITEMS.map((ev) => {
        const override = storedWorkspace.eventOverrides[ev.id];
        return override ? { ...ev, ...override } : ev;
      }),
    [storedWorkspace.eventOverrides]
  );

  const candidatesState = useMemo(
    () => buildMergedSv5tCandidates(portalRaw, storedWorkspace.candidateStages),
    [portalRaw, storedWorkspace.candidateStages]
  );

  const plansState = useMemo(
    () =>
      PLAN_SUBMISSIONS.map((plan) => {
        const stage = storedWorkspace.planStages[plan.id];
        return stage ? { ...plan, stage } : plan;
      }),
    [storedWorkspace.planStages]
  );

  const assetsState = useMemo(
    () =>
      OFFICE_206_ASSETS.map((ast) => {
        const override = storedWorkspace.assetOverrides[ast.id];
        return override ? { ...ast, ...override } : ast;
      }),
    [storedWorkspace.assetOverrides]
  );

  const nextDecisionSeq = useMemo(
    () =>
      getNextAvailableDecisionSeq(
        storedWorkspace.nextDecisionSeq,
        allIssuedCerts
      ),
    [storedWorkspace.nextDecisionSeq, allIssuedCerts]
  );

  const isBchVoter =
    currentPersona.bchRole !== 'Không' && activePosition.roleLevel >= 5;
  const myVote = isBchVoter
    ? storedWorkspace.votesByPersona[currentPersona.id]?.['res-q4-2026'] ?? null
    : null;

  const bchVoteTally = useMemo(() => {
    const bchMembers = STAFF_MEMBERS.filter((m) => m.bchRole !== 'Không');
    let approve = 0;
    let reject = 0;
    let abstain = 0;
    for (const member of bchMembers) {
      const explicitVote =
        storedWorkspace.votesByPersona[member.id]?.['res-q4-2026'];
      if (explicitVote === 'APPROVE') approve += 1;
      else if (explicitVote === 'REJECT') reject += 1;
      else if (explicitVote === 'ABSTAIN') abstain += 1;
      else if (member.id !== currentPersona.id) {
        // Các Ủy viên BCH khác đã biểu quyết trước trong phiên họp Quý IV/2026
        approve += 1;
      }
    }
    return { total: bchMembers.length, approve, reject, abstain };
  }, [storedWorkspace.votesByPersona, currentPersona.id]);

  const triggerToast = useCallback((msg: string) => {
    setActionToast(msg);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setActionToast(null);
      toastTimerRef.current = null;
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Phím tắt Cmd/Ctrl + K để trỏ nhanh vào ô tìm kiếm của phân hệ hiện tại
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (searchInputRef.current) {
          e.preventDefault();
          searchInputRef.current.focus();
          searchInputRef.current.select();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const updateWorkspaceState = useCallback(
    (updater: (prev: WorkspaceStoredState) => WorkspaceStoredState) => {
      const current = getWorkspaceStoredState()
        ? {
            ...DEFAULT_WORKSPACE_STATE,
            ...getWorkspaceStoredState(),
          }
        : DEFAULT_WORKSPACE_STATE;
      const next = updater(current);
      saveWorkspaceStoredState(next);
    },
    []
  );

  const selectModule = useCallback(
    (id: WorkspaceModuleId, scrollMobile = false) => {
      setModuleSelection({ base: initialModule, value: id });
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', '/workspace?module=' + id);
      }
      if (
        scrollMobile &&
        typeof window !== 'undefined' &&
        window.innerWidth < 1024
      ) {
        contentTopRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }
    },
    [initialModule]
  );

  const handleApprove3DaysPrior = (eventId: string, title: string) => {
    if (activePosition.roleLevel < 4) return;
    updateWorkspaceState((prev) => ({
      ...prev,
      eventOverrides: {
        ...prev.eventOverrides,
        [eventId]: {
          ...prev.eventOverrides[eventId],
          preApprovalStatus: 'approved_3days_prior',
          certWorkflowStatus:
            eventsState.find((e) => e.id === eventId)?.certWorkflowStatus ??
            'upcoming',
        },
      },
    }));
    triggerToast(
      `Đã thẩm định và duyệt chủ trương Ngày tình nguyện trước 03 ngày: "${title}".`
    );
  };

  const executeIssueDecisionAndCerts = (target: {
    eventId: string;
    title: string;
    baseVolunteerDays: number;
    isUnionWorkMultiplierEligible: boolean;
  }) => {
    if (activePosition.roleLevel < 6) return;
    const seq = nextDecisionSeq;
    const decisionNumber = `${seq}/QĐ-HSV`;
    const now = new Date();
    const decisionDate = `${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1
    ).padStart(2, '0')}/${now.getFullYear()}`;

    const recipients = buildDecisionRecipients(
      currentPersona,
      target.isUnionWorkMultiplierEligible
    );
    const newCerts: IssuedCertificateRecord[] = recipients.map(
      ({ member, multiplier, roleTitle }, idx) => ({
        id: `dyn-cert-${seq}-${idx + 1}`,
        certSerialNumber: idx + 1,
        certCode: `${seq}-${String(idx + 1).padStart(3, '0')}/GCN-HSV`,
        decisionNumber,
        decisionDate,
        headerMode: 'HOI_SINH_VIEN',
        studentId: member.studentId,
        fullName: member.fullName,
        email: member.email,
        unitName: member.positions[0]?.unitName || 'Hội Sinh viên EIU',
        eventId: target.eventId,
        eventTitle: target.title,
        roleTitle,
        multiplierApplied: multiplier,
        volunteerDays: Number(
          (target.baseVolunteerDays * multiplier).toFixed(1)
        ),
        evidenceNote: `Phê duyệt trực tuyến theo Quy trình 07 ngày QĐ 28/QĐ-HSV trên E-Office (${decisionNumber})`,
        signerName: currentPersona.fullName,
        signerTitle: activePosition.positionTitle,
      })
    );

    appendDynamicIssuedCerts(newCerts);
    updateWorkspaceState((prev) => ({
      ...prev,
      nextDecisionSeq: seq + 1,
      eventOverrides: {
        ...prev.eventOverrides,
        [target.eventId]: {
          ...prev.eventOverrides[target.eventId],
          preApprovalStatus:
            eventsState.find((e) => e.id === target.eventId)
              ?.preApprovalStatus ?? 'approved_3days_prior',
          certWorkflowStatus: 'decision_issued',
          decisionNumber,
          slaDaysRemaining: 0,
        },
      },
    }));

    triggerToast(
      `Đã ký Quyết định ${decisionNumber} và cấp ${newCerts.length} mã E-Certificate cho "${target.title}".`
    );
  };

  const executeAdvanceSv5tStage = (
    candId: string,
    fullName: string,
    nextStage: 2 | 3
  ) => {
    const matchedCand = candidatesState.find((c) => c.id === candId);
    updateWorkspaceState((prev) => ({
      ...prev,
      candidateStages: {
        ...prev.candidateStages,
        [candId]: nextStage,
      },
    }));
    syncSv5tStageToPortal(matchedCand?.fromPortalPersonaId, nextStage);
    triggerToast(
      `Đã phê duyệt hồ sơ Sinh viên 5 Tốt của ${fullName} lên Cấp ${nextStage}/3.`
    );
  };

  const handleRequestSv5tAdvance = (cand: Sv5tCandidateRecord) => {
    if (cand.reviewStage >= 3) return;
    if (cand.reviewStage === 1) {
      if (activePosition.roleLevel < 4) return;
      executeAdvanceSv5tStage(cand.id, cand.fullName, 2);
      return;
    }
    if (activePosition.roleLevel < 6) return;
    setConfirmState({
      type: 'sv5t_stage3',
      candId: cand.id,
      fullName: cand.fullName,
    });
  };

  const executeAdvancePlanStage = (
    plan: PlanSubmissionItem,
    nextStage: PlanSubmissionItem['stage']
  ) => {
    updateWorkspaceState((prev) => ({
      ...prev,
      planStages: {
        ...prev.planStages,
        [plan.id]: nextStage,
      },
    }));
    triggerToast(
      `Đã chuyển kế hoạch ${plan.planCode} sang: ${PLAN_STAGE_LABELS[nextStage].label}.`
    );
  };

  const handleRequestPlanAdvance = (plan: PlanSubmissionItem) => {
    if (plan.stage === 'btk_approved') return;
    if (plan.stage === 'office_format_checked') {
      if (activePosition.roleLevel < 6) return;
      setConfirmState({ type: 'plan_btk', plan });
      return;
    }
    if (activePosition.roleLevel < 4) return;
    const nextStage: PlanSubmissionItem['stage'] =
      plan.stage === 'unit_submitted'
        ? 'cluster_reviewed'
        : 'office_format_checked';
    executeAdvancePlanStage(plan, nextStage);
  };

  const handleToggleAssetReturn = (assetId: string, name: string) => {
    if (activePosition.roleLevel < 3) return;
    const ast = assetsState.find((a) => a.id === assetId);
    if (!ast) return;
    updateWorkspaceState((prev) => ({
      ...prev,
      assetOverrides: {
        ...prev.assetOverrides,
        [assetId]:
          ast.status === 'borrowed'
            ? {
                status: 'available',
                availableQty: ast.totalQty,
                borrowerUnit: undefined,
                borrowerName: undefined,
                dueDate: undefined,
              }
            : {
                status: 'borrowed',
                availableQty: Math.max(0, ast.totalQty - 1),
                borrowerUnit: activePosition.unitName,
                borrowerName: currentPersona.fullName,
                dueDate: '20/11/2026',
              },
      },
    }));
    triggerToast(`Đã cập nhật sổ tài sản Phòng 206.B06: "${name}".`);
  };

  const handleCastVote = (choice: 'APPROVE' | 'REJECT' | 'ABSTAIN') => {
    if (!isBchVoter || myVote !== null) return;
    updateWorkspaceState((prev) => ({
      ...prev,
      votesByPersona: {
        ...prev.votesByPersona,
        [currentPersona.id]: {
          ...(prev.votesByPersona[currentPersona.id] || {}),
          'res-q4-2026': choice,
        },
      },
    }));
    triggerToast(
      `Đã ghi nhận phiếu biểu quyết của ${currentPersona.fullName}: ${VOTE_OPTION_LABELS[choice]}.`
    );
  };

  const handleExportPhuLuc1Csv = () => {
    const headers = [
      'STT',
      'MSSV',
      'Ho va ten',
      'Don vi',
      'Ma GCN',
      'So Quyet dinh',
      'Ngay ky',
      'Chuong trinh',
      'Vai tro',
      'He so',
      'Ngay tinh nguyen',
    ];
    const rows = sortedPhuLuc1Certs.map((cert, index) => [
      index + 1,
      cert.studentId,
      cert.fullName,
      cert.unitName,
      cert.certCode,
      cert.decisionNumber,
      cert.decisionDate,
      cert.eventTitle,
      cert.roleTitle,
      `x${cert.multiplierApplied}`,
      cert.volunteerDays.toFixed(1),
    ]);

    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map(escapeCsvCell).join(','))
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Phu-luc-1-HSV-EIU.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerToast(
      `Đã kết xuất Phụ lục 1 (${sortedPhuLuc1Certs.length} dòng, sắp xếp MSSV tăng dần).`
    );
  };

  // Thống kê và dữ liệu lọc
  const pendingCertEvents = eventsState.filter(
    (e) =>
      e.preApprovalStatus === 'pending_tcxdh' ||
      e.certWorkflowStatus === 'list_submitted_sla'
  );
  const pendingPlans = plansState.filter((p) => p.stage !== 'btk_approved');
  const qualifiedCollectiveBranches = BRANCH_UNITS.filter(
    (b) =>
      b.sv5tRegisteredRate === 100 &&
      b.sv5tAchievedRate >= 30 &&
      !b.hasDisciplineViolation
  );
  const borrowedAssets = assetsState.filter((a) => a.status === 'borrowed');

  const filteredCertEvents = useMemo(() => {
    const q = certSearch.trim().toLowerCase();
    if (!q) return eventsState;
    return eventsState.filter(
      (ev) =>
        ev.title.toLowerCase().includes(q) ||
        ev.organizerUnit.toLowerCase().includes(q) ||
        ev.sv5tCriterion.toLowerCase().includes(q) ||
        (ev.decisionNumber || '').toLowerCase().includes(q)
    );
  }, [eventsState, certSearch]);

  const displayedCandidates = useMemo(() => {
    const q = sv5tSearch.trim().toLowerCase();
    return candidatesState.filter((c) => {
      if (onlyTop10Sv5t && !c.isTop10Eligible) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.studentId.includes(q) ||
        c.branchCode.toLowerCase().includes(q)
      );
    });
  }, [candidatesState, onlyTop10Sv5t, sv5tSearch]);

  const filteredBranches = useMemo(() => {
    const q = branchSearch.trim().toLowerCase();
    return BRANCH_UNITS.filter((b) => {
      if (branchFacultyFilter !== 'ALL' && b.facultyCode !== branchFacultyFilter)
        return false;
      if (!q) return true;
      return (
        b.code.toLowerCase().includes(q) ||
        b.name.toLowerCase().includes(q) ||
        b.clusterLeaderName.toLowerCase().includes(q)
      );
    });
  }, [branchFacultyFilter, branchSearch]);

  const filteredPlans = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    if (!q) return plansState;
    return plansState.filter(
      (p) =>
        p.planCode.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.submittingUnit.toLowerCase().includes(q) ||
        p.clusterName.toLowerCase().includes(q)
    );
  }, [plansState, docSearch]);

  const filteredDocs = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    if (!q) return OFFICIAL_DOCUMENTS;
    return OFFICIAL_DOCUMENTS.filter(
      (doc) =>
        doc.documentNumber.toLowerCase().includes(q) ||
        doc.title.toLowerCase().includes(q)
    );
  }, [docSearch]);

  const filteredNewsPosts = useMemo(() => {
    const q = cmsSearch.trim().toLowerCase();
    if (!q) return NEWS_POSTS;
    return NEWS_POSTS.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q)
    );
  }, [cmsSearch]);

  const currentModuleMeta =
    WORKSPACE_MODULES.find((m) => m.id === activeModule) ||
    WORKSPACE_MODULES[0];

  const greetingName =
    activePosition.roleLevel >= 2
      ? `Đ/c ${currentPersona.fullName}`
      : `Hội viên ${currentPersona.fullName}`;

  const confirmDialogConfig = (() => {
    if (!confirmState) return null;
    if (confirmState.type === 'issue_decision') {
      return {
        title: `Ký Quyết định ${nextDecisionSeq}/QĐ-HSV và Cấp E-Certificate`,
        description: `Hệ thống sẽ ghi nhận Quyết định ${nextDecisionSeq}/QĐ-HSV cho chương trình "${confirmState.title}", đồng thời tự động tạo 04 mã E-Certificate sắp xếp MSSV tăng dần để tra cứu công khai trên Cổng xác thực.`,
        details: [
          `Người ký: ${currentPersona.fullName} — ${activePosition.positionTitle}`,
          `Số Quyết định mới: ${nextDecisionSeq}/QĐ-HSV`,
          `Ngày tình nguyện gốc: +${confirmState.baseVolunteerDays.toFixed(1)} ngày`,
        ],
        confirmLabel: `Ký ${nextDecisionSeq}/QĐ-HSV`,
        variant: 'primary' as const,
      };
    }
    if (confirmState.type === 'sv5t_stage3') {
      return {
        title: 'Phê duyệt Thường trực Cấp 3/3 — Sinh viên 5 Tốt',
        description: `Xác nhận chốt duyệt hồ sơ Sinh viên 5 Tốt cấp Trường cho hội viên ${confirmState.fullName}? Sau bước này hồ sơ chuyển sang trạng thái Đủ điều kiện ra Quyết định.`,
        details: [
          `Thẩm quyền chốt duyệt: ${currentPersona.fullName} (Cấp ${activePosition.roleLevel}/6)`,
        ],
        confirmLabel: 'Chốt duyệt Cấp 3/3',
        variant: 'primary' as const,
      };
    }
    if (confirmState.type === 'plan_btk') {
      return {
        title: `Ban Thư ký ký ban hành Kế hoạch ${confirmState.plan.planCode}`,
        description: `Xác nhận ký ban hành chính thức kế hoạch "${confirmState.plan.title}" của ${confirmState.plan.submittingUnit}?`,
        details: [
          `Cụm quản lý: ${confirmState.plan.clusterName}`,
          `Ngày tổ chức dự kiến: ${confirmState.plan.eventDate}`,
        ],
        confirmLabel: 'Ký ban hành kế hoạch',
        variant: 'primary' as const,
      };
    }
    if (confirmState.type === 'unlock_vote') {
      return {
        title: 'Mở khóa để đổi phiếu biểu quyết',
        description:
          'Phiếu biểu quyết điện tử hiện tại sẽ được gỡ để đ/c chọn lại phương án biểu quyết mới trong Hội nghị.',
        confirmLabel: 'Mở khóa đổi phiếu',
        variant: 'primary' as const,
      };
    }
    return {
      title: 'Đặt lại dữ liệu điều hành',
      description:
        'Toàn bộ quyết định vừa ký, tiến độ duyệt SV5T, kế hoạch, mượn – trả thiết bị và phiếu biểu quyết lưu cục bộ sẽ được đưa về trạng thái mặc định ban đầu.',
      confirmLabel: 'Đặt lại dữ liệu',
      variant: 'danger' as const,
    };
  })();

  if (activePosition.roleLevel < 2) {
    return (
      <div className="bg-[#F5F5F5] min-h-[72vh] py-14 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto bg-white border-2 border-[#133F68] border-t-4 border-t-[#C10230] p-6 sm:p-8 space-y-5 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-[#C10230]/10 border border-[#C10230]/30 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#C10230]" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#C10230] font-eiu-display">
                Khu vực Quản trị Nội bộ giới hạn phân quyền
              </div>
              <h1 className="text-lg sm:text-xl font-bold text-[#133F68] font-eiu-display">
                Không gian E-Office dành cho Cán bộ Hội (Cấp 2 – Cấp 6)
              </h1>
            </div>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed font-sans">
            Tài khoản hiện tại (<strong>{currentPersona.fullName}</strong> —{' '}
            <strong>Cấp {activePosition.roleLevel}/6</strong>) là tài khoản Hội
            viên / Sinh viên nên không có quyền truy cập dữ liệu xét duyệt nội
            bộ, Văn thư 206.B06 và Hộp thư Ban Kiểm tra. Vui lòng sử dụng{' '}
            <strong>Hồ sơ Hội viên</strong> để theo dõi tiến độ Sinh viên 5 Tốt,
            vé sự kiện và Giấy chứng nhận cá nhân.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200">
            <Link
              href="/portal"
              className="min-h-[44px] px-5 py-2.5 bg-[#133F68] hover:bg-[#0054A6] text-white text-xs font-bold uppercase tracking-wider font-eiu-display inline-flex items-center gap-1.5"
            >
              <span>Mở Hồ sơ Hội viên</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/"
              className="min-h-[44px] px-4 py-2.5 border border-slate-300 hover:border-[#133F68] text-[#133F68] text-xs font-bold uppercase tracking-wider font-eiu-display inline-flex items-center"
            >
              Về Trang chủ
            </Link>
            {isDemoPersonaEnabled && (
              <button
                type="button"
                onClick={() => setPersonaById('staff-01')}
                className="min-h-[44px] px-4 py-2.5 bg-[#EAE3D2] hover:bg-[#DED1BE] text-[#133F68] text-xs font-bold uppercase tracking-wider font-eiu-display cursor-pointer ml-auto"
              >
                Chuyển tài khoản BCH (Demo)
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F5F5F5] min-h-screen pb-16">
      {/* Toast thông báo điều hành */}
      {actionToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-md bg-[#133F68] text-white border-t-2 border-[#FCB900] border-x border-b border-white/15 p-4 shadow-2xl text-xs"
        >
          <div className="font-bold uppercase tracking-wider text-[#00BCFF] mb-1 font-eiu-display">
            E-Office HSV EIU • Phòng 206.B06
          </div>
          <div>{actionToast}</div>
        </div>
      )}

      {/* E-OFFICE COMMAND HEADER (MAX-W-1200PX) */}
      <section className="bg-[#02294E] eiu-arch-pattern text-white border-b-3 border-[#A68556]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 bg-[#C10230] text-white text-[11px] font-bold uppercase tracking-wider font-eiu-display">
                  HỆ THỐNG QUẢN TRỊ NỘI BỘ E-OFFICE KHÓA II
                </span>
                <span className="px-2 py-0.5 bg-[#00BCFF]/20 text-[#00BCFF] font-eiu-serif text-xs font-bold">
                  PHÂN QUYỀN: CẤP {activePosition.roleLevel}/6
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold font-eiu-display">
                {greetingName}
              </h1>
              <div className="text-xs text-[#DED1BE]">
                Đang tác nghiệp với vai trò:{' '}
                <strong className="text-white">
                  {activePosition.positionTitle}
                </strong>{' '}
                — {activePosition.unitName}
              </div>
            </div>

            {activePosition.roleLevel >= 6 && (
              <button
                type="button"
                onClick={() => setConfirmState({ type: 'reset_workspace' })}
                className="inline-flex items-center justify-center gap-2 min-h-11 sm:min-h-10 px-4 py-2 bg-[#133F68] hover:bg-[#1B5387] border border-white/25 text-white text-xs font-bold uppercase tracking-wider shrink-0 cursor-pointer transition-colors font-eiu-display focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCB900]"
              >
                <RotateCcw
                  className="w-3.5 h-3.5 text-[#FCB900]"
                  aria-hidden="true"
                />
                <span>Đặt lại dữ liệu</span>
              </button>
            )}
          </div>

          {/* 04 Ô KPI Điều hành thời gian thực */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <button
              type="button"
              onClick={() => selectModule('certificates', true)}
              className="bg-[#133F68]/90 border border-white/15 hover:border-[#00BCFF] p-3.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCB900]"
            >
              <div className="text-[11px] font-eiu-serif uppercase text-[#DED1BE]">
                Hàng đợi Phê duyệt
              </div>
              <div className="text-xl font-extrabold font-eiu-serif text-[#FCB900] mt-0.5">
                {String(pendingCertEvents.length).padStart(2, '0')} Hồ sơ
              </div>
              <div className="text-[11px] text-white/85 mt-0.5">
                Duyệt trước 3N và Cấp E-Cert
              </div>
            </button>

            <button
              type="button"
              onClick={() => selectModule('documents', true)}
              className="bg-[#133F68]/90 border border-white/15 hover:border-[#00BCFF] p-3.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCB900]"
            >
              <div className="text-[11px] font-eiu-serif uppercase text-[#DED1BE]">
                Kế hoạch Trình duyệt
              </div>
              <div className="text-xl font-extrabold font-eiu-serif text-[#00BCFF] mt-0.5">
                {String(pendingPlans.length).padStart(2, '0')} /{' '}
                {String(plansState.length).padStart(2, '0')} KH
              </div>
              <div className="text-[11px] text-white/85 mt-0.5">
                Đang luân chuyển 4 bước
              </div>
            </button>

            <button
              type="button"
              onClick={() => selectModule('collective', true)}
              className="bg-[#133F68]/90 border border-white/15 hover:border-[#00BCFF] p-3.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCB900]"
            >
              <div className="text-[11px] font-eiu-serif uppercase text-[#DED1BE]">
                Tập thể SV5T Đạt chuẩn
              </div>
              <div className="text-xl font-extrabold font-eiu-serif text-emerald-300 mt-0.5">
                {qualifiedCollectiveBranches.length} / {BRANCH_UNITS.length} CH
              </div>
              <div className="text-[11px] text-white/85 mt-0.5">
                100% ĐK • ≥ 30% Đạt • 0 KL
              </div>
            </button>

            <button
              type="button"
              onClick={() => selectModule('office', true)}
              className="bg-[#133F68]/90 border border-white/15 hover:border-[#00BCFF] p-3.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCB900]"
            >
              <div className="text-[11px] font-eiu-serif uppercase text-[#DED1BE]">
                Văn phòng 206.B06 và Mộc
              </div>
              <div className="text-xl font-extrabold font-eiu-serif text-white mt-0.5">
                {String(borrowedAssets.length).padStart(2, '0')} Thiết bị
              </div>
              <div className="text-[11px] text-white/85 mt-0.5">
                Đang cho cơ sở Hội mượn
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* LƯỚI RỘNG 3/9 (MAX-W-1200PX) */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-6 lg:pt-8">
        {/* Thanh chuyển phân hệ ngang cho Mobile & Tablet (< 1024px) */}
        <nav
          aria-label="Điều hướng nhanh phân hệ E-Office"
          className="lg:hidden mb-5 -mx-4 px-4 overflow-x-auto pb-2"
        >
          <div className="flex items-center gap-2 w-max">
            {WORKSPACE_MODULES.map((item) => {
              const isSelected = activeModule === item.id;
              return (
                <button
                  key={`mob-${item.id}`}
                  type="button"
                  onClick={() => selectModule(item.id, true)}
                  aria-current={isSelected ? 'page' : undefined}
                  className={`min-h-[44px] px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer font-eiu-display focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C10230] ${
                    isSelected
                      ? 'bg-[#C10230] text-white border-[#C10230]'
                      : 'bg-white text-[#133F68] border-slate-300 hover:bg-[#EAE3D2]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* CỘT TRÁI (3/12): Menu 08 Phân hệ E-Office chia 03 nhóm nghiệp vụ */}
          <aside
            aria-label="Danh mục 08 Phân hệ E-Office"
            className="hidden lg:block lg:col-span-3 space-y-5"
          >
            <div className="bg-white border border-slate-200">
              <div className="bg-[#133F68] text-white px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider font-eiu-display">
                08 Phân hệ Điều hành Số
              </div>

              {WORKSPACE_MODULE_GROUPS.map((group) => (
                <div key={group.id} className="border-t border-slate-200 first:border-t-0">
                  <div className="px-4 py-2 bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-slate-600 font-eiu-display border-b border-slate-200">
                    {group.label}
                  </div>
                  <div className="divide-y divide-white">
                    {group.moduleIds.map((modId) => {
                      const item = WORKSPACE_MODULES.find((m) => m.id === modId);
                      if (!item) return null;
                      const isSelected = activeModule === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => selectModule(item.id)}
                          aria-current={isSelected ? 'page' : undefined}
                          className={`w-full text-left px-4 py-3 text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C10230] focus-visible:ring-inset ${
                            isSelected
                              ? 'bg-[#C10230] text-white font-bold'
                              : 'bg-[#EAE3D2] text-slate-900 hover:bg-[#dfd5be]'
                          }`}
                        >
                          <span>{item.label}</span>
                          {item.badge && (
                            <span
                              className={`text-[11px] font-eiu-serif px-1.5 py-0.5 font-bold shrink-0 ${
                                isSelected
                                  ? 'bg-white/20 text-white'
                                  : 'bg-white/90 text-[#133F68]'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>

          {/* CỘT PHẢI (9/12): Không gian làm việc rộng rãi cho Bảng dữ liệu và Quy trình */}
          <div ref={contentTopRef} className="lg:col-span-9 space-y-6 scroll-mt-4">
            <div className="bg-white border border-slate-200 border-t-2 border-t-[#133F68] p-5">
              <h2 className="text-lg sm:text-xl font-bold uppercase tracking-wide text-[#133F68] font-eiu-display">
                {currentModuleMeta.title}
              </h2>
              <p className="text-[13.5px] text-slate-600 mt-1 leading-relaxed max-w-prose">
                {currentModuleMeta.shortDesc}
              </p>
            </div>

            <OverviewAndCertsModules
              activeModule={activeModule}
              activePosition={activePosition}
              qualifiedCollectiveBranches={qualifiedCollectiveBranches}
              pendingCertEvents={pendingCertEvents}
              filteredCertEvents={filteredCertEvents}
              sortedPhuLuc1Certs={sortedPhuLuc1Certs}
              nextDecisionSeq={nextDecisionSeq}
              certSearch={certSearch}
              setCertSearch={setCertSearch}
              showPhuLuc1Table={showPhuLuc1Table}
              setShowPhuLuc1Table={setShowPhuLuc1Table}
              searchInputRef={searchInputRef}
              handleApprove3DaysPrior={handleApprove3DaysPrior}
              handleExportPhuLuc1Csv={handleExportPhuLuc1Csv}
              onRequestIssueDecision={(payload) => setConfirmState(payload)}
            />

            <Sv5tAndDocumentsModules
              activeModule={activeModule}
              activePosition={activePosition}
              candidatesState={candidatesState}
              displayedCandidates={displayedCandidates}
              sv5tSearch={sv5tSearch}
              setSv5tSearch={setSv5tSearch}
              onlyTop10Sv5t={onlyTop10Sv5t}
              setOnlyTop10Sv5t={setOnlyTop10Sv5t}
              branchFacultyFilter={branchFacultyFilter}
              setBranchFacultyFilter={setBranchFacultyFilter}
              branchSearch={branchSearch}
              setBranchSearch={setBranchSearch}
              filteredBranches={filteredBranches}
              docSearch={docSearch}
              setDocSearch={setDocSearch}
              filteredPlans={filteredPlans}
              filteredDocs={filteredDocs}
              searchInputRef={searchInputRef}
              handleRequestSv5tAdvance={handleRequestSv5tAdvance}
              handleRequestPlanAdvance={handleRequestPlanAdvance}
            />

            <OperationsAndMeetingsModules
              activeModule={activeModule}
              activePosition={activePosition}
              currentPersona={currentPersona}
              cmsSearch={cmsSearch}
              setCmsSearch={setCmsSearch}
              filteredNewsPosts={filteredNewsPosts}
              assetsState={assetsState}
              handleToggleAssetReturn={handleToggleAssetReturn}
              isBchVoter={isBchVoter}
              myVote={myVote}
              bchVoteTally={bchVoteTally}
              handleCastVote={handleCastVote}
              onRequestUnlockVote={() => setConfirmState({ type: 'unlock_vote' })}
              canViewFeedbackBox={canViewFeedbackBox}
              submittedVoiceTickets={submittedVoiceTickets}
              searchInputRef={searchInputRef}
            />
          </div>
        </div>
      </div>

      {/* Modal Xác nhận thao tác điều hành E-Office (Cấp 6 / Đổi phiếu / Khôi phục) */}
      <ConfirmDialog
        open={Boolean(confirmState && confirmDialogConfig)}
        title={confirmDialogConfig?.title || ''}
        description={confirmDialogConfig?.description || ''}
        details={confirmDialogConfig?.details}
        confirmLabel={confirmDialogConfig?.confirmLabel}
        variant={confirmDialogConfig?.variant}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          if (!confirmState) return;
          if (confirmState.type === 'issue_decision') {
            executeIssueDecisionAndCerts(confirmState);
          } else if (confirmState.type === 'sv5t_stage3') {
            executeAdvanceSv5tStage(
              confirmState.candId,
              confirmState.fullName,
              3
            );
          } else if (confirmState.type === 'plan_btk') {
            executeAdvancePlanStage(confirmState.plan, 'btk_approved');
          } else if (confirmState.type === 'unlock_vote') {
            updateWorkspaceState((prev) => {
              const personaVotes = {
                ...(prev.votesByPersona[currentPersona.id] || {}),
              };
              delete personaVotes['res-q4-2026'];
              return {
                ...prev,
                votesByPersona: {
                  ...prev.votesByPersona,
                  [currentPersona.id]: personaVotes,
                },
              };
            });
            triggerToast(
              'Đã mở khóa phiếu biểu quyết — đ/c có thể chọn lại phương án biểu quyết.'
            );
          } else if (
            confirmState.type === 'reset_workspace' &&
            activePosition.roleLevel >= 6
          ) {
            clearWorkspaceStoredState();
            triggerToast(
              'Đã đặt lại toàn bộ dữ liệu E-Office và danh sách Giấy chứng nhận về mặc định.'
            );
          }
          setConfirmState(null);
        }}
      />
    </div>
  );
}

function WorkspaceSearchAndHashBridge() {
  const searchParams = useSearchParams();
  const hashVal = useSyncExternalStore(
    subscribeToHash,
    getHashSnapshot,
    getServerEmptySnapshot
  );
  const queryMod = searchParams.get('module');
  const queryTab = searchParams.get('tab');

  const resolvedModule: WorkspaceModuleId = isValidWorkspaceModule(hashVal)
    ? hashVal
    : isValidWorkspaceModule(queryMod)
    ? queryMod
    : isValidWorkspaceModule(queryTab)
    ? queryTab
    : 'overview';

  return <WorkspaceContent initialModule={resolvedModule} />;
}

export default function WorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1200px] mx-auto px-4 py-16 text-center text-sm text-slate-500">
          Đang tải Hệ thống Quản trị Nội bộ E-Office...
        </div>
      }
    >
      <WorkspaceSearchAndHashBridge />
    </Suspense>
  );
}
