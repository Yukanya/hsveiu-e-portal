'use client';

import { useCallback, useMemo, useState } from 'react';

// ============================================================================
// E-OFFICE PROTOTYPE FOUNDATION DATA & INTERACTIVE STORE
// Hội Sinh viên Việt Nam Trường Đại học Quốc tế Miền Đông (Khóa II, 2026 - 2028)
// Isolated prototype surface – KHÔNG tác động dữ liệu sản xuất /workspace
// ============================================================================

export const PROTO_TODAY = '2026-12-05';
export const PROTO_TODAY_LABEL = '05/12/2026';

// ----------------------------------------------------------------------------
// 1. ĐA VAI TRÒ KIÊM NHIỆM & CHUYỂN NGỮ CẢNH (5 CÁN BỘ ĐẠI DIỆN CÁC CẤP)
// ----------------------------------------------------------------------------

export type ProtoPersonaId =
  | 'loc-ct'
  | 'hanh-cvp'
  | 'tuong-pt'
  | 'huyen-bkt'
  | 'khoi-ch';

export interface ProtoPosition {
  id: string;
  title: string;
  unitName: string;
  unitCode: string;
  scope: 'SCHOOL' | 'UNIT';
  roleBadge: string;
  roleLevel: number;
  tags: string[];
}

export interface ProtoPersona {
  id: ProtoPersonaId;
  fullName: string;
  honorificName: string;
  initials: string;
  email: string;
  studentId: string;
  facultyLabel: string;
  summaryRole: string;
  tierLabel: string;
  highestRoleLevel: number;
  tags: string[];
  avatarAccent: string;
  positions: ProtoPosition[];
}

export const PROTO_PERSONAS: ProtoPersona[] = [
  {
    id: 'loc-ct',
    fullName: 'Trương Châu Phước Lộc',
    honorificName: 'Đ/c Trương Châu Phước Lộc',
    initials: 'PL',
    email: 'loc.truongchau.cit23@eiu.edu.vn',
    studentId: '2331200066',
    facultyLabel: 'Khoa Công nghệ Thông tin (Khóa 2023)',
    summaryRole: 'Chủ tịch HSV Trường – Thường trực Ban Thư ký',
    tierLabel: 'Cấp 6',
    highestRoleLevel: 6,
    tags: ['ALL_BCH', 'BTK', 'TRUONG'],
    avatarAccent: '#02294E',
    positions: [
      {
        id: 'loc-ct-btk',
        title: 'Chủ tịch HSV Trường – Thường trực BTK',
        unitName: 'Ban Thư ký HSV Trường',
        unitCode: 'BTK-HSV',
        scope: 'SCHOOL',
        roleBadge: 'Cấp 6 · Thường trực BTK',
        roleLevel: 6,
        tags: ['ALL_BCH', 'BTK', 'TRUONG'],
      },
      {
        id: 'loc-ct-bch',
        title: 'Chủ tọa Ban Chấp hành HSV Trường Khóa II',
        unitName: 'Ban Chấp hành HSV Trường',
        unitCode: 'BCH-HSV',
        scope: 'SCHOOL',
        roleBadge: 'Cấp 6 · Cấp Trường',
        roleLevel: 6,
        tags: ['ALL_BCH', 'TRUONG'],
      },
    ],
  },
  {
    id: 'hanh-cvp',
    fullName: 'Nguyễn Mỹ Hạnh',
    honorificName: 'Đ/c Nguyễn Mỹ Hạnh',
    initials: 'MH',
    email: 'hanh.nguyenmy@eiu.edu.vn',
    studentId: 'Chuyên viên CTSV',
    facultyLabel: 'Phòng Công tác Sinh viên (101.B5)',
    summaryRole: 'Chánh Văn phòng 206.B06 / Phó Ban TC-XDH Cụm CLB',
    tierLabel: 'Cấp 4D',
    highestRoleLevel: 4,
    tags: ['ALL_BCH', 'VP_206', 'CUM_CLB', 'BAN_TCXDH'],
    avatarAccent: '#133F68',
    positions: [
      {
        id: 'hanh-cvp-vp',
        title: 'Chánh Văn phòng HSV Trường (206.B06)',
        unitName: 'Văn phòng HSV Trường 206.B06',
        unitCode: 'VP-HSV',
        scope: 'SCHOOL',
        roleBadge: 'Cấp 4D · Văn phòng 206.B06',
        roleLevel: 4,
        tags: ['ALL_BCH', 'VP_206'],
      },
      {
        id: 'hanh-cvp-clb',
        title: 'Phó Ban TC-XDH phụ trách Cụm 30 CLB - Đội - Nhóm',
        unitName: 'Ban Tổ chức và Xây dựng Hội (Cụm CLB)',
        unitCode: 'CUM-CLB',
        scope: 'SCHOOL',
        roleBadge: 'Cấp 4B · Cụm CLB',
        roleLevel: 4,
        tags: ['ALL_BCH', 'BAN_TCXDH', 'CUM_CLB'],
      },
    ],
  },
  {
    id: 'tuong-pt',
    fullName: 'Nguyễn Mai Gia Tường',
    honorificName: 'Đ/c Nguyễn Mai Gia Tường',
    initials: 'GT',
    email: 'tuong.nguyenmai.bbs23@eiu.edu.vn',
    studentId: '2332300311',
    facultyLabel: 'Khoa Quản trị Kinh doanh (Khóa 2023)',
    summaryRole: 'UV BTK / Trưởng Ban TG-PT Mảng Phong trào / CN CLB SV5T',
    tierLabel: 'Cấp 6/4C/3',
    highestRoleLevel: 6,
    tags: ['ALL_BCH', 'BTK', 'BAN_TGPT_PT', 'CLB_SV5T'],
    avatarAccent: '#0054A6',
    positions: [
      {
        id: 'tuong-pt-btk',
        title: 'Ủy viên Ban Thư ký HSV Trường',
        unitName: 'Ban Thư ký HSV Trường',
        unitCode: 'BTK-HSV',
        scope: 'SCHOOL',
        roleBadge: 'Cấp 6 · Ban Thư ký',
        roleLevel: 6,
        tags: ['ALL_BCH', 'BTK'],
      },
      {
        id: 'tuong-pt-ban',
        title: 'Trưởng Ban TG-PT (Mảng Phong trào)',
        unitName: 'Ban Tuyên giáo - Phong trào',
        unitCode: 'BAN-TGPT',
        scope: 'SCHOOL',
        roleBadge: 'Cấp 4C · Mảng Phong trào',
        roleLevel: 4,
        tags: ['ALL_BCH', 'BAN_TGPT_PT'],
      },
      {
        id: 'tuong-pt-clb',
        title: 'Chủ nhiệm CLB Cộng đồng Sinh viên 5 tốt',
        unitName: 'CLB Cộng đồng Sinh viên 5 tốt',
        unitCode: 'CLB-SV5T',
        scope: 'UNIT',
        roleBadge: 'Cấp 3 · Cơ sở CLB',
        roleLevel: 3,
        tags: ['CLB_SV5T'],
      },
    ],
  },
  {
    id: 'huyen-bkt',
    fullName: 'Trần Thị Thu Huyền',
    honorificName: 'Đ/c Trần Thị Thu Huyền',
    initials: 'TH',
    email: 'huyen.tranthi.cit25@eiu.edu.vn',
    studentId: '2531200065',
    facultyLabel: 'Khoa Công nghệ Thông tin (Khóa 2025)',
    summaryRole:
      'Phó Chủ tịch / Trưởng Ban Kiểm tra / Trưởng Ban TC-XDH / CHT 25CNTT01',
    tierLabel: 'Cấp 6/5/4B/3',
    highestRoleLevel: 6,
    tags: ['ALL_BCH', 'BTK', 'BKT', 'BAN_TCXDH', 'CUM_CIT', 'CH_25CNTT01'],
    avatarAccent: '#C10230',
    positions: [
      {
        id: 'huyen-bkt-pct',
        title: 'Phó Chủ tịch HSV Trường, Trưởng Ban Kiểm tra',
        unitName: 'Ban Thư ký và Ban Kiểm tra HSV Trường',
        unitCode: 'BKT-HSV',
        scope: 'SCHOOL',
        roleBadge: 'Cấp 6/5 · PCT và Ban Kiểm tra',
        roleLevel: 6,
        tags: ['ALL_BCH', 'BTK', 'BKT'],
      },
      {
        id: 'huyen-bkt-tcxdh',
        title: 'Trưởng Ban Tổ chức và Xây dựng Hội',
        unitName: 'Ban Tổ chức và Xây dựng Hội',
        unitCode: 'BAN-TCXDH',
        scope: 'SCHOOL',
        roleBadge: 'Cấp 4B · Ban TC-XDH',
        roleLevel: 4,
        tags: ['ALL_BCH', 'BAN_TCXDH', 'CUM_CIT'],
      },
      {
        id: 'huyen-bkt-ch',
        title: 'Chi hội trưởng Chi hội 25CNTT01',
        unitName: 'Chi hội 25CNTT01 (Khoa CNTT)',
        unitCode: '25CNTT01',
        scope: 'UNIT',
        roleBadge: 'Cấp 3 · Cơ sở Chi hội',
        roleLevel: 3,
        tags: ['CUM_CIT', 'CH_25CNTT01'],
      },
    ],
  },
  {
    id: 'khoi-ch',
    fullName: 'Nguyễn Minh Khôi',
    honorificName: 'Đ/c Nguyễn Minh Khôi',
    initials: 'MK',
    email: 'khoi.nguyenminh.cit25@eiu.edu.vn',
    studentId: '2531200142',
    facultyLabel: 'Khoa Công nghệ Thông tin (Khóa 2025)',
    summaryRole: 'Chi hội phó Chi hội 25CNTT01 / Thành viên CLB EIU IT Club',
    tierLabel: 'Cấp 3 Cơ sở',
    highestRoleLevel: 3,
    tags: ['CUM_CIT', 'CH_25CNTT01', 'CLB_IT'],
    avatarAccent: '#51803A',
    positions: [
      {
        id: 'khoi-ch-25cntt01',
        title: 'Chi hội phó Chi hội 25CNTT01',
        unitName: 'Chi hội 25CNTT01 (Khoa CNTT)',
        unitCode: '25CNTT01',
        scope: 'UNIT',
        roleBadge: 'Cấp 3 · Cơ sở Chi hội',
        roleLevel: 3,
        tags: ['CUM_CIT', 'CH_25CNTT01'],
      },
      {
        id: 'khoi-ch-it',
        title: 'Thành viên Ban Chuyên môn CLB EIU IT Club',
        unitName: 'CLB Học thuật EIU IT Club',
        unitCode: 'CLB-IT',
        scope: 'UNIT',
        roleBadge: 'Cấp 2 · Cơ sở CLB',
        roleLevel: 2,
        tags: ['CLB_IT'],
      },
    ],
  },
];

export const PROTO_MENTION_TARGETS = [
  { handle: '@loc-ct', label: 'Đ/c Trương Châu Phước Lộc (Chủ tịch HSV)' },
  { handle: '@hanh-cvp', label: 'Đ/c Nguyễn Mỹ Hạnh (Chánh Văn phòng 206.B06)' },
  {
    handle: '@tuong-pt',
    label: 'Đ/c Nguyễn Mai Gia Tường (Trưởng Ban TG-PT Phong trào)',
  },
  {
    handle: '@huyen-bkt',
    label: 'Đ/c Trần Thị Thu Huyền (PCT / Trưởng BKT / Trưởng Ban TC-XDH)',
  },
  { handle: '@khoi-ch', label: 'Đ/c Nguyễn Minh Khôi (Chi hội phó 25CNTT01)' },
  {
    handle: '@tran-cit',
    label: 'Đ/c Trần Nguyễn Quỳnh Trân (Cụm trưởng Cụm Khoa CNTT)',
  },
  {
    handle: '@toan-tg',
    label: 'Đ/c Đặng Trí Toàn (Trưởng mảng Tuyên giáo)',
  },
];

// ----------------------------------------------------------------------------
// 2. DANH MỤC 08 PHÒNG VÀ KHÔNG GIAN EIU CÓ THỂ ĐẶT LỊCH
// ----------------------------------------------------------------------------

export type EiuRoomCode =
  | 'B11.202'
  | 'B3.201'
  | 'B3.102'
  | '204.B11'
  | 'B10.301'
  | '206.B06'
  | 'SANH-B6'
  | 'SPORT-EIU';

export interface EiuBookableRoom {
  code: EiuRoomCode;
  name: string;
  shortName: string;
  building: string;
  capacityLabel: string;
  capacityNumber: number;
  usage: string;
  equipment: string[];
  coordinatorNote: string;
}

export const EIU_BOOKABLE_ROOMS: EiuBookableRoom[] = [
  {
    code: 'B11.202',
    name: 'Hội trường Lớn B11.202',
    shortName: 'HT Lớn B11.202',
    building: 'Tòa nhà B11',
    capacityLabel: '400 chỗ',
    capacityNumber: 400,
    usage: 'Sự kiện lớn, Đại hội, Hội nghị',
    equipment: [
      'Màn hình LED trung tâm',
      'Hệ thống âm thanh hội trường',
      '04 Micro không dây',
      'Bục phát biểu trang trọng',
    ],
    coordinatorNote:
      'Ưu tiên sự kiện cấp Trường; cần đính kèm Kế hoạch đã duyệt BTK/BGH trước tối thiểu 05 ngày.',
  },
  {
    code: 'B3.201',
    name: 'Hội trường B3.201',
    shortName: 'HT B3.201',
    building: 'Tòa nhà B3',
    capacityLabel: '150 chỗ',
    capacityNumber: 150,
    usage: 'Hội thảo, Chung kết cuộc thi',
    equipment: [
      'Máy chiếu laser 4K',
      'Âm thanh hội thảo',
      '03 Micro cầm tay',
      'Bàn đại biểu và bảng tên',
    ],
    coordinatorNote:
      'Phù hợp Chung kết cuộc thi học thuật, Tọa đàm chuyên đề và Hội nghị BCH mở rộng.',
  },
  {
    code: 'B3.102',
    name: 'Phòng Hội thảo B3.102',
    shortName: 'Phòng HT B3.102',
    building: 'Tòa nhà B3',
    capacityLabel: '120 chỗ',
    capacityNumber: 120,
    usage: 'Workshop, Tọa đàm, Tập huấn',
    equipment: [
      'Máy chiếu Full HD',
      'Bảng trắng di động',
      '02 Micro không dây',
      'Bố trí ghế linh hoạt',
    ],
    coordinatorNote:
      'Đặt trước ít nhất 03 ngày; phù hợp chuỗi Workshop SV5T và Tập huấn Cán bộ cơ sở.',
  },
  {
    code: '204.B11',
    name: 'Không gian Sáng tạo FabLab 204.B11',
    shortName: 'FabLab 204.B11',
    building: 'Tòa nhà B11',
    capacityLabel: '60 chỗ',
    capacityNumber: 60,
    usage: 'Hackathon, NCKH',
    equipment: [
      'Cụm bàn nhóm mô-đun',
      'Màn hình trình chiếu di động',
      'Ổ cắm công suất lớn',
      'Đường truyền Wi-Fi tốc độ cao',
    ],
    coordinatorNote:
      'Văn phòng 206.B06 sẽ phối hợp báo lịch với kỹ thuật viên FabLab nếu có sử dụng máy in 3D/IoT.',
  },
  {
    code: 'B10.301',
    name: 'Phòng Lab Công nghệ Cao B10.301',
    shortName: 'Lab CNC B10.301',
    building: 'Tòa nhà B10',
    capacityLabel: '50 chỗ',
    capacityNumber: 50,
    usage: 'Học thuật CIT, Tập huấn số',
    equipment: [
      '50 máy trạm cấu hình cao',
      'Màn hình giảng dạy trung tâm',
      'Mạng LAN nội bộ ổn định',
    ],
    coordinatorNote:
      'Yêu cầu danh sách phần mềm cài đặt trước 03 ngày để Trung tâm CNTT hỗ trợ mở khóa.',
  },
  {
    code: '206.B06',
    name: 'Văn phòng Hội Sinh viên 206.B06',
    shortName: 'VP HSV 206.B06',
    building: 'Tòa nhà B6',
    capacityLabel: '20 chỗ',
    capacityNumber: 20,
    usage: 'Họp BTK, Giao ban Cụm',
    equipment: [
      'Bàn họp tròn 20 chỗ',
      'Màn hình trình chiếu 65 inch',
      'Tủ lưu trữ hồ sơ và con dấu',
    ],
    coordinatorNote:
      'Ưu tiên Họp thường kỳ Ban Thư ký, Phiên họp Ban Kiểm tra và Giao ban Cụm Khoa/CLB.',
  },
  {
    code: 'SANH-B6',
    name: 'Sảnh Tòa nhà B6',
    shortName: 'Sảnh B6',
    building: 'Tòa nhà B6',
    capacityLabel: 'Không gian mở',
    capacityNumber: 300,
    usage: 'Hiến máu, Triển lãm, Gian hàng CLB',
    equipment: [
      'Nguồn điện ngoài trời',
      'Không gian dựng tối đa 12 gian hàng',
      'Khu vực tiếp nhận xe Hiến máu',
    ],
    coordinatorNote:
      'Bắt buộc đính kèm sơ đồ mặt bằng gian hàng và cam kết tiêu chuẩn Sự kiện Xanh không chai nhựa dùng một lần.',
  },
  {
    code: 'SPORT-EIU',
    name: 'Khu Liên hợp Thể thao EIU',
    shortName: 'Khu Thể thao EIU',
    building: 'Khu Thể thao',
    capacityLabel: 'Sân bãi',
    capacityNumber: 500,
    usage: 'Sinh viên Khỏe, Giải thể thao',
    equipment: [
      'Sân bóng đá nhân tạo',
      'Sân bóng rổ và sân cầu lông',
      'Đường chạy tiêu chuẩn 100m - 1500m',
      'Hệ thống loa di động công suất lớn',
    ],
    coordinatorNote:
      'Cần bố trí phương án y tế phối hợp CLB Sơ cấp cứu EIU First Aid khi tổ chức giải đấu.',
  },
];

export function getRoomByCode(code?: EiuRoomCode): EiuBookableRoom | undefined {
  if (!code) return undefined;
  return EIU_BOOKABLE_ROOMS.find((r) => r.code === code);
}

// ----------------------------------------------------------------------------
// 3. BÌNH LUẬN NGỮ CẢNH @TAG DÙNG CHUNG
// ----------------------------------------------------------------------------

export interface ProtoComment {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  content: string;
  mentions: string[];
  createdAt: string;
}

// ----------------------------------------------------------------------------
// 4. QUY TRÌNH TRÌNH DUYỆT KẾ HOẠCH 6 BƯỚC VÀ VÒNG PHẢN HỒI BGH
// ----------------------------------------------------------------------------

export type PlanStage =
  | 'unit_submitted'
  | 'cluster_dept_review'
  | 'office_format_review'
  | 'btk_review'
  | 'submitted_to_bgh'
  | 'bgh_revision_needed'
  | 'approved';

export type SigningAuthority =
  | 'TM. BTK – CHỦ TỊCH'
  | 'KT. CHỦ TỊCH – PHÓ CHỦ TỊCH'
  | 'TL. BTK – CHÁNH VĂN PHÒNG';

export interface PlanVersion {
  version: number;
  label: string;
  updatedAt: string;
  updatedBy: string;
  changeSummary: string;
  documentFileName: string;
}

export interface PlanParallelFeedback {
  clusterReview: {
    reviewer: string;
    role: string;
    status: 'approved' | 'pending' | 'changes_requested';
    note: string;
    updatedAt: string;
  };
  deptReview: {
    reviewer: string;
    role: string;
    status: 'approved' | 'pending' | 'changes_requested';
    note: string;
    updatedAt: string;
  };
}

export interface PlanOfficeFormatNote {
  reviewer: string;
  status: 'passed' | 'pending' | 'needs_fix';
  note: string;
  updatedAt: string;
}

