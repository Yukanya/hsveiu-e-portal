'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Building2,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Command,
  CornerDownLeft,
  Download,
  FileCheck2,
  FileText,
  FolderOpen,
  Inbox,
  ListChecks,
  MapPin,
  Megaphone,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Square,
  Ticket,
  Users,
  Vote,
  X,
} from 'lucide-react';
import {
  ALL_CALENDAR_CATEGORIES,
  CALENDAR_CATEGORY_META,
  EIU_BOOKABLE_ROOMS,
  PLAN_STAGE_META,
  PLAN_STAGE_ORDER,
  PROTO_MENTION_TARGETS,
  PROTO_TODAY,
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
  type ProtoAnnouncement,
  type ProtoCalendarItem,
  type ProtoComment,
  type ProtoEofficeStore,
  type ProtoMeeting,
  type ProtoPersona,
  type ProtoPlan,
  type ProtoTask,
  type ProtoTicket,
  type TaskStatus,
  type TicketStatus,
  type TicketType,
} from './proto-data';

// ============================================================================
// VARIANT 3: INBOX FIRST
// Calm Focused Personal Triage Stream + Persistent Visual Calendar Visualizer
// + Working Cmd+K Command Palette + Formal Academic Document Sheet
// ============================================================================

type MainView = 'focus' | 'calendar' | 'directory';
type TriageFilter = 'all' | 'approvals' | 'tasks' | 'rooms_tickets' | 'meetings';
type DirectoryTab = 'plans' | 'tickets' | 'tasks' | 'meetings';
type CalendarDisplayMode = 'month' | 'week' | 'agenda';

type SheetTarget =
  | { kind: 'plan'; id: string }
  | { kind: 'ticket'; id: string }
  | { kind: 'task'; id: string }
  | { kind: 'announcement'; id: string }
  | { kind: 'meeting'; id: string; focusSection?: 'resolutions' }
  | { kind: 'calendar'; id: string };

interface TriageItem {
  key: string;
  kind: 'plan' | 'ticket' | 'announcement' | 'task' | 'meeting';
  id: string;
  code: string;
  title: string;
  subtitle: string;
  dateIso?: string;
  dateLabel?: string;
  roomCode?: EiuRoomCode;
  isMyTurn: boolean;
  isUrgent: boolean;
  urgencyScore: number;
  matchesPersona: boolean;
  categories: TriageFilter[];
  plan?: ProtoPlan;
  ticket?: ProtoTicket;
  announcement?: ProtoAnnouncement;
  task?: ProtoTask;
  meeting?: ProtoMeeting;
}

const DEC_2026_WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

// December 2026 starts on Tuesday (2026-12-01 is Tuesday -> offset 1 from Monday)
const DEC_2026_CALENDAR_CELLS: Array<{ iso: string | null; day: number | null }> = [
  { iso: null, day: null },
  ...Array.from({ length: 31 }, (_, i) => {
    const day = i + 1;
    return {
      iso: `2026-12-${String(day).padStart(2, '0')}`,
      day,
    };
  }),
  { iso: null, day: null },
  { iso: null, day: null },
  { iso: null, day: null },
];

const WEEK_WINDOW_1 = [
  { iso: '2026-12-05', weekday: 'T7', dayNum: '05' },
  { iso: '2026-12-06', weekday: 'CN', dayNum: '06' },
  { iso: '2026-12-07', weekday: 'T2', dayNum: '07' },
  { iso: '2026-12-08', weekday: 'T3', dayNum: '08' },
  { iso: '2026-12-09', weekday: 'T4', dayNum: '09' },
  { iso: '2026-12-10', weekday: 'T5', dayNum: '10' },
  { iso: '2026-12-11', weekday: 'T6', dayNum: '11' },
];

const WEEK_WINDOW_2 = [
  { iso: '2026-12-12', weekday: 'T7', dayNum: '12' },
  { iso: '2026-12-13', weekday: 'CN', dayNum: '13' },
  { iso: '2026-12-14', weekday: 'T2', dayNum: '14' },
  { iso: '2026-12-15', weekday: 'T3', dayNum: '15' },
  { iso: '2026-12-16', weekday: 'T4', dayNum: '16' },
  { iso: '2026-12-17', weekday: 'T5', dayNum: '17' },
  { iso: '2026-12-18', weekday: 'T6', dayNum: '18' },
];

function cleanDisplayText(input: string): string {
  return input.replace(/\s*—\s*/g, ' – ').replace(/&/g, 'và');
}

