import { ISSUED_CERTIFICATES } from '@/data/mock-data';
import type {
  EventItem,
  FacultyCode,
  IssuedCertificateRecord,
  OfficeAssetItem,
  PlanSubmissionItem,
  StaffMember,
} from '@/types';

export const ROLE_SESSION_KEY = 'hsv_eiu_role_session_v1';
export const REGISTERED_EVENTS_KEY = 'hsv_eiu_registered_events_v2';
export const LEGACY_REGISTERED_EVENTS_KEY = 'hsv_eiu_registered_events_v1';
export const CONTEST_ATTEMPTS_KEY = 'hsv_eiu_contest_attempts_v2';
export const LEGACY_CONTEST_ATTEMPTS_KEY = 'hsv_eiu_contest_attempts_v1';
export const ISSUED_CERTS_KEY = 'hsv_eiu_issued_certs_v1';
export const WORKSPACE_STATE_KEY = 'hsv_eiu_workspace_state_v1';
export const PORTAL_STATE_KEY = 'hsv_eiu_portal_state_v1';
export const SEQ_COUNTERS_KEY = 'hsv_eiu_seq_counters_v1';

export const STORAGE_SYNC_EVENT = 'hsv-eiu-storage-sync';

export interface RoleSessionRecord {
  personaId: string;
  positionId: string;
}

export interface QuarterInputStr {
  quarterName: string;
  creditsStr: string;
  gpaStr: string;
}

export interface VoiceTicketRecord {
  id: string;
  recipient: 'BKT' | 'BAN_TGPT';
  category: string;
  isAnonymous: boolean;
  senderFullName?: string;
  senderStudentId?: string;
  content: string;
  createdAt: string;
  status: string;
}

export type Sv5tCriterionKey =
  | 'Đạo đức tốt'
  | 'Học tập tốt'
  | 'Thể lực tốt'
  | 'Tình nguyện tốt'
  | 'Hội nhập tốt';

export interface ExternalEvidenceRecord {
  id: string;
  criterion: Sv5tCriterionKey;
  categoryLabel: string;
  title: string;
  issuer: string;
  issuedDate: string;
  referenceCode?: string;
}

export interface AwardApplicationSnapshot {
  fullName: string;
  studentId: string;
  email: string;
  phone: string;
  facultyName: string;
  majorName: string;
  cohortText: string;
  unitName: string;
  effectiveGpa: string;
  ethicsScore: number;
  volunteerDays: string;
  metCriteriaCount: number;
}

export interface SubmittedAwardApplication {
  id: string;
  programId: string;
  programTitle: string;
  categoryLabel: string;
  submittedAt: string;
  reviewStage: 1 | 2 | 3;
  statusLabel: string;
  autoFilledSnapshot: AwardApplicationSnapshot;
  attachedCertCodes: string[];
  attachedEvidenceIds: string[];
  statement: string;
}

export interface PortalPersonaState {
  quarters: QuarterInputStr[];
  cumulativeGpaStr: string;
  dossierSubmitted: boolean;
  submittedAt?: string;
  voiceTickets: VoiceTicketRecord[];
  phoneOverride?: string;
  bioNote?: string;
  externalEvidences: ExternalEvidenceRecord[];
  awardApplications: SubmittedAwardApplication[];
}

export interface Sv5tCandidateRecord {
  id: string;
  studentId: string;
  fullName: string;
  branchCode: string;
  facultyCode: FacultyCode;
  ethicsScore: number;
  gpaMax: number;
  volunteerDays: number;
  subCriteriaCount: number;
  englishLevel: string;
  isTop10Eligible: boolean;
  reviewStage: 1 | 2 | 3;
  fromPortalPersonaId?: string;
}