export interface PlanBghFeedback {
  reviewer: string;
  returnedAt: string;
  note: string;
  resolvedInVersion?: number;
}

export interface ProtoPlan {
  id: string;
  planCode: string;
  title: string;
  submittingUnit: string;
  submittingUnitCode: string;
  submitterName: string;
  eventDate: string;
  eventDateLabel: string;
  roomCode?: EiuRoomCode;
  budgetVnd: number;
  hasVolunteerDays: boolean;
  volunteerDaysProposal?: string;
  stage: PlanStage;
  currentVersion: number;
  versions: PlanVersion[];
  parallelFeedback: PlanParallelFeedback;
  officeFormatNote: PlanOfficeFormatNote;
  bghFeedback?: PlanBghFeedback;
  signingAuthority: SigningAuthority;
  signerName: string;
  audienceTags: string[];
  linkedCalendarId?: string;
  comments: ProtoComment[];
}

export const PLAN_STAGE_ORDER: Exclude<PlanStage, 'bgh_revision_needed'>[] = [
  'unit_submitted',
  'cluster_dept_review',
  'office_format_review',
  'btk_review',
  'submitted_to_bgh',
  'approved',
];

export const PLAN_STAGE_META: Record<
  PlanStage,
  {
    stepNumber: number;
    shortLabel: string;
    label: string;
    ownerRole: string;
    nextActionLabel: string;
    tone: 'navy' | 'blue' | 'amber' | 'crimson' | 'green' | 'slate';
  }
> = {
  unit_submitted: {
    stepNumber: 1,
    shortLabel: 'B1 · Cơ sở nộp',
    label: 'Cơ sở nộp dự thảo Kế hoạch',
    ownerRole: 'Chi hội / CLB / BTC',
    nextActionLabel: 'Chuyển thẩm định song song (Cụm và Ban)',
    tone: 'slate',
  },
  cluster_dept_review: {
    stepNumber: 2,
    shortLabel: 'B2 · Cụm và Ban',
    label: 'Thẩm định song song Cụm trưởng và Ban chuyên môn',
    ownerRole: 'Phó Ban TC-XDH và Ban TG-PT',
    nextActionLabel: 'Hoàn tất thẩm định, chuyển Văn phòng 206.B06',
    tone: 'blue',
  },
  office_format_review: {
    stepNumber: 3,
    shortLabel: 'B3 · Văn phòng 206',
    label: 'Văn phòng 206.B06 rà soát thể thức và dự toán',
    ownerRole: 'Văn phòng HSV Trường (206.B06)',
    nextActionLabel: 'Đạt chuẩn thể thức, trình Ban Thư ký',
    tone: 'amber',
  },
  btk_review: {
    stepNumber: 4,
    shortLabel: 'B4 · Ban Thư ký',
    label: 'Ban Thư ký thẩm định và ký trình BGH',
    ownerRole: 'Thường trực Ban Thư ký',
    nextActionLabel: 'Ký trình Ban Giám hiệu phê duyệt',
    tone: 'navy',
  },
  submitted_to_bgh: {
    stepNumber: 5,
    shortLabel: 'B5 · Đã trình BGH',
    label: 'Đã trình Ban Giám hiệu (BGH) xem xét',
    ownerRole: 'Ban Giám hiệu / Phòng CTSV',
    nextActionLabel: 'Ghi nhận BGH phê duyệt ban hành',
    tone: 'blue',
  },
  bgh_revision_needed: {
    stepNumber: 5,
    shortLabel: 'Vòng BGH · Điều chỉnh',
    label: 'BGH yêu cầu chỉnh sửa – Trả về BTC hoàn thiện trình lại BTK',
    ownerRole: 'BTC cập nhật phiên bản mới và trình lại BTK',
    nextActionLabel: 'Nộp bản chỉnh sửa mới trình lại Ban Thư ký',
    tone: 'crimson',
  },
  approved: {
    stepNumber: 6,
    shortLabel: 'B6 · Đã ban hành',
    label: 'BGH đã phê duyệt và Ban hành chính thức',
    ownerRole: 'Đã ban hành và đồng bộ Lịch chung',
    nextActionLabel: 'Đã ban hành chính thức',
    tone: 'green',
  },
};

export const INITIAL_PROTO_PLANS: ProtoPlan[] = [
  {
    id: 'plan-bgh-loop',
    planCode: '24/KH-HSV',
    title:
      'Kế hoạch Tổ chức Ngày hội Hiến máu Tình nguyện "Giọt Hồng Miền Đông" Đợt 2/2026',
    submittingUnit: 'CLB Hiến máu tình nguyện EIU (Blood Donation Club)',
    submittingUnitCode: 'CLB-BLOOD',
    submitterName: 'Đ/c Trịnh Nguyễn Nguyệt Ánh',
    eventDate: '2026-12-14',
    eventDateLabel: '14/12/2026',
    roomCode: 'SANH-B6',
    budgetVnd: 18500000,
    hasVolunteerDays: true,
    volunteerDaysProposal:
      '+5.0 ngày TN/lần hiến máu (Lĩnh vực Sức khỏe, QĐ 09/QĐ-HSV); BTC áp dụng Hệ số 2 - 3',
    stage: 'bgh_revision_needed',
    currentVersion: 2,
    versions: [
      {
        version: 1,
        label: 'v1 · Dự thảo trình lần đầu',
        updatedAt: '01/12/2026 09:20',
        updatedBy: 'Đ/c Trịnh Nguyễn Nguyệt Ánh',
        changeSummary:
          'Dự thảo ban đầu dự kiến 350 đơn vị máu tại Sảnh B6, phối hợp Bệnh viện Truyền máu Huyết học.',
        documentFileName: '26.12.01 [HSV] [24-KH] Ke hoach Hien mau Giot Hong Mien Dong v1.docx',
      },
      {
        version: 2,
        label: 'v2 · Đang bổ sung theo ý kiến BGH',
        updatedAt: '05/12/2026 08:40',
        updatedBy: 'Đ/c Nguyễn Mai Gia Tường',
        changeSummary:
          'Đã bổ sung sơ đồ phân luồng 04 khu vực Sảnh B6, danh sách 12 sinh viên Điều dưỡng Khoa KHSK hỗ trợ sơ cấp cứu và tách rõ định mức suất ăn nhẹ.',
        documentFileName: '26.12.05 [HSV] [24-KH] Ke hoach Hien mau Giot Hong Mien Dong v2.docx',
      },
    ],
    parallelFeedback: {
      clusterReview: {
        reviewer: 'Đ/c Nguyễn Mỹ Hạnh',
        role: 'Phó Ban TC-XDH (Cụm CLB)',
        status: 'approved',
        note: 'Thống nhất quy mô 350 đơn vị máu; đã kiểm tra quy tắc gửi trước 03 ngày theo Điều 4 QĐ 28/QĐ-HSV.',
        updatedAt: '02/12/2026 11:05',
      },
      deptReview: {
        reviewer: 'Đ/c Nguyễn Mai Gia Tường',
        role: 'Trưởng Ban TG-PT (Mảng Phong trào)',
        status: 'approved',
        note: 'Bố trí Đội CTV Xung kích hỗ trợ phân luồng và bàn điểm danh QR động theo khung giờ 30 phút.',
        updatedAt: '02/12/2026 15:30',
      },
    },
    officeFormatNote: {
      reviewer: 'Đ/c Lê Thị Hải Yến (Văn phòng 206.B06)',
      status: 'passed',
      note: 'Đạt chuẩn thể thức văn bản HSV Trường, số hiệu 24/KH-HSV, dự toán khớp quy chế chi tiêu nội bộ.',
      updatedAt: '03/12/2026 10:15',
    },
    bghFeedback: {
      reviewer: 'Ban Giám hiệu (qua Phòng Công tác Sinh viên)',
      returnedAt: '04/12/2026 16:45',
      note: 'Thống nhất chủ trương. Đề nghị BTC bổ sung: (1) Sơ đồ vị trí đỗ xe chuyên dụng và lối thoát hiểm tại Sảnh B6; (2) Danh sách nhân sự Khoa KHSK phối hợp hỗ trợ y tế; (3) Làm rõ khoản dự toán nước uống và đường sữa sau hiến máu, trình lại qua BTK trước 11:00 ngày 06/12.',
    },
    signingAuthority: 'TM. BTK – CHỦ TỊCH',
    signerName: 'Trương Châu Phước Lộc',
    audienceTags: ['ALL_BCH', 'BTK', 'TRUONG', 'VP_206', 'BAN_TGPT_PT', 'CUM_CLB'],
    linkedCalendarId: 'cal-15',
    comments: [
      {
        id: 'cmt-plan-01',
        authorId: 'loc-ct',
        authorName: 'Đ/c Trương Châu Phước Lộc',
        authorRole: 'Chủ tịch HSV Trường',
        content:
          '@tuong-pt và @hanh-cvp phối hợp CLB Hiến máu cập nhật sơ đồ Sảnh B6 và bảng dự toán v2 trong sáng nay để BTK ký trình lại BGH kịp tiến độ 14/12 nhé.',
        mentions: ['@tuong-pt', '@hanh-cvp'],
        createdAt: '05/12/2026 08:10',
      },
      {
        id: 'cmt-plan-02',
        authorId: 'tuong-pt',
        authorName: 'Đ/c Nguyễn Mai Gia Tường',
        authorRole: 'Trưởng Ban TG-PT (Mảng Phong trào)',
        content:
          '@loc-ct Đã hoàn tất bản v2 kèm sơ đồ phân luồng và danh sách 12 bạn Điều dưỡng Khoa KHSK. Đã tải tệp lên để Văn phòng kiểm nhanh trước khi trình lại BTK.',
        mentions: ['@loc-ct'],
        createdAt: '05/12/2026 08:45',
      },
    ],
  },
  {
    id: 'plan-btk',
    planCode: '19/KH-CLB-SV5T',
    title:
      'Kế hoạch Chuỗi Workshop Kỹ năng Hội nhập Quốc tế và Hành trang Sinh viên 5 Tốt',
    submittingUnit: 'CLB Cộng đồng Sinh viên 5 tốt',
    submittingUnitCode: 'CLB-SV5T',
    submitterName: 'Đ/c Nguyễn Mai Gia Tường',
    eventDate: '2026-12-10',
    eventDateLabel: '10/12/2026',
    roomCode: 'B3.102',
    budgetVnd: 4200000,
    hasVolunteerDays: true,
    volunteerDaysProposal:
      '+0.5 ngày TN gốc cho BTC và CTV (Công tác Đoàn - Hội), +1 ĐRL cho sinh viên tham dự',
    stage: 'btk_review',
    currentVersion: 1,
    versions: [
      {
        version: 1,
        label: 'v1 · Bản trình Ban Thư ký',
        updatedAt: '03/12/2026 14:15',
        updatedBy: 'Đ/c Nguyễn Mai Gia Tường',
        changeSummary:
          'Khung nội dung gắn trực tiếp Phụ lục 3 Quy định 09/QĐ-HSV về Kỹ năng thực hành xã hội và chuẩn IELTS/CEFR.',
        documentFileName: '26.12.03 [HSV] [19-KH] Workshop Ky nang Hoi nhap Quoc te SV5T v1.docx',
      },
    ],
    parallelFeedback: {
      clusterReview: {
        reviewer: 'Đ/c Nguyễn Mỹ Hạnh',
        role: 'Phó Ban TC-XDH (Cụm CLB)',
        status: 'approved',
        note: 'Nội dung bám sát tiêu chuẩn Hội nhập tốt, phù hợp lộ trình Tập thể SV5T năm học 2026 - 2027.',
        updatedAt: '04/12/2026 09:30',
      },
      deptReview: {
        reviewer: 'Đ/c Nguyễn Thị Thùy Nhi',
        role: 'Phó Ban TG-PT (Mảng Phong trào)',
        status: 'approved',
        note: 'Đã kiểm tra kịch bản MC và bộ câu hỏi tương tác song ngữ cùng diễn giả khách mời.',
        updatedAt: '04/12/2026 10:45',
      },
    },
    officeFormatNote: {
      reviewer: 'Đ/c Nguyễn Mỹ Hạnh (Chánh Văn phòng 206.B06)',
      status: 'passed',
      note: 'Thể thức chuẩn quy định, dự toán 4.200.000đ hợp lệ, phòng B3.102 không trùng lịch ngày 10/12.',
      updatedAt: '04/12/2026 15:20',
    },
    signingAuthority: 'KT. CHỦ TỊCH – PHÓ CHỦ TỊCH',
    signerName: 'Trần Thị Thu Huyền',
    audienceTags: ['ALL_BCH', 'BTK', 'BAN_TGPT_PT', 'CLB_SV5T', 'VP_206'],
    linkedCalendarId: 'cal-11',
    comments: [
      {
        id: 'cmt-plan-03',
        authorId: 'hanh-cvp',
        authorName: 'Đ/c Nguyễn Mỹ Hạnh',
        authorRole: 'Chánh Văn phòng 206.B06',
        content:
          '@huyen-bkt Hồ sơ thể thức và giữ chỗ B3.102 đã hoàn tất. Kính trình chị Huyền xem xét ký trình BGH trong chiều nay.',
        mentions: ['@huyen-bkt'],
        createdAt: '04/12/2026 15:25',
      },
    ],
  },
  {
    id: 'plan-office',
    planCode: '12/KH-25CNTT01',
    title:
      'Kế hoạch Cuộc thi Học thuật EIU CIT Hackathon "Số hóa Môi trường Đại học Xanh"',
    submittingUnit: 'Chi hội 25CNTT01 phối hợp CLB EIU IT Club',
    submittingUnitCode: '25CNTT01',
    submitterName: 'Đ/c Nguyễn Minh Khôi',
    eventDate: '2026-12-12',
    eventDateLabel: '12/12/2026',
    roomCode: '204.B11',
    budgetVnd: 9600000,
    hasVolunteerDays: true,
    volunteerDaysProposal:
      '+1.0 ngày TN (Hội thi học thuật offline, hệ số 2 - 3 cho BTC), ghi nhận tiêu chí phụ Học tập tốt',
    stage: 'office_format_review',
    currentVersion: 1,
    versions: [
      {
        version: 1,
        label: 'v1 · Dự thảo trình thẩm định',
        updatedAt: '03/12/2026 19:00',
        updatedBy: 'Đ/c Nguyễn Minh Khôi',
        changeSummary:
          'Cuộc thi lập trình giải pháp Campus Xanh gắn 17 mục tiêu UN SDGs, 15 đội thi tại FabLab 204.B11.',
        documentFileName: '26.12.03 [HSV] [12-KH] EIU CIT Hackathon Dai hoc Xanh v1.docx',
      },
    ],
    parallelFeedback: {
      clusterReview: {
        reviewer: 'Đ/c Trần Nguyễn Quỳnh Trân',
        role: 'Phó Ban TC-XDH (Cụm trưởng Cụm CIT)',
        status: 'approved',
        note: 'Đề tài thiết thực, đã có Giảng viên cố vấn Khoa CNTT xác nhận tham gia Hội đồng giám khảo.',
        updatedAt: '04/12/2026 13:10',
      },
      deptReview: {
        reviewer: 'Đ/c Nguyễn Mai Gia Tường',
        role: 'Trưởng Ban TG-PT (Mảng Phong trào)',
        status: 'approved',
        note: 'Thống nhất cơ cấu giải thưởng và tiêu chuẩn chấm điểm gắn sản phẩm sáng tạo SV5T.',
        updatedAt: '04/12/2026 16:00',
      },
    },
    officeFormatNote: {
      reviewer: 'Đ/c Nguyễn Mỹ Hạnh (Văn phòng 206.B06)',
      status: 'pending',
      note: 'Đang kiểm tra phần Nơi nhận theo thể thức văn bản cấp Chi hội và đối chiếu lịch điện tại FabLab 204.B11.',
      updatedAt: '05/12/2026 08:30',
    },
    signingAuthority: 'TL. BTK – CHÁNH VĂN PHÒNG',
    signerName: 'Nguyễn Mỹ Hạnh',
    audienceTags: ['VP_206', 'BAN_TCXDH', 'CUM_CIT', 'CH_25CNTT01', 'CLB_IT'],
    linkedCalendarId: 'cal-14',
    comments: [
      {
        id: 'cmt-plan-04',
        authorId: 'khoi-ch',
        authorName: 'Đ/c Nguyễn Minh Khôi',
        authorRole: 'Chi hội phó Chi hội 25CNTT01',
        content:
          '@hanh-cvp Nhờ Văn phòng kiểm tra giúp phần Nơi nhận và dự toán giải thưởng; tụi em đã gửi kèm Ticket đặt FabLab 204.B11 mã TK-PHONG-041 ạ.',
        mentions: ['@hanh-cvp'],
        createdAt: '05/12/2026 08:05',
      },
    ],
  },
  {
    id: 'plan-bgh-wait',
    planCode: '23/KH-HSV',
    title:
      'Kế hoạch Ngày hội "Sinh viên Khỏe EIU" và Giải Thể thao Liên Khoa Mùa Đông 2026',
    submittingUnit: 'Ban Tuyên giáo - Phong trào (Mảng Phong trào)',
    submittingUnitCode: 'BAN-TGPT',
    submitterName: 'Đ/c Nguyễn Mai Gia Tường',
    eventDate: '2026-12-15',
    eventDateLabel: '15/12/2026',
    roomCode: 'SPORT-EIU',
    budgetVnd: 14800000,
    hasVolunteerDays: true,
    volunteerDaysProposal:
      '+1.0 ngày TN cho BTC và Trọng tài sinh viên; kiểm tra chuẩn "Sinh viên Khỏe" Phụ lục 1 QĐ 09/QĐ-HSV',
    stage: 'submitted_to_bgh',
    currentVersion: 1,
    versions: [
      {
        version: 1,
        label: 'v1 · Đã ký BTK và trình BGH',
        updatedAt: '04/12/2026 11:00',
        updatedBy: 'Đ/c Trương Châu Phước Lộc',
        changeSummary:
          'Tổ chức 05 nội dung kiểm tra thể lực chuẩn Nam/Nữ và giải bóng rổ 3x3 liên Khoa tại Khu Thể thao EIU.',
        documentFileName: '26.12.04 [HSV] [23-KH] Ngay hoi Sinh vien Khoe EIU 2026 v1.docx',
      },
    ],
    parallelFeedback: {
      clusterReview: {
        reviewer: 'Đ/c Trần Thị Thu Huyền',
        role: 'Trưởng Ban TC-XDH',
        status: 'approved',
        note: 'Các Cụm Khoa đã xác nhận danh sách vận động viên và lực lượng cổ động viên 25 Chi hội.',
        updatedAt: '02/12/2026 14:20',
      },
      deptReview: {
        reviewer: 'Đ/c Nguyễn Thanh Đạt',
        role: 'Phó Ban TG-PT (Đội trưởng CTVXK)',
        status: 'approved',
        note: 'Đội CTV Xung kích đảm nhiệm sân bãi, nước uống tái sử dụng bình lớn và trạm y tế cùng CLB First Aid.',
        updatedAt: '02/12/2026 16:10',
      },
    },
    officeFormatNote: {
      reviewer: 'Đ/c Nguyễn Mỹ Hạnh (Chánh Văn phòng 206.B06)',
      status: 'passed',
      note: 'Hồ sơ đầy đủ, đã trình qua cổng văn thư điện tử tới Ban Giám hiệu ngày 04/12/2026.',
      updatedAt: '04/12/2026 11:30',
    },
    signingAuthority: 'TM. BTK – CHỦ TỊCH',
    signerName: 'Trương Châu Phước Lộc',
    audienceTags: ['ALL_BCH', 'BTK', 'TRUONG', 'BAN_TGPT_PT', 'VP_206'],
    linkedCalendarId: 'cal-16',
    comments: [
      {
        id: 'cmt-plan-05',
        authorId: 'loc-ct',
        authorName: 'Đ/c Trương Châu Phước Lộc',
        authorRole: 'Chủ tịch HSV Trường',
        content:
          '@tuong-pt Văn phòng đã chuyển trình Ban Giám hiệu hôm qua. Dự kiến có phản hồi trong chiều 05/12 hoặc sáng 06/12.',
        mentions: ['@tuong-pt'],
        createdAt: '05/12/2026 07:50',
      },
    ],
  },
  {
    id: 'plan-cluster',
    planCode: '16/KH-25QTKD01',
    title:
      'Kế hoạch Tọa đàm "Kỹ năng Tài chính Cá nhân và Định hướng Nghề nghiệp Sinh viên BBS"',
    submittingUnit: 'Chi hội 25QTKD01 phối hợp CLB BBS Finance Club',
    submittingUnitCode: '25QTKD01',
    submitterName: 'Đ/c Lương Gia Hân',
    eventDate: '2026-12-16',
    eventDateLabel: '16/12/2026',
    roomCode: 'B3.201',
    budgetVnd: 5400000,
    hasVolunteerDays: false,
    stage: 'cluster_dept_review',
    currentVersion: 1,
    versions: [
      {
        version: 1,
        label: 'v1 · Dự thảo trình Cụm và Ban',
        updatedAt: '04/12/2026 20:10',
        updatedBy: 'Đ/c Lương Gia Hân',
        changeSummary:
          'Tọa đàm mời cựu sinh viên Khoa QTKD chia sẻ kỹ năng lập kế hoạch tài chính và phỏng vấn thực tập.',
        documentFileName: '26.12.04 [HSV] [16-KH] Toa dam Tai chinh Ca nhan BBS v1.docx',
      },
    ],
    parallelFeedback: {
      clusterReview: {
        reviewer: 'Đ/c Trịnh Thị Phương Thùy',
        role: 'Phó Ban TC-XDH (Cụm trưởng Cụm QTKD)',
        status: 'approved',
        note: 'Thống nhất tổ chức, đề nghị mở rộng thêm 30 suất cho sinh viên Khoa khác quan tâm.',
        updatedAt: '05/12/2026 08:15',
      },
      deptReview: {
        reviewer: 'Đ/c Nguyễn Mai Gia Tường',
        role: 'Trưởng Ban TG-PT (Mảng Phong trào)',
        status: 'pending',
        note: 'Đang chờ góp ý khung kịch bản tương tác và chứng nhận kỹ năng thực hành xã hội.',
        updatedAt: 'Chờ thẩm định',
      },
    },
    officeFormatNote: {
      reviewer: 'Văn phòng HSV Trường (206.B06)',
      status: 'pending',
      note: 'Chờ hoàn tất Bước 2 để rà soát thể thức.',
      updatedAt: 'Chưa tới bước',
    },
    signingAuthority: 'TM. BTK – CHỦ TỊCH',
    signerName: 'Trương Châu Phước Lộc',
    audienceTags: ['BAN_TCXDH', 'BAN_TGPT_PT', 'BTK'],
    comments: [],
  },
  {
    id: 'plan-approved',
    planCode: '22/KH-CTVXK',
    title:
      'Kế hoạch Chiến dịch Chủ nhật Xanh EIU và Trạm Đổi Pin Cũ Lấy Cây Xanh Đợt 2/2026',
    submittingUnit: 'Đội Cộng tác viên Xung kích (Đội CTVXK)',
    submittingUnitCode: 'DOI-CTVXK',
    submitterName: 'Đ/c Nguyễn Thanh Đạt',
    eventDate: '2026-12-08',
    eventDateLabel: '08/12/2026',
    roomCode: 'B11.202',
    budgetVnd: 7800000,
    hasVolunteerDays: true,
    volunteerDaysProposal:
      '+1.0 ngày TN (Lĩnh vực Môi trường, QĐ 09/QĐ-HSV); đã phê duyệt trước 07 ngày',
    stage: 'approved',
    currentVersion: 2,
    versions: [
      {
        version: 1,
        label: 'v1 · Dự thảo ban đầu',
        updatedAt: '25/11/2026 10:00',
        updatedBy: 'Đ/c Nguyễn Thanh Đạt',
        changeSummary: 'Nộp kế hoạch thu gom pin cũ và trồng 200 cây xanh khuôn viên EIU.',
        documentFileName: '26.11.25 [HSV] [22-KH] Chu nhat Xanh EIU v1.docx',
      },
      {
        version: 2,
        label: 'v2 · Bản chính thức đã ban hành',
        updatedAt: '30/11/2026 16:00',
        updatedBy: 'Đ/c Trương Châu Phước Lộc',
        changeSummary:
          'Bổ sung điểm tập kết pin an toàn theo khuyến nghị Phòng Quản trị Cơ sở vật chất; BGH đã phê duyệt.',
        documentFileName: '26.11.30 [HSV] [22-KH] Chu nhat Xanh EIU Ban hanh.pdf',
      },
    ],
    parallelFeedback: {
      clusterReview: {
        reviewer: 'Đ/c Nguyễn Mỹ Hạnh',
        role: 'Phó Ban TC-XDH (Cụm CLB)',
        status: 'approved',
        note: 'Đạt chuẩn Sự kiện Xanh EIU, không sử dụng chai nhựa dùng một lần.',
        updatedAt: '26/11/2026 15:00',
      },
      deptReview: {
        reviewer: 'Đ/c Nguyễn Mai Gia Tường',
        role: 'Trưởng Ban TG-PT (Mảng Phong trào)',
        status: 'approved',
        note: 'Đã duyệt kịch bản khai mạc tại Hội trường B11.202 và phân công 04 tổ thu gom.',
        updatedAt: '27/11/2026 09:20',
      },
    },
    officeFormatNote: {
      reviewer: 'Đ/c Nguyễn Mỹ Hạnh (Chánh Văn phòng 206.B06)',
      status: 'passed',
      note: 'Đã cấp số ban hành 22/KH-CTVXK và đồng bộ lịch khóa Hội trường B11.202.',
      updatedAt: '28/11/2026 10:40',
    },
    bghFeedback: {
      reviewer: 'Ban Giám hiệu Trường ĐH Quốc tế Miền Đông',
      returnedAt: '29/11/2026 14:00',
      note: 'Bổ sung điểm tập kết pin đã qua sử dụng bàn giao đơn vị xử lý môi trường; đã hoàn thiện ở bản v2 và phê duyệt.',
      resolvedInVersion: 2,
    },
    signingAuthority: 'TM. BTK – CHỦ TỊCH',
    signerName: 'Trương Châu Phước Lộc',
    audienceTags: ['ALL_BCH', 'BTK', 'TRUONG', 'BAN_TGPT_PT', 'VP_206'],
    linkedCalendarId: 'cal-08',
    comments: [
      {
        id: 'cmt-plan-06',
        authorId: 'tuong-pt',
        authorName: 'Đ/c Nguyễn Mai Gia Tường',
        authorRole: 'Trưởng Ban TG-PT (Mảng Phong trào)',
        content:
          'Đã mở Ticket TK-SK-029 thiết lập đăng ký trên /su-kien và khóa Hội trường B11.202 hoàn tất.',
        mentions: [],
        createdAt: '02/12/2026 17:15',
      },
    ],
  },
  {
    id: 'plan-unit',
    planCode: '14/KH-CLB-IT',
    title:
      'Kế hoạch Lớp Tập huấn An toàn Thông tin và Kỹ năng Git cơ bản cho Tân sinh viên Khóa 2026',
    submittingUnit: 'CLB Học thuật EIU IT Club phối hợp Chi hội 25CNTT01',
    submittingUnitCode: 'CLB-IT',
    submitterName: 'Đ/c Nguyễn Minh Khôi',
    eventDate: '2026-12-18',
    eventDateLabel: '18/12/2026',
    roomCode: 'B10.301',
    budgetVnd: 1600000,
    hasVolunteerDays: false,
    stage: 'unit_submitted',
    currentVersion: 1,
    versions: [
      {
        version: 1,
        label: 'v1 · Dự thảo cơ sở mới nộp',
        updatedAt: '05/12/2026 09:05',
        updatedBy: 'Đ/c Nguyễn Minh Khôi',
        changeSummary:
          'Buổi thực hành trực tiếp trên 50 máy trạm Lab B10.301 cho hội viên Khoa CNTT Khóa 2026.',
        documentFileName: '26.12.05 [HSV] [14-KH] Tap huan Git va ATTT K26 v1.docx',
      },
    ],
    parallelFeedback: {
      clusterReview: {
        reviewer: 'Đ/c Trần Nguyễn Quỳnh Trân',
        role: 'Phó Ban TC-XDH (Cụm CIT)',
        status: 'pending',
        note: 'Chờ tiếp nhận thẩm định từ Cụm trưởng Cụm Khoa CNTT.',
        updatedAt: 'Chờ tiếp nhận',
      },
      deptReview: {
        reviewer: 'Đ/c Nguyễn Mai Gia Tường',
        role: 'Trưởng Ban TG-PT (Mảng Phong trào)',
        status: 'pending',
        note: 'Chờ tiếp nhận thẩm định chuyên môn.',
        updatedAt: 'Chờ tiếp nhận',
      },
    },
    officeFormatNote: {
      reviewer: 'Văn phòng HSV Trường (206.B06)',
      status: 'pending',
      note: 'Chưa tới bước rà soát thể thức.',
      updatedAt: 'Chưa tới bước',
    },
    signingAuthority: 'KT. CHỦ TỊCH – PHÓ CHỦ TỊCH',
    signerName: 'Trần Thị Thu Huyền',
    audienceTags: ['CUM_CIT', 'CH_25CNTT01', 'CLB_IT', 'BAN_TCXDH'],
    comments: [],
  },
];