function formatDateDot(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

function getWeekdayLabelVi(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return '';
  const names = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  return names[parsed.getDay()] ?? '';
}

function getActiveTagSet(
  persona: ProtoPersona,
  activePositionId: string,
  includeAllMyRoles: boolean
): Set<string> {
  if (includeAllMyRoles) {
    return new Set([...persona.tags, ...persona.positions.flatMap((p) => p.tags)]);
  }
  const pos = persona.positions.find((p) => p.id === activePositionId) ?? persona.positions[0];
  return new Set(pos ? pos.tags : persona.tags);
}

function isPlanTurnForPersona(plan: ProtoPlan, tags: Set<string>): boolean {
  switch (plan.stage) {
    case 'bgh_revision_needed':
      return tags.has('BTK') || tags.has('BAN_TGPT_PT') || tags.has('VP_206') || tags.has('CUM_CLB');
    case 'btk_review':
      return tags.has('BTK') || tags.has('TRUONG');
    case 'submitted_to_bgh':
      return tags.has('BTK') || tags.has('VP_206') || tags.has('TRUONG');
    case 'office_format_review':
      return tags.has('VP_206');
    case 'cluster_dept_review':
      return tags.has('BAN_TCXDH') || tags.has('BAN_TGPT_PT') || tags.has('CUM_CIT');
    case 'unit_submitted':
      return tags.has('CUM_CIT') || tags.has('BAN_TCXDH') || tags.has('CH_25CNTT01') || tags.has('CLB_IT');
    case 'approved':
      return false;
  }
}

function isTicketTurnForPersona(ticket: ProtoTicket, personaId: string, tags: Set<string>): boolean {
  if (ticket.status === 'approved') return false;
  if (ticket.status === 'returned') return ticket.requesterId === personaId;
  if (ticket.status === 'pending_approval') {
    if (ticket.type === 'room_booking' || ticket.type === 'office_admin') {
      return tags.has('VP_206') || tags.has('BTK');
    }
    if (ticket.type === 'org_personnel') {
      return tags.has('BAN_TCXDH') || tags.has('BTK');
    }
    return tags.has('BTK') || tags.has('TRUONG');
  }
  if (ticket.type === 'room_booking' || ticket.type === 'office_admin' || ticket.type === 'gcn_issue') {
    return tags.has('VP_206');
  }
  if (ticket.type === 'event_publish' || ticket.type === 'media_request') {
    return tags.has('BAN_TGPT_PT') || tags.has('BTK');
  }
  return ticket.audienceTags.some((t) => tags.has(t));
}

function getNextTaskStatus(current: TaskStatus): TaskStatus {
  const order: TaskStatus[] = ['todo', 'in_progress', 'review', 'done'];
  const idx = order.indexOf(current);
  if (idx < 0 || idx === order.length - 1) return 'done';
  return order[idx + 1];
}

function getToneClasses(tone: 'navy' | 'blue' | 'amber' | 'crimson' | 'green' | 'slate'): string {
  switch (tone) {
    case 'crimson':
      return 'bg-[#C10230]/10 text-[#9E0024] border border-[#C10230]/25';
    case 'amber':
      return 'bg-[#FCB900]/20 text-[#7A4500] border border-[#FCB900]/45';
    case 'green':
      return 'bg-[#51803A]/12 text-[#2E521D] border border-[#51803A]/30';
    case 'blue':
      return 'bg-[#0054A6]/10 text-[#0054A6] border border-[#0054A6]/25';
    case 'navy':
      return 'bg-[#133F68]/10 text-[#133F68] border border-[#133F68]/25';
    default:
      return 'bg-slate-100 text-slate-700 border border-slate-200';
  }
}

// ============================================================================
// CONTEXTUAL @TAG COMMENT COMPOSER & THREAD
// ============================================================================

function ContextualCommentThread({
  comments,
  onSubmit,
  placeholder,
}: {
  comments: ProtoComment[];
  onSubmit: (content: string) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState('');

  const handleInsertMention = (handle: string) => {
    setDraft((prev) => {
      const trimmed = prev.trimEnd();
      return trimmed ? `${trimmed} ${handle} ` : `${handle} `;
    });
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSubmit(draft.trim());
    setDraft('');
  };

  return (
    <section className="border-t border-slate-200 pt-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h3 className="font-eiu-display text-sm font-bold text-[#133F68] flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#0054A6]" />
          <span>Trao đổi ngữ cảnh và @tag cán bộ</span>
        </h3>
        <span className="font-eiu-serif text-xs font-semibold text-slate-600 tabular-nums">
          {comments.length} ý kiến
        </span>
      </div>

      {comments.length === 0 ? (
        <p className="text-xs text-slate-600 bg-[#F7F6F2] border border-slate-200/80 px-4 py-3 mb-4">
          Chưa có trao đổi nội bộ nào trên hồ sơ này. Dùng thẻ @tag bên dưới để gọi đúng đầu mối phối hợp.
        </p>
      ) : (
        <div className="divide-y divide-slate-200/80 border border-slate-200/80 bg-[#FAF9F6] mb-4">
          {comments.map((cmt) => (
            <div key={cmt.id} className="px-4 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-xs font-semibold text-[#02294E]">{cmt.authorName}</span>
                  <span className="text-[11px] text-slate-600">{cleanDisplayText(cmt.authorRole)}</span>
                </div>
                <span className="font-eiu-serif text-xs text-slate-600 tabular-nums">{cmt.createdAt}</span>
              </div>
              <p className="text-[13px] leading-relaxed text-slate-800 whitespace-pre-line">
                {cleanDisplayText(cmt.content)}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium text-slate-600 mr-1">Gắn thẻ nhanh:</span>
        {PROTO_MENTION_TARGETS.map((target) => (
          <button
            key={target.handle}
            type="button"
            onClick={() => handleInsertMention(target.handle)}
            title={target.label}
            className="rounded-full px-2.5 py-1 text-[11px] font-medium text-[#133F68] bg-[#EAE3D2]/50 hover:bg-[#EAE3D2] border border-[#A68556]/30 transition-colors motion-reduce:transition-none"
          >
            {target.handle}
          </button>
        ))}
      </div>

      <form onSubmit={handleSend} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          className="flex-1 rounded border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-500 focus:border-[#0054A6] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          className="portal-press inline-flex items-center justify-center gap-1.5 rounded px-4 py-2 min-h-[38px] text-xs font-semibold text-white bg-[#133F68] hover:bg-[#02294E] disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Gửi trao đổi</span>
        </button>
      </form>
    </section>
  );
}

// ============================================================================
// MAIN COMPONENT: VARIANT INBOX FIRST
// ============================================================================

export function VariantInboxFirst({ store }: { store: ProtoEofficeStore }) {
  const [mainView, setMainView] = useState<MainView>('focus');
  const [triageFilter, setTriageFilter] = useState<TriageFilter>('all');
  const [onlyMyRoleStream, setOnlyMyRoleStream] = useState<boolean>(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [filterStreamBySelectedDate, setFilterStreamBySelectedDate] = useState<boolean>(false);
  const [railCalendarMode, setRailCalendarMode] = useState<'week' | 'month'>('week');
  const [railWeekPage, setRailWeekPage] = useState<0 | 1>(0);
  const [fullCalendarMode, setFullCalendarMode] = useState<CalendarDisplayMode>('month');
  const [directoryTab, setDirectoryTab] = useState<DirectoryTab>('plans');
  const [dirPlanStageFilter, setDirPlanStageFilter] = useState<PlanStage | 'all'>('all');
  const [dirTicketTypeFilter, setDirTicketTypeFilter] = useState<TicketType | 'all'>('all');

  // Keyboard navigation state for Personal Triage Stream
  const [focusedTriageIdx, setFocusedTriageIdx] = useState<number>(0);
  const triageRowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Role switcher popover
  const [roleMenuOpen, setRoleMenuOpen] = useState<boolean>(false);

  // Inline quick BGH feedback composer inside triage list
  const [inlineBghPlanId, setInlineBghPlanId] = useState<string | null>(null);
  const [inlineBghText, setInlineBghText] = useState<string>('');

  // Inline quick personal calendar note form in Calendar Rail
  const [noteComposerOpen, setNoteComposerOpen] = useState<boolean>(false);
  const [noteTitle, setNoteTitle] = useState<string>('');
  const [noteDate, setNoteDate] = useState<string>(PROTO_TODAY);
  const [noteStart, setNoteStart] = useState<string>('18:00');
  const [noteEnd, setNoteEnd] = useState<string>('19:00');
  const [noteLocation, setNoteLocation] = useState<string>('');

  // Formal Academic Document Sheet state
  const [activeSheet, setActiveSheet] = useState<SheetTarget | null>(null);
  const [sheetActionNote, setSheetActionNote] = useState<string>('');

  // Cmd+K Command Palette state
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);
  const [paletteQuery, setPaletteQuery] = useState<string>('');
  const [paletteIdx, setPaletteIdx] = useState<number>(0);
  const paletteInputRef = useRef<HTMLInputElement | null>(null);

  // Room Booking Modal state (08 EIU rooms + live detectRoomConflict)
  const [roomModalOpen, setRoomModalOpen] = useState<boolean>(false);
  const [bookRoomCode, setBookRoomCode] = useState<EiuRoomCode>('B3.102');
  const [bookDate, setBookDate] = useState<string>('2026-12-09');
  const [bookStart, setBookStart] = useState<string>('08:30');
  const [bookEnd, setBookEnd] = useState<string>('11:00');
  const [bookAttendees, setBookAttendees] = useState<number>(80);
  const [bookPurpose, setBookPurpose] = useState<string>('');
  const [bookPlanCode, setBookPlanCode] = useState<string>('');
  const [bookError, setBookError] = useState<string | null>(null);

  const activeTags = useMemo(
    () => getActiveTagSet(store.activePersona, store.activePositionId, store.includeAllMyRoles),
    [store.activePersona, store.activePositionId, store.includeAllMyRoles]
  );

  // Build unified Personal Triage Stream items
  const allTriageItems = useMemo<TriageItem[]>(() => {
    const list: TriageItem[] = [];

    // 1. Plans (prioritize non-approved, especially BGH revision & my turn)
    for (const plan of store.plans) {
      if (plan.stage === 'approved') continue;
      const myTurn = isPlanTurnForPersona(plan, activeTags);
      const matchesPersona =
        myTurn || plan.audienceTags.some((tag) => activeTags.has(tag));
      const isBghLoop = plan.stage === 'bgh_revision_needed';
      const urgencyScore =
        (myTurn ? 40 : 0) +
        (isBghLoop ? 35 : 0) +
        (plan.stage === 'btk_review' || plan.stage === 'office_format_review' ? 18 : 10);

      list.push({
        key: `plan:${plan.id}`,
        kind: 'plan',
        id: plan.id,
        code: plan.planCode,
        title: cleanDisplayText(plan.title),
        subtitle: `${cleanDisplayText(plan.submittingUnit)} · ${PLAN_STAGE_META[plan.stage].shortLabel}`,
        dateIso: plan.eventDate,
        dateLabel: plan.eventDateLabel,
        roomCode: plan.roomCode,
        isMyTurn: myTurn,
        isUrgent: isBghLoop,
        urgencyScore,
        matchesPersona,
        categories: ['all', 'approvals'],
        plan,
      });
    }

    // 2. Tickets (non-approved)
    for (const ticket of store.tickets) {
      if (ticket.status === 'approved') continue;
      const myTurn = isTicketTurnForPersona(ticket, store.activePersona.id, activeTags);
      const matchesPersona =
        myTurn ||
        ticket.requesterId === store.activePersona.id ||
        ticket.audienceTags.some((tag) => activeTags.has(tag));
      const isUrgent = ticket.priority === 'urgent' || ticket.status === 'returned';
      const cats: TriageFilter[] = ['all', 'rooms_tickets'];
      if (ticket.status === 'pending_approval' || ticket.status === 'in_processing') {
        cats.push('approvals');
      }
      const urgencyScore =
        (myTurn ? 38 : 0) +
        (ticket.priority === 'urgent' ? 30 : ticket.priority === 'high' ? 16 : 8) +
        (ticket.status === 'pending_approval' ? 10 : 0);

      list.push({
        key: `ticket:${ticket.id}`,
        kind: 'ticket',
        id: ticket.id,
        code: ticket.ticketCode,
        title: cleanDisplayText(ticket.title),
        subtitle: `${TICKET_TYPE_META[ticket.type].shortLabel} · ${cleanDisplayText(ticket.slaLabel)}`,
        dateIso: ticket.roomBooking?.date,
        dateLabel: ticket.roomBooking ? formatIsoDateVi(ticket.roomBooking.date) : undefined,
        roomCode: ticket.roomBooking?.roomCode,
        isMyTurn: myTurn,
        isUrgent,
        urgencyScore,
        matchesPersona,
        categories: cats,
        ticket,
      });
    }

    // 3. Announcements needing read confirmation (show unread prominently, keep read lower)
    for (const ann of store.announcements) {
      const hasRead = ann.readByIds.includes(store.activePersona.id);
      const matchesPersona = ann.audienceTags.some((tag) => activeTags.has(tag));
      if (hasRead) continue;
      const urgencyScore = (ann.priority === 'urgent' ? 32 : 14) + (matchesPersona ? 20 : 0);
      list.push({
        key: `announcement:${ann.id}`,
        kind: 'announcement',
        id: ann.id,
        code: ann.docCode,
        title: cleanDisplayText(ann.title),
        subtitle: `Thông báo chỉ đạo từ ${ann.issuerUnit} · Chưa xác nhận đã nắm`,
        dateIso: PROTO_TODAY,
        dateLabel: ann.publishedAt.split(' ')[0],
        isMyTurn: matchesPersona,
        isUrgent: ann.priority === 'urgent',
        urgencyScore,
        matchesPersona,
        categories: ['all', 'tasks'],
        announcement: ann,
      });
    }

    // 4. Active Tasks & Broadcast Tasks
    for (const task of store.tasks) {
      if (task.status === 'done') continue;
      const isAssignee = task.assigneeId === store.activePersona.id;
      const matchesPersona =
        isAssignee || task.audienceTags.some((tag) => activeTags.has(tag));
      const isUrgent = task.priority === 'urgent' || task.dueDate <= '2026-12-06';
      const urgencyScore =
        (isAssignee ? 34 : 0) +
        (task.priority === 'urgent' ? 24 : task.priority === 'high' ? 14 : 6) +
        (task.isBroadcast ? 8 : 0);

      list.push({
        key: `task:${task.id}`,
        kind: 'task',
        id: task.id,
        code: task.code,
        title: cleanDisplayText(task.title),
        subtitle: task.isBroadcast
          ? `Giao đồng loạt ${task.broadcastTargetLabel} (${task.broadcastCompleted}/${task.broadcastTotal})`
          : `${task.assigneeName} · ${TASK_STATUS_META[task.status].label}`,
        dateIso: task.dueDate,
        dateLabel: task.dueDateLabel,
        isMyTurn: isAssignee,
        isUrgent,
        urgencyScore,
        matchesPersona,
        categories: ['all', 'tasks'],
        task,
      });
    }

    // 5. Ongoing & Upcoming Paperless Meetings
    for (const mtg of store.meetings) {
      if (mtg.status === 'concluded') continue;
      const matchesPersona = mtg.audienceTags.some((tag) => activeTags.has(tag));
      const checkedIn = mtg.checkedInPersonaIds.includes(store.activePersona.id);
      const unvotedResolutions = mtg.resolutions.filter(
        (res) => !res.votedByPersona[store.activePersona.id]
      ).length;
      const myTurn = matchesPersona && (!checkedIn || unvotedResolutions > 0 || mtg.status === 'ongoing');
      const urgencyScore =
        (mtg.status === 'ongoing' ? 36 : 12) +
        (myTurn ? 22 : 0) +
        (unvotedResolutions > 0 ? 8 : 0);

      list.push({
        key: `meeting:${mtg.id}`,
        kind: 'meeting',
        id: mtg.id,
        code: mtg.code,
        title: cleanDisplayText(mtg.title),
        subtitle: `${mtg.startTime}–${mtg.endTime} · ${mtg.location}`,
        dateIso: mtg.date,
        dateLabel: mtg.dateLabel,
        roomCode: mtg.roomCode,
        isMyTurn: myTurn,
        isUrgent: mtg.status === 'ongoing',
        urgencyScore,
        matchesPersona,
        categories: ['all', 'meetings'],
        meeting: mtg,
      });
    }

    return list.sort((a, b) => {
      if (b.urgencyScore !== a.urgencyScore) return b.urgencyScore - a.urgencyScore;
      return (a.dateIso ?? '9999').localeCompare(b.dateIso ?? '9999');
    });
  }, [store.plans, store.tickets, store.announcements, store.tasks, store.meetings, store.activePersona.id, activeTags]);

  // Visible triage stream based on pill, role scope, and optional date filter
  const visibleTriageItems = useMemo(() => {
    return allTriageItems.filter((item) => {
      if (!item.categories.includes(triageFilter)) return false;
      if (onlyMyRoleStream && !item.matchesPersona) return false;
      if (selectedDate && filterStreamBySelectedDate) {
        return item.dateIso === selectedDate;
      }
      return true;
    });
  }, [allTriageItems, triageFilter, onlyMyRoleStream, selectedDate, filterStreamBySelectedDate]);

  const clampedFocusIdx =
    visibleTriageItems.length === 0
      ? 0
      : Math.min(focusedTriageIdx, visibleTriageItems.length - 1);

  const triageCounts = useMemo(() => {
    const base = onlyMyRoleStream
      ? allTriageItems.filter((i) => i.matchesPersona)
      : allTriageItems;
    return {
      all: base.length,
      approvals: base.filter((i) => i.categories.includes('approvals')).length,
      tasks: base.filter((i) => i.categories.includes('tasks')).length,
      rooms_tickets: base.filter((i) => i.categories.includes('rooms_tickets')).length,
      meetings: base.filter((i) => i.categories.includes('meetings')).length,
    };
  }, [allTriageItems, onlyMyRoleStream]);

  // Calendar grouping by date
  const calendarByDate = useMemo(() => {
    const map: Record<string, ProtoCalendarItem[]> = {};
    for (const item of store.filteredCalendarItems) {
      if (!map[item.date]) map[item.date] = [];
      map[item.date].push(item);
    }
    return map;
  }, [store.filteredCalendarItems]);

  const railAgendaItems = useMemo(() => {
    if (selectedDate) {
      return calendarByDate[selectedDate] ?? [];
    }
    return store.filteredCalendarItems.slice(0, 7);
  }, [selectedDate, calendarByDate, store.filteredCalendarItems]);

  // Room availability map for active date (selectedDate or PROTO_TODAY)
  const roomStatusDate = selectedDate ?? PROTO_TODAY;
  const roomBookingsForDate = useMemo(() => {
    const map: Record<string, ProtoCalendarItem[]> = {};
    for (const item of store.calendarItems) {
      if (item.date === roomStatusDate && item.roomCode) {
        if (!map[item.roomCode]) map[item.roomCode] = [];
        map[item.roomCode].push(item);
      }
    }
    for (const key of Object.keys(map)) {
      map[key].sort((a, b) => a.startTime.localeCompare(b.startTime));
    }
    return map;
  }, [store.calendarItems, roomStatusDate]);

  // Live room conflict detection for Room Booking Modal
  const liveRoomConflict = useMemo(
    () =>
      detectRoomConflict(
        store.calendarItems,
        bookRoomCode,
        bookDate,
        bookStart,
        bookEnd
      ),
    [store.calendarItems, bookRoomCode, bookDate, bookStart, bookEnd]
  );

  const selectedRoomMeta = useMemo(() => getRoomByCode(bookRoomCode), [bookRoomCode]);

  const existingBookingsForModalRoom = useMemo(
    () =>
      store.calendarItems
        .filter((item) => item.roomCode === bookRoomCode && item.date === bookDate)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [store.calendarItems, bookRoomCode, bookDate]
  );

  // Open helpers
  const openRoomModal = useCallback(
    (prefillRoom?: EiuRoomCode, prefillDate?: string) => {
      if (prefillRoom) setBookRoomCode(prefillRoom);
      if (prefillDate) {
        setBookDate(prefillDate);
      } else if (selectedDate) {
        setBookDate(selectedDate);
      }
      setBookError(null);
      setRoomModalOpen(true);
    },
    [selectedDate]
  );

  const openNoteComposer = useCallback(
    (prefillDate?: string) => {
      setNoteDate(prefillDate ?? selectedDate ?? PROTO_TODAY);
      setNoteComposerOpen(true);
      setMainView('focus');
    },
    [selectedDate]
  );

  const openCalendarItemSheet = useCallback((calItem: ProtoCalendarItem) => {
    setSheetActionNote('');
    if (calItem.linkedEntityType === 'plan' && calItem.linkedEntityId) {
      setActiveSheet({ kind: 'plan', id: calItem.linkedEntityId });
      return;
    }
    if (calItem.linkedEntityType === 'ticket' && calItem.linkedEntityId) {
      setActiveSheet({ kind: 'ticket', id: calItem.linkedEntityId });
      return;
    }
    if (calItem.linkedEntityType === 'task' && calItem.linkedEntityId) {
      setActiveSheet({ kind: 'task', id: calItem.linkedEntityId });
      return;
    }
    if (calItem.linkedEntityType === 'meeting' && calItem.linkedEntityId) {
      setActiveSheet({ kind: 'meeting', id: calItem.linkedEntityId });
      return;
    }
    setActiveSheet({ kind: 'calendar', id: calItem.id });
  }, []);

  const openTriageItemSheet = useCallback((item: TriageItem, focusSection?: 'resolutions') => {
    setSheetActionNote('');
    if (item.kind === 'meeting') {
      setActiveSheet({ kind: 'meeting', id: item.id, focusSection });
      return;
    }
    setActiveSheet({ kind: item.kind, id: item.id });
  }, []);

  // Command Palette searchable actions & records
  interface PaletteEntry {
    id: string;
    group: string;
    label: string;
    meta: string;
    icon: 'action' | 'plan' | 'ticket' | 'room' | 'task' | 'meeting' | 'persona';
    onSelect: () => void;
  }

  const paletteEntries = useMemo<PaletteEntry[]>(() => {
    const q = paletteQuery.trim().toLowerCase();
    const matches = (haystack: string) =>
      !q || haystack.toLowerCase().includes(q);

    const entries: PaletteEntry[] = [];

    const quickActions: PaletteEntry[] = [
      {
        id: 'act-book-room',
        group: 'Lệnh nhanh',
        label: '+ Đặt 08 phòng và không gian EIU',
        meta: 'Kiểm tra trùng lịch trực tiếp',
        icon: 'action',
        onSelect: () => {
          setPaletteOpen(false);
          openRoomModal();
        },
      },
      {
        id: 'act-add-note',
        group: 'Lệnh nhanh',
        label: '+ Ghi chú cá nhân vào Lịch Công tác',
        meta: 'Thêm mốc riêng tư vào lịch',
        icon: 'action',
        onSelect: () => {
          setPaletteOpen(false);
          openNoteComposer();
        },
      },
      {
        id: 'act-view-focus',
        group: 'Lệnh nhanh',
        label: 'Chuyển góc nhìn: Tập trung hôm nay',
        meta: 'Luồng tác vụ và Lịch trực quan',
        icon: 'action',
        onSelect: () => {
          setPaletteOpen(false);
          setMainView('focus');
        },
      },
      {
        id: 'act-view-cal',
        group: 'Lệnh nhanh',
        label: 'Chuyển góc nhìn: Lịch Công tác toàn trang',
        meta: 'Tháng / Tuần / Agenda theo Tag',
        icon: 'action',
        onSelect: () => {
          setPaletteOpen(false);
          setMainView('calendar');
        },
      },
      {
        id: 'act-view-dir',
        group: 'Lệnh nhanh',
        label: 'Chuyển góc nhìn: Hồ sơ và Đơn vị',
        meta: 'Kế hoạch, Ticket, 25 Chi hội và 30 CLB',
        icon: 'action',
        onSelect: () => {
          setPaletteOpen(false);
          setMainView('directory');
        },
      },
    ];

    for (const act of quickActions) {
      if (matches(`${act.label} ${act.meta}`)) entries.push(act);
    }

    for (const plan of store.plans) {
      if (
        matches(`${plan.planCode} ${plan.title} ${plan.submittingUnit} ${plan.roomCode ?? ''}`)
      ) {
        entries.push({
          id: `pal-plan-${plan.id}`,
          group: 'Kế hoạch (6 bước)',
          label: `${plan.planCode} · ${cleanDisplayText(plan.title)}`,
          meta: PLAN_STAGE_META[plan.stage].shortLabel,
          icon: 'plan',
          onSelect: () => {
            setPaletteOpen(false);
            setSheetActionNote('');
            setActiveSheet({ kind: 'plan', id: plan.id });
          },
        });
      }
    }

    for (const tk of store.tickets) {
      if (
        matches(`${tk.ticketCode} ${tk.title} ${tk.requesterUnit} ${TICKET_TYPE_META[tk.type].label}`)
      ) {
        entries.push({
          id: `pal-tk-${tk.id}`,
          group: 'Ticket nghiệp vụ',
          label: `${tk.ticketCode} · ${cleanDisplayText(tk.title)}`,
          meta: TICKET_STATUS_META[tk.status].label,
          icon: 'ticket',
          onSelect: () => {
            setPaletteOpen(false);
            setSheetActionNote('');
            setActiveSheet({ kind: 'ticket', id: tk.id });
          },
        });
      }
    }

    for (const room of store.rooms) {
      if (matches(`${room.code} ${room.name} ${room.building} ${room.usage}`)) {
        entries.push({
          id: `pal-room-${room.code}`,
          group: '08 Phòng và Không gian EIU',
          label: `${room.code} · ${room.name}`,
          meta: `${room.capacityLabel} · Đặt phòng`,
          icon: 'room',
          onSelect: () => {
            setPaletteOpen(false);
            openRoomModal(room.code);
          },
        });
      }
    }

    for (const task of store.tasks) {
      if (matches(`${task.code} ${task.title} ${task.assigneeName} ${task.broadcastTargetLabel ?? ''}`)) {
        entries.push({
          id: `pal-task-${task.id}`,
          group: 'Đầu việc và Broadcast',
          label: `${task.code} · ${cleanDisplayText(task.title)}`,
          meta: `Hạn ${task.dueDateLabel} · ${TASK_STATUS_META[task.status].shortLabel}`,
          icon: 'task',
          onSelect: () => {
            setPaletteOpen(false);
            setSheetActionNote('');
            setActiveSheet({ kind: 'task', id: task.id });
          },
        });
      }
    }

    for (const mtg of store.meetings) {
      if (matches(`${mtg.code} ${mtg.title} ${mtg.location}`)) {
        entries.push({
          id: `pal-mtg-${mtg.id}`,
          group: 'Phòng họp không giấy',
          label: `${mtg.code} · ${cleanDisplayText(mtg.title)}`,
          meta: `${mtg.dateLabel} · ${mtg.startTime}`,
          icon: 'meeting',
          onSelect: () => {
            setPaletteOpen(false);
            setSheetActionNote('');
            setActiveSheet({ kind: 'meeting', id: mtg.id });
          },
        });
      }
    }

    for (const p of store.personas) {
      if (matches(`${p.fullName} ${p.summaryRole} ${p.tierLabel}`)) {
        entries.push({
          id: `pal-persona-${p.id}`,
          group: 'Chuyển vai trò cán bộ',
          label: `Chuyển sang ${p.honorificName}`,
          meta: p.summaryRole,
          icon: 'persona',
          onSelect: () => {
            setPaletteOpen(false);
            store.switchPersona(p.id);
          },
        });
      }
    }

    return entries.slice(0, 22);
  }, [
    paletteQuery,
    store,
    openRoomModal,
    openNoteComposer,
  ]);

  const clampedPaletteIdx =
    paletteEntries.length === 0 ? 0 : Math.min(paletteIdx, paletteEntries.length - 1);

  // Global keyboard handler: Cmd+K, Escape, and j / k / Enter triage navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Cmd+K or Ctrl+K toggles Command Palette
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => {
          const next = !prev;
          if (next) {
            setPaletteQuery('');
            setPaletteIdx(0);
          }
          return next;
        });
        return;
      }

      if (e.key === 'Escape') {
        if (paletteOpen) {
          setPaletteOpen(false);
          return;
        }
        if (roomModalOpen) {
          setRoomModalOpen(false);
          return;
        }
        if (activeSheet) {
          setActiveSheet(null);
          return;
        }
        if (roleMenuOpen) {
          setRoleMenuOpen(false);
          return;
        }
        if (inlineBghPlanId) {
          setInlineBghPlanId(null);
          return;
        }
        return;
      }

      // Command palette arrow/enter navigation
      if (paletteOpen) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setPaletteIdx((prev) =>
            paletteEntries.length === 0 ? 0 : (prev + 1) % paletteEntries.length
          );
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setPaletteIdx((prev) =>
            paletteEntries.length === 0
              ? 0
              : (prev - 1 + paletteEntries.length) % paletteEntries.length
          );
        } else if (e.key === 'Enter') {
          const chosen = paletteEntries[clampedPaletteIdx];
          if (chosen) {
            e.preventDefault();
            chosen.onSelect();
          }
        }
        return;
      }

      // Skip triage j/k shortcuts if user is typing or inside a modal/other view
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isTyping || roomModalOpen || activeSheet || mainView !== 'focus') return;
      if (visibleTriageItems.length === 0) return;

      if (e.key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault();
        const nextIdx = Math.min(clampedFocusIdx + 1, visibleTriageItems.length - 1);
        setFocusedTriageIdx(nextIdx);
        const nextItem = visibleTriageItems[nextIdx];
        if (nextItem) {
          triageRowRefs.current[nextItem.key]?.scrollIntoView({
            block: 'nearest',
            behavior: 'smooth',
          });
        }
      } else if (e.key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault();
        const prevIdx = Math.max(clampedFocusIdx - 1, 0);
        setFocusedTriageIdx(prevIdx);
        const prevItem = visibleTriageItems[prevIdx];
        if (prevItem) {
          triageRowRefs.current[prevItem.key]?.scrollIntoView({
            block: 'nearest',
            behavior: 'smooth',
          });
        }
      } else if (e.key === 'Enter') {
        const focused = visibleTriageItems[clampedFocusIdx];
        if (focused) {
          e.preventDefault();
          openTriageItemSheet(focused);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    paletteOpen,
    roomModalOpen,
    activeSheet,
    roleMenuOpen,
    inlineBghPlanId,
    mainView,
    visibleTriageItems,
    clampedFocusIdx,
    paletteEntries,
    clampedPaletteIdx,
    openTriageItemSheet,
  ]);

  // Focus search input when palette opens
  useEffect(() => {
    if (paletteOpen) {
      const timer = window.setTimeout(() => {
        paletteInputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(timer);
    }
  }, [paletteOpen]);

  // Handlers
  const handleAddPersonalNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    store.addPersonalCalendarNote({
      title: noteTitle.trim(),
      date: noteDate || PROTO_TODAY,
      startTime: noteStart || '18:00',
      endTime: noteEnd || '19:00',
      location: noteLocation.trim() || 'Ghi chú cá nhân',
    });
    setNoteTitle('');
    setNoteLocation('');
    setNoteComposerOpen(false);
    setSelectedDate(noteDate || PROTO_TODAY);
  };

  const handleSubmitRoomBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const res = store.submitRoomBookingTicket({
      roomCode: bookRoomCode,
      date: bookDate,
      startTime: bookStart,
      endTime: bookEnd,
      expectedAttendees: Math.max(1, Number(bookAttendees) || 20),
      purpose: bookPurpose.trim() || 'Hoạt động sinh viên EIU',
      attachedPlanCode: bookPlanCode || undefined,
    });
    if (!res.ok) {
      setBookError(res.message);
      return;
    }
    setBookError(null);
    setBookPurpose('');
    setRoomModalOpen(false);
    if (res.ticket) {
      setActiveSheet({ kind: 'ticket', id: res.ticket.id });
    }
  };

  const handleInlineBghSubmit = (planId: string) => {
    store.requestPlanBghRevision(
      planId,
      inlineBghText.trim() ||
        'Đề nghị BTC rà soát lại phương án an ninh trật tự, danh sách nhân sự hỗ trợ và dự toán trước khi trình lại qua Ban Thư ký.'
    );
    setInlineBghPlanId(null);
    setInlineBghText('');
  };

  // Resolve active Document Sheet entity live from store
  const activeSheetEntity = useMemo(() => {
    if (!activeSheet) return null;
    switch (activeSheet.kind) {
      case 'plan': {
        const plan = store.plans.find((p) => p.id === activeSheet.id);
        return plan ? { kind: 'plan' as const, data: plan } : null;
      }
      case 'ticket': {
        const ticket = store.tickets.find((t) => t.id === activeSheet.id);
        return ticket ? { kind: 'ticket' as const, data: ticket } : null;
      }
      case 'task': {
        const task = store.tasks.find((t) => t.id === activeSheet.id);
        return task ? { kind: 'task' as const, data: task } : null;
      }
      case 'announcement': {
        const ann = store.announcements.find((a) => a.id === activeSheet.id);
        return ann ? { kind: 'announcement' as const, data: ann } : null;
      }
      case 'meeting': {
        const mtg = store.meetings.find((m) => m.id === activeSheet.id);
        return mtg
          ? { kind: 'meeting' as const, data: mtg, focusSection: activeSheet.focusSection }
          : null;
      }
      case 'calendar': {
        const cal = store.calendarItems.find((c) => c.id === activeSheet.id);
        return cal ? { kind: 'calendar' as const, data: cal } : null;
      }
    }
  }, [activeSheet, store]);

  const myTurnCount = useMemo(
    () => allTriageItems.filter((item) => item.isMyTurn).length,
    [allTriageItems]
  );

  const todayCalendarCount = (calendarByDate[PROTO_TODAY] ?? []).length;

  const activeWeekStrip = railWeekPage === 0 ? WEEK_WINDOW_1 : WEEK_WINDOW_2;

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-slate-900 pb-24">
      {/* ====================================================================
          MINIMALIST STICKY TOP STRIP (max-w-[1280px])
          ==================================================================== */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-t-2 border-t-[#02294E] border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 min-h-[60px] py-2 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Calm Brand Anchor + Quiet View Switch */}
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="w-8 h-8 bg-[#02294E] text-[#FCB900] flex items-center justify-center">
                <Inbox className="w-4 h-4" />
              </div>
              <div className="leading-tight">
                <div className="font-eiu-display text-[13px] font-bold text-[#02294E] tracking-tight">
                  E-Office HSV EIU
                </div>
                <div className="font-eiu-serif text-[11.5px] text-[#A68556]">
                  Khóa II · 2026 – 2028
                </div>
              </div>
            </div>

            <div className="hidden md:block h-5 w-px bg-slate-200" aria-hidden="true" />

            <nav aria-label="Điều hướng không gian E-Office" className="flex items-center gap-1">
              {(
                [
                  { id: 'focus', label: 'Tập trung hôm nay' },
                  { id: 'calendar', label: 'Lịch Công tác toàn trang' },
                  { id: 'directory', label: 'Hồ sơ và Đơn vị' },
                ] as const
              ).map((tab) => {
                const active = mainView === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMainView(tab.id)}
                    className={`rounded-full px-3.5 py-1.5 min-h-[36px] text-xs font-semibold transition-colors motion-reduce:transition-none ${
                      active
                        ? 'bg-[#02294E] text-white'
                        : 'text-[#133F68] hover:bg-[#EAE3D2]/60'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: Cmd+K Trigger + Compact Role / Position Switcher */}
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={() => {
                setPaletteQuery('');
                setPaletteIdx(0);
                setPaletteOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded border border-slate-300 bg-[#FAF9F6] hover:bg-white hover:border-[#0054A6] px-3 py-1.5 min-h-[36px] text-xs text-slate-600 transition-colors motion-reduce:transition-none"
            >
              <Search className="w-3.5 h-3.5 text-[#133F68]" />
              <span className="hidden sm:inline">Tìm nhanh / Lệnh</span>
              <kbd className="inline-flex items-center gap-0.5 rounded bg-white border border-slate-300 px-1.5 py-0.5 text-[11px] font-semibold text-[#133F68]">
                <Command className="w-2.5 h-2.5" />K
              </kbd>
            </button>

            {/* Compact Role / Position Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setRoleMenuOpen((prev) => !prev)}
                aria-expanded={roleMenuOpen}
                className="inline-flex items-center gap-2 rounded border border-slate-300 bg-white hover:border-[#133F68] pl-2 pr-2.5 py-1 min-h-[36px] text-left transition-colors motion-reduce:transition-none"
              >
                <span
                  className="w-6 h-6 inline-flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                  style={{ backgroundColor: store.activePersona.avatarAccent }}
                >
                  {store.activePersona.initials}
                </span>
                <span className="hidden sm:block max-w-[170px] truncate text-xs font-semibold text-[#02294E]">
                  {store.activePersona.fullName}
                </span>
                <span className="hidden xl:inline-block rounded-full bg-[#EAE3D2]/70 px-2 py-0.5 text-[10.5px] font-semibold text-[#133F68]">
                  {store.activePosition.unitCode}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-600" />
              </button>

              {roleMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setRoleMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-1.5 w-[340px] max-w-[92vw] z-40 bg-white border border-slate-200 border-t-2 border-t-[#A68556] shadow-lg">
                    <div className="px-4 py-3 bg-[#02294E] text-white">
                      <div className="text-xs font-bold font-eiu-display">
                        {store.activePersona.honorificName}
                      </div>
                      <div className="text-[11.5px] text-[#DED1BE] mt-0.5">
                        {store.activePosition.title}
                      </div>
                    </div>

                    {/* Concurrent positions for active persona */}
                    <div className="px-4 py-3 border-b border-slate-200">
                      <div className="text-[11px] font-semibold text-slate-600 mb-2">
                        Vai trò kiêm nhiệm ({store.activePersona.positions.length} vị trí)
                      </div>
                      <div className="space-y-1">
                        {store.activePersona.positions.map((pos) => {
                          const isCurrent = pos.id === store.activePositionId;
                          return (
                            <button
                              key={pos.id}
                              type="button"
                              onClick={() => {
                                store.switchPosition(pos.id);
                                setRoleMenuOpen(false);
                              }}
                              className={`w-full text-left px-2.5 py-2 text-xs flex items-start justify-between gap-2 transition-colors motion-reduce:transition-none ${
                                isCurrent
                                  ? 'bg-[#0054A6]/10 text-[#02294E] font-semibold'
                                  : 'hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="leading-snug">{pos.title}</div>
                                <div className="text-[11px] text-slate-600">{pos.roleBadge}</div>
                              </div>
                              {isCurrent && <Check className="w-3.5 h-3.5 text-[#0054A6] shrink-0 mt-0.5" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Switch among 5 representative personas */}
                    <div className="px-4 py-3 border-b border-slate-200">
                      <div className="text-[11px] font-semibold text-slate-600 mb-2">
                        Chuyển tài khoản cán bộ mô phỏng
                      </div>
                      <div className="space-y-1">
                        {store.personas.map((persona) => {
                          const selected = persona.id === store.activePersona.id;
                          return (
                            <button
                              key={persona.id}
                              type="button"
                              onClick={() => {
                                store.switchPersona(persona.id);
                                setRoleMenuOpen(false);
                              }}
                              className={`w-full text-left px-2.5 py-1.5 flex items-center gap-2.5 text-xs transition-colors motion-reduce:transition-none ${
                                selected
                                  ? 'bg-[#EAE3D2]/60 text-[#02294E] font-semibold'
                                  : 'hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <span
                                className="w-6 h-6 inline-flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                                style={{ backgroundColor: persona.avatarAccent }}
                              >
                                {persona.initials}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="truncate">{persona.fullName}</div>
                                <div className="text-[11px] text-slate-600 truncate">
                                  {persona.tierLabel} · {persona.positions.length} vai trò
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="px-4 py-2.5 bg-[#FAF9F6] flex items-center justify-between">
                      <span className="text-[11px] text-slate-600">Dữ liệu mô phỏng độc lập</span>
                      <button
                        type="button"
                        onClick={() => {
                          store.resetDemoData();
                          setRoleMenuOpen(false);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#133F68] hover:text-[#C10230]"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Khôi phục mẫu</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Calm Action Feedback Strip (never collides with bottom ProtoPicker) */}
      {store.lastActionNotice && (
        <div className="bg-[#02294E] text-white border-b border-[#A68556]/60">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-[#FCB900] shrink-0" />
              <span className="truncate sm:whitespace-normal">
                {cleanDisplayText(store.lastActionNotice)}
              </span>
            </div>
            <button
              type="button"
              onClick={store.clearActionNotice}
              aria-label="Đóng thông báo"
              className="p-1 text-[#DED1BE] hover:text-white shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          VIEW 1: TẬP TRUNG HÔM NAY (2-ZONE CALM WORKSPACE)
          ==================================================================== */}
      {mainView === 'focus' && (
        <main className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-6">
          {/* Serene Editorial Greeting & Quick Actions */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 mb-6 border-b border-slate-200/90">
            <div className="min-w-0">
              <h1 className="font-eiu-display text-2xl sm:text-[26px] font-bold text-[#02294E] tracking-tight leading-snug">
                Tập trung hôm nay · {store.activePersona.honorificName}
              </h1>
              <p className="mt-1 text-sm text-slate-600 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="font-eiu-serif font-semibold text-[#133F68] tabular-nums">
                  {getWeekdayLabelVi(PROTO_TODAY)}, {formatDateDot(PROTO_TODAY)}
                </span>
                <span aria-hidden="true">•</span>
                <span>{store.activePosition.title}</span>
                <span aria-hidden="true">•</span>
                <span className="font-medium text-[#0054A6] tabular-nums">
                  {myTurnCount} mục đến lượt xử lý
                </span>
                <span aria-hidden="true">•</span>
                <span className="tabular-nums">{todayCalendarCount} lịch trong ngày</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openNoteComposer()}
                className="portal-press inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white hover:border-[#133F68] px-3.5 py-2 min-h-[38px] text-xs font-semibold text-[#133F68]"
              >
                <Plus className="w-3.5 h-3.5 text-[#A68556]" />
                <span>Ghi chú lịch</span>
              </button>
              <button
                type="button"
                onClick={() => openRoomModal()}
                className="portal-press inline-flex items-center gap-1.5 rounded bg-[#02294E] hover:bg-[#133F68] px-4 py-2 min-h-[38px] text-xs font-semibold text-white"
              >
                <Building2 className="w-3.5 h-3.5 text-[#FCB900]" />
                <span>+ Đặt 08 phòng EIU</span>
              </button>
            </div>
          </div>

          {/* 2-Zone Calm Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* --------------------------------------------------------------
                LEFT ZONE (lg:col-span-7): LUỒNG TÁC VỤ ĐẾN LƯỢT TÔI
                -------------------------------------------------------------- */}
            <section className="lg:col-span-7 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <h2 className="font-eiu-display text-base font-bold text-[#133F68]">
                  Luồng Tác vụ Đến lượt Tôi
                </h2>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setOnlyMyRoleStream((prev) => !prev)}
                    className={`rounded-full px-3 py-1 text-[11.5px] font-semibold border transition-colors motion-reduce:transition-none ${
                      onlyMyRoleStream
                        ? 'bg-[#133F68] text-white border-[#133F68]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-[#EAE3D2]/50'
                    }`}
                  >
                    {onlyMyRoleStream ? 'Đang lọc theo vai trò hiện tại' : 'Hiển thị toàn bộ luồng liên quan'}
                  </button>
                  <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-600">
                    <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10.5px] font-semibold text-[#133F68]">
                      j
                    </kbd>
                    <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10.5px] font-semibold text-[#133F68]">
                      k
                    </kbd>
                    <span>di chuyển</span>
                  </span>
                </div>
              </div>

              {/* Clean Triage Filter Pills */}
              <div className="flex flex-wrap items-center gap-2 mb-4">
                {(
                  [
                    { id: 'all', label: 'Tất cả', count: triageCounts.all },
                    { id: 'approvals', label: 'Cần duyệt', count: triageCounts.approvals },
                    { id: 'tasks', label: 'Đầu việc', count: triageCounts.tasks },
                    { id: 'rooms_tickets', label: 'Ticket 08 phòng', count: triageCounts.rooms_tickets },
                    { id: 'meetings', label: 'Hội họp', count: triageCounts.meetings },
                  ] as const
                ).map((pill) => {
                  const active = triageFilter === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => {
                        setTriageFilter(pill.id);
                        setFocusedTriageIdx(0);
                      }}
                      className={`rounded-full px-3.5 py-1.5 min-h-[36px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none ${
                        active
                          ? 'bg-[#C10230] text-white'
                          : 'bg-white text-[#133F68] border border-slate-300 hover:bg-[#EAE3D2]/50'
                      }`}
                    >
                      <span>{pill.label}</span>
                      <span
                        className={`font-eiu-serif text-xs tabular-nums ${
                          active ? 'text-[#FCB900]' : 'text-slate-600'
                        }`}
                      >
                        {pill.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Calendar Date Sync Bar when a day is selected on the right rail */}
              {selectedDate && (
                <div className="mb-3 bg-[#F0F6FC] border border-[#0054A6]/25 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-[#02294E]">
                    <Calendar className="w-4 h-4 text-[#0054A6]" />
                    <span>
                      Đang đồng bộ ngày{' '}
                      <strong className="font-eiu-serif text-[13px] tabular-nums">
                        {formatDateDot(selectedDate)}
                      </strong>{' '}
                      từ Lịch Công tác
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFilterStreamBySelectedDate((prev) => !prev)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border ${
                        filterStreamBySelectedDate
                          ? 'bg-[#0054A6] text-white border-[#0054A6]'
                          : 'bg-white text-[#133F68] border-slate-300'
                      }`}
                    >
                      {filterStreamBySelectedDate ? 'Đang chỉ lọc ngày này' : 'Chỉ hiện mục ngày này'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(null);
                        setFilterStreamBySelectedDate(false);
                      }}
                      className="text-[11px] font-semibold text-slate-600 hover:text-[#C10230]"
                    >
                      Bỏ chọn ngày
                    </button>
                  </div>
                </div>
              )}

              {/* Unified Distraction-Free Personal Triage Stream */}
              <div className="bg-white border border-slate-200 divide-y divide-slate-200/80">
                {visibleTriageItems.length === 0 ? (
                  <div className="px-6 py-12 text-center">
                    <CheckCircle2 className="w-8 h-8 text-[#51803A] mx-auto mb-3" />
                    <h3 className="font-eiu-display text-sm font-bold text-[#133F68]">
                      Không còn tác vụ tồn đọng trong bộ lọc hiện tại
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">
                      Bạn đã xử lý gọn các đầu việc trong nhóm này. Thử chuyển sang bộ lọc Tất cả hoặc bỏ lọc ngày để xem các mục sắp tới.
                    </p>
                    <div className="mt-4 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTriageFilter('all');
                          setOnlyMyRoleStream(false);
                          setFilterStreamBySelectedDate(false);
                        }}
                        className="rounded-full px-4 py-1.5 text-xs font-semibold bg-[#02294E] text-white hover:bg-[#133F68]"
                      >
                        Xem toàn bộ luồng tác vụ
                      </button>
                    </div>
                  </div>
                ) : (
                  visibleTriageItems.map((item, idx) => {
                    const isFocused = idx === clampedFocusIdx;
                    const matchesDay = Boolean(selectedDate && item.dateIso === selectedDate);

                    return (
                      <div
                        key={item.key}
                        ref={(el) => {
                          triageRowRefs.current[item.key] = el;
                        }}
                        onClick={() => setFocusedTriageIdx(idx)}
                        className={`px-4 sm:px-5 py-4 transition-colors motion-reduce:transition-none ${
                          isFocused
                            ? 'bg-[#F4F8FC]'
                            : matchesDay
                              ? 'bg-[#FAF6EC]/70'
                              : 'bg-white hover:bg-[#FAF9F6]'
                        }`}
                      >
                        {/* Top metadata row: focus dot + kind icon + doc code + status badges */}
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <span
                              aria-hidden="true"
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                isFocused
                                  ? 'bg-[#0054A6]'
                                  : item.isUrgent
                                    ? 'bg-[#C10230]'
                                    : item.isMyTurn
                                      ? 'bg-[#FCB900]'
                                      : 'bg-slate-300'
                              }`}
                            />
                            <span className="font-eiu-serif text-[13px] font-bold text-[#133F68] tabular-nums">
                              {item.code}
                            </span>

                            {item.kind === 'plan' && item.plan && (
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${getToneClasses(
                                  PLAN_STAGE_META[item.plan.stage].tone
                                )}`}
                              >
                                {PLAN_STAGE_META[item.plan.stage].shortLabel}
                              </span>
                            )}

                            {item.kind === 'ticket' && item.ticket && (
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${getToneClasses(
                                  TICKET_STATUS_META[item.ticket.status].tone
                                )}`}
                              >
                                {TICKET_TYPE_META[item.ticket.type].shortLabel} ·{' '}
                                {TICKET_STATUS_META[item.ticket.status].label}
                              </span>
                            )}

                            {item.kind === 'announcement' && (
                              <span className="rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold bg-[#C10230]/10 text-[#9E0024] border border-[#C10230]/25">
                                Chỉ đạo chưa xác nhận
                              </span>
                            )}

                            {item.kind === 'task' && item.task && (
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                                  item.task.isBroadcast
                                    ? 'bg-[#0054A6]/10 text-[#0054A6] border border-[#0054A6]/25'
                                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                                }`}
                              >
                                {item.task.isBroadcast
                                  ? `Broadcast ${item.task.broadcastCompleted}/${item.task.broadcastTotal}`
                                  : TASK_STATUS_META[item.task.status].label}
                              </span>
                            )}

                            {item.kind === 'meeting' && item.meeting && (
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                                  item.meeting.status === 'ongoing'
                                    ? 'bg-[#51803A]/15 text-[#2E521D] border border-[#51803A]/30'
                                    : 'bg-[#133F68]/10 text-[#133F68] border border-[#133F68]/25'
                                }`}
                              >
                                {item.meeting.status === 'ongoing' ? 'Đang diễn ra' : 'Họp sắp tới'}
                              </span>
                            )}

                            {item.isMyTurn && (
                              <span className="rounded-full px-2 py-0.5 text-[10px] font-bold bg-[#02294E] text-[#FCB900]">
                                Đến lượt tôi
                              </span>
                            )}

                            {matchesDay && (
                              <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold bg-[#A68556]/20 text-[#5C4422]">
                                Trùng ngày lịch chọn
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 text-xs text-slate-600 shrink-0 tabular-nums">
                            {item.roomCode && (
                              <span className="inline-flex items-center gap-1 font-eiu-serif font-semibold text-[#133F68]">
                                <MapPin className="w-3 h-3 text-[#A68556]" />
                                {item.roomCode}
                              </span>
                            )}
                            {item.dateLabel && (
                              <span className="inline-flex items-center gap-1 font-eiu-serif">
                                <Clock className="w-3 h-3 text-slate-500" />
                                {item.dateLabel}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Item Title & Concise Context */}
                        <button
                          type="button"
                          onClick={() => openTriageItemSheet(item)}
                          className="text-left group block w-full"
                        >
                          <div className="font-eiu-display text-[14.5px] font-bold text-[#02294E] group-hover:text-[#0054A6] leading-snug break-words transition-colors motion-reduce:transition-none">
                            {item.title}
                          </div>
                          <div className="mt-1 text-xs text-slate-600 leading-relaxed">
                            {item.subtitle}
                          </div>
                        </button>

                        {/* Specialized Inline Context: BGH feedback snippet or Broadcast progress */}
                        {item.kind === 'plan' &&
                          item.plan?.stage === 'bgh_revision_needed' &&
                          item.plan.bghFeedback && (
                            <div className="mt-2.5 bg-[#C10230]/[0.05] border border-[#C10230]/25 px-3 py-2 text-xs text-slate-800 leading-relaxed">
                              <span className="font-semibold text-[#9E0024]">
                                Ý kiến Ban Giám hiệu ({item.plan.bghFeedback.returnedAt}):{' '}
                              </span>
                              <span className="line-clamp-2">
                                {cleanDisplayText(item.plan.bghFeedback.note)}
                              </span>
                            </div>
                          )}

                        {item.kind === 'task' &&
                          item.task?.isBroadcast &&
                          typeof item.task.broadcastTotal === 'number' &&
                          item.task.broadcastTotal > 0 && (
                            <div className="mt-2.5 flex items-center gap-3">
                              <div className="flex-1 h-1.5 bg-slate-200 overflow-hidden">
                                <div
                                  className="h-full bg-[#0054A6]"
                                  style={{
                                    width: `${Math.min(
                                      100,
                                      Math.round(
                                        ((item.task.broadcastCompleted ?? 0) /
                                          item.task.broadcastTotal) *
                                          100
                                      )
                                    )}%`,
                                  }}
                                />
                              </div>
                              <span className="font-eiu-serif text-xs font-bold text-[#133F68] tabular-nums shrink-0">
                                {item.task.broadcastCompleted}/{item.task.broadcastTotal} đơn vị
                              </span>
                            </div>
                          )}

                        {/* Inline Quick Action Row */}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {/* Plan quick actions */}
                            {item.kind === 'plan' && item.plan && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => store.advancePlanStage(item.plan!.id)}
                                  className="portal-press inline-flex items-center gap-1 rounded px-3 py-1.5 min-h-[34px] text-xs font-semibold bg-[#02294E] text-white hover:bg-[#133F68]"
                                >
                                  <Check className="w-3.5 h-3.5 text-[#FCB900]" />
                                  <span>Duyệt tiếp</span>
                                </button>
                                {(item.plan.stage === 'submitted_to_bgh' ||
                                  item.plan.stage === 'btk_review') && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setInlineBghPlanId((prev) =>
                                        prev === item.plan!.id ? null : item.plan!.id
                                      );
                                      setInlineBghText('');
                                    }}
                                    className="portal-press inline-flex items-center gap-1 rounded px-3 py-1.5 min-h-[34px] text-xs font-semibold border border-[#C10230]/40 text-[#9E0024] bg-white hover:bg-[#C10230]/5"
                                  >
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                    <span>BGH góp ý</span>
                                  </button>
                                )}
                              </>
                            )}

                            {/* Ticket quick actions */}
                            {item.kind === 'ticket' && item.ticket && (
                              <button
                                type="button"
                                onClick={() => store.advanceTicketStatus(item.ticket!.id)}
                                className="portal-press inline-flex items-center gap-1 rounded px-3 py-1.5 min-h-[34px] text-xs font-semibold bg-[#0054A6] text-white hover:bg-[#133F68]"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Duyệt tiếp</span>
                              </button>
                            )}

                            {/* Announcement quick action */}
                            {item.kind === 'announcement' && item.announcement && (
                              <button
                                type="button"
                                onClick={() =>
                                  store.confirmAnnouncementRead(item.announcement!.id)
                                }
                                className="portal-press inline-flex items-center gap-1.5 rounded px-3 py-1.5 min-h-[34px] text-xs font-semibold bg-[#51803A] text-white hover:bg-[#3f672c]"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Xác nhận đã nắm</span>
                              </button>
                            )}

                            {/* Task quick action */}
                            {item.kind === 'task' && item.task && (
                              <button
                                type="button"
                                onClick={() =>
                                  store.moveTaskStatus(
                                    item.task!.id,
                                    getNextTaskStatus(item.task!.status)
                                  )
                                }
                                className="portal-press inline-flex items-center gap-1 rounded px-3 py-1.5 min-h-[34px] text-xs font-semibold border border-[#0054A6]/40 text-[#0054A6] bg-white hover:bg-[#0054A6]/5"
                              >
                                <ArrowRight className="w-3.5 h-3.5" />
                                <span>
                                  Chuyển bước:{' '}
                                  {TASK_STATUS_META[getNextTaskStatus(item.task.status)].shortLabel}
                                </span>
                              </button>
                            )}

                            {/* Meeting quick actions */}
                            {item.kind === 'meeting' && item.meeting && (
                              <>
                                {!item.meeting.checkedInPersonaIds.includes(
                                  store.activePersona.id
                                ) ? (
                                  <button
                                    type="button"
                                    onClick={() => store.checkInMeeting(item.meeting!.id)}
                                    className="portal-press inline-flex items-center gap-1 rounded px-3 py-1.5 min-h-[34px] text-xs font-semibold bg-[#51803A] text-white hover:bg-[#3f672c]"
                                  >
                                    <ClipboardCheck className="w-3.5 h-3.5" />
                                    <span>Điểm danh</span>
                                  </button>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold bg-[#51803A]/12 text-[#2E521D]">
                                    <Check className="w-3 h-3" />
                                    Đã điểm danh
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openTriageItemSheet(item, 'resolutions')}
                                  className="portal-press inline-flex items-center gap-1 rounded px-3 py-1.5 min-h-[34px] text-xs font-semibold border border-[#133F68]/35 text-[#133F68] bg-white hover:bg-[#EAE3D2]/40"
                                >
                                  <Vote className="w-3.5 h-3.5" />
                                  <span>Biểu quyết ({item.meeting.resolutions.length})</span>
                                </button>
                              </>
                            )}

                            {/* Open Formal Academic Document Sheet */}
                            <button
                              type="button"
                              onClick={() => openTriageItemSheet(item)}
                              className="inline-flex items-center gap-1 rounded px-2.5 py-1.5 min-h-[34px] text-xs font-semibold text-[#133F68] hover:text-[#0054A6] hover:bg-slate-100 transition-colors motion-reduce:transition-none"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Mở văn bản</span>
                            </button>
                          </div>

                          {isFocused && (
                            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-600">
                              <CornerDownLeft className="w-3 h-3 text-[#0054A6]" />
                              <span>Enter mở nhanh</span>
                            </span>
                          )}
                        </div>

                        {/* Inline BGH revision note box */}
                        {item.kind === 'plan' &&
                          item.plan &&
                          inlineBghPlanId === item.plan.id && (
                            <div className="mt-3 p-3 bg-[#FAF9F6] border border-[#C10230]/35">
                              <label className="block text-xs font-semibold text-[#9E0024] mb-1.5">
                                Ghi nhận nội dung Ban Giám hiệu yêu cầu chỉnh sửa:
                              </label>
                              <div className="flex flex-col sm:flex-row gap-2">
                                <input
                                  type="text"
                                  value={inlineBghText}
                                  onChange={(e) => setInlineBghText(e.target.value)}
                                  placeholder="Ví dụ: Bổ sung sơ đồ thoát hiểm và làm rõ bảng dự toán..."
                                  className="flex-1 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-500"
                                />
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleInlineBghSubmit(item.plan!.id)}
                                    className="rounded px-3 py-1.5 text-xs font-semibold bg-[#C10230] text-white hover:bg-[#9E0024]"
                                  >
                                    Xác nhận trả chỉnh sửa
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setInlineBghPlanId(null)}
                                    className="rounded px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                                  >
                                    Hủy
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {/* --------------------------------------------------------------
                RIGHT ZONE (lg:col-span-5): TRỰC QUAN HÓA LỊCH CÔNG TÁC THEO TAG
                + LIVE TÌNH TRẠNG 08 PHÒNG EIU
                -------------------------------------------------------------- */}
            <aside className="lg:col-span-5 lg:sticky lg:top-[76px] space-y-5 min-w-0">
              {/* Persistent Live Visual Tag Calendar */}
              <div className="bg-white border border-slate-200 border-t-2 border-t-[#133F68]">
                <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-eiu-display text-[15px] font-bold text-[#02294E]">
                      Trực quan hóa Lịch Công tác
                    </h2>
                    <p className="font-eiu-serif text-xs text-slate-600 mt-0.5">
                      Tháng 12, 2026 · {store.filteredCalendarItems.length} sự kiện hiển thị
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setRailCalendarMode('week')}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        railCalendarMode === 'week'
                          ? 'bg-[#02294E] text-white'
                          : 'text-[#133F68] hover:bg-slate-100'
                      }`}
                    >
                      Tuần
                    </button>
                    <button
                      type="button"
                      onClick={() => setRailCalendarMode('month')}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        railCalendarMode === 'month'
                          ? 'bg-[#02294E] text-white'
                          : 'text-[#133F68] hover:bg-slate-100'
                      }`}
                    >
                      Tháng
                    </button>
                    <button
                      type="button"
                      onClick={() => setMainView('calendar')}
                      title="Mở Lịch toàn trang"
                      className="p-1.5 text-[#133F68] hover:text-[#0054A6]"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Role Scope & 5 Category Tag Toggles */}
                <div className="px-4 sm:px-5 py-3 bg-[#FAF9F6] border-b border-slate-200 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={store.toggleIncludeAllMyRoles}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-colors motion-reduce:transition-none ${
                        store.includeAllMyRoles
                          ? 'bg-[#133F68] text-white border-[#133F68]'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      Gộp tất cả vai trò ({store.activePersona.positions.length})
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
                      Lịch toàn trường
                    </button>
                  </div>

                  {/* 5 Official Calendar Categories (ZERO trực 206.B06) */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ALL_CALENDAR_CATEGORIES.map((cat) => {
                      const meta = CALENDAR_CATEGORY_META[cat];
                      const active = store.activeCalendarCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => store.toggleCalendarCategory(cat)}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1.5 border transition-colors motion-reduce:transition-none ${
                            active
                              ? 'bg-white text-slate-900 border-slate-300'
                              : 'bg-slate-100/70 text-slate-500 border-slate-200 opacity-65'
                          }`}
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: meta.colorHex }}
                          />
                          <span>{meta.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Date Strip (Week) or Compact Month Grid */}
                <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200">
                  {railCalendarMode === 'week' ? (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-eiu-serif text-xs font-semibold text-[#133F68] tabular-nums">
                          {railWeekPage === 0 ? '05.12 – 11.12.2026' : '12.12 – 18.12.2026'}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setRailWeekPage(0)}
                            disabled={railWeekPage === 0}
                            aria-label="Tuần trước"
                            className="p-1 border border-slate-200 text-[#133F68] disabled:opacity-35 hover:bg-slate-50"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRailWeekPage(1)}
                            disabled={railWeekPage === 1}
                            aria-label="Tuần sau"
                            className="p-1 border border-slate-200 text-[#133F68] disabled:opacity-35 hover:bg-slate-50"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-7 gap-1">
                        {activeWeekStrip.map((d) => {
                          const items = calendarByDate[d.iso] ?? [];
                          const isSelected = selectedDate === d.iso;
                          const isToday = d.iso === PROTO_TODAY;
                          return (
                            <button
                              key={d.iso}
                              type="button"
                              onClick={() =>
                                setSelectedDate((prev) => (prev === d.iso ? null : d.iso))
                              }
                              className={`py-2 px-1 flex flex-col items-center border transition-colors motion-reduce:transition-none ${
                                isSelected
                                  ? 'bg-[#02294E] text-white border-[#02294E]'
                                  : isToday
                                    ? 'bg-[#EAE3D2]/60 text-[#02294E] border-[#A68556]'
                                    : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              <span
                                className={`text-[10px] font-semibold ${
                                  isSelected ? 'text-[#DED1BE]' : 'text-slate-600'
                                }`}
                              >
                                {d.weekday}
                              </span>
                              <span className="font-eiu-serif text-base font-bold tabular-nums leading-tight mt-0.5">
                                {d.dayNum}
                              </span>
                              <div className="mt-1.5 flex items-center justify-center gap-0.5 min-h-[6px]">
                                {items.slice(0, 4).map((ev) => (
                                  <span
                                    key={ev.id}
                                    className="w-1.5 h-1.5 rounded-full"
                                    style={{
                                      backgroundColor: isSelected
                                        ? '#FCB900'
                                        : CALENDAR_CATEGORY_META[ev.category].colorHex,
                                    }}
                                  />
                                ))}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="grid grid-cols-7 gap-1 mb-1">
                        {DEC_2026_WEEKDAYS.map((wd) => (
                          <div
                            key={wd}
                            className="text-center text-[10.5px] font-bold text-slate-600 py-1"
                          >
                            {wd}
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-7 gap-1">
                        {DEC_2026_CALENDAR_CELLS.map((cell, idx) => {
                          if (!cell.iso || !cell.day) {
                            return <div key={`empty-${idx}`} className="h-9 bg-slate-50/60" />;
                          }
                          const items = calendarByDate[cell.iso] ?? [];
                          const isSelected = selectedDate === cell.iso;
                          const isToday = cell.iso === PROTO_TODAY;
                          return (
                            <button
                              key={cell.iso}
                              type="button"
                              onClick={() =>
                                setSelectedDate((prev) =>
                                  prev === cell.iso ? null : cell.iso
                                )
                              }
                              className={`h-9 flex flex-col items-center justify-center border text-xs transition-colors motion-reduce:transition-none ${
                                isSelected
                                  ? 'bg-[#02294E] text-white border-[#02294E]'
                                  : isToday
                                    ? 'bg-[#EAE3D2]/60 text-[#02294E] border-[#A68556] font-bold'
                                    : 'bg-white text-slate-800 border-slate-200/80 hover:bg-slate-50'
                              }`}
                            >
                              <span className="font-eiu-serif tabular-nums leading-none">
                                {cell.day}
                              </span>
                              <div className="flex items-center gap-0.5 mt-1 min-h-[4px]">
                                {items.slice(0, 3).map((ev) => (
                                  <span
                                    key={ev.id}
                                    className="w-1 h-1 rounded-full"
                                    style={{
                                      backgroundColor: isSelected
                                        ? '#FCB900'
                                        : CALENDAR_CATEGORY_META[ev.category].colorHex,
                                    }}
                                  />
                                ))}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Synced Agenda List in Rail */}
                <div className="px-4 sm:px-5 py-3">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-xs font-semibold text-[#133F68]">
                      {selectedDate
                        ? `Lịch ngày ${formatDateDot(selectedDate)} (${railAgendaItems.length})`
                        : 'Sắp diễn ra theo bộ lọc Tag'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNoteDate(selectedDate ?? PROTO_TODAY);
                        setNoteComposerOpen((prev) => !prev);
                      }}
                      className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#0054A6] hover:text-[#02294E]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Ghi chú cá nhân</span>
                    </button>
                  </div>

                  {/* Quick Inline Personal Calendar Note Composer */}
                  {noteComposerOpen && (
                    <form
                      onSubmit={handleAddPersonalNote}
                      className="mb-3 p-3 bg-[#FAF9F6] border border-[#A68556]/45 space-y-2"
                    >
                      <input
                        type="text"
                        required
                        value={noteTitle}
                        onChange={(e) => setNoteTitle(e.target.value)}
                        placeholder="Tiêu đề ghi chú cá nhân (chỉ hiển thị riêng bạn)..."
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-500"
                      />
                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          type="date"
                          value={noteDate}
                          onChange={(e) => setNoteDate(e.target.value)}
                          className="rounded border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
                        />
                        <input
                          type="time"
                          value={noteStart}
                          onChange={(e) => setNoteStart(e.target.value)}
                          className="rounded border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
                        />
                        <input
                          type="time"
                          value={noteEnd}
                          onChange={(e) => setNoteEnd(e.target.value)}
                          className="rounded border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={noteLocation}
                          onChange={(e) => setNoteLocation(e.target.value)}
                          placeholder="Địa điểm (tùy chọn)"
                          className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11.5px]"
                        />
                        <button
                          type="submit"
                          className="rounded px-3 py-1.5 text-xs font-semibold bg-[#02294E] text-white hover:bg-[#133F68]"
                        >
                          Lưu
                        </button>
                        <button
                          type="button"
                          onClick={() => setNoteComposerOpen(false)}
                          className="text-xs text-slate-600 hover:text-slate-900 px-1"
                        >
                          Đóng
                        </button>
                      </div>
                    </form>
                  )}

                  {railAgendaItems.length === 0 ? (
                    <p className="text-xs text-slate-600 py-4 text-center bg-[#FAF9F6] border border-slate-200/70">
                      Không có lịch công tác trong ngày này theo các Tag đang bật.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200/70 max-h-[310px] overflow-y-auto pr-1">
                      {railAgendaItems.map((ev) => {
                        const catMeta = CALENDAR_CATEGORY_META[ev.category];
                        return (
                          <div
                            key={ev.id}
                            className="py-2.5 flex items-start justify-between gap-2.5 group"
                          >
                            <button
                              type="button"
                              onClick={() => openCalendarItemSheet(ev)}
                              className="text-left min-w-0 flex-1"
                            >
                              <div className="flex items-center gap-2 text-[11.5px] text-slate-600 tabular-nums">
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: catMeta.colorHex }}
                                />
                                <span className="font-eiu-serif font-semibold text-[#133F68]">
                                  {!selectedDate && `${formatDateDot(ev.date)} · `}
                                  {ev.startTime}–{ev.endTime}
                                </span>
                                <span className="truncate text-slate-600">
                                  {catMeta.shortLabel}
                                </span>
                              </div>
                              <div className="mt-0.5 text-[13px] font-semibold text-[#02294E] group-hover:text-[#0054A6] leading-snug line-clamp-2">
                                {cleanDisplayText(ev.title)}
                              </div>
                              <div className="mt-0.5 text-[11.5px] text-slate-600 truncate">
                                {ev.location}
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => store.exportCalendarItemIcs(ev)}
                              title="Xuất tệp lịch .ics"
                              className="shrink-0 p-1.5 rounded border border-slate-200 text-slate-600 hover:text-[#0054A6] hover:border-[#0054A6] transition-colors motion-reduce:transition-none"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Live Tình trạng 08 phòng EIU hôm nay / ngày đang chọn */}
              <div className="bg-white border border-slate-200">
                <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-eiu-display text-[15px] font-bold text-[#02294E]">
                      Tình trạng 08 phòng EIU
                    </h2>
                    <p className="font-eiu-serif text-xs text-slate-600 mt-0.5 tabular-nums">
                      Ngày {formatDateDot(roomStatusDate)} · Nhấp phòng để đặt lịch ngay
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openRoomModal(undefined, roomStatusDate)}
                    className="portal-press inline-flex items-center gap-1 rounded px-2.5 py-1.5 min-h-[34px] text-xs font-semibold bg-[#02294E] text-white hover:bg-[#133F68] shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#FCB900]" />
                    <span>Đặt phòng</span>
                  </button>
                </div>

                <div className="p-3 sm:p-4 grid grid-cols-2 gap-2">
                  {EIU_BOOKABLE_ROOMS.map((room) => {
                    const slots = roomBookingsForDate[room.code] ?? [];
                    const isBusy = slots.length > 0;
                    return (
                      <button
                        key={room.code}
                        type="button"
                        onClick={() => openRoomModal(room.code, roomStatusDate)}
                        className={`text-left p-2.5 border transition-colors motion-reduce:transition-none ${
                          isBusy
                            ? 'bg-[#FAF6EC]/70 border-[#A68556]/45 hover:border-[#133F68]'
                            : 'bg-white border-slate-200 hover:border-[#0054A6] hover:bg-[#F7FAFE]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-eiu-serif text-xs font-bold text-[#02294E] tabular-nums">
                            {room.code}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              isBusy
                                ? 'bg-[#C10230]/10 text-[#9E0024]'
                                : 'bg-[#51803A]/12 text-[#2E521D]'
                            }`}
                          >
                            {isBusy ? `${slots.length} khung` : 'Trống'}
                          </span>
                        </div>
                        <div className="mt-1 text-xs font-semibold text-slate-800 truncate">
                          {room.shortName}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-600 truncate tabular-nums">
                          {isBusy
                            ? slots.map((s) => `${s.startTime}–${s.endTime}`).join(', ')
                            : room.capacityLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>
          </div>
        </main>
      )}

      {/* ====================================================================
          VIEW 2: LỊCH CÔNG TÁC TOÀN TRANG (MONTH / WEEK / AGENDA + 08 PHÒNG)
          ==================================================================== */}
      {mainView === 'calendar' && (
        <main className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h1 className="font-eiu-display text-2xl font-bold text-[#02294E]">
                Lịch Công tác Thông minh · Tháng 12, 2026
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Đồng bộ đa vai trò cho {store.activePersona.honorificName} · Xuất tệp chuẩn .ics từng sự kiện
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex border border-slate-300 bg-white p-0.5 rounded-full">
                {(
                  [
                    { id: 'month', label: 'Tháng' },
                    { id: 'week', label: 'Tuần' },
                    { id: 'agenda', label: 'Agenda' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setFullCalendarMode(mode.id)}
                    className={`rounded-full px-3.5 py-1 text-xs font-semibold ${
                      fullCalendarMode === mode.id
                        ? 'bg-[#02294E] text-white'
                        : 'text-[#133F68] hover:bg-slate-100'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => openNoteComposer()}
                className="rounded border border-slate-300 bg-white px-3 py-1.5 min-h-[36px] text-xs font-semibold text-[#133F68] hover:border-[#133F68]"
              >
                + Ghi chú cá nhân
              </button>
              <button
                type="button"
                onClick={() => openRoomModal()}
                className="rounded bg-[#02294E] text-white px-3.5 py-1.5 min-h-[36px] text-xs font-semibold hover:bg-[#133F68]"
              >
                + Đặt 08 phòng EIU
              </button>
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className="bg-white border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={store.toggleIncludeAllMyRoles}
                className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                  store.includeAllMyRoles
                    ? 'bg-[#133F68] text-white border-[#133F68]'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                Gộp tất cả vai trò ({store.activePersona.positions.length})
              </button>
              <button
                type="button"
                onClick={store.toggleIncludeUniversityWide}
                className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                  store.includeUniversityWide
                    ? 'bg-[#0054A6] text-white border-[#0054A6]'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                Lịch toàn trường
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {ALL_CALENDAR_CATEGORIES.map((cat) => {
                const meta = CALENDAR_CATEGORY_META[cat];
                const active = store.activeCalendarCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => store.toggleCalendarCategory(cat)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold inline-flex items-center gap-1.5 border ${
                      active
                        ? 'bg-white text-slate-900 border-slate-300'
                        : 'bg-slate-100 text-slate-500 border-slate-200 opacity-65'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: meta.colorHex }}
                    />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Full Month Grid */}
          {fullCalendarMode === 'month' && (
            <div className="bg-white border border-slate-200 overflow-x-auto">
              <div className="min-w-[780px]">
                <div className="grid grid-cols-7 bg-[#133F68] text-white">
                  {DEC_2026_WEEKDAYS.map((wd) => (
                    <div
                      key={wd}
                      className="px-3 py-2.5 text-xs font-bold font-eiu-display text-center border-r border-white/15 last:border-r-0"
                    >
                      {wd}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 divide-x divide-y divide-slate-200">
                  {DEC_2026_CALENDAR_CELLS.map((cell, idx) => {
                    if (!cell.iso || !cell.day) {
                      return <div key={`m-empty-${idx}`} className="min-h-[116px] bg-slate-50/70" />;
                    }
                    const dayItems = calendarByDate[cell.iso] ?? [];
                    const isToday = cell.iso === PROTO_TODAY;
                    return (
                      <div
                        key={cell.iso}
                        className={`min-h-[116px] p-2 ${
                          isToday ? 'bg-[#FAF6EC]' : 'bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span
                            className={`font-eiu-serif text-sm font-bold tabular-nums px-1.5 py-0.5 ${
                              isToday ? 'bg-[#02294E] text-[#FCB900]' : 'text-[#133F68]'
                            }`}
                          >
                            {cell.day}
                          </span>
                          {dayItems.length > 0 && (
                            <span className="text-[10.5px] text-slate-500 tabular-nums">
                              {dayItems.length} mục
                            </span>
                          )}
                        </div>
                        <div className="space-y-1">
                          {dayItems.map((ev) => {
                            const meta = CALENDAR_CATEGORY_META[ev.category];
                            return (
                              <button
                                key={ev.id}
                                type="button"
                                onClick={() => openCalendarItemSheet(ev)}
                                className="w-full text-left px-1.5 py-1 text-[11px] leading-tight hover:opacity-90 transition-opacity"
                                style={{
                                  backgroundColor: meta.bgHex,
                                  color: '#02294E',
                                }}
                              >
                                <div className="flex items-center gap-1">
                                  <span
                                    className="w-1.5 h-1.5 rounded-full shrink-0"
                                    style={{ backgroundColor: meta.colorHex }}
                                  />
                                  <span className="font-eiu-serif font-bold tabular-nums shrink-0">
                                    {ev.startTime}
                                  </span>
                                  <span className="truncate font-medium">
                                    {cleanDisplayText(ev.title)}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Full Week Columns */}
          {fullCalendarMode === 'week' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-eiu-serif text-sm font-bold text-[#133F68]">
                  {railWeekPage === 0
                    ? 'Tuần 01: 05.12.2026 – 11.12.2026'
                    : 'Tuần 02: 12.12.2026 – 18.12.2026'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRailWeekPage(0)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                      railWeekPage === 0
                        ? 'bg-[#02294E] text-white border-[#02294E]'
                        : 'bg-white text-[#133F68] border-slate-300'
                    }`}
                  >
                    05/12 – 11/12
                  </button>
                  <button
                    type="button"
                    onClick={() => setRailWeekPage(1)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                      railWeekPage === 1
                        ? 'bg-[#02294E] text-white border-[#02294E]'
                        : 'bg-white text-[#133F68] border-slate-300'
                    }`}
                  >
                    12/12 – 18/12
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-7 gap-2.5">
                {activeWeekStrip.map((d) => {
                  const items = calendarByDate[d.iso] ?? [];
                  const isToday = d.iso === PROTO_TODAY;
                  return (
                    <div
                      key={d.iso}
                      className={`bg-white border ${
                        isToday ? 'border-[#A68556]' : 'border-slate-200'
                      } flex flex-col`}
                    >
                      <div
                        className={`px-3 py-2 border-b ${
                          isToday
                            ? 'bg-[#02294E] text-white border-[#02294E]'
                            : 'bg-[#FAF9F6] text-[#133F68] border-slate-200'
                        }`}
                      >
                        <div className="text-[11px] font-semibold">{d.weekday}</div>
                        <div className="font-eiu-serif text-lg font-bold tabular-nums">
                          {d.dayNum}.12
                        </div>
                      </div>
                      <div className="p-2 space-y-2 flex-1">
                        {items.length === 0 ? (
                          <div className="text-[11px] text-slate-500 py-4 text-center">
                            Trống lịch
                          </div>
                        ) : (
                          items.map((ev) => {
                            const meta = CALENDAR_CATEGORY_META[ev.category];
                            return (
                              <div
                                key={ev.id}
                                className="p-2 border border-slate-200 bg-[#FAF9F6] hover:bg-white transition-colors"
                              >
                                <button
                                  type="button"
                                  onClick={() => openCalendarItemSheet(ev)}
                                  className="text-left w-full"
                                >
                                  <div className="flex items-center gap-1.5 text-[11px] font-eiu-serif font-bold text-[#133F68] tabular-nums">
                                    <span
                                      className="w-2 h-2 rounded-full"
                                      style={{ backgroundColor: meta.colorHex }}
                                    />
                                    <span>
                                      {ev.startTime}–{ev.endTime}
                                    </span>
                                  </div>
                                  <div className="mt-1 text-xs font-semibold text-[#02294E] leading-snug">
                                    {cleanDisplayText(ev.title)}
                                  </div>
                                  <div className="mt-1 text-[11px] text-slate-600 truncate">
                                    {ev.location}
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => store.exportCalendarItemIcs(ev)}
                                  className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#0054A6] hover:underline"
                                >
                                  <Download className="w-3 h-3" />
                                  <span>Tải .ics</span>
                                </button>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Chronological Agenda List */}
          {fullCalendarMode === 'agenda' && (
            <div className="bg-white border border-slate-200 divide-y divide-slate-200">
              {store.filteredCalendarItems.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-600">
                  Không có lịch nào khớp với các Tag đang chọn.
                </div>
              ) : (
                store.filteredCalendarItems.map((ev) => {
                  const meta = CALENDAR_CATEGORY_META[ev.category];
                  return (
                    <div
                      key={ev.id}
                      className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF9F6]"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-28 shrink-0">
                          <div className="font-eiu-serif text-sm font-bold text-[#02294E] tabular-nums">
                            {formatDateDot(ev.date)}
                          </div>
                          <div className="font-eiu-serif text-xs text-slate-600 tabular-nums">
                            {ev.startTime} – {ev.endTime}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span
                              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                              style={{
                                backgroundColor: meta.bgHex,
                                color: '#02294E',
                              }}
                            >
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: meta.colorHex }}
                              />
                              {meta.label}
                            </span>
                            {ev.roomCode && (
                              <span className="font-eiu-serif text-xs font-bold text-[#133F68]">
                                {ev.roomCode}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => openCalendarItemSheet(ev)}
                            className="text-left font-eiu-display text-sm font-bold text-[#02294E] hover:text-[#0054A6]"
                          >
                            {cleanDisplayText(ev.title)}
                          </button>
                          <div className="text-xs text-slate-600 mt-0.5">
                            {ev.location} · {ev.organizer}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => store.exportCalendarItemIcs(ev)}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#133F68] hover:border-[#0054A6]"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>.ics</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openCalendarItemSheet(ev)}
                          className="inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-semibold bg-[#02294E] text-white hover:bg-[#133F68]"
                        >
                          <span>Chi tiết</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </main>
      )}

      {/* ====================================================================
          VIEW 3: HỒ SƠ VÀ ĐƠN VỊ (DIRECTORY OF PLANS, TICKETS, BROADCAST, MEETINGS)
          ==================================================================== */}
      {mainView === 'directory' && (
        <main className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h1 className="font-eiu-display text-2xl font-bold text-[#02294E]">
                Hồ sơ và Điều hành Đơn vị
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Danh mục Kế hoạch 6 bước trình BGH, 06 loại Ticket, Tiến độ Broadcast 25 Chi hội và 30 CLB, Phòng họp không giấy
              </p>
            </div>
            <button
              type="button"
              onClick={() => openRoomModal()}
              className="rounded bg-[#02294E] text-white px-4 py-2 min-h-[38px] text-xs font-semibold hover:bg-[#133F68] inline-flex items-center gap-1.5 self-start md:self-auto"
            >
              <Building2 className="w-3.5 h-3.5 text-[#FCB900]" />
              <span>+ Đặt 08 phòng EIU</span>
            </button>
          </div>

          {/* Directory Sub-Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'plans', label: `Kế hoạch 6 bước (${store.plans.length})`, icon: FileCheck2 },
                { id: 'tickets', label: `Ticket nghiệp vụ (${store.tickets.length})`, icon: Ticket },
                { id: 'tasks', label: `Broadcast 25 Chi hội và 30 CLB (${store.tasks.length})`, icon: ListChecks },
                { id: 'meetings', label: `Phòng họp không giấy (${store.meetings.length})`, icon: Users },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = directoryTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDirectoryTab(t.id)}
                  className={`rounded-full px-4 py-2 min-h-[38px] text-xs font-semibold inline-flex items-center gap-2 transition-colors motion-reduce:transition-none ${
                    active
                      ? 'bg-[#C10230] text-white'
                      : 'bg-white text-[#133F68] border border-slate-300 hover:bg-[#EAE3D2]/50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB A: PLANS */}
          {directoryTab === 'plans' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDirPlanStageFilter('all')}
                  className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                    dirPlanStageFilter === 'all'
                      ? 'bg-[#02294E] text-white border-[#02294E]'
                      : 'bg-white text-[#133F68] border-slate-300'
                  }`}
                >
                  Tất cả ({store.plans.length})
                </button>
                {(['bgh_revision_needed', ...PLAN_STAGE_ORDER] as PlanStage[]).map((st) => {
                  const count = store.plans.filter((p) => p.stage === st).length;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setDirPlanStageFilter(st)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                        dirPlanStageFilter === st
                          ? 'bg-[#02294E] text-white border-[#02294E]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {PLAN_STAGE_META[st].shortLabel} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="bg-white border border-slate-200 divide-y divide-slate-200">
                {store.plans
                  .filter(
                    (p) => dirPlanStageFilter === 'all' || p.stage === dirPlanStageFilter
                  )
                  .map((plan) => (
                    <div
                      key={plan.id}
                      className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF9F6]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="font-eiu-serif text-sm font-bold text-[#133F68]">
                            {plan.planCode}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getToneClasses(
                              PLAN_STAGE_META[plan.stage].tone
                            )}`}
                          >
                            {PLAN_STAGE_META[plan.stage].shortLabel}
                          </span>
                          <span className="font-eiu-serif text-xs font-semibold text-slate-600">
                            v{plan.currentVersion}
                          </span>
                          {plan.roomCode && (
                            <span className="font-eiu-serif text-xs text-[#0054A6] font-semibold">
                              {plan.roomCode}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSheetActionNote('');
                            setActiveSheet({ kind: 'plan', id: plan.id });
                          }}
                          className="text-left font-eiu-display text-sm font-bold text-[#02294E] hover:text-[#0054A6]"
                        >
                          {cleanDisplayText(plan.title)}
                        </button>
                        <div className="text-xs text-slate-600 mt-1 flex flex-wrap gap-x-3 gap-y-1">
                          <span>{cleanDisplayText(plan.submittingUnit)}</span>
                          <span>•</span>
                          <span className="font-eiu-serif tabular-nums">
                            Ngày TC: {plan.eventDateLabel}
                          </span>
                          <span>•</span>
                          <span className="font-eiu-serif tabular-nums">
                            Dự toán: {formatVndCurrency(plan.budgetVnd)}
                          </span>
                          <span>•</span>
                          <span>Thẩm quyền: {plan.signingAuthority}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {plan.stage !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => store.advancePlanStage(plan.id)}
                            className="rounded px-3 py-1.5 text-xs font-semibold bg-[#02294E] text-white hover:bg-[#133F68]"
                          >
                            Duyệt tiếp
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSheetActionNote('');
                            setActiveSheet({ kind: 'plan', id: plan.id });
                          }}
                          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#133F68] hover:border-[#0054A6]"
                        >
                          Mở văn bản
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* TAB B: TICKETS */}
          {directoryTab === 'tickets' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDirTicketTypeFilter('all')}
                  className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                    dirTicketTypeFilter === 'all'
                      ? 'bg-[#02294E] text-white border-[#02294E]'
                      : 'bg-white text-[#133F68] border-slate-300'
                  }`}
                >
                  Tất cả ({store.tickets.length})
                </button>
                {(Object.keys(TICKET_TYPE_META) as TicketType[]).map((type) => {
                  const count = store.tickets.filter((t) => t.type === type).length;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setDirTicketTypeFilter(type)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                        dirTicketTypeFilter === type
                          ? 'bg-[#02294E] text-white border-[#02294E]'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {TICKET_TYPE_META[type].shortLabel} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="bg-white border border-slate-200 divide-y divide-slate-200">
                {store.tickets
                  .filter(
                    (tk) => dirTicketTypeFilter === 'all' || tk.type === dirTicketTypeFilter
                  )
                  .map((tk) => (
                    <div
                      key={tk.id}
                      className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF9F6]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="font-eiu-serif text-sm font-bold text-[#133F68]">
                            {tk.ticketCode}
                          </span>
                          <span className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-[#EAE3D2]/65 text-[#02294E]">
                            {TICKET_TYPE_META[tk.type].shortLabel}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getToneClasses(
                              TICKET_STATUS_META[tk.status].tone
                            )}`}
                          >
                            {TICKET_STATUS_META[tk.status].label}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSheetActionNote('');
                            setActiveSheet({ kind: 'ticket', id: tk.id });
                          }}
                          className="text-left font-eiu-display text-sm font-bold text-[#02294E] hover:text-[#0054A6]"
                        >
                          {cleanDisplayText(tk.title)}
                        </button>
                        <div className="text-xs text-slate-600 mt-1">
                          Đề nghị: {tk.requesterUnit} · Xử lý: {tk.handlerUnit} ·{' '}
                          <span className="font-medium text-[#133F68]">
                            {cleanDisplayText(tk.slaLabel)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {tk.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => store.advanceTicketStatus(tk.id)}
                            className="rounded px-3 py-1.5 text-xs font-semibold bg-[#0054A6] text-white hover:bg-[#133F68]"
                          >
                            Duyệt tiếp
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSheetActionNote('');
                            setActiveSheet({ kind: 'ticket', id: tk.id });
                          }}
                          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#133F68] hover:border-[#0054A6]"
                        >
                          Mở hồ sơ
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* TAB C: BROADCAST 25 CHI HỘI / 30 CLB & TASKS */}
          {directoryTab === 'tasks' && (
            <div className="space-y-5">
              {/* Broadcast Highlights */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {store.tasks
                  .filter((t) => t.isBroadcast)
                  .map((bc) => {
                    const total = bc.broadcastTotal ?? 1;
                    const completed = bc.broadcastCompleted ?? 0;
                    const pct = Math.min(100, Math.round((completed / total) * 100));
                    return (
                      <div key={bc.id} className="bg-white border border-slate-200 p-5">
                        <div className="flex items-start justify-between gap-3">
                          <h2 className="font-eiu-display text-sm font-bold text-[#02294E] leading-snug">
                            {cleanDisplayText(bc.title)}
                          </h2>
                          <span className="font-eiu-serif text-lg font-bold text-[#0054A6] tabular-nums shrink-0">
                            {completed}/{total}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                          {bc.broadcastTargetLabel} · Hạn {bc.dueDateLabel} · Phụ trách: {bc.assigneeName}
                        </p>
                        <div className="mt-3 h-2 bg-slate-200 overflow-hidden">
                          <div className="h-full bg-[#0054A6]" style={{ width: `${pct}%` }} />
                        </div>

                        {bc.broadcastUnits && (
                          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                            {bc.broadcastUnits.slice(0, 6).map((u) => (
                              <div
                                key={u.unitCode}
                                className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#FAF9F6] border border-slate-200/80"
                              >
                                <span className="truncate font-medium text-slate-800">
                                  {u.unitName}
                                </span>
                                <span
                                  className={`text-[10.5px] font-semibold shrink-0 ${
                                    u.submitted ? 'text-[#2E521D]' : 'text-[#9E0024]'
                                  }`}
                                >
                                  {u.submitted ? 'Đã nộp' : 'Chưa nộp'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="mt-4 flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-600">
                            Hoàn thành {pct}% chỉ tiêu
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSheetActionNote('');
                              setActiveSheet({ kind: 'task', id: bc.id });
                            }}
                            className="text-xs font-semibold text-[#0054A6] hover:underline"
                          >
                            Xem danh sách chi tiết
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>

              {/* All Tasks List */}
              <div className="bg-white border border-slate-200 divide-y divide-slate-200">
                {store.tasks.map((task) => {
                  const doneChecks = task.checklist.filter((c) => c.done).length;
                  return (
                    <div
                      key={task.id}
                      className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF9F6]"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-0.5">
                          <span className="font-eiu-serif text-xs font-bold text-[#133F68]">
                            {task.code}
                          </span>
                          <span className="rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                            {TASK_STATUS_META[task.status].label}
                          </span>
                          <span className="font-eiu-serif text-xs text-slate-600 tabular-nums">
                            Hạn {task.dueDateLabel}
                          </span>
                          <span className="text-xs text-slate-600 tabular-nums">
                            Checklist {doneChecks}/{task.checklist.length}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSheetActionNote('');
                            setActiveSheet({ kind: 'task', id: task.id });
                          }}
                          className="text-left font-eiu-display text-sm font-bold text-[#02294E] hover:text-[#0054A6]"
                        >
                          {cleanDisplayText(task.title)}
                        </button>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {task.status !== 'done' && (
                          <button
                            type="button"
                            onClick={() =>
                              store.moveTaskStatus(task.id, getNextTaskStatus(task.status))
                            }
                            className="rounded border border-[#0054A6]/40 px-3 py-1.5 text-xs font-semibold text-[#0054A6] bg-white hover:bg-[#0054A6]/5"
                          >
                            Chuyển: {TASK_STATUS_META[getNextTaskStatus(task.status)].shortLabel}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSheetActionNote('');
                            setActiveSheet({ kind: 'task', id: task.id });
                          }}
                          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#133F68]"
                        >
                          Mở chi tiết
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB D: PAPERLESS MEETINGS */}
          {directoryTab === 'meetings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {store.meetings.map((mtg) => {
                const checkedIn = mtg.checkedInPersonaIds.includes(store.activePersona.id);
                return (
                  <div key={mtg.id} className="bg-white border border-slate-200 p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h2 className="font-eiu-display text-base font-bold text-[#02294E] leading-snug">
                          {cleanDisplayText(mtg.title)}
                        </h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold shrink-0 ${
                            mtg.status === 'ongoing'
                              ? 'bg-[#51803A]/15 text-[#2E521D]'
                              : 'bg-[#133F68]/10 text-[#133F68]'
                          }`}
                        >
                          {mtg.status === 'ongoing' ? 'Đang họp' : 'Sắp tới'}
                        </span>
                      </div>
                      <div className="font-eiu-serif text-xs text-slate-600 tabular-nums">
                        {mtg.code} · {mtg.dateLabel} ({mtg.startTime}–{mtg.endTime}) · {mtg.location}
                      </div>
                      <p className="text-xs text-slate-600 mt-2">
                        Chủ tọa: {mtg.chairName} · Điểm danh: {mtg.checkedInCount}/{mtg.attendeeCount} đ/c · {mtg.documents.length} tài liệu số · {mtg.resolutions.length} nghị quyết
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2">
                      {!checkedIn ? (
                        <button
                          type="button"
                          onClick={() => store.checkInMeeting(mtg.id)}
                          className="rounded px-3 py-1.5 text-xs font-semibold bg-[#51803A] text-white hover:bg-[#3f672c]"
                        >
                          Điểm danh QR
                        </button>
                      ) : (
                        <span className="rounded-full px-2.5 py-1 text-xs font-semibold bg-[#51803A]/12 text-[#2E521D]">
                          Đã điểm danh
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setActiveSheet({
                            kind: 'meeting',
                            id: mtg.id,
                            focusSection: 'resolutions',
                          })
                        }
                        className="rounded bg-[#02294E] text-white px-3 py-1.5 text-xs font-semibold hover:bg-[#133F68]"
                      >
                        Mở phòng họp và Biểu quyết
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      )}

      {/* ====================================================================
          FORMAL ACADEMIC DOCUMENT SHEET MODAL (NOTION PAGE × EIU DOCUMENT)
          ==================================================================== */}
      {activeSheetEntity && (
        <div
          className="fixed inset-0 z-50 portal-modal-scrim flex items-start justify-center overflow-y-auto p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveSheet(null);
          }}
        >
          <article className="portal-modal-sheet w-full max-w-[820px] bg-white border border-slate-300 border-t-4 border-t-[#02294E] my-4 sm:my-8 shadow-2xl">
            {/* Top Sheet Utility Bar */}
            <div className="px-6 sm:px-9 py-3.5 bg-[#FAF9F6] border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-eiu-serif font-bold text-[#02294E] tabular-nums">
                  {activeSheetEntity.kind === 'plan' && activeSheetEntity.data.planCode}
                  {activeSheetEntity.kind === 'ticket' && activeSheetEntity.data.ticketCode}
                  {activeSheetEntity.kind === 'task' && activeSheetEntity.data.code}
                  {activeSheetEntity.kind === 'announcement' && activeSheetEntity.data.docCode}
                  {activeSheetEntity.kind === 'meeting' && activeSheetEntity.data.code}
                  {activeSheetEntity.kind === 'calendar' &&
                    formatDateDot(activeSheetEntity.data.date)}
                </span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-600 font-medium">
                  {activeSheetEntity.kind === 'plan' && 'Hồ sơ Kế hoạch trình 6 bước'}
                  {activeSheetEntity.kind === 'ticket' &&
                    TICKET_TYPE_META[activeSheetEntity.data.type].label}
                  {activeSheetEntity.kind === 'task' && 'Hồ sơ Tác vụ E-Office'}
                  {activeSheetEntity.kind === 'announcement' && 'Thông báo chỉ đạo điều hành'}
                  {activeSheetEntity.kind === 'meeting' && 'Hồ sơ Phòng họp không giấy'}
                  {activeSheetEntity.kind === 'calendar' &&
                    CALENDAR_CATEGORY_META[activeSheetEntity.data.category].label}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                aria-label="Đóng văn bản"
                className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-[#C10230] hover:border-[#C10230]"
              >
                <X className="w-3.5 h-3.5" />
                <span>Đóng</span>
              </button>
            </div>

            {/* Sheet Body */}
            <div className="px-6 sm:px-9 py-7 space-y-6">
              {/* ---------------- PLAN DOCUMENT SHEET ---------------- */}
              {activeSheetEntity.kind === 'plan' && (() => {
                const plan = activeSheetEntity.data;
                const room = getRoomByCode(plan.roomCode);
                const stageMeta = PLAN_STAGE_META[plan.stage];
                const currentStepNumber = stageMeta.stepNumber;

                return (
                  <>
                    <div>
                      <h2 className="font-eiu-display text-xl sm:text-2xl font-bold text-[#02294E] leading-snug">
                        {cleanDisplayText(plan.title)}
                      </h2>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${getToneClasses(
                            stageMeta.tone
                          )}`}
                        >
                          {stageMeta.shortLabel} · {cleanDisplayText(stageMeta.label)}
                        </span>
                        <span className="font-eiu-serif text-xs font-bold px-2.5 py-1 bg-[#EAE3D2]/60 text-[#02294E]">
                          Phiên bản v{plan.currentVersion}
                        </span>
                      </div>
                    </div>

                    {/* Metadata Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-[#FAF9F6] border border-slate-200 text-xs">
                      <div>
                        <span className="text-slate-600">Đơn vị trình: </span>
                        <strong className="text-[#02294E]">{cleanDisplayText(plan.submittingUnit)}</strong>
                      </div>
                      <div>
                        <span className="text-slate-600">Người nộp: </span>
                        <strong className="text-[#02294E]">{plan.submitterName}</strong>
                      </div>
                      <div>
                        <span className="text-slate-600">Ngày tổ chức: </span>
                        <strong className="font-eiu-serif text-[13px] text-[#02294E] tabular-nums">
                          {plan.eventDateLabel}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-600">Địa điểm EIU: </span>
                        <strong className="text-[#02294E]">
                          {room ? `${room.name} (${room.code})` : 'Chưa gắn phòng'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-600">Dự toán kinh phí: </span>
                        <strong className="font-eiu-serif text-[13px] text-[#133F68] tabular-nums">
                          {formatVndCurrency(plan.budgetVnd)}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-600">Thẩm quyền ký: </span>
                        <strong className="text-[#02294E]">
                          {plan.signingAuthority} ({plan.signerName})
                        </strong>
                      </div>
                      {plan.hasVolunteerDays && plan.volunteerDaysProposal && (
                        <div className="sm:col-span-2 pt-2 border-t border-slate-200/80">
                          <span className="text-slate-600">Đề xuất Ngày tình nguyện (QĐ 09 và QĐ 28): </span>
                          <span className="font-medium text-[#2E521D]">
                            {cleanDisplayText(plan.volunteerDaysProposal)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* 6-Stage Plan -> BGH Timeline */}
                    <section>
                      <h3 className="font-eiu-display text-sm font-bold text-[#133F68] mb-3">
                        Tiến trình Trình duyệt 06 Bước và Vòng phản hồi Ban Giám hiệu
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5">
                        {PLAN_STAGE_ORDER.map((st, idx) => {
                          const stepNum = idx + 1;
                          const isCompleted =
                            plan.stage === 'approved' ||
                            (plan.stage !== 'bgh_revision_needed' && stepNum < currentStepNumber) ||
                            (plan.stage === 'bgh_revision_needed' && stepNum <= 4);
                          const isCurrent =
                            plan.stage === st ||
                            (plan.stage === 'bgh_revision_needed' && st === 'submitted_to_bgh');
                          return (
                            <div
                              key={st}
                              className={`p-2.5 border text-[11px] ${
                                isCurrent && plan.stage === 'bgh_revision_needed'
                                  ? 'bg-[#C10230]/10 border-[#C10230] text-[#9E0024]'
                                  : isCurrent
                                    ? 'bg-[#02294E] border-[#02294E] text-white'
                                    : isCompleted
                                      ? 'bg-[#51803A]/10 border-[#51803A]/40 text-[#2E521D]'
                                      : 'bg-slate-50 border-slate-200 text-slate-600'
                              }`}
                            >
                              <div className="font-eiu-serif font-bold">Bước {stepNum}</div>
                              <div className="mt-0.5 font-semibold leading-tight">
                                {PLAN_STAGE_META[st].shortLabel.replace(/^B\d\s·\s/, '')}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {plan.bghFeedback && (
                        <div
                          className={`mt-3 p-3.5 border text-xs leading-relaxed ${
                            plan.stage === 'bgh_revision_needed'
                              ? 'bg-[#C10230]/[0.06] border-[#C10230]/40 text-slate-900'
                              : 'bg-[#FAF9F6] border-slate-200 text-slate-700'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                            <span className="font-semibold text-[#9E0024]">
                              Phản hồi từ {plan.bghFeedback.reviewer}
                            </span>
                            <span className="font-eiu-serif text-slate-600 tabular-nums">
                              {plan.bghFeedback.returnedAt}
                              {plan.bghFeedback.resolvedInVersion
                                ? ` · Đã khắc phục ở v${plan.bghFeedback.resolvedInVersion}`
                                : ' · Đang chờ nộp bản sửa trình lại BTK'}
                            </span>
                          </div>
                          <p>{cleanDisplayText(plan.bghFeedback.note)}</p>
                        </div>
                      )}
                    </section>

                    {/* Parallel Review + Office Format Review */}
                    <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3 bg-[#FAF9F6] border border-slate-200 text-xs">
                        <div className="font-semibold text-[#133F68]">Thẩm định Cụm trưởng</div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          {plan.parallelFeedback.clusterReview.reviewer}
                        </div>
                        <p className="mt-1.5 text-slate-800 leading-relaxed">
                          {cleanDisplayText(plan.parallelFeedback.clusterReview.note)}
                        </p>
                      </div>
                      <div className="p-3 bg-[#FAF9F6] border border-slate-200 text-xs">
                        <div className="font-semibold text-[#133F68]">Thẩm định Ban chuyên môn</div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          {plan.parallelFeedback.deptReview.reviewer}
                        </div>
                        <p className="mt-1.5 text-slate-800 leading-relaxed">
                          {cleanDisplayText(plan.parallelFeedback.deptReview.note)}
                        </p>
                      </div>
                      <div className="p-3 bg-[#FAF9F6] border border-slate-200 text-xs">
                        <div className="font-semibold text-[#133F68]">Rà soát Văn phòng 206.B06</div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          {plan.officeFormatNote.reviewer}
                        </div>
                        <p className="mt-1.5 text-slate-800 leading-relaxed">
                          {cleanDisplayText(plan.officeFormatNote.note)}
                        </p>
                      </div>
                    </section>

                    {/* Version History (v1 / v2 ...) */}
                    <section>
                      <h3 className="font-eiu-display text-sm font-bold text-[#133F68] mb-2.5">
                        Lịch sử Phiên bản Văn bản ({plan.versions.length})
                      </h3>
                      <div className="border border-slate-200 divide-y divide-slate-200">
                        {plan.versions.map((ver) => (
                          <div key={ver.version} className="px-4 py-3 text-xs bg-white">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-[#02294E]">
                                {cleanDisplayText(ver.label)}
                              </span>
                              <span className="font-eiu-serif text-slate-600 tabular-nums">
                                {ver.updatedAt} · {ver.updatedBy}
                              </span>
                            </div>
                            <p className="text-slate-700 mt-1">{cleanDisplayText(ver.changeSummary)}</p>
                            <div className="mt-1 font-eiu-serif text-[#0054A6]">
                              {ver.documentFileName}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>

                    {/* Full Plan Action Controls */}
                    {plan.stage !== 'approved' && (
                      <section className="p-4 bg-[#F4F8FC] border border-[#0054A6]/25 space-y-3">
                        <h3 className="font-eiu-display text-sm font-bold text-[#02294E]">
                          Thao tác Phê duyệt và Điều chuyển Hồ sơ
                        </h3>
                        <input
                          type="text"
                          value={sheetActionNote}
                          onChange={(e) => setSheetActionNote(e.target.value)}
                          placeholder="Ghi chú thẩm định, lý do trả sửa hoặc nội dung góp ý BGH (tùy chọn)..."
                          className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              store.advancePlanStage(plan.id, sheetActionNote);
                              setSheetActionNote('');
                            }}
                            className="portal-press inline-flex items-center gap-1.5 rounded px-4 py-2 min-h-[38px] text-xs font-semibold bg-[#02294E] text-white hover:bg-[#133F68]"
                          >
                            <Check className="w-3.5 h-3.5 text-[#FCB900]" />
                            <span>{stageMeta.nextActionLabel}</span>
                          </button>

                          {(plan.stage === 'submitted_to_bgh' ||
                            plan.stage === 'btk_review') && (
                            <button
                              type="button"
                              onClick={() => {
                                store.requestPlanBghRevision(plan.id, sheetActionNote);
                                setSheetActionNote('');
                              }}
                              className="portal-press inline-flex items-center gap-1.5 rounded px-3.5 py-2 min-h-[38px] text-xs font-semibold border border-[#C10230] text-[#9E0024] bg-white hover:bg-[#C10230]/5"
                            >
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>Ghi nhận BGH góp ý điều chỉnh</span>
                            </button>
                          )}

                          {plan.stage !== 'unit_submitted' && (
                            <button
                              type="button"
                              onClick={() => {
                                store.returnPlanStage(plan.id, sheetActionNote);
                                setSheetActionNote('');
                              }}
                              className="rounded px-3.5 py-2 min-h-[38px] text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:border-slate-500"
                            >
                              Trả về bước trước
                            </button>
                          )}
                        </div>
                      </section>
                    )}

                    <ContextualCommentThread
                      comments={plan.comments}
                      onSubmit={(text) => store.addPlanComment(plan.id, text)}
                      placeholder="Nhập nhận xét hoặc @tag cán bộ phụ trách..."
                    />
                  </>
                );
              })()}

              {/* ---------------- TICKET DOCUMENT SHEET ---------------- */}
              {activeSheetEntity.kind === 'ticket' && (() => {
                const tk = activeSheetEntity.data;
                const statusMeta = TICKET_STATUS_META[tk.status];
                const room = getRoomByCode(tk.roomBooking?.roomCode);

                return (
                  <>
                    <div>
                      <h2 className="font-eiu-display text-xl sm:text-2xl font-bold text-[#02294E] leading-snug">
                        {cleanDisplayText(tk.title)}
                      </h2>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${getToneClasses(
                            statusMeta.tone
                          )}`}
                        >
                          {statusMeta.label}
                        </span>
                        <span className="rounded-full px-3 py-1 text-xs font-semibold bg-[#EAE3D2]/65 text-[#02294E]">
                          {cleanDisplayText(tk.slaLabel)}
                        </span>
                      </div>
                    </div>

                    <p className="text-sm text-slate-800 leading-relaxed">
                      {cleanDisplayText(tk.description)}
                    </p>

                    {/* 3-Step Ticket Timeline */}
                    <section>
                      <h3 className="font-eiu-display text-sm font-bold text-[#133F68] mb-2.5">
                        Luồng xử lý Ticket
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {tk.steps.map((st, idx) => (
                          <div
                            key={st.label}
                            className={`p-3 border text-xs ${
                              st.status === 'done'
                                ? 'bg-[#51803A]/10 border-[#51803A]/35 text-[#2E521D]'
                                : st.status === 'current'
                                  ? 'bg-[#02294E] border-[#02294E] text-white'
                                  : 'bg-slate-50 border-slate-200 text-slate-600'
                            }`}
                          >
                            <div className="font-eiu-serif font-bold">Bước {idx + 1}</div>
                            <div className="font-semibold mt-0.5">{st.label}</div>
                            <div
                              className={`mt-1 text-[11px] ${
                                st.status === 'current' ? 'text-[#DED1BE]' : 'opacity-80'
                              }`}
                            >
                              {st.owner}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>

                    {/* Specialized Ticket Payload */}
                    {tk.roomBooking && (
                      <div className="p-4 bg-[#FAF9F6] border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div>
                          <span className="text-slate-600">Phòng đăng ký: </span>
                          <strong className="text-[#02294E]">
                            {room ? `${room.name} (${room.code})` : tk.roomBooking.roomCode}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-600">Thời gian: </span>
                          <strong className="font-eiu-serif text-[13px] text-[#02294E] tabular-nums">
                            {formatIsoDateVi(tk.roomBooking.date)} ({tk.roomBooking.startTime}–
                            {tk.roomBooking.endTime})
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-600">Quy mô dự kiến: </span>
                          <strong className="tabular-nums">{tk.roomBooking.expectedAttendees} người</strong>
                        </div>
                        {tk.roomBooking.attachedPlanCode && (
                          <div>
                            <span className="text-slate-600">Kế hoạch đính kèm: </span>
                            <strong className="font-eiu-serif text-[#0054A6]">
                              {tk.roomBooking.attachedPlanCode}
                            </strong>
                          </div>
                        )}
                      </div>
                    )}

                    {tk.gcnDetails && (
                      <div className="p-4 bg-[#FAF9F6] border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div>
                          <span className="text-slate-600">Dự thảo Quyết định: </span>
                          <strong className="font-eiu-serif text-[#02294E]">
                            {tk.gcnDetails.decisionNumberDraft}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-600">Số lượng E-Certificate: </span>
                          <strong className="tabular-nums">{tk.gcnDetails.studentCount} sinh viên</strong>
                        </div>
                        <div>
                          <span className="text-slate-600">Quy chuẩn Phụ lục 1: </span>
                          <strong className="text-[#2E521D]">
                            {tk.gcnDetails.sortedByMssv ? 'Đã sắp tăng dần MSSV' : 'Cần kiểm tra MSSV'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-600">Tiến độ SLA 07 ngày làm việc: </span>
                          <strong className="tabular-nums text-[#9E0024]">
                            {tk.gcnDetails.workingDaysElapsed}/07 ngày
                          </strong>
                        </div>
                      </div>
                    )}

                    {tk.eventPublishDetails && (
                      <div className="p-4 bg-[#FAF9F6] border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div>
                          <span className="text-slate-600">Đích công khai: </span>
                          <strong className="font-eiu-serif text-[#0054A6]">
                            {tk.eventPublishDetails.targetRoute}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-600">Tiêu chuẩn SV5T: </span>
                          <strong>{tk.eventPublishDetails.sv5tCriterion}</strong>
                        </div>
                        <div>
                          <span className="text-slate-600">Hạn mức đăng ký: </span>
                          <strong className="tabular-nums">
                            {tk.eventPublishDetails.maxParticipants} sinh viên
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-600">Mở cổng lúc: </span>
                          <strong className="font-eiu-serif tabular-nums">
                            {tk.eventPublishDetails.registrationOpenAt}
                          </strong>
                        </div>
                      </div>
                    )}

                    {tk.mediaDetails && (
                      <div className="p-4 bg-[#FAF9F6] border border-slate-200 text-xs space-y-2">
                        <div>
                          <span className="text-slate-600">Tiểu ban thực hiện: </span>
                          <strong>{tk.mediaDetails.subteams.join(', ')}</strong>
                        </div>
                        <div>
                          <span className="text-slate-600">Sản phẩm bàn giao: </span>
                          <ul className="mt-1 list-disc list-inside space-y-0.5 text-slate-800">
                            {tk.mediaDetails.deliverables.map((d) => (
                              <li key={d}>{d}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    {tk.officeAdminDetails && (
                      <div className="p-4 bg-[#FAF9F6] border border-slate-200 text-xs">
                        <div className="font-semibold text-[#133F68] mb-1">
                          Danh mục tài sản và thủ tục hành chính 206.B06
                        </div>
                        <ul className="list-disc list-inside space-y-0.5 text-slate-800">
                          {tk.officeAdminDetails.items.map((it) => (
                            <li key={it}>{it}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {tk.orgPersonnelDetails && (
                      <div className="p-4 bg-[#FAF9F6] border border-slate-200 text-xs">
                        <div className="font-semibold text-[#133F68]">
                          {tk.orgPersonnelDetails.unitName}
                        </div>
                        <p className="mt-1 text-slate-800">
                          {tk.orgPersonnelDetails.changeSummary}
                        </p>
                      </div>
                    )}

                    {/* Action Controls */}
                    {tk.status !== 'approved' && (
                      <section className="p-4 bg-[#F4F8FC] border border-[#0054A6]/25 space-y-3">
                        <input
                          type="text"
                          value={sheetActionNote}
                          onChange={(e) => setSheetActionNote(e.target.value)}
                          placeholder="Ghi chú xử lý hoặc yêu cầu bổ sung minh chứng..."
                          className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              store.advanceTicketStatus(tk.id, sheetActionNote);
                              setSheetActionNote('');
                            }}
                            className="portal-press inline-flex items-center gap-1.5 rounded px-4 py-2 min-h-[38px] text-xs font-semibold bg-[#0054A6] text-white hover:bg-[#133F68]"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{statusMeta.nextActionLabel}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              store.returnTicket(tk.id, sheetActionNote);
                              setSheetActionNote('');
                            }}
                            className="rounded px-3.5 py-2 min-h-[38px] text-xs font-semibold border border-[#C10230]/40 text-[#9E0024] bg-white hover:bg-[#C10230]/5"
                          >
                            Yêu cầu bổ sung hồ sơ
                          </button>
                        </div>
                      </section>
                    )}

                    <ContextualCommentThread
                      comments={tk.comments}
                      onSubmit={(text) => store.addTicketComment(tk.id, text)}
                      placeholder="Trao đổi với đầu mối xử lý hoặc @tag Văn phòng 206.B06..."
                    />
                  </>
                );
              })()}

              {/* ---------------- TASK DOCUMENT SHEET ---------------- */}
              {activeSheetEntity.kind === 'task' && (() => {
                const task = activeSheetEntity.data;
                return (
                  <>
                    <div>
                      <h2 className="font-eiu-display text-xl sm:text-2xl font-bold text-[#02294E] leading-snug">
                        {cleanDisplayText(task.title)}
                      </h2>
                      <p className="mt-2 text-xs text-slate-600">
                        Phụ trách: <strong className="text-[#02294E]">{task.assigneeName}</strong> ({task.assigneeUnit}) · Hạn chót:{' '}
                        <strong className="font-eiu-serif text-[13px] text-[#9E0024] tabular-nums">
                          {task.dueDateLabel}
                        </strong>
                      </p>
                    </div>

                    <p className="text-sm text-slate-800 leading-relaxed">
                      {cleanDisplayText(task.description)}
                    </p>

                    {/* Status Switcher */}
                    <section>
                      <h3 className="font-eiu-display text-sm font-bold text-[#133F68] mb-2">
                        Cập nhật trạng thái triển khai
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {(['todo', 'in_progress', 'review', 'done'] as TaskStatus[]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => store.moveTaskStatus(task.id, st)}
                            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border ${
                              task.status === st
                                ? 'bg-[#02294E] text-white border-[#02294E]'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            {TASK_STATUS_META[st].label}
                          </button>
                        ))}
                      </div>
                    </section>

                    {/* Interactive Checklist */}
                    <section>
                      <h3 className="font-eiu-display text-sm font-bold text-[#133F68] mb-2">
                        Danh mục đầu việc con ({task.checklist.filter((c) => c.done).length}/
                        {task.checklist.length})
                      </h3>
                      <div className="border border-slate-200 divide-y divide-slate-200">
                        {task.checklist.map((ck) => (
                          <button
                            key={ck.id}
                            type="button"
                            onClick={() => store.toggleTaskChecklistItem(task.id, ck.id)}
                            className="w-full text-left px-4 py-2.5 flex items-center gap-3 hover:bg-[#FAF9F6] text-xs"
                          >
                            {ck.done ? (
                              <CheckSquare className="w-4 h-4 text-[#51803A] shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <span
                              className={
                                ck.done ? 'line-through text-slate-500' : 'text-slate-900 font-medium'
                              }
                            >
                              {ck.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </section>

                    {/* Broadcast Unit Roster */}
                    {task.isBroadcast && task.broadcastUnits && (
                      <section>
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-eiu-display text-sm font-bold text-[#133F68]">
                            Theo dõi nộp báo cáo · {task.broadcastTargetLabel}
                          </h3>
                          <span className="font-eiu-serif text-sm font-bold text-[#0054A6] tabular-nums">
                            {task.broadcastCompleted}/{task.broadcastTotal} đơn vị
                          </span>
                        </div>
                        <div className="border border-slate-200 divide-y divide-slate-200">
                          {task.broadcastUnits.map((u) => (
                            <div
                              key={u.unitCode}
                              className="px-4 py-2 flex items-center justify-between text-xs"
                            >
                              <div>
                                <span className="font-semibold text-[#02294E]">{u.unitName}</span>
                                <span className="text-slate-600 ml-2">({u.cluster})</span>
                              </div>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                  u.submitted
                                    ? 'bg-[#51803A]/12 text-[#2E521D]'
                                    : 'bg-[#C10230]/10 text-[#9E0024]'
                                }`}
                              >
                                {u.submitted ? `Đã nộp · ${u.submittedAt}` : 'Chưa nộp'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    <ContextualCommentThread
                      comments={task.comments}
                      onSubmit={(text) => store.addTaskComment(task.id, text)}
                      placeholder="Cập nhật tiến độ hoặc @tag đồng chí phối hợp..."
                    />
                  </>
                );
              })()}

              {/* ---------------- ANNOUNCEMENT DOCUMENT SHEET ---------------- */}
              {activeSheetEntity.kind === 'announcement' && (() => {
                const ann = activeSheetEntity.data;
                const hasRead = ann.readByIds.includes(store.activePersona.id);
                const readCount = Math.min(
                  ann.totalRecipients,
                  ann.baseReadCount + Math.max(0, ann.readByIds.length - 2)
                );

                return (
                  <>
                    <div>
                      <h2 className="font-eiu-display text-xl sm:text-2xl font-bold text-[#02294E] leading-snug">
                        {cleanDisplayText(ann.title)}
                      </h2>
                      <p className="mt-2 text-xs text-slate-600">
                        Ban hành: <strong className="text-[#02294E]">{ann.issuerUnit}</strong> ({ann.issuerName}) ·{' '}
                        <span className="font-eiu-serif tabular-nums">{ann.publishedAt}</span>
                      </p>
                    </div>

                    <div className="p-5 bg-[#FAF9F6] border border-slate-200 text-sm leading-relaxed text-slate-800 space-y-3">
                      <p className="font-medium text-[#02294E]">{cleanDisplayText(ann.summary)}</p>
                      <p>{cleanDisplayText(ann.body)}</p>
                    </div>

                    <div className="p-4 bg-[#F4F8FC] border border-[#0054A6]/25 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-slate-700">
                        Đối tượng tiếp nhận: <strong>{ann.audienceLabel}</strong> · Đã xác nhận:{' '}
                        <strong className="font-eiu-serif text-[#02294E] tabular-nums">
                          {readCount}/{ann.totalRecipients} đ/c
                        </strong>
                      </div>
                      {!hasRead ? (
                        <button
                          type="button"
                          onClick={() => store.confirmAnnouncementRead(ann.id)}
                          className="portal-press inline-flex items-center gap-1.5 rounded px-4 py-2 text-xs font-semibold bg-[#51803A] text-white hover:bg-[#3f672c]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Xác nhận đã nắm nội dung</span>
                        </button>
                      ) : (
                        <span className="rounded-full px-3 py-1 text-xs font-semibold bg-[#51803A]/15 text-[#2E521D]">
                          {store.activePersona.honorificName} đã xác nhận tiếp nhận
                        </span>
                      )}
                    </div>

                    <ContextualCommentThread
                      comments={ann.comments}
                      onSubmit={(text) => store.addAnnouncementComment(ann.id, text)}
                      placeholder="Phản hồi tình hình triển khai tại đơn vị hoặc @tag đầu mối..."
                    />
                  </>
                );
              })()}

              {/* ---------------- PAPERLESS MEETING SHEET ---------------- */}
              {activeSheetEntity.kind === 'meeting' && (() => {
                const mtg = activeSheetEntity.data;
                const checkedIn = mtg.checkedInPersonaIds.includes(store.activePersona.id);

                return (
                  <>
                    <div>
                      <h2 className="font-eiu-display text-xl sm:text-2xl font-bold text-[#02294E] leading-snug">
                        {cleanDisplayText(mtg.title)}
                      </h2>
                      <p className="mt-2 text-xs text-slate-600 tabular-nums">
                        {mtg.dateLabel} ({mtg.startTime}–{mtg.endTime}) · {mtg.location} · Chủ tọa:{' '}
                        <strong className="text-[#02294E]">{mtg.chairName}</strong>
                      </p>
                    </div>

                    <div className="p-4 bg-[#FAF9F6] border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-slate-700">
                        Điểm danh đại biểu:{' '}
                        <strong className="font-eiu-serif text-sm text-[#02294E] tabular-nums">
                          {mtg.checkedInCount}/{mtg.attendeeCount} đồng chí
                        </strong>
                      </div>
                      {!checkedIn ? (
                        <button
                          type="button"
                          onClick={() => store.checkInMeeting(mtg.id)}
                          className="portal-press inline-flex items-center gap-1.5 rounded px-4 py-2 text-xs font-semibold bg-[#51803A] text-white hover:bg-[#3f672c]"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          <span>Điểm danh QR tham dự</span>
                        </button>
                      ) : (
                        <span className="rounded-full px-3 py-1 text-xs font-semibold bg-[#51803A]/15 text-[#2E521D]">
                          Đã điểm danh tham dự phiên họp
                        </span>
                      )}
                    </div>

                    {/* Agenda & Digital Documents */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <section className="p-4 border border-slate-200 bg-white">
                        <h3 className="font-eiu-display text-sm font-bold text-[#133F68] mb-2">
                          Chương trình nghị sự
                        </h3>
                        <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-800 leading-relaxed">
                          {mtg.agenda.map((ag) => (
                            <li key={ag}>{ag}</li>
                          ))}
                        </ol>
                      </section>
                      <section className="p-4 border border-slate-200 bg-white">
                        <h3 className="font-eiu-display text-sm font-bold text-[#133F68] mb-2">
                          Tài liệu họp không giấy ({mtg.documents.length})
                        </h3>
                        <div className="space-y-2">
                          {mtg.documents.map((doc) => (
                            <div
                              key={doc.id}
                              className="p-2.5 bg-[#FAF9F6] border border-slate-200/80 text-xs"
                            >
                              <div className="font-semibold text-[#02294E]">{doc.title}</div>
                              <div className="font-eiu-serif text-slate-600 mt-0.5 tabular-nums">
                                {doc.code} · {doc.size}
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                    </div>

                    {/* Online Resolution Voting */}
                    <section>
                      <h3 className="font-eiu-display text-sm font-bold text-[#133F68] mb-3 flex items-center gap-2">
                        <Vote className="w-4 h-4 text-[#0054A6]" />
                        <span>Biểu quyết Nghị quyết trực tuyến</span>
                      </h3>
                      <div className="space-y-3">
                        {mtg.resolutions.map((res) => {
                          const myVote = res.votedByPersona[store.activePersona.id];
                          return (
                            <div key={res.id} className="p-4 border border-slate-200 bg-[#FAF9F6]">
                              <div className="text-xs font-semibold text-[#02294E] leading-relaxed">
                                {res.title}
                              </div>
                              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-2">
                                  {(
                                    [
                                      { key: 'agree', label: `Đồng ý (${res.agreeCount})`, activeCls: 'bg-[#51803A] text-white border-[#51803A]' },
                                      { key: 'disagree', label: `Không đồng ý (${res.disagreeCount})`, activeCls: 'bg-[#C10230] text-white border-[#C10230]' },
                                      { key: 'abstain', label: `Ý kiến khác (${res.abstainCount})`, activeCls: 'bg-[#133F68] text-white border-[#133F68]' },
                                    ] as const
                                  ).map((opt) => (
                                    <button
                                      key={opt.key}
                                      type="button"
                                      onClick={() =>
                                        store.voteMeetingResolution(mtg.id, res.id, opt.key)
                                      }
                                      className={`rounded-full px-3 py-1 text-xs font-semibold border tabular-nums transition-colors ${
                                        myVote === opt.key
                                          ? opt.activeCls
                                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  ))}
                                </div>
                                {myVote && (
                                  <span className="text-[11px] font-semibold text-[#2E521D]">
                                    Đã ghi nhận phiếu biểu quyết của bạn
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  </>
                );
              })()}

              {/* ---------------- STANDALONE CALENDAR ITEM SHEET ---------------- */}
              {activeSheetEntity.kind === 'calendar' && (() => {
                const cal = activeSheetEntity.data;
                const catMeta = CALENDAR_CATEGORY_META[cal.category];
                return (
                  <>
                    <div>
                      <h2 className="font-eiu-display text-xl font-bold text-[#02294E] leading-snug">
                        {cleanDisplayText(cal.title)}
                      </h2>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className="rounded-full px-3 py-0.5 font-semibold"
                          style={{ backgroundColor: catMeta.bgHex, color: '#02294E' }}
                        >
                          {catMeta.label}
                        </span>
                        <span className="font-eiu-serif font-semibold text-[#133F68] tabular-nums">
                          {formatDateDot(cal.date)} · {cal.startTime} – {cal.endTime}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 bg-[#FAF9F6] border border-slate-200 text-xs space-y-2">
                      <div>
                        <span className="text-slate-600">Địa điểm: </span>
                        <strong className="text-[#02294E]">{cal.location}</strong>
                      </div>
                      <div>
                        <span className="text-slate-600">Đơn vị chủ trì: </span>
                        <strong className="text-[#02294E]">{cal.organizer}</strong>
                      </div>
                      <p className="pt-2 border-t border-slate-200 text-slate-800 text-sm leading-relaxed">
                        {cleanDisplayText(cal.description)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => store.exportCalendarItemIcs(cal)}
                        className="inline-flex items-center gap-1.5 rounded px-4 py-2 text-xs font-semibold bg-[#02294E] text-white hover:bg-[#133F68]"
                      >
                        <Download className="w-3.5 h-3.5 text-[#FCB900]" />
                        <span>Xuất tệp lịch chuẩn .ics</span>
                      </button>
                      {cal.roomCode && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSheet(null);
                            openRoomModal(cal.roomCode, cal.date);
                          }}
                          className="rounded border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#133F68]"
                        >
                          Đặt khung giờ khác tại {cal.roomCode}
                        </button>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          </article>
        </div>
      )}

      {/* ====================================================================
          CMD+K COMMAND PALETTE MODAL
          ==================================================================== */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 portal-modal-scrim flex items-start justify-center pt-[10vh] px-3"
          role="dialog"
          aria-modal="true"
          aria-label="Bảng lệnh và tìm kiếm nhanh"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPaletteOpen(false);
          }}
        >
          <div className="portal-modal-sheet w-full max-w-[620px] bg-white border border-slate-300 border-t-2 border-t-[#02294E] shadow-2xl">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-3">
              <Search className="w-4 h-4 text-[#0054A6] shrink-0" />
              <input
                ref={paletteInputRef}
                type="text"
                value={paletteQuery}
                onChange={(e) => {
                  setPaletteQuery(e.target.value);
                  setPaletteIdx(0);
                }}
                placeholder="Tìm kế hoạch, 08 phòng EIU, ticket, tác vụ, hoặc gõ lệnh nhanh..."
                className="flex-1 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-1.5 py-0.5 border border-slate-200 rounded"
              >
                Esc
              </button>
            </div>

            <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100">
              {paletteEntries.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-slate-600">
                  Không tìm thấy hồ sơ, phòng EIU hoặc lệnh phù hợp với &ldquo;{paletteQuery}&rdquo;.
                </div>
              ) : (
                paletteEntries.map((entry, idx) => {
                  const active = idx === clampedPaletteIdx;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onMouseEnter={() => setPaletteIdx(idx)}
                      onClick={entry.onSelect}
                      className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                        active ? 'bg-[#F0F6FC]' : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 bg-[#FAF9F6] border border-slate-200 inline-flex items-center justify-center shrink-0 text-[#133F68]">
                          {entry.icon === 'action' && <Plus className="w-3.5 h-3.5 text-[#0054A6]" />}
                          {entry.icon === 'plan' && <FileCheck2 className="w-3.5 h-3.5" />}
                          {entry.icon === 'ticket' && <Ticket className="w-3.5 h-3.5 text-[#C10230]" />}
                          {entry.icon === 'room' && <Building2 className="w-3.5 h-3.5 text-[#51803A]" />}
                          {entry.icon === 'task' && <ListChecks className="w-3.5 h-3.5" />}
                          {entry.icon === 'meeting' && <CalendarDays className="w-3.5 h-3.5" />}
                          {entry.icon === 'persona' && <Users className="w-3.5 h-3.5 text-[#A68556]" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[#02294E] truncate">
                            {entry.label}
                          </div>
                          <div className="text-[11px] text-slate-600 truncate">
                            {entry.group} · {entry.meta}
                          </div>
                        </div>
                      </div>
                      {active && (
                        <CornerDownLeft className="w-3.5 h-3.5 text-[#0054A6] shrink-0" />
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-4 py-2 bg-[#FAF9F6] border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-600">
              <span>Dùng phím mũi tên lên/xuống và Enter để chọn</span>
              <span className="font-eiu-serif font-semibold text-[#133F68]">
                {paletteEntries.length} kết quả
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          + ĐẶT 08 PHÒNG EIU MODAL (WITH LIVE detectRoomConflict)
          ==================================================================== */}
      {roomModalOpen && (
        <div
          className="fixed inset-0 z-50 portal-modal-scrim flex items-start justify-center overflow-y-auto p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRoomModalOpen(false);
          }}
        >
          <div className="portal-modal-sheet w-full max-w-[660px] bg-white border border-slate-300 border-t-4 border-t-[#02294E] my-4 sm:my-8 shadow-2xl">
            <div className="px-6 py-4 bg-[#FAF9F6] border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-eiu-display text-lg font-bold text-[#02294E]">
                  Đặt 08 Phòng và Không gian EIU
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Kiểm tra trùng lịch tự động trước khi gửi Văn phòng 206.B06 điều phối
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoomModalOpen(false)}
                aria-label="Đóng biểu mẫu đặt phòng"
                className="p-1.5 text-slate-600 hover:text-[#C10230]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitRoomBooking} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#133F68] mb-1.5">
                  Chọn phòng hoặc không gian EIU (08 địa điểm)
                </label>
                <select
                  value={bookRoomCode}
                  onChange={(e) => {
                    setBookRoomCode(e.target.value as EiuRoomCode);
                    setBookError(null);
                  }}
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                >
                  {EIU_BOOKABLE_ROOMS.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.code} · {r.name} ({r.capacityLabel} · {r.usage})
                    </option>
                  ))}
                </select>
                {selectedRoomMeta && (
                  <div className="mt-2 p-2.5 bg-[#FAF9F6] border border-slate-200 text-[11.5px] text-slate-700">
                    <div>
                      <strong className="text-[#02294E]">Trang thiết bị:</strong>{' '}
                      {selectedRoomMeta.equipment.join(', ')}
                    </div>
                    <div className="mt-1 text-slate-600">{selectedRoomMeta.coordinatorNote}</div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#133F68] mb-1">
                    Ngày sử dụng
                  </label>
                  <input
                    type="date"
                    required
                    value={bookDate}
                    onChange={(e) => {
                      setBookDate(e.target.value);
                      setBookError(null);
                    }}
                    className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#133F68] mb-1">
                    Giờ bắt đầu
                  </label>
                  <input
                    type="time"
                    required
                    value={bookStart}
                    onChange={(e) => {
                      setBookStart(e.target.value);
                      setBookError(null);
                    }}
                    className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#133F68] mb-1">
                    Giờ kết thúc
                  </label>
                  <input
                    type="time"
                    required
                    value={bookEnd}
                    onChange={(e) => {
                      setBookEnd(e.target.value);
                      setBookError(null);
                    }}
                    className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {/* Live Room Conflict Status Banner */}
              <div
                className={`p-3.5 border text-xs flex items-start gap-2.5 ${
                  liveRoomConflict.hasConflict
                    ? 'bg-[#C10230]/[0.07] border-[#C10230]/40 text-[#9E0024]'
                    : 'bg-[#51803A]/[0.09] border-[#51803A]/35 text-[#2E521D]'
                }`}
              >
                {liveRoomConflict.hasConflict ? (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold">{liveRoomConflict.message}</div>
                  {existingBookingsForModalRoom.length > 0 && (
                    <div className="mt-1.5 text-[11px] text-slate-700">
                      Các khung giờ đã khóa trong ngày tại {bookRoomCode}:{' '}
                      {existingBookingsForModalRoom
                        .map((b) => `${b.startTime}–${b.endTime} (${cleanDisplayText(b.title)})`)
                        .join('; ')}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#133F68] mb-1">
                    Số người tham dự dự kiến
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={600}
                    required
                    value={bookAttendees}
                    onChange={(e) => setBookAttendees(Number(e.target.value))}
                    className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#133F68] mb-1">
                    Đính kèm số hiệu Kế hoạch (nếu có)
                  </label>
                  <select
                    value={bookPlanCode}
                    onChange={(e) => setBookPlanCode(e.target.value)}
                    className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="">Không đính kèm kế hoạch</option>
                    {store.plans.map((p) => (
                      <option key={p.id} value={p.planCode}>
                        {p.planCode} · {cleanDisplayText(p.title).slice(0, 48)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#133F68] mb-1">
                  Nội dung sử dụng phòng
                </label>
                <input
                  type="text"
                  required
                  value={bookPurpose}
                  onChange={(e) => setBookPurpose(e.target.value)}
                  placeholder="Ví dụ: Tập huấn Kỹ năng Tổ chức Sự kiện Xanh cho BCH 25 Chi hội"
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500"
                />
              </div>

              {bookError && (
                <div className="text-xs font-semibold text-[#9E0024]">{bookError}</div>
              )}

              <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRoomModalOpen(false)}
                  className="rounded border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={liveRoomConflict.hasConflict}
                  className="portal-press rounded bg-[#02294E] hover:bg-[#133F68] text-white px-4 py-2 min-h-[38px] text-xs font-semibold disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  Gửi Ticket đặt phòng 206.B06
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