export const INITIAL_SV5T_CANDIDATES: Sv5tCandidateRecord[] = [
  {
    id: 'cand-01',
    studentId: '2431200018',
    fullName: 'Trần Nguyễn Minh Anh',
    branchCode: '24CNTT01',
    facultyCode: 'CIT',
    ethicsScore: 94,
    gpaMax: 3.68,
    volunteerDays: 14.5,
    subCriteriaCount: 9,
    englishLevel: 'IELTS 6.5 (B2)',
    isTop10Eligible: true,
    reviewStage: 3,
  },
  {
    id: 'cand-02',
    studentId: '2532300042',
    fullName: 'Lê Hoàng Bảo Trâm',
    branchCode: '25QTKD01',
    facultyCode: 'BBS',
    ethicsScore: 92,
    gpaMax: 3.55,
    volunteerDays: 12.0,
    subCriteriaCount: 8,
    englishLevel: 'Chuẩn B1 + Kỹ năng PL3',
    isTop10Eligible: true,
    reviewStage: 2,
  },
  {
    id: 'cand-03',
    studentId: '2531300019',
    fullName: 'Nguyễn Phúc Khang',
    branchCode: '25KT01',
    facultyCode: 'SET',
    ethicsScore: 89,
    gpaMax: 3.42,
    volunteerDays: 9.5,
    subCriteriaCount: 6,
    englishLevel: '02 khóa ngoại ngữ EIU',
    isTop10Eligible: false,
    reviewStage: 2,
  },
  {
    id: 'cand-04',
    studentId: '2533100088',
    fullName: 'Phạm Ngọc Thảo Vy',
    branchCode: '25KHSK01',
    facultyCode: 'SNS',
    ethicsScore: 91,
    gpaMax: 3.48,
    volunteerDays: 16.0,
    subCriteriaCount: 8,
    englishLevel: 'Chuẩn B1 + ASEAN Exchange',
    isTop10Eligible: true,
    reviewStage: 1,
  },
  {
    id: 'cand-05',
    studentId: '2531200105',
    fullName: 'Võ Minh Quân',
    branchCode: '25CNTT02',
    facultyCode: 'CIT',
    ethicsScore: 86,
    gpaMax: 3.12,
    volunteerDays: 6.5,
    subCriteriaCount: 5,
    englishLevel: 'Chuẩn B1 + Cuộc thi TA',
    isTop10Eligible: false,
    reviewStage: 1,
  },
];

export interface WorkspaceStoredState {
  eventOverrides: Record<
    string,
    Pick<
      EventItem,
      'preApprovalStatus' | 'certWorkflowStatus' | 'decisionNumber' | 'slaDaysRemaining'
    >
  >;
  candidateStages: Record<string, 1 | 2 | 3>;
  planStages: Record<string, PlanSubmissionItem['stage']>;
  assetOverrides: Record<
    string,
    Pick<
      OfficeAssetItem,
      'status' | 'availableQty' | 'borrowerUnit' | 'borrowerName' | 'dueDate'
    >
  >;
  nextDecisionSeq: number;
  votesByPersona: Record<string, Record<string, 'APPROVE' | 'REJECT' | 'ABSTAIN'>>;
}

export function emitStorageSync() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(STORAGE_SYNC_EVENT));
}

