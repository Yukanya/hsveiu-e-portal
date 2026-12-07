import type { EventItem, EventStatusTag } from '@/types';

export const CANONICAL_PORTAL_ORIGIN = 'https://hsv.eiu.edu.vn';

/**
 * Tạo đường dẫn xác thực chuẩn cho mã QR trên Giấy chứng nhận và Bảng điểm ngoại khóa
 */
export function buildCertVerifyUrl(query: string): string {
  return `${CANONICAL_PORTAL_ORIGIN}/tra-cuu-gcn?q=${encodeURIComponent(
    query.trim()
  )}`;
}

/**
 * Chống CSV Formula Injection (Excel / Google Sheets) và chuẩn hóa xuống dòng RFC 4180
 */
export function escapeCsvCell(val: string | number): string {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? String(val) : '0';
  }
  let str = String(val ?? '');
  const trimmedLeading = str.replace(/^ +/, '');
  if (/^[=+\-@\t\r]/.test(str) || /^[=+\-@\t\r]/.test(trimmedLeading)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str) || str.startsWith("'")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Chuyển chuỗi dd/mm/yyyy thành timestamp để sắp xếp văn bản mới nhất
 */
export function parseDdMmYyyy(dateStr: string): number {
  const parts = dateStr.split('/');
  if (parts.length !== 3) return 0;
  const day = Number(parts[0]);
  const month = Number(parts[1]);
  const year = Number(parts[2]);
  if (!Number.isFinite(day) || !Number.isFinite(month) || !Number.isFinite(year)) {
    return 0;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) return 0;
  const dt = new Date(year, month - 1, day);
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day
  ) {
    return 0;
  }
  return dt.getTime();
}

/**
 * Định dạng ngày kiểu dấu chấm EIU: dd.mm.yyyy
 */