// ----------------------------------------------------------------------------
// 5. HỆ THỐNG TICKET CHUYÊN BIỆT (4 LUỒNG CHÍNH + HÀNH CHÍNH VP + NHÂN SỰ)
// ----------------------------------------------------------------------------

export type TicketType =
  | 'event_publish'
  | 'gcn_issue'
  | 'media_request'
  | 'room_booking'
  | 'office_admin'
  | 'org_personnel';

export type TicketStatus =
  | 'submitted'
  | 'in_processing'
  | 'pending_approval'
  | 'approved'
  | 'returned';

export interface TicketStep {
  label: string;
  owner: string;
  status: 'done' | 'current' | 'upcoming';
}

export interface RoomBookingPayload {
  roomCode: EiuRoomCode;
  date: string;
  startTime: string;
  endTime: string;
  expectedAttendees: number;
  purpose: string;
  attachedPlanCode?: string;
}

export interface ProtoTicket {
  id: string;
  ticketCode: string;
  type: TicketType;
  title: string;
  description: string;
  requesterUnit: string;
  requesterName: string;
  requesterId: string;
  handlerUnit: string;
  handlerName: string;
  approverRole: string;
  approverName: string;
  priority: 'urgent' | 'high' | 'normal';
  status: TicketStatus;
  slaLabel: string;
  slaDaysLeft?: number;
  createdAt: string;
  updatedAt: string;
  linkedPlanCode?: string;
  audienceTags: string[];
  steps: TicketStep[];
  roomBooking?: RoomBookingPayload;
  gcnDetails?: {
    eventName: string;
    studentCount: number;
    sortedByMssv: boolean;
    volunteerDays: number;
    workingDaysElapsed: number;
    decisionNumberDraft: string;
  };
  eventPublishDetails?: {
    targetRoute: '/su-kien';
    sv5tCriterion: string;
    maxParticipants: number;
    registrationOpenAt: string;
    volunteerRuleChecked: boolean;
  };
  mediaDetails?: {
    targetRoute: '/tin-tuc';
    subteams: string[];
    deliverables: string[];
    publishDeadline: string;
  };
  officeAdminDetails?: {
    subtype: 'asset_borrow' | 'seal_stamp';
    items: string[];
    returnDate?: string;
  };
  orgPersonnelDetails?: {
    unitName: string;
    changeSummary: string;
    memberCountAffected: number;
  };
  comments: ProtoComment[];
}

export const TICKET_TYPE_META: Record<
  TicketType,
  {
    label: string;
    shortLabel: string;
    routeFlow: string;
    accentHex: string;
  }
> = {
  room_booking: {
    label: 'Đặt 08 Phòng và Không gian EIU',
    shortLabel: 'Đặt phòng EIU',
    routeFlow:
      'BTC chọn phòng và khung giờ → Tự động kiểm tra trùng lịch → Văn phòng 206.B06 điều phối → Chánh VP / Thường trực chốt khóa lịch',
    accentHex: '#0054A6',
  },
  event_publish: {
    label: 'Đăng tải Sự kiện lên /su-kien',
    shortLabel: 'Publish Sự kiện',
    routeFlow:
      'BTC gửi thông tin → Ban TG-PT Mảng Phong trào thiết lập cổng → Thường trực duyệt publish /su-kien',
    accentHex: '#133F68',
  },
  gcn_issue: {
    label: 'Đề nghị Cấp GCN (SLA 07 ngày)',
    shortLabel: 'Cấp GCN / QĐ',
    routeFlow:
      'BTC nộp Phụ lục 1 (MSSV tăng dần) → Văn phòng 206.B06 soạn QĐ công nhận → Thường trực duyệt đẩy về /portal',
    accentHex: '#C10230',
  },
  media_request: {
    label: 'Yêu cầu Truyền thông và Ấn phẩm',
    shortLabel: 'Truyền thông',
    routeFlow:
      'BTC/Cơ sở đặt yêu cầu → Ban TG-PT Mảng Tuyên giáo (Design - Video - Photo) sản xuất → Thường trực duyệt đăng /tin-tuc',
    accentHex: '#A68556',
  },
  office_admin: {
    label: 'Mượn Tài sản 206.B06 và Đóng dấu Mộc',
    shortLabel: 'Hành chính 206',
    routeFlow:
      'Cơ sở gửi phiếu → Văn phòng 206.B06 kiểm kê bàn giao → Chánh Văn phòng xác nhận',
    accentHex: '#51803A',
  },
  org_personnel: {
    label: 'Kiện toàn Nhân sự BCH Chi hội / BCN CLB',
    shortLabel: 'Nhân sự cơ sở',
    routeFlow:
      'Cơ sở nộp hồ sơ → Ban TC-XDH thẩm định quy chế → Thường trực phê duyệt kiện toàn',
    accentHex: '#144069',
  },
};

export const TICKET_STATUS_META: Record<
  TicketStatus,
  {
    label: string;
    nextActionLabel: string;
    tone: 'slate' | 'blue' | 'amber' | 'green' | 'crimson';
  }
> = {
  submitted: {
    label: 'Mới tiếp nhận',
    nextActionLabel: 'Tiếp nhận xử lý chuyên môn',
    tone: 'slate',
  },
  in_processing: {
    label: 'Ban / Văn phòng đang xử lý',
    nextActionLabel: 'Hoàn tất xử lý, trình chốt duyệt',
    tone: 'blue',
  },
  pending_approval: {
    label: 'Chờ Thường trực / Chánh VP chốt',
    nextActionLabel: 'Phê duyệt và kích hoạt ngay',
    tone: 'amber',
  },
  approved: {
    label: 'Đã duyệt hoàn tất',
    nextActionLabel: 'Đã hoàn tất',
    tone: 'green',
  },
  returned: {
    label: 'Yêu cầu bổ sung hồ sơ',
    nextActionLabel: 'Gửi lại xử lý sau bổ sung',
    tone: 'crimson',
  },
};

