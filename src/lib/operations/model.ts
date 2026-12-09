import type {
  ClubCategory,
  ContestTopicCategory,
  DocFieldCategory,
  DocIssuingUnitCategory,
  DocTypeCategory,
  IssuedCertificateRecord,
} from '@/types';

export const AREAS = {
  vphsv: 'Văn phòng Hội Sinh viên trường',
  tg_tgpt: 'Mảng Tuyên giáo | Ban TG-PT',
  pt_tgpt: 'Mảng Phong trào | Ban TG-PT',
  tcxdh: 'Ban Tổ chức và Xây dựng Hội',
} as const;

export type Area = keyof typeof AREAS;
export const AREA_IDS = Object.keys(AREAS) as Area[];

export const VICE_CHAIRS = {
  pcttt: 'Phó Chủ tịch thường trực',
  pct_tbkt: 'Phó Chủ tịch, Trưởng Ban Kiểm tra',
} as const;
export type ViceChair = keyof typeof VICE_CHAIRS;
export const VICE_IDS = Object.keys(VICE_CHAIRS) as ViceChair[];

export interface Account {
  id: string;
  name: string;
  area?: Area;
  unitId?: string;
  password?: { salt: string; digest: string };
}

export type BranchFacultyShort = 'QTKD' | 'CNTT' | 'KT' | 'KHSK';

export interface Unit {
  id: string;
  name: string;
  kind: 'branch' | 'club';
  archived?: boolean;
  code?: string;
  unitSubType?: 'branch' | 'clb' | 'doi' | 'nhom';
  cohort?: number;
  facultyCode?: BranchFacultyShort;
  clubCategory?: ClubCategory;
}

export function unitMemberRole(unit?: Unit) {
  if (unit?.kind === 'branch') return 'Hội viên';
  return unit?.unitSubType === 'doi' ? 'Đội viên' : 'Thành viên';
}

export interface Member {
  id: string;
  email: string;
  name: string;
  studentId: string;
  contact: string;
  cohort?: number;
  faculty?: (typeof MEMBER_FACULTIES)[number];
  password?: Account['password'];
}

export const MEMBER_COHORTS = [21, 22, 23, 24, 25, 26, 27];
export const MEMBER_FACULTIES = ['BBS', 'SET', 'CIT', 'SNS'] as const;

export interface Membership {
  memberId: string;
  unitId: string;
  role: string;
  group?: 'board' | 'core';
  reference?: string;
}

export interface HistoryEntry {
  actor: string;
  at: string;
  action: string;
  note?: string;
  attachments?: Attachment[];
}

export interface Attachment {
  name: string;
  url?: string;
}

export function attachmentList(files?: Attachment[], legacy?: Attachment) {
  return files ?? (legacy ? [legacy] : []);
}

export const CONTENT_LABELS = {
  document: 'Văn bản',
  news: 'Tin tức',
  event: 'Sự kiện',
  contest: 'Cuộc thi',
} as const;
export type ContentKind = keyof typeof CONTENT_LABELS;
export const CONTENT_AREA: Record<ContentKind, Area> = {
  document: 'vphsv',
  news: 'tg_tgpt',
  event: 'pt_tgpt',
  contest: 'pt_tgpt',
};
export type ContentStatus =
  | 'draft'
  | 'review'
  | 'approved'
  | 'published'
  | 'internal'
  | 'returned'
  | 'rejected';

export type EditorBlockType = 'heading' | 'paragraph' | 'bullets' | 'quote' | 'image';

export interface EditorBlock {
  id: string;
  type: EditorBlockType;
  text: string;
  caption?: string;
}

export type ContestQuestionType = 'single' | 'multiple' | 'boolean' | 'essay';

export interface ContestQuestionDraft {
  id: string;
  type: ContestQuestionType;
  prompt: string;
  options: string[];
  correctIndexes: number[];
  essayGuideline?: string;
}