export function subscribeStorageSync(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener(STORAGE_SYNC_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(STORAGE_SYNC_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function getStorageSnapshot(key: string): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

export function getServerEmptySnapshot(): string {
  return '';
}

export function readJsonStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJsonStorage<T>(key: string, value: T, notify = true) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    if (notify) {
      emitStorageSync();
    }
  } catch {
    // Bỏ qua lỗi hạn mức bộ nhớ trình duyệt
  }
}

/**
 * Cấp mã định danh đơn điệu toàn cục (không bao giờ lùi lại khi rút hồ sơ và không trùng giữa nhiều tài khoản)
 */
export function allocateNextPortalCode(prefix: 'HS' | 'BKT' | 'TGPT'): string {
  const baseFloor: Record<'HS' | 'BKT' | 'TGPT', number> = {
    HS: 2610,
    BKT: 2602,
    TGPT: 2600,
  };
  const counters = readJsonStorage<Partial<Record<'HS' | 'BKT' | 'TGPT', number>>>(
    SEQ_COUNTERS_KEY,
    {}
  );

  // Rà soát các mã đã tồn tại trong PORTAL_STATE_KEY để tránh trùng với dữ liệu cũ
  let maxObserved = Math.max(baseFloor[prefix], counters[prefix] || 0);
  const allPortal = readJsonStorage<Record<string, PortalPersonaState>>(
    PORTAL_STATE_KEY,
    {}
  );
  const pattern = new RegExp(`^#${prefix}-(\\d+)$`);

  for (const state of Object.values(allPortal)) {
    if (!state) continue;
    for (const app of state.awardApplications || []) {
      const m = app.id?.match(pattern);
      if (m) maxObserved = Math.max(maxObserved, Number(m[1]));
    }
    for (const tk of state.voiceTickets || []) {
      const m = tk.id?.match(pattern);
      if (m) maxObserved = Math.max(maxObserved, Number(m[1]));
    }
  }

  const nextNum = maxObserved + 1;
  writeJsonStorage(
    SEQ_COUNTERS_KEY,
    { ...counters, [prefix]: nextNum },
    false
  );
  return `#${prefix}-${nextNum}`;
}

/**
 * Tính số hiệu Quyết định tiếp theo đảm bảo luôn lớn hơn mọi Quyết định đã ban hành (>= 36)
 */
export function getNextAvailableDecisionSeq(
  storedSeq?: number,
  extraCerts?: IssuedCertificateRecord[]
): number {
  let maxNum = 35;
  const all = extraCerts
    ? [...extraCerts, ...ISSUED_CERTIFICATES]
    : getAllCertificates();
  for (const cert of all) {
    const m = cert.decisionNumber.match(/^(\d+)\//);
    if (m) {
      maxNum = Math.max(maxNum, Number(m[1]));
    }
  }
  return Math.max(storedSeq || 0, maxNum + 1);
}

export function getApplicationStageStatusLabel(stage: 1 | 2 | 3): string {
  if (stage === 3) {
    return 'Cấp 3 – Thường trực HSV Trường đã chốt duyệt công nhận';
  }
  if (stage === 2) {
    return 'Cấp 2 – Cơ sở đã sơ duyệt, chờ Ban Chuyên môn thẩm định';
  }
  return 'Cấp 1 – Đang chờ Cơ sở Hội sơ duyệt';
}

function inferFacultyFromSnapshot(snap: AwardApplicationSnapshot): FacultyCode {
  const f = snap.facultyName.toLowerCase();
  if (f.includes('công nghệ thông tin') || f.includes('cit')) return 'CIT';
  if (f.includes('quản trị kinh doanh') || f.includes('bbs')) return 'BBS';
  if (f.includes('kỹ thuật') || f.includes('set')) return 'SET';
  if (f.includes('sức khỏe') || f.includes('sns')) return 'SNS';
  return 'OTHER';
}

/**
 * Gộp ứng viên SV5T tĩnh cùng các hồ sơ SV5T thực tế do sinh viên nộp từ /portal
 * để nối thông luồng xét duyệt 3 cấp hai chiều (/portal <-> /workspace)
 */
export function buildMergedSv5tCandidates(
  portalRaw: string,
  candidateStages: Record<string, 1 | 2 | 3>
): Sv5tCandidateRecord[] {
  const dynamicCandidates: Sv5tCandidateRecord[] = [];
  const staticMssvSet = new Set(INITIAL_SV5T_CANDIDATES.map((c) => c.studentId));

  if (portalRaw) {
    try {
      const parsed = JSON.parse(portalRaw) as Record<string, PortalPersonaState>;
      for (const [personaId, state] of Object.entries(parsed)) {
        const sv5tApp = (state?.awardApplications || []).find(
          (a) => a.programId === 'prog-sv5t-truong-2026'
        );
        if (!sv5tApp) continue;
        const snap = sv5tApp.autoFilledSnapshot;
        if (!snap || staticMssvSet.has(snap.studentId)) continue;

        const candId = `portal-sv5t-${personaId}`;
        const effectiveStage =
          candidateStages[candId] || sv5tApp.reviewStage || 1;
        const gpaNum = Number(snap.effectiveGpa) || 0;
        const volNum = Number(snap.volunteerDays) || 0;
        const subCount = Math.max(snap.metCriteriaCount, 5);
        const branchToken = snap.unitName.split('/')[0]?.trim() || snap.unitName;
        const branchMatch = branchToken.match(/\b(\d{2}[A-ZĐ]+\d{2})\b/);

        dynamicCandidates.push({
          id: candId,
          studentId: snap.studentId,
          fullName: snap.fullName,
          branchCode: branchMatch ? branchMatch[1] : branchToken.slice(0, 18),
          facultyCode: inferFacultyFromSnapshot(snap),
          ethicsScore: snap.ethicsScore || 85,
          gpaMax: gpaNum,
          volunteerDays: volNum,
          subCriteriaCount: subCount,
          englishLevel: 'Minh chứng Hồ sơ số EIU',
          isTop10Eligible: gpaNum >= 3.4 && volNum >= 10 && subCount >= 8,
          reviewStage: effectiveStage,
          fromPortalPersonaId: personaId,
        });
      }
    } catch {
      // Bỏ qua dữ liệu JSON lỗi
    }
  }

  const baseMapped = INITIAL_SV5T_CANDIDATES.map((cand) => {
    const override = candidateStages[cand.id];
    return override ? { ...cand, reviewStage: override } : cand;
  });

  return [...dynamicCandidates, ...baseMapped];
}

/**
 * Khi Cán bộ Hội duyệt nâng cấp hồ sơ SV5T trên /workspace, cập nhật ngược về trạng thái hồ sơ trên /portal
 */
export function syncSv5tStageToPortal(
  personaId: string | undefined,
  newStage: 1 | 2 | 3
) {
  if (!personaId) return;
  const all = readJsonStorage<Record<string, PortalPersonaState>>(
    PORTAL_STATE_KEY,
    {}
  );
  const current = all[personaId];
  if (!current || !Array.isArray(current.awardApplications)) return;

  const updatedApps = current.awardApplications.map((app) =>
    app.programId === 'prog-sv5t-truong-2026'
      ? {
          ...app,
          reviewStage: newStage,
          statusLabel: getApplicationStageStatusLabel(newStage),
        }
      : app
  );
  writeJsonStorage(
    PORTAL_STATE_KEY,
    {
      ...all,
      [personaId]: {
        ...current,
        awardApplications: updatedApps,
      },
    },
    true
  );
}

/**
 * Áp dụng eventOverrides từ /workspace lên danh sách sự kiện gốc
 */
export function applyWorkspaceEventOverrides(
  events: EventItem[],
  workspaceRaw: string
): EventItem[] {
  if (!workspaceRaw) return events;
  try {
    const parsed = JSON.parse(workspaceRaw) as Partial<WorkspaceStoredState>;
    const overrides = parsed?.eventOverrides;
    if (!overrides || Object.keys(overrides).length === 0) return events;
    return events.map((ev) => {
      const ov = overrides[ev.id];
      return ov ? { ...ev, ...ov } : ev;
    });
  } catch {
    return events;
  }
}

export function getContestDraftKey(personaId: string, contestId: string) {
  return `hsv_eiu_contest_draft_v2_${personaId}_${contestId}`;
}

export function getRegisteredEventsMap(): Record<string, string[]> {
  if (typeof window === 'undefined') return {};
  const map = readJsonStorage<Record<string, string[]>>(REGISTERED_EVENTS_KEY, {});
  if (Object.keys(map).length > 0) return map;

  // Di trú dữ liệu phiên bản cũ sang tài khoản mặc định đầu tiên nếu tồn tại
  const legacy = readJsonStorage<string[]>(LEGACY_REGISTERED_EVENTS_KEY, []);
  if (Array.isArray(legacy) && legacy.length > 0) {
    const migrated = { 'staff-01': legacy };
    writeJsonStorage(REGISTERED_EVENTS_KEY, migrated, false);
    return migrated;
  }
  return {};
}

export function getRegisteredEventIds(personaId: string): string[] {
  const map = getRegisteredEventsMap();
  const list = map[personaId];
  return Array.isArray(list) ? list : [];
}

export function setRegisteredEventIds(personaId: string, eventIds: string[]) {
  const map = getRegisteredEventsMap();
  const next = { ...map, [personaId]: Array.from(new Set(eventIds)) };
  writeJsonStorage(REGISTERED_EVENTS_KEY, next, true);
}

export function getDynamicIssuedCerts(): IssuedCertificateRecord[] {
  const list = readJsonStorage<IssuedCertificateRecord[]>(ISSUED_CERTS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function appendDynamicIssuedCerts(newCerts: IssuedCertificateRecord[]) {
  if (newCerts.length === 0) return;
  const existing = getDynamicIssuedCerts();
  const seen = new Set(existing.map((c) => c.certCode));
  const merged = [...existing];
  for (const cert of newCerts) {
    if (!seen.has(cert.certCode)) {
      seen.add(cert.certCode);
      merged.push(cert);
    }
  }
  writeJsonStorage(ISSUED_CERTS_KEY, merged, true);
}

export function getAllCertificates(): IssuedCertificateRecord[] {
  const dynamicCerts = getDynamicIssuedCerts();
  if (dynamicCerts.length === 0) return ISSUED_CERTIFICATES;
  const seen = new Set(ISSUED_CERTIFICATES.map((c) => c.certCode));
  const extra = dynamicCerts.filter((c) => !seen.has(c.certCode));
  return [...extra, ...ISSUED_CERTIFICATES];
}

export function mergeDynamicCertificatesRaw(
  dynamicCertsRaw: string
): IssuedCertificateRecord[] {
  if (!dynamicCertsRaw) return ISSUED_CERTIFICATES;
  try {
    const parsed = JSON.parse(dynamicCertsRaw) as IssuedCertificateRecord[];
    if (!Array.isArray(parsed) || parsed.length === 0) return ISSUED_CERTIFICATES;
    const seen = new Set(ISSUED_CERTIFICATES.map((c) => c.certCode));
    return [
      ...parsed.filter((c) => !seen.has(c.certCode)),
      ...ISSUED_CERTIFICATES,
    ];
  } catch {
    return ISSUED_CERTIFICATES;
  }
}

export function getDefaultPortalPersonaState(
  persona: StaffMember
): PortalPersonaState {
  const presets: Record<
    string,
    { q: [string, string][]; cum: string; baseNotes?: string }
  > = {
    'staff-01': {
      q: [
        ['12', '3.55'],
        ['14', '3.42'],
        ['12', '3.60'],
        ['0', '0'],
      ],
      cum: '3.48',
    },
    'student-demo': {
      q: [
        ['12', '3.18'],
        ['12', '2.96'],
        ['12', '3.15'],
        ['0', '0'],
      ],
      cum: '3.08',
    },
    'staff-02': {
      q: [
        ['12', '3.40'],
        ['14', '3.35'],
        ['12', '3.45'],
        ['0', '0'],
      ],
      cum: '3.38',
    },
    'staff-03': {
      q: [
        ['12', '3.32'],
        ['14', '3.28'],
        ['12', '3.38'],
        ['0', '0'],
      ],
      cum: '3.30',
    },
  };

  const preset = presets[persona.id] || {
    q: [
      ['12', '3.25'],
      ['14', '3.10'],
      ['12', '3.22'],
      ['0', '0'],
    ],
    cum: '3.16',
  };

  const defaultEvidences: ExternalEvidenceRecord[] =
    persona.id === 'student-demo'
      ? [
          {
            id: 'ext-ev-default-1',
            criterion: 'Hội nhập tốt',
            categoryLabel: 'Chứng chỉ ngoại ngữ',
            title:
              'Chứng chỉ tiếng Anh IELTS 6.0 (Chuẩn B2 Khung tham chiếu châu Âu)',
            issuer: 'IDP Education Việt Nam',
            issuedDate: '15/08/2026',
            referenceCode: '26VN004819',
          },
        ]
      : [
          {
            id: 'ext-ev-default-2',
            criterion: 'Học tập tốt',
            categoryLabel: 'Nghiên cứu khoa học',
            title:
              'Báo cáo tham luận Hội thảo Sinh viên Nghiên cứu Khoa học EIU',
            issuer: 'Phòng Quản lý Nghiên cứu Khoa học EIU',
            issuedDate: '10/09/2026',
            referenceCode: 'EIU-NCKH-2026',
          },
        ];

  return {
    quarters: [
      {
        quarterName: 'Học kỳ Thu (Quarter 1)',
        creditsStr: preset.q[0][0],
        gpaStr: preset.q[0][1],
      },
      {
        quarterName: 'Học kỳ Đông (Quarter 2)',
        creditsStr: preset.q[1][0],
        gpaStr: preset.q[1][1],
      },
      {
        quarterName: 'Học kỳ Xuân (Quarter 3)',
        creditsStr: preset.q[2][0],
        gpaStr: preset.q[2][1],
      },
      {
        quarterName: 'Học kỳ Hè (Tùy chọn — nhập 0 nếu không học)',
        creditsStr: preset.q[3][0],
        gpaStr: preset.q[3][1],
      },
    ],
    cumulativeGpaStr: preset.cum,
    dossierSubmitted: false,
    voiceTickets: [],
    externalEvidences: defaultEvidences,
    awardApplications: [],
  };
}

export function getPortalPersonaState(
  persona: StaffMember
): PortalPersonaState {
  const defaults = getDefaultPortalPersonaState(persona);
  const all = readJsonStorage<Record<string, PortalPersonaState>>(
    PORTAL_STATE_KEY,
    {}
  );
  const stored = all[persona.id];
  if (stored && Array.isArray(stored.quarters) && stored.quarters.length === 4) {
    return {
      ...defaults,
      ...stored,
      voiceTickets: Array.isArray(stored.voiceTickets)
        ? stored.voiceTickets
        : defaults.voiceTickets,
      externalEvidences: Array.isArray(stored.externalEvidences)
        ? stored.externalEvidences
        : defaults.externalEvidences,
      awardApplications: Array.isArray(stored.awardApplications)
        ? stored.awardApplications
        : defaults.awardApplications,
    };
  }
  return defaults;
}

export function savePortalPersonaState(
  personaId: string,
  state: PortalPersonaState
) {
  const all = readJsonStorage<Record<string, PortalPersonaState>>(
    PORTAL_STATE_KEY,
    {}
  );
  writeJsonStorage(
    PORTAL_STATE_KEY,
    { ...all, [personaId]: state },
    true
  );
}

export function getWorkspaceStoredState(): WorkspaceStoredState | null {
  return readJsonStorage<WorkspaceStoredState | null>(WORKSPACE_STATE_KEY, null);
}

export function saveWorkspaceStoredState(state: WorkspaceStoredState) {
  writeJsonStorage(WORKSPACE_STATE_KEY, state, true);
}

export function clearWorkspaceStoredState() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(WORKSPACE_STATE_KEY);
    window.localStorage.removeItem(ISSUED_CERTS_KEY);
    emitStorageSync();
  } catch {
    // Bỏ qua lỗi storage
  }
}