export const INITIAL_PROTO_TICKETS: ProtoTicket[] = [
  {
    id: 'tk-room-01',
    ticketCode: 'TK-PHONG-041',
    type: 'room_booking',
    title: 'Đặt Không gian Sáng tạo FabLab 204.B11 – EIU CIT Hackathon',
    description:
      'Đặt nguyên ngày Thứ Bảy 12/12/2026 (08:00 – 17:00) tổ chức Chung kết EIU CIT Hackathon "Số hóa Môi trường Đại học Xanh" cho 15 đội thi (60 sinh viên). Đã đính kèm Kế hoạch 12/KH-25CNTT01.',
    requesterUnit: 'Chi hội 25CNTT01 / CLB EIU IT Club',
    requesterName: 'Đ/c Nguyễn Minh Khôi',
    requesterId: 'khoi-ch',
    handlerUnit: 'Văn phòng HSV Trường (206.B06)',
    handlerName: 'Đ/c Phạm Thị Hồng Ngọc',
    approverRole: 'Chánh Văn phòng 206.B06',
    approverName: 'Đ/c Nguyễn Mỹ Hạnh',
    priority: 'high',
    status: 'in_processing',
    slaLabel: 'Cần chốt phòng trước 17:00 ngày 07/12',
    slaDaysLeft: 2,
    createdAt: '04/12/2026 19:20',
    updatedAt: '05/12/2026 08:30',
    linkedPlanCode: '12/KH-25CNTT01',
    audienceTags: ['VP_206', 'CUM_CIT', 'CH_25CNTT01', 'CLB_IT'],
    steps: [
      { label: 'Gửi phiếu đặt phòng và kiểm trùng', owner: 'Chi hội 25CNTT01', status: 'done' },
      { label: 'Văn phòng 206.B06 điều phối thiết bị', owner: 'VP 206.B06', status: 'current' },
      { label: 'Chánh VP chốt khóa lịch phòng', owner: 'Đ/c Nguyễn Mỹ Hạnh', status: 'upcoming' },
    ],
    roomBooking: {
      roomCode: '204.B11',
      date: '2026-12-12',
      startTime: '08:00',
      endTime: '17:00',
      expectedAttendees: 60,
      purpose: 'Chung kết Cuộc thi EIU CIT Hackathon – Số hóa Môi trường Đại học Xanh',
      attachedPlanCode: '12/KH-25CNTT01',
    },
    comments: [
      {
        id: 'cmt-tk-01',
        authorId: 'khoi-ch',
        authorName: 'Đ/c Nguyễn Minh Khôi',
        authorRole: 'Chi hội phó Chi hội 25CNTT01',
        content:
          '@hanh-cvp Em đã kiểm tra không trùng lịch ngày 12/12, nhờ Văn phòng hỗ trợ thêm 04 ổ cắm nối dài công suất lớn tại FabLab 204.B11 ạ.',
        mentions: ['@hanh-cvp'],
        createdAt: '04/12/2026 19:25',
      },
    ],
  },
  {
    id: 'tk-room-02',
    ticketCode: 'TK-PHONG-042',
    type: 'room_booking',
    title: 'Đặt Phòng Hội thảo B3.102 – Workshop Kỹ năng Hội nhập SV5T',
    description:
      'Đặt Phòng Hội thảo B3.102 chiều 10/12/2026 (13:30 – 16:30) cho 110 sinh viên tham dự Chuỗi Workshop Kỹ năng Hội nhập Quốc tế và Hành trang Sinh viên 5 Tốt.',
    requesterUnit: 'CLB Cộng đồng Sinh viên 5 tốt',
    requesterName: 'Đ/c Nguyễn Mai Gia Tường',
    requesterId: 'tuong-pt',
    handlerUnit: 'Văn phòng HSV Trường (206.B06)',
    handlerName: 'Đ/c Đào Văn Thanh',
    approverRole: 'Chánh Văn phòng 206.B06',
    approverName: 'Đ/c Nguyễn Mỹ Hạnh',
    priority: 'normal',
    status: 'pending_approval',
    slaLabel: 'Đủ điều kiện – Chờ chốt khóa lịch',
    slaDaysLeft: 3,
    createdAt: '03/12/2026 15:10',
    updatedAt: '05/12/2026 08:15',
    linkedPlanCode: '19/KH-CLB-SV5T',
    audienceTags: ['VP_206', 'CLB_SV5T', 'BAN_TGPT_PT'],
    steps: [
      { label: 'Gửi phiếu đặt phòng và kiểm trùng', owner: 'CLB SV5T', status: 'done' },
      { label: 'Văn phòng 206.B06 xác nhận trống lịch', owner: 'VP 206.B06', status: 'done' },
      { label: 'Chánh VP chốt khóa lịch phòng', owner: 'Đ/c Nguyễn Mỹ Hạnh', status: 'current' },
    ],
    roomBooking: {
      roomCode: 'B3.102',
      date: '2026-12-10',
      startTime: '13:30',
      endTime: '16:30',
      expectedAttendees: 110,
      purpose: 'Workshop Kỹ năng Hội nhập Quốc tế và Hành trang Sinh viên 5 Tốt',
      attachedPlanCode: '19/KH-CLB-SV5T',
    },
    comments: [],
  },
  {
    id: 'tk-gcn-02',
    ticketCode: 'TK-GCN-019',
    type: 'gcn_issue',
    title: 'Ban hành 37/QĐ-HSV và cấp E-Certificate Tập huấn Sơ cấp cứu Học đường',
    description:
      'Đề nghị ban hành Quyết định công nhận và phát hành 142 E-Certificate chuẩn Phụ lục 2 QĐ 28/QĐ-HSV đẩy tự động về /portal. Danh sách Phụ lục 1 đã đối soát điểm danh QR và sắp xếp tăng dần theo MSSV.',
    requesterUnit: 'CLB Sơ cấp cứu EIU First Aid',
    requesterName: 'Đ/c Hà Thị Kim Phụng',
    requesterId: 'hanh-cvp',
    handlerUnit: 'Văn phòng HSV Trường (206.B06)',
    handlerName: 'Đ/c Nguyễn Mỹ Hạnh',
    approverRole: 'Chủ tịch HSV Trường',
    approverName: 'Đ/c Trương Châu Phước Lộc',
    priority: 'urgent',
    status: 'pending_approval',
    slaLabel: 'SLA 07 ngày làm việc · Còn 02 ngày (Khẩn)',
    slaDaysLeft: 2,
    createdAt: '28/11/2026 16:40',
    updatedAt: '05/12/2026 08:50',
    audienceTags: ['BTK', 'TRUONG', 'VP_206'],
    steps: [
      { label: 'Nộp Phụ lục 1 (MSSV tăng dần)', owner: 'CLB First Aid', status: 'done' },
      { label: 'Văn phòng 206.B06 soạn dự thảo 37/QĐ-HSV', owner: 'VP 206.B06', status: 'done' },
      { label: 'Thường trực ký QĐ và đẩy về /portal', owner: 'Đ/c Trương Châu Phước Lộc', status: 'current' },
    ],
    gcnDetails: {
      eventName: 'Tập huấn Kỹ năng Sơ cấp cứu Học đường EIU 2026',
      studentCount: 142,
      sortedByMssv: true,
      volunteerDays: 0.5,
      workingDaysElapsed: 5,
      decisionNumberDraft: '37/QĐ-HSV',
    },
    comments: [
      {
        id: 'cmt-tk-02',
        authorId: 'hanh-cvp',
        authorName: 'Đ/c Nguyễn Mỹ Hạnh',
        authorRole: 'Chánh Văn phòng 206.B06',
        content:
          '@loc-ct Đã hoàn tất dự thảo 37/QĐ-HSV (142 SV, sắp xếp tăng dần MSSV, giữ mặc định cụm "(Đã ký)"). Kính trình Chủ tịch duyệt để kịp SLA 07 ngày làm việc.',
        mentions: ['@loc-ct'],
        createdAt: '05/12/2026 08:50',
      },
    ],
  },
  {
    id: 'tk-gcn-01',
    ticketCode: 'TK-GCN-018',
    type: 'gcn_issue',
    title: 'Soạn 36/QĐ-HSV cấp GCN Diễn đàn Nghiên cứu Khoa học Sinh viên CIT 2026',
    description:
      'Danh sách 186 sinh viên hoàn thành điểm danh 2 chiều tại Diễn đàn NCKH CIT; Văn phòng 206.B06 đang kiểm tra chéo mã ngành và lập dự thảo Quyết định công nhận.',
    requesterUnit: 'Chi hội 25CNTT01 / Cụm Khoa CNTT',
    requesterName: 'Đ/c Trần Thị Thu Huyền',
    requesterId: 'huyen-bkt',
    handlerUnit: 'Văn phòng HSV Trường (206.B06)',
    handlerName: 'Đ/c Lê Thị Hải Yến',
    approverRole: 'Chủ tịch HSV Trường',
    approverName: 'Đ/c Trương Châu Phước Lộc',
    priority: 'high',
    status: 'in_processing',
    slaLabel: 'SLA 07 ngày làm việc · Còn 04 ngày',
    slaDaysLeft: 4,
    createdAt: '02/12/2026 10:15',
    updatedAt: '04/12/2026 16:20',
    audienceTags: ['VP_206', 'CUM_CIT', 'CH_25CNTT01', 'BTK'],
    steps: [
      { label: 'Nộp Phụ lục 1 (MSSV tăng dần)', owner: 'Cụm Khoa CNTT', status: 'done' },
      { label: 'Văn phòng 206.B06 soạn dự thảo 36/QĐ-HSV', owner: 'VP 206.B06', status: 'current' },
      { label: 'Thường trực ký QĐ và đẩy về /portal', owner: 'Đ/c Trương Châu Phước Lộc', status: 'upcoming' },
    ],
    gcnDetails: {
      eventName: 'Diễn đàn Nghiên cứu Khoa học Sinh viên CIT 2026',
      studentCount: 186,
      sortedByMssv: true,
      volunteerDays: 1.0,
      workingDaysElapsed: 3,
      decisionNumberDraft: '36/QĐ-HSV',
    },
    comments: [],
  },
  {
    id: 'tk-event-01',
    ticketCode: 'TK-SK-029',
    type: 'event_publish',
    title: 'Mở cổng đăng ký /su-kien – Chiến dịch Chủ nhật Xanh EIU Đợt 2/2026',
    description:
      'Kế hoạch 22/KH-CTVXK đã được BGH phê duyệt. Ban TG-PT Mảng Phong trào đã thiết lập trang sự kiện, hạn mức 350 sinh viên, QR Check-in động và quy đổi +1.0 Ngày tình nguyện. Chờ Thường trực duyệt công khai lên /su-kien.',
    requesterUnit: 'Đội Cộng tác viên Xung kích (Đội CTVXK)',
    requesterName: 'Đ/c Nguyễn Thanh Đạt',
    requesterId: 'tuong-pt',
    handlerUnit: 'Ban TG-PT (Mảng Phong trào)',
    handlerName: 'Đ/c Nguyễn Mai Gia Tường',
    approverRole: 'Thường trực Ban Thư ký',
    approverName: 'Đ/c Trương Châu Phước Lộc',
    priority: 'urgent',
    status: 'pending_approval',
    slaLabel: 'Mở đăng ký lúc 14:00 ngày 05/12',
    slaDaysLeft: 1,
    createdAt: '03/12/2026 11:00',
    updatedAt: '05/12/2026 07:40',
    linkedPlanCode: '22/KH-CTVXK',
    audienceTags: ['BTK', 'TRUONG', 'BAN_TGPT_PT'],
    steps: [
      { label: 'BTC gửi nội dung sự kiện kèm KH duyệt', owner: 'Đội CTVXK', status: 'done' },
      { label: 'Ban TG-PT Mảng Phong trào setup cổng', owner: 'Đ/c Nguyễn Mai Gia Tường', status: 'done' },
      { label: 'Thường trực duyệt publish lên /su-kien', owner: 'Đ/c Trương Châu Phước Lộc', status: 'current' },
    ],
    eventPublishDetails: {
      targetRoute: '/su-kien',
      sv5tCriterion: 'Tình nguyện tốt',
      maxParticipants: 350,
      registrationOpenAt: '05/12/2026 14:00',
      volunteerRuleChecked: true,
    },
    comments: [],
  },
  {
    id: 'tk-media-01',
    ticketCode: 'TK-TT-033',
    type: 'media_request',
    title: 'Thiết kế Key Visual và bài đăng /tin-tuc – Giọt Hồng Miền Đông Đợt 2',
    description:
      'Sản xuất bộ ấn phẩm gồm Banner ngang trang chủ, 01 Poster A3, khung Avatar truyền thông và bài viết giới thiệu đăng chuyên mục /tin-tuc phục vụ vận động 350 đơn vị máu.',
    requesterUnit: 'CLB Hiến máu tình nguyện EIU',
    requesterName: 'Đ/c Trịnh Nguyễn Nguyệt Ánh',
    requesterId: 'tuong-pt',
    handlerUnit: 'Ban TG-PT (Mảng Tuyên giáo · Tiểu ban Design - Video - Photo)',
    handlerName: 'Đ/c Đặng Trí Toàn',
    approverRole: 'Ủy viên BTK phụ trách Phong trào',
    approverName: 'Đ/c Nguyễn Mai Gia Tường',
    priority: 'high',
    status: 'in_processing',
    slaLabel: 'Bàn giao ấn phẩm trước 20:00 ngày 07/12',
    slaDaysLeft: 2,
    createdAt: '03/12/2026 17:30',
    updatedAt: '05/12/2026 08:20',
    linkedPlanCode: '24/KH-HSV',
    audienceTags: ['BAN_TGPT_PT', 'BTK', 'CUM_CLB'],
    steps: [
      { label: 'Gửi brief và thông điệp chiến dịch', owner: 'CLB Hiến máu', status: 'done' },
      { label: 'Tiểu ban Design - Video - Photo sản xuất', owner: 'Mảng Tuyên giáo', status: 'current' },
      { label: 'Thường trực duyệt đăng lên /tin-tuc', owner: 'Đ/c Nguyễn Mai Gia Tường', status: 'upcoming' },
    ],
    mediaDetails: {
      targetRoute: '/tin-tuc',
      subteams: ['Tiểu ban Design', 'Tiểu ban Video', 'Tiểu ban Photo'],
      deliverables: [
        'Banner trang chủ 16:9 chuẩn EIU × HSV',
        'Poster truyền thông 04 tòa nhà',
        'Teaser Video 60 giây',
        'Bài viết phát động trên /tin-tuc',
      ],
      publishDeadline: '08/12/2026 08:00',
    },
    comments: [],
  },
  {
    id: 'tk-room-03',
    ticketCode: 'TK-PHONG-039',
    type: 'room_booking',
    title: 'Đặt Hội trường Lớn B11.202 – Lễ Ra quân Chủ nhật Xanh EIU',
    description:
      'Đã khóa lịch Hội trường Lớn B11.202 sáng Thứ Ba 08/12/2026 (07:30 – 11:30) cho Lễ Ra quân Chiến dịch Chủ nhật Xanh EIU và phát động Trạm Đổi Pin Cũ.',
    requesterUnit: 'Đội Cộng tác viên Xung kích (Đội CTVXK)',
    requesterName: 'Đ/c Nguyễn Thanh Đạt',
    requesterId: 'tuong-pt',
    handlerUnit: 'Văn phòng HSV Trường (206.B06)',
    handlerName: 'Đ/c Phạm Thị Hồng Ngọc',
    approverRole: 'Chánh Văn phòng 206.B06',
    approverName: 'Đ/c Nguyễn Mỹ Hạnh',
    priority: 'normal',
    status: 'approved',
    slaLabel: 'Đã chốt khóa lịch trên Lịch thông minh',
    createdAt: '30/11/2026 16:30',
    updatedAt: '01/12/2026 10:00',
    linkedPlanCode: '22/KH-CTVXK',
    audienceTags: ['VP_206', 'BAN_TGPT_PT', 'ALL_BCH'],
    steps: [
      { label: 'Gửi phiếu đặt phòng và kiểm trùng', owner: 'Đội CTVXK', status: 'done' },
      { label: 'Văn phòng 206.B06 điều phối âm thanh', owner: 'VP 206.B06', status: 'done' },
      { label: 'Chánh VP chốt khóa lịch phòng', owner: 'Đ/c Nguyễn Mỹ Hạnh', status: 'done' },
    ],
    roomBooking: {
      roomCode: 'B11.202',
      date: '2026-12-08',
      startTime: '07:30',
      endTime: '11:30',
      expectedAttendees: 350,
      purpose: 'Lễ Ra quân Chiến dịch Chủ nhật Xanh EIU và Trạm Đổi Pin Cũ',
      attachedPlanCode: '22/KH-CTVXK',
    },
    comments: [],
  },
  {
    id: 'tk-office-01',
    ticketCode: 'TK-VP-015',
    type: 'office_admin',
    title: 'Mượn thiết bị 206.B06 và đóng dấu Mộc giấy xác nhận CLB SV5T',
    description:
      'Đăng ký mượn 06 Bộ đàm Motorola, 04 Khung Standee QR Check-in chuẩn EIU cho Workshop ngày 10/12 và đề nghị đóng dấu Mộc Hội lên 03 bản Giấy mời diễn giả.',
    requesterUnit: 'CLB Cộng đồng Sinh viên 5 tốt',
    requesterName: 'Đ/c Nguyễn Mai Gia Tường',
    requesterId: 'tuong-pt',
    handlerUnit: 'Văn phòng HSV Trường (206.B06)',
    handlerName: 'Đ/c Lương Gia Hân',
    approverRole: 'Chánh Văn phòng 206.B06',
    approverName: 'Đ/c Nguyễn Mỹ Hạnh',
    priority: 'normal',
    status: 'submitted',
    slaLabel: 'Nhận thiết bị sáng 10/12, trả 11/12',
    slaDaysLeft: 5,
    createdAt: '05/12/2026 08:25',
    updatedAt: '05/12/2026 08:25',
    linkedPlanCode: '19/KH-CLB-SV5T',
    audienceTags: ['VP_206', 'CLB_SV5T'],
    steps: [
      { label: 'Gửi phiếu mượn tài sản và đóng dấu Mộc', owner: 'CLB SV5T', status: 'current' },
      { label: 'Văn phòng 206.B06 kiểm tồn kho và sổ Mộc', owner: 'VP 206.B06', status: 'upcoming' },
      { label: 'Chánh Văn phòng ký phiếu bàn giao', owner: 'Đ/c Nguyễn Mỹ Hạnh', status: 'upcoming' },
    ],
    officeAdminDetails: {
      subtype: 'asset_borrow',
      items: [
        '06 máy Bộ đàm điều phối sự kiện Motorola (TS-206-BD01)',
        '04 Khung Standee chữ X gắn QR Check-in (TS-206-STD05)',
        'Đóng dấu Mộc Hội Sinh viên Trường lên 03 Giấy mời diễn giả',
      ],
      returnDate: '11/12/2026',
    },
    comments: [],
  },
  {
    id: 'tk-org-01',
    ticketCode: 'TK-NS-009',
    type: 'org_personnel',
    title: 'Kiện toàn bổ sung BCH Chi hội 25CNTT01 và nhân sự CLB EIU IT Club',
    description:
      'Đề nghị công nhận bổ sung 01 Ủy viên BCH Chi hội 25CNTT01 (thay đồng chí chuyển chương trình trao đổi quốc tế) và cập nhật danh sách Ban Chủ nhiệm CLB EIU IT Club chuẩn 05 đồng chí.',
    requesterUnit: 'Chi hội 25CNTT01 (Khoa CNTT)',
    requesterName: 'Đ/c Nguyễn Minh Khôi',
    requesterId: 'khoi-ch',
    handlerUnit: 'Ban Tổ chức và Xây dựng Hội',
    handlerName: 'Đ/c Trần Nguyễn Quỳnh Trân',
    approverRole: 'Phó Chủ tịch / Trưởng Ban TC-XDH',
    approverName: 'Đ/c Trần Thị Thu Huyền',
    priority: 'normal',
    status: 'pending_approval',
    slaLabel: 'Cụm CIT đã thẩm định – Chờ chốt duyệt',
    slaDaysLeft: 3,
    createdAt: '02/12/2026 14:00',
    updatedAt: '04/12/2026 17:10',
    audienceTags: ['BAN_TCXDH', 'CUM_CIT', 'CH_25CNTT01', 'CLB_IT', 'BKT'],
    steps: [
      { label: 'Cơ sở nộp biên bản hiệp thương', owner: 'Chi hội 25CNTT01', status: 'done' },
      { label: 'Ban TC-XDH thẩm định lý lịch trích ngang', owner: 'Cụm CIT', status: 'done' },
      { label: 'Trưởng Ban TC-XDH duyệt ban hành QĐ', owner: 'Đ/c Trần Thị Thu Huyền', status: 'current' },
    ],
    orgPersonnelDetails: {
      unitName: 'Chi hội 25CNTT01 và CLB EIU IT Club',
      changeSummary:
        'Bổ sung 01 UV BCH Chi hội 25CNTT01 (đủ cơ cấu 05 đ/c) và kiện toàn 02 UV BCN CLB EIU IT Club.',
      memberCountAffected: 3,
    },
    comments: [],
  },
];

// ----------------------------------------------------------------------------
// 6. QUẢN LÝ TÁC VỤ KANBAN 4 CỘT VÀ GIAO VIỆC ĐỒNG LOẠT (BROADCAST TASKS)
// ----------------------------------------------------------------------------

export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';

export interface BroadcastUnitEntry {
  unitCode: string;
  unitName: string;
  cluster: string;
  submitted: boolean;
  submittedAt?: string;
}

export interface ProtoTask {
  id: string;
  code: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string;
  assigneeName: string;
  assigneeUnit: string;
  dueDate: string;
  dueDateLabel: string;
  isBroadcast: boolean;
  broadcastTargetLabel?: string;
  broadcastTotal?: number;
  broadcastCompleted?: number;
  broadcastUnits?: BroadcastUnitEntry[];
  linkedPlanCode?: string;
  audienceTags: string[];
  checklist: { id: string; label: string; done: boolean }[];
  comments: ProtoComment[];
}

export const TASK_STATUS_META: Record<
  TaskStatus,
  { label: string; shortLabel: string; accentHex: string }
> = {
  todo: { label: 'Cần thực hiện', shortLabel: 'Cần làm', accentHex: '#64748B' },
  in_progress: { label: 'Đang triển khai', shortLabel: 'Đang làm', accentHex: '#0054A6' },
  review: { label: 'Chờ kiểm duyệt', shortLabel: 'Chờ duyệt', accentHex: '#FCB900' },
  done: { label: 'Hoàn thành', shortLabel: 'Hoàn thành', accentHex: '#51803A' },
};

