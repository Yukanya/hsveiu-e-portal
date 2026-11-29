'use client';

import React, {
  Suspense,
  useCallback,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useSearchParams } from 'next/navigation';
import { useRole } from '@/context/role-context';
import {
  AWARD_PROGRAMS,
  BRANCH_UNITS,
  CLUB_UNITS,
  decodeEiuEmail,
  decodeEiuStudentId,
  EVENT_ITEMS,
  FACULTY_METADATA,
  ONLINE_CONTESTS,
} from '@/data/mock-data';
import {
  ContestExamModal,
  getContestCardMeta,
  useContestAttempts,
} from '@/components/shared/contest-system';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import {
  AwardApplicationModal,
  CertificateViewerModal,
  MemberQrPassModal,
  SupportTicketModal,
  TranscriptModal,
} from '@/components/portal/portal-modals';
import { OverviewAndSv5tTabs } from '@/components/portal/tabs/overview-sv5t-tabs';
import { ApplicationsActivitiesAndCertsTabs } from '@/components/portal/tabs/awards-activities-certs-tabs';
import {
  allocateNextPortalCode,
  applyWorkspaceEventOverrides,
  AwardApplicationSnapshot,
  ExternalEvidenceRecord,
  getApplicationStageStatusLabel,
  getDefaultPortalPersonaState,
  getPortalPersonaState,
  getServerEmptySnapshot,
  getStorageSnapshot,
  ISSUED_CERTS_KEY,
  mergeDynamicCertificatesRaw,
  PORTAL_STATE_KEY,
  PortalPersonaState,
  REGISTERED_EVENTS_KEY,
  savePortalPersonaState,
  setRegisteredEventIds,
  subscribeStorageSync,
  SubmittedAwardApplication,
  Sv5tCriterionKey,
  VoiceTicketRecord,
  WORKSPACE_STATE_KEY,
  WorkspaceStoredState,
} from '@/lib/portal-storage';
import type {
  AwardProgramCategory,
  AwardProgramItem,
  ClubUnit,
  IssuedCertificateRecord,
  OnlineContestItem,
} from '@/types';
import { HelpCircle, QrCode } from 'lucide-react';

type PortalTab =
  | 'overview'
  | 'sv5t'
  | 'applications'
  | 'activities'
  | 'certificates';

const PORTAL_TABS: { id: PortalTab; label: string }[] = [
  { id: 'overview', label: 'Thông tin chung' },
  { id: 'sv5t', label: 'Sổ tay Sinh viên 5 tốt' },
  { id: 'applications', label: 'Xét chọn hồ sơ' },
  { id: 'activities', label: 'Sự kiện và Cuộc thi' },
  { id: 'certificates', label: 'Kho Giấy chứng nhận' },
];

function parseLocaleDecimal(raw: string): number {
  const cleaned = raw.trim().replace(',', '.');
  if (!cleaned || cleaned === '.') return 0;
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? Math.max(0, num) : 0;
}

function calculateWeightedQuarterGpa(
  quarters: { creditsStr: string; gpaStr: string }[]
): number {
  const totalCredits = quarters.reduce(
    (sum, q) => sum + Math.min(30, parseLocaleDecimal(q.creditsStr)),
    0
  );
  if (totalCredits <= 0) return 0;
  const weightedSum = quarters.reduce(
    (sum, q) =>
      sum +
      Math.min(30, parseLocaleDecimal(q.creditsStr)) *
        Math.min(4, parseLocaleDecimal(q.gpaStr)),
    0
  );
  return weightedSum / totalCredits;
}

function getMonogramInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function StudentPortalContent({
  initialTab,
  initialSubView,
}: {
  initialTab: PortalTab;
  initialSubView?: 'gpa' | 'quiz' | 'voice';
}) {
  const { currentPersona, activePosition } = useRole();
  const [tabSelection, setTabSelection] = useState<{
    base: PortalTab;
    current: PortalTab;
  }>({ base: initialTab, current: initialTab });
  const activeTab =
    tabSelection.base === initialTab ? tabSelection.current : initialTab;

  const contentTopRef = useRef<HTMLDivElement>(null);

  const setActiveTab = useCallback(
    (tab: PortalTab, scrollToContent = false) => {
      setTabSelection({ base: initialTab, current: tab });
      if (typeof window !== 'undefined' && window.history) {
        const url = new URL(window.location.href);
        url.searchParams.set('tab', tab);
        window.history.replaceState({}, '', url.toString());
      }
      if (scrollToContent && contentTopRef.current) {
        contentTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [initialTab]
  );

  // Đồng bộ dữ liệu Portal tách riêng theo từng personaId và nối 2 chiều với /workspace
  const portalRaw = useSyncExternalStore(
    subscribeStorageSync,
    () => getStorageSnapshot(PORTAL_STATE_KEY),
    getServerEmptySnapshot
  );
  const workspaceRaw = useSyncExternalStore(
    subscribeStorageSync,
    () => getStorageSnapshot(WORKSPACE_STATE_KEY),
    getServerEmptySnapshot
  );

  const liveEvents = useMemo(
    () => applyWorkspaceEventOverrides(EVENT_ITEMS, workspaceRaw),
    [workspaceRaw]
  );

  const portalState = useMemo<PortalPersonaState>(() => {
    const defaults = getDefaultPortalPersonaState(currentPersona);
    if (!portalRaw) return defaults;
    try {
      const parsed = JSON.parse(portalRaw) as Record<string, PortalPersonaState>;
      const stored = parsed[currentPersona.id];
      if (stored && Array.isArray(stored.quarters) && stored.quarters.length === 4) {
        let workspaceStageOverride: 1 | 2 | 3 | undefined;
        if (workspaceRaw) {
          try {
            const ws = JSON.parse(workspaceRaw) as Partial<WorkspaceStoredState>;
            workspaceStageOverride =
              ws?.candidateStages?.[`portal-sv5t-${currentPersona.id}`];
          } catch {
            // Bỏ qua lỗi đọc JSON
          }
        }
        const rawApps = Array.isArray(stored.awardApplications)
          ? stored.awardApplications
          : defaults.awardApplications;
        const syncedApps = workspaceStageOverride
          ? rawApps.map((app) =>
              app.programId === 'prog-sv5t-truong-2026'
                ? {
                    ...app,
                    reviewStage: workspaceStageOverride,
                    statusLabel: getApplicationStageStatusLabel(
                      workspaceStageOverride
                    ),
                  }
                : app
            )
          : rawApps;

        return {
          ...defaults,
          ...stored,
          voiceTickets: Array.isArray(stored.voiceTickets)
            ? stored.voiceTickets
            : defaults.voiceTickets,
          externalEvidences: Array.isArray(stored.externalEvidences)
            ? stored.externalEvidences
            : defaults.externalEvidences,
          awardApplications: syncedApps,
        };
      }
      return defaults;
    } catch {
      return defaults;
    }
  }, [portalRaw, workspaceRaw, currentPersona]);

  const updatePortalState = useCallback(
    (updater: (prev: PortalPersonaState) => PortalPersonaState) => {
      const current = getPortalPersonaState(currentPersona);
      const next = updater(current);
      savePortalPersonaState(currentPersona.id, next);
    },
    [currentPersona]
  );

  // Đồng bộ sự kiện đã đăng ký từ /su-kien theo từng personaId
  const registeredRaw = useSyncExternalStore(
    subscribeStorageSync,
    () => getStorageSnapshot(REGISTERED_EVENTS_KEY),
    getServerEmptySnapshot
  );
  const registeredEventIds = useMemo<string[]>(() => {
    if (!registeredRaw) return [];
    try {
      const parsed = JSON.parse(registeredRaw) as Record<string, string[]>;
      const list = parsed[currentPersona.id];
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }, [registeredRaw, currentPersona.id]);

  const registeredEvents = useMemo(
    () => liveEvents.filter((ev) => registeredEventIds.includes(ev.id)),
    [liveEvents, registeredEventIds]
  );

  // Đồng bộ kho E-Certificate
  const dynamicCertsRaw = useSyncExternalStore(
    subscribeStorageSync,
    () => getStorageSnapshot(ISSUED_CERTS_KEY),
    getServerEmptySnapshot
  );
  const allCertificates = useMemo<IssuedCertificateRecord[]>(
    () => mergeDynamicCertificatesRaw(dynamicCertsRaw),
    [dynamicCertsRaw]
  );

  const personalCerts = useMemo(
    () => allCertificates.filter((c) => c.studentId === currentPersona.studentId),
    [allCertificates, currentPersona.studentId]
  );

  // Thông tin học vụ giải mã từ Email và MSSV
  const emailDecoded = decodeEiuEmail(currentPersona.email);
  const mssvDecoded = decodeEiuStudentId(currentPersona.studentId);
  const facultyMeta = FACULTY_METADATA[currentPersona.facultyCode];

  // Chi hội & CLB đang tham gia của Hội viên
  const primaryBranch = useMemo(() => {
    const code = currentPersona.grassrootsUnitCode || activePosition.unitCode;
    return (
      BRANCH_UNITS.find((b) => b.code === code) ||
      BRANCH_UNITS.find((b) => b.facultyCode === currentPersona.facultyCode) ||
      BRANCH_UNITS[0]
    );
  }, [currentPersona.grassrootsUnitCode, currentPersona.facultyCode, activePosition.unitCode]);

  const activeClubs = useMemo<ClubUnit[]>(() => {
    const matched = CLUB_UNITS.filter(
      (club) =>
        club.presidentName === currentPersona.fullName ||
        currentPersona.positions.some((p) => p.unitCode === club.code) ||
        (currentPersona.grassrootsUnitCode &&
          club.code === currentPersona.grassrootsUnitCode)
    );
    if (matched.length > 0) return matched;

    const facultyClubCodeMap: Record<string, string> = {
      CIT: 'CLB-IT',
      BBS: 'CLB-HONORS',
      SET: 'CLB-TECH',
      SNS: 'CLB-FIRSTAID',
    };
    const facultyClub = CLUB_UNITS.find(
      (c) => c.code === facultyClubCodeMap[currentPersona.facultyCode]
    );
    const sv5tClub = CLUB_UNITS.find((c) => c.code === 'CLB-SV5T');
    return [facultyClub, sv5tClub].filter((item): item is ClubUnit => Boolean(item));
  }, [currentPersona]);

  // Tính Ngày tình nguyện & GPA
  const certVolunteerDays = personalCerts.reduce((sum, c) => sum + c.volunteerDays, 0);
  const bloodDonationBonusDays = currentPersona.studentId !== '-' ? 5.0 : 0.0;
  const totalVolunteerDays = certVolunteerDays + bloodDonationBonusDays;
  const isVolunteerQualified = totalVolunteerDays >= 5.0;

  const weightedYearGpa = calculateWeightedQuarterGpa(portalState.quarters);
  const cumulativeGpa = Math.min(4, parseLocaleDecimal(portalState.cumulativeGpaStr));
  const effectiveGpa = Math.max(weightedYearGpa, cumulativeGpa);
  const isGpaQualified = effectiveGpa >= 3.0;

  const ethicsScore =
    currentPersona.id === 'student-demo'
      ? 88
      : currentPersona.id === 'staff-01'
      ? 95
      : 92;

  const metCriteriaCount = 3 + (isGpaQualified ? 1 : 0) + (isVolunteerQualified ? 1 : 0);

  // Cuộc thi trực tuyến
  const { attempts: contestAttempts, saveAttempt: saveContestAttempt } =
    useContestAttempts();
  const [activeModalContest, setActiveModalContest] =
    useState<OnlineContestItem | null>(null);
  const [activitySubFilter, setActivitySubFilter] = useState<'ALL' | 'EVENTS' | 'QUIZ'>(
    initialSubView === 'quiz' ? 'QUIZ' : 'ALL'
  );
  const [portalQuizFilter, setPortalQuizFilter] = useState<
    'ALL' | 'OPEN' | 'PASSED' | 'ENDED'
  >('ALL');

  const passedContests = ONLINE_CONTESTS.filter((c) => contestAttempts[c.id]?.passed);

  // Trạng thái Modals toàn cục trong Hồ sơ Hội viên
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [supportModalState, setSupportModalState] = useState<{
    open: boolean;
    prefillCategory?: string;
    prefillContent?: string;
  }>({ open: initialSubView === 'voice' });
  const [activeAwardProgram, setActiveAwardProgram] =
    useState<AwardProgramItem | null>(null);
  const [previewCert, setPreviewCert] = useState<IssuedCertificateRecord | null>(null);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [withdrawAppId, setWithdrawAppId] = useState<string | null>(null);

  // State Thông tin chung: Chỉnh sửa SĐT & Tóm tắt kỹ năng cá nhân
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [contactPhoneInput, setContactPhoneInput] = useState('');
  const [contactBioInput, setContactBioInput] = useState('');
  const [contactSavedNotice, setContactSavedNotice] = useState('');

  // State Sổ tay SV5T: Mở từng thẻ tiêu chuẩn + Thêm minh chứng ngoại khóa
  const [expandedPillarId, setExpandedPillarId] = useState<string | null>(
    initialSubView === 'gpa' ? 'study' : 'study'
  );
  const [showAddEvidenceForm, setShowAddEvidenceForm] = useState(false);
  const [evCriterion, setEvCriterion] = useState<Sv5tCriterionKey>('Hội nhập tốt');
  const [evCategoryLabel, setEvCategoryLabel] = useState('Chứng chỉ ngoại ngữ');
  const [evTitle, setEvTitle] = useState('');
  const [evIssuer, setEvIssuer] = useState('');
  const [evDate, setEvDate] = useState('');
  const [evCode, setEvCode] = useState('');
  const [evFormError, setEvFormError] = useState('');

  // State Xét chọn hồ sơ
  const [awardFilter, setAwardFilter] = useState<
    'ALL' | AwardProgramCategory | 'SUBMITTED'
  >('ALL');

  const displayPhone = portalState.phoneOverride || currentPersona.phone || 'Đang cập nhật';
  const displayBio =
    portalState.bioNote ||
    `Sinh viên ${facultyMeta.nameVi}, tích cực tham gia hoạt động Chi hội ${primaryBranch.code} và các chương trình rèn luyện kỹ năng chuyên môn.`;

  const liveSnapshot = useMemo<AwardApplicationSnapshot>(
    () => ({
      fullName: currentPersona.fullName,
      studentId:
        currentPersona.studentId !== '-' ? currentPersona.studentId : 'Chuyên viên Trường',
      email: currentPersona.email,
      phone: displayPhone,
      facultyName: facultyMeta.nameVi,
      majorName: currentPersona.majorName || mssvDecoded.majorName,
      cohortText: currentPersona.academicYearText,
      unitName: primaryBranch.name,
      effectiveGpa: effectiveGpa.toFixed(2),
      ethicsScore,
      volunteerDays: totalVolunteerDays.toFixed(1),
      metCriteriaCount,
    }),
    [
      currentPersona,
      displayPhone,
      facultyMeta.nameVi,
      mssvDecoded.majorName,
      primaryBranch.name,
      effectiveGpa,
      ethicsScore,
      totalVolunteerDays,
      metCriteriaCount,
    ]
  );

  // Bộ 05 Tiêu chuẩn Sinh viên 5 tốt kèm dữ liệu tổng hợp + gợi ý sự kiện/cuộc thi còn mở
  const sv5tStandards = useMemo(() => {
    const getEvidencesFor = (criterion: Sv5tCriterionKey) =>
      portalState.externalEvidences.filter((e) => e.criterion === criterion);

    const getSuggestionsFor = (criterion: Sv5tCriterionKey) => {
      const openEvents = EVENT_ITEMS.filter(
        (ev) =>
          ev.sv5tCriterion === criterion &&
          (ev.statusTag === 'Đang mở đăng ký' ||
            ev.statusTag === 'Còn 5 ngày' ||
            ev.statusTag === 'Còn 2 ngày') &&
          !registeredEventIds.includes(ev.id)
      ).slice(0, 2);

      const openQuizzes = ONLINE_CONTESTS.filter((c) => {
        const meta = getContestCardMeta(c);
        return (
          c.sv5tCriterion === criterion &&
          meta.isOpen &&
          !contestAttempts[c.id]?.passed
        );
      }).slice(0, 1);

      return { openEvents, openQuizzes };
    };

    const daoDucPassedQuiz = passedContests.find(
      (c) => c.sv5tCriterion === 'Đạo đức tốt'
    );

    return [
      {
        id: 'ethics',
        criterion: 'Đạo đức tốt' as Sv5tCriterionKey,
        title: '1. Đạo đức tốt',
        headlineMetric: `Điểm rèn luyện ${ethicsScore}/100`,
        hardRule: `Điểm rèn luyện đạt ${ethicsScore}/100 (yêu cầu từ 80/100 trở lên, không vi phạm kỷ luật).`,
        subRules: [
          daoDucPassedQuiz
            ? `Đạt ${contestAttempts[daoDucPassedQuiz.id]?.bestScore}% cuộc thi "${daoDucPassedQuiz.title}".`
            : 'Tham gia Hội thi Tìm hiểu Tư tưởng Hồ Chí Minh.',
          ...getEvidencesFor('Đạo đức tốt').map((e) => `${e.title} (${e.issuer})`),
        ],
        passed: true,
        suggestions: getSuggestionsFor('Đạo đức tốt'),
      },
      {
        id: 'study',
        criterion: 'Học tập tốt' as Sv5tCriterionKey,
        title: '2. Học tập tốt',
        headlineMetric: `GPA xét chọn ${effectiveGpa.toFixed(2)} / 4.00`,
        hardRule: `GPA xét chọn đạt ${effectiveGpa.toFixed(
          2
        )}/4.00 (lấy mức cao hơn giữa GPA năm học ${weightedYearGpa.toFixed(
          2
        )} và GPA tích lũy ${cumulativeGpa.toFixed(2)}; yêu cầu từ 3.00 trở lên).`,
        subRules: [
          'Tham gia sinh hoạt chuyên đề định kỳ tại Câu lạc bộ Học thuật có xác nhận Mentor.',
          ...getEvidencesFor('Học tập tốt').map((e) => `${e.title} (${e.issuer})`),
        ],
        passed: isGpaQualified,
        hasGpaCalculator: true,
        suggestions: getSuggestionsFor('Học tập tốt'),
      },
      {
        id: 'physical',
        criterion: 'Thể lực tốt' as Sv5tCriterionKey,
        title: '3. Thể lực tốt',
        headlineMetric: 'Hoàn thành 03/03 môn GDTC',
        hardRule:
          'Hoàn thành đủ 03 môn Giáo dục thể chất trong chương trình đào tạo chính quy EIU.',
        subRules: [
          'Đạt danh hiệu "Sinh viên Khỏe" cấp Trường hoặc tham gia hoạt động thể dục thể thao định kỳ.',
          ...getEvidencesFor('Thể lực tốt').map((e) => `${e.title} (${e.issuer})`),
        ],
        passed: true,
        suggestions: getSuggestionsFor('Thể lực tốt'),
      },
      {
        id: 'volunteer',
        criterion: 'Tình nguyện tốt' as Sv5tCriterionKey,
        title: '4. Tình nguyện tốt',
        headlineMetric: `${totalVolunteerDays.toFixed(1)} / 5.0 ngày tình nguyện`,
        hardRule: `Tích lũy ${totalVolunteerDays.toFixed(
          1
        )}/5.0 ngày tình nguyện (${personalCerts.length} Giấy chứng nhận và hiến máu ${bloodDonationBonusDays.toFixed(
          1
        )} ngày).`,
        subRules: [
          'Tham gia Ngày hội Hiến máu tình nguyện EIU hoặc hoạt động tình nguyện cộng đồng.',
          ...getEvidencesFor('Tình nguyện tốt').map((e) => `${e.title} (${e.issuer})`),
        ],
        passed: isVolunteerQualified,
        suggestions: getSuggestionsFor('Tình nguyện tốt'),
      },
      {
        id: 'integration',
        criterion: 'Hội nhập tốt' as Sv5tCriterionKey,
        title: '5. Hội nhập tốt',
        headlineMetric: 'Đạt chuẩn Kỹ năng và Ngoại ngữ',
        hardRule:
          'Hoàn thành ít nhất 01 khóa Kỹ năng thực hành xã hội và 01 hoạt động Hội nhập cấp Trường trở lên.',
        subRules: [
          'Đạt chuẩn ngoại ngữ B1 / IELTS hoặc tham gia giao lưu sinh viên quốc tế EIU.',
          ...getEvidencesFor('Hội nhập tốt').map((e) => `${e.title} (${e.issuer})`),
        ],
        passed: true,
        suggestions: getSuggestionsFor('Hội nhập tốt'),
      },
    ];
  }, [
    portalState.externalEvidences,
    registeredEventIds,
    contestAttempts,
    passedContests,
    ethicsScore,
    effectiveGpa,
    weightedYearGpa,
    cumulativeGpa,
    isGpaQualified,
    totalVolunteerDays,
    personalCerts.length,
    bloodDonationBonusDays,
    isVolunteerQualified,
  ]);

  const handleQuarterInputChange = (
    index: number,
    field: 'creditsStr' | 'gpaStr',
    rawVal: string
  ) => {
    const sanitized =
      field === 'gpaStr'
        ? rawVal.replace(/[^\d.,]/g, '').slice(0, 5)
        : rawVal.replace(/[^\d]/g, '').slice(0, 2);

    updatePortalState((prev) => ({
      ...prev,
      quarters: prev.quarters.map((q, i) =>
        i === index ? { ...q, [field]: sanitized } : q
      ),
    }));
  };

  const handleQuarterBlur = (index: number, field: 'creditsStr' | 'gpaStr') => {
    updatePortalState((prev) => ({
      ...prev,
      quarters: prev.quarters.map((q, i) => {
        if (i !== index) return q;
        const parsed = parseLocaleDecimal(q[field]);
        if (field === 'gpaStr') {
          const clamped = Math.min(4, Math.max(0, parsed));
          return {
            ...q,
            gpaStr: q.gpaStr.trim() === '' ? '0' : clamped.toFixed(2),
          };
        }
        const clampedCred = Math.min(30, Math.max(0, Math.round(parsed)));
        return { ...q, creditsStr: String(clampedCred) };
      }),
    }));
  };

  const handleSaveContactInfo = (e: React.FormEvent) => {
    e.preventDefault();
    updatePortalState((prev) => ({
      ...prev,
      phoneOverride: contactPhoneInput.trim() || undefined,
      bioNote: contactBioInput.trim() || undefined,
    }));
    setIsEditingContact(false);
    setContactSavedNotice('Đã cập nhật thông tin liên hệ vào Hồ sơ Hội viên.');
  };

  const handleAddEvidence = (e: React.FormEvent) => {
    e.preventDefault();
    const titleTrim = evTitle.trim();
    const issuerTrim = evIssuer.trim();
    if (titleTrim.length < 5 || issuerTrim.length < 2) {
      setEvFormError(
        'Vui lòng nhập tên minh chứng (tối thiểu 5 ký tự) và đơn vị cấp hợp lệ.'
      );
      return;
    }
    const newRecord: ExternalEvidenceRecord = {
      id: `ext-ev-${Date.now()}`,
      criterion: evCriterion,
      categoryLabel: evCategoryLabel,
      title: titleTrim,
      issuer: issuerTrim,
      issuedDate: evDate.trim() || new Date().toLocaleDateString('vi-VN'),
      referenceCode: evCode.trim() || undefined,
    };
    updatePortalState((prev) => ({
      ...prev,
      externalEvidences: [newRecord, ...prev.externalEvidences],
    }));
    setEvTitle('');
    setEvIssuer('');
    setEvDate('');
    setEvCode('');
    setEvFormError('');
    setShowAddEvidenceForm(false);
  };

  const handleDeleteEvidence = (evId: string) => {
    updatePortalState((prev) => ({
      ...prev,
      externalEvidences: prev.externalEvidences.filter((item) => item.id !== evId),
    }));
  };

  const handleSubmitTicket = (ticket: {
    recipient: 'BKT' | 'BAN_TGPT';
    category: string;
    isAnonymous: boolean;
    content: string;
  }): string => {
    const prefix = ticket.recipient === 'BKT' ? 'BKT' : 'TGPT';
    const ticketCode = allocateNextPortalCode(prefix);
    const newTicket: VoiceTicketRecord = {
      id: ticketCode,
      recipient: ticket.recipient,
      category: ticket.category,
      isAnonymous: ticket.isAnonymous,
      senderFullName: ticket.isAnonymous ? undefined : currentPersona.fullName,
      senderStudentId: ticket.isAnonymous
        ? undefined
        : currentPersona.studentId,
      content: ticket.content,
      createdAt: new Date().toLocaleString('vi-VN'),
      status: 'Đã tiếp nhận (Phản hồi trong 03 ngày làm việc)',
    };
    updatePortalState((prev) => ({
      ...prev,
      voiceTickets: [newTicket, ...prev.voiceTickets],
    }));
    return ticketCode;
  };

  const handleSubmitAwardApplication = ({
    program,
    snapshot,
    attachedCertCodes,
    attachedEvidenceIds,
    statement,
  }: {
    program: AwardProgramItem;
    snapshot: AwardApplicationSnapshot;
    attachedCertCodes: string[];
    attachedEvidenceIds: string[];
    statement: string;
  }) => {
    const nextCode = allocateNextPortalCode('HS');
    const nowTime = new Date().toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const newApp: SubmittedAwardApplication = {
      id: nextCode,
      programId: program.id,
      programTitle: program.title,
      categoryLabel: program.categoryLabel,
      submittedAt: nowTime,
      reviewStage: 1,
      statusLabel: getApplicationStageStatusLabel(1),
      autoFilledSnapshot: snapshot,
      attachedCertCodes,
      attachedEvidenceIds,
      statement,
    };

    updatePortalState((prev) => ({
      ...prev,
      dossierSubmitted:
        program.id === 'prog-sv5t-truong-2026' ? true : prev.dossierSubmitted,
      submittedAt:
        program.id === 'prog-sv5t-truong-2026' ? nowTime : prev.submittedAt,
      awardApplications: [
        newApp,
        ...prev.awardApplications.filter((a) => a.programId !== program.id),
      ],
    }));
  };

  const handleConfirmWithdrawApplication = () => {
    if (!withdrawAppId) return;
    updatePortalState((prev) => {
      const target = prev.awardApplications.find((a) => a.id === withdrawAppId);
      const isSv5tTruong = target?.programId === 'prog-sv5t-truong-2026';
      return {
        ...prev,
        dossierSubmitted: isSv5tTruong ? false : prev.dossierSubmitted,
        submittedAt: isSv5tTruong ? undefined : prev.submittedAt,
        awardApplications: prev.awardApplications.filter(
          (a) => a.id !== withdrawAppId
        ),
      };
    });
    setWithdrawAppId(null);
    setActiveAwardProgram(null);
  };

  const handleCancelRegisteredEvent = (eventId: string) => {
    setRegisteredEventIds(
      currentPersona.id,
      registeredEventIds.filter((id) => id !== eventId)
    );
  };

  const openEventsCount = AWARD_PROGRAMS.filter((p) => p.status === 'OPEN').length;
  const sv5tTruongProgram =
    AWARD_PROGRAMS.find((p) => p.id === 'prog-sv5t-truong-2026') || AWARD_PROGRAMS[0];
  const sv5tApplication = portalState.awardApplications.find(
    (a) => a.programId === 'prog-sv5t-truong-2026'
  );

  return (
    <div className="bg-[#F5F5F5] min-h-screen pb-16">
      {/* ====================================================================
          HEADER ĐỊNH DANH HỘI VIÊN TINH GỌN
         ==================================================================== */}
      <section className="bg-[#133F68] eiu-arch-pattern text-white border-b-3 border-[#A68556]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div
              aria-hidden="true"
              className="w-14 h-14 sm:w-16 sm:h-16 bg-[#02294E] border-2 border-[#FCB900] flex items-center justify-center font-eiu-display font-extrabold text-xl text-[#FCB900] shrink-0"
            >
              {getMonogramInitials(currentPersona.fullName)}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-extrabold font-eiu-display text-white leading-tight">
                  {currentPersona.fullName}
                </h1>
                <span className="px-2.5 py-0.5 bg-[#51803A] text-white text-[11px] font-bold font-eiu-display">
                  Hội viên đang sinh hoạt
                </span>
              </div>

              <div className="text-xs sm:text-[13px] text-[#DED1BE] flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="font-eiu-serif font-semibold text-white">
                  {currentPersona.studentId !== '-'
                    ? `MSSV: ${currentPersona.studentId}`
                    : 'Cán bộ Trường EIU'}
                </span>
                <span aria-hidden="true">•</span>
                <span>{facultyMeta.nameVi}</span>
                <span aria-hidden="true">•</span>
                <span>{primaryBranch.name}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              className="min-h-[44px] px-4 py-2 bg-[#FCB900] hover:bg-[#eab000] active:scale-[0.98] text-[#02294E] text-xs font-extrabold uppercase tracking-wider font-eiu-display inline-flex items-center gap-2 cursor-pointer transition-transform duration-100 ease-out motion-reduce:transition-none motion-reduce:transform-none"
            >
              <QrCode className="w-4 h-4" />
              <span>Mã QR Hội viên</span>
            </button>

            <button
              type="button"
              onClick={() => setSupportModalState({ open: true })}
              className="min-h-[44px] px-4 py-2 bg-white/12 hover:bg-white/20 active:scale-[0.98] border border-white/25 text-white text-xs font-bold font-eiu-display inline-flex items-center gap-2 cursor-pointer transition-transform duration-100 ease-out motion-reduce:transition-none motion-reduce:transform-none"
            >
              <HelpCircle className="w-4 h-4 text-[#00BCFF]" />
              <span>Góp ý và Hỗ trợ</span>
            </button>
          </div>
        </div>
      </section>

      {/* ====================================================================
          THANH 5 TAB NGANG CỐ ĐỊNH (TOÀN KHUNG 1200PX)
         ==================================================================== */}
      <div className="sticky top-[78px] z-30 bg-white border-b border-slate-200 shadow-2xs">
        <nav
          aria-label="Phân mục Hồ sơ Hội viên"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 flex items-center gap-1 sm:gap-2 overflow-x-auto"
        >
          {PORTAL_TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={isSelected ? 'page' : undefined}
                onClick={() => setActiveTab(tab.id)}
                className={`relative min-h-[48px] px-3 sm:px-4 py-3 text-xs sm:text-[13px] font-bold whitespace-nowrap shrink-0 cursor-pointer font-eiu-display transition-colors ${
                  isSelected
                    ? 'text-[#C10230]'
                    : 'text-[#133F68] hover:text-[#A68556]'
                }`}
              >
                <span>{tab.label}</span>
                {tab.id === 'applications' && portalState.awardApplications.length > 0 && (
                  <span className="ml-1.5 px-1.5 py-0.5 bg-[#0054A6] text-white text-[10.5px] font-eiu-serif rounded-full">
                    {portalState.awardApplications.length}
                  </span>
                )}
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-2 right-2 h-[3px] bg-[#C10230]"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* ====================================================================
          NỘI DUNG TỪNG PHÂN MỤC (PROGRESSIVE DISCLOSURE)
         ==================================================================== */}
      <div
        ref={contentTopRef}
        className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6 scroll-mt-32"
      >
        <OverviewAndSv5tTabs
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          currentPersona={currentPersona}
          facultyMeta={facultyMeta}
          emailDecoded={emailDecoded}
          mssvDecoded={mssvDecoded}
          primaryBranch={primaryBranch}
          activeClubs={activeClubs}
          metCriteriaCount={metCriteriaCount}
          effectiveGpa={effectiveGpa}
          weightedYearGpa={weightedYearGpa}
          totalVolunteerDays={totalVolunteerDays}
          personalCerts={personalCerts}
          openEventsCount={openEventsCount}
          sv5tTruongProgram={sv5tTruongProgram}
          sv5tApplication={sv5tApplication}
          setActiveAwardProgram={setActiveAwardProgram}
          setActiveModalContest={setActiveModalContest}
          portalState={portalState}
          updatePortalState={updatePortalState}
          displayPhone={displayPhone}
          displayBio={displayBio}
          isEditingContact={isEditingContact}
          setIsEditingContact={setIsEditingContact}
          contactPhoneInput={contactPhoneInput}
          setContactPhoneInput={setContactPhoneInput}
          contactBioInput={contactBioInput}
          setContactBioInput={setContactBioInput}
          contactSavedNotice={contactSavedNotice}
          setContactSavedNotice={setContactSavedNotice}
          handleSaveContactInfo={handleSaveContactInfo}
          sv5tStandards={sv5tStandards}
          expandedPillarId={expandedPillarId}
          setExpandedPillarId={setExpandedPillarId}
          handleQuarterInputChange={handleQuarterInputChange}
          handleQuarterBlur={handleQuarterBlur}
          showAddEvidenceForm={showAddEvidenceForm}
          setShowAddEvidenceForm={setShowAddEvidenceForm}
          evCriterion={evCriterion}
          setEvCriterion={setEvCriterion}
          evCategoryLabel={evCategoryLabel}
          setEvCategoryLabel={setEvCategoryLabel}
          evTitle={evTitle}
          setEvTitle={setEvTitle}
          evIssuer={evIssuer}
          setEvIssuer={setEvIssuer}
          evDate={evDate}
          setEvDate={setEvDate}
          evCode={evCode}
          setEvCode={setEvCode}
          evFormError={evFormError}
          setEvFormError={setEvFormError}
          handleAddEvidence={handleAddEvidence}
          handleDeleteEvidence={handleDeleteEvidence}
        />

        <ApplicationsActivitiesAndCertsTabs
          activeTab={activeTab}
          currentPersona={currentPersona}
          portalState={portalState}
          awardFilter={awardFilter}
          setAwardFilter={setAwardFilter}
          setActiveAwardProgram={setActiveAwardProgram}
          activitySubFilter={activitySubFilter}
          setActivitySubFilter={setActivitySubFilter}
          portalQuizFilter={portalQuizFilter}
          setPortalQuizFilter={setPortalQuizFilter}
          registeredEvents={registeredEvents}
          handleCancelRegisteredEvent={handleCancelRegisteredEvent}
          contestAttempts={contestAttempts}
          passedContests={passedContests}
          setActiveModalContest={setActiveModalContest}
          setQrModalOpen={setQrModalOpen}
          setSupportModalState={setSupportModalState}
          personalCerts={personalCerts}
          certVolunteerDays={certVolunteerDays}
          setPreviewCert={setPreviewCert}
          setTranscriptOpen={setTranscriptOpen}
        />
      </div>

      {/* ====================================================================
          CÁC HỘP THOẠI CHỨC NĂNG (MODALS)
         ==================================================================== */}
      <MemberQrPassModal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        persona={currentPersona}
        facultyName={facultyMeta.nameVi}
        unitName={primaryBranch.name}
      />

      <SupportTicketModal
        open={supportModalState.open}
        onClose={() => setSupportModalState({ open: false })}
        personaName={currentPersona.fullName}
        prefillCategory={supportModalState.prefillCategory}
        prefillContent={supportModalState.prefillContent}
        voiceTickets={portalState.voiceTickets}
        onSubmitTicket={handleSubmitTicket}
      />

      <AwardApplicationModal
        program={activeAwardProgram}
        existingApplication={
          activeAwardProgram
            ? portalState.awardApplications.find(
                (a) => a.programId === activeAwardProgram.id
              )
            : undefined
        }
        liveSnapshot={liveSnapshot}
        personalCerts={personalCerts}
        externalEvidences={portalState.externalEvidences}
        onClose={() => setActiveAwardProgram(null)}
        onSubmitApplication={handleSubmitAwardApplication}
        onRequestWithdraw={(appId) => setWithdrawAppId(appId)}
      />

      <CertificateViewerModal
        cert={previewCert}
        onClose={() => setPreviewCert(null)}
      />

      <TranscriptModal
        open={transcriptOpen}
        onClose={() => setTranscriptOpen(false)}
        persona={currentPersona}
        facultyName={facultyMeta.nameVi}
        majorName={currentPersona.majorName || mssvDecoded.majorName}
        branchName={primaryBranch.name}
        activeClubs={activeClubs}
        effectiveGpa={effectiveGpa}
        ethicsScore={ethicsScore}
        totalVolunteerDays={totalVolunteerDays}
        metCriteriaCount={metCriteriaCount}
        personalCerts={personalCerts}
        externalEvidences={portalState.externalEvidences}
      />

      <ContestExamModal
        contest={activeModalContest}
        attempt={
          activeModalContest ? contestAttempts[activeModalContest.id] : undefined
        }
        onClose={() => setActiveModalContest(null)}
        onSaveAttempt={saveContestAttempt}
      />

      <ConfirmDialog
        open={withdrawAppId !== null}
        variant="danger"
        title="Xác nhận rút hồ sơ xét chọn"
        description="Bạn có chắc muốn rút hồ sơ đang chờ sơ duyệt Cấp 1 để cập nhật bổ sung thông tin hoặc minh chứng không?"
        confirmLabel="Rút hồ sơ"
        onCancel={() => setWithdrawAppId(null)}
        onConfirm={handleConfirmWithdrawApplication}
      />
    </div>
  );
}

function StudentPortalSearchBridge() {
  const searchParams = useSearchParams();
  const rawTab = searchParams.get('tab');

  let mappedTab: PortalTab = 'overview';
  let subView: 'gpa' | 'quiz' | 'voice' | undefined;

  switch (rawTab) {
    case 'sv5t':
      mappedTab = 'sv5t';
      break;
    case 'gpa':
      mappedTab = 'sv5t';
      subView = 'gpa';
      break;
    case 'applications':
      mappedTab = 'applications';
      break;
    case 'activities':
      mappedTab = 'activities';
      break;
    case 'quiz':
      mappedTab = 'activities';
      subView = 'quiz';
      break;
    case 'certificates':
    case 'certs':
      mappedTab = 'certificates';
      break;
    case 'voice':
      mappedTab = 'overview';
      subView = 'voice';
      break;
    case 'overview':
    case 'idcard':
    default:
      mappedTab = 'overview';
      break;
  }

  return <StudentPortalContent initialTab={mappedTab} initialSubView={subView} />;
}

export default function StudentPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1200px] mx-auto px-4 py-16 text-center text-sm text-slate-500">
          Đang tải Hồ sơ Hội viên EIU...
        </div>
      }
    >
      <StudentPortalSearchBridge />
    </Suspense>
  );
}
