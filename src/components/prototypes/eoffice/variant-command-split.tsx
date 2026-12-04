'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Filter,
  KanbanSquare,
  Landmark,
  Layers,
  LayoutDashboard,
  MapPin,
  Menu,
  MessageSquare,
  MinusCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  QrCode,
  Radio,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Square,
  ThumbsDown,
  ThumbsUp,
  Ticket,
  Undo2,
  Users,
  X,
} from 'lucide-react';
import {
  ALL_CALENDAR_CATEGORIES,
  CALENDAR_CATEGORY_META,
  PLAN_STAGE_META,
  PLAN_STAGE_ORDER,
  TASK_STATUS_META,
  TICKET_STATUS_META,
  TICKET_TYPE_META,
  detectRoomConflict,
  formatIsoDateVi,
  formatVndCurrency,
  getRoomByCode,
  type CalendarCategory,
  type EiuRoomCode,
  type PlanStage,
  type ProtoCalendarItem,
  type ProtoComment,
  type ProtoEofficeStore,
  type ProtoMeeting,
  type ProtoPlan,
  type ProtoTask,
  type ProtoTicket,
  type TaskPriority,
  type TaskStatus,
  type TicketStatus,
  type TicketType,
} from './proto-data';

// ============================================================================
// VARIANT 1: COMMAND SPLIT (Lark Approval & Linear-inspired Institutional UI)
// Collapsible Vertical Institutional Sidebar + Master-Detail 2-Column Inspector
// ============================================================================

type NavSectionId =
  | 'overview'
  | 'calendar'
  | 'plans'
  | 'tickets'
  | 'tasks'
  | 'meetings';

type CalendarViewMode = 'month' | 'week' | 'agenda';

const CATEGORY_FILTER_LABELS: Record<CalendarCategory, string> = {
  program: 'Chương trình',
  meeting: 'Hội họp',
  task_deadline: 'Deadline đầu việc',
  room_booking: 'Đặt 08 phòng EIU',
  personal_note: 'Ghi chú cá nhân',
};

const TICKET_FILTER_LABELS: Record<TicketType, string> = {
  room_booking: 'Đặt 08 phòng EIU',
  event_publish: 'Đăng sự kiện',
  gcn_issue: 'Cấp GCN',
  media_request: 'Truyền thông',
  office_admin: 'Hành chính 206.B06',
  org_personnel: 'Tổ chức',
};

const TICKET_TYPE_ORDER: TicketType[] = [
  'room_booking',
  'event_publish',
  'gcn_issue',
  'media_request',
  'office_admin',
  'org_personnel',
];

const TASK_STATUS_ORDER: TaskStatus[] = ['todo', 'in_progress', 'review', 'done'];

const DECEMBER_2026_DAYS: Array<{ iso: string | null; dayNum: number | null }> = (() => {
  // Dec 1, 2026 is Tuesday (index 1 in Mon..Sun grid)
  const cells: Array<{ iso: string | null; dayNum: number | null }> = [
    { iso: null, dayNum: null },
  ];
  for (let d = 1; d <= 31; d += 1) {
    const padded = String(d).padStart(2, '0');
    cells.push({ iso: `2026-12-${padded}`, dayNum: d });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ iso: null, dayNum: null });
  }
  return cells;
})();

const WEEK_1_DATES = [
  { iso: '2026-12-05', dow: 'T7', short: '05/12' },
  { iso: '2026-12-06', dow: 'CN', short: '06/12' },
  { iso: '2026-12-07', dow: 'T2', short: '07/12' },
  { iso: '2026-12-08', dow: 'T3', short: '08/12' },
  { iso: '2026-12-09', dow: 'T4', short: '09/12' },
  { iso: '2026-12-10', dow: 'T5', short: '10/12' },
  { iso: '2026-12-11', dow: 'T6', short: '11/12' },
];

const WEEK_2_DATES = [
  { iso: '2026-12-12', dow: 'T7', short: '12/12' },
  { iso: '2026-12-13', dow: 'CN', short: '13/12' },
  { iso: '2026-12-14', dow: 'T2', short: '14/12' },
  { iso: '2026-12-15', dow: 'T3', short: '15/12' },
  { iso: '2026-12-16', dow: 'T4', short: '16/12' },
  { iso: '2026-12-17', dow: 'T5', short: '17/12' },
  { iso: '2026-12-18', dow: 'T6', short: '18/12' },
];

function cleanCopyDash(text: string): string {
  return text.replace(/\u2014/g, '–');
}

function getToneBadgeClasses(
  tone: 'navy' | 'blue' | 'amber' | 'crimson' | 'green' | 'slate'
): string {
  switch (tone) {
    case 'navy':
      return 'bg-[#133F68] text-white';
    case 'blue':
      return 'bg-[#0054A6]/12 text-[#0054A6] border border-[#0054A6]/30';
    case 'amber':
      return 'bg-[#FCB900]/20 text-[#7A4600] border border-[#FCB900]/50';
    case 'crimson':
      return 'bg-[#C10230]/12 text-[#9E0024] border border-[#C10230]/35';
    case 'green':
      return 'bg-[#51803A]/14 text-[#2E521D] border border-[#51803A]/35';
    case 'slate':
    default:
      return 'bg-slate-100 text-slate-700 border border-slate-300';
  }
}

function getPriorityLabel(priority: TaskPriority | ProtoTicket['priority']): {
  label: string;
  classes: string;
} {
  switch (priority) {
    case 'urgent':
      return {
        label: 'Khẩn',
        classes: 'bg-[#C10230] text-white',
      };
    case 'high':
      return {
        label: 'Ưu tiên cao',
        classes: 'bg-[#FCB900]/25 text-[#7A4600] border border-[#FCB900]/55',
      };
    case 'medium':
    case 'normal':
      return {
        label: 'Tiêu chuẩn',
        classes: 'bg-slate-100 text-slate-700 border border-slate-300',
      };
    case 'low':
    default:
      return {
        label: 'Bình thường',
        classes: 'bg-slate-100 text-slate-600 border border-slate-200',
      };
  }
}