export const INITIAL_PROTO_TASKS: ProtoTask[] = [
  {
    id: 'task-01',
    code: 'CV-048',
    title: 'Hoàn thiện sơ đồ mặt bằng Sảnh B6 và dự toán v2 trình lại BGH',
    description:
      'Khắc phục 03 nội dung BGH góp ý cho Kế hoạch 24/KH-HSV (Ngày hội Hiến máu Giọt Hồng Miền Đông) để Ban Thư ký ký trình lại trong sáng 06/12.',
    status: 'in_progress',
    priority: 'urgent',
    assigneeId: 'tuong-pt',
    assigneeName: 'Đ/c Nguyễn Mai Gia Tường',
    assigneeUnit: 'Ban TG-PT (Mảng Phong trào)',
    dueDate: '2026-12-06',
    dueDateLabel: '06/12/2026',
    isBroadcast: false,
    linkedPlanCode: '24/KH-HSV',
    audienceTags: ['BTK', 'BAN_TGPT_PT', 'VP_206'],
    checklist: [
      { id: 'ck-1a', label: 'Vẽ sơ đồ 04 khu vực và lối thoát hiểm Sảnh B6', done: true },
      { id: 'ck-1b', label: 'Chốt danh sách 12 sinh viên Điều dưỡng Khoa KHSK', done: true },
      { id: 'ck-1c', label: 'Tách rõ bảng dự toán đường sữa và nước uống', done: false },
    ],
    comments: [],
  },
  {
    id: 'task-02',
    code: 'CV-BC-25CH',
    title: 'Tổng hợp danh sách đăng ký phấn đấu "Tập thể Sinh viên 5 tốt" học kỳ Thu - Đông',
    description:
      'Giao đồng loạt tới toàn bộ 25 Chi hội (04 Cụm Khoa QTKD, KT, CNTT, KHSK) cập nhật tỷ lệ 100% hội viên đăng ký phấn đấu theo Quy định 09/QĐ-HSV.',
    status: 'in_progress',
    priority: 'high',
    assigneeId: 'huyen-bkt',
    assigneeName: 'Đ/c Trần Thị Thu Huyền',
    assigneeUnit: 'Ban Tổ chức và Xây dựng Hội',
    dueDate: '2026-12-06',
    dueDateLabel: '06/12/2026',
    isBroadcast: true,
    broadcastTargetLabel: '25 Chi hội trực thuộc',
    broadcastTotal: 25,
    broadcastCompleted: 21,
    broadcastUnits: [
      { unitCode: '25CNTT01', unitName: 'Chi hội 25CNTT01', cluster: 'Cụm CNTT', submitted: true, submittedAt: '03/12 15:20' },
      { unitCode: '25CNTT02', unitName: 'Chi hội 25CNTT02', cluster: 'Cụm CNTT', submitted: true, submittedAt: '04/12 09:10' },
      { unitCode: '24QTKD01', unitName: 'Chi hội 24QTKD01', cluster: 'Cụm QTKD', submitted: true, submittedAt: '04/12 11:05' },
      { unitCode: '25KHSK01', unitName: 'Chi hội 25KHSK01', cluster: 'Cụm KHSK', submitted: true, submittedAt: '04/12 14:40' },
      { unitCode: '24KT01', unitName: 'Chi hội 24KT01', cluster: 'Cụm KT', submitted: true, submittedAt: '04/12 18:15' },
      { unitCode: '26QTKD01', unitName: 'Chi hội 26QTKD01', cluster: 'Cụm QTKD', submitted: false },
      { unitCode: '26KT01', unitName: 'Chi hội 26KT01', cluster: 'Cụm KT', submitted: false },
      { unitCode: '26CNTT01', unitName: 'Chi hội 26CNTT01', cluster: 'Cụm CNTT', submitted: false },
      { unitCode: '26KHSK01', unitName: 'Chi hội 26KHSK01', cluster: 'Cụm KHSK', submitted: false },
    ],
    audienceTags: ['ALL_BCH', 'BAN_TCXDH', 'CUM_CIT', 'CH_25CNTT01'],
    checklist: [
      { id: 'ck-2a', label: 'Nhắc 04 Chi hội Khóa 2026 hoàn tất trước 17:00 ngày 06/12', done: false },
      { id: 'ck-2b', label: 'Xuất bảng tỷ lệ 4 Cụm Khoa trình Hội nghị BCH Quý IV', done: false },
    ],
    comments: [
      {
        id: 'cmt-task-02',
        authorId: 'huyen-bkt',
        authorName: 'Đ/c Trần Thị Thu Huyền',
        authorRole: 'Trưởng Ban TC-XDH',
        content:
          'Hiện đã đạt 21/25 Chi hội nộp đúng hạn. 04 Chi hội Tân sinh viên Khóa 2026 cần các Cụm trưởng đôn đốc trong hôm nay.',
        mentions: [],
        createdAt: '05/12/2026 08:35',
      },
    ],
  },
  {
    id: 'task-03',
    code: 'CV-BC-30CLB',
    title: 'Báo cáo tổng kết hoạt động tháng 11 và đăng ký nhu cầu 08 phòng EIU tháng 12',
    description:
      'Giao đồng loạt tới 30 CLB - Đội - Nhóm trực thuộc tổng hợp nhu cầu sử dụng Hội trường, Phòng Hội thảo và Sảnh B6 để Văn phòng 206.B06 điều phối tránh trùng lịch.',
    status: 'review',
    priority: 'medium',
    assigneeId: 'hanh-cvp',
    assigneeName: 'Đ/c Nguyễn Mỹ Hạnh',
    assigneeUnit: 'Cụm 30 CLB - Đội - Nhóm (VP 206.B06)',
    dueDate: '2026-12-07',
    dueDateLabel: '07/12/2026',
    isBroadcast: true,
    broadcastTargetLabel: '30 CLB - Đội - Nhóm',
    broadcastTotal: 30,
    broadcastCompleted: 26,
    broadcastUnits: [
      { unitCode: 'CLB-SV5T', unitName: 'CLB Cộng đồng Sinh viên 5 tốt', cluster: 'Khối Cộng đồng', submitted: true, submittedAt: '02/12 10:15' },
      { unitCode: 'DOI-CTVXK', unitName: 'Đội CTV Xung kích', cluster: 'Khối Cộng đồng', submitted: true, submittedAt: '02/12 16:00' },
      { unitCode: 'CLB-IT', unitName: 'CLB Học thuật EIU IT Club', cluster: 'Khối Học thuật', submitted: true, submittedAt: '03/12 19:45' },
      { unitCode: 'CLB-BLOOD', unitName: 'CLB Hiến máu tình nguyện', cluster: 'Khối Cộng đồng', submitted: true, submittedAt: '03/12 20:10' },
      { unitCode: 'CLB-BEAM', unitName: 'CLB Truyền thông BEAM', cluster: 'Khối Cộng đồng', submitted: true, submittedAt: '04/12 09:30' },
      { unitCode: 'CLB-FIRE', unitName: 'CLB Bóng rổ FireLions', cluster: 'Khối Thể thao', submitted: false },
      { unitCode: 'CLB-EPC', unitName: 'CLB Nhiếp ảnh EPC', cluster: 'Khối Nghệ thuật', submitted: false },
      { unitCode: 'CLB-KOREAN', unitName: 'CLB EIU Korean Club', cluster: 'Khối Học thuật', submitted: false },
      { unitCode: 'CLB-PASSION', unitName: 'CLB Passion Club', cluster: 'Khối Nghệ thuật', submitted: false },
    ],
    audienceTags: ['VP_206', 'CUM_CLB', 'CLB_SV5T', 'CLB_IT'],
    checklist: [
      { id: 'ck-3a', label: 'Đạt 26/30 CLB nộp lịch dự kiến tháng 12', done: true },
      { id: 'ck-3b', label: 'Khóa lịch 08 phòng EIU và thông báo trong giao ban 06/12', done: false },
    ],
    comments: [],
  },
  {
    id: 'task-04',
    code: 'CV-051',
    title: 'Đối soát danh sách 142 sinh viên Phụ lục 1 (37/QĐ-HSV) đảm bảo SLA 07 ngày',
    description:
      'Kiểm tra thứ tự tăng dần MSSV 10 chữ số, khớp email @eiu.edu.vn và xác nhận chế độ hiển thị "(Đã ký)" trước khi Chủ tịch phê duyệt đẩy về /portal.',
    status: 'review',
    priority: 'urgent',
    assigneeId: 'loc-ct',
    assigneeName: 'Đ/c Trương Châu Phước Lộc',
    assigneeUnit: 'Thường trực Ban Thư ký',
    dueDate: '2026-12-05',
    dueDateLabel: '05/12/2026',
    isBroadcast: false,
    audienceTags: ['BTK', 'TRUONG', 'VP_206'],
    checklist: [
      { id: 'ck-4a', label: 'Kiểm tra sắp xếp tăng dần MSSV (Phụ lục 1 QĐ 28)', done: true },
      { id: 'ck-4b', label: 'Xác nhận mã QR liên kết Quyết định 37/QĐ-HSV', done: true },
      { id: 'ck-4c', label: 'Ký duyệt ban hành và kích hoạt đồng bộ /portal', done: false },
    ],
    comments: [],
  },
  {
    id: 'task-05',
    code: 'CV-052',
    title: 'Chuẩn bị đề thi và hệ thống chấm bài cho 15 đội EIU CIT Hackathon',
    description:
      'Hoàn thiện bộ tiêu chí đánh giá ứng dụng Đại học Xanh, phân nhóm mentor Khoa CNTT và kiểm tra hạ tầng điện mạng tại FabLab 204.B11.',
    status: 'todo',
    priority: 'high',
    assigneeId: 'khoi-ch',
    assigneeName: 'Đ/c Nguyễn Minh Khôi',
    assigneeUnit: 'Chi hội 25CNTT01 / CLB EIU IT Club',
    dueDate: '2026-12-10',
    dueDateLabel: '10/12/2026',
    isBroadcast: false,
    linkedPlanCode: '12/KH-25CNTT01',
    audienceTags: ['CUM_CIT', 'CH_25CNTT01', 'CLB_IT'],
    checklist: [
      { id: 'ck-5a', label: 'Gửi thể lệ và rubric chấm điểm cho 15 đội thi', done: true },
      { id: 'ck-5b', label: 'Xác nhận danh sách 05 Giảng viên giám khảo CIT', done: false },
      { id: 'ck-5c', label: 'Kiểm thử điểm danh QR và Wi-Fi tại 204.B11', done: false },
    ],
    comments: [],
  },
  {
    id: 'task-06',
    code: 'CV-053',
    title: 'Kiểm tra tiến độ thi đua và nhật ký tuân thủ quy tắc 03 ngày tháng 11',
    description:
      'Ban Kiểm tra rà soát tỷ lệ sự kiện xin công nhận ngày tình nguyện đúng hạn trước 03 ngày và thời gian xử lý SLA 07 ngày tại Văn phòng.',
    status: 'todo',
    priority: 'medium',
    assigneeId: 'huyen-bkt',
    assigneeName: 'Đ/c Trần Thị Thu Huyền',
    assigneeUnit: 'Ban Kiểm tra HSV Trường',
    dueDate: '2026-12-09',
    dueDateLabel: '09/12/2026',
    isBroadcast: false,
    audienceTags: ['BKT', 'BTK'],
    checklist: [
      { id: 'ck-6a', label: 'Tổng hợp số liệu tuân thủ Điều 4 QĐ 28/QĐ-HSV', done: false },
      { id: 'ck-6b', label: 'Lập biên bản trình Phiên họp Ban Kiểm tra ngày 09/12', done: false },
    ],
    comments: [],
  },
  {
    id: 'task-07',
    code: 'CV-045',
    title: 'Khóa lịch Hội trường B11.202 và phân bổ 04 tổ hậu cần Chủ nhật Xanh',
    description:
      'Hoàn tất xác nhận Hội trường Lớn B11.202, chuẩn bị 200 cây xanh đổi pin cũ và bố trí Đội CTV Xung kích phụ trách 04 cổng kiểm soát.',
    status: 'done',
    priority: 'high',
    assigneeId: 'tuong-pt',
    assigneeName: 'Đ/c Nguyễn Mai Gia Tường',
    assigneeUnit: 'Ban TG-PT (Mảng Phong trào)',
    dueDate: '2026-12-04',
    dueDateLabel: '04/12/2026',
    isBroadcast: false,
    linkedPlanCode: '22/KH-CTVXK',
    audienceTags: ['BAN_TGPT_PT', 'VP_206'],
    checklist: [
      { id: 'ck-7a', label: 'Chốt khóa phòng B11.202 mã TK-PHONG-039', done: true },
      { id: 'ck-7b', label: 'Hoàn thành danh sách 45 CTV Xung kích phân 04 tổ', done: true },
    ],
    comments: [],
  },
  {
    id: 'task-08',
    code: 'CV-044',
    title: 'Cập nhật biểu mẫu văn thư số và hướng dẫn đặt 08 phòng EIU cho cơ sở',
    description:
      'Văn phòng 206.B06 đã ban hành phụ lục hướng dẫn quy trình đặt 08 phòng EIU trực tuyến kèm kiểm tra trùng lịch tự động.',
    status: 'done',
    priority: 'low',
    assigneeId: 'hanh-cvp',
    assigneeName: 'Đ/c Nguyễn Mỹ Hạnh',
    assigneeUnit: 'Văn phòng HSV Trường (206.B06)',
    dueDate: '2026-12-03',
    dueDateLabel: '03/12/2026',
    isBroadcast: false,
    audienceTags: ['VP_206', 'ALL_BCH'],
    checklist: [
      { id: 'ck-8a', label: 'Đồng bộ thông số sức chứa 08 phòng EIU', done: true },
      { id: 'ck-8b', label: 'Phát hành hướng dẫn tới 25 Chi hội và 30 CLB', done: true },
    ],
    comments: [],
  },
];

// ----------------------------------------------------------------------------
// 7. LỊCH THÔNG MINH ĐA VAI TRÒ (05 DANH MỤC TÁC NGHIỆP CHÍNH THỨC)
// ----------------------------------------------------------------------------

export type CalendarCategory =
  | 'program'
  | 'meeting'
  | 'task_deadline'
  | 'room_booking'
  | 'personal_note';

export interface ProtoCalendarItem {
  id: string;
  title: string;
  category: CalendarCategory;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  location: string;
  roomCode?: EiuRoomCode;
  description: string;
  organizer: string;
  audienceTags: string[];
  assigneeIds: string[];
  isUniversityWide: boolean;
  linkedEntityType?: 'plan' | 'ticket' | 'task' | 'meeting' | 'personal';
  linkedEntityId?: string;
}

export const CALENDAR_CATEGORY_META: Record<
  CalendarCategory,
  {
    label: string;
    shortLabel: string;
    colorHex: string;
    bgHex: string;
  }
> = {
  program: {
    label: 'Chương trình và Sự kiện',
    shortLabel: 'Chương trình',
    colorHex: '#0054A6',
    bgHex: 'rgba(0, 84, 166, 0.10)',
  },
  meeting: {
    label: 'Lịch Họp và Giao ban',
    shortLabel: 'Họp / Giao ban',
    colorHex: '#133F68',
    bgHex: 'rgba(19, 63, 104, 0.10)',
  },
  task_deadline: {
    label: 'Hạn chót Tác vụ và SLA',
    shortLabel: 'Hạn tác vụ',
    colorHex: '#C10230',
    bgHex: 'rgba(193, 2, 48, 0.10)',
  },
  room_booking: {
    label: 'Lịch Khóa 08 Phòng EIU',
    shortLabel: 'Đặt phòng EIU',
    colorHex: '#51803A',
    bgHex: 'rgba(81, 128, 58, 0.10)',
  },
  personal_note: {
    label: 'Ghi chú Cá nhân',
    shortLabel: 'Ghi chú riêng',
    colorHex: '#A68556',
    bgHex: 'rgba(166, 133, 86, 0.14)',
  },
};

export const ALL_CALENDAR_CATEGORIES: CalendarCategory[] = [
  'program',
  'meeting',
  'task_deadline',
  'room_booking',
  'personal_note',
];