export interface Content {
  id: string;
  kind: ContentKind;
  title: string;
  description: string;
  status: ContentStatus;
  visibility: 'internal' | 'public';
  date: string;
  end?: string;
  location?: string;
  capacity?: number;
  number?: string;
  direction?: 'in' | 'out';
  docType?: DocTypeCategory;
  docField?: DocFieldCategory;
  effectiveDate?: string;
  issuingBody?: string;
  issuingUnitCategory?: DocIssuingUnitCategory;
  advisingBody?: string;
  signerName?: string;
  signerTitle?: string;
  attachment?: Attachment;
  attachments?: Attachment[];
  blocks?: EditorBlock[];
  contentHtml?: string;
  editorMode?: 'module' | 'advanced';
  imageUrl?: string;
  newsCategory?: 'TIN_HOAT_DONG' | 'SINH_VIEN_5_TOT' | 'TUYEN_TRUYEN' | 'THONG_BAO';
  newsLevel?: 'CAP_TRUONG' | 'CO_SO_HOI';
  leadQuote?: string;
  sv5tCriterion?: 'Đạo đức tốt' | 'Học tập tốt' | 'Thể lực tốt' | 'Tình nguyện tốt' | 'Hội nhập tốt';
  volunteerDays?: number;
  volunteerApproval?: string;
  hasTrainingPoints?: boolean;
  locationArea?: 'EIU' | 'HCM' | 'OTHER';
  timeSlot?: 'MORNING' | 'AFTERNOON' | 'EVENING' | 'MULTI_DAY';
  completed?: boolean;
  resultDismissed?: boolean;
  topic?: ContestTopicCategory;
  durationMinutes?: number;
  passScore?: number;
  maxAttempts?: number;
  shuffleQuestions?: boolean;
  contestQuestions?: ContestQuestionDraft[];
  quiz?: { question: string; options: string[]; correct: number };
  history: HistoryEntry[];
  workUpdates?: HistoryEntry[];
}

export const DOSSIER_LABELS = {
  award: 'Khen thưởng',
  sv5t: 'Sinh viên 5 tốt',
  collective: 'Tập thể Sinh viên 5 tốt',
  certificate: 'Cấp giấy chứng nhận',
} as const;
export type DossierKind = keyof typeof DOSSIER_LABELS;
export type DossierStatus =
  | 'base'
  | 'organize'
  | 'expert'
  | 'office'
  | 'approval'
  | 'issuing'
  | 'issued'
  | 'returned';

export type CertificateSnapshot = IssuedCertificateRecord & { memberId: string };

export interface Dossier {
  id: string;
  kind: DossierKind;
  title: string;
  description: string;
  unitId?: string;
  memberId?: string;
  eventId?: string;
  recipients?: string[];
  certificates?: CertificateSnapshot[];
  evidence?: Attachment;
  attachments?: Attachment[];
  status: DossierStatus;
  previousStep?: DossierStatus;
  council?: string;
  decision?: string;
  history: HistoryEntry[];
}

export const LEADERSHIP_ACCOUNTS = { ct: 'Chủ tịch', ...VICE_CHAIRS } as const;
export type LeadershipAccount = keyof typeof LEADERSHIP_ACCOUNTS;

export const MEETING_ROOMS = {
  '200.B03': { name: 'Hội trường lớn', capacity: 500 },
  '109.B08': { name: 'Phòng Đa năng 1', capacity: 80 },
  '111.B08': { name: 'Phòng Đa năng 2', capacity: 80 },
  '101.B03': { name: 'Phòng Hội nghị', capacity: 50 },
} as const;
export type MeetingRoom = keyof typeof MEETING_ROOMS;
export const ROOM_SESSIONS = ['Sáng', 'Chiều', 'Tối'] as const;
export type RoomSession = typeof ROOM_SESSIONS[number];