function renderHighlightedComment(text: string): React.ReactNode {
  const parts = cleanCopyDash(text).split(/(@[a-z0-9-]+)/gi);
  return parts.map((part, idx) => {
    if (part.startsWith('@') && part.length > 1) {
      return (
        <span
          key={`${part}-${idx}`}
          className="inline-block bg-[#0054A6]/12 text-[#0054A6] font-semibold px-1 rounded"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

// ============================================================================
// SUBCOMPONENT: CONTEXTUAL @TAG COMMENT THREAD
// ============================================================================

function MentionCommentThread({
  comments,
  mentionTargets,
  onSubmit,
  placeholder,
  title = 'Trao đổi ngữ cảnh và @tag cán bộ',
}: {
  comments: ProtoComment[];
  mentionTargets: ProtoEofficeStore['mentionTargets'];
  onSubmit: (content: string, mentions: string[]) => void;
  placeholder: string;
  title?: string;
}) {
  const [draft, setDraft] = useState('');
  const [selectedMentions, setSelectedMentions] = useState<string[]>([]);

  const handleInsertMention = (handle: string) => {
    setDraft((prev) => {
      if (prev.includes(handle)) return prev;
      const prefix = prev.trim().length > 0 ? `${prev.trim()} ` : '';
      return `${prefix}${handle} `;
    });
    setSelectedMentions((prev) => (prev.includes(handle) ? prev : [...prev, handle]));
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    const detected = Array.from(
      new Set([...selectedMentions, ...(draft.match(/@[a-z0-9-]+/gi) ?? [])])
    );
    onSubmit(draft.trim(), detected);
    setDraft('');
    setSelectedMentions([]);
  };

  return (
    <div className="border-t border-slate-200 pt-5 mt-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="font-eiu-display text-sm font-bold text-[#133F68] flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#0054A6]" aria-hidden="true" />
          <span>{title}</span>
        </h3>
        <span className="font-eiu-serif text-xs font-bold text-slate-600 tabular-nums">
          {comments.length} ghi chú
        </span>
      </div>

      {comments.length === 0 ? (
        <p className="text-xs text-slate-600 bg-[#F8FAFC] border border-slate-200 px-3 py-3 mb-3">
          Chưa có trao đổi nào. Chọn thẻ @tag bên dưới để nhắc trực tiếp cán bộ phụ trách.
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 border border-slate-200 bg-[#FAFBFD] mb-3">
          {comments.map((cmt) => (
            <li key={cmt.id} className="p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                <div className="flex flex-wrap items-baseline gap-2 min-w-0">
                  <span className="text-xs font-bold text-[#133F68]">
                    {cmt.authorName}
                  </span>
                  <span className="text-[11px] text-slate-600">{cmt.authorRole}</span>
                </div>
                <span className="font-eiu-serif text-[11px] text-slate-600 tabular-nums shrink-0">
                  {cmt.createdAt}
                </span>
              </div>
              <p className="text-xs text-slate-800 leading-relaxed break-words">
                {renderHighlightedComment(cmt.content)}
              </p>
            </li>
          ))}
        </ul>
      )}

      <div className="mb-2">
        <p className="text-[11px] font-semibold text-slate-600 mb-1.5">
          Chèn nhanh @tag cán bộ:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {mentionTargets.map((target) => (
            <button
              key={target.handle}
              type="button"
              onClick={() => handleInsertMention(target.handle)}
              title={target.label}
              className="text-[11px] font-semibold px-2 py-1 rounded-full bg-white border border-slate-300 text-[#133F68] hover:border-[#0054A6] hover:bg-[#0054A6]/8 transition-colors motion-reduce:transition-none"
            >
              {target.handle}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSend} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          className="flex-1 min-w-0 rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-[#0054A6] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          className="inline-flex items-center justify-center gap-1.5 rounded bg-[#133F68] px-3.5 py-2 text-xs font-eiu-display font-bold text-white hover:bg-[#0054A6] disabled:opacity-45 disabled:cursor-not-allowed min-h-[36px] transition-colors motion-reduce:transition-none shrink-0"
        >
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Gửi trao đổi</span>
        </button>
      </form>
    </div>
  );
}

// ============================================================================
// SUBCOMPONENT: ROOM BOOKING SLIDE-OVER DRAWER (08 PHÒNG EIU + LIVE CONFLICT)
// ============================================================================

function RoomBookingDrawer({
  open,
  onClose,
  store,
  onBooked,
}: {
  open: boolean;
  onClose: () => void;
  store: ProtoEofficeStore;
  onBooked: (ticketId: string) => void;
}) {
  const [roomCode, setRoomCode] = useState<EiuRoomCode>('B3.201');
  const [date, setDate] = useState<string>('2026-12-09');
  const [startTime, setStartTime] = useState<string>('08:30');
  const [endTime, setEndTime] = useState<string>('11:30');
  const [expectedAttendees, setExpectedAttendees] = useState<number>(100);
  const [purpose, setPurpose] = useState<string>('');
  const [attachedPlanCode, setAttachedPlanCode] = useState<string>('');
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const selectedRoom = useMemo(
    () => store.rooms.find((r) => r.code === roomCode) ?? store.rooms[0],
    [store.rooms, roomCode]
  );

  const conflictResult = useMemo(
    () => detectRoomConflict(store.calendarItems, roomCode, date, startTime, endTime),
    [store.calendarItems, roomCode, date, startTime, endTime]
  );

  if (!open) return null;

  const handlePresetConflictTest = () => {
    setRoomCode('B11.202');
    setDate('2026-12-08');
    setStartTime('08:30');
    setEndTime('10:30');
    setSubmitError(null);
  };

  const handlePresetCleanSlot = () => {
    setRoomCode('B3.201');
    setDate('2026-12-11');
    setStartTime('08:30');
    setEndTime('11:00');
    setSubmitError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!purpose.trim()) {
      setSubmitError('Vui lòng nhập mục đích sử dụng phòng trước khi gửi Ticket.');
      return;
    }
    const result = store.submitRoomBookingTicket({
      roomCode,
      date,
      startTime,
      endTime,
      expectedAttendees: Math.max(1, expectedAttendees),
      purpose: purpose.trim(),
      attachedPlanCode: attachedPlanCode || undefined,
    });
    if (!result.ok) {
      setSubmitError(cleanCopyDash(result.message));
      return;
    }
    setPurpose('');
    setAttachedPlanCode('');
    if (result.ticket) {
      onBooked(result.ticket.id);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#02294E]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Tạo Ticket Đặt 08 Phòng EIU"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-white h-full overflow-y-auto border-l border-slate-200 flex flex-col">
        <div className="bg-[#02294E] text-white px-5 py-4 border-b border-[#133F68] flex items-start justify-between gap-4 sticky top-0 z-10">
          <div className="min-w-0">
            <h2 className="font-eiu-display text-base font-bold text-white">
              Tạo Ticket Đặt 08 Phòng và Không gian EIU
            </h2>
            <p className="text-xs text-[#DED1BE] mt-1">
              Kiểm tra trùng lịch tự động qua Văn phòng HSV Trường (206.B06) • Đơn vị:{' '}
              {store.activePosition.unitName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biểu mẫu đặt phòng"
            className="p-2 text-[#DED1BE] hover:text-white hover:bg-[#133F68] min-h-[36px] min-w-[36px] inline-flex items-center justify-center transition-colors motion-reduce:transition-none"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5 flex-1 pb-24">
          {/* Quick test buttons for instant conflict verification */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F7F9FC] border border-slate-200 px-3 py-2.5">
            <span className="text-xs font-semibold text-[#133F68]">
              Kiểm thử nhanh phát hiện trùng lịch:
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handlePresetConflictTest}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#C10230]/10 text-[#9E0024] border border-[#C10230]/30 hover:bg-[#C10230]/18 transition-colors motion-reduce:transition-none"
              >
                Thử khung trùng (B11.202 · 08/12)
              </button>
              <button
                type="button"
                onClick={handlePresetCleanSlot}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#51803A]/12 text-[#2E521D] border border-[#51803A]/30 hover:bg-[#51803A]/20 transition-colors motion-reduce:transition-none"
              >
                Chọn khung trống (B3.201 · 11/12)
              </button>
            </div>
          </div>

          {/* 08 EIU Rooms Matrix */}
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <label className="font-eiu-display text-xs font-bold uppercase tracking-wide text-[#133F68]">
                1. Chọn 01 trong 08 phòng và không gian EIU
              </label>
              <span className="font-eiu-serif text-xs font-bold text-slate-600">
                {store.rooms.length} địa điểm chính thức
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {store.rooms.map((room) => {
                const isSelected = room.code === roomCode;
                return (
                  <button
                    key={room.code}
                    type="button"
                    onClick={() => {
                      setRoomCode(room.code);
                      setSubmitError(null);
                    }}
                    className={`text-left p-3 border transition-colors motion-reduce:transition-none ${
                      isSelected
                        ? 'bg-[#EEF4FB] border-[#0054A6] border-t-2 border-t-[#0054A6]'
                        : 'bg-white border-slate-200 hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-eiu-display text-xs font-bold text-[#133F68] truncate">
                        {room.shortName}
                      </span>
                      <span className="font-eiu-serif text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#EAE3D2] text-[#133F68] shrink-0">
                        {room.capacityLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 truncate">
                      {room.building} • {room.usage}
                    </p>
                  </button>
                );
              })}
            </div>

            {selectedRoom && (
              <div className="mt-2.5 bg-[#FAFBFD] border border-slate-200 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <span className="font-bold text-[#133F68]">{selectedRoom.name}</span>
                  <span className="font-eiu-serif text-[11px] text-[#8E6D3E] font-bold">
                    Mã phòng: {selectedRoom.code}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mb-2">
                  {selectedRoom.coordinatorNote}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedRoom.equipment.map((eq) => (
                    <span
                      key={eq}
                      className="text-[11px] bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-full"
                    >
                      {eq}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Date & Time inputs */}
          <div>
            <p className="font-eiu-display text-xs font-bold uppercase tracking-wide text-[#133F68] mb-2">
              2. Khung ngày và thời gian sử dụng
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="booking-date"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Ngày sử dụng
                </label>
                <input
                  id="booking-date"
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setSubmitError(null);
                  }}
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0054A6] focus:outline-none"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="booking-start"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Giờ bắt đầu
                </label>
                <input
                  id="booking-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => {
                    setStartTime(e.target.value);
                    setSubmitError(null);
                  }}
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0054A6] focus:outline-none"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="booking-end"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Giờ kết thúc
                </label>
                <input
                  id="booking-end"
                  type="time"
                  value={endTime}
                  onChange={(e) => {
                    setEndTime(e.target.value);
                    setSubmitError(null);
                  }}
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0054A6] focus:outline-none"
                  required
                />
              </div>
            </div>
          </div>

          {/* Real-time conflict check banner */}
          <div
            role="status"
            aria-live="polite"
            className={`p-3.5 border border-t-2 ${
              conflictResult.hasConflict
                ? 'bg-[#C10230]/[0.05] border-[#C10230]/35 border-t-[#C10230] text-[#9E0024]'
                : 'bg-[#51803A]/[0.07] border-[#51803A]/35 border-t-[#51803A] text-[#2E521D]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {conflictResult.hasConflict ? (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#C10230]" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#51803A]" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-eiu-display text-xs font-bold">
                  {conflictResult.hasConflict
                    ? 'Phát hiện xung đột lịch phòng thời gian thực'
                    : 'Kiểm tra lịch phòng hợp lệ – Không trùng lịch'}
                </p>
                <p className="text-xs mt-1 leading-relaxed">
                  {cleanCopyDash(conflictResult.message)}
                </p>
                {conflictResult.conflicts.length > 0 && (
                  <ul className="mt-2 space-y-1 border-t border-[#C10230]/20 pt-2">
                    {conflictResult.conflicts.map((item) => (
                      <li key={item.id} className="text-[11px] flex flex-wrap gap-2">
                        <span className="font-eiu-serif font-bold tabular-nums">
                          {item.startTime}–{item.endTime}
                        </span>
                        <span className="font-semibold">{cleanCopyDash(item.title)}</span>
                        <span className="text-[#9E0024]/80">({item.organizer})</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {/* Attendees, linked plan & purpose */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="booking-attendees"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Quy mô dự kiến (người)
              </label>
              <input
                id="booking-attendees"
                type="number"
                min={5}
                max={600}
                value={expectedAttendees}
                onChange={(e) => setExpectedAttendees(Number(e.target.value) || 0)}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 tabular-nums focus:border-[#0054A6] focus:outline-none"
                required
              />
            </div>
            <div>
              <label
                htmlFor="booking-plan"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Đính kèm số Kế hoạch (tùy chọn)
              </label>
              <select
                id="booking-plan"
                value={attachedPlanCode}
                onChange={(e) => setAttachedPlanCode(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0054A6] focus:outline-none"
              >
                <option value="">Không đính kèm kế hoạch</option>
                {store.plans.map((p) => (
                  <option key={p.id} value={p.planCode}>
                    {p.planCode} – {p.submittingUnitCode}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="booking-purpose"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Mục đích sử dụng và yêu cầu kỹ thuật
            </label>
            <textarea
              id="booking-purpose"
              rows={3}
              value={purpose}
              onChange={(e) => {
                setPurpose(e.target.value);
                setSubmitError(null);
              }}
              placeholder="Ví dụ: Tổ chức Chung kết Cuộc thi Học thuật, yêu cầu 02 micro không dây và bàn tiếp tân QR..."
              className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-[#0054A6] focus:outline-none"
              required
            />
          </div>

          {submitError && (
            <p className="text-xs font-semibold text-[#9E0024] bg-[#C10230]/8 border border-[#C10230]/30 px-3 py-2">
              {submitError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 min-h-[40px] transition-colors motion-reduce:transition-none"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={conflictResult.hasConflict}
              className="inline-flex items-center gap-2 rounded bg-[#0054A6] px-4 py-2 text-xs font-eiu-display font-bold text-white hover:bg-[#133F68] disabled:opacity-45 disabled:cursor-not-allowed min-h-[40px] transition-colors motion-reduce:transition-none"
            >
              <CalendarPlus className="w-4 h-4" aria-hidden="true" />
              <span>Gửi Ticket đặt phòng tới VP 206.B06</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// SUBCOMPONENT: SIDEBAR CONTEXT SWITCHER (5 PERSONAS + MULTI-POSITION)
// ============================================================================

function ContextSwitcherBlock({
  store,
  collapsed,
}: {
  store: ProtoEofficeStore;
  collapsed: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  if (collapsed) {
    return (
      <div className="p-2 border-t border-white/15">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          title={`${store.activePersona.fullName} – ${store.activePosition.title}`}
          className="w-full flex items-center justify-center py-2 hover:bg-[#133F68] transition-colors motion-reduce:transition-none"
        >
          <span
            className="w-9 h-9 rounded-full flex items-center justify-center font-eiu-display text-xs font-bold text-white border border-white/30"
            style={{ backgroundColor: store.activePersona.avatarAccent }}
          >
            {store.activePersona.initials}
          </span>
        </button>
      </div>
    );
  }

  const isSchoolScope = store.activePosition.scope === 'SCHOOL';

  return (
    <div className="border-t border-white/15 bg-[#011E3B]">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-3.5 py-3 text-left hover:bg-[#133F68]/70 transition-colors motion-reduce:transition-none"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-2.5">
          <span
            className="w-9 h-9 rounded-full flex items-center justify-center font-eiu-display text-xs font-bold text-white border border-white/25 shrink-0"
            style={{ backgroundColor: store.activePersona.avatarAccent }}
          >
            {store.activePersona.initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-eiu-display text-xs font-bold text-white truncate">
              {store.activePersona.fullName}
            </p>
            <p className="text-[11px] text-[#DED1BE] truncate mt-0.5">
              {store.activePosition.unitName}
            </p>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-[#DED1BE] shrink-0 transition-transform motion-reduce:transition-none ${
              expanded ? 'rotate-180' : ''
            }`}
          />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span
            className={`text-[10px] font-eiu-display font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${
              isSchoolScope
                ? 'bg-[#0054A6] text-white'
                : 'bg-[#51803A] text-white'
            }`}
          >
            {isSchoolScope ? 'Cấp Trường' : 'Cấp Cơ sở'}
          </span>
          <span className="text-[10px] text-[#BFD4EA] truncate">
            {store.activePersona.positions.length} vai trò kiêm nhiệm
          </span>
        </div>
      </button>

      {expanded && (
        <div className="px-3 pb-3 pt-1 border-t border-white/10 space-y-3 max-h-[340px] overflow-y-auto">
          {/* Active persona multi-position switcher */}
          <div>
            <p className="text-[10px] font-eiu-display font-bold uppercase tracking-wider text-[#FCB900] mb-1.5">
              Vai trò kiêm nhiệm đang giữ ({store.activePersona.positions.length})
            </p>
            <div className="space-y-1">
              {store.activePersona.positions.map((pos) => {
                const active = pos.id === store.activePosition.id;
                const school = pos.scope === 'SCHOOL';
                return (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => store.switchPosition(pos.id)}
                    className={`w-full text-left px-2.5 py-2 border transition-colors motion-reduce:transition-none ${
                      active
                        ? 'bg-[#133F68] border-[#FCB900]/70 text-white'
                        : 'bg-[#02294E] border-white/10 text-[#D2E2F2] hover:bg-[#133F68]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded-full ${
                          school
                            ? 'bg-[#0054A6] text-white'
                            : 'bg-[#51803A] text-white'
                        }`}
                      >
                        {school ? 'Cấp Trường' : 'Cấp Cơ sở'}
                      </span>
                      {active && (
                        <Check className="w-3.5 h-3.5 text-[#FCB900] shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] font-semibold text-white mt-1 leading-snug">
                      {pos.title}
                    </p>
                    <p className="text-[10px] text-[#BFD4EA] mt-0.5">
                      {pos.unitName}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Switch among all 5 personas */}
          <div>
            <p className="text-[10px] font-eiu-display font-bold uppercase tracking-wider text-[#DED1BE] mb-1.5">
              Chuyển cán bộ mô phỏng (05 cấp)
            </p>
            <div className="space-y-1">
              {store.personas.map((p) => {
                const isCurrent = p.id === store.activePersona.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => store.switchPersona(p.id)}
                    className={`w-full text-left px-2.5 py-1.5 flex items-center gap-2 border transition-colors motion-reduce:transition-none ${
                      isCurrent
                        ? 'bg-[#144069] border-[#00BCFF]/60 text-white'
                        : 'bg-[#02294E] border-white/10 text-[#D2E2F2] hover:bg-[#133F68]/60'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                      style={{ backgroundColor: p.avatarAccent }}
                    >
                      {p.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-white truncate">
                        {p.fullName}
                      </p>
                      <p className="text-[10px] text-[#BFD4EA] truncate">
                        {p.tierLabel} • {p.positions.length} vị trí
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// MAIN COMPONENT: VARIANT COMMAND SPLIT
// ============================================================================

export function VariantCommandSplit({ store }: { store: ProtoEofficeStore }) {
  const [activeNav, setActiveNav] = useState<NavSectionId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [roomDrawerOpen, setRoomDrawerOpen] = useState(false);

  // Overview state
  const [overviewFilter, setOverviewFilter] = useState<'all' | 'plans' | 'tickets' | 'tasks'>('all');
  const [expandedAnnId, setExpandedAnnId] = useState<string | null>('ann-01');

  // Calendar state
  const [calendarMode, setCalendarMode] = useState<CalendarViewMode>('month');
  const [calendarWeekIdx, setCalendarWeekIdx] = useState<0 | 1>(0);
  const [selectedCalendarId, setSelectedCalendarId] = useState<string | null>('cal-01');
  const [noteFormOpen, setNoteFormOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteDate, setNoteDate] = useState(store.today);
  const [noteStart, setNoteStart] = useState('18:00');
  const [noteEnd, setNoteEnd] = useState('19:30');
  const [noteDesc, setNoteDesc] = useState('');

  // Plans state
  const [planFilter, setPlanFilter] = useState<'all' | 'bgh_revision' | 'pending' | 'approved'>('all');
  const [planSearch, setPlanSearch] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState<string>(store.plans[0]?.id ?? '');
  const [planActionNote, setPlanActionNote] = useState('');

  // Tickets state
  const [ticketTypeFilter, setTicketTypeFilter] = useState<'all' | TicketType>('all');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'all' | 'open' | 'done'>('all');
  const [ticketSearch, setTicketSearch] = useState('');
  const [selectedTicketId, setSelectedTicketId] = useState<string>(store.tickets[0]?.id ?? '');
  const [ticketActionNote, setTicketActionNote] = useState('');

  // Tasks state
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(store.tasks[0]?.id ?? null);
  const [expandedBroadcastId, setExpandedBroadcastId] = useState<string | null>('task-02');

  // Meetings state
  const [selectedMeetingId, setSelectedMeetingId] = useState<string>(store.meetings[0]?.id ?? '');

  // Derived metrics & badges
  const pendingPlansCount = useMemo(
    () => store.plans.filter((p) => p.stage !== 'approved').length,
    [store.plans]
  );
  const bghRevisionCount = useMemo(
    () => store.plans.filter((p) => p.stage === 'bgh_revision_needed').length,
    [store.plans]
  );
  const openTicketsCount = useMemo(
    () => store.tickets.filter((t) => t.status !== 'approved').length,
    [store.tickets]
  );
  const urgentTicketsCount = useMemo(
    () =>
      store.tickets.filter((t) => t.status !== 'approved' && t.priority === 'urgent')
        .length,
    [store.tickets]
  );
  const openTasksCount = useMemo(
    () => store.tasks.filter((t) => t.status !== 'done').length,
    [store.tasks]
  );
  const unreadAnnouncementsCount = useMemo(
    () =>
      store.announcements.filter(
        (a) => !a.readByIds.includes(store.activePersona.id)
      ).length,
    [store.announcements, store.activePersona.id]
  );
  const activeMeetingsCount = useMemo(
    () => store.meetings.filter((m) => m.status !== 'concluded').length,
    [store.meetings]
  );

  // Next 7 days calendar (2026-12-05 to 2026-12-11)
  const next7DaysCalendar = useMemo(
    () =>
      store.filteredCalendarItems.filter(
        (item) => item.date >= '2026-12-05' && item.date <= '2026-12-11'
      ),
    [store.filteredCalendarItems]
  );

  const next7DaysGrouped = useMemo(() => {
    const map = new Map<string, ProtoCalendarItem[]>();
    for (const item of next7DaysCalendar) {
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [next7DaysCalendar]);

  // Selected calendar item fallback
  const selectedCalendarItem = useMemo(() => {
    if (store.filteredCalendarItems.length === 0) return null;
    return (
      store.filteredCalendarItems.find((i) => i.id === selectedCalendarId) ??
      store.filteredCalendarItems[0]
    );
  }, [store.filteredCalendarItems, selectedCalendarId]);

  // Filtered Plans
  const filteredPlans = useMemo(() => {
    const q = planSearch.trim().toLowerCase();
    return store.plans.filter((p) => {
      if (planFilter === 'bgh_revision' && p.stage !== 'bgh_revision_needed') {
        return false;
      }
      if (planFilter === 'pending' && p.stage === 'approved') return false;
      if (planFilter === 'approved' && p.stage !== 'approved') return false;
      if (q) {
        const hay = `${p.planCode} ${p.title} ${p.submittingUnit} ${p.submitterName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [store.plans, planFilter, planSearch]);

  const selectedPlan: ProtoPlan | null = useMemo(() => {
    return (
      filteredPlans.find((p) => p.id === selectedPlanId) ??
      store.plans.find((p) => p.id === selectedPlanId) ??
      filteredPlans[0] ??
      null
    );
  }, [filteredPlans, store.plans, selectedPlanId]);

  // Filtered Tickets
  const filteredTickets = useMemo(() => {
    const q = ticketSearch.trim().toLowerCase();
    return store.tickets.filter((t) => {
      if (ticketTypeFilter !== 'all' && t.type !== ticketTypeFilter) return false;
      if (ticketStatusFilter === 'open' && t.status === 'approved') return false;
      if (ticketStatusFilter === 'done' && t.status !== 'approved') return false;
      if (q) {
        const hay = `${t.ticketCode} ${t.title} ${t.requesterUnit} ${t.handlerUnit}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [store.tickets, ticketTypeFilter, ticketStatusFilter, ticketSearch]);

  const selectedTicket: ProtoTicket | null = useMemo(() => {
    return (
      filteredTickets.find((t) => t.id === selectedTicketId) ??
      store.tickets.find((t) => t.id === selectedTicketId) ??
      filteredTickets[0] ??
      null
    );
  }, [filteredTickets, store.tickets, selectedTicketId]);

  const selectedTask: ProtoTask | null = useMemo(() => {
    if (!selectedTaskId) return null;
    return store.tasks.find((t) => t.id === selectedTaskId) ?? null;
  }, [store.tasks, selectedTaskId]);

  const selectedMeeting: ProtoMeeting | null = useMemo(() => {
    return (
      store.meetings.find((m) => m.id === selectedMeetingId) ??
      store.meetings[0] ??
      null
    );
  }, [store.meetings, selectedMeetingId]);

  // Jump helpers
  const jumpToPlan = (planId: string) => {
    setSelectedPlanId(planId);
    setPlanFilter('all');
    setActiveNav('plans');
  };

  const jumpToTicket = (ticketId: string) => {
    setSelectedTicketId(ticketId);
    setTicketTypeFilter('all');
    setTicketStatusFilter('all');
    setActiveNav('tickets');
  };

  const jumpToTask = (taskId: string) => {
    setSelectedTaskId(taskId);
    setActiveNav('tasks');
  };

  const jumpToMeeting = (meetingId: string) => {
    setSelectedMeetingId(meetingId);
    setActiveNav('meetings');
  };

  const jumpToCalendarItem = (itemId: string) => {
    setSelectedCalendarId(itemId);
    setActiveNav('calendar');
  };

  const handleLinkedEntityJump = (item: ProtoCalendarItem) => {
    if (!item.linkedEntityId) return;
    if (item.linkedEntityType === 'plan') jumpToPlan(item.linkedEntityId);
    if (item.linkedEntityType === 'ticket') jumpToTicket(item.linkedEntityId);
    if (item.linkedEntityType === 'task') jumpToTask(item.linkedEntityId);
    if (item.linkedEntityType === 'meeting') jumpToMeeting(item.linkedEntityId);
  };

  const handleCreatePersonalNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    const created = store.addPersonalCalendarNote({
      title: noteTitle.trim(),
      date: noteDate,
      startTime: noteStart,
      endTime: noteEnd,
      description: noteDesc.trim() || undefined,
    });
    if (created) {
      setSelectedCalendarId(created.id);
      if (!store.activeCalendarCategories.includes('personal_note')) {
        store.toggleCalendarCategory('personal_note');
      }
    }
    setNoteTitle('');
    setNoteDesc('');
    setNoteFormOpen(false);
  };

  const navItems: Array<{
    id: NavSectionId;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badge: number;
    badgeUrgent?: boolean;
  }> = [
    {
      id: 'overview',
      label: 'Tổng quan',
      shortLabel: 'Tổng quan',
      icon: LayoutDashboard,
      badge: unreadAnnouncementsCount + bghRevisionCount,
      badgeUrgent: bghRevisionCount > 0,
    },
    {
      id: 'calendar',
      label: 'Lịch Công tác',
      shortLabel: 'Lịch Công tác',
      icon: CalendarDays,
      badge: store.filteredCalendarItems.length,
    },
    {
      id: 'plans',
      label: 'Kế hoạch (6 bước BGH)',
      shortLabel: 'Kế hoạch BGH',
      icon: FileCheck2,
      badge: pendingPlansCount,
      badgeUrgent: bghRevisionCount > 0,
    },
    {
      id: 'tickets',
      label: 'Trung tâm Ticket',
      shortLabel: 'Ticket',
      icon: Ticket,
      badge: openTicketsCount,
      badgeUrgent: urgentTicketsCount > 0,
    },
    {
      id: 'tasks',
      label: 'Công việc',
      shortLabel: 'Công việc',
      icon: KanbanSquare,
      badge: openTasksCount,
    },
    {
      id: 'meetings',
      label: 'Hội họp và BKT',
      shortLabel: 'Hội họp và BKT',
      icon: Landmark,
      badge: activeMeetingsCount,
    },
  ];

  const pageHeadingMap: Record<NavSectionId, { title: string; subtitle: string }> = {
    overview: {
      title: 'Tổng quan điều hành E-Office',
      subtitle:
        'Hàng đợi xử lý ưu tiên, thông báo xác nhận đã đọc và lịch công tác 07 ngày tới',
    },
    calendar: {
      title: 'Lịch Công tác thông minh đa vai trò',
      subtitle:
        'Tổng hợp theo vai trò kiêm nhiệm, 05 danh mục chuẩn và xuất tệp lịch .ics',
    },
    plans: {
      title: 'Kế hoạch công tác và Trình duyệt 6 bước BGH',
      subtitle:
        'Kiểm soát thẩm định song song, rà soát thể thức Văn phòng 206.B06 và vòng chỉnh sửa Ban Giám hiệu',
    },
    tickets: {
      title: 'Trung tâm Ticket nghiệp vụ Hội Sinh viên',
      subtitle:
        'Đặt 08 phòng EIU kiểm trùng lịch, đăng sự kiện /su-kien, cấp GCN SLA 07 ngày và hành chính 206.B06',
    },
    tasks: {
      title: 'Công việc Kanban và Điều phối Broadcast',
      subtitle:
        'Theo dõi tiến độ đồng loạt tới 25 Chi hội và 30 CLB – Đội – Nhóm trực thuộc',
    },
    meetings: {
      title: 'Phòng họp không giấy và Giám sát Ban Kiểm tra',
      subtitle:
        'Điểm danh QR, biểu quyết Nghị quyết trực tuyến và kiểm tra tuân thủ QĐ 23 và QĐ 28/QĐ-HSV',
    },
  };

  // Unified Action Queue for Overview
  const actionQueueItems = useMemo(() => {
    const items: Array<{
      id: string;
      kind: 'plans' | 'tickets' | 'tasks';
      code: string;
      title: string;
      meta: string;
      badgeLabel: string;
      badgeTone: 'navy' | 'blue' | 'amber' | 'crimson' | 'green' | 'slate';
      urgent: boolean;
      onOpen: () => void;
    }> = [];

    for (const plan of store.plans) {
      if (plan.stage === 'approved') continue;
      const meta = PLAN_STAGE_META[plan.stage];
      items.push({
        id: `q-plan-${plan.id}`,
        kind: 'plans',
        code: plan.planCode,
        title: plan.title,
        meta: `${plan.submittingUnit} • Sự kiện ${plan.eventDateLabel}`,
        badgeLabel: meta.shortLabel,
        badgeTone: meta.tone,
        urgent: plan.stage === 'bgh_revision_needed' || plan.stage === 'btk_review',
        onOpen: () => jumpToPlan(plan.id),
      });
    }

    for (const tk of store.tickets) {
      if (tk.status === 'approved') continue;
      const statusMeta = TICKET_STATUS_META[tk.status];
      items.push({
        id: `q-tk-${tk.id}`,
        kind: 'tickets',
        code: tk.ticketCode,
        title: cleanCopyDash(tk.title),
        meta: `${tk.requesterUnit} • ${cleanCopyDash(tk.slaLabel)}`,
        badgeLabel: statusMeta.label,
        badgeTone: tk.priority === 'urgent' ? 'crimson' : statusMeta.tone,
        urgent: tk.priority === 'urgent' || tk.status === 'pending_approval',
        onOpen: () => jumpToTicket(tk.id),
      });
    }

    for (const task of store.tasks) {
      if (task.status === 'done') continue;
      const stMeta = TASK_STATUS_META[task.status];
      items.push({
        id: `q-task-${task.id}`,
        kind: 'tasks',
        code: task.code,
        title: task.title,
        meta: `${task.assigneeName} • Hạn ${task.dueDateLabel}`,
        badgeLabel: stMeta.shortLabel,
        badgeTone:
          task.priority === 'urgent'
            ? 'crimson'
            : task.status === 'review'
              ? 'amber'
              : 'blue',
        urgent: task.priority === 'urgent' || task.isBroadcast,
        onOpen: () => jumpToTask(task.id),
      });
    }

    const filtered =
      overviewFilter === 'all'
        ? items
        : items.filter((item) => item.kind === overviewFilter);

    return filtered.sort((a, b) => Number(b.urgent) - Number(a.urgent));
  }, [store.plans, store.tickets, store.tasks, overviewFilter]);

  // BKT metrics
  const bktMetrics = useMemo(() => {
    const gcnTickets = store.tickets.filter((t) => t.type === 'gcn_issue');
    const gcnOnTrack = gcnTickets.filter(
      (t) => (t.gcnDetails?.workingDaysElapsed ?? 0) <= 7
    ).length;
    const totalExpectedReads = store.announcements.reduce(
      (acc, a) => acc + a.totalRecipients,
      0
    );
    const totalActualReads = store.announcements.reduce((acc, a) => {
      const extra = Math.max(0, a.readByIds.length - 1);
      return acc + Math.min(a.totalRecipients, a.baseReadCount + extra);
    }, 0);
    const readPct =
      totalExpectedReads > 0
        ? Math.round((totalActualReads / totalExpectedReads) * 100)
        : 0;
    const approvedPlans = store.plans.filter((p) => p.stage === 'approved').length;

    return {
      gcnTotal: gcnTickets.length,
      gcnOnTrack,
      readPct,
      approvedPlans,
      bghRevisionCount,
      broadcast25: store.tasks.find((t) => t.code === 'CV-BC-25CH'),
      broadcast30: store.tasks.find((t) => t.code === 'CV-BC-30CLB'),
    };
  }, [store.tickets, store.announcements, store.plans, store.tasks, bghRevisionCount]);

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-slate-900 flex flex-col lg:flex-row">
      {/* ====================================================================
          DESKTOP COLLAPSIBLE INSTITUTIONAL SIDEBAR (#02294E)
      ==================================================================== */}
      <aside
        className={`hidden lg:flex lg:flex-col shrink-0 bg-[#02294E] text-white border-r border-[#133F68] sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[68px]' : 'w-60'
        }`}
        aria-label="Điều hướng E-Office Command Split"
      >
        {/* Brand Top Bar */}
        <div className="px-3.5 py-3.5 border-b border-white/15 flex items-center justify-between gap-2">
          {!sidebarCollapsed && (
            <div className="min-w-0 flex items-center gap-2.5">
              <div className="w-8 h-8 bg-[#0054A6] border border-[#FCB900]/70 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-[#FCB900]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="font-eiu-display text-xs font-extrabold tracking-tight text-white truncate">
                  HSV EIU E-OFFICE
                </p>
                <p className="font-eiu-serif text-[11px] text-[#DED1BE] truncate">
                  Khóa II · 2026 – 2028
                </p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
            className="p-1.5 text-[#DED1BE] hover:text-white hover:bg-[#133F68] min-h-[36px] min-w-[36px] inline-flex items-center justify-center transition-colors motion-reduce:transition-none mx-auto lg:mx-0"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Quick CTA: Đặt 08 phòng EIU */}
        <div className="p-3 border-b border-white/12">
          <button
            type="button"
            onClick={() => setRoomDrawerOpen(true)}
            title="Đặt 08 phòng EIU"
            className={`w-full rounded bg-[#FCB900] text-[#02294E] hover:bg-[#EEB31D] font-eiu-display font-bold text-xs min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 transition-colors motion-reduce:transition-none ${
              sidebarCollapsed ? 'px-0' : ''
            }`}
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span className="truncate">Đặt 08 phòng EIU</span>}
          </button>
        </div>

        {/* Main Nav Links */}
        <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2.5 text-left text-xs font-eiu-display font-semibold min-h-[40px] border transition-colors motion-reduce:transition-none ${
                  active
                    ? 'bg-[#133F68] text-white border-white/20'
                    : 'bg-transparent text-[#D2E2F2] border-transparent hover:bg-[#133F68]/55 hover:text-white'
                } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-[#FCB900]' : 'text-[#BFD4EA]'
                  }`}
                />
                {!sidebarCollapsed && (
                  <>
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge > 0 && (
                      <span
                        className={`font-eiu-serif text-[11px] font-bold px-1.5 py-0.5 rounded-full tabular-nums shrink-0 ${
                          item.badgeUrgent
                            ? 'bg-[#C10230] text-white'
                            : active
                              ? 'bg-[#FCB900] text-[#02294E]'
                              : 'bg-white/14 text-[#DED1BE]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </nav>

        {/* Role & Multi-Position Context Switcher */}
        <ContextSwitcherBlock store={store} collapsed={sidebarCollapsed} />

        {/* Reset Demo Utility */}
        {!sidebarCollapsed && (
          <div className="px-3 py-2 border-t border-white/10 bg-[#01182F] flex items-center justify-between gap-2">
            <span className="font-eiu-serif text-[11px] text-[#DED1BE] tabular-nums">
              Hôm nay: {store.todayLabel}
            </span>
            <button
              type="button"
              onClick={store.resetDemoData}
              className="text-[11px] text-[#BFD4EA] hover:text-[#FCB900] inline-flex items-center gap-1 transition-colors motion-reduce:transition-none"
              title="Khôi phục dữ liệu mẫu"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Đặt lại</span>
            </button>
          </div>
        )}
      </aside>

      {/* ====================================================================
          MOBILE TOP BAR + HORIZONTAL MODULE PILLS + CONTEXT DRAWER
      ==================================================================== */}
      <div className="lg:hidden bg-[#02294E] text-white sticky top-0 z-30 border-b border-[#133F68]">
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen((o) => !o)}
              aria-label="Mở trình chuyển đổi vai trò và cán bộ"
              className="p-2 hover:bg-[#133F68] min-h-[40px] min-w-[40px] inline-flex items-center justify-center"
            >
              <Menu className="w-5 h-5 text-[#FCB900]" />
            </button>
            <div className="min-w-0">
              <p className="font-eiu-display text-xs font-extrabold text-white truncate">
                {store.activePersona.fullName}
              </p>
              <p className="text-[11px] text-[#DED1BE] truncate">
                {store.activePosition.scope === 'SCHOOL' ? 'Cấp Trường' : 'Cấp Cơ sở'} •{' '}
                {store.activePosition.unitCode}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRoomDrawerOpen(true)}
            className="rounded bg-[#FCB900] text-[#02294E] px-3 py-2 text-xs font-eiu-display font-bold inline-flex items-center gap-1 min-h-[38px] shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Đặt 08 phòng</span>
          </button>
        </div>

        {/* Mobile horizontal nav pills */}
        <div className="px-3 pb-2.5 flex items-center gap-1.5 overflow-x-auto">
          {navItems.map((item) => {
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-eiu-display font-semibold whitespace-nowrap inline-flex items-center gap-1.5 min-h-[36px] transition-colors motion-reduce:transition-none ${
                  active
                    ? 'bg-[#C10230] text-white'
                    : 'bg-[#133F68] text-[#DED1BE] hover:text-white'
                }`}
              >
                <span>{item.shortLabel}</span>
                {item.badge > 0 && (
                  <span className="font-eiu-serif text-[11px] font-bold bg-white/20 px-1.5 rounded-full tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {mobileDrawerOpen && (
          <div className="border-t border-white/15 bg-[#011E3B]">
            <ContextSwitcherBlock store={store} collapsed={false} />
          </div>
        )}
      </div>

      {/* ====================================================================
          MAIN COMMAND WORKSPACE AREA
      ==================================================================== */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Command Header */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5">
          <div className="max-w-[1360px] mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="min-w-0">
              <h1 className="font-eiu-display text-lg sm:text-xl font-extrabold text-[#133F68] tracking-tight">
                {pageHeadingMap[activeNav].title}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
                <span>{pageHeadingMap[activeNav].subtitle}</span>
                <span className="text-slate-300">•</span>
                <span className="font-semibold text-[#133F68]">
                  {store.activePersona.honorificName}
                </span>
                <span
                  className={`text-[10.5px] font-eiu-display font-bold px-2 py-0.5 rounded-full ${
                    store.activePosition.scope === 'SCHOOL'
                      ? 'bg-[#0054A6]/12 text-[#0054A6]'
                      : 'bg-[#51803A]/14 text-[#2E521D]'
                  }`}
                >
                  {store.activePosition.scope === 'SCHOOL' ? 'Cấp Trường' : 'Cấp Cơ sở'} •{' '}
                  {store.activePosition.unitName}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="font-eiu-serif text-xs font-bold text-[#133F68] bg-[#EAE3D2]/60 border border-[#A68556]/40 px-2.5 py-1.5 tabular-nums">
                {store.todayLabel}
              </span>
              <button
                type="button"
                onClick={() => setRoomDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded bg-[#0054A6] px-3 py-1.5 text-xs font-eiu-display font-bold text-white hover:bg-[#133F68] min-h-[36px] transition-colors motion-reduce:transition-none"
              >
                <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Đặt 08 phòng EIU</span>
              </button>
            </div>
          </div>

          {/* Live Action Notice Feedback Bar */}
          {store.lastActionNotice && (
            <div
              role="status"
              aria-live="polite"
              className="max-w-[1360px] mx-auto mt-3 bg-[#EEF4FB] border border-[#0054A6]/30 border-t-2 border-t-[#0054A6] px-3.5 py-2 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-[#0054A6] shrink-0" />
                <p className="text-xs font-semibold text-[#133F68] break-words">
                  {cleanCopyDash(store.lastActionNotice)}
                </p>
              </div>
              <button
                type="button"
                onClick={store.clearActionNotice}
                aria-label="Đóng thông báo"
                className="p-1 text-slate-600 hover:text-[#133F68] shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </header>

        {/* Main Content Container with pb-24 for ProtoPicker clearance */}
        <main className="flex-1 px-4 sm:px-6 py-5 pb-24">
          <div className="max-w-[1360px] mx-auto">
            {/* ==============================================================
                MODULE 1: TỔNG QUAN (DUAL-PANE HOME)
            ============================================================== */}
            {activeNav === 'overview' && (
              <div className="space-y-5">
                {/* Compact Institutional Status Register Strip */}
                <section
                  aria-label="Chỉ số xử lý nhanh"
                  className="bg-white border border-slate-200 border-t-2 border-t-[#133F68] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200"
                >
                  <button
                    type="button"
                    onClick={() => setActiveNav('plans')}
                    className="p-4 text-left hover:bg-[#F7F9FC] transition-colors motion-reduce:transition-none"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">
                        Kế hoạch chờ duyệt (6 bước)
                      </span>
                      <span className="font-eiu-serif text-xl font-bold text-[#133F68] tabular-nums">
                        {pendingPlansCount}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#9E0024] font-semibold mt-1">
                      {bghRevisionCount > 0
                        ? `${bghRevisionCount} hồ sơ đang vòng sửa BGH`
                        : 'Đúng tiến độ trình BGH'}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveNav('tickets')}
                    className="p-4 text-left hover:bg-[#F7F9FC] transition-colors motion-reduce:transition-none"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">
                        Ticket đang xử lý
                      </span>
                      <span className="font-eiu-serif text-xl font-bold text-[#0054A6] tabular-nums">
                        {openTicketsCount}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">
                      {urgentTicketsCount} phiếu khẩn (SLA 07 ngày và sự kiện)
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveNav('tasks')}
                    className="p-4 text-left hover:bg-[#F7F9FC] transition-colors motion-reduce:transition-none"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">
                        Công việc và Broadcast
                      </span>
                      <span className="font-eiu-serif text-xl font-bold text-[#51803A] tabular-nums">
                        {openTasksCount}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">
                      21/25 Chi hội • 26/30 CLB đã nộp
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveNav('calendar')}
                    className="p-4 text-left hover:bg-[#F7F9FC] transition-colors motion-reduce:transition-none"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">
                        Lịch 07 ngày tới
                      </span>
                      <span className="font-eiu-serif text-xl font-bold text-[#A68556] tabular-nums">
                        {next7DaysCalendar.length}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">
                      {unreadAnnouncementsCount > 0
                        ? `${unreadAnnouncementsCount} thông báo chưa xác nhận đọc`
                        : 'Đã xác nhận tất cả thông báo'}
                    </p>
                  </button>
                </section>

                {/* Dual-Pane Workspace */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                  {/* LEFT PANE: Việc cần giải quyết của tôi + Read-Receipt Announcements */}
                  <div className="xl:col-span-7 space-y-5">
                    {/* Queue Panel */}
                    <section className="bg-white border border-slate-200 border-t-2 border-t-[#02294E]">
                      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                        <div>
                          <h2 className="font-eiu-display text-sm font-bold uppercase tracking-wide text-[#133F68]">
                            Việc cần giải quyết của tôi
                          </h2>
                          <p className="text-xs text-slate-600 mt-0.5">
                            Tổng hợp Kế hoạch BGH, Ticket và Đầu việc đang mở theo ngữ cảnh cán bộ
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { id: 'all', label: 'Tất cả' },
                              { id: 'plans', label: 'Kế hoạch' },
                              { id: 'tickets', label: 'Ticket' },
                              { id: 'tasks', label: 'Công việc' },
                            ] as const
                          ).map((tab) => (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setOverviewFilter(tab.id)}
                              className={`rounded-full px-2.5 py-1 text-[11px] font-eiu-display font-semibold transition-colors motion-reduce:transition-none ${
                                overviewFilter === tab.id
                                  ? 'bg-[#C10230] text-white'
                                  : 'bg-white text-[#133F68] border border-slate-300 hover:bg-[#EAE3D2]/50'
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <ul className="divide-y divide-slate-200 max-h-[420px] overflow-y-auto">
                        {actionQueueItems.length === 0 ? (
                          <li className="p-6 text-center text-xs text-slate-600">
                            Không còn hồ sơ tồn đọng trong mục đã chọn.
                          </li>
                        ) : (
                          actionQueueItems.map((item) => (
                            <li
                              key={item.id}
                              className="px-4 sm:px-5 py-3 hover:bg-[#F7F9FC] transition-colors motion-reduce:transition-none flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                            >
                              <div className="min-w-0 flex-1">
                                <h3 className="font-eiu-display text-xs sm:text-[13px] font-bold text-[#133F68] leading-snug break-words">
                                  {item.title}
                                </h3>
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                                  <span className="font-eiu-serif font-bold text-[#133F68] bg-[#EAE3D2]/70 px-1.5 py-0.5">
                                    {item.code}
                                  </span>
                                  <span
                                    className={`font-semibold px-2 py-0.5 rounded-full ${getToneBadgeClasses(
                                      item.badgeTone
                                    )}`}
                                  >
                                    {item.badgeLabel}
                                  </span>
                                  <span className="text-slate-600 truncate">
                                    {item.meta}
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={item.onOpen}
                                className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-eiu-display font-semibold text-[#133F68] hover:border-[#0054A6] hover:text-[#0054A6] min-h-[34px] shrink-0 transition-colors motion-reduce:transition-none self-start sm:self-center"
                              >
                                <span>Mở xử lý</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </li>
                          ))
                        )}
                      </ul>
                    </section>

                    {/* Read-Receipt Announcements Panel */}
                    <section className="bg-white border border-slate-200 border-t-2 border-t-[#A68556]">
                      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
                        <div>
                          <h2 className="font-eiu-display text-sm font-bold uppercase tracking-wide text-[#133F68] flex items-center gap-2">
                            <Bell className="w-4 h-4 text-[#A68556]" aria-hidden="true" />
                            <span>Thông báo điều hành xác nhận đã đọc</span>
                          </h2>
                          <p className="text-xs text-slate-600 mt-0.5">
                            Bắt buộc xác nhận tiếp nhận văn bản chỉ đạo theo cơ chế Read-Receipt
                          </p>
                        </div>
                        <span className="font-eiu-serif text-xs font-bold text-[#133F68] tabular-nums shrink-0">
                          {store.announcements.length} văn bản
                        </span>
                      </div>

                      <div className="divide-y divide-slate-200">
                        {store.announcements.map((ann) => {
                          const hasRead = ann.readByIds.includes(store.activePersona.id);
                          const isExpanded = expandedAnnId === ann.id;
                          const readCount = Math.min(
                            ann.totalRecipients,
                            ann.baseReadCount +
                              (hasRead && !['loc-ct', 'hanh-cvp'].includes(store.activePersona.id)
                                ? 1
                                : 0)
                          );
                          const pct =
                            ann.totalRecipients > 0
                              ? Math.round((readCount / ann.totalRecipients) * 100)
                              : 0;

                          return (
                            <article key={ann.id} className="p-4 sm:p-5">
                              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                  <h3 className="font-eiu-display text-sm font-bold text-[#133F68] leading-snug">
                                    {ann.title}
                                  </h3>
                                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                                    <span className="font-eiu-serif font-bold bg-[#133F68] text-white px-2 py-0.5">
                                      {ann.docCode}
                                    </span>
                                    {ann.priority === 'urgent' && (
                                      <span className="font-eiu-display font-bold uppercase bg-[#C10230] text-white px-2 py-0.5 rounded-full">
                                        Chỉ đạo khẩn
                                      </span>
                                    )}
                                    <span className="text-slate-600">
                                      {ann.issuerUnit} • {ann.publishedAt}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-700 mt-2 leading-relaxed">
                                    {ann.summary}
                                  </p>
                                </div>

                                <div className="shrink-0 flex sm:flex-col items-center sm:items-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => store.confirmAnnouncementRead(ann.id)}
                                    disabled={hasRead}
                                    className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-eiu-display font-bold min-h-[36px] transition-colors motion-reduce:transition-none ${
                                      hasRead
                                        ? 'bg-[#51803A]/14 text-[#2E521D] border border-[#51803A]/35 cursor-default'
                                        : 'bg-[#0054A6] text-white hover:bg-[#133F68]'
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>
                                      {hasRead ? 'Đã xác nhận đọc' : 'Xác nhận đã đọc'}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedAnnId(isExpanded ? null : ann.id)
                                    }
                                    className="text-[11px] font-semibold text-[#0054A6] hover:underline"
                                  >
                                    {isExpanded ? 'Thu gọn chi tiết' : 'Xem toàn văn'}
                                  </button>
                                </div>
                              </div>

                              {/* Read receipt bar */}
                              <div className="mt-3 flex items-center gap-3">
                                <div className="flex-1 h-1.5 bg-slate-200 overflow-hidden">
                                  <div
                                    className="h-full bg-[#51803A]"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <span className="font-eiu-serif text-xs font-bold text-slate-700 tabular-nums shrink-0">
                                  {readCount}/{ann.totalRecipients} cán bộ ({pct}%)
                                </span>
                              </div>

                              {isExpanded && (
                                <div className="mt-3 pt-3 border-t border-slate-200 text-xs text-slate-700 space-y-2 bg-[#FAFBFD] p-3">
                                  <p className="leading-relaxed">{ann.body}</p>
                                  <p className="text-[11px] text-slate-600">
                                    Phạm vi nhận: {ann.audienceLabel} • Người ban hành:{' '}
                                    {ann.issuerName}
                                  </p>
                                </div>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  </div>

                  {/* RIGHT PANE: Lịch tuần 7 ngày tới (2026-12-05 -> 2026-12-11) */}
                  <section className="xl:col-span-5 bg-white border border-slate-200 border-t-2 border-t-[#0054A6]">
                    <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-start justify-between gap-2">
                      <div>
                        <h2 className="font-eiu-display text-sm font-bold uppercase tracking-wide text-[#133F68]">
                          Lịch tuần 7 ngày tới
                        </h2>
                        <p className="font-eiu-serif text-xs font-bold text-slate-600 mt-0.5 tabular-nums">
                          05/12/2026 – 11/12/2026 • {next7DaysCalendar.length} lịch theo ngữ cảnh
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveNav('calendar')}
                        className="inline-flex items-center gap-1 rounded border border-[#0054A6]/35 bg-[#EEF4FB] px-2.5 py-1.5 text-xs font-eiu-display font-bold text-[#0054A6] hover:bg-[#0054A6] hover:text-white min-h-[34px] shrink-0 transition-colors motion-reduce:transition-none"
                      >
                        <span>Lịch đầy đủ</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Quick Scope Pills reflecting store state */}
                    <div className="px-4 sm:px-5 py-2.5 bg-[#FAFBFD] border-b border-slate-200 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={store.toggleIncludeAllMyRoles}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-colors motion-reduce:transition-none ${
                          store.includeAllMyRoles
                            ? 'bg-[#133F68] text-white border-[#133F68]'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {store.includeAllMyRoles ? 'Đang gộp kiêm nhiệm' : 'Chỉ vai trò hiện tại'}
                      </button>
                      <button
                        type="button"
                        onClick={store.toggleIncludeUniversityWide}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-colors motion-reduce:transition-none ${
                          store.includeUniversityWide
                            ? 'bg-[#0054A6] text-white border-[#0054A6]'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {store.includeUniversityWide ? 'Gồm lịch cấp Trường' : 'Ẩn lịch cấp Trường'}
                      </button>
                    </div>

                    {next7DaysGrouped.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-600">
                        Không có sự kiện nào trong 07 ngày tới theo bộ lọc hiện hành.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-200">
                        {next7DaysGrouped.map(([dateIso, items]) => {
                          const isToday = dateIso === store.today;
                          return (
                            <div key={dateIso} className="p-4">
                              <div className="flex items-center justify-between gap-2 mb-2.5">
                                <span
                                  className={`font-eiu-serif text-xs font-bold tabular-nums px-2 py-0.5 ${
                                    isToday
                                      ? 'bg-[#02294E] text-[#FCB900]'
                                      : 'bg-[#EAE3D2]/70 text-[#133F68]'
                                  }`}
                                >
                                  {formatIsoDateVi(dateIso)}
                                  {isToday ? ' • Hôm nay' : ''}
                                </span>
                                <span className="text-[11px] text-slate-600 tabular-nums">
                                  {items.length} mục
                                </span>
                              </div>
                              <ul className="space-y-2">
                                {items.map((ev) => {
                                  const catMeta = CALENDAR_CATEGORY_META[ev.category];
                                  return (
                                    <li key={ev.id}>
                                      <button
                                        type="button"
                                        onClick={() => jumpToCalendarItem(ev.id)}
                                        className="w-full text-left p-2.5 border border-slate-200 bg-white hover:bg-[#F4F7FB] hover:border-[#0054A6]/40 transition-colors motion-reduce:transition-none"
                                      >
                                        <div className="flex items-center justify-between gap-2 mb-1">
                                          <span className="font-eiu-serif text-xs font-bold text-[#133F68] tabular-nums">
                                            {ev.startTime} – {ev.endTime}
                                          </span>
                                          <span
                                            className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full"
                                            style={{
                                              backgroundColor: catMeta.bgHex,
                                              color: catMeta.colorHex,
                                            }}
                                          >
                                            {CATEGORY_FILTER_LABELS[ev.category]}
                                          </span>
                                        </div>
                                        <p className="text-xs font-bold text-slate-900 leading-snug">
                                          {cleanCopyDash(ev.title)}
                                        </p>
                                        <p className="text-[11px] text-slate-600 mt-1 flex items-center gap-1">
                                          <MapPin className="w-3 h-3 text-[#A68556] shrink-0" />
                                          <span className="truncate">{ev.location}</span>
                                        </p>
                                      </button>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 2: LỊCH CÔNG TÁC (SMART MULTI-ROLE CALENDAR + INSPECTOR)
            ============================================================== */}
            {activeNav === 'calendar' && (
              <div className="space-y-4">
                {/* Calendar Controls Bar */}
                <section className="bg-white border border-slate-200 border-t-2 border-t-[#133F68] p-4 space-y-3">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    {/* View Switcher */}
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex border border-slate-300 bg-[#F8FAFC] p-0.5 rounded-full">
                        {(
                          [
                            { id: 'month', label: 'Tháng' },
                            { id: 'week', label: 'Tuần' },
                            { id: 'agenda', label: 'Lịch trình' },
                          ] as const
                        ).map((mode) => (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => setCalendarMode(mode.id)}
                            className={`rounded-full px-3.5 py-1.5 text-xs font-eiu-display font-bold transition-colors motion-reduce:transition-none ${
                              calendarMode === mode.id
                                ? 'bg-[#02294E] text-white'
                                : 'text-[#133F68] hover:bg-white'
                            }`}
                          >
                            {mode.label}
                          </button>
                        ))}
                      </div>

                      {/* Multi-role & University-wide Toggles */}
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#133F68] bg-[#FAFBFD] border border-slate-200 px-3 py-1.5 rounded-full cursor-pointer">
                        <input
                          type="checkbox"
                          checked={store.includeAllMyRoles}
                          onChange={store.toggleIncludeAllMyRoles}
                          className="accent-[#0054A6]"
                        />
                        <span>Gộp tất cả vai trò kiêm nhiệm</span>
                      </label>

                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#133F68] bg-[#FAFBFD] border border-slate-200 px-3 py-1.5 rounded-full cursor-pointer">
                        <input
                          type="checkbox"
                          checked={store.includeUniversityWide}
                          onChange={store.toggleIncludeUniversityWide}
                          className="accent-[#0054A6]"
                        />
                        <span>Lịch tổng thể cấp Trường</span>
                      </label>
                    </div>

                    {/* Personal Note CTA */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setNoteFormOpen((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 rounded border border-[#A68556] bg-[#EAE3D2]/60 px-3 py-1.5 text-xs font-eiu-display font-bold text-[#133F68] hover:bg-[#EAE3D2] min-h-[36px] transition-colors motion-reduce:transition-none"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Ghi chú cá nhân</span>
                      </button>
                    </div>
                  </div>

                  {/* 5 Category Filter Pills */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                    <span className="text-[11px] font-semibold text-slate-600 inline-flex items-center gap-1">
                      <Filter className="w-3.5 h-3.5" />
                      <span>Danh mục (05 nhóm):</span>
                    </span>
                    {ALL_CALENDAR_CATEGORIES.map((cat) => {
                      const active = store.activeCalendarCategories.includes(cat);
                      const meta = CALENDAR_CATEGORY_META[cat];
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => store.toggleCalendarCategory(cat)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none ${
                            active
                              ? 'text-white border-transparent'
                              : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                          }`}
                          style={
                            active
                              ? { backgroundColor: meta.colorHex }
                              : undefined
                          }
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{
                              backgroundColor: active ? '#FFFFFF' : meta.colorHex,
                            }}
                          />
                          <span>{CATEGORY_FILTER_LABELS[cat]}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Inline + Ghi chú cá nhân Form */}
                  {noteFormOpen && (
                    <form
                      onSubmit={handleCreatePersonalNote}
                      className="mt-3 p-4 bg-[#FAFBFD] border border-slate-200 border-t-2 border-t-[#A68556] space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-eiu-display text-xs font-bold uppercase tracking-wide text-[#133F68]">
                          Thêm ghi chú cá nhân cho {store.activePersona.honorificName}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setNoteFormOpen(false)}
                          aria-label="Đóng khung ghi chú cá nhân"
                          className="text-slate-600 hover:text-slate-900"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                        <input
                          type="text"
                          value={noteTitle}
                          onChange={(e) => setNoteTitle(e.target.value)}
                          placeholder="Tiêu đề ghi chú công việc riêng..."
                          className="sm:col-span-5 rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-[#0054A6] focus:outline-none"
                          required
                        />
                        <input
                          type="date"
                          value={noteDate}
                          onChange={(e) => setNoteDate(e.target.value)}
                          className="sm:col-span-3 rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0054A6] focus:outline-none"
                          required
                        />
                        <input
                          type="time"
                          value={noteStart}
                          onChange={(e) => setNoteStart(e.target.value)}
                          className="sm:col-span-2 rounded border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-[#0054A6] focus:outline-none"
                          required
                        />
                        <input
                          type="time"
                          value={noteEnd}
                          onChange={(e) => setNoteEnd(e.target.value)}
                          className="sm:col-span-2 rounded border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-[#0054A6] focus:outline-none"
                          required
                        />
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={noteDesc}
                          onChange={(e) => setNoteDesc(e.target.value)}
                          placeholder="Mô tả ngắn hoặc tài liệu cần chuẩn bị (tùy chọn)..."
                          className="flex-1 rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-[#0054A6] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="rounded bg-[#133F68] px-4 py-2 text-xs font-eiu-display font-bold text-white hover:bg-[#0054A6] min-h-[36px] shrink-0 transition-colors motion-reduce:transition-none"
                        >
                          Lưu ghi chú vào Lịch
                        </button>
                      </div>
                    </form>
                  )}
                </section>

                {/* Master-Detail Split: Calendar Surface (Left 8) + Live Inspector (Right 4) */}
                <div className="grid grid-cols-1 xl:grid-cols-12 border border-slate-200 bg-white">
                  {/* Master Calendar Surface */}
                  <div className="xl:col-span-8 border-b xl:border-b-0 xl:border-r border-slate-200">
                    {/* MONTH VIEW */}
                    {calendarMode === 'month' && (
                      <div>
                        <div className="px-4 py-3 bg-[#FAFBFD] border-b border-slate-200 flex items-center justify-between">
                          <h2 className="font-eiu-display text-sm font-bold text-[#133F68]">
                            Tháng 12 / 2026
                          </h2>
                          <span className="font-eiu-serif text-xs font-bold text-slate-600 tabular-nums">
                            {store.filteredCalendarItems.length} lịch hiển thị
                          </span>
                        </div>
                        <div className="grid grid-cols-7 border-b border-slate-200 bg-[#133F68] text-white text-center text-[11px] font-eiu-display font-bold">
                          {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((dow) => (
                            <div
                              key={dow}
                              className="py-2 border-r border-white/15 last:border-r-0"
                            >
                              {dow}
                            </div>
                          ))}
                        </div>
                        <div className="grid grid-cols-7 divide-x divide-y divide-slate-200">
                          {DECEMBER_2026_DAYS.map((cell, idx) => {
                            const dayEvents = cell.iso
                              ? store.filteredCalendarItems.filter(
                                  (e) => e.date === cell.iso
                                )
                              : [];
                            const isToday = cell.iso === store.today;
                            return (
                              <div
                                key={cell.iso ?? `empty-${idx}`}
                                className={`min-h-[98px] p-1.5 ${
                                  cell.iso ? 'bg-white' : 'bg-slate-50/70'
                                } ${isToday ? 'bg-[#EEF4FB]/70' : ''}`}
                              >
                                {cell.dayNum !== null && (
                                  <div className="flex items-center justify-between mb-1">
                                    <span
                                      className={`font-eiu-serif text-xs font-bold tabular-nums px-1.5 py-0.5 ${
                                        isToday
                                          ? 'bg-[#02294E] text-[#FCB900]'
                                          : 'text-slate-700'
                                      }`}
                                    >
                                      {cell.dayNum}
                                    </span>
                                    {dayEvents.length > 0 && (
                                      <span className="text-[10px] text-slate-500 tabular-nums">
                                        {dayEvents.length}
                                      </span>
                                    )}
                                  </div>
                                )}
                                <div className="space-y-1">
                                  {dayEvents.slice(0, 3).map((ev) => {
                                    const meta = CALENDAR_CATEGORY_META[ev.category];
                                    const isSel = selectedCalendarItem?.id === ev.id;
                                    return (
                                      <button
                                        key={ev.id}
                                        type="button"
                                        onClick={() => setSelectedCalendarId(ev.id)}
                                        className={`w-full text-left px-1.5 py-1 text-[10.5px] leading-tight truncate block border transition-colors motion-reduce:transition-none ${
                                          isSel
                                            ? 'ring-1 ring-[#02294E] font-bold'
                                            : 'border-transparent hover:opacity-90'
                                        }`}
                                        style={{
                                          backgroundColor: isSel
                                            ? meta.colorHex
                                            : meta.bgHex,
                                          color: isSel ? '#FFFFFF' : meta.colorHex,
                                        }}
                                        title={`${ev.startTime} ${cleanCopyDash(ev.title)}`}
                                      >
                                        <span className="font-eiu-serif font-bold mr-1">
                                          {ev.startTime}
                                        </span>
                                        {cleanCopyDash(ev.title)}
                                      </button>
                                    );
                                  })}
                                  {dayEvents.length > 3 && (
                                    <p className="text-[10px] font-semibold text-[#0054A6] px-1">
                                      +{dayEvents.length - 3} mục khác
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* WEEK VIEW */}
                    {calendarMode === 'week' && (
                      <div>
                        <div className="px-4 py-3 bg-[#FAFBFD] border-b border-slate-200 flex items-center justify-between gap-2">
                          <h2 className="font-eiu-display text-sm font-bold text-[#133F68]">
                            {calendarWeekIdx === 0
                              ? 'Tuần 05/12 – 11/12/2026'
                              : 'Tuần 12/12 – 18/12/2026'}
                          </h2>
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setCalendarWeekIdx(0)}
                              disabled={calendarWeekIdx === 0}
                              className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#133F68] disabled:opacity-40 hover:bg-slate-50"
                            >
                              <ChevronLeft className="w-3.5 h-3.5 inline mr-0.5" />
                              Tuần 1
                            </button>
                            <button
                              type="button"
                              onClick={() => setCalendarWeekIdx(1)}
                              disabled={calendarWeekIdx === 1}
                              className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#133F68] disabled:opacity-40 hover:bg-slate-50"
                            >
                              Tuần 2
                              <ChevronRight className="w-3.5 h-3.5 inline ml-0.5" />
                            </button>
                          </div>
                        </div>
                        <div className="divide-y divide-slate-200">
                          {(calendarWeekIdx === 0 ? WEEK_1_DATES : WEEK_2_DATES).map(
                            (day) => {
                              const dayItems = store.filteredCalendarItems.filter(
                                (i) => i.date === day.iso
                              );
                              const isToday = day.iso === store.today;
                              return (
                                <div
                                  key={day.iso}
                                  className="grid grid-cols-1 sm:grid-cols-12"
                                >
                                  <div
                                    className={`sm:col-span-3 p-3.5 border-b sm:border-b-0 sm:border-r border-slate-200 ${
                                      isToday ? 'bg-[#EEF4FB]' : 'bg-[#FAFBFD]'
                                    }`}
                                  >
                                    <p className="font-eiu-display text-xs font-bold text-[#133F68]">
                                      {day.dow} • {day.short}
                                    </p>
                                    <p className="text-[11px] text-slate-600 mt-0.5">
                                      {isToday
                                        ? 'Hôm nay'
                                        : `${dayItems.length} lịch công tác`}
                                    </p>
                                  </div>
                                  <div className="sm:col-span-9 p-3 space-y-2">
                                    {dayItems.length === 0 ? (
                                      <p className="text-xs text-slate-500 py-1">
                                        Trống lịch theo bộ lọc hiện tại.
                                      </p>
                                    ) : (
                                      dayItems.map((ev) => {
                                        const meta = CALENDAR_CATEGORY_META[ev.category];
                                        const isSel = selectedCalendarItem?.id === ev.id;
                                        return (
                                          <button
                                            key={ev.id}
                                            type="button"
                                            onClick={() => setSelectedCalendarId(ev.id)}
                                            className={`w-full text-left p-2.5 border transition-colors motion-reduce:transition-none ${
                                              isSel
                                                ? 'bg-[#EEF4FB] border-[#0054A6]'
                                                : 'bg-white border-slate-200 hover:bg-[#F7F9FC]'
                                            }`}
                                          >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                              <span className="font-eiu-serif text-xs font-bold text-[#133F68] tabular-nums">
                                                {ev.startTime} – {ev.endTime}
                                              </span>
                                              <span
                                                className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full"
                                                style={{
                                                  backgroundColor: meta.bgHex,
                                                  color: meta.colorHex,
                                                }}
                                              >
                                                {CATEGORY_FILTER_LABELS[ev.category]}
                                              </span>
                                            </div>
                                            <p className="text-xs font-bold text-slate-900 mt-1">
                                              {cleanCopyDash(ev.title)}
                                            </p>
                                            <p className="text-[11px] text-slate-600 mt-0.5">
                                              {ev.location} • {ev.organizer}
                                            </p>
                                          </button>
                                        );
                                      })
                                    )}
                                  </div>
                                </div>
                              );
                            }
                          )}
                        </div>
                      </div>
                    )}

                    {/* AGENDA VIEW */}
                    {calendarMode === 'agenda' && (
                      <div>
                        <div className="px-4 py-3 bg-[#FAFBFD] border-b border-slate-200 flex items-center justify-between">
                          <h2 className="font-eiu-display text-sm font-bold text-[#133F68]">
                            Danh sách lịch trình tháng 12/2026
                          </h2>
                          <span className="font-eiu-serif text-xs font-bold text-slate-600 tabular-nums">
                            {store.filteredCalendarItems.length} sự kiện
                          </span>
                        </div>
                        <ul className="divide-y divide-slate-200">
                          {store.filteredCalendarItems.length === 0 ? (
                            <li className="p-8 text-center text-xs text-slate-600">
                              Chưa có lịch trình nào khớp với các danh mục đang bật.
                            </li>
                          ) : (
                            store.filteredCalendarItems.map((ev) => {
                              const meta = CALENDAR_CATEGORY_META[ev.category];
                              const isSel = selectedCalendarItem?.id === ev.id;
                              return (
                                <li key={ev.id}>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedCalendarId(ev.id)}
                                    className={`w-full text-left px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors motion-reduce:transition-none ${
                                      isSel
                                        ? 'bg-[#EEF4FB]'
                                        : 'bg-white hover:bg-[#F7F9FC]'
                                    }`}
                                  >
                                    <div className="min-w-0 flex-1">
                                      <p className="font-eiu-display text-xs sm:text-[13px] font-bold text-[#133F68] leading-snug">
                                        {cleanCopyDash(ev.title)}
                                      </p>
                                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                                        <span className="font-eiu-serif font-bold text-[#133F68] tabular-nums">
                                          {formatIsoDateVi(ev.date)} • {ev.startTime}–
                                          {ev.endTime}
                                        </span>
                                        <span>{ev.location}</span>
                                      </div>
                                    </div>
                                    <span
                                      className="text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 self-start sm:self-center"
                                      style={{
                                        backgroundColor: meta.bgHex,
                                        color: meta.colorHex,
                                      }}
                                    >
                                      {CATEGORY_FILTER_LABELS[ev.category]}
                                    </span>
                                  </button>
                                </li>
                              );
                            })
                          )}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Right-Side Live Calendar Event Inspector */}
                  <aside className="xl:col-span-4 bg-[#FAFBFD] p-5">
                    {!selectedCalendarItem ? (
                      <div className="py-12 text-center text-xs text-slate-600">
                        Chọn một mục trên lịch để xem chi tiết và xuất tệp .ics.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div>
                          <h3 className="font-eiu-display text-base font-bold text-[#133F68] leading-snug">
                            {cleanCopyDash(selectedCalendarItem.title)}
                          </h3>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span
                              className="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white"
                              style={{
                                backgroundColor:
                                  CALENDAR_CATEGORY_META[selectedCalendarItem.category]
                                    .colorHex,
                              }}
                            >
                              {CATEGORY_FILTER_LABELS[selectedCalendarItem.category]}
                            </span>
                            {selectedCalendarItem.isUniversityWide && (
                              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#133F68]/10 text-[#133F68]">
                                Lịch cấp Trường
                              </span>
                            )}
                          </div>
                        </div>

                        <dl className="border-t border-b border-slate-200 py-3 space-y-2.5 text-xs">
                          <div className="flex items-start gap-2">
                            <Clock className="w-4 h-4 text-[#A68556] shrink-0 mt-0.5" />
                            <div>
                              <dt className="text-[11px] text-slate-600">Thời gian</dt>
                              <dd className="font-eiu-serif font-bold text-[#133F68] tabular-nums">
                                {formatIsoDateVi(selectedCalendarItem.date)} •{' '}
                                {selectedCalendarItem.startTime} –{' '}
                                {selectedCalendarItem.endTime}
                              </dd>
                            </div>
                          </div>
                          <div className="flex items-start gap-2">
                            <MapPin className="w-4 h-4 text-[#A68556] shrink-0 mt-0.5" />
                            <div>
                              <dt className="text-[11px] text-slate-600">Địa điểm</dt>
                              <dd className="font-semibold text-slate-900">
                                {selectedCalendarItem.location}
                              </dd>
                            </div>
                          </div>
                          <div className="flex items-start gap-2">
                            <Users className="w-4 h-4 text-[#A68556] shrink-0 mt-0.5" />
                            <div>
                              <dt className="text-[11px] text-slate-600">Đơn vị chủ trì</dt>
                              <dd className="font-semibold text-slate-900">
                                {selectedCalendarItem.organizer}
                              </dd>
                            </div>
                          </div>
                        </dl>

                        <p className="text-xs text-slate-700 leading-relaxed">
                          {cleanCopyDash(selectedCalendarItem.description)}
                        </p>

                        {/* Room specification if roomCode attached */}
                        {selectedCalendarItem.roomCode &&
                          (() => {
                            const rm = getRoomByCode(selectedCalendarItem.roomCode);
                            if (!rm) return null;
                            return (
                              <div className="bg-white border border-slate-200 p-3 text-xs">
                                <p className="font-eiu-display font-bold text-[#133F68]">
                                  Thông số phòng {rm.code} ({rm.capacityLabel})
                                </p>
                                <p className="text-[11px] text-slate-600 mt-1">
                                  {rm.building} • {rm.usage}
                                </p>
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {rm.equipment.map((eq) => (
                                    <span
                                      key={eq}
                                      className="text-[10.5px] bg-[#F5F7FA] border border-slate-200 px-2 py-0.5 rounded-full text-slate-700"
                                    >
                                      {eq}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            );
                          })()}

                        {/* Actions */}
                        <div className="space-y-2 pt-2">
                          <button
                            type="button"
                            onClick={() =>
                              store.exportCalendarItemIcs(selectedCalendarItem)
                            }
                            className="w-full inline-flex items-center justify-center gap-2 rounded bg-[#133F68] px-3.5 py-2.5 text-xs font-eiu-display font-bold text-white hover:bg-[#0054A6] min-h-[40px] transition-colors motion-reduce:transition-none"
                          >
                            <Download className="w-4 h-4" />
                            <span>Xuất tệp lịch .ics (Google / Apple / Outlook)</span>
                          </button>

                          {selectedCalendarItem.linkedEntityId &&
                            selectedCalendarItem.linkedEntityType &&
                            selectedCalendarItem.linkedEntityType !== 'personal' && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleLinkedEntityJump(selectedCalendarItem)
                                }
                                className="w-full inline-flex items-center justify-center gap-2 rounded border border-[#0054A6] bg-white px-3.5 py-2 text-xs font-eiu-display font-bold text-[#0054A6] hover:bg-[#EEF4FB] min-h-[38px] transition-colors motion-reduce:transition-none"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Mở hồ sơ liên kết trong E-Office</span>
                              </button>
                            )}
                        </div>
                      </div>
                    )}
                  </aside>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 3: KẾ HOẠCH (6 BƯỚC BGH) — MASTER-DETAIL 2-COLUMN SPLIT
            ============================================================== */}
            {activeNav === 'plans' && (
              <div className="space-y-4">
                {/* Filter Toolbar */}
                <div className="bg-white border border-slate-200 p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: `Tất cả (${store.plans.length})` },
                        {
                          id: 'bgh_revision',
                          label: `BGH yêu cầu sửa (${bghRevisionCount})`,
                        },
                        { id: 'pending', label: `Đang trình duyệt (${pendingPlansCount})` },
                        {
                          id: 'approved',
                          label: `Đã ban hành (${
                            store.plans.filter((p) => p.stage === 'approved').length
                          })`,
                        },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPlanFilter(tab.id)}
                        className={`rounded-full px-3 py-1.5 text-xs font-eiu-display font-semibold transition-colors motion-reduce:transition-none ${
                          planFilter === tab.id
                            ? 'bg-[#C10230] text-white'
                            : 'bg-white text-[#133F68] border border-slate-300 hover:bg-[#EAE3D2]/50'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full md:w-72">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={planSearch}
                      onChange={(e) => setPlanSearch(e.target.value)}
                      placeholder="Tìm số kế hoạch, tên chương trình..."
                      className="w-full rounded border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-500 focus:border-[#0054A6] focus:outline-none"
                    />
                  </div>
                </div>

                {/* 2-Column Split */}
                <div className="grid grid-cols-1 xl:grid-cols-12 border border-slate-200 bg-white min-h-[620px]">
                  {/* Left Master List */}
                  <div className="xl:col-span-5 border-b xl:border-b-0 xl:border-r border-slate-200 divide-y divide-slate-200">
                    {filteredPlans.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-600">
                        Không tìm thấy Kế hoạch phù hợp với bộ lọc.
                      </div>
                    ) : (
                      filteredPlans.map((plan) => {
                        const meta = PLAN_STAGE_META[plan.stage];
                        const isSelected = selectedPlan?.id === plan.id;
                        return (
                          <button
                            key={plan.id}
                            type="button"
                            onClick={() => {
                              setSelectedPlanId(plan.id);
                              setPlanActionNote('');
                            }}
                            className={`w-full text-left p-4 transition-colors motion-reduce:transition-none ${
                              isSelected
                                ? 'bg-[#EEF4FB] border-t-2 border-t-[#0054A6]'
                                : 'bg-white hover:bg-[#F8FAFC]'
                            }`}
                          >
                            <h3 className="font-eiu-display text-xs sm:text-[13px] font-bold text-[#133F68] leading-snug">
                              {plan.title}
                            </h3>
                            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                              <span className="font-eiu-serif font-bold bg-[#133F68] text-white px-2 py-0.5">
                                {plan.planCode}
                              </span>
                              <span
                                className={`font-semibold px-2 py-0.5 rounded-full ${getToneBadgeClasses(
                                  meta.tone
                                )}`}
                              >
                                {meta.shortLabel}
                              </span>
                              <span className="font-eiu-serif font-bold px-2 py-0.5 rounded-full bg-[#EAE3D2] text-[#133F68]">
                                v{plan.currentVersion}
                              </span>
                            </div>
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                              <span className="truncate">{plan.submittingUnit}</span>
                              <span className="font-eiu-serif font-bold text-slate-700 tabular-nums shrink-0">
                                {plan.eventDateLabel}
                                {plan.roomCode ? ` • ${plan.roomCode}` : ''}
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Right Live Inspector */}
                  <div className="xl:col-span-7 p-5 sm:p-6 bg-white">
                    {!selectedPlan ? (
                      <div className="py-16 text-center text-xs text-slate-600">
                        Chọn một Kế hoạch ở danh sách bên trái để kiểm tra quy trình 6 bước BGH.
                      </div>
                    ) : (
                      <div className="space-y-5">
                        {/* Plan Header (Heading FIRST, zero eyebrow above) */}
                        <div className="border-b border-slate-200 pb-4">
                          <h2 className="font-eiu-display text-base sm:text-lg font-extrabold text-[#133F68] leading-snug">
                            {selectedPlan.title}
                          </h2>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-eiu-serif font-bold bg-[#02294E] text-[#FCB900] px-2.5 py-0.5">
                              {selectedPlan.planCode}
                            </span>
                            <span
                              className={`font-eiu-display text-[11px] font-bold px-2.5 py-0.5 rounded-full ${getToneBadgeClasses(
                                PLAN_STAGE_META[selectedPlan.stage].tone
                              )}`}
                            >
                              {cleanCopyDash(PLAN_STAGE_META[selectedPlan.stage].label)}
                            </span>
                            <span className="font-eiu-serif font-bold text-xs px-2.5 py-0.5 rounded-full bg-[#EAE3D2] text-[#133F68]">
                              Phiên bản v{selectedPlan.currentVersion}
                            </span>
                          </div>
                          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-[#FAFBFD] border border-slate-200 p-3 text-xs">
                            <div>
                              <span className="text-[11px] text-slate-600 block">
                                Đơn vị trình
                              </span>
                              <span className="font-semibold text-slate-900">
                                {selectedPlan.submittingUnitCode}
                              </span>
                            </div>
                            <div>
                              <span className="text-[11px] text-slate-600 block">
                                Ngày tổ chức
                              </span>
                              <span className="font-eiu-serif font-bold text-[#133F68] tabular-nums">
                                {selectedPlan.eventDateLabel}
                              </span>
                            </div>
                            <div>
                              <span className="text-[11px] text-slate-600 block">
                                Địa điểm EIU
                              </span>
                              <span className="font-semibold text-[#0054A6]">
                                {selectedPlan.roomCode ?? 'Chưa chọn phòng'}
                              </span>
                            </div>
                            <div>
                              <span className="text-[11px] text-slate-600 block">
                                Dự toán kinh phí
                              </span>
                              <span className="font-eiu-serif font-bold text-[#133F68] tabular-nums">
                                {formatVndCurrency(selectedPlan.budgetVnd)}
                              </span>
                            </div>
                          </div>
                          {selectedPlan.hasVolunteerDays &&
                            selectedPlan.volunteerDaysProposal && (
                              <p className="mt-2.5 text-xs text-[#2E521D] bg-[#51803A]/10 border border-[#51803A]/30 px-3 py-2">
                                <span className="font-bold">Đề xuất Ngày tình nguyện: </span>
                                {selectedPlan.volunteerDaysProposal}
                              </p>
                            )}
                        </div>

                        {/* 6-Step Plan -> BGH Timeline */}
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <h3 className="font-eiu-display text-xs font-bold uppercase tracking-wide text-[#133F68]">
                              Tiến trình 06 bước trình duyệt Ban Giám hiệu
                            </h3>
                            <span className="font-eiu-serif text-xs font-bold text-slate-600 tabular-nums">
                              Bước {PLAN_STAGE_META[selectedPlan.stage].stepNumber} / 6
                            </span>
                          </div>
                          <ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
                            {PLAN_STAGE_ORDER.map((stageKey, idx) => {
                              const currentStepNum =
                                PLAN_STAGE_META[selectedPlan.stage].stepNumber;
                              const stepNum = idx + 1;
                              const isCompleted =
                                selectedPlan.stage === 'approved'
                                  ? true
                                  : stepNum < currentStepNum;
                              const isCurrent =
                                selectedPlan.stage !== 'approved' &&
                                stepNum === currentStepNum;
                              const isBghRevisionHere =
                                selectedPlan.stage === 'bgh_revision_needed' &&
                                stageKey === 'submitted_to_bgh';

                              return (
                                <li
                                  key={stageKey}
                                  className={`p-2.5 border text-left ${
                                    isBghRevisionHere
                                      ? 'bg-[#C10230]/10 border-[#C10230] border-t-2'
                                      : isCurrent
                                        ? 'bg-[#EEF4FB] border-[#0054A6] border-t-2'
                                        : isCompleted
                                          ? 'bg-[#51803A]/8 border-[#51803A]/40'
                                          : 'bg-[#FAFBFD] border-slate-200'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="font-eiu-serif text-xs font-bold tabular-nums text-[#133F68]">
                                      B{stepNum}
                                    </span>
                                    {isCompleted && (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-[#51803A]" />
                                    )}
                                    {isBghRevisionHere && (
                                      <AlertTriangle className="w-3.5 h-3.5 text-[#C10230]" />
                                    )}
                                  </div>
                                  <p className="text-[11px] font-semibold text-slate-900 mt-1 leading-tight">
                                    {PLAN_STAGE_META[stageKey].shortLabel.replace(
                                      /^B\d · /,
                                      ''
                                    )}
                                  </p>
                                </li>
                              );
                            })}
                          </ol>
                        </div>

                        {/* BGH Feedback Loop Box */}
                        {selectedPlan.bghFeedback && (
                          <div
                            className={`p-4 border border-t-2 ${
                              selectedPlan.stage === 'bgh_revision_needed'
                                ? 'bg-[#C10230]/[0.05] border-[#C10230]/35 border-t-[#C10230]'
                                : 'bg-[#51803A]/[0.06] border-[#51803A]/35 border-t-[#51803A]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                              <h3 className="font-eiu-display text-xs font-bold text-[#9E0024] flex items-center gap-1.5">
                                <AlertTriangle className="w-4 h-4 text-[#C10230]" />
                                <span>Phản hồi Ban Giám hiệu (Vòng điều chỉnh)</span>
                              </h3>
                              <span className="font-eiu-serif text-[11px] font-bold text-slate-700 tabular-nums">
                                {selectedPlan.bghFeedback.returnedAt}
                                {selectedPlan.bghFeedback.resolvedInVersion
                                  ? ` • Đã khắc phục ở v${selectedPlan.bghFeedback.resolvedInVersion}`
                                  : ' • Chờ hoàn thiện trình lại BTK'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-800 leading-relaxed">
                              {selectedPlan.bghFeedback.note}
                            </p>
                          </div>
                        )}

                        {/* Interactive Workflow Actions */}
                        <div className="bg-[#F7F9FC] border border-slate-200 p-4 space-y-3">
                          <h3 className="font-eiu-display text-xs font-bold uppercase tracking-wide text-[#133F68]">
                            Thao tác xử lý hồ sơ ({store.activePosition.title})
                          </h3>
                          <input
                            type="text"
                            value={planActionNote}
                            onChange={(e) => setPlanActionNote(e.target.value)}
                            placeholder="Nhập ghi chú thẩm định, nội dung BGH góp ý sửa hoặc lý do trả hồ sơ..."
                            className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-[#0054A6] focus:outline-none"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={selectedPlan.stage === 'approved'}
                              onClick={() => {
                                store.advancePlanStage(selectedPlan.id, planActionNote);
                                setPlanActionNote('');
                              }}
                              className="inline-flex items-center gap-1.5 rounded bg-[#0054A6] px-3.5 py-2 text-xs font-eiu-display font-bold text-white hover:bg-[#133F68] disabled:opacity-45 disabled:cursor-not-allowed min-h-[38px] transition-colors motion-reduce:transition-none"
                            >
                              <Check className="w-4 h-4" />
                              <span>
                                Duyệt chuyển bước (
                                {PLAN_STAGE_META[selectedPlan.stage].nextActionLabel})
                              </span>
                            </button>

                            {selectedPlan.stage !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => {
                                  store.requestPlanBghRevision(
                                    selectedPlan.id,
                                    planActionNote
                                  );
                                  setPlanActionNote('');
                                }}
                                className="inline-flex items-center gap-1.5 rounded border border-[#C10230] bg-white px-3.5 py-2 text-xs font-eiu-display font-bold text-[#C10230] hover:bg-[#C10230]/8 min-h-[38px] transition-colors motion-reduce:transition-none"
                              >
                                <AlertTriangle className="w-3.5 h-3.5" />
                                <span>BGH góp ý sửa</span>
                              </button>
                            )}

                            {selectedPlan.stage !== 'unit_submitted' &&
                              selectedPlan.stage !== 'approved' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    store.returnPlanStage(
                                      selectedPlan.id,
                                      planActionNote
                                    );
                                    setPlanActionNote('');
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 min-h-[38px] transition-colors motion-reduce:transition-none"
                                >
                                  <Undo2 className="w-3.5 h-3.5" />
                                  <span>Trả hồ sơ chỉnh sửa</span>
                                </button>
                              )}
                          </div>
                        </div>

                        {/* Parallel Review, Office Format & Signing Authority */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="border border-slate-200 p-3.5 bg-white">
                            <h4 className="font-eiu-display text-xs font-bold text-[#133F68]">
                              Thẩm định Cụm trưởng (B2)
                            </h4>
                            <p className="text-[11px] text-slate-600 mt-0.5">
                              {selectedPlan.parallelFeedback.clusterReview.reviewer} •{' '}
                              {selectedPlan.parallelFeedback.clusterReview.updatedAt}
                            </p>
                            <p className="text-xs text-slate-700 mt-2 leading-relaxed">
                              {selectedPlan.parallelFeedback.clusterReview.note}
                            </p>
                          </div>

                          <div className="border border-slate-200 p-3.5 bg-white">
                            <h4 className="font-eiu-display text-xs font-bold text-[#133F68]">
                              Thẩm định Ban chuyên môn (B2)
                            </h4>
                            <p className="text-[11px] text-slate-600 mt-0.5">
                              {selectedPlan.parallelFeedback.deptReview.reviewer} •{' '}
                              {selectedPlan.parallelFeedback.deptReview.updatedAt}
                            </p>
                            <p className="text-xs text-slate-700 mt-2 leading-relaxed">
                              {selectedPlan.parallelFeedback.deptReview.note}
                            </p>
                          </div>

                          <div className="border border-slate-200 p-3.5 bg-white">
                            <h4 className="font-eiu-display text-xs font-bold text-[#133F68]">
                              Thể thức Văn phòng 206.B06 (B3)
                            </h4>
                            <p className="text-[11px] text-slate-600 mt-0.5">
                              {selectedPlan.officeFormatNote.reviewer} •{' '}
                              {selectedPlan.officeFormatNote.updatedAt}
                            </p>
                            <p className="text-xs text-slate-700 mt-2 leading-relaxed">
                              {selectedPlan.officeFormatNote.note}
                            </p>
                          </div>

                          <div className="border border-slate-200 p-3.5 bg-[#FAFBFD]">
                            <h4 className="font-eiu-display text-xs font-bold text-[#133F68]">
                              Thẩm quyền ký ban hành (B4)
                            </h4>
                            <p className="font-eiu-serif text-sm font-bold text-[#02294E] mt-1.5">
                              {selectedPlan.signingAuthority}
                            </p>
                            <p className="text-xs text-slate-700 mt-1">
                              Người ký: Đ/c {selectedPlan.signerName}
                            </p>
                          </div>
                        </div>

                        {/* Version History Trail */}
                        <div>
                          <h3 className="font-eiu-display text-xs font-bold uppercase tracking-wide text-[#133F68] mb-2">
                            Lịch sử phiên bản văn bản ({selectedPlan.versions.length})
                          </h3>
                          <ul className="divide-y divide-slate-200 border border-slate-200">
                            {selectedPlan.versions.map((ver) => (
                              <li key={ver.version} className="p-3 bg-white text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-eiu-display font-bold text-[#133F68]">
                                    {ver.label}
                                  </span>
                                  <span className="font-eiu-serif text-[11px] text-slate-600 tabular-nums">
                                    {ver.updatedAt} • {ver.updatedBy}
                                  </span>
                                </div>
                                <p className="text-slate-700 mt-1 leading-relaxed">
                                  {ver.changeSummary}
                                </p>
                                <p className="font-eiu-serif text-[11px] text-[#0054A6] mt-1 inline-flex items-center gap-1 break-all">
                                  <FileText className="w-3.5 h-3.5 shrink-0" />
                                  <span>{ver.documentFileName}</span>
                                </p>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Contextual @tag Comment Thread */}
                        <MentionCommentThread
                          comments={selectedPlan.comments}
                          mentionTargets={store.mentionTargets}
                          onSubmit={(content, mentions) =>
                            store.addPlanComment(selectedPlan.id, content, mentions)
                          }
                          placeholder="Trao đổi trực tiếp trên Kế hoạch (gõ hoặc chọn @tag)..."
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 4: TRUNG TÂM TICKET — MASTER-DETAIL 2-COLUMN SPLIT
            ============================================================== */}
            {activeNav === 'tickets' && (
              <div className="space-y-4">
                {/* Ticket Type Filter Pills + Create Room Booking CTA */}
                <div className="bg-white border border-slate-200 p-3.5 space-y-3">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTicketTypeFilter('all')}
                        className={`rounded-full px-3 py-1.5 text-xs font-eiu-display font-semibold transition-colors motion-reduce:transition-none ${
                          ticketTypeFilter === 'all'
                            ? 'bg-[#C10230] text-white'
                            : 'bg-white text-[#133F68] border border-slate-300 hover:bg-[#EAE3D2]/50'
                        }`}
                      >
                        Tất cả ({store.tickets.length})
                      </button>
                      {TICKET_TYPE_ORDER.map((typeKey) => {
                        const count = store.tickets.filter(
                          (t) => t.type === typeKey
                        ).length;
                        const active = ticketTypeFilter === typeKey;
                        return (
                          <button
                            key={typeKey}
                            type="button"
                            onClick={() => setTicketTypeFilter(typeKey)}
                            className={`rounded-full px-3 py-1.5 text-xs font-eiu-display font-semibold transition-colors motion-reduce:transition-none ${
                              active
                                ? 'bg-[#C10230] text-white'
                                : 'bg-white text-[#133F68] border border-slate-300 hover:bg-[#EAE3D2]/50'
                            }`}
                          >
                            {TICKET_FILTER_LABELS[typeKey]} ({count})
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setRoomDrawerOpen(true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded bg-[#FCB900] text-[#02294E] hover:bg-[#EEB31D] px-3.5 py-2 text-xs font-eiu-display font-bold min-h-[38px] shrink-0 transition-colors motion-reduce:transition-none"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tạo Ticket Đặt 08 Phòng EIU</span>
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: 'Mọi trạng thái' },
                          { id: 'open', label: `Đang mở (${openTicketsCount})` },
                          {
                            id: 'done',
                            label: `Đã duyệt (${
                              store.tickets.length - openTicketsCount
                            })`,
                          },
                        ] as const
                      ).map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setTicketStatusFilter(st.id)}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors motion-reduce:transition-none ${
                            ticketStatusFilter === st.id
                              ? 'bg-[#133F68] text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                    <div className="relative w-full sm:w-72">
                      <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={ticketSearch}
                        onChange={(e) => setTicketSearch(e.target.value)}
                        placeholder="Tìm mã Ticket, phòng EIU, đơn vị..."
                        className="w-full rounded border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-500 focus:border-[#0054A6] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* 2-Column Ticket Master-Detail Split */}
                <div className="grid grid-cols-1 xl:grid-cols-12 border border-slate-200 bg-white min-h-[620px]">
                  {/* Left Ticket List */}
                  <div className="xl:col-span-5 border-b xl:border-b-0 xl:border-r border-slate-200 divide-y divide-slate-200">
                    {filteredTickets.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-600">
                        Không có Ticket nào khớp với điều kiện lọc hiện tại.
                      </div>
                    ) : (
                      filteredTickets.map((tk) => {
                        const statusMeta = TICKET_STATUS_META[tk.status];
                        const priorityMeta = getPriorityLabel(tk.priority);
                        const isSel = selectedTicket?.id === tk.id;
                        return (
                          <button
                            key={tk.id}
                            type="button"
                            onClick={() => {
                              setSelectedTicketId(tk.id);
                              setTicketActionNote('');
                            }}
                            className={`w-full text-left p-4 transition-colors motion-reduce:transition-none ${
                              isSel
                                ? 'bg-[#EEF4FB] border-t-2 border-t-[#0054A6]'
                                : 'bg-white hover:bg-[#F8FAFC]'
                            }`}
                          >
                            <h3 className="font-eiu-display text-xs sm:text-[13px] font-bold text-[#133F68] leading-snug">
                              {cleanCopyDash(tk.title)}
                            </h3>
                            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                              <span className="font-eiu-serif font-bold bg-[#133F68] text-white px-2 py-0.5">
                                {tk.ticketCode}
                              </span>
                              <span
                                className={`font-semibold px-2 py-0.5 rounded-full ${getToneBadgeClasses(
                                  statusMeta.tone
                                )}`}
                              >
                                {statusMeta.label}
                              </span>
                              {tk.priority === 'urgent' && (
                                <span
                                  className={`font-bold px-2 py-0.5 rounded-full ${priorityMeta.classes}`}
                                >
                                  {priorityMeta.label}
                                </span>
                              )}
                            </div>
                            <p className="mt-2 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
                              <span className="truncate">{tk.requesterUnit}</span>
                              <span className="font-semibold text-[#133F68] shrink-0">
                                {TICKET_FILTER_LABELS[tk.type]}
                              </span>
                            </p>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Right Ticket Live Inspector */}
                  <div className="xl:col-span-7 p-5 sm:p-6 bg-white">
                    {!selectedTicket ? (
                      <div className="py-16 text-center text-xs text-slate-600">
                        Chọn một Ticket bên trái để xem lộ trình và thực hiện duyệt.
                      </div>
                    ) : (
                      <div className="space-y-5">
                        {/* Header (Heading FIRST) */}
                        <div className="border-b border-slate-200 pb-4">
                          <h2 className="font-eiu-display text-base sm:text-lg font-extrabold text-[#133F68] leading-snug">
                            {cleanCopyDash(selectedTicket.title)}
                          </h2>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-eiu-serif font-bold bg-[#02294E] text-[#FCB900] px-2.5 py-0.5">
                              {selectedTicket.ticketCode}
                            </span>
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EAE3D2] text-[#133F68]">
                              {TICKET_TYPE_META[selectedTicket.type].label}
                            </span>
                            <span
                              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${getToneBadgeClasses(
                                TICKET_STATUS_META[selectedTicket.status].tone
                              )}`}
                            >
                              {TICKET_STATUS_META[selectedTicket.status].label}
                            </span>
                          </div>
                          <p className="mt-3 text-xs text-slate-700 leading-relaxed">
                            {cleanCopyDash(selectedTicket.description)}
                          </p>
                          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-[#FAFBFD] border border-slate-200 p-3 text-xs">
                            <div>
                              <span className="text-[11px] text-slate-600 block">
                                Đơn vị gửi yêu cầu
                              </span>
                              <span className="font-semibold text-slate-900">
                                {selectedTicket.requesterName}
                              </span>
                              <span className="text-[11px] text-slate-600 block">
                                {selectedTicket.requesterUnit}
                              </span>
                            </div>
                            <div>
                              <span className="text-[11px] text-slate-600 block">
                                Đơn vị xử lý chuyên môn
                              </span>
                              <span className="font-semibold text-slate-900">
                                {selectedTicket.handlerName}
                              </span>
                              <span className="text-[11px] text-slate-600 block">
                                {selectedTicket.handlerUnit}
                              </span>
                            </div>
                            <div>
                              <span className="text-[11px] text-slate-600 block">
                                Chốt phê duyệt và SLA
                              </span>
                              <span className="font-semibold text-[#133F68]">
                                {selectedTicket.approverName}
                              </span>
                              <span className="text-[11px] text-[#9E0024] font-semibold block">
                                {cleanCopyDash(selectedTicket.slaLabel)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* 3-Step Ticket Progression */}
                        <div>
                          <h3 className="font-eiu-display text-xs font-bold uppercase tracking-wide text-[#133F68] mb-2">
                            Tiến độ xử lý Ticket
                          </h3>
                          <ol className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {selectedTicket.steps.map((step, i) => (
                              <li
                                key={`${step.label}-${i}`}
                                className={`p-3 border ${
                                  step.status === 'done'
                                    ? 'bg-[#51803A]/8 border-[#51803A]/40'
                                    : step.status === 'current'
                                      ? 'bg-[#EEF4FB] border-[#0054A6] border-t-2'
                                      : 'bg-[#FAFBFD] border-slate-200'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-eiu-serif text-xs font-bold text-[#133F68]">
                                    Bước {i + 1}
                                  </span>
                                  {step.status === 'done' && (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-[#51803A]" />
                                  )}
                                </div>
                                <p className="text-xs font-bold text-slate-900 mt-1">
                                  {step.label}
                                </p>
                                <p className="text-[11px] text-slate-600 mt-0.5">
                                  {step.owner}
                                </p>
                              </li>
                            ))}
                          </ol>
                        </div>

                        {/* Action Bar */}
                        <div className="bg-[#F7F9FC] border border-slate-200 p-4 space-y-3">
                          <h3 className="font-eiu-display text-xs font-bold uppercase tracking-wide text-[#133F68]">
                            Điều phối và Chốt duyệt Ticket
                          </h3>
                          <input
                            type="text"
                            value={ticketActionNote}
                            onChange={(e) => setTicketActionNote(e.target.value)}
                            placeholder="Ghi chú xác nhận xử lý hoặc lý do yêu cầu bổ sung hồ sơ..."
                            className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-[#0054A6] focus:outline-none"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={selectedTicket.status === 'approved'}
                              onClick={() => {
                                store.advanceTicketStatus(
                                  selectedTicket.id,
                                  ticketActionNote
                                );
                                setTicketActionNote('');
                              }}
                              className="inline-flex items-center gap-1.5 rounded bg-[#0054A6] px-3.5 py-2 text-xs font-eiu-display font-bold text-white hover:bg-[#133F68] disabled:opacity-45 disabled:cursor-not-allowed min-h-[38px] transition-colors motion-reduce:transition-none"
                            >
                              <Check className="w-4 h-4" />
                              <span>
                                {TICKET_STATUS_META[selectedTicket.status].nextActionLabel}
                              </span>
                            </button>

                            {selectedTicket.status !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => {
                                  store.returnTicket(
                                    selectedTicket.id,
                                    ticketActionNote
                                  );
                                  setTicketActionNote('');
                                }}
                                className="inline-flex items-center gap-1.5 rounded border border-[#C10230] bg-white px-3.5 py-2 text-xs font-eiu-display font-bold text-[#C10230] hover:bg-[#C10230]/8 min-h-[38px] transition-colors motion-reduce:transition-none"
                              >
                                <Undo2 className="w-3.5 h-3.5" />
                                <span>Trả hồ sơ bổ sung</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Type-Specific Details */}
                        {selectedTicket.roomBooking &&
                          (() => {
                            const rb = selectedTicket.roomBooking;
                            const room = getRoomByCode(rb.roomCode);
                            return (
                              <div className="border border-slate-200 border-t-2 border-t-[#0054A6] p-4 bg-[#FAFBFD] space-y-2 text-xs">
                                <h3 className="font-eiu-display text-xs font-bold uppercase text-[#133F68]">
                                  Thông tin đặt phòng EIU
                                </h3>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                  <div>
                                    <span className="text-[11px] text-slate-600 block">
                                      Phòng / Không gian
                                    </span>
                                    <span className="font-bold text-[#0054A6]">
                                      {room ? room.name : rb.roomCode}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-[11px] text-slate-600 block">
                                      Ngày sử dụng
                                    </span>
                                    <span className="font-eiu-serif font-bold text-[#133F68] tabular-nums">
                                      {formatIsoDateVi(rb.date)}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-[11px] text-slate-600 block">
                                      Khung giờ
                                    </span>
                                    <span className="font-eiu-serif font-bold text-[#133F68] tabular-nums">
                                      {rb.startTime} – {rb.endTime}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-[11px] text-slate-600 block">
                                      Quy mô dự kiến
                                    </span>
                                    <span className="font-eiu-serif font-bold tabular-nums">
                                      {rb.expectedAttendees} người
                                    </span>
                                  </div>
                                </div>
                                <p className="text-slate-700 pt-1">
                                  <span className="font-semibold">Mục đích: </span>
                                  {cleanCopyDash(rb.purpose)}
                                </p>
                              </div>
                            );
                          })()}

                        {selectedTicket.gcnDetails && (
                          <div className="border border-slate-200 border-t-2 border-t-[#C10230] p-4 bg-[#FAFBFD] space-y-2 text-xs">
                            <h3 className="font-eiu-display text-xs font-bold uppercase text-[#133F68]">
                              Hồ sơ cấp Giấy chứng nhận (QĐ 28/QĐ-HSV)
                            </h3>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              <div>
                                <span className="text-[11px] text-slate-600 block">
                                  Dự thảo Quyết định
                                </span>
                                <span className="font-eiu-serif font-bold text-[#133F68]">
                                  {selectedTicket.gcnDetails.decisionNumberDraft}
                                </span>
                              </div>
                              <div>
                                <span className="text-[11px] text-slate-600 block">
                                  Số lượng SV
                                </span>
                                <span className="font-eiu-serif font-bold tabular-nums">
                                  {selectedTicket.gcnDetails.studentCount} sinh viên
                                </span>
                              </div>
                              <div>
                                <span className="text-[11px] text-slate-600 block">
                                  Ngày tình nguyện
                                </span>
                                <span className="font-eiu-serif font-bold text-[#51803A] tabular-nums">
                                  +{selectedTicket.gcnDetails.volunteerDays} ngày TN
                                </span>
                              </div>
                              <div>
                                <span className="text-[11px] text-slate-600 block">
                                  SLA 07 ngày làm việc
                                </span>
                                <span className="font-eiu-serif font-bold text-[#C10230] tabular-nums">
                                  Ngày {selectedTicket.gcnDetails.workingDaysElapsed} / 7
                                </span>
                              </div>
                            </div>
                            <p className="text-[11px] text-[#2E521D] font-semibold">
                              Phụ lục 1 đã sắp xếp tăng dần theo MSSV • Mẫu E-Certificate mặc định hiển thị cụm &ldquo;(Đã ký)&rdquo;.
                            </p>
                          </div>
                        )}

                        {selectedTicket.eventPublishDetails && (
                          <div className="border border-slate-200 border-t-2 border-t-[#133F68] p-4 bg-[#FAFBFD] text-xs space-y-1.5">
                            <h3 className="font-eiu-display text-xs font-bold uppercase text-[#133F68]">
                              Cấu hình đăng tải cổng /su-kien
                            </h3>
                            <p className="text-slate-700">
                              Tiêu chuẩn SV5T:{' '}
                              <span className="font-bold text-[#133F68]">
                                {selectedTicket.eventPublishDetails.sv5tCriterion}
                              </span>{' '}
                              • Hạn mức:{' '}
                              <span className="font-eiu-serif font-bold tabular-nums">
                                {selectedTicket.eventPublishDetails.maxParticipants} SV
                              </span>{' '}
                              • Mở đơn:{' '}
                              <span className="font-eiu-serif font-bold">
                                {selectedTicket.eventPublishDetails.registrationOpenAt}
                              </span>
                            </p>
                          </div>
                        )}

                        {selectedTicket.mediaDetails && (
                          <div className="border border-slate-200 border-t-2 border-t-[#A68556] p-4 bg-[#FAFBFD] text-xs space-y-2">
                            <h3 className="font-eiu-display text-xs font-bold uppercase text-[#133F68]">
                              Sản phẩm truyền thông ({selectedTicket.mediaDetails.targetRoute})
                            </h3>
                            <div className="flex flex-wrap gap-1.5">
                              {selectedTicket.mediaDetails.subteams.map((sub) => (
                                <span
                                  key={sub}
                                  className="px-2 py-0.5 rounded-full bg-[#EAE3D2] text-[#133F68] font-semibold text-[11px]"
                                >
                                  {sub}
                                </span>
                              ))}
                            </div>
                            <ul className="list-disc pl-4 space-y-1 text-slate-700">
                              {selectedTicket.mediaDetails.deliverables.map((d) => (
                                <li key={d}>{d}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {selectedTicket.officeAdminDetails && (
                          <div className="border border-slate-200 border-t-2 border-t-[#51803A] p-4 bg-[#FAFBFD] text-xs space-y-1.5">
                            <h3 className="font-eiu-display text-xs font-bold uppercase text-[#133F68]">
                              Hành chính Văn phòng 206.B06
                            </h3>
                            <ul className="list-disc pl-4 space-y-1 text-slate-700">
                              {selectedTicket.officeAdminDetails.items.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                            {selectedTicket.officeAdminDetails.returnDate && (
                              <p className="text-[11px] font-semibold text-[#133F68]">
                                Ngày hoàn trả thiết bị:{' '}
                                {selectedTicket.officeAdminDetails.returnDate}
                              </p>
                            )}
                          </div>
                        )}

                        {selectedTicket.orgPersonnelDetails && (
                          <div className="border border-slate-200 border-t-2 border-t-[#144069] p-4 bg-[#FAFBFD] text-xs space-y-1">
                            <h3 className="font-eiu-display text-xs font-bold uppercase text-[#133F68]">
                              Kiện toàn nhân sự cơ sở
                            </h3>
                            <p className="font-semibold text-slate-900">
                              {selectedTicket.orgPersonnelDetails.unitName} (
                              {selectedTicket.orgPersonnelDetails.memberCountAffected} đồng chí)
                            </p>
                            <p className="text-slate-700">
                              {selectedTicket.orgPersonnelDetails.changeSummary}
                            </p>
                          </div>
                        )}

                        <p className="text-[11px] text-slate-600 bg-[#FAFBFD] border border-slate-200 px-3 py-2">
                          <span className="font-semibold text-[#133F68]">
                            Luồng chuẩn:{' '}
                          </span>
                          {TICKET_TYPE_META[selectedTicket.type].routeFlow}
                        </p>

                        {/* Contextual @tag Comment Thread */}
                        <MentionCommentThread
                          comments={selectedTicket.comments}
                          mentionTargets={store.mentionTargets}
                          onSubmit={(content, mentions) =>
                            store.addTicketComment(selectedTicket.id, content, mentions)
                          }
                          placeholder="Trao đổi trực tiếp trên Ticket (chọn @tag để gọi cán bộ)..."
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 5: CÔNG VIỆC (4-COLUMN KANBAN + BROADCAST 25 CH / 30 CLB)
            ============================================================== */}
            {activeNav === 'tasks' && (
              <div className="space-y-5">
                {/* Broadcast 25 Chi hội / 30 CLB Progress Panel */}
                <section className="bg-white border border-slate-200 border-t-2 border-t-[#133F68] p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                    <div>
                      <h2 className="font-eiu-display text-sm font-bold uppercase tracking-wide text-[#133F68] flex items-center gap-2">
                        <Radio className="w-4 h-4 text-[#C10230]" aria-hidden="true" />
                        <span>Điều phối đồng loạt (Broadcast 25 Chi hội và 30 CLB)</span>
                      </h2>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Theo dõi tỷ lệ hoàn thành tức thời của 04 Cụm Khoa và khối Câu lạc bộ – Đội – Nhóm
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {store.tasks
                      .filter((t) => t.isBroadcast)
                      .map((bc) => {
                        const completed = bc.broadcastCompleted ?? 0;
                        const total = bc.broadcastTotal ?? 1;
                        const pct = Math.round((completed / Math.max(1, total)) * 100);
                        const expanded = expandedBroadcastId === bc.id;
                        return (
                          <div
                            key={bc.id}
                            className="border border-slate-200 bg-[#FAFBFD] p-4"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h3 className="font-eiu-display text-xs sm:text-[13px] font-bold text-[#133F68] leading-snug">
                                  {bc.title}
                                </h3>
                                <p className="text-[11px] text-slate-600 mt-1">
                                  {bc.broadcastTargetLabel} • Phụ trách: {bc.assigneeName} • Hạn{' '}
                                  {bc.dueDateLabel}
                                </p>
                              </div>
                              <span className="font-eiu-serif text-lg font-bold text-[#0054A6] tabular-nums shrink-0">
                                {completed}/{total}
                              </span>
                            </div>

                            <div className="mt-3 flex items-center gap-3">
                              <div className="flex-1 h-2 bg-slate-200 overflow-hidden">
                                <div
                                  className={`h-full ${
                                    pct >= 85 ? 'bg-[#51803A]' : 'bg-[#0054A6]'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="font-eiu-serif text-xs font-bold text-[#133F68] tabular-nums">
                                {pct}%
                              </span>
                            </div>

                            <div className="mt-3 flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedBroadcastId(expanded ? null : bc.id)
                                }
                                className="text-xs font-semibold text-[#0054A6] hover:underline"
                              >
                                {expanded
                                  ? 'Ẩn danh sách đơn vị'
                                  : 'Xem đơn vị đã nộp và chưa nộp'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedTaskId(bc.id)}
                                className="text-xs font-semibold text-[#133F68] hover:text-[#0054A6]"
                              >
                                Mở chi tiết tác vụ
                              </button>
                            </div>

                            {expanded && bc.broadcastUnits && (
                              <div className="mt-3 pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {bc.broadcastUnits.map((unit) => (
                                  <div
                                    key={unit.unitCode}
                                    className={`px-2.5 py-1.5 border text-[11px] flex items-center justify-between gap-2 ${
                                      unit.submitted
                                        ? 'bg-white border-[#51803A]/35 text-slate-800'
                                        : 'bg-[#C10230]/[0.04] border-[#C10230]/30 text-[#9E0024]'
                                    }`}
                                  >
                                    <span className="truncate font-semibold">
                                      {unit.unitName}
                                    </span>
                                    <span className="font-eiu-serif font-bold shrink-0">
                                      {unit.submitted
                                        ? unit.submittedAt ?? 'Đã nộp'
                                        : 'Chưa nộp'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </section>

                {/* 4-Column Kanban Board */}
                <section aria-label="Bảng Kanban 4 cột">
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
                    {TASK_STATUS_ORDER.map((statusKey, colIdx) => {
                      const colMeta = TASK_STATUS_META[statusKey];
                      const colTasks = store.tasks.filter(
                        (t) => t.status === statusKey
                      );
                      return (
                        <div
                          key={statusKey}
                          className="bg-white border border-slate-200 border-t-2"
                          style={{ borderTopColor: colMeta.accentHex }}
                        >
                          <div className="px-3.5 py-3 border-b border-slate-200 bg-[#FAFBFD] flex items-center justify-between gap-2">
                            <h2 className="font-eiu-display text-xs font-bold uppercase tracking-wide text-[#133F68]">
                              {colMeta.label}
                            </h2>
                            <span className="font-eiu-serif text-xs font-bold px-2 py-0.5 rounded-full bg-slate-200/80 text-[#133F68] tabular-nums">
                              {colTasks.length}
                            </span>
                          </div>

                          <div className="p-2.5 space-y-2.5 min-h-[260px]">
                            {colTasks.length === 0 ? (
                              <p className="text-xs text-slate-500 text-center py-8">
                                Không có tác vụ trong cột này.
                              </p>
                            ) : (
                              colTasks.map((task) => {
                                const pr = getPriorityLabel(task.priority);
                                const doneChecks = task.checklist.filter(
                                  (c) => c.done
                                ).length;
                                const isSel = selectedTask?.id === task.id;
                                const prevStatus =
                                  colIdx > 0 ? TASK_STATUS_ORDER[colIdx - 1] : null;
                                const nextStatus =
                                  colIdx < TASK_STATUS_ORDER.length - 1
                                    ? TASK_STATUS_ORDER[colIdx + 1]
                                    : null;

                                return (
                                  <article
                                    key={task.id}
                                    className={`p-3 border transition-colors motion-reduce:transition-none ${
                                      isSel
                                        ? 'bg-[#EEF4FB] border-[#0054A6]'
                                        : 'bg-white border-slate-200 hover:border-slate-300'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => setSelectedTaskId(task.id)}
                                      className="w-full text-left"
                                    >
                                      <h3 className="font-eiu-display text-xs font-bold text-[#133F68] leading-snug">
                                        {task.title}
                                      </h3>
                                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                                        <span className="font-eiu-serif font-bold bg-[#EAE3D2] text-[#133F68] px-1.5 py-0.5">
                                          {task.code}
                                        </span>
                                        <span
                                          className={`font-semibold px-2 py-0.5 rounded-full ${pr.classes}`}
                                        >
                                          {pr.label}
                                        </span>
                                        {task.isBroadcast && (
                                          <span className="font-bold px-2 py-0.5 rounded-full bg-[#0054A6] text-white">
                                            Broadcast
                                          </span>
                                        )}
                                      </div>
                                      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600">
                                        <span className="truncate">{task.assigneeName}</span>
                                        <span className="font-eiu-serif font-bold tabular-nums shrink-0">
                                          {task.dueDateLabel}
                                        </span>
                                      </div>
                                      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600">
                                        <span className="inline-flex items-center gap-1 tabular-nums">
                                          <Layers className="w-3 h-3 text-[#A68556]" />
                                          {doneChecks}/{task.checklist.length} đầu mục
                                        </span>
                                        {task.linkedPlanCode && (
                                          <span className="font-eiu-serif font-bold text-[#0054A6]">
                                            {task.linkedPlanCode}
                                          </span>
                                        )}
                                      </div>
                                    </button>

                                    {/* 1-Click Status Move Buttons */}
                                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5">
                                      <button
                                        type="button"
                                        disabled={!prevStatus}
                                        onClick={() => {
                                          if (prevStatus) {
                                            store.moveTaskStatus(task.id, prevStatus);
                                          }
                                        }}
                                        aria-label="Chuyển về cột trước"
                                        className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-35 inline-flex items-center gap-1"
                                      >
                                        <ArrowLeft className="w-3 h-3" />
                                        <span>Lùi</span>
                                      </button>
                                      <button
                                        type="button"
                                        disabled={!nextStatus}
                                        onClick={() => {
                                          if (nextStatus) {
                                            store.moveTaskStatus(task.id, nextStatus);
                                          }
                                        }}
                                        aria-label="Chuyển sang cột tiếp theo"
                                        className="rounded border border-[#0054A6]/40 bg-[#EEF4FB] px-2.5 py-1 text-[11px] font-bold text-[#0054A6] hover:bg-[#0054A6] hover:text-white disabled:opacity-35 inline-flex items-center gap-1 transition-colors motion-reduce:transition-none"
                                      >
                                        <span>Chuyển tiếp</span>
                                        <ArrowRight className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </article>
                                );
                              })
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Selected Task Detail Inspector */}
                {selectedTask && (
                  <section className="bg-white border border-slate-200 border-t-2 border-t-[#0054A6] p-5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-200 pb-4">
                      <div className="min-w-0">
                        <h2 className="font-eiu-display text-base font-bold text-[#133F68]">
                          {selectedTask.title}
                        </h2>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                          <span className="font-eiu-serif font-bold bg-[#133F68] text-white px-2 py-0.5">
                            {selectedTask.code}
                          </span>
                          <span>
                            Phụ trách: {selectedTask.assigneeName} ({selectedTask.assigneeUnit})
                          </span>
                          <span>• Hạn: {selectedTask.dueDateLabel}</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        {TASK_STATUS_ORDER.map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => store.moveTaskStatus(selectedTask.id, st)}
                            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors motion-reduce:transition-none ${
                              selectedTask.status === st
                                ? 'bg-[#02294E] text-white'
                                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {TASK_STATUS_META[st].shortLabel}
                          </button>
                        ))}
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 mt-3 leading-relaxed">
                      {selectedTask.description}
                    </p>

                    <div className="mt-4">
                      <h3 className="font-eiu-display text-xs font-bold uppercase tracking-wide text-[#133F68] mb-2">
                        Danh mục đầu việc cần hoàn thành
                      </h3>
                      <ul className="divide-y divide-slate-200 border border-slate-200">
                        {selectedTask.checklist.map((ck) => (
                          <li key={ck.id}>
                            <button
                              type="button"
                              onClick={() =>
                                store.toggleTaskChecklistItem(selectedTask.id, ck.id)
                              }
                              className="w-full text-left px-3.5 py-2.5 flex items-center gap-2.5 hover:bg-[#F8FAFC] text-xs"
                            >
                              {ck.done ? (
                                <CheckSquare className="w-4 h-4 text-[#51803A] shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-400 shrink-0" />
                              )}
                              <span
                                className={
                                  ck.done
                                    ? 'line-through text-slate-500'
                                    : 'text-slate-900 font-medium'
                                }
                              >
                                {ck.label}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <MentionCommentThread
                      comments={selectedTask.comments}
                      mentionTargets={store.mentionTargets}
                      onSubmit={(content, mentions) =>
                        store.addTaskComment(selectedTask.id, content, mentions)
                      }
                      placeholder="Cập nhật tiến độ tác vụ hoặc @tag cán bộ phối hợp..."
                    />
                  </section>
                )}
              </div>
            )}

            {/* ==============================================================
                MODULE 6: HỘI HỌP VÀ BKT (PAPERLESS MEETINGS + BKT OVERSIGHT)
            ============================================================== */}
            {activeNav === 'meetings' && (
              <div className="space-y-5">
                {/* BKT Oversight Register */}
                <section
                  aria-label="Chỉ số giám sát Ban Kiểm tra"
                  className="bg-white border border-slate-200 border-t-2 border-t-[#C10230] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
                >
                  <div className="p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">
                        Giám sát SLA 07 ngày GCN
                      </span>
                      <span className="font-eiu-serif text-xl font-bold text-[#51803A] tabular-nums">
                        {bktMetrics.gcnOnTrack}/{bktMetrics.gcnTotal}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">
                      100% đúng hạn QĐ 28/QĐ-HSV (Phụ lục 1 MSSV tăng dần)
                    </p>
                  </div>

                  <div className="p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">
                        Vòng trình duyệt BGH
                      </span>
                      <span className="font-eiu-serif text-xl font-bold text-[#133F68] tabular-nums">
                        {bktMetrics.approvedPlans} / {store.plans.length}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#9E0024] font-semibold mt-1">
                      {bktMetrics.bghRevisionCount} kế hoạch đang bổ sung theo góp ý BGH
                    </p>
                  </div>

                  <div className="p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">
                        Tiếp nhận Thông báo chỉ đạo
                      </span>
                      <span className="font-eiu-serif text-xl font-bold text-[#0054A6] tabular-nums">
                        {bktMetrics.readPct}%
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">
                      Xác nhận Read-Receipt toàn bộ hệ thống BCH và cơ sở
                    </p>
                  </div>

                  <div className="p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">
                        Thi đua 25 Chi hội và 30 CLB
                      </span>
                      <span className="font-eiu-serif text-xl font-bold text-[#A68556] tabular-nums">
                        85%
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">
                      21/25 Chi hội SV5T • 26/30 CLB nộp lịch phòng tháng 12
                    </p>
                  </div>
                </section>

                {/* Paperless Meetings 2-Column Split */}
                <div className="grid grid-cols-1 xl:grid-cols-12 border border-slate-200 bg-white min-h-[560px]">
                  {/* Left Meetings List */}
                  <div className="xl:col-span-5 border-b xl:border-b-0 xl:border-r border-slate-200 divide-y divide-slate-200">
                    {store.meetings.map((mtg) => {
                      const isSel = selectedMeeting?.id === mtg.id;
                      const checkedIn = mtg.checkedInPersonaIds.includes(
                        store.activePersona.id
                      );
                      return (
                        <button
                          key={mtg.id}
                          type="button"
                          onClick={() => setSelectedMeetingId(mtg.id)}
                          className={`w-full text-left p-4 transition-colors motion-reduce:transition-none ${
                            isSel
                              ? 'bg-[#EEF4FB] border-t-2 border-t-[#0054A6]'
                              : 'bg-white hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <h3 className="font-eiu-display text-xs sm:text-[13px] font-bold text-[#133F68] leading-snug">
                            {mtg.title}
                          </h3>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="font-eiu-serif font-bold bg-[#133F68] text-white px-2 py-0.5">
                              {mtg.code}
                            </span>
                            <span
                              className={`font-semibold px-2 py-0.5 rounded-full ${
                                mtg.status === 'ongoing'
                                  ? 'bg-[#51803A] text-white'
                                  : mtg.status === 'upcoming'
                                    ? 'bg-[#0054A6]/12 text-[#0054A6]'
                                    : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {mtg.status === 'ongoing'
                                ? 'Đang diễn ra'
                                : mtg.status === 'upcoming'
                                  ? 'Sắp diễn ra'
                                  : 'Đã kết thúc'}
                            </span>
                            {checkedIn && (
                              <span className="font-semibold px-2 py-0.5 rounded-full bg-[#51803A]/15 text-[#2E521D]">
                                Đã điểm danh
                              </span>
                            )}
                          </div>
                          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600">
                            <span className="font-eiu-serif font-bold tabular-nums">
                              {mtg.dateLabel} • {mtg.startTime}–{mtg.endTime}
                            </span>
                            <span className="tabular-nums">
                              {mtg.checkedInCount}/{mtg.attendeeCount} đại biểu
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Right Live Meeting Inspector */}
                  <div className="xl:col-span-7 p-5 sm:p-6 bg-white">
                    {!selectedMeeting ? (
                      <div className="py-16 text-center text-xs text-slate-600">
                        Chọn một phiên họp không giấy ở bên trái.
                      </div>
                    ) : (
                      <div className="space-y-5">
                        {/* Meeting Header */}
                        <div className="border-b border-slate-200 pb-4">
                          <h2 className="font-eiu-display text-base sm:text-lg font-extrabold text-[#133F68] leading-snug">
                            {selectedMeeting.title}
                          </h2>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-eiu-serif font-bold bg-[#02294E] text-[#FCB900] px-2.5 py-0.5">
                              {selectedMeeting.code}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#EAE3D2] text-[#133F68] font-bold text-[11px]">
                              {selectedMeeting.meetingTypeLabel}
                            </span>
                            <span className="font-eiu-serif font-bold text-slate-700 tabular-nums">
                              {selectedMeeting.dateLabel} • {selectedMeeting.startTime}–
                              {selectedMeeting.endTime}
                            </span>
                          </div>
                          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-[#FAFBFD] border border-slate-200 p-3 text-xs">
                            <div>
                              <span className="text-[11px] text-slate-600 block">
                                Địa điểm phòng EIU
                              </span>
                              <span className="font-semibold text-slate-900">
                                {selectedMeeting.location}
                              </span>
                            </div>
                            <div>
                              <span className="text-[11px] text-slate-600 block">
                                Chủ tọa phiên họp
                              </span>
                              <span className="font-semibold text-[#133F68]">
                                {selectedMeeting.chairName}
                              </span>
                            </div>
                            <div>
                              <span className="text-[11px] text-slate-600 block">
                                Thư ký ghi biên bản
                              </span>
                              <span className="font-semibold text-slate-900">
                                {selectedMeeting.secretaryName}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* QR Check-in Bar */}
                        {(() => {
                          const hasCheckedIn =
                            selectedMeeting.checkedInPersonaIds.includes(
                              store.activePersona.id
                            );
                          const attendPct =
                            selectedMeeting.attendeeCount > 0
                              ? Math.round(
                                  (selectedMeeting.checkedInCount /
                                    selectedMeeting.attendeeCount) *
                                    100
                                )
                              : 0;
                          return (
                            <div className="bg-[#F7F9FC] border border-slate-200 border-t-2 border-t-[#51803A] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex-1 min-w-0">
                                <h3 className="font-eiu-display text-xs font-bold uppercase text-[#133F68]">
                                  Điểm danh QR phiên họp không giấy
                                </h3>
                                <div className="mt-2 flex items-center gap-3">
                                  <div className="flex-1 h-2 bg-slate-200 overflow-hidden">
                                    <div
                                      className="h-full bg-[#51803A]"
                                      style={{ width: `${attendPct}%` }}
                                    />
                                  </div>
                                  <span className="font-eiu-serif text-xs font-bold text-[#133F68] tabular-nums shrink-0">
                                    {selectedMeeting.checkedInCount}/
                                    {selectedMeeting.attendeeCount} đại biểu ({attendPct}%)
                                  </span>
                                </div>
                              </div>

                              <button
                                type="button"
                                disabled={hasCheckedIn}
                                onClick={() =>
                                  store.checkInMeeting(selectedMeeting.id)
                                }
                                className={`inline-flex items-center justify-center gap-2 rounded px-4 py-2 text-xs font-eiu-display font-bold min-h-[40px] shrink-0 transition-colors motion-reduce:transition-none ${
                                  hasCheckedIn
                                    ? 'bg-[#51803A]/15 text-[#2E521D] border border-[#51803A]/40 cursor-default'
                                    : 'bg-[#51803A] text-white hover:bg-[#3E642B]'
                                }`}
                              >
                                <QrCode className="w-4 h-4" />
                                <span>
                                  {hasCheckedIn
                                    ? 'Đã điểm danh QR'
                                    : 'Quét điểm danh QR ngay'}
                                </span>
                              </button>
                            </div>
                          );
                        })()}

                        {/* Agenda & Paperless Documents */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="border border-slate-200 p-4">
                            <h3 className="font-eiu-display text-xs font-bold uppercase tracking-wide text-[#133F68] mb-2">
                              Chương trình nghị sự
                            </h3>
                            <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-700 leading-relaxed">
                              {selectedMeeting.agenda.map((ag) => (
                                <li key={ag}>{ag}</li>
                              ))}
                            </ol>
                          </div>

                          <div className="border border-slate-200 p-4">
                            <h3 className="font-eiu-display text-xs font-bold uppercase tracking-wide text-[#133F68] mb-2">
                              Văn kiện số hóa ({selectedMeeting.documents.length})
                            </h3>
                            <ul className="divide-y divide-slate-200">
                              {selectedMeeting.documents.map((doc) => (
                                <li key={doc.id} className="py-2 first:pt-0 last:pb-0">
                                  <p className="text-xs font-semibold text-slate-900">
                                    {doc.title}
                                  </p>
                                  <p className="font-eiu-serif text-[11px] text-[#0054A6] mt-0.5">
                                    {doc.code} • {doc.size}
                                  </p>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {/* Live Resolution Voting */}
                        <div>
                          <h3 className="font-eiu-display text-xs font-bold uppercase tracking-wide text-[#133F68] mb-2.5">
                            Biểu quyết Nghị quyết trực tuyến
                          </h3>
                          <div className="space-y-3">
                            {selectedMeeting.resolutions.map((res) => {
                              const myVote =
                                res.votedByPersona[store.activePersona.id];
                              const totalVotes =
                                res.agreeCount +
                                res.disagreeCount +
                                res.abstainCount;
                              const agreePct =
                                totalVotes > 0
                                  ? Math.round((res.agreeCount / totalVotes) * 100)
                                  : 0;

                              return (
                                <div
                                  key={res.id}
                                  className="border border-slate-200 bg-[#FAFBFD] p-4 space-y-3"
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <p className="text-xs font-bold text-[#133F68] leading-snug">
                                      {res.title}
                                    </p>
                                    <span className="font-eiu-serif text-xs font-bold text-[#51803A] tabular-nums shrink-0">
                                      {agreePct}% tán thành
                                    </span>
                                  </div>

                                  <div className="h-1.5 bg-slate-200 overflow-hidden flex">
                                    {totalVotes > 0 && (
                                      <>
                                        <div
                                          className="h-full bg-[#51803A]"
                                          style={{
                                            width: `${
                                              (res.agreeCount / totalVotes) * 100
                                            }%`,
                                          }}
                                        />
                                        <div
                                          className="h-full bg-[#C10230]"
                                          style={{
                                            width: `${
                                              (res.disagreeCount / totalVotes) * 100
                                            }%`,
                                          }}
                                        />
                                        <div
                                          className="h-full bg-[#A68556]"
                                          style={{
                                            width: `${
                                              (res.abstainCount / totalVotes) * 100
                                            }%`,
                                          }}
                                        />
                                      </>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          store.voteMeetingResolution(
                                            selectedMeeting.id,
                                            res.id,
                                            'agree'
                                          )
                                        }
                                        className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold min-h-[34px] border transition-colors motion-reduce:transition-none ${
                                          myVote === 'agree'
                                            ? 'bg-[#51803A] text-white border-[#51803A]'
                                            : 'bg-white text-[#2E521D] border-[#51803A]/40 hover:bg-[#51803A]/10'
                                        }`}
                                      >
                                        <ThumbsUp className="w-3.5 h-3.5" />
                                        <span>Tán thành ({res.agreeCount})</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          store.voteMeetingResolution(
                                            selectedMeeting.id,
                                            res.id,
                                            'disagree'
                                          )
                                        }
                                        className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold min-h-[34px] border transition-colors motion-reduce:transition-none ${
                                          myVote === 'disagree'
                                            ? 'bg-[#C10230] text-white border-[#C10230]'
                                            : 'bg-white text-[#9E0024] border-[#C10230]/40 hover:bg-[#C10230]/10'
                                        }`}
                                      >
                                        <ThumbsDown className="w-3.5 h-3.5" />
                                        <span>Không tán thành ({res.disagreeCount})</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          store.voteMeetingResolution(
                                            selectedMeeting.id,
                                            res.id,
                                            'abstain'
                                          )
                                        }
                                        className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold min-h-[34px] border transition-colors motion-reduce:transition-none ${
                                          myVote === 'abstain'
                                            ? 'bg-[#A68556] text-white border-[#A68556]'
                                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                        }`}
                                      >
                                        <MinusCircle className="w-3.5 h-3.5" />
                                        <span>Ý kiến khác ({res.abstainCount})</span>
                                      </button>
                                    </div>
                                    <span className="font-eiu-serif text-[11px] text-slate-600 tabular-nums">
                                      Tổng {totalVotes} phiếu
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* ====================================================================
          GLOBAL SLIDE-OVER ROOM BOOKING DRAWER (+ Đặt 08 phòng EIU)
      ==================================================================== */}
      <RoomBookingDrawer
        open={roomDrawerOpen}
        onClose={() => setRoomDrawerOpen(false)}
        store={store}
        onBooked={(ticketId) => {
          setSelectedTicketId(ticketId);
          setTicketTypeFilter('room_booking');
          setTicketStatusFilter('all');
          setActiveNav('tickets');
        }}
      />
    </div>
  );
}