export const INITIAL_PROTO_CALENDAR_ITEMS: ProtoCalendarItem[] = [
  {
    id: 'cal-01',
    title: 'Họp giao ban Thường trực Ban Thư ký tuần 1 tháng 12/2026',
    category: 'meeting',
    date: '2026-12-05',
    startTime: '08:30',
    endTime: '10:30',
    location: 'Văn phòng Hội Sinh viên 206.B06',
    roomCode: '206.B06',
    description:
      'Rà soát phản hồi BGH kế hoạch Hiến máu 24/KH-HSV, ký chốt 37/QĐ-HSV và chuẩn bị Hội nghị BCH Quý IV.',
    organizer: 'Ban Thư ký HSV Trường',
    audienceTags: ['BTK', 'VP_206'],
    assigneeIds: ['loc-ct', 'hanh-cvp', 'tuong-pt', 'huyen-bkt'],
    isUniversityWide: false,
    linkedEntityType: 'meeting',
    linkedEntityId: 'mtg-01',
  },
  {
    id: 'cal-02',
    title: 'Hạn chốt ký 37/QĐ-HSV (142 GCN Tập huấn Sơ cấp cứu – SLA 07 ngày)',
    category: 'task_deadline',
    date: '2026-12-05',
    startTime: '14:00',
    endTime: '16:30',
    location: 'Cổng E-Office HSV Trường',
    description:
      'Hoàn tất ký ban hành 37/QĐ-HSV và đẩy tự động 142 E-Certificate về /portal sinh viên.',
    organizer: 'Văn phòng HSV 206.B06',
    audienceTags: ['BTK', 'TRUONG', 'VP_206'],
    assigneeIds: ['loc-ct', 'hanh-cvp'],
    isUniversityWide: false,
    linkedEntityType: 'ticket',
    linkedEntityId: 'tk-gcn-02',
  },
  {
    id: 'cal-03',
    title: 'Khóa phòng Lab B10.301 – Tập huấn Kỹ năng Số BCH Chi hội 25CNTT01',
    category: 'room_booking',
    date: '2026-12-05',
    startTime: '15:00',
    endTime: '17:30',
    location: 'Phòng Lab Công nghệ Cao B10.301',
    roomCode: 'B10.301',
    description:
      'Hướng dẫn quy trình E-Office và chuẩn bị kỹ thuật cho Hackathon Đại học Xanh.',
    organizer: 'Chi hội 25CNTT01 và CLB EIU IT Club',
    audienceTags: ['CUM_CIT', 'CH_25CNTT01', 'CLB_IT'],
    assigneeIds: ['huyen-bkt', 'khoi-ch'],
    isUniversityWide: false,
  },
  {
    id: 'cal-04',
    title: 'Rà soát bản v2 Kế hoạch Hiến máu trước khi ký trình lại BGH',
    category: 'personal_note',
    date: '2026-12-05',
    startTime: '19:30',
    endTime: '20:30',
    location: 'Ghi chú cá nhân',
    description:
      'Kiểm tra sơ đồ vị trí xe chuyên dụng tại Sảnh B6 và danh sách 12 sinh viên Khoa KHSK.',
    organizer: 'Đ/c Trương Châu Phước Lộc',
    audienceTags: [],
    assigneeIds: ['loc-ct'],
    isUniversityWide: false,
    linkedEntityType: 'personal',
  },
  {
    id: 'cal-05',
    title: 'Giao ban Cụm 30 CLB - Đội - Nhóm rà soát lịch phòng tháng 12/2026',
    category: 'meeting',
    date: '2026-12-06',
    startTime: '09:00',
    endTime: '11:00',
    location: 'Văn phòng Hội Sinh viên 206.B06',
    roomCode: '206.B06',
    description:
      'Điều phối lịch sử dụng 08 phòng EIU tháng 12 và thống nhất tiêu chuẩn Sự kiện Xanh.',
    organizer: 'Phó Ban TC-XDH phụ trách Cụm CLB',
    audienceTags: ['VP_206', 'CUM_CLB', 'CLB_SV5T', 'CLB_IT'],
    assigneeIds: ['hanh-cvp', 'tuong-pt', 'khoi-ch'],
    isUniversityWide: false,
    linkedEntityType: 'meeting',
    linkedEntityId: 'mtg-02',
  },
  {
    id: 'cal-06',
    title: 'Hạn nộp Báo cáo đăng ký phấn đấu Tập thể SV5T (25 Chi hội)',
    category: 'task_deadline',
    date: '2026-12-06',
    startTime: '16:30',
    endTime: '17:30',
    location: 'Cổng E-Office (Broadcast 25 Chi hội)',
    description:
      'Hoàn tất 25/25 Chi hội nộp danh sách 100% hội viên đăng ký phấn đấu SV5T năm học 2026 - 2027.',
    organizer: 'Ban Tổ chức và Xây dựng Hội',
    audienceTags: ['ALL_BCH', 'BAN_TCXDH', 'CUM_CIT', 'CH_25CNTT01'],
    assigneeIds: ['huyen-bkt', 'khoi-ch'],
    isUniversityWide: true,
    linkedEntityType: 'task',
    linkedEntityId: 'task-02',
  },
  {
    id: 'cal-07',
    title: 'Khóa Hội trường B3.201 – Tổng duyệt Lễ Ra quân Chủ nhật Xanh',
    category: 'room_booking',
    date: '2026-12-07',
    startTime: '13:30',
    endTime: '16:00',
    location: 'Hội trường B3.201',
    roomCode: 'B3.201',
    description:
      'Chạy thử kịch bản MC, kiểm tra hệ thống QR Check-in động và đội hình Đội CTV Xung kích.',
    organizer: 'Ban TG-PT (Mảng Phong trào)',
    audienceTags: ['BAN_TGPT_PT', 'VP_206'],
    assigneeIds: ['tuong-pt', 'hanh-cvp'],
    isUniversityWide: false,
  },
  {
    id: 'cal-08',
    title: 'Lễ Ra quân Chiến dịch Chủ nhật Xanh EIU và Trạm Đổi Pin Cũ',
    category: 'program',
    date: '2026-12-08',
    startTime: '07:30',
    endTime: '11:30',
    location: 'Hội trường Lớn B11.202',
    roomCode: 'B11.202',
    description:
      'Chương trình cấp Trường quy mô 350 sinh viên, công nhận +1.0 Ngày tình nguyện lĩnh vực Môi trường.',
    organizer: 'Đội CTV Xung kích và Ban TG-PT',
    audienceTags: ['ALL_BCH', 'TRUONG', 'BAN_TGPT_PT'],
    assigneeIds: ['loc-ct', 'tuong-pt', 'hanh-cvp', 'huyen-bkt', 'khoi-ch'],
    isUniversityWide: true,
    linkedEntityType: 'plan',
    linkedEntityId: 'plan-approved',
  },
  {
    id: 'cal-09',
    title: 'Khóa phòng Hội trường Lớn B11.202 – Chủ nhật Xanh (TK-PHONG-039)',
    category: 'room_booking',
    date: '2026-12-08',
    startTime: '07:30',
    endTime: '11:30',
    location: 'Hội trường Lớn B11.202',
    roomCode: 'B11.202',
    description:
      'Đã chốt khóa lịch âm thanh, màn hình LED 16m2 và khu vực bàn Check-in QR trước cửa Hội trường.',
    organizer: 'Văn phòng HSV Trường 206.B06',
    audienceTags: ['VP_206', 'BAN_TGPT_PT'],
    assigneeIds: ['hanh-cvp', 'tuong-pt'],
    isUniversityWide: false,
    linkedEntityType: 'ticket',
    linkedEntityId: 'tk-room-03',
  },
  {
    id: 'cal-10',
    title: 'Phiên họp Ban Kiểm tra giám sát SLA 07 ngày và thi đua 04 Cụm Khoa',
    category: 'meeting',
    date: '2026-12-09',
    startTime: '14:00',
    endTime: '16:30',
    location: 'Văn phòng Hội Sinh viên 206.B06',
    roomCode: '206.B06',
    description:
      'Kiểm tra định kỳ việc thực hiện Quy chế làm việc QĐ 23/QĐ-HSV và Quy định cấp GCN QĐ 28/QĐ-HSV.',
    organizer: 'Ban Kiểm tra HSV Trường',
    audienceTags: ['BKT', 'BAN_TCXDH'],
    assigneeIds: ['huyen-bkt'],
    isUniversityWide: false,
    linkedEntityType: 'meeting',
    linkedEntityId: 'mtg-03',
  },
  {
    id: 'cal-11',
    title: 'Workshop Kỹ năng Hội nhập Quốc tế và Hành trang Sinh viên 5 Tốt',
    category: 'program',
    date: '2026-12-10',
    startTime: '13:30',
    endTime: '16:30',
    location: 'Phòng Hội thảo B3.102',
    roomCode: 'B3.102',
    description:
      'Chuyên đề kỹ năng thực hành xã hội và hội nhập chuẩn Phụ lục 3 Quy định 09/QĐ-HSV.',
    organizer: 'CLB Cộng đồng Sinh viên 5 tốt',
    audienceTags: ['CLB_SV5T', 'BAN_TGPT_PT', 'CUM_CLB'],
    assigneeIds: ['tuong-pt', 'hanh-cvp'],
    isUniversityWide: true,
    linkedEntityType: 'plan',
    linkedEntityId: 'plan-btk',
  },
  {
    id: 'cal-12',
    title: 'Hạn bàn giao bộ ấn phẩm truyền thông Ngày hội Hiến máu Đợt 2',
    category: 'task_deadline',
    date: '2026-12-10',
    startTime: '18:00',
    endTime: '20:00',
    location: 'Cổng E-Office (Ban TG-PT)',
    description:
      'Chốt Key Visual, Teaser 60 giây và bài phát động đăng /tin-tuc phục vụ vận động hiến máu.',
    organizer: 'Ban TG-PT (Mảng Tuyên giáo)',
    audienceTags: ['BTK', 'BAN_TGPT_PT'],
    assigneeIds: ['loc-ct', 'tuong-pt'],
    isUniversityWide: false,
    linkedEntityType: 'ticket',
    linkedEntityId: 'tk-media-01',
  },
  {
    id: 'cal-13',
    title: 'Sinh hoạt Chi hội 25CNTT01 tháng 12 và hướng dẫn minh chứng SV5T',
    category: 'meeting',
    date: '2026-12-11',
    startTime: '18:00',
    endTime: '20:00',
    location: 'Phòng Hội thảo B3.102',
    roomCode: 'B3.102',
    description:
      'Triển khai chuẩn bị EIU CIT Hackathon và hỗ trợ hội viên cập nhật Sổ tay Kỹ thuật số SV5T.',
    organizer: 'BCH Chi hội 25CNTT01',
    audienceTags: ['CUM_CIT', 'CH_25CNTT01'],
    assigneeIds: ['huyen-bkt', 'khoi-ch'],
    isUniversityWide: false,
  },
  {
    id: 'cal-14',
    title: 'Chung kết Cuộc thi EIU CIT Hackathon "Số hóa Môi trường Đại học Xanh"',
    category: 'program',
    date: '2026-12-12',
    startTime: '08:00',
    endTime: '17:00',
    location: 'Không gian Sáng tạo FabLab 204.B11',
    roomCode: '204.B11',
    description:
      '15 đội thi phát triển giải pháp công nghệ xanh cho khuôn viên EIU; trao giải và ghi nhận tiêu chí Học tập tốt.',
    organizer: 'Chi hội 25CNTT01 và CLB EIU IT Club',
    audienceTags: ['CUM_CIT', 'CH_25CNTT01', 'CLB_IT', 'VP_206'],
    assigneeIds: ['huyen-bkt', 'khoi-ch', 'hanh-cvp'],
    isUniversityWide: true,
    linkedEntityType: 'plan',
    linkedEntityId: 'plan-office',
  },
  {
    id: 'cal-15',
    title: 'Ngày hội Hiến máu Tình nguyện "Giọt Hồng Miền Đông" Đợt 2/2026',
    category: 'program',
    date: '2026-12-14',
    startTime: '07:00',
    endTime: '11:30',
    location: 'Sảnh Tòa nhà B6',
    roomCode: 'SANH-B6',
    description:
      'Mục tiêu 350 đơn vị máu an toàn; tự động ghi nhận +5.0 ngày tình nguyện theo Phụ lục 2 QĐ 09/QĐ-HSV.',
    organizer: 'CLB Hiến máu tình nguyện EIU và HSV Trường',
    audienceTags: ['ALL_BCH', 'TRUONG', 'BTK', 'VP_206'],
    assigneeIds: ['loc-ct', 'hanh-cvp', 'tuong-pt'],
    isUniversityWide: true,
    linkedEntityType: 'plan',
    linkedEntityId: 'plan-bgh-loop',
  },
  {
    id: 'cal-16',
    title: 'Ngày hội "Sinh viên Khỏe EIU" và Giải Thể thao Liên Khoa Mùa Đông',
    category: 'program',
    date: '2026-12-15',
    startTime: '07:30',
    endTime: '16:30',
    location: 'Khu Liên hợp Thể thao EIU',
    roomCode: 'SPORT-EIU',
    description:
      'Kiểm tra định mức Thể lực tốt chuẩn Nam/Nữ và thi đấu giao hữu 04 Khoa.',
    organizer: 'Ban TG-PT (Mảng Phong trào)',
    audienceTags: ['ALL_BCH', 'TRUONG', 'BAN_TGPT_PT'],
    assigneeIds: ['loc-ct', 'tuong-pt'],
    isUniversityWide: true,
    linkedEntityType: 'plan',
    linkedEntityId: 'plan-bgh-wait',
  },
  {
    id: 'cal-17',
    title: 'Hội nghị Ban Chấp hành HSV Trường mở rộng Quý IV/2026 (Họp không giấy)',
    category: 'meeting',
    date: '2026-12-17',
    startTime: '14:00',
    endTime: '16:30',
    location: 'Hội trường B3.201',
    roomCode: 'B3.201',
    description:
      'Sơ kết học kỳ Thu - Đông, biểu quyết Nghị quyết Chiến dịch Xuân Tình nguyện 2027 và công bố kết quả thi đua Cụm.',
    organizer: 'Ban Chấp hành HSV Trường Khóa II',
    audienceTags: ['ALL_BCH', 'TRUONG', 'BTK', 'BKT', 'VP_206', 'BAN_TCXDH', 'BAN_TGPT_PT'],
    assigneeIds: ['loc-ct', 'hanh-cvp', 'tuong-pt', 'huyen-bkt'],
    isUniversityWide: true,
    linkedEntityType: 'meeting',
    linkedEntityId: 'mtg-04',
  },
];

// ----------------------------------------------------------------------------
// 8. THÔNG BÁO ĐIỀU HÀNH CÓ XÁC NHẬN ĐÃ ĐỌC (READ-RECEIPT ANNOUNCEMENTS)
// ----------------------------------------------------------------------------

export interface ProtoAnnouncement {
  id: string;
  docCode: string;
  title: string;
  summary: string;
  body: string;
  issuerUnit: string;
  issuerName: string;
  publishedAt: string;
  priority: 'urgent' | 'normal';
  audienceLabel: string;
  audienceTags: string[];
  totalRecipients: number;
  baseReadCount: number;
  readByIds: string[];
  comments: ProtoComment[];
}

export const INITIAL_PROTO_ANNOUNCEMENTS: ProtoAnnouncement[] = [
  {
    id: 'ann-01',
    docCode: '18/TB-HSV',
    title:
      'Thông báo siết chặt quy trình trình Kế hoạch qua 06 bước và hạn chót đăng ký phòng tháng 12/2026',
    summary:
      'Toàn bộ kế hoạch chương trình tháng 12 bắt buộc nộp qua Cổng E-Office tối thiểu 07 ngày trước tổ chức và đính kèm Ticket đặt 08 phòng EIU kiểm tra trùng lịch.',
    body:
      'Thực hiện Quy chế làm việc Ban Chấp hành Khóa II (23/QĐ-HSV) và nhằm nâng cao tiến độ trình Ban Giám hiệu, Ban Thư ký yêu cầu BCH 25 Chi hội và BCN 30 CLB - Đội - Nhóm thực hiện đầy đủ 06 bước trình duyệt kế hoạch trực tuyến. Khi Ban Giám hiệu có ý kiến điều chỉnh, Ban Tổ chức chủ động cập nhật phiên bản mới (v2) và chuyển qua Ban Thư ký trong vòng 24 giờ.',
    issuerUnit: 'Ban Thư ký HSV Trường',
    issuerName: 'Đ/c Trương Châu Phước Lộc',
    publishedAt: '05/12/2026 07:30',
    priority: 'urgent',
    audienceLabel: 'Toàn thể BCH Trường, 25 Chi hội và 30 CLB',
    audienceTags: ['ALL_BCH', 'TRUONG', 'BTK', 'VP_206', 'BAN_TCXDH', 'BAN_TGPT_PT', 'CUM_CIT', 'CH_25CNTT01', 'CLB_SV5T', 'CLB_IT'],
    totalRecipients: 75,
    baseReadCount: 62,
    readByIds: ['loc-ct', 'hanh-cvp'],
    comments: [
      {
        id: 'cmt-ann-01',
        authorId: 'hanh-cvp',
        authorName: 'Đ/c Nguyễn Mỹ Hạnh',
        authorRole: 'Chánh Văn phòng 206.B06',
        content:
          'Văn phòng 206.B06 đã kích hoạt tự động kiểm tra trùng lịch cho toàn bộ 08 phòng EIU, các cơ sở lưu ý chọn đúng khung giờ khi tạo Ticket.',
        mentions: [],
        createdAt: '05/12/2026 08:00',
      },
    ],
  },
  {
    id: 'ann-02',
    docCode: '19/TB-HSV',
    title:
      'Triệu tập Hội nghị Ban Chấp hành HSV Trường mở rộng Quý IV/2026 theo hình thức Họp không giấy',
    summary:
      'Thời gian: 14:00 ngày 17/12/2026 tại Hội trường B3.201. Đại biểu chủ động xem trước 03 tệp tài liệu và chuẩn bị biểu quyết trực tuyến.',
    body:
      'Ban Thư ký trân trọng triệu tập 15 đồng chí Ủy viên BCH, 05 đồng chí Ủy viên Ban Kiểm tra, lãnh đạo 03 Ban Chuyên môn và đại diện 04 Cụm Khoa tham dự Hội nghị Quý IV/2026. Toàn bộ văn kiện được số hóa tại phân hệ Họp không giấy; không in ấn tài liệu giấy theo cam kết Đại học Xanh EIU.',
    issuerUnit: 'Văn phòng HSV Trường (206.B06)',
    issuerName: 'Đ/c Nguyễn Mỹ Hạnh',
    publishedAt: '04/12/2026 16:00',
    priority: 'normal',
    audienceLabel: 'BCH, BKT và Lãnh đạo 03 Ban Chuyên môn (30 đ/c)',
    audienceTags: ['ALL_BCH', 'BTK', 'BKT', 'VP_206', 'BAN_TCXDH', 'BAN_TGPT_PT'],
    totalRecipients: 30,
    baseReadCount: 24,
    readByIds: ['loc-ct', 'hanh-cvp', 'huyen-bkt'],
    comments: [],
  },
  {
    id: 'ann-03',
    docCode: '05/HD-TCXDH',
    title:
      'Hướng dẫn hoàn thiện hồ sơ Tập thể Sinh viên 5 tốt và chốt số liệu đăng ký 25 Chi hội trước 06/12',
    summary:
      'Nhắc mốc hoàn thành 100% sinh viên đăng ký phấn đấu trên /portal và quy tắc sắp xếp Phụ lục 1 tăng dần theo MSSV khi đề nghị cấp GCN.',
    body:
      'Ban Tổ chức và Xây dựng Hội đề nghị các Cụm trưởng 04 Khoa (QTKD, KT, CNTT, KHSK) rà soát 04 Chi hội Khóa 2026 chưa hoàn tất báo cáo trước 17:00 ngày 06/12/2026. Mọi đề nghị công nhận ngày tình nguyện tiếp tục tuân thủ nghiêm túc mốc gửi trước tối thiểu 03 ngày theo Điều 4 Quyết định 28/QĐ-HSV.',
    issuerUnit: 'Ban Tổ chức và Xây dựng Hội',
    issuerName: 'Đ/c Trần Thị Thu Huyền',
    publishedAt: '04/12/2026 11:20',
    priority: 'normal',
    audienceLabel: '04 Cụm Khoa và BCH 25 Chi hội',
    audienceTags: ['BAN_TCXDH', 'CUM_CIT', 'CH_25CNTT01', 'BKT'],
    totalRecipients: 40,
    baseReadCount: 33,
    readByIds: ['huyen-bkt'],
    comments: [],
  },
];

// ----------------------------------------------------------------------------
// 9. PHÒNG HỌP KHÔNG GIẤY (PAPERLESS MEETINGS CHUẨN QĐ 23/QĐ-HSV)
// ----------------------------------------------------------------------------

export interface MeetingResolution {
  id: string;
  title: string;
  agreeCount: number;
  disagreeCount: number;
  abstainCount: number;
  votedByPersona: Record<string, 'agree' | 'disagree' | 'abstain'>;
}

export interface ProtoMeeting {
  id: string;
  code: string;
  title: string;
  meetingTypeLabel: string;
  date: string;
  dateLabel: string;
  startTime: string;
  endTime: string;
  roomCode: EiuRoomCode;
  location: string;
  chairName: string;
  secretaryName: string;
  status: 'upcoming' | 'ongoing' | 'concluded';
  attendeeCount: number;
  checkedInCount: number;
  checkedInPersonaIds: string[];
  agenda: string[];
  documents: { id: string; title: string; code: string; size: string }[];
  resolutions: MeetingResolution[];
  audienceTags: string[];
}