export function formatDateDot(isoStr?: string | null): string {
  if (!isoStr) return 'Đang cập nhật';
  const parts = isoStr.split('T')[0].split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
  }
  const dt = new Date(isoStr);
  if (isNaN(dt.getTime())) return isoStr;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(dt.getDate())}.${pad(dt.getMonth() + 1)}.${dt.getFullYear()}`;
}

/**
 * Định dạng khoảng giờ theo giờ Việt Nam, kể cả khi người xem ở múi giờ khác.
 */
const eventDateFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric',
});
const eventTimeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function formatEventTimeRange(
  startIso?: string | null,
  endIso?: string | null
): string {
  if (!startIso || !endIso) return 'Thời gian đang cập nhật';
  const s = new Date(startIso);
  const e = new Date(endIso);
  if (isNaN(s.getTime()) || isNaN(e.getTime())) {
    return 'Thời gian đang cập nhật';
  }
  const start = eventTimeFormat.format(s);
  const end = eventTimeFormat.format(e);
  const startDate = eventDateFormat.format(s);
  const endDate = eventDateFormat.format(e);
  return startDate === endDate ? `${start} - ${end}, ${startDate}` : `${start}, ${startDate} – ${end}, ${endDate}`;
}

export interface EventCardMeta {
  deadline: string;
  label: EventStatusTag;
  bgClass: string;
  isOpen: boolean;
  ctaText: string;
}

function formatDdMmYyyyFromDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/**
 * Chuẩn hóa 07 Tag trạng thái sự kiện theo thời gian thực, sĩ số tối đa và quy chuẩn UI
 */
export function getEventCardMeta(
  ev: EventItem,
  options?: {
    nowMs?: number | null;
    dynamicRegisteredCount?: number;
    isAlreadyRegistered?: boolean;
  }
): EventCardMeta {
  const nowMs =
    options?.nowMs !== undefined
      ? options.nowMs
      : typeof window !== 'undefined'
      ? Date.now()
      : null;
  const s = ev.startTime ? new Date(ev.startTime) : null;
  const e = ev.endTime ? new Date(ev.endTime) : null;
  const hasValidStart = Boolean(s && !isNaN(s.getTime()));
  const hasValidEnd = Boolean(e && !isNaN(e.getTime()));

  let label: EventStatusTag = ev.statusTag || 'Đang mở đăng ký';

  // Ưu tiên trạng thái quy trình pháp lý đã kết thúc hoặc thời gian thực đã khép lại
  if (
    ev.certWorkflowStatus === 'decision_issued' ||
    ev.certWorkflowStatus === 'list_submitted_sla' ||
    (nowMs !== null && hasValidEnd && nowMs > (e as Date).getTime())
  ) {
    label = 'Đã kết thúc';
  } else if (
    ev.certWorkflowStatus === 'ongoing' ||
    (nowMs !== null &&
      hasValidStart &&
      hasValidEnd &&
      nowMs >= (s as Date).getTime() &&
      nowMs <= (e as Date).getTime())
  ) {
    label = 'Đang diễn ra';
  } else if (!ev.statusTag) {
    label = 'Đang mở đăng ký';
  }

  // Nếu đang ở trạng thái mở đơn nhưng đã chạm trần sĩ số (và SV hiện tại chưa đăng ký)
  const effectiveRegistered =
    options?.dynamicRegisteredCount ?? ev.registeredCount;
  const isOpenLabel =
    label === 'Đang mở đăng ký' ||
    label === 'Còn 5 ngày' ||
    label === 'Còn 2 ngày';
  if (
    isOpenLabel &&
    !options?.isAlreadyRegistered &&
    ev.maxParticipants > 0 &&
    effectiveRegistered >= ev.maxParticipants
  ) {
    label = 'Đã đóng đăng ký';
  }

  const formattedStartDate = hasValidStart
    ? formatDdMmYyyyFromDate(s as Date)
    : 'Đang cập nhật';

  // Lùi đúng 2 ngày theo lịch dương (xử lý chuẩn khi sự kiện rơi vào ngày 01 hoặc 02 đầu tháng)
  const twoDaysBeforeStr = hasValidStart
    ? (() => {
        const d = new Date((s as Date).getTime());
        d.setDate(d.getDate() - 2);
        return formatDdMmYyyyFromDate(d);
      })()
    : formattedStartDate;

  switch (label) {
    case 'Chưa mở đăng ký':
      return {
        deadline: `Mở đơn: ${formattedStartDate}`,
        label: 'Chưa mở đăng ký',
        bgClass: 'bg-slate-600 text-white',
        isOpen: false,
        ctaText: 'CHƯA MỞ ĐƠN',
      };

    case 'Đang mở đăng ký':
      return {
        deadline: `17:00 ${twoDaysBeforeStr}`,
        label: 'Đang mở đăng ký',
        bgClass: 'bg-[#51803A] text-white',
        isOpen: true,
        ctaText: 'ĐĂNG KÝ NGAY',
      };

    case 'Còn 5 ngày':
      return {
        deadline: `17:00 ${twoDaysBeforeStr}`,
        label: 'Còn 5 ngày',
        bgClass: 'bg-[#FCB900] text-[#02294E]',
        isOpen: true,
        ctaText: 'ĐĂNG KÝ NGAY',
      };

    case 'Còn 2 ngày':
      return {
        deadline: `17:00 ${twoDaysBeforeStr}`,
        label: 'Còn 2 ngày',
        bgClass: 'bg-[#C10230] text-white',
        isOpen: true,
        ctaText: 'ĐĂNG KÝ NGAY',
      };

    case 'Đã đóng đăng ký':
      return {
        deadline: `17:00 ${twoDaysBeforeStr}`,
        label: 'Đã đóng đăng ký',
        bgClass: 'bg-[#EEB31D] text-[#02294E]',
        isOpen: false,
        ctaText: 'ĐÃ ĐÓNG ĐƠN',
      };

    case 'Đang diễn ra':
      return {
        deadline: hasValidEnd
          ? `Kết thúc: ${formatDdMmYyyyFromDate(e as Date)}`
          : formattedStartDate,
        label: 'Đang diễn ra',
        bgClass: 'bg-[#0054A6] text-white',
        isOpen: false,
        ctaText: 'ĐANG DIỄN RA',
      };

    case 'Đã kết thúc':
    default:
      return {
        deadline: `Đã khép lại (${formattedStartDate})`,
        label: 'Đã kết thúc',
        bgClass: 'bg-slate-700 text-slate-100',
        isOpen: false,
        ctaText: 'NHẬN GCN',
      };
  }
}

/**
 * Chuẩn hóa số hiệu Quyết định (VD: '32/qd-hsv', 'QD32', '32/QĐ' -> '32/QĐ-HSV')
 * Trả về chuỗi rỗng nếu không đúng khuôn dạng số hiệu Quyết định hợp lệ.
 */
export function normalizeDecisionCode(raw: string): string | null {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (!cleaned) return null;

  // Hỗ trợ viết tắt QD32 / QĐ32 / QD-32
  const shortMatch = cleaned.match(/^Q[ĐD]-?(\d{1,4})$/);
  if (shortMatch) {
    return `${Number(shortMatch[1])}/QĐ-HSV`;
  }

  // Hỗ trợ 32/QĐ hoặc 32/QD
  const mediumMatch = cleaned.match(/^(\d{1,4})\/Q[ĐD]$/);
  if (mediumMatch) {
    return `${Number(mediumMatch[1])}/QĐ-HSV`;
  }

  // Chuẩn đầy đủ: <số>/QĐ-HSV hoặc <số>/QĐLB-ĐTN-HSV
  const fullMatch = cleaned.match(/^(\d{1,4})\/(Q[ĐD](?:LB)?-[A-ZĐ-]+)$/);
  if (fullMatch) {
    const num = Number(fullMatch[1]);
    const suffix = fullMatch[2].replace(/^QD/, 'QĐ');
    return `${num}/${suffix}`;
  }

  return null;
}

/**
 * Kiểm tra xem từ khóa người dùng nhập có phải đang tìm theo Số Quyết định hay không
 */
export function looksLikeDecisionQuery(raw: string): boolean {
  const upper = raw.trim().toUpperCase();
  if (!upper) return false;
  if (normalizeDecisionCode(upper) !== null) return true;
  return upper.includes('/QĐ') || upper.includes('/QD');
}

/**
 * Thể thức quyền hạn người ký trên Giấy chứng nhận Phụ lục 2 (QĐ 28/QĐ-HSV)
 */
export function getSignerAuthorityLines(signerTitle: string): string[] {
  const normalized = (signerTitle || '').trim();
  const lower = normalized.toLowerCase();
  if (lower.startsWith('phó chủ tịch')) {
    return ['KT. CHỦ TỊCH', 'PHÓ CHỦ TỊCH'];
  }
  if (lower.startsWith('chủ tịch')) {
    return ['CHỦ TỊCH'];
  }
  if (!normalized) {
    return ['CHỦ TỊCH'];
  }
  return [normalized.toUpperCase()];
}

export interface QuarterNumericInput {
  creditsStr: string;
  gpaStr: string;
}

/**
 * Tính GPA năm học theo bình quân gia quyền tín chỉ 4 học kỳ EIU và ưu tiên lấy max(GPA năm, GPA tích lũy)
 * Theo đúng Quyết định 09/QĐ-HSV sửa đổi, bổ sung năm 2026 (ngưỡng đạt Học tập tốt >= 3.00/4.00)
 */
export function calculateEffectiveSv5tGpa(
  quarters: QuarterNumericInput[],
  cumulativeGpaStr: string
): {
  totalCredits: number;
  weightedYearGpa: number;
  cumulativeGpa: number;
  effectiveGpa: number;
  usedMethod: 'GPA trung bình năm học (gia quyền tín chỉ)' | 'GPA tích lũy toàn khóa';
  isAcademicQualified: boolean;
} {
  let totalCredits = 0;
  let weightedPoints = 0;

  for (const q of quarters) {
    const credits = Math.max(0, Number(q.creditsStr) || 0);
    const gpa = Math.min(4, Math.max(0, Number(q.gpaStr) || 0));
    if (credits > 0) {
      totalCredits += credits;
      weightedPoints += credits * gpa;
    }
  }

  const weightedYearGpa =
    totalCredits > 0 ? Number((weightedPoints / totalCredits).toFixed(2)) : 0;
  const cumulativeGpa = Number(
    Math.min(4, Math.max(0, Number(cumulativeGpaStr) || 0)).toFixed(2)
  );
  const useWeighted = weightedYearGpa >= cumulativeGpa;
  const effectiveGpa = useWeighted ? weightedYearGpa : cumulativeGpa;

  return {
    totalCredits,
    weightedYearGpa,
    cumulativeGpa,
    effectiveGpa,
    usedMethod: useWeighted
      ? 'GPA trung bình năm học (gia quyền tín chỉ)'
      : 'GPA tích lũy toàn khóa',
    isAcademicQualified: effectiveGpa >= 3.0,
  };
}