export const TICKET_LABELS = {
  office: 'Hỗ trợ hành chính',
  event: 'Hỗ trợ sự kiện',
  creative: 'Yêu cầu ấn phẩm',
  membership: 'Thêm thành viên',
  transfer: 'Chuyển sinh hoạt Hội',
  organization: 'Hỗ trợ tổ chức',
  loan: 'Mượn tài sản',
  room: 'Đặt phòng',
  consultation: 'Trình xin ý kiến Thường trực',
  inspection: 'Kiến nghị kiểm tra',
} as const;
export type TicketKind = keyof typeof TICKET_LABELS;
export type TicketStatus = 'new' | 'working' | 'returned' | 'done' | 'approved' | 'borrowed' | 'rejected';
export const TICKET_DESTINATION: Record<TicketKind, Area | 'pct_tbkt'> = {
  office: 'vphsv',
  event: 'pt_tgpt',
  creative: 'tg_tgpt',
  membership: 'tcxdh',
  transfer: 'tcxdh',
  organization: 'tcxdh',
  loan: 'vphsv',
  room: 'vphsv',
  consultation: 'pct_tbkt',
  inspection: 'pct_tbkt',
};

export function isFacilityTicket(kind: TicketKind) {
  return kind === 'loan' || kind === 'room';
}

export interface Ticket {
  id: string;
  kind: TicketKind;
  owner: string;
  targetAccountId?: string;
  targetGroup?: 'leadership' | 'vphsv' | 'tg_tgpt' | 'pt_tgpt' | 'tcxdh' | 'unit';
  title: string;
  description: string;
  date?: string;
  end?: string;
  dueDate?: string;
  attachment?: Attachment;
  attachments?: Attachment[];
  assetId?: string;
  otherAssetName?: string;
  room?: MeetingRoom;
  roomSession?: RoomSession;
  roomStart?: string;
  roomEnd?: string;
  attendees?: number;
  consultation?: {
    area: Area;
    reviewers: LeadershipAccount[];
    assignedTo?: LeadershipAccount;
    awaitingChair?: boolean;
  };
  quantity?: number;
  applicationId?: string;
  unitId?: string;
  memberId?: string;
  supplementNote?: string;
  confirmedAt?: string;
  dismissedByChair?: boolean;
  status: TicketStatus;
  history: HistoryEntry[];
}

export interface Asset {
  id: string;
  code: string;
  name: string;
  quantity?: number;
}
export interface Task {
  id: string;
  owner: string;
  title: string;
  description?: string;
  attachments?: Attachment[];
  history?: HistoryEntry[];
  due?: string;
  done: boolean;
  status?: 'incoming' | 'working' | 'done';
  confirmedAt?: string;
  dismissedByChair?: boolean;
}
export interface Appointment {
  id: string;
  owner: string;
  title: string;
  date: string;
  endDate?: string;
  allDay?: boolean;
  category?: 'event' | 'meeting' | 'deadline' | 'personal';
  notes?: string;
  location: string;
  scope: 'own' | 'all';
}

export type NotificationPriority = 'critical' | 'important' | 'attention' | 'info';

export interface BroadcastMessage {
  id: string;
  senderId: string;
  title: string;
  body: string;
  contentHtml?: string;
  priority: NotificationPriority;
  targetUnitIds: string[];
  createdAt: string;
}
export interface Registration {
  eventId: string;
  memberId: string;
  status: 'registered' | 'waiting' | 'present';
}
export interface Checkin {
  eventId: string;
  code: string;
  until: number;
  closed: boolean;
}
export interface Recruitment {
  unitId: string;
  title: string;
  end: string;
  open: boolean;
}
export interface ActivityReport {
  id: string;
  unitId: string;
  title: string;
  period: string;
  description: string;
}
export interface Application {
  id: string;
  unitId: string;
  memberId: string;
  description: string;
  status: 'new' | 'forwarded' | 'done' | 'rejected';
}
export interface QuizResult {
  contestId: string;
  memberId: string;
  correct: boolean;
  at: string;
}

export type ContestAnswer = number[] | string;