export const INITIAL_PROTO_MEETINGS: ProtoMeeting[] = [
  {
    id: 'mtg-01',
    code: 'HOP-BTK-12A',
    title: 'Họp giao ban Thường trực Ban Thư ký tuần 1 tháng 12/2026',
    meetingTypeLabel: 'Họp Thường trực BTK',
    date: '2026-12-05',
    dateLabel: '05/12/2026',
    startTime: '08:30',
    endTime: '10:30',
    roomCode: '206.B06',
    location: 'Văn phòng Hội Sinh viên 206.B06',
    chairName: 'Đ/c Trương Châu Phước Lộc',
    secretaryName: 'Đ/c Nguyễn Mỹ Hạnh',
    status: 'ongoing',
    attendeeCount: 7,
    checkedInCount: 5,
    checkedInPersonaIds: ['loc-ct', 'hanh-cvp'],
    agenda: [
      'Rà soát phản hồi Ban Giám hiệu đối với Kế hoạch 24/KH-HSV (Hiến máu Đợt 2)',
      'Chốt ký Quyết định 37/QĐ-HSV cấp 142 E-Certificate đảm bảo SLA 07 ngày',
      'Thông qua kế hoạch mở cổng đăng ký Chủ nhật Xanh trên /su-kien',
    ],
    documents: [
      { id: 'mdoc-01', title: 'Dự thảo v2 Kế hoạch Hiến máu Giọt Hồng Miền Đông', code: '24/KH-HSV (v2)', size: '1.4 MB' },
      { id: 'mdoc-02', title: 'Tờ trình ban hành Quyết định công nhận 142 GCN First Aid', code: '37/QĐ-HSV', size: '680 KB' },
    ],
    resolutions: [
      {
        id: 'res-01',
        title: 'Thông qua bản điều chỉnh v2 Kế hoạch 24/KH-HSV để ký trình lại Ban Giám hiệu trong ngày 05/12',
        agreeCount: 4,
        disagreeCount: 0,
        abstainCount: 0,
        votedByPersona: { 'loc-ct': 'agree' },
      },
      {
        id: 'res-02',
        title: 'Phê duyệt mở ngoại lệ hỗ trợ kỹ thuật FabLab 204.B11 cho Chung kết CIT Hackathon 12/12',
        agreeCount: 4,
        disagreeCount: 0,
        abstainCount: 1,
        votedByPersona: { 'loc-ct': 'agree', 'hanh-cvp': 'agree' },
      },
    ],
    audienceTags: ['BTK', 'VP_206', 'TRUONG'],
  },
  {
    id: 'mtg-02',
    code: 'HOP-CLB-12',
    title: 'Giao ban Cụm 30 CLB - Đội - Nhóm điều phối lịch 08 phòng EIU tháng 12',
    meetingTypeLabel: 'Giao ban Cụm CLB',
    date: '2026-12-06',
    dateLabel: '06/12/2026',
    startTime: '09:00',
    endTime: '11:00',
    roomCode: '206.B06',
    location: 'Văn phòng Hội Sinh viên 206.B06',
    chairName: 'Đ/c Nguyễn Mỹ Hạnh',
    secretaryName: 'Đ/c Đào Văn Thanh',
    status: 'upcoming',
    attendeeCount: 30,
    checkedInCount: 18,
    checkedInPersonaIds: ['hanh-cvp'],
    agenda: [
      'Thống nhất lịch sử dụng 08 phòng EIU tháng 12 tránh trùng khung giờ',
      'Hướng dẫn kiểm tra quy tắc gửi đề nghị ngày tình nguyện trước 03 ngày',
      'Kế hoạch phối hợp truyền thông các sự kiện cuối học kỳ',
    ],
    documents: [
      { id: 'mdoc-03', title: 'Bảng tổng hợp nhu cầu phòng 26/30 CLB tháng 12/2026', code: 'TH-PHONG-12', size: '920 KB' },
    ],
    resolutions: [
      {
        id: 'res-03',
        title: 'Thống nhất lịch phân bổ ưu tiên Hội trường B11.202 và Sảnh B6 tháng 12/2026',
        agreeCount: 16,
        disagreeCount: 0,
        abstainCount: 2,
        votedByPersona: { 'hanh-cvp': 'agree' },
      },
    ],
    audienceTags: ['VP_206', 'CUM_CLB', 'CLB_SV5T', 'CLB_IT'],
  },
  {
    id: 'mtg-03',
    code: 'HOP-BKT-Q4',
    title: 'Phiên họp Ban Kiểm tra giám sát SLA 07 ngày và thi đua 04 Cụm Khoa',
    meetingTypeLabel: 'Phiên họp Ban Kiểm tra',
    date: '2026-12-09',
    dateLabel: '09/12/2026',
    startTime: '14:00',
    endTime: '16:30',
    roomCode: '206.B06',
    location: 'Văn phòng Hội Sinh viên 206.B06',
    chairName: 'Đ/c Trần Thị Thu Huyền',
    secretaryName: 'Đ/c Lê Thị Hải Yến',
    status: 'upcoming',
    attendeeCount: 5,
    checkedInCount: 3,
    checkedInPersonaIds: ['huyen-bkt'],
    agenda: [
      'Đánh giá tuân thủ quy trình 06 bước Kế hoạch và SLA 07 ngày cấp GCN',
      'Rà soát kết quả đăng ký phấn đấu Tập thể SV5T của 25 Chi hội',
    ],
    documents: [
      { id: 'mdoc-04', title: 'Báo cáo giám sát nhật ký SLA tháng 11/2026', code: 'BC-BKT-11', size: '540 KB' },
    ],
    resolutions: [
      {
        id: 'res-04',
        title: 'Thông qua Báo cáo giám sát công tác Hội tháng 11 trình Hội nghị BCH Quý IV',
        agreeCount: 3,
        disagreeCount: 0,
        abstainCount: 0,
        votedByPersona: { 'huyen-bkt': 'agree' },
      },
    ],
    audienceTags: ['BKT', 'BAN_TCXDH'],
  },
  {
    id: 'mtg-04',
    code: 'HN-BCH-Q4',
    title: 'Hội nghị Ban Chấp hành HSV Trường mở rộng Quý IV/2026',
    meetingTypeLabel: 'Hội nghị BCH Quý IV',
    date: '2026-12-17',
    dateLabel: '17/12/2026',
    startTime: '14:00',
    endTime: '16:30',
    roomCode: 'B3.201',
    location: 'Hội trường B3.201',
    chairName: 'Đ/c Trương Châu Phước Lộc',
    secretaryName: 'Đ/c Nguyễn Như Quỳnh',
    status: 'upcoming',
    attendeeCount: 30,
    checkedInCount: 0,
    checkedInPersonaIds: [],
    agenda: [
      'Báo cáo sơ kết công tác Hội và phong trào sinh viên học kỳ Thu - Đông 2026',
      'Thảo luận và biểu quyết Kế hoạch Chiến dịch Xuân Tình nguyện 2027',
      'Công bố bảng xếp hạng thi đua 04 Cụm Khoa và 30 CLB - Đội - Nhóm',
    ],
    documents: [
      { id: 'mdoc-05', title: 'Báo cáo sơ kết Học kỳ Thu - Đông 2026', code: '11/BC-HSV', size: '2.1 MB' },
      { id: 'mdoc-06', title: 'Dự thảo Nghị quyết Chiến dịch Xuân Tình nguyện 2027', code: '04/NQ-BCH', size: '780 KB' },
    ],
    resolutions: [
      {
        id: 'res-05',
        title: 'Thông qua chỉ tiêu 04 đội hình và ngân sách Chiến dịch Xuân Tình nguyện 2027',
        agreeCount: 0,
        disagreeCount: 0,
        abstainCount: 0,
        votedByPersona: {},
      },
    ],
    audienceTags: ['ALL_BCH', 'TRUONG', 'BTK', 'BKT', 'VP_206', 'BAN_TCXDH', 'BAN_TGPT_PT'],
  },
];

// Export static default references matching the requested constant names
export const PROTO_PLANS = INITIAL_PROTO_PLANS;
export const PROTO_TICKETS = INITIAL_PROTO_TICKETS;
export const PROTO_TASKS = INITIAL_PROTO_TASKS;
export const PROTO_CALENDAR_ITEMS = INITIAL_PROTO_CALENDAR_ITEMS;
export const PROTO_ANNOUNCEMENTS = INITIAL_PROTO_ANNOUNCEMENTS;
export const PROTO_MEETINGS = INITIAL_PROTO_MEETINGS;

// ----------------------------------------------------------------------------
// 10. CÁC HÀM TIỆN ÍCH CỐT LÕI (LỌC LỊCH ĐA VAI TRÒ, KIỂM TRÙNG PHÒNG, XUẤT .ICS)
// ----------------------------------------------------------------------------

function parseTimeToMinutes(timeStr: string): number {
  const parts = timeStr.split(':');
  if (parts.length !== 2) return -1;
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return -1;
  }
  return hours * 60 + minutes;
}

export function formatIsoDateVi(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatVndCurrency(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(amount)} đ`;
}

export function filterCalendarForPersona(
  items: ProtoCalendarItem[],
  persona: ProtoPersona,
  activePositionId: string,
  includeAllMyRoles: boolean,
  includeUniversityWide: boolean,
  activeCategories: CalendarCategory[]
): ProtoCalendarItem[] {
  if (activeCategories.length === 0) return [];
  const categorySet = new Set<CalendarCategory>(activeCategories);

  const activePosition =
    persona.positions.find((p) => p.id === activePositionId) ??
    persona.positions[0];

  const activeTags = new Set<string>(
    includeAllMyRoles
      ? [...persona.tags, ...persona.positions.flatMap((p) => p.tags)]
      : activePosition
        ? activePosition.tags
        : persona.tags
  );

  return items
    .filter((item) => {
      if (!categorySet.has(item.category)) return false;

      // Ghi chú cá nhân chỉ hiển thị cho chính đồng chí tạo ghi chú
      if (item.category === 'personal_note') {
        return item.assigneeIds.includes(persona.id);
      }

      if (includeUniversityWide && item.isUniversityWide) {
        return true;
      }

      const matchesTag = item.audienceTags.some((tag) => activeTags.has(tag));
      if (matchesTag) return true;

      if (includeAllMyRoles && item.assigneeIds.includes(persona.id)) {
        return true;
      }

      return false;
    })
    .sort((a, b) => {
      const dateCmp = a.date.localeCompare(b.date);
      if (dateCmp !== 0) return dateCmp;
      return a.startTime.localeCompare(b.startTime);
    });
}

export interface RoomConflictResult {
  hasConflict: boolean;
  isInvalidTimeRange: boolean;
  conflicts: ProtoCalendarItem[];
  message: string;
}

export function detectRoomConflict(
  calendarItems: ProtoCalendarItem[],
  roomCode: EiuRoomCode,
  date: string,
  startTime: string,
  endTime: string,
  ignoreItemId?: string
): RoomConflictResult {
  const startMin = parseTimeToMinutes(startTime);
  const endMin = parseTimeToMinutes(endTime);
  const room = getRoomByCode(roomCode);
  const roomLabel = room ? room.name : roomCode;

  if (startMin < 0 || endMin < 0 || startMin >= endMin) {
    return {
      hasConflict: true,
      isInvalidTimeRange: true,
      conflicts: [],
      message: 'Khung giờ không hợp lệ: giờ kết thúc phải sau giờ bắt đầu.',
    };
  }

  const conflicts = calendarItems.filter((item) => {
    if (ignoreItemId && item.id === ignoreItemId) return false;
    if (item.roomCode !== roomCode || item.date !== date) return false;
    const itemStart = parseTimeToMinutes(item.startTime);
    const itemEnd = parseTimeToMinutes(item.endTime);
    if (itemStart < 0 || itemEnd < 0) return false;
    return startMin < itemEnd && itemStart < endMin;
  });

  if (conflicts.length > 0) {
    const first = conflicts[0];
    return {
      hasConflict: true,
      isInvalidTimeRange: false,
      conflicts,
      message: `Trùng lịch tại ${roomLabel} ngày ${formatIsoDateVi(date)}: khung ${first.startTime}–${first.endTime} đã có "${first.title}".`,
    };
  }

  return {
    hasConflict: false,
    isInvalidTimeRange: false,
    conflicts: [],
    message: `${roomLabel} trống lịch ngày ${formatIsoDateVi(date)} (${startTime}–${endTime}), sẵn sàng gửi Văn phòng 206.B06 điều phối.`,
  };
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function toIcsLocalDateTime(date: string, time: string): string {
  const cleanDate = date.replace(/-/g, '');
  const cleanTime = `${time.replace(':', '')}00`;
  return `${cleanDate}T${cleanTime}`;
}

export function generateIcsContent(item: ProtoCalendarItem): string {
  const dtStart = toIcsLocalDateTime(item.date, item.startTime);
  const dtEnd = toIcsLocalDateTime(item.date, item.endTime);
  const nowStamp = '20261205T080000Z';
  const room = getRoomByCode(item.roomCode);
  const fullLocation = room ? `${room.name} (${room.building})` : item.location;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HSV EIU//E-Office Smart Calendar//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${item.id}@eoffice.hsv.eiu.edu.vn`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART;TZID=Asia/Ho_Chi_Minh:${dtStart}`,
    `DTEND;TZID=Asia/Ho_Chi_Minh:${dtEnd}`,
    `SUMMARY:${escapeIcsText(item.title)}`,
    `DESCRIPTION:${escapeIcsText(`${item.description} – Đơn vị: ${item.organizer}`)}`,
    `LOCATION:${escapeIcsText(fullLocation)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadIcsFile(item: ProtoCalendarItem): string {
  const icsText = generateIcsContent(item);
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const blob = new Blob([icsText], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hsv-eiu-${item.id}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return icsText;
}

// ----------------------------------------------------------------------------
// 11. REACT STORE HOOK DÙNG CHUNG CHO CẢ 03 BIẾN THỂ PROTOTYPE
// ----------------------------------------------------------------------------

export interface NewRoomBookingInput {
  roomCode: EiuRoomCode;
  date: string;
  startTime: string;
  endTime: string;
  expectedAttendees: number;
  purpose: string;
  attachedPlanCode?: string;
}

export interface NewRoomBookingResult {
  ok: boolean;
  message: string;
  ticket?: ProtoTicket;
  conflicts?: ProtoCalendarItem[];
}

export interface NewPersonalNoteInput {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  description?: string;
  location?: string;
}

function getNowLabelVi(): string {
  return '05/12/2026 09:30';
}

function buildStepsForTicketStatus(
  steps: TicketStep[],
  status: TicketStatus
): TicketStep[] {
  return steps.map((step, idx) => {
    if (status === 'approved') {
      return { ...step, status: 'done' };
    }
    if (status === 'pending_approval') {
      return { ...step, status: idx < 2 ? 'done' : 'current' };
    }
    if (status === 'in_processing') {
      return { ...step, status: idx === 0 ? 'done' : idx === 1 ? 'current' : 'upcoming' };
    }
    return { ...step, status: idx === 0 ? 'current' : 'upcoming' };
  });
}

export function useProtoEofficeStore(initialPersonaId: ProtoPersonaId = 'loc-ct') {
  const initialPersona =
    PROTO_PERSONAS.find((p) => p.id === initialPersonaId) ?? PROTO_PERSONAS[0];

  const [activePersonaId, setActivePersonaId] = useState<ProtoPersonaId>(
    initialPersona.id
  );
  const [activePositionId, setActivePositionId] = useState<string>(
    initialPersona.positions[0].id
  );
  const [includeAllMyRoles, setIncludeAllMyRoles] = useState<boolean>(true);
  const [includeUniversityWide, setIncludeUniversityWide] =
    useState<boolean>(true);
  const [activeCalendarCategories, setActiveCalendarCategories] = useState<
    CalendarCategory[]
  >(ALL_CALENDAR_CATEGORIES);

  const [plans, setPlans] = useState<ProtoPlan[]>(() => INITIAL_PROTO_PLANS);
  const [tickets, setTickets] = useState<ProtoTicket[]>(
    () => INITIAL_PROTO_TICKETS
  );
  const [tasks, setTasks] = useState<ProtoTask[]>(() => INITIAL_PROTO_TASKS);
  const [calendarItems, setCalendarItems] = useState<ProtoCalendarItem[]>(
    () => INITIAL_PROTO_CALENDAR_ITEMS
  );
  const [announcements, setAnnouncements] = useState<ProtoAnnouncement[]>(
    () => INITIAL_PROTO_ANNOUNCEMENTS
  );
  const [meetings, setMeetings] = useState<ProtoMeeting[]>(
    () => INITIAL_PROTO_MEETINGS
  );
  const [lastActionNotice, setLastActionNotice] = useState<string | null>(null);

  const activePersona = useMemo(
    () =>
      PROTO_PERSONAS.find((p) => p.id === activePersonaId) ?? PROTO_PERSONAS[0],
    [activePersonaId]
  );

  const activePosition = useMemo(
    () =>
      activePersona.positions.find((pos) => pos.id === activePositionId) ??
      activePersona.positions[0],
    [activePersona, activePositionId]
  );

  const filteredCalendarItems = useMemo(
    () =>
      filterCalendarForPersona(
        calendarItems,
        activePersona,
        activePosition.id,
        includeAllMyRoles,
        includeUniversityWide,
        activeCalendarCategories
      ),
    [
      calendarItems,
      activePersona,
      activePosition.id,
      includeAllMyRoles,
      includeUniversityWide,
      activeCalendarCategories,
    ]
  );

  const switchPersona = useCallback((personaId: ProtoPersonaId) => {
    const next = PROTO_PERSONAS.find((p) => p.id === personaId);
    if (!next) return;
    setActivePersonaId(next.id);
    setActivePositionId(next.positions[0].id);
    setLastActionNotice(
      `Đã chuyển ngữ cảnh sang ${next.honorificName} (${next.positions[0].title}).`
    );
  }, []);

  const switchPosition = useCallback(
    (positionId: string) => {
      const nextPos = activePersona.positions.find((p) => p.id === positionId);
      if (!nextPos) return;
      setActivePositionId(nextPos.id);
      setLastActionNotice(
        `Đang tác nghiệp với vai trò: ${nextPos.title} (${nextPos.unitName}).`
      );
    },
    [activePersona]
  );

  const toggleIncludeAllMyRoles = useCallback(() => {
    setIncludeAllMyRoles((prev) => !prev);
  }, []);

  const toggleIncludeUniversityWide = useCallback(() => {
    setIncludeUniversityWide((prev) => !prev);
  }, []);

  const toggleCalendarCategory = useCallback((category: CalendarCategory) => {
    setActiveCalendarCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    );
  }, []);

  const advancePlanStage = useCallback(
    (planId: string, note?: string) => {
      const nowLabel = getNowLabelVi();
      let noticeText = '';

      setPlans((prev) =>
        prev.map((plan) => {
          if (plan.id !== planId) return plan;

          let nextStage: PlanStage = plan.stage;
          let nextVersion = plan.currentVersion;
          const nextVersions = [...plan.versions];
          const nextParallel = { ...plan.parallelFeedback };
          const nextOffice = { ...plan.officeFormatNote };
          const nextBgh = plan.bghFeedback ? { ...plan.bghFeedback } : undefined;
          const nextComments = [...plan.comments];

          switch (plan.stage) {
            case 'unit_submitted':
              nextStage = 'cluster_dept_review';
              noticeText = `Đã chuyển ${plan.planCode} sang Bước 2 (Thẩm định song song Cụm và Ban chuyên môn).`;
              break;
            case 'cluster_dept_review':
              nextStage = 'office_format_review';
              nextParallel.clusterReview = {
                ...nextParallel.clusterReview,
                status: 'approved',
                updatedAt: nowLabel,
              };
              nextParallel.deptReview = {
                ...nextParallel.deptReview,
                status: 'approved',
                note:
                  note?.trim() ||
                  'Đã thống nhất chuyên môn, chuyển Văn phòng 206.B06 rà soát thể thức.',
                updatedAt: nowLabel,
              };
              noticeText = `Đã hoàn tất thẩm định song song ${plan.planCode}, chuyển Văn phòng 206.B06.`;
              break;
            case 'office_format_review':
              nextStage = 'btk_review';
              nextOffice.status = 'passed';
              nextOffice.note =
                note?.trim() ||
                'Đạt chuẩn thể thức văn bản HSV Trường và cân đối dự toán. Kính trình Ban Thư ký.';
              nextOffice.updatedAt = nowLabel;
              noticeText = `Văn phòng 206.B06 xác nhận thể thức ${plan.planCode}, chuyển Bước 4 (Ban Thư ký).`;
              break;
            case 'btk_review':
              nextStage = 'submitted_to_bgh';
              noticeText = `Ban Thư ký đã ký trình ${plan.planCode} lên Ban Giám hiệu (Bước 5).`;
              break;
            case 'bgh_revision_needed': {
              nextStage = 'btk_review';
              nextVersion = plan.currentVersion + 1;
              nextVersions.push({
                version: nextVersion,
                label: `v${nextVersion} · Đã chỉnh sửa theo góp ý BGH`,
                updatedAt: nowLabel,
                updatedBy: activePersona.honorificName,
                changeSummary:
                  note?.trim() ||
                  'Đã bổ sung đầy đủ yêu cầu của Ban Giám hiệu, gửi lại Ban Thư ký thẩm định trước khi trình lại BGH.',
                documentFileName: `26.12.05 [HSV] [${plan.planCode.replace('/', '-')}] Ban chinh sua v${nextVersion}.docx`,
              });
              if (nextBgh) {
                nextBgh.resolvedInVersion = nextVersion;
              }
              noticeText = `Đã nộp phiên bản v${nextVersion} của ${plan.planCode} quay lại Ban Thư ký kiểm duyệt trình lại BGH.`;
              break;
            }
            case 'submitted_to_bgh':
              nextStage = 'approved';
              noticeText = `Ban Giám hiệu đã phê duyệt ban hành chính thức ${plan.planCode} (Bước 6).`;
              break;
            case 'approved':
              return plan;
          }

          if (note?.trim()) {
            nextComments.push({
              id: `cmt-plan-${Date.now()}`,
              authorId: activePersona.id,
              authorName: activePersona.honorificName,
              authorRole: activePosition.title,
              content: note.trim(),
              mentions: [],
              createdAt: nowLabel,
            });
          }

          return {
            ...plan,
            stage: nextStage,
            currentVersion: nextVersion,
            versions: nextVersions,
            parallelFeedback: nextParallel,
            officeFormatNote: nextOffice,
            bghFeedback: nextBgh,
            comments: nextComments,
          };
        })
      );

      if (noticeText) setLastActionNotice(noticeText);
    },
    [activePersona, activePosition]
  );

  const requestPlanBghRevision = useCallback(
    (planId: string, feedbackNote: string) => {
      const nowLabel = getNowLabelVi();
      const cleanNote =
        feedbackNote.trim() ||
        'Đề nghị BTC làm rõ phương án an ninh trật tự, bổ sung danh sách nhân sự hỗ trợ và hoàn thiện bảng dự toán trước khi trình lại qua Ban Thư ký.';

      setPlans((prev) =>
        prev.map((plan) => {
          if (plan.id !== planId) return plan;
          return {
            ...plan,
            stage: 'bgh_revision_needed',
            bghFeedback: {
              reviewer: 'Ban Giám hiệu (qua Phòng Công tác Sinh viên)',
              returnedAt: nowLabel,
              note: cleanNote,
            },
            comments: [
              ...plan.comments,
              {
                id: `cmt-bgh-${Date.now()}`,
                authorId: activePersona.id,
                authorName: activePersona.honorificName,
                authorRole: activePosition.title,
                content: `Ghi nhận ý kiến BGH yêu cầu điều chỉnh: ${cleanNote}`,
                mentions: [],
                createdAt: nowLabel,
              },
            ],
          };
        })
      );
      setLastActionNotice(
        'Đã ghi nhận phản hồi BGH: Kế hoạch được chuyển về vòng điều chỉnh BTC → trình lại BTK.'
      );
    },
    [activePersona, activePosition]
  );

  const returnPlanStage = useCallback(
    (planId: string, reason: string) => {
      const nowLabel = getNowLabelVi();
      const cleanReason =
        reason.trim() || 'Đề nghị rà soát lại nội dung và phụ lục dự toán.';

      setPlans((prev) =>
        prev.map((plan) => {
          if (plan.id !== planId) return plan;
          const prevStageMap: Record<PlanStage, PlanStage> = {
            unit_submitted: 'unit_submitted',
            cluster_dept_review: 'unit_submitted',
            office_format_review: 'cluster_dept_review',
            btk_review: 'office_format_review',
            submitted_to_bgh: 'bgh_revision_needed',
            bgh_revision_needed: 'unit_submitted',
            approved: 'btk_review',
          };
          return {
            ...plan,
            stage: prevStageMap[plan.stage],
            comments: [
              ...plan.comments,
              {
                id: `cmt-ret-${Date.now()}`,
                authorId: activePersona.id,
                authorName: activePersona.honorificName,
                authorRole: activePosition.title,
                content: `Trả hồ sơ hoàn thiện lại: ${cleanReason}`,
                mentions: [],
                createdAt: nowLabel,
              },
            ],
          };
        })
      );
      setLastActionNotice('Đã gửi yêu cầu bổ sung và trả Kế hoạch về bước trước.');
    },
    [activePersona, activePosition]
  );

  const addPlanComment = useCallback(
    (planId: string, content: string, mentions: string[] = []) => {
      const clean = content.trim();
      if (!clean) return;
      const detectedMentions =
        mentions.length > 0
          ? mentions
          : (clean.match(/@[a-z0-9-]+/gi) ?? []);
      setPlans((prev) =>
        prev.map((plan) =>
          plan.id === planId
            ? {
                ...plan,
                comments: [
                  ...plan.comments,
                  {
                    id: `cmt-p-${Date.now()}`,
                    authorId: activePersona.id,
                    authorName: activePersona.honorificName,
                    authorRole: activePosition.title,
                    content: clean,
                    mentions: detectedMentions,
                    createdAt: getNowLabelVi(),
                  },
                ],
              }
            : plan
        )
      );
      setLastActionNotice('Đã đăng bình luận ngữ cảnh trên Kế hoạch.');
    },
    [activePersona, activePosition]
  );

  const advanceTicketStatus = useCallback(
    (ticketId: string, note?: string) => {
      const nowLabel = getNowLabelVi();
      let approvedRoomTicket: ProtoTicket | null = null;
      let noticeText = '';

      setTickets((prev) =>
        prev.map((ticket) => {
          if (ticket.id !== ticketId) return ticket;
          const nextMap: Record<TicketStatus, TicketStatus> = {
            submitted: 'in_processing',
            in_processing: 'pending_approval',
            pending_approval: 'approved',
            returned: 'in_processing',
            approved: 'approved',
          };
          const nextStatus = nextMap[ticket.status];
          const updated: ProtoTicket = {
            ...ticket,
            status: nextStatus,
            updatedAt: nowLabel,
            steps: buildStepsForTicketStatus(ticket.steps, nextStatus),
            slaLabel:
              nextStatus === 'approved'
                ? ticket.type === 'room_booking'
                  ? 'Đã chốt khóa lịch trên Lịch thông minh'
                  : ticket.type === 'gcn_issue'
                    ? 'Đã ban hành QĐ và đẩy E-Certificate về /portal'
                    : ticket.type === 'event_publish'
                      ? 'Đã công khai sự kiện lên /su-kien'
                      : 'Đã phê duyệt hoàn tất'
                : ticket.slaLabel,
            comments: note?.trim()
              ? [
                  ...ticket.comments,
                  {
                    id: `cmt-tk-${Date.now()}`,
                    authorId: activePersona.id,
                    authorName: activePersona.honorificName,
                    authorRole: activePosition.title,
                    content: note.trim(),
                    mentions: [],
                    createdAt: nowLabel,
                  },
                ]
              : ticket.comments,
          };

          if (
            nextStatus === 'approved' &&
            ticket.type === 'room_booking' &&
            ticket.roomBooking
          ) {
            approvedRoomTicket = updated;
          }

          noticeText = `Đã chuyển ${ticket.ticketCode} sang trạng thái "${TICKET_STATUS_META[nextStatus].label}".`;
          return updated;
        })
      );

      if (approvedRoomTicket) {
        const booked = approvedRoomTicket as ProtoTicket;
        const rb = booked.roomBooking;
        if (rb) {
          const room = getRoomByCode(rb.roomCode);
          setCalendarItems((prev) => {
            const exists = prev.some(
              (c) => c.linkedEntityType === 'ticket' && c.linkedEntityId === booked.id
            );
            if (exists) return prev;
            return [
              ...prev,
              {
                id: `cal-room-${booked.id}`,
                title: `Khóa phòng ${rb.roomCode} – ${rb.purpose} (${booked.ticketCode})`,
                category: 'room_booking',
                date: rb.date,
                startTime: rb.startTime,
                endTime: rb.endTime,
                location: room ? room.name : rb.roomCode,
                roomCode: rb.roomCode,
                description: `Đã chốt khóa lịch qua Văn phòng 206.B06 · Quy mô dự kiến ${rb.expectedAttendees} người.`,
                organizer: booked.requesterUnit,
                audienceTags: [...booked.audienceTags, 'VP_206'],
                assigneeIds: [booked.requesterId, 'hanh-cvp'],
                isUniversityWide: false,
                linkedEntityType: 'ticket',
                linkedEntityId: booked.id,
              },
            ];
          });
          noticeText = `Đã chốt khóa lịch ${rb.roomCode} (${formatIsoDateVi(rb.date)}, ${rb.startTime}–${rb.endTime}) và đồng bộ lên Lịch thông minh.`;
        }
      }

      if (noticeText) setLastActionNotice(noticeText);
    },
    [activePersona, activePosition]
  );

  const returnTicket = useCallback(
    (ticketId: string, reason: string) => {
      const nowLabel = getNowLabelVi();
      const clean = reason.trim() || 'Đề nghị bổ sung hồ sơ minh chứng đính kèm.';
      setTickets((prev) =>
        prev.map((ticket) => {
          if (ticket.id !== ticketId) return ticket;
          return {
            ...ticket,
            status: 'returned',
            updatedAt: nowLabel,
            steps: buildStepsForTicketStatus(ticket.steps, 'returned'),
            comments: [
              ...ticket.comments,
              {
                id: `cmt-tk-ret-${Date.now()}`,
                authorId: activePersona.id,
                authorName: activePersona.honorificName,
                authorRole: activePosition.title,
                content: `Yêu cầu bổ sung: ${clean}`,
                mentions: [],
                createdAt: nowLabel,
              },
            ],
          };
        })
      );
      setLastActionNotice('Đã chuyển Ticket sang trạng thái Yêu cầu bổ sung hồ sơ.');
    },
    [activePersona, activePosition]
  );

  const addTicketComment = useCallback(
    (ticketId: string, content: string, mentions: string[] = []) => {
      const clean = content.trim();
      if (!clean) return;
      const detected =
        mentions.length > 0 ? mentions : (clean.match(/@[a-z0-9-]+/gi) ?? []);
      setTickets((prev) =>
        prev.map((ticket) =>
          ticket.id === ticketId
            ? {
                ...ticket,
                comments: [
                  ...ticket.comments,
                  {
                    id: `cmt-tk-${Date.now()}`,
                    authorId: activePersona.id,
                    authorName: activePersona.honorificName,
                    authorRole: activePosition.title,
                    content: clean,
                    mentions: detected,
                    createdAt: getNowLabelVi(),
                  },
                ],
              }
            : ticket
        )
      );
      setLastActionNotice('Đã thêm ghi chú trao đổi trên Ticket.');
    },
    [activePersona, activePosition]
  );

  const submitRoomBookingTicket = useCallback(
    (input: NewRoomBookingInput): NewRoomBookingResult => {
      const conflictCheck = detectRoomConflict(
        calendarItems,
        input.roomCode,
        input.date,
        input.startTime,
        input.endTime
      );

      if (conflictCheck.hasConflict) {
        setLastActionNotice(conflictCheck.message);
        return {
          ok: false,
          message: conflictCheck.message,
          conflicts: conflictCheck.conflicts,
        };
      }

      const room = getRoomByCode(input.roomCode);
      const nextNum = 43 + tickets.filter((t) => t.type === 'room_booking').length;
      const code = `TK-PHONG-0${nextNum}`;
      const newTicket: ProtoTicket = {
        id: `tk-room-${Date.now()}`,
        ticketCode: code,
        type: 'room_booking',
        title: `Đặt ${room ? room.name : input.roomCode} – ${input.purpose.trim() || 'Hoạt động đơn vị'}`,
        description: `Đặt ${room ? room.name : input.roomCode} ngày ${formatIsoDateVi(input.date)} (${input.startTime} – ${input.endTime}), dự kiến ${input.expectedAttendees} người tham dự.${input.attachedPlanCode ? ` Đính kèm kế hoạch ${input.attachedPlanCode}.` : ''}`,
        requesterUnit: activePosition.unitName,
        requesterName: activePersona.honorificName,
        requesterId: activePersona.id,
        handlerUnit: 'Văn phòng HSV Trường (206.B06)',
        handlerName: 'Đ/c Phạm Thị Hồng Ngọc',
        approverRole: 'Chánh Văn phòng 206.B06',
        approverName: 'Đ/c Nguyễn Mỹ Hạnh',
        priority: 'high',
        status: 'submitted',
        slaLabel: 'Trống lịch – Chờ Văn phòng 206.B06 điều phối',
        slaDaysLeft: 2,
        createdAt: getNowLabelVi(),
        updatedAt: getNowLabelVi(),
        linkedPlanCode: input.attachedPlanCode?.trim() || undefined,
        audienceTags: [...activePosition.tags, 'VP_206'],
        steps: [
          { label: 'Gửi phiếu đặt phòng và kiểm trùng', owner: activePosition.unitName, status: 'done' },
          { label: 'Văn phòng 206.B06 điều phối thiết bị', owner: 'VP 206.B06', status: 'current' },
          { label: 'Chánh VP chốt khóa lịch phòng', owner: 'Đ/c Nguyễn Mỹ Hạnh', status: 'upcoming' },
        ],
        roomBooking: {
          roomCode: input.roomCode,
          date: input.date,
          startTime: input.startTime,
          endTime: input.endTime,
          expectedAttendees: input.expectedAttendees,
          purpose: input.purpose.trim() || 'Hoạt động sinh viên EIU',
          attachedPlanCode: input.attachedPlanCode?.trim() || undefined,
        },
        comments: [],
      };

      setTickets((prev) => [newTicket, ...prev]);
      const okMsg = `Đã tạo Ticket ${code} đặt ${room ? room.name : input.roomCode} ngày ${formatIsoDateVi(input.date)} (${input.startTime}–${input.endTime}).`;
      setLastActionNotice(okMsg);
      return {
        ok: true,
        message: okMsg,
        ticket: newTicket,
      };
    },
    [calendarItems, tickets, activePersona, activePosition]
  );

  const moveTaskStatus = useCallback((taskId: string, newStatus: TaskStatus) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, status: newStatus } : task
      )
    );
    setLastActionNotice(
      `Đã chuyển tác vụ sang cột "${TASK_STATUS_META[newStatus].label}".`
    );
  }, []);

  const toggleTaskChecklistItem = useCallback(
    (taskId: string, checklistItemId: string) => {
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId
            ? {
                ...task,
                checklist: task.checklist.map((ck) =>
                  ck.id === checklistItemId ? { ...ck, done: !ck.done } : ck
                ),
              }
            : task
        )
      );
    },
    []
  );

  const addTaskComment = useCallback(
    (taskId: string, content: string, mentions: string[] = []) => {
      const clean = content.trim();
      if (!clean) return;
      const detected =
        mentions.length > 0 ? mentions : (clean.match(/@[a-z0-9-]+/gi) ?? []);
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId
            ? {
                ...task,
                comments: [
                  ...task.comments,
                  {
                    id: `cmt-task-${Date.now()}`,
                    authorId: activePersona.id,
                    authorName: activePersona.honorificName,
                    authorRole: activePosition.title,
                    content: clean,
                    mentions: detected,
                    createdAt: getNowLabelVi(),
                  },
                ],
              }
            : task
        )
      );
      setLastActionNotice('Đã đăng bình luận trên tác vụ.');
    },
    [activePersona, activePosition]
  );

  const confirmAnnouncementRead = useCallback(
    (announcementId: string) => {
      setAnnouncements((prev) =>
        prev.map((ann) => {
          if (ann.id !== announcementId) return ann;
          if (ann.readByIds.includes(activePersona.id)) return ann;
          return {
            ...ann,
            readByIds: [...ann.readByIds, activePersona.id],
          };
        })
      );
      setLastActionNotice(
        `${activePersona.honorificName} đã xác nhận tiếp nhận Thông báo điều hành.`
      );
    },
    [activePersona]
  );

  const addAnnouncementComment = useCallback(
    (announcementId: string, content: string, mentions: string[] = []) => {
      const clean = content.trim();
      if (!clean) return;
      const detected =
        mentions.length > 0 ? mentions : (clean.match(/@[a-z0-9-]+/gi) ?? []);
      setAnnouncements((prev) =>
        prev.map((ann) =>
          ann.id === announcementId
            ? {
                ...ann,
                comments: [
                  ...ann.comments,
                  {
                    id: `cmt-ann-${Date.now()}`,
                    authorId: activePersona.id,
                    authorName: activePersona.honorificName,
                    authorRole: activePosition.title,
                    content: clean,
                    mentions: detected,
                    createdAt: getNowLabelVi(),
                  },
                ],
              }
            : ann
        )
      );
    },
    [activePersona, activePosition]
  );

  const checkInMeeting = useCallback(
    (meetingId: string) => {
      setMeetings((prev) =>
        prev.map((mtg) => {
          if (mtg.id !== meetingId) return mtg;
          if (mtg.checkedInPersonaIds.includes(activePersona.id)) return mtg;
          return {
            ...mtg,
            checkedInCount: Math.min(mtg.attendeeCount, mtg.checkedInCount + 1),
            checkedInPersonaIds: [...mtg.checkedInPersonaIds, activePersona.id],
          };
        })
      );
      setLastActionNotice(
        `${activePersona.honorificName} đã điểm danh QR tham dự phiên họp không giấy.`
      );
    },
    [activePersona]
  );

  const voteMeetingResolution = useCallback(
    (
      meetingId: string,
      resolutionId: string,
      choice: 'agree' | 'disagree' | 'abstain'
    ) => {
      setMeetings((prev) =>
        prev.map((mtg) => {
          if (mtg.id !== meetingId) return mtg;
          return {
            ...mtg,
            resolutions: mtg.resolutions.map((res) => {
              if (res.id !== resolutionId) return res;
              const prevChoice = res.votedByPersona[activePersona.id];
              if (prevChoice === choice) return res;

              let agree = res.agreeCount;
              let disagree = res.disagreeCount;
              let abstain = res.abstainCount;

              if (prevChoice === 'agree') agree = Math.max(0, agree - 1);
              if (prevChoice === 'disagree') disagree = Math.max(0, disagree - 1);
              if (prevChoice === 'abstain') abstain = Math.max(0, abstain - 1);

              if (choice === 'agree') agree += 1;
              if (choice === 'disagree') disagree += 1;
              if (choice === 'abstain') abstain += 1;

              return {
                ...res,
                agreeCount: agree,
                disagreeCount: disagree,
                abstainCount: abstain,
                votedByPersona: {
                  ...res.votedByPersona,
                  [activePersona.id]: choice,
                },
              };
            }),
          };
        })
      );
      setLastActionNotice('Đã ghi nhận phiếu biểu quyết Nghị quyết trực tuyến.');
    },
    [activePersona]
  );

  const addPersonalCalendarNote = useCallback(
    (input: NewPersonalNoteInput) => {
      const title = input.title.trim();
      if (!title) return null;
      const noteItem: ProtoCalendarItem = {
        id: `cal-note-${Date.now()}`,
        title,
        category: 'personal_note',
        date: input.date || PROTO_TODAY,
        startTime: input.startTime || '18:00',
        endTime: input.endTime || '19:00',
        location: input.location?.trim() || 'Ghi chú cá nhân',
        description:
          input.description?.trim() ||
          `Ghi chú riêng của ${activePersona.honorificName}.`,
        organizer: activePersona.honorificName,
        audienceTags: [],
        assigneeIds: [activePersona.id],
        isUniversityWide: false,
        linkedEntityType: 'personal',
      };
      setCalendarItems((prev) => [...prev, noteItem]);
      setLastActionNotice(
        `Đã thêm ghi chú cá nhân "${title}" vào ngày ${formatIsoDateVi(noteItem.date)}.`
      );
      return noteItem;
    },
    [activePersona]
  );

  const exportCalendarItemIcs = useCallback((item: ProtoCalendarItem) => {
    downloadIcsFile(item);
    setLastActionNotice(`Đã xuất tệp lịch chuẩn .ics cho "${item.title}".`);
  }, []);

  const clearActionNotice = useCallback(() => {
    setLastActionNotice(null);
  }, []);

  const resetDemoData = useCallback(() => {
    setPlans(INITIAL_PROTO_PLANS);
    setTickets(INITIAL_PROTO_TICKETS);
    setTasks(INITIAL_PROTO_TASKS);
    setCalendarItems(INITIAL_PROTO_CALENDAR_ITEMS);
    setAnnouncements(INITIAL_PROTO_ANNOUNCEMENTS);
    setMeetings(INITIAL_PROTO_MEETINGS);
    setActiveCalendarCategories(ALL_CALENDAR_CATEGORIES);
    setIncludeAllMyRoles(true);
    setIncludeUniversityWide(true);
    setLastActionNotice('Đã khôi phục toàn bộ dữ liệu mẫu E-Office về trạng thái ban đầu.');
  }, []);

  return {
    today: PROTO_TODAY,
    todayLabel: PROTO_TODAY_LABEL,
    personas: PROTO_PERSONAS,
    rooms: EIU_BOOKABLE_ROOMS,
    mentionTargets: PROTO_MENTION_TARGETS,
    activePersona,
    activePosition,
    activePositionId: activePosition.id,
    includeAllMyRoles,
    includeUniversityWide,
    activeCalendarCategories,
    plans,
    tickets,
    tasks,
    calendarItems,
    filteredCalendarItems,
    announcements,
    meetings,
    lastActionNotice,
    switchPersona,
    switchPosition,
    setIncludeAllMyRoles,
    toggleIncludeAllMyRoles,
    setIncludeUniversityWide,
    toggleIncludeUniversityWide,
    toggleCalendarCategory,
    setActiveCalendarCategories,
    advancePlanStage,
    requestPlanBghRevision,
    returnPlanStage,
    addPlanComment,
    advanceTicketStatus,
    returnTicket,
    addTicketComment,
    submitRoomBookingTicket,
    moveTaskStatus,
    toggleTaskChecklistItem,
    addTaskComment,
    confirmAnnouncementRead,
    addAnnouncementComment,
    checkInMeeting,
    voteMeetingResolution,
    addPersonalCalendarNote,
    exportCalendarItemIcs,
    clearActionNotice,
    resetDemoData,
  };
}

export type ProtoEofficeStore = ReturnType<typeof useProtoEofficeStore>;