export interface ContestAttempt {
  id: string;
  contestId: string;
  memberId: string;
  questionIds: string[];
  startedAt: number;
  deadline: number;
  answers: Record<string, ContestAnswer>;
  submittedAt?: number;
  essayScores?: Record<string, number>;
  score?: number;
  passed?: boolean;
}

export interface OperationsState {
  accounts: Account[];
  units: Unit[];
  members: Member[];
  memberships: Membership[];
  grants: Record<Area, ViceChair[]>;
  content: Content[];
  dossiers: Dossier[];
  tickets: Ticket[];
  assets: Asset[];
  tasks: Task[];
  appointments: Appointment[];
  registrations: Registration[];
  checkins: Checkin[];
  recruitments: Recruitment[];
  applications: Application[];
  reports: ActivityReport[];
  quizResults: QuizResult[];
  contestAttempts?: ContestAttempt[];
  broadcasts?: BroadcastMessage[];
  deletedPublicIds?: string[];
  publicationHistory?: Record<string, HistoryEntry[]>;
}

export function isPublicationHidden(state: OperationsState, id: string) {
  return state.deletedPublicIds?.includes(id) ?? false;
}

export function contentHistory(item: Content) {
  return item.workUpdates?.length
    ? [...item.history, ...item.workUpdates].sort((left, right) => left.at.localeCompare(right.at))
    : item.history;
}

export function contentStatusLabel(state: OperationsState, item: Content) {
  if (item.status === 'approved') return 'Chờ công bố';
  if (item.status === 'published' && isPublicationHidden(state, item.id)) return 'Đã gỡ công bố';
  return STATUS_LABELS[item.status];
}

export const REQUEST_STATUS_LABELS: Record<TicketStatus, string> = {
  new: 'Đã gửi',
  working: 'Đang xử lý',
  returned: 'Cần bổ sung thông tin',
  rejected: 'Bị từ chối',
  done: 'Đã hoàn thành',
  approved: 'Đã duyệt mượn',
  borrowed: 'Đã bàn giao',
};

export function ticketStatusLabel(ticket: Ticket) {
  if (ticket.kind === 'room' && ticket.status === 'approved') return 'Đã duyệt đặt phòng';
  if (ticket.kind === 'consultation') {
    if (ticket.consultation?.awaitingChair) return 'Chờ ý kiến Chủ tịch';
    if (ticket.status === 'new' || ticket.status === 'working') return 'Chờ ý kiến Thường trực';
    if (ticket.status === 'approved') return 'Đã phê duyệt';
    if (ticket.status === 'done') return 'Đã có ý kiến';
  }
  return REQUEST_STATUS_LABELS[ticket.status];
}

export const STATUS_LABELS = {
  draft: 'Bản nháp',
  review: 'Chờ duyệt',
  approved: 'Đã duyệt',
  published: 'Đã công bố',
  internal: 'Nội bộ',
  returned: 'Cần bổ sung',
  base: 'Cơ sở sơ duyệt',
  organize: 'Ban Tổ chức tiếp nhận',
  expert: 'Phong trào thẩm định',
  office: 'Văn phòng rà soát',
  approval: 'Chờ phê duyệt',
  issuing: 'Chờ ghi nhận ban hành',
  issued: 'Đã ghi nhận ban hành',
  new: 'Mới gửi',
  working: 'Đang xử lý',
  done: 'Hoàn tất',
  borrowed: 'Đã bàn giao',
  rejected: 'Từ chối',
  registered: 'Đã đăng ký',
  waiting: 'Danh sách chờ',
  present: 'Đã điểm danh',
  forwarded: 'Đã trình Ban Tổ chức',
} as const;

export function dayLabel(date: string) {
  if (!date) return 'Chưa đặt ngày';
  const [year, month, day] = date.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

export function localDay(offset = 0) {
  const localDate = new Date(Date.now() + offset * 86_400_000);
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(localDate);
}
