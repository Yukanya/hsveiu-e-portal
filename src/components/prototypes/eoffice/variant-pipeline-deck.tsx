'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  Calendar as CalendarIcon,
  CalendarClock,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileCheck2,
  FileText,
  Filter,
  GitBranch,
  Gavel,
  Layers,
  LayoutGrid,
  List,
  MapPin,
  MessageSquare,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Ticket,
  Users,
  Vote,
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
  type ProtoAnnouncement,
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
} from './proto-data';

// ============================================================================
// VARIANT 2: PIPELINE DECK
// Horizontal Executive Context Bar + Full-Width 1280px Multi-Column Boards
// + Wide Right Slide-Over Detail Sheet (Base.vn Work+ / Request inspired)
// ============================================================================

type DeckTabId =
  | 'overview'
  | 'calendar'
  | 'plans'
  | 'tickets'
  | 'tasks'
  | 'meetings';

type CalendarViewMode = 'week' | 'month' | 'agenda';

type DrawerState =
  | { kind: 'none' }
  | { kind: 'plan'; id: string }
  | { kind: 'ticket'; id: string }
  | { kind: 'task'; id: string }
  | { kind: 'calendar'; id: string }
  | { kind: 'book_room'; initialRoom?: EiuRoomCode; initialDate?: string }
  | { kind: 'add_note'; initialDate?: string };

interface UrgentActionItem {
  id: string;
  entityKind: 'plan' | 'ticket' | 'task';
  entityId: string;
  code: string;
  title: string;
  unit: string;
  slaText: string;
  urgencyGroup: 'critical' | 'approval' | 'active';
  statusLabel: string;
  tone: 'crimson' | 'amber' | 'blue' | 'navy' | 'green' | 'slate';
  audienceTags: string[];
  ownerIds: string[];
}

const WEEK_1_DATES = [
  '2026-12-05',
  '2026-12-06',
  '2026-12-07',
  '2026-12-08',
  '2026-12-09',
  '2026-12-10',
  '2026-12-11',
] as const;

const WEEK_2_DATES = [
  '2026-12-12',
  '2026-12-13',
  '2026-12-14',
  '2026-12-15',
  '2026-12-16',
  '2026-12-17',
  '2026-12-18',
] as const;

const ROOM_MATRIX_DATES = [
  '2026-12-05',
  '2026-12-06',
  '2026-12-07',
  '2026-12-08',
  '2026-12-09',
  '2026-12-10',
  '2026-12-11',
  '2026-12-12',
  '2026-12-14',
  '2026-12-15',
  '2026-12-17',
] as const;

const VI_WEEKDAY_SHORT: Record<number, string> = {
  0: 'CN',
  1: 'T2',
  2: 'T3',
  3: 'T4',
  4: 'T5',
  5: 'T6',
  6: 'T7',
};

function getViWeekdayShort(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return '';
  return VI_WEEKDAY_SHORT[parsed.getDay()] ?? '';
}

function getShortDayMonth(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

function sanitizeDisplayText(text: string): string {
  return text.replace(/\u2014/g, '–');
}

function getToneBadgeClasses(
  tone: 'navy' | 'blue' | 'amber' | 'crimson' | 'green' | 'slate'
): string {
  switch (tone) {
    case 'crimson':
      return 'bg-[#C10230] text-white';
    case 'amber':
      return 'bg-[#FCB900] text-[#02294E]';
    case 'green':
      return 'bg-[#51803A] text-white';
    case 'blue':
      return 'bg-[#0054A6] text-white';
    case 'navy':
      return 'bg-[#133F68] text-white';
    default:
      return 'bg-slate-600 text-white';
  }
}

function getToneSoftClasses(
  tone: 'navy' | 'blue' | 'amber' | 'crimson' | 'green' | 'slate'
): string {
  switch (tone) {
    case 'crimson':
      return 'bg-[#C10230]/10 text-[#9E0024] border border-[#C10230]/25';
    case 'amber':
      return 'bg-[#FCB900]/20 text-[#7A4400] border border-[#FCB900]/45';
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

function getPriorityMeta(priority: TaskPriority | 'urgent' | 'high' | 'normal'): {
  label: string;
  classes: string;
} {
  switch (priority) {
    case 'urgent':
      return { label: 'Khẩn cấp', classes: 'bg-[#C10230] text-white' };
    case 'high':
      return { label: 'Ưu tiên cao', classes: 'bg-[#FCB900] text-[#02294E]' };
    case 'medium':
    case 'normal':
      return {
        label: 'Tiêu chuẩn',
        classes: 'bg-[#0054A6]/10 text-[#0054A6]',
      };
    default:
      return { label: 'Theo dõi', classes: 'bg-slate-100 text-slate-700' };
  }
}

function renderCommentWithMentions(content: string): React.ReactNode {
  const clean = sanitizeDisplayText(content);
  const parts = clean.split(/(@[a-z0-9-]+)/gi);
  return parts.map((part, idx) =>
    part.startsWith('@') ? (
      <span
        key={`${part}-${idx}`}
        className="font-semibold text-[#0054A6] bg-[#0054A6]/10 px-1 py-0.5 rounded"
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

// ============================================================================
// SUB-COMPONENT: CONTEXTUAL @TAG COMMENT THREAD (REUSED IN SLIDE-OVERS)
// ============================================================================

function ContextualCommentPanel({
  comments,
  mentionTargets,
  onSubmit,
  placeholder,
}: {
  comments: ProtoComment[];
  mentionTargets: ProtoEofficeStore['mentionTargets'];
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
    <section className="pt-5 border-t border-slate-200">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="font-eiu-display text-sm font-bold text-[#133F68] flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#0054A6]" />
          <span>Trao đổi ngữ cảnh gắn hồ sơ</span>
        </h3>
        <span className="font-eiu-serif tabular-nums text-xs font-bold text-slate-600">
          {comments.length} ghi chú
        </span>
      </div>

      {comments.length === 0 ? (
        <p className="text-xs text-slate-600 bg-[#F8FAFC] border border-slate-200/80 px-3.5 py-3 mb-3">
          Chưa có trao đổi trên hồ sơ này. Gắn thẻ đồng chí liên quan bằng nút @tag bên dưới để nhắc xử lý trực tiếp.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 border border-slate-200 bg-[#F8FAFC] mb-3">
          {comments.map((cmt) => (
            <li key={cmt.id} className="px-3.5 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                <div className="min-w-0">
                  <span className="text-xs font-bold text-[#02294E]">
                    {cmt.authorName}
                  </span>
                  <span className="text-[11px] text-slate-600 ml-1.5">
                    · {sanitizeDisplayText(cmt.authorRole)}
                  </span>
                </div>
                <span className="font-eiu-serif tabular-nums text-[11px] text-slate-600 shrink-0">
                  {cmt.createdAt}
                </span>
              </div>
              <p className="text-xs text-slate-800 leading-relaxed break-words">
                {renderCommentWithMentions(cmt.content)}
              </p>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-1.5 mb-2">
        {mentionTargets.slice(0, 6).map((target) => (
          <button
            key={target.handle}
            type="button"
            onClick={() => handleInsertMention(target.handle)}
            className="rounded-full px-2.5 py-1 text-[11px] font-medium bg-[#EAE3D2]/60 text-[#133F68] hover:bg-[#EAE3D2] transition-colors motion-reduce:transition-none"
            title={target.label}
          >
            {target.handle}
          </button>
        ))}
      </div>

      <form onSubmit={handleSend} className="flex gap-2">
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
          className="rounded bg-[#133F68] hover:bg-[#02294E] disabled:opacity-45 text-white font-eiu-display font-bold text-xs px-3.5 min-h-[36px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Gửi</span>
        </button>
      </form>
    </section>
  );
}

// ============================================================================
// MAIN COMPONENT: VARIANT 2 — PIPELINE DECK
// ============================================================================

export function VariantPipelineDeck({ store }: { store: ProtoEofficeStore }) {
  const [activeTab, setActiveTab] = useState<DeckTabId>('overview');
  const [drawer, setDrawer] = useState<DrawerState>({ kind: 'none' });
  const [contextMenuOpen, setContextMenuOpen] = useState(false);

  // Overview state
  const [overviewOnlyMyRole, setOverviewOnlyMyRole] = useState(false);
  const [overviewCalendarCat, setOverviewCalendarCat] = useState<
    CalendarCategory | 'all'
  >('all');
  const [expandedAnnouncementId, setExpandedAnnouncementId] = useState<
    string | null
  >(null);

  // Smart Calendar state
  const [calendarView, setCalendarView] = useState<CalendarViewMode>('week');
  const [calendarWeekPage, setCalendarWeekPage] = useState<1 | 2>(1);
  const [roomMatrixDate, setRoomMatrixDate] = useState<string>('2026-12-08');

  // Plans Pipeline state
  const [planQuery, setPlanQuery] = useState('');
  const [planQuickFilter, setPlanQuickFilter] = useState<
    'all' | 'bgh_loop' | 'pending_review' | 'approved'
  >('all');

  // Tickets Deck state
  const [ticketStatusFilter, setTicketStatusFilter] = useState<
    TicketStatus | 'all'
  >('all');
  const [ticketQuery, setTicketQuery] = useState('');

  // Kanban Tasks state
  const [onlyMyTasks, setOnlyMyTasks] = useState(false);
  const [expandedBroadcastId, setExpandedBroadcastId] = useState<string | null>(
    null
  );

  // Slide-over interactive form state
  const [workflowNote, setWorkflowNote] = useState('');
  const [bookingRoomCode, setBookingRoomCode] =
    useState<EiuRoomCode>('B11.202');
  const [bookingDate, setBookingDate] = useState<string>('2026-12-08');
  const [bookingStart, setBookingStart] = useState<string>('08:00');
  const [bookingEnd, setBookingEnd] = useState<string>('11:00');
  const [bookingAttendees, setBookingAttendees] = useState<number>(120);
  const [bookingPurpose, setBookingPurpose] = useState<string>('');
  const [bookingPlanCode, setBookingPlanCode] = useState<string>('');
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Personal note form state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteDate, setNoteDate] = useState(store.today);
  const [noteStart, setNoteStart] = useState('17:30');
  const [noteEnd, setNoteEnd] = useState('18:30');
  const [noteLocation, setNoteLocation] = useState('');
  const [noteDescription, setNoteDescription] = useState('');

  const contextMenuRef = useRef<HTMLDivElement | null>(null);

  // Close popovers & slide-over on Escape
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (contextMenuOpen) {
          setContextMenuOpen(false);
        } else if (drawer.kind !== 'none') {
          setDrawer({ kind: 'none' });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [contextMenuOpen, drawer.kind]);

  // Close context switcher dropdown when clicking outside
  useEffect(() => {
    if (!contextMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (
        contextMenuRef.current &&
        !contextMenuRef.current.contains(event.target as Node)
      ) {
        setContextMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [contextMenuOpen]);

  // Open room booking drawer helper
  const openRoomBookingSheet = (
    initialRoom?: EiuRoomCode,
    initialDate?: string
  ) => {
    setBookingRoomCode(initialRoom ?? 'B11.202');
    setBookingDate(initialDate ?? '2026-12-08');
    setBookingStart('08:00');
    setBookingEnd('11:00');
    setBookingAttendees(initialRoom ? Math.min(100, getRoomByCode(initialRoom)?.capacityNumber ?? 100) : 120);
    setBookingPurpose('');
    setBookingPlanCode('');
    setBookingError(null);
    setDrawer({ kind: 'book_room', initialRoom, initialDate });
  };

  const openPersonalNoteSheet = (initialDate?: string) => {
    setNoteTitle('');
    setNoteDate(initialDate ?? store.today);
    setNoteStart('17:30');
    setNoteEnd('18:30');
    setNoteLocation('');
    setNoteDescription('');
    setDrawer({ kind: 'add_note', initialDate });
  };

  const openPlanSheet = (id: string) => {
    setWorkflowNote('');
    setDrawer({ kind: 'plan', id });
  };

  const openTicketSheet = (id: string) => {
    setWorkflowNote('');
    setDrawer({ kind: 'ticket', id });
  };

  const openTaskSheet = (id: string) => {
    setWorkflowNote('');
    setDrawer({ kind: 'task', id });
  };

  const openCalendarSheet = (id: string) => {
    setDrawer({ kind: 'calendar', id });
  };

  // Live conflict check for Room Booking form
  const liveRoomConflict = useMemo(
    () =>
      detectRoomConflict(
        store.calendarItems,
        bookingRoomCode,
        bookingDate,
        bookingStart,
        bookingEnd
      ),
    [
      store.calendarItems,
      bookingRoomCode,
      bookingDate,
      bookingStart,
      bookingEnd,
    ]
  );

  // Derived active entities for Slide-Over Detail Sheet
  const activePlan: ProtoPlan | undefined =
    drawer.kind === 'plan'
      ? store.plans.find((p) => p.id === drawer.id)
      : undefined;

  const activeTicket: ProtoTicket | undefined =
    drawer.kind === 'ticket'
      ? store.tickets.find((t) => t.id === drawer.id)
      : undefined;

  const activeTask: ProtoTask | undefined =
    drawer.kind === 'task'
      ? store.tasks.find((t) => t.id === drawer.id)
      : undefined;

  const activeCalendarItem: ProtoCalendarItem | undefined =
    drawer.kind === 'calendar'
      ? store.calendarItems.find((c) => c.id === drawer.id)
      : undefined;

  // Counters for Horizontal Executive Bar & Tab Strip
  const bghRevisionCount = useMemo(
    () => store.plans.filter((p) => p.stage === 'bgh_revision_needed').length,
    [store.plans]
  );
  const openPlansCount = useMemo(
    () => store.plans.filter((p) => p.stage !== 'approved').length,
    [store.plans]
  );
  const openTicketsCount = useMemo(
    () => store.tickets.filter((t) => t.status !== 'approved').length,
    [store.tickets]
  );
  const openTasksCount = useMemo(
    () => store.tasks.filter((t) => t.status !== 'done').length,
    [store.tasks]
  );
  const unreadAnnouncementsCount = useMemo(
    () =>
      store.announcements.filter(
        (ann) => !ann.readByIds.includes(store.activePersona.id)
      ).length,
    [store.announcements, store.activePersona.id]
  );

  // Aggregated action queue for Tab 1 (Overview)
  const urgentActions = useMemo<UrgentActionItem[]>(() => {
    const list: UrgentActionItem[] = [];

    for (const plan of store.plans) {
      if (plan.stage === 'approved') continue;
      const meta = PLAN_STAGE_META[plan.stage];
      const urgencyGroup: UrgentActionItem['urgencyGroup'] =
        plan.stage === 'bgh_revision_needed'
          ? 'critical'
          : plan.stage === 'btk_review' || plan.stage === 'office_format_review'
            ? 'approval'
            : 'active';

      list.push({
        id: `act-plan-${plan.id}`,
        entityKind: 'plan',
        entityId: plan.id,
        code: plan.planCode,
        title: sanitizeDisplayText(plan.title),
        unit: plan.submittingUnit,
        slaText:
          plan.stage === 'bgh_revision_needed'
            ? 'BGH góp ý · Trình lại BTK'
            : `Tổ chức ${plan.eventDateLabel}`,
        urgencyGroup,
        statusLabel: meta.shortLabel,
        tone: meta.tone,
        audienceTags: plan.audienceTags,
        ownerIds: [],
      });
    }

    for (const ticket of store.tickets) {
      if (ticket.status === 'approved') continue;
      const statusMeta = TICKET_STATUS_META[ticket.status];
      const urgencyGroup: UrgentActionItem['urgencyGroup'] =
        ticket.priority === 'urgent' || ticket.status === 'returned'
          ? 'critical'
          : ticket.status === 'pending_approval'
            ? 'approval'
            : 'active';

      list.push({
        id: `act-tk-${ticket.id}`,
        entityKind: 'ticket',
        entityId: ticket.id,
        code: ticket.ticketCode,
        title: sanitizeDisplayText(ticket.title),
        unit: ticket.requesterUnit,
        slaText: sanitizeDisplayText(ticket.slaLabel),
        urgencyGroup,
        statusLabel: statusMeta.label,
        tone: statusMeta.tone,
        audienceTags: ticket.audienceTags,
        ownerIds: [ticket.requesterId],
      });
    }

    for (const task of store.tasks) {
      if (task.status === 'done') continue;
      const urgencyGroup: UrgentActionItem['urgencyGroup'] =
        task.priority === 'urgent'
          ? 'critical'
          : task.status === 'review'
            ? 'approval'
            : 'active';
      list.push({
        id: `act-task-${task.id}`,
        entityKind: 'task',
        entityId: task.id,
        code: task.code,
        title: sanitizeDisplayText(task.title),
        unit: task.assigneeUnit,
        slaText: `Hạn ${task.dueDateLabel}`,
        urgencyGroup,
        statusLabel: TASK_STATUS_META[task.status].shortLabel,
        tone:
          task.priority === 'urgent'
            ? 'crimson'
            : task.status === 'review'
              ? 'amber'
              : 'blue',
        audienceTags: task.audienceTags,
        ownerIds: [task.assigneeId],
      });
    }

    if (!overviewOnlyMyRole) return list;

    const myTags = new Set(store.activePosition.tags);
    return list.filter(
      (item) =>
        item.ownerIds.includes(store.activePersona.id) ||
        item.audienceTags.some((tag) => myTags.has(tag))
    );
  }, [
    store.plans,
    store.tickets,
    store.tasks,
    overviewOnlyMyRole,
    store.activePosition.tags,
    store.activePersona.id,
  ]);

  const overviewWeekItems = useMemo(() => {
    const weekSet = new Set<string>(WEEK_1_DATES);
    return store.filteredCalendarItems.filter((item) => {
      if (!weekSet.has(item.date)) return false;
      if (overviewCalendarCat !== 'all' && item.category !== overviewCalendarCat)
        return false;
      return true;
    });
  }, [store.filteredCalendarItems, overviewCalendarCat]);

  // Filtered plans for Tab 3 Pipeline
  const filteredPlans = useMemo(() => {
    const q = planQuery.trim().toLowerCase();
    return store.plans.filter((plan) => {
      if (planQuickFilter === 'bgh_loop' && plan.stage !== 'bgh_revision_needed')
        return false;
      if (
        planQuickFilter === 'pending_review' &&
        (plan.stage === 'approved' || plan.stage === 'bgh_revision_needed')
      )
        return false;
      if (planQuickFilter === 'approved' && plan.stage !== 'approved')
        return false;
      if (!q) return true;
      return (
        plan.title.toLowerCase().includes(q) ||
        plan.planCode.toLowerCase().includes(q) ||
        plan.submittingUnit.toLowerCase().includes(q) ||
        plan.submitterName.toLowerCase().includes(q)
      );
    });
  }, [store.plans, planQuery, planQuickFilter]);

  // Filtered tickets for Tab 4 4-Lane Deck
  const filteredTickets = useMemo(() => {
    const q = ticketQuery.trim().toLowerCase();
    return store.tickets.filter((tk) => {
      if (ticketStatusFilter !== 'all' && tk.status !== ticketStatusFilter)
        return false;
      if (!q) return true;
      return (
        tk.title.toLowerCase().includes(q) ||
        tk.ticketCode.toLowerCase().includes(q) ||
        tk.requesterUnit.toLowerCase().includes(q) ||
        tk.handlerUnit.toLowerCase().includes(q)
      );
    });
  }, [store.tickets, ticketStatusFilter, ticketQuery]);

  // Filtered tasks for Tab 5 Kanban
  const filteredTasks = useMemo(() => {
    if (!onlyMyTasks) return store.tasks;
    return store.tasks.filter(
      (t) =>
        t.assigneeId === store.activePersona.id ||
        t.audienceTags.some((tag) => store.activePosition.tags.includes(tag))
    );
  }, [
    store.tasks,
    onlyMyTasks,
    store.activePersona.id,
    store.activePosition.tags,
  ]);

  const broadcastTasks = useMemo(
    () => store.tasks.filter((t) => t.isBroadcast),
    [store.tasks]
  );

  // December 2026 calendar grid cells (starts Tuesday Dec 1, 2026)
  const dec2026MonthCells = useMemo(() => {
    // Mon = 0 ... Sun = 6. Dec 1, 2026 is Tuesday (index 1).
    const cells: Array<{ iso: string | null; dayNum: number | null }> = [
      { iso: null, dayNum: null },
    ];
    for (let day = 1; day <= 31; day += 1) {
      const dd = String(day).padStart(2, '0');
      cells.push({ iso: `2026-12-${dd}`, dayNum: day });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ iso: null, dayNum: null });
    }
    return cells;
  }, []);

  // Room matrix slots across all 08 EIU rooms for selected date
  const roomBookingsByCode = useMemo(() => {
    const map = new Map<EiuRoomCode, ProtoCalendarItem[]>();
    for (const room of store.rooms) {
      map.set(room.code, []);
    }
    for (const item of store.calendarItems) {
      if (!item.roomCode) continue;
      if (roomMatrixDate !== 'all' && item.date !== roomMatrixDate) continue;
      const bucket = map.get(item.roomCode);
      if (bucket) bucket.push(item);
    }
    for (const [, bucket] of map) {
      bucket.sort((a, b) =>
        a.date !== b.date
          ? a.date.localeCompare(b.date)
          : a.startTime.localeCompare(b.startTime)
      );
    }
    return map;
  }, [store.rooms, store.calendarItems, roomMatrixDate]);

  // Tab navigation definition
  const tabs: Array<{
    id: DeckTabId;
    label: string;
    count: number;
    hasAlert?: boolean;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'overview',
      label: 'Tổng quan',
      count: urgentActions.filter((a) => a.urgencyGroup === 'critical').length + unreadAnnouncementsCount,
      hasAlert: bghRevisionCount > 0,
      icon: LayoutGrid,
    },
    {
      id: 'calendar',
      label: 'Lịch Công tác',
      count: store.filteredCalendarItems.length,
      icon: CalendarIcon,
    },
    {
      id: 'plans',
      label: 'Pipeline Kế hoạch (BGH)',
      count: openPlansCount,
      hasAlert: bghRevisionCount > 0,
      icon: GitBranch,
    },
    {
      id: 'tickets',
      label: 'Luồng Ticket Liên đơn vị',
      count: openTicketsCount,
      icon: Ticket,
    },
    {
      id: 'tasks',
      label: 'Bảng Công việc',
      count: openTasksCount,
      icon: CheckSquare,
    },
    {
      id: 'meetings',
      label: 'Hội họp và BKT',
      count: store.meetings.length,
      icon: Gavel,
    },
  ];

  // Room Booking submit handler
  const handleCreateRoomBooking = (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError(null);
    const result = store.submitRoomBookingTicket({
      roomCode: bookingRoomCode,
      date: bookingDate,
      startTime: bookingStart,
      endTime: bookingEnd,
      expectedAttendees: Math.max(1, Number(bookingAttendees) || 20),
      purpose:
        bookingPurpose.trim() || 'Hoạt động sinh viên và Hội họp đơn vị EIU',
      attachedPlanCode: bookingPlanCode.trim() || undefined,
    });

    if (!result.ok) {
      setBookingError(sanitizeDisplayText(result.message));
      return;
    }

    setActiveTab('tickets');
    if (result.ticket) {
      setDrawer({ kind: 'ticket', id: result.ticket.id });
    } else {
      setDrawer({ kind: 'none' });
    }
  };

  // Personal note submit handler
  const handleCreatePersonalNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    const created = store.addPersonalCalendarNote({
      title: noteTitle,
      date: noteDate,
      startTime: noteStart,
      endTime: noteEnd,
      location: noteLocation,
      description: noteDescription,
    });
    if (created) {
      setActiveTab('calendar');
      setDrawer({ kind: 'calendar', id: created.id });
    }
  };

  // Ban Kiểm tra computed metrics
  const gcnTickets = useMemo(
    () => store.tickets.filter((t) => t.type === 'gcn_issue'),
    [store.tickets]
  );

  const bktReadStats = useMemo(() => {
    const total = store.announcements.reduce(
      (sum, a) => sum + a.totalRecipients,
      0
    );
    const read = store.announcements.reduce((sum, a) => {
      const extra = a.readByIds.filter(
        (id) => id !== 'loc-ct' && id !== 'hanh-cvp' && id !== 'huyen-bkt'
      ).length;
      return sum + Math.min(a.totalRecipients, a.baseReadCount + extra);
    }, 0);
    return {
      read,
      total,
      pct: total > 0 ? Math.round((read / total) * 100) : 0,
    };
  }, [store.announcements]);

  const activeWeekDates =
    calendarWeekPage === 1 ? WEEK_1_DATES : WEEK_2_DATES;

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className="min-h-screen w-full bg-[#F5F5F5] text-slate-900 pb-24">
      {/* ====================================================================
          TIER 1: FULL-WIDTH NAVY EXECUTIVE CONTEXT BAR (NO LEFT SIDEBAR)
      ==================================================================== */}
      <header className="w-full bg-[#133F68] eiu-arch-pattern text-white border-b-[3px] border-[#A68556]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Brand + Active Scope Indicator */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-[#02294E] border border-[#A68556]/60 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5 text-[#FCB900]" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-eiu-display text-base sm:text-lg font-extrabold tracking-tight text-white leading-tight">
                  E-Office HSV EIU
                </h1>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-eiu-display font-bold tracking-wide ${
                    store.activePosition.scope === 'SCHOOL'
                      ? 'bg-[#0054A6] text-white'
                      : 'bg-[#51803A] text-white'
                  }`}
                >
                  {store.activePosition.scope === 'SCHOOL'
                    ? 'Cấp Trường'
                    : 'Cơ sở Hội'}
                </span>
                <span className="hidden md:inline-block font-eiu-serif text-xs text-[#DED1BE] tabular-nums">
                  {store.todayLabel} · Khóa II (2026–2028)
                </span>
              </div>
              <p className="text-xs text-[#DED1BE] truncate mt-0.5">
                {sanitizeDisplayText(store.activePosition.unitName)} ·{' '}
                {store.activePosition.roleBadge}
              </p>
            </div>
          </div>

          {/* Inline Persona + Position Context Switcher & Quick Booking CTA */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Context Switcher Dropdown */}
            <div className="relative" ref={contextMenuRef}>
              <button
                type="button"
                onClick={() => setContextMenuOpen((prev) => !prev)}
                aria-expanded={contextMenuOpen}
                className="min-h-[40px] px-3 py-1.5 bg-[#02294E] hover:bg-[#144069] border border-white/20 flex items-center gap-2.5 text-left transition-colors motion-reduce:transition-none"
              >
                <span
                  className="w-7 h-7 flex items-center justify-center font-eiu-display text-xs font-extrabold text-white shrink-0 border border-white/25"
                  style={{ backgroundColor: store.activePersona.avatarAccent }}
                >
                  {store.activePersona.initials}
                </span>
                <span className="min-w-0 max-w-[200px] sm:max-w-[240px]">
                  <span className="block text-xs font-bold text-white truncate">
                    {store.activePersona.honorificName}
                  </span>
                  <span className="block text-[11px] text-[#DED1BE] truncate">
                    {sanitizeDisplayText(store.activePosition.title)}
                  </span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#FCB900] shrink-0 transition-transform motion-reduce:transition-none ${
                    contextMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {contextMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-[340px] sm:w-[400px] max-w-[calc(100vw-2rem)] bg-[#144069] border border-white/15 border-t-2 border-t-[#A68556] shadow-2xl z-50 text-white">
                  {/* Active Officer Multi-Position Switcher */}
                  <div className="p-3.5 bg-[#02294E] border-b border-white/15">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-eiu-display text-xs font-bold text-[#FCB900]">
                        Vai trò kiêm nhiệm ({store.activePersona.positions.length})
                      </span>
                      <span className="font-eiu-serif text-xs text-[#DED1BE] tabular-nums">
                        {store.activePersona.studentId}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {store.activePersona.positions.map((pos) => {
                        const isSelected = pos.id === store.activePositionId;
                        return (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() => {
                              store.switchPosition(pos.id);
                              setContextMenuOpen(false);
                            }}
                            className={`w-full text-left px-3 py-2 border transition-colors motion-reduce:transition-none flex items-start justify-between gap-2 ${
                              isSelected
                                ? 'bg-[#0054A6] border-[#FCB900] text-white'
                                : 'bg-white/5 border-white/10 text-[#DED1BE] hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <span className="min-w-0">
                              <span className="block text-xs font-bold leading-snug">
                                {sanitizeDisplayText(pos.title)}
                              </span>
                              <span className="block text-[11px] opacity-90 mt-0.5">
                                {pos.unitName} ·{' '}
                                {pos.scope === 'SCHOOL'
                                  ? 'Cấp Trường'
                                  : 'Cơ sở Hội'}
                              </span>
                            </span>
                            {isSelected && (
                              <Check className="w-4 h-4 text-[#FCB900] shrink-0 mt-0.5" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Switch Between 5 Representative Officers */}
                  <div className="p-3.5">
                    <p className="font-eiu-display text-xs font-bold text-[#DED1BE] mb-2">
                      Chuyển nhanh tài khoản cán bộ (05 cấp)
                    </p>
                    <div className="divide-y divide-white/10 border border-white/10">
                      {store.personas.map((persona) => {
                        const isActive = persona.id === store.activePersona.id;
                        return (
                          <button
                            key={persona.id}
                            type="button"
                            onClick={() => {
                              store.switchPersona(persona.id);
                              setContextMenuOpen(false);
                            }}
                            className={`w-full text-left px-3 py-2.5 flex items-center gap-2.5 transition-colors motion-reduce:transition-none ${
                              isActive
                                ? 'bg-[#02294E] text-white'
                                : 'hover:bg-white/10 text-[#DED1BE]'
                            }`}
                          >
                            <span
                              className="w-7 h-7 flex items-center justify-center font-eiu-display text-[11px] font-bold text-white shrink-0 border border-white/25"
                              style={{ backgroundColor: persona.avatarAccent }}
                            >
                              {persona.initials}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-white truncate">
                                  {persona.fullName}
                                </span>
                                <span className="font-eiu-serif text-[11px] text-[#FCB900] shrink-0">
                                  {persona.tierLabel}
                                </span>
                              </span>
                              <span className="block text-[11px] text-[#DED1BE] truncate">
                                {sanitizeDisplayText(persona.summaryRole)}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Room Booking CTA */}
            <button
              type="button"
              onClick={() => openRoomBookingSheet()}
              className="rounded bg-[#FCB900] hover:bg-[#e5a800] text-[#02294E] font-eiu-display font-extrabold text-xs px-3.5 min-h-[40px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Đặt 08 phòng EIU</span>
            </button>

            {/* Reset Demo Data */}
            <button
              type="button"
              onClick={store.resetDemoData}
              aria-label="Khôi phục dữ liệu mẫu"
              title="Khôi phục dữ liệu mẫu"
              className="rounded bg-[#02294E] hover:bg-[#144069] border border-white/20 text-[#DED1BE] hover:text-white w-10 min-h-[40px] inline-flex items-center justify-center transition-colors motion-reduce:transition-none"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Inline Concurrent Positions Strip (instant 1-click multi-role switching) */}
        {store.activePersona.positions.length > 1 && (
          <div className="bg-[#02294E]/80 border-t border-white/10">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium text-[#DED1BE]">
                Chuyển ngữ cảnh kiêm nhiệm:
              </span>
              {store.activePersona.positions.map((pos) => {
                const active = pos.id === store.activePositionId;
                return (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => store.switchPosition(pos.id)}
                    className={`rounded-full px-3 py-0.5 text-[11px] font-medium transition-colors motion-reduce:transition-none ${
                      active
                        ? 'bg-[#FCB900] text-[#02294E] font-bold'
                        : 'bg-white/10 text-[#DED1BE] hover:bg-white/20 hover:text-white'
                    }`}
                  >
                    {sanitizeDisplayText(pos.title)} (
                    {pos.scope === 'SCHOOL' ? 'Cấp Trường' : 'Cơ sở Hội'})
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* ====================================================================
          TIER 2: CRISP WHITE HORIZONTAL TAB STRIP (MAX-W 1280PX)
      ==================================================================== */}
      <nav
        aria-label="Phân hệ E-Office Pipeline Deck"
        className="w-full bg-white border-b border-slate-200 sticky top-0 z-30"
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative min-h-[48px] px-3.5 sm:px-4 inline-flex items-center gap-2 text-xs sm:text-[13px] font-eiu-display whitespace-nowrap border-b-[3px] transition-colors motion-reduce:transition-none cursor-pointer ${
                  isActive
                    ? 'border-[#C10230] text-[#02294E] font-extrabold bg-[#F8FAFC]'
                    : 'border-transparent text-slate-600 hover:text-[#133F68] hover:bg-slate-50 font-semibold'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#C10230]' : 'text-slate-500'
                  }`}
                />
                <span>{tab.label}</span>
                <span
                  className={`font-eiu-serif tabular-nums text-[11px] font-bold rounded-full px-2 py-0.5 ${
                    tab.hasAlert
                      ? 'bg-[#C10230] text-white'
                      : isActive
                        ? 'bg-[#133F68] text-white'
                        : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Live Action Notice Feedback Strip */}
      {store.lastActionNotice && (
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-3">
          <div className="bg-[#02294E] text-white px-4 py-2.5 flex items-center justify-between gap-3 border-t-2 border-[#FCB900]">
            <div className="flex items-center gap-2.5 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-[#FCB900] shrink-0" />
              <p className="text-xs sm:text-[13px] text-white break-words">
                {sanitizeDisplayText(store.lastActionNotice)}
              </p>
            </div>
            <button
              type="button"
              onClick={store.clearActionNotice}
              aria-label="Đóng thông báo"
              className="text-[#DED1BE] hover:text-white p-1 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          MAIN FULL-WIDTH 1280PX WORKSPACE BODY
      ==================================================================== */}
      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-5 space-y-6">
        {/* ================================================================
            TAB 1: TỔNG QUAN (EXECUTIVE 2-COLUMN COMMAND SURFACE: 7/12 + 5/12)
        ================================================================ */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {/* Compact Horizontal Operational Ledger Bar (NOT 4 big KPI cards) */}
            <div className="bg-white border border-slate-200 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
              <button
                type="button"
                onClick={() => {
                  setPlanQuickFilter('bgh_loop');
                  setActiveTab('plans');
                }}
                className="px-4 py-3 text-left hover:bg-[#F8FAFC] transition-colors motion-reduce:transition-none flex items-center justify-between gap-3"
              >
                <span className="text-xs font-semibold text-slate-700">
                  Kế hoạch chờ sửa theo BGH
                </span>
                <span className="font-eiu-serif tabular-nums text-xl font-bold text-[#C10230]">
                  {bghRevisionCount}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('plans')}
                className="px-4 py-3 text-left hover:bg-[#F8FAFC] transition-colors motion-reduce:transition-none flex items-center justify-between gap-3"
              >
                <span className="text-xs font-semibold text-slate-700">
                  Kế hoạch đang chạy 06 bước
                </span>
                <span className="font-eiu-serif tabular-nums text-xl font-bold text-[#133F68]">
                  {openPlansCount}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('tickets')}
                className="px-4 py-3 text-left hover:bg-[#F8FAFC] transition-colors motion-reduce:transition-none flex items-center justify-between gap-3"
              >
                <span className="text-xs font-semibold text-slate-700">
                  Ticket liên đơn vị đang mở
                </span>
                <span className="font-eiu-serif tabular-nums text-xl font-bold text-[#0054A6]">
                  {openTicketsCount}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('meetings')}
                className="px-4 py-3 text-left hover:bg-[#F8FAFC] transition-colors motion-reduce:transition-none flex items-center justify-between gap-3"
              >
                <span className="text-xs font-semibold text-slate-700">
                  Thông báo chưa xác nhận đọc
                </span>
                <span className="font-eiu-serif tabular-nums text-xl font-bold text-[#51803A]">
                  {unreadAnnouncementsCount}
                </span>
              </button>
            </div>

            {/* 2-Column Executive Layout: Left 7/12 | Right 5/12 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT COLUMN (7/12): Urgent Action Queue + Read-Receipt Announcements */}
              <div className="lg:col-span-7 space-y-6 min-w-0">
                {/* Panel A: Danh sách Việc cần giải quyết */}
                <section className="bg-white border border-slate-200 border-t-2 border-t-[#133F68]">
                  <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-eiu-display text-base font-bold text-[#02294E] flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-[#C10230]" />
                      <span>Danh sách Việc cần giải quyết</span>
                      <span className="font-eiu-serif tabular-nums text-xs font-bold bg-[#133F68] text-white rounded-full px-2 py-0.5">
                        {urgentActions.length}
                      </span>
                    </h2>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setOverviewOnlyMyRole(false)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors motion-reduce:transition-none ${
                          !overviewOnlyMyRole
                            ? 'bg-[#133F68] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-[#EAE3D2]'
                        }`}
                      >
                        Toàn hệ thống
                      </button>
                      <button
                        type="button"
                        onClick={() => setOverviewOnlyMyRole(true)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors motion-reduce:transition-none ${
                          overviewOnlyMyRole
                            ? 'bg-[#133F68] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-[#EAE3D2]'
                        }`}
                      >
                        Theo vai trò đang chọn
                      </button>
                    </div>
                  </div>

                  {urgentActions.length === 0 ? (
                    <div className="px-5 py-8 text-center text-xs text-slate-600">
                      Không có đầu việc tồn đọng cho vai trò hiện tại. Chuyển sang chế độ Toàn hệ thống để theo dõi toàn trường.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {(
                        [
                          {
                            key: 'critical',
                            label: 'Khẩn cấp và Phản hồi BGH / SLA',
                            dotColor: '#C10230',
                          },
                          {
                            key: 'approval',
                            label: 'Chờ thẩm định và Chốt duyệt',
                            dotColor: '#FCB900',
                          },
                          {
                            key: 'active',
                            label: 'Đang triển khai trong tuần',
                            dotColor: '#0054A6',
                          },
                        ] as const
                      ).map((group) => {
                        const items = urgentActions.filter(
                          (item) => item.urgencyGroup === group.key
                        );
                        if (items.length === 0) return null;
                        return (
                          <div key={group.key}>
                            <div className="px-5 py-2 bg-[#F8FAFC] flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-2 text-xs font-eiu-display font-bold text-[#133F68]">
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: group.dotColor }}
                                />
                                {group.label}
                              </span>
                              <span className="font-eiu-serif tabular-nums text-xs font-bold text-slate-600">
                                {items.length} mục
                              </span>
                            </div>
                            <ul className="divide-y divide-slate-100">
                              {items.map((item) => (
                                <li
                                  key={item.id}
                                  className="px-5 py-3.5 hover:bg-[#F0F6FC]/70 transition-colors motion-reduce:transition-none flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (item.entityKind === 'plan')
                                        openPlanSheet(item.entityId);
                                      else if (item.entityKind === 'ticket')
                                        openTicketSheet(item.entityId);
                                      else openTaskSheet(item.entityId);
                                    }}
                                    className="text-left min-w-0 flex-1 group"
                                  >
                                    <p className="font-eiu-display text-[13.5px] font-bold text-[#02294E] group-hover:text-[#0054A6] leading-snug break-words">
                                      {item.title}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1 text-xs text-slate-600">
                                      <span className="font-eiu-serif font-bold text-[#133F68]">
                                        {item.code}
                                      </span>
                                      <span>·</span>
                                      <span className="truncate max-w-[220px]">
                                        {item.unit}
                                      </span>
                                      <span>·</span>
                                      <span className="font-medium text-slate-700">
                                        {item.slaText}
                                      </span>
                                    </div>
                                  </button>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <span
                                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getToneSoftClasses(
                                        item.tone
                                      )}`}
                                    >
                                      {item.statusLabel}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (item.entityKind === 'plan')
                                          openPlanSheet(item.entityId);
                                        else if (item.entityKind === 'ticket')
                                          openTicketSheet(item.entityId);
                                        else openTaskSheet(item.entityId);
                                      }}
                                      className="rounded border border-slate-300 hover:border-[#0054A6] hover:text-[#0054A6] bg-white px-2.5 min-h-[32px] text-xs font-semibold text-[#133F68] inline-flex items-center gap-1 transition-colors motion-reduce:transition-none"
                                    >
                                      <span>Xử lý</span>
                                      <ChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Panel B: Thông báo Điều hành có Xác nhận Đã đọc */}
                <section className="bg-white border border-slate-200 border-t-2 border-t-[#A68556]">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                    <h2 className="font-eiu-display text-base font-bold text-[#02294E] flex items-center gap-2">
                      <Bell className="w-4 h-4 text-[#A68556]" />
                      <span>Thông báo Chỉ đạo và Xác nhận tiếp nhận</span>
                    </h2>
                    <span className="font-eiu-serif tabular-nums text-xs font-bold text-slate-600">
                      {bktReadStats.pct}% toàn hệ thống đã nắm
                    </span>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {store.announcements.map((ann) => {
                      const hasRead = ann.readByIds.includes(
                        store.activePersona.id
                      );
                      const initialBaseline =
                        ann.id === 'ann-01' ? 2 : ann.id === 'ann-02' ? 3 : 1;
                      const readDelta = Math.max(
                        0,
                        ann.readByIds.length - initialBaseline
                      );
                      const effectiveRead = Math.min(
                        ann.totalRecipients,
                        ann.baseReadCount + readDelta
                      );
                      const pct =
                        ann.totalRecipients > 0
                          ? Math.round(
                              (effectiveRead / ann.totalRecipients) * 100
                            )
                          : 0;
                      const isExpanded = expandedAnnouncementId === ann.id;

                      return (
                        <article key={ann.id} className="px-5 py-4 space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <h3 className="font-eiu-display text-sm font-bold text-[#02294E] leading-snug break-words">
                                {sanitizeDisplayText(ann.title)}
                              </h3>
                              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-600">
                                <span className="font-eiu-serif font-bold text-[#133F68]">
                                  {ann.docCode}
                                </span>
                                {ann.priority === 'urgent' && (
                                  <span className="rounded-full bg-[#C10230] text-white px-2 py-0.5 text-[10.5px] font-bold">
                                    Chỉ đạo khẩn
                                  </span>
                                )}
                                <span>· {ann.issuerUnit}</span>
                                <span className="font-eiu-serif tabular-nums">
                                  · {ann.publishedAt}
                                </span>
                              </div>
                            </div>

                            {hasRead ? (
                              <span className="rounded-full bg-[#51803A]/12 text-[#2E521D] border border-[#51803A]/30 px-3 py-1 text-xs font-bold inline-flex items-center gap-1.5 shrink-0">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#51803A]" />
                                <span>Đã nắm thông tin</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  store.confirmAnnouncementRead(ann.id)
                                }
                                className="rounded bg-[#0054A6] hover:bg-[#133F68] text-white font-eiu-display font-bold text-xs px-3.5 min-h-[36px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none shrink-0 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Xác nhận đã đọc</span>
                              </button>
                            )}
                          </div>

                          <p className="text-xs text-slate-700 leading-relaxed">
                            {sanitizeDisplayText(
                              isExpanded ? ann.body : ann.summary
                            )}
                          </p>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <div className="flex items-center gap-3 flex-1 min-w-[180px]">
                              <div className="flex-1 h-1.5 bg-slate-200 overflow-hidden">
                                <div
                                  className="h-full bg-[#51803A] transition-all motion-reduce:transition-none"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="font-eiu-serif tabular-nums text-xs font-bold text-[#133F68] shrink-0">
                                {effectiveRead}/{ann.totalRecipients} ({pct}%)
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setExpandedAnnouncementId(
                                  isExpanded ? null : ann.id
                                )
                              }
                              className="text-xs font-semibold text-[#0054A6] hover:text-[#133F68] inline-flex items-center gap-1"
                            >
                              <span>
                                {isExpanded
                                  ? 'Thu gọn'
                                  : `Xem toàn văn và trao đổi (${ann.comments.length})`}
                              </span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform motion-reduce:transition-none ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                          </div>

                          {isExpanded && (
                            <div className="pt-2">
                              <ContextualCommentPanel
                                comments={ann.comments}
                                mentionTargets={store.mentionTargets}
                                placeholder="Ghi chú xác nhận hoặc @tag đơn vị thực hiện..."
                                onSubmit={(text) =>
                                  store.addAnnouncementComment(ann.id, text)
                                }
                              />
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* RIGHT COLUMN (5/12): Lịch Công tác 7 ngày tới (05/12 – 11/12) */}
              <div className="lg:col-span-5 min-w-0">
                <section className="bg-white border border-slate-200 border-t-2 border-t-[#0054A6]">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                    <h2 className="font-eiu-display text-base font-bold text-[#02294E] flex items-center gap-2">
                      <CalendarClock className="w-4 h-4 text-[#0054A6]" />
                      <span>Lịch Công tác 7 ngày tới</span>
                    </h2>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openPersonalNoteSheet(store.today)}
                        className="rounded border border-slate-300 hover:border-[#A68556] px-2.5 min-h-[32px] text-xs font-semibold text-[#133F68] inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Ghi chú</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('calendar')}
                        className="rounded bg-[#133F68] hover:bg-[#02294E] text-white px-2.5 min-h-[32px] text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <span>Lịch đầy đủ</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Quick Category Filter & Multi-role Toggle */}
                  <div className="px-5 py-3 bg-[#F8FAFC] border-b border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-eiu-serif tabular-nums font-bold text-[#133F68]">
                        05/12/2026 – 11/12/2026
                      </span>
                      <button
                        type="button"
                        onClick={store.toggleIncludeAllMyRoles}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border transition-colors motion-reduce:transition-none ${
                          store.includeAllMyRoles
                            ? 'bg-[#0054A6] text-white border-[#0054A6]'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {store.includeAllMyRoles
                          ? 'Đang gộp mọi vai trò'
                          : 'Chỉ vai trò đang chọn'}
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setOverviewCalendarCat('all')}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors motion-reduce:transition-none ${
                          overviewCalendarCat === 'all'
                            ? 'bg-[#C10230] text-white'
                            : 'bg-white text-[#133F68] border border-slate-300 hover:bg-[#EAE3D2]/50'
                        }`}
                      >
                        Tất cả
                      </button>
                      {ALL_CALENDAR_CATEGORIES.map((cat) => {
                        const meta = CALENDAR_CATEGORY_META[cat];
                        const active = overviewCalendarCat === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setOverviewCalendarCat(cat)}
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none ${
                              active
                                ? 'text-white'
                                : 'bg-white text-[#133F68] border border-slate-300 hover:bg-[#EAE3D2]/50'
                            }`}
                            style={
                              active
                                ? { backgroundColor: meta.colorHex }
                                : undefined
                            }
                          >
                            {!active && (
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: meta.colorHex }}
                              />
                            )}
                            <span>{meta.shortLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 7-Day Grouped Agenda List */}
                  <div className="divide-y divide-slate-200 max-h-[680px] overflow-y-auto">
                    {WEEK_1_DATES.map((isoDate) => {
                      const dayItems = overviewWeekItems.filter(
                        (item) => item.date === isoDate
                      );
                      const isToday = isoDate === store.today;

                      return (
                        <div key={isoDate} className="px-5 py-3">
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-eiu-serif tabular-nums text-xs font-bold px-2 py-0.5 ${
                                  isToday
                                    ? 'bg-[#C10230] text-white'
                                    : 'bg-[#EAE3D2] text-[#02294E]'
                                }`}
                              >
                                {getViWeekdayShort(isoDate)} ·{' '}
                                {getShortDayMonth(isoDate)}
                              </span>
                              {isToday && (
                                <span className="text-[11px] font-bold text-[#C10230]">
                                  Hôm nay
                                </span>
                              )}
                            </div>
                            <span className="font-eiu-serif tabular-nums text-[11px] text-slate-600">
                              {dayItems.length} lịch
                            </span>
                          </div>

                          {dayItems.length === 0 ? (
                            <p className="text-xs text-slate-500 pl-1">
                              Không có sự kiện trong bộ lọc hiện tại.
                            </p>
                          ) : (
                            <ul className="space-y-1.5">
                              {dayItems.map((item) => {
                                const catMeta =
                                  CALENDAR_CATEGORY_META[item.category];
                                return (
                                  <li key={item.id}>
                                    <button
                                      type="button"
                                      onClick={() => openCalendarSheet(item.id)}
                                      className="w-full text-left px-3 py-2 bg-[#F8FAFC] hover:bg-[#F0F6FC] border border-slate-200/80 transition-colors motion-reduce:transition-none flex items-start gap-2.5"
                                    >
                                      <span
                                        className="w-2.5 h-2.5 rounded-full mt-1 shrink-0"
                                        style={{
                                          backgroundColor: catMeta.colorHex,
                                        }}
                                      />
                                      <span className="min-w-0 flex-1">
                                        <span className="block text-xs font-bold text-[#02294E] leading-snug break-words">
                                          {sanitizeDisplayText(item.title)}
                                        </span>
                                        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-600">
                                          <span className="font-eiu-serif tabular-nums font-bold text-[#133F68]">
                                            {item.startTime}–{item.endTime}
                                          </span>
                                          <span>· {item.location}</span>
                                        </span>
                                      </span>
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            TAB 2: LỊCH CÔNG TÁC (FULL-WIDTH 1280PX SMART CALENDAR + 08 PHÒNG)
        ================================================================ */}
        {activeTab === 'calendar' && (
          <div className="space-y-6">
            {/* Smart Calendar Controls Bar */}
            <section className="bg-white border border-slate-200 p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-eiu-display text-base font-bold text-[#02294E]">
                    Lịch Công tác Thông minh Tháng 12/2026
                  </h2>
                  {/* View Switcher */}
                  <div className="inline-flex border border-slate-300 bg-[#F8FAFC]">
                    {(
                      [
                        { id: 'week', label: 'Tuần', icon: LayoutGrid },
                        { id: 'month', label: 'Tháng', icon: CalendarIcon },
                        { id: 'agenda', label: 'Lịch trình', icon: List },
                      ] as const
                    ).map((mode) => {
                      const ModeIcon = mode.icon;
                      const active = calendarView === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setCalendarView(mode.id)}
                          className={`px-3 min-h-[36px] text-xs font-eiu-display font-bold inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none ${
                            active
                              ? 'bg-[#133F68] text-white'
                              : 'text-[#133F68] hover:bg-[#EAE3D2]/50'
                          }`}
                        >
                          <ModeIcon className="w-3.5 h-3.5" />
                          <span>{mode.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {calendarView === 'week' && (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setCalendarWeekPage(1)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          calendarWeekPage === 1
                            ? 'bg-[#0054A6] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-[#EAE3D2]'
                        }`}
                      >
                        05/12 – 11/12
                      </button>
                      <button
                        type="button"
                        onClick={() => setCalendarWeekPage(2)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          calendarWeekPage === 2
                            ? 'bg-[#0054A6] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-[#EAE3D2]'
                        }`}
                      >
                        12/12 – 18/12
                      </button>
                    </div>
                  )}
                </div>

                {/* Role / Scope Toggles + Quick Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={store.toggleIncludeAllMyRoles}
                    className={`rounded-full px-3 min-h-[36px] text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none ${
                      store.includeAllMyRoles
                        ? 'bg-[#133F68] text-white border-[#133F68]'
                        : 'bg-white text-[#133F68] border-slate-300 hover:bg-[#EAE3D2]/50'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Gộp tất cả vai trò</span>
                  </button>
                  <button
                    type="button"
                    onClick={store.toggleIncludeUniversityWide}
                    className={`rounded-full px-3 min-h-[36px] text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none ${
                      store.includeUniversityWide
                        ? 'bg-[#0054A6] text-white border-[#0054A6]'
                        : 'bg-white text-[#133F68] border-slate-300 hover:bg-[#EAE3D2]/50'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Lịch toàn trường</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openPersonalNoteSheet(store.today)}
                    className="rounded bg-[#EAE3D2] hover:bg-[#DED1BE] text-[#02294E] font-eiu-display font-bold text-xs px-3.5 min-h-[36px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Ghi chú cá nhân</span>
                  </button>
                </div>
              </div>

              {/* 5 Official Calendar Category Pills */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600 inline-flex items-center gap-1">
                    <Filter className="w-3.5 h-3.5" />
                    Lớp hiển thị:
                  </span>
                  {ALL_CALENDAR_CATEGORIES.map((cat) => {
                    const meta = CALENDAR_CATEGORY_META[cat];
                    const active = store.activeCalendarCategories.includes(cat);
                    const count = store.filteredCalendarItems.filter(
                      (i) => i.category === cat
                    ).length;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => store.toggleCalendarCategory(cat)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors motion-reduce:transition-none ${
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
                        {!active && (
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: meta.colorHex }}
                          />
                        )}
                        <span>{meta.label}</span>
                        <span className="font-eiu-serif tabular-nums text-[11px] opacity-90">
                          ({count})
                        </span>
                      </button>
                    );
                  })}
                </div>
                <span className="font-eiu-serif tabular-nums text-xs font-bold text-[#133F68]">
                  Hiển thị {store.filteredCalendarItems.length} lịch khớp ngữ cảnh
                </span>
              </div>
            </section>

            {/* VIEW MODE A: TUẦN (7-COLUMN SCHEDULE BOARD) */}
            {calendarView === 'week' && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3 items-start">
                {activeWeekDates.map((isoDate) => {
                  const isToday = isoDate === store.today;
                  const dayItems = store.filteredCalendarItems.filter(
                    (i) => i.date === isoDate
                  );
                  return (
                    <div
                      key={isoDate}
                      className={`bg-white border ${
                        isToday
                          ? 'border-[#C10230] border-t-[3px] border-t-[#C10230]'
                          : 'border-slate-200 border-t-2 border-t-[#133F68]'
                      } min-h-[260px] flex flex-col`}
                    >
                      <div
                        className={`px-3 py-2.5 border-b flex items-center justify-between ${
                          isToday
                            ? 'bg-[#02294E] text-white border-[#02294E]'
                            : 'bg-[#F8FAFC] text-[#02294E] border-slate-200'
                        }`}
                      >
                        <div>
                          <span className="font-eiu-display text-xs font-bold block">
                            {getViWeekdayShort(isoDate)}
                          </span>
                          <span
                            className={`font-eiu-serif tabular-nums text-sm font-bold ${
                              isToday ? 'text-[#FCB900]' : 'text-[#133F68]'
                            }`}
                          >
                            {getShortDayMonth(isoDate)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => openPersonalNoteSheet(isoDate)}
                          title={`Thêm ghi chú ngày ${formatIsoDateVi(isoDate)}`}
                          className={`w-7 h-7 rounded inline-flex items-center justify-center transition-colors motion-reduce:transition-none ${
                            isToday
                              ? 'bg-white/15 hover:bg-white/25 text-white'
                              : 'bg-white border border-slate-300 hover:border-[#0054A6] text-[#133F68]'
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="p-2.5 space-y-2 flex-1">
                        {dayItems.length === 0 ? (
                          <p className="text-[11px] text-slate-500 text-center py-6">
                            Trống lịch
                          </p>
                        ) : (
                          dayItems.map((item) => {
                            const catMeta =
                              CALENDAR_CATEGORY_META[item.category];
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => openCalendarSheet(item.id)}
                                className="w-full text-left bg-[#F8FAFC] hover:bg-[#F0F6FC] border border-slate-200 p-2.5 transition-colors motion-reduce:transition-none block"
                                style={{
                                  borderTopWidth: '3px',
                                  borderTopColor: catMeta.colorHex,
                                }}
                              >
                                <div className="flex items-center justify-between gap-1 mb-1">
                                  <span className="font-eiu-serif tabular-nums text-[11px] font-bold text-[#133F68]">
                                    {item.startTime}–{item.endTime}
                                  </span>
                                  {item.roomCode && (
                                    <span className="font-eiu-serif text-[10px] font-bold bg-[#EAE3D2] text-[#02294E] px-1.5 py-0.5">
                                      {item.roomCode}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs font-bold text-[#02294E] leading-snug line-clamp-3 break-words">
                                  {sanitizeDisplayText(item.title)}
                                </p>
                                <p className="text-[10.5px] text-slate-600 mt-1 truncate">
                                  {catMeta.shortLabel}
                                </p>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* VIEW MODE B: THÁNG (FULL DECEMBER 2026 GRID) */}
            {calendarView === 'month' && (
              <div className="bg-white border border-slate-200 overflow-x-auto">
                <div className="min-w-[780px]">
                  <div className="grid grid-cols-7 bg-[#133F68] text-white">
                    {['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'].map(
                      (dayLabel) => (
                        <div
                          key={dayLabel}
                          className="px-3 py-2.5 text-xs font-eiu-display font-bold text-center border-r border-white/15 last:border-r-0"
                        >
                          {dayLabel}
                        </div>
                      )
                    )}
                  </div>
                  <div className="grid grid-cols-7 divide-x divide-y divide-slate-200">
                    {dec2026MonthCells.map((cell, index) => {
                      if (!cell.iso || !cell.dayNum) {
                        return (
                          <div
                            key={`empty-${index}`}
                            className="min-h-[118px] bg-slate-50/80"
                          />
                        );
                      }
                      const isToday = cell.iso === store.today;
                      const dayItems = store.filteredCalendarItems.filter(
                        (i) => i.date === cell.iso
                      );
                      return (
                        <div
                          key={cell.iso}
                          className={`min-h-[118px] p-2 flex flex-col ${
                            isToday ? 'bg-[#FCB900]/10' : 'bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span
                              className={`font-eiu-serif tabular-nums text-xs font-bold px-1.5 py-0.5 ${
                                isToday
                                  ? 'bg-[#C10230] text-white'
                                  : 'text-[#133F68]'
                              }`}
                            >
                              {String(cell.dayNum).padStart(2, '0')}
                            </span>
                            <button
                              type="button"
                              onClick={() => openPersonalNoteSheet(cell.iso!)}
                              aria-label={`Thêm ghi chú ngày ${cell.dayNum}/12`}
                              className="text-slate-500 hover:text-[#0054A6] p-0.5"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="space-y-1 flex-1">
                            {dayItems.map((item) => {
                              const catMeta =
                                CALENDAR_CATEGORY_META[item.category];
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => openCalendarSheet(item.id)}
                                  className="w-full text-left px-1.5 py-1 text-[11px] font-semibold text-white truncate block hover:opacity-90 transition-opacity motion-reduce:transition-none"
                                  style={{ backgroundColor: catMeta.colorHex }}
                                  title={`${item.startTime}–${item.endTime} ${sanitizeDisplayText(item.title)}`}
                                >
                                  <span className="font-eiu-serif tabular-nums mr-1">
                                    {item.startTime}
                                  </span>
                                  {sanitizeDisplayText(item.title)}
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

            {/* VIEW MODE C: LỊCH TRÌNH (CHRONOLOGICAL TABLE) */}
            {calendarView === 'agenda' && (
              <div className="bg-white border border-slate-200 overflow-x-auto">
                <table className="eiu-table">
                  <thead>
                    <tr>
                      <th className="w-[140px]">Ngày và Giờ</th>
                      <th className="w-[155px]">Danh mục</th>
                      <th>Nội dung công tác</th>
                      <th className="w-[210px]">Địa điểm / Phòng EIU</th>
                      <th className="w-[165px] text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {store.filteredCalendarItems.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="text-center text-slate-600 py-8"
                        >
                          Không có lịch công tác khớp bộ lọc đang chọn.
                        </td>
                      </tr>
                    ) : (
                      store.filteredCalendarItems.map((item) => {
                        const catMeta = CALENDAR_CATEGORY_META[item.category];
                        return (
                          <tr key={item.id}>
                            <td className="font-eiu-serif tabular-nums">
                              <div className="font-bold text-[#02294E]">
                                {formatIsoDateVi(item.date)}
                              </div>
                              <div className="text-xs text-slate-600">
                                {item.startTime}–{item.endTime}
                              </div>
                            </td>
                            <td>
                              <span
                                className="rounded-full px-2.5 py-1 text-[11px] font-bold text-white inline-block"
                                style={{ backgroundColor: catMeta.colorHex }}
                              >
                                {catMeta.shortLabel}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                onClick={() => openCalendarSheet(item.id)}
                                className="text-left font-bold text-[#02294E] hover:text-[#0054A6]"
                              >
                                {sanitizeDisplayText(item.title)}
                              </button>
                              <div className="text-xs text-slate-600 mt-0.5">
                                {item.organizer}
                              </div>
                            </td>
                            <td>
                              <div className="text-xs font-semibold text-[#133F68]">
                                {item.location}
                              </div>
                              {item.roomCode && (
                                <span className="font-eiu-serif text-[11px] font-bold text-[#51803A]">
                                  Mã phòng: {item.roomCode}
                                </span>
                              )}
                            </td>
                            <td className="text-center">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openCalendarSheet(item.id)}
                                  className="rounded border border-slate-300 hover:border-[#0054A6] px-2.5 py-1 text-xs font-semibold text-[#133F68]"
                                >
                                  Chi tiết
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    store.exportCalendarItemIcs(item)
                                  }
                                  title="Xuất tệp .ics"
                                  className="rounded bg-[#EAE3D2] hover:bg-[#DED1BE] px-2.5 py-1 text-xs font-bold text-[#02294E] inline-flex items-center gap-1"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>.ics</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* INLINE 08 PHÒNG EIU ROOM MATRIX STRIP */}
            <section className="bg-white border border-slate-200 border-t-2 border-t-[#51803A]">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-eiu-display text-base font-bold text-[#02294E] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#51803A]" />
                  <span>Ma trận Khóa lịch 08 Phòng và Không gian EIU</span>
                </h3>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRoomMatrixDate('all')}
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      roomMatrixDate === 'all'
                        ? 'bg-[#133F68] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-[#EAE3D2]'
                    }`}
                  >
                    Toàn tháng 12
                  </button>
                  {ROOM_MATRIX_DATES.map((iso) => (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setRoomMatrixDate(iso)}
                      className={`rounded-full px-2.5 py-1 font-eiu-serif tabular-nums text-xs font-bold ${
                        roomMatrixDate === iso
                          ? 'bg-[#51803A] text-white'
                          : 'bg-slate-100 text-[#133F68] hover:bg-[#EAE3D2]'
                      }`}
                    >
                      {getShortDayMonth(iso)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:gap-px bg-slate-200">
                {store.rooms.map((room) => {
                  const slots = roomBookingsByCode.get(room.code) ?? [];
                  const hasBooked = slots.length > 0;
                  return (
                    <div
                      key={room.code}
                      className="bg-white p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-eiu-display text-sm font-bold text-[#02294E] leading-snug">
                            {room.name}
                          </h4>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold shrink-0 ${
                              hasBooked
                                ? 'bg-[#C10230]/10 text-[#9E0024]'
                                : 'bg-[#51803A]/12 text-[#2E521D]'
                            }`}
                          >
                            {hasBooked ? `${slots.length} khung` : 'Trống lịch'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-600">
                          <span className="font-eiu-serif font-bold text-[#133F68]">
                            {room.code}
                          </span>
                          <span>· {room.capacityLabel}</span>
                          <span>· {room.building}</span>
                        </div>
                        <p className="text-[11.5px] text-slate-600 mt-1">
                          {room.usage}
                        </p>

                        {slots.length > 0 ? (
                          <ul className="mt-2.5 space-y-1.5">
                            {slots.slice(0, 3).map((slot) => (
                              <li key={slot.id}>
                                <button
                                  type="button"
                                  onClick={() => openCalendarSheet(slot.id)}
                                  className="w-full text-left px-2.5 py-1.5 bg-[#F8FAFC] hover:bg-[#F0F6FC] border border-slate-200 text-[11px]"
                                >
                                  <span className="font-eiu-serif tabular-nums font-bold text-[#C10230]">
                                    {roomMatrixDate === 'all'
                                      ? `${getShortDayMonth(slot.date)} `
                                      : ''}
                                    {slot.startTime}–{slot.endTime}
                                  </span>
                                  <span className="block text-slate-800 font-medium truncate">
                                    {sanitizeDisplayText(slot.title)}
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-2.5 text-[11.5px] text-[#2E521D] bg-[#51803A]/8 px-2.5 py-2">
                            Sẵn sàng đặt lịch qua Văn phòng 206.B06.
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          openRoomBookingSheet(
                            room.code,
                            roomMatrixDate === 'all'
                              ? '2026-12-08'
                              : roomMatrixDate
                          )
                        }
                        className="w-full rounded border border-[#0054A6] text-[#0054A6] hover:bg-[#0054A6] hover:text-white font-eiu-display font-bold text-xs min-h-[34px] inline-flex items-center justify-center gap-1.5 transition-colors motion-reduce:transition-none"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Đặt {room.shortName}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ================================================================
            TAB 3: PIPELINE KẾ HOẠCH (BGH) — 5-COLUMN VISUAL STAGE BOARD
        ================================================================ */}
        {activeTab === 'plans' && (
          <div className="space-y-4">
            {/* Pipeline Control & Filter Bar */}
            <section className="bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-eiu-display text-base font-bold text-[#02294E]">
                  Pipeline Xét duyệt Kế hoạch 06 Bước và Vòng phản hồi BGH
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Theo dõi trực quan điểm nghẽn trên 55 đơn vị cơ sở. Bấm vào thẻ bất kỳ để mở hồ sơ trượt ngang, duyệt bước hoặc ghi nhận góp ý BGH.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={planQuery}
                    onChange={(e) => setPlanQuery(e.target.value)}
                    placeholder="Tìm mã KH, tên chương trình..."
                    className="rounded border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-500 min-h-[36px] w-[220px] focus:border-[#0054A6] focus:outline-none"
                  />
                </div>
                {(
                  [
                    { id: 'all', label: 'Tất cả' },
                    { id: 'bgh_loop', label: 'Sửa theo BGH' },
                    { id: 'pending_review', label: 'Đang thẩm định' },
                    { id: 'approved', label: 'Đã phê duyệt' },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setPlanQuickFilter(pill.id)}
                    className={`rounded-full px-3 min-h-[34px] text-xs font-semibold transition-colors motion-reduce:transition-none ${
                      planQuickFilter === pill.id
                        ? 'bg-[#C10230] text-white'
                        : 'bg-slate-100 text-[#133F68] hover:bg-[#EAE3D2]'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </section>

            {/* 5-Column Full-Width Horizontal Visual Pipeline */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 items-start">
              {(
                [
                  {
                    id: 'col-unit-cluster',
                    title: 'Cơ sở / Cụm và Ban',
                    subtitle: 'Bước 1–2 · Song song',
                    accentHex: '#0054A6',
                    stages: ['unit_submitted', 'cluster_dept_review'] as PlanStage[],
                  },
                  {
                    id: 'col-office',
                    title: 'VP rà thể thức',
                    subtitle: 'Bước 3 · VP 206.B06',
                    accentHex: '#A68556',
                    stages: ['office_format_review'] as PlanStage[],
                  },
                  {
                    id: 'col-btk',
                    title: 'BTK duyệt',
                    subtitle: 'Bước 4 · Ký trình BGH',
                    accentHex: '#133F68',
                    stages: ['btk_review'] as PlanStage[],
                  },
                  {
                    id: 'col-bgh',
                    title: 'Trình BGH / Sửa theo BGH',
                    subtitle: 'Bước 5 · Vòng lặp v2',
                    accentHex: '#C10230',
                    stages: ['submitted_to_bgh', 'bgh_revision_needed'] as PlanStage[],
                  },
                  {
                    id: 'col-approved',
                    title: 'Đã phê duyệt',
                    subtitle: 'Bước 6 · Ban hành',
                    accentHex: '#51803A',
                    stages: ['approved'] as PlanStage[],
                  },
                ] as const
              ).map((col) => {
                const colPlans = filteredPlans.filter((p) =>
                  col.stages.includes(p.stage)
                );
                return (
                  <div
                    key={col.id}
                    className="bg-[#EFEFEF]/80 border border-slate-200 flex flex-col min-h-[420px]"
                    style={{
                      borderTopWidth: '3px',
                      borderTopColor: col.accentHex,
                    }}
                  >
                    <div className="px-3.5 py-3 bg-white border-b border-slate-200 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-eiu-display text-[13px] font-extrabold text-[#02294E] leading-snug">
                          {col.title}
                        </h3>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          {col.subtitle}
                        </p>
                      </div>
                      <span
                        className="font-eiu-serif tabular-nums text-xs font-bold text-white rounded-full px-2 py-0.5 shrink-0"
                        style={{ backgroundColor: col.accentHex }}
                      >
                        {colPlans.length}
                      </span>
                    </div>

                    <div className="p-2.5 space-y-2.5 flex-1">
                      {colPlans.length === 0 ? (
                        <div className="px-3 py-8 text-center text-xs text-slate-500 border border-dashed border-slate-300 bg-white/60">
                          Không có kế hoạch ở chặng này
                        </div>
                      ) : (
                        colPlans.map((plan) => {
                          const stageMeta = PLAN_STAGE_META[plan.stage];
                          const isBghLoop =
                            plan.stage === 'bgh_revision_needed';
                          const room = getRoomByCode(plan.roomCode);

                          return (
                            <article
                              key={plan.id}
                              onClick={() => openPlanSheet(plan.id)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  openPlanSheet(plan.id);
                                }
                              }}
                              className={`bg-white border ${
                                isBghLoop
                                  ? 'border-[#C10230] ring-1 ring-[#C10230]/20'
                                  : 'border-slate-200 hover:border-[#0054A6]'
                              } p-3.5 cursor-pointer transition-colors motion-reduce:transition-none space-y-2.5`}
                            >
                              <h4 className="font-eiu-display text-[13px] font-bold text-[#02294E] leading-snug break-words">
                                {sanitizeDisplayText(plan.title)}
                              </h4>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-eiu-serif text-xs font-bold text-[#133F68] bg-[#EAE3D2]/70 px-1.5 py-0.5">
                                  {plan.planCode}
                                </span>
                                <span className="font-eiu-serif text-[11px] font-bold bg-[#133F68] text-white px-1.5 py-0.5">
                                  v{plan.currentVersion}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${getToneBadgeClasses(
                                    stageMeta.tone
                                  )}`}
                                >
                                  {stageMeta.shortLabel}
                                </span>
                              </div>

                              {isBghLoop && plan.bghFeedback && (
                                <div className="bg-[#C10230]/8 border border-[#C10230]/25 px-2.5 py-2 text-[11px] text-[#9E0024] leading-snug">
                                  <span className="font-bold flex items-center gap-1 mb-0.5">
                                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                    BGH yêu cầu bổ sung
                                  </span>
                                  <p className="line-clamp-2">
                                    {sanitizeDisplayText(plan.bghFeedback.note)}
                                  </p>
                                </div>
                              )}

                              <div className="space-y-1 text-[11.5px] text-slate-600">
                                <p className="truncate font-medium text-slate-800">
                                  {plan.submittingUnit}
                                </p>
                                <div className="flex items-center justify-between gap-2 font-eiu-serif tabular-nums">
                                  <span>{plan.eventDateLabel}</span>
                                  <span className="font-bold text-[#133F68]">
                                    {formatVndCurrency(plan.budgetVnd)}
                                  </span>
                                </div>
                                {room && (
                                  <p className="text-[11px] text-[#0054A6] font-medium truncate">
                                    {room.shortName} ({room.capacityLabel})
                                  </p>
                                )}
                              </div>

                              {/* Mini Review Status Dots */}
                              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`px-1.5 py-0.5 font-semibold ${
                                      plan.parallelFeedback.clusterReview
                                        .status === 'approved'
                                        ? 'bg-[#51803A]/15 text-[#2E521D]'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    Cụm
                                  </span>
                                  <span
                                    className={`px-1.5 py-0.5 font-semibold ${
                                      plan.parallelFeedback.deptReview
                                        .status === 'approved'
                                        ? 'bg-[#51803A]/15 text-[#2E521D]'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    Ban
                                  </span>
                                  <span
                                    className={`px-1.5 py-0.5 font-semibold ${
                                      plan.officeFormatNote.status === 'passed'
                                        ? 'bg-[#51803A]/15 text-[#2E521D]'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    VP
                                  </span>
                                </div>
                                <span className="inline-flex items-center gap-1 text-slate-600 font-eiu-serif tabular-nums">
                                  <MessageSquare className="w-3 h-3" />
                                  {plan.comments.length}
                                </span>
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
          </div>
        )}

        {/* ================================================================
            TAB 4: LUỒNG TICKET LIÊN ĐƠN VỊ — VISUAL 4-LANE TICKET DECK
        ================================================================ */}
        {activeTab === 'tickets' && (
          <div className="space-y-4">
            {/* Ticket Deck Filter & Action Strip */}
            <section className="bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-eiu-display text-base font-bold text-[#02294E]">
                  Luồng Ticket Chuyên môn Liên đơn vị (04 Làn Tác nghiệp)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Đặt 08 phòng EIU có kiểm trùng tự động, đăng tải sự kiện /su-kien, cấp GCN chuẩn QĐ 28 (SLA 07 ngày) và truyền thông.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={ticketQuery}
                    onChange={(e) => setTicketQuery(e.target.value)}
                    placeholder="Tìm mã Ticket, phòng, đơn vị..."
                    className="rounded border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-500 min-h-[36px] w-[215px] focus:border-[#0054A6] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => openRoomBookingSheet()}
                  className="rounded bg-[#FCB900] hover:bg-[#e5a800] text-[#02294E] font-eiu-display font-extrabold text-xs px-3.5 min-h-[36px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Tạo Ticket Đặt 08 Phòng EIU</span>
                </button>
              </div>

              {/* Status Filter Pills */}
              <div className="w-full pt-3 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Tất cả trạng thái' },
                    { id: 'submitted', label: 'Mới tiếp nhận' },
                    { id: 'in_processing', label: 'Đang xử lý' },
                    { id: 'pending_approval', label: 'Chờ chốt duyệt' },
                    { id: 'approved', label: 'Đã duyệt hoàn tất' },
                    { id: 'returned', label: 'Yêu cầu bổ sung' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setTicketStatusFilter(st.id)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors motion-reduce:transition-none ${
                      ticketStatusFilter === st.id
                        ? 'bg-[#133F68] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-[#EAE3D2]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </section>

            {/* 4-Lane Visual Ticket Deck */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
              {(
                [
                  {
                    id: 'lane-room',
                    title: 'Đặt 08 phòng EIU',
                    route: 'Kiểm trùng lịch → VP 206.B06 → Khóa lịch',
                    accentHex: '#0054A6',
                    predicate: (t: ProtoTicket) => t.type === 'room_booking',
                    hasQuickCreate: true,
                  },
                  {
                    id: 'lane-event',
                    title: 'Đăng sự kiện → Ban TG-PT PT',
                    route: 'Setup cổng /su-kien → Thường trực publish',
                    accentHex: '#133F68',
                    predicate: (t: ProtoTicket) => t.type === 'event_publish',
                    hasQuickCreate: false,
                  },
                  {
                    id: 'lane-gcn',
                    title: 'Cấp GCN → VP 206.B06',
                    route: 'Phụ lục 1 MSSV → QĐ SLA 07 ngày → /portal',
                    accentHex: '#C10230',
                    predicate: (t: ProtoTicket) => t.type === 'gcn_issue',
                    hasQuickCreate: false,
                  },
                  {
                    id: 'lane-media-admin',
                    title: 'Truyền thông và Hành chính',
                    route: 'Ban TG-PT TG · Tài sản 206.B06 · Nhân sự',
                    accentHex: '#A68556',
                    predicate: (t: ProtoTicket) =>
                      t.type === 'media_request' ||
                      t.type === 'office_admin' ||
                      t.type === 'org_personnel',
                    hasQuickCreate: false,
                  },
                ] as const
              ).map((lane) => {
                const laneTickets = filteredTickets.filter(lane.predicate);
                return (
                  <div
                    key={lane.id}
                    className="bg-[#EFEFEF]/80 border border-slate-200 flex flex-col min-h-[440px]"
                    style={{
                      borderTopWidth: '3px',
                      borderTopColor: lane.accentHex,
                    }}
                  >
                    <div className="px-3.5 py-3 bg-white border-b border-slate-200 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-eiu-display text-[13.5px] font-extrabold text-[#02294E] leading-snug">
                          {lane.title}
                        </h3>
                        <span
                          className="font-eiu-serif tabular-nums text-xs font-bold text-white rounded-full px-2 py-0.5 shrink-0"
                          style={{ backgroundColor: lane.accentHex }}
                        >
                          {laneTickets.length}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">
                        {lane.route}
                      </p>
                      {lane.hasQuickCreate && (
                        <button
                          type="button"
                          onClick={() => openRoomBookingSheet()}
                          className="w-full rounded bg-[#0054A6]/10 hover:bg-[#0054A6] text-[#0054A6] hover:text-white font-eiu-display font-bold text-xs py-1.5 inline-flex items-center justify-center gap-1 transition-colors motion-reduce:transition-none"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Đặt phòng mới (kiểm trùng)</span>
                        </button>
                      )}
                    </div>

                    <div className="p-2.5 space-y-2.5 flex-1">
                      {laneTickets.length === 0 ? (
                        <div className="px-3 py-8 text-center text-xs text-slate-500 border border-dashed border-slate-300 bg-white/60">
                          Không có Ticket trong làn này
                        </div>
                      ) : (
                        laneTickets.map((tk) => {
                          const statusMeta = TICKET_STATUS_META[tk.status];
                          const prioMeta = getPriorityMeta(tk.priority);
                          const completedSteps = tk.steps.filter(
                            (s) => s.status === 'done'
                          ).length;

                          return (
                            <article
                              key={tk.id}
                              onClick={() => openTicketSheet(tk.id)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  openTicketSheet(tk.id);
                                }
                              }}
                              className="bg-white border border-slate-200 hover:border-[#0054A6] p-3.5 cursor-pointer transition-colors motion-reduce:transition-none space-y-2.5"
                            >
                              <h4 className="font-eiu-display text-[13px] font-bold text-[#02294E] leading-snug break-words">
                                {sanitizeDisplayText(tk.title)}
                              </h4>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-eiu-serif text-xs font-bold text-[#133F68] bg-[#EAE3D2]/70 px-1.5 py-0.5">
                                  {tk.ticketCode}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${getToneSoftClasses(
                                    statusMeta.tone
                                  )}`}
                                >
                                  {statusMeta.label}
                                </span>
                                {tk.priority === 'urgent' && (
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${prioMeta.classes}`}
                                  >
                                    {prioMeta.label}
                                  </span>
                                )}
                              </div>

                              {/* Domain-specific crisp metadata strip */}
                              {tk.roomBooking && (
                                <div className="bg-[#0054A6]/6 border border-[#0054A6]/20 px-2.5 py-1.5 text-[11.5px] text-[#02294E]">
                                  <span className="font-eiu-serif font-bold text-[#0054A6]">
                                    {tk.roomBooking.roomCode}
                                  </span>
                                  <span>
                                    {' '}
                                    · {formatIsoDateVi(tk.roomBooking.date)} (
                                    {tk.roomBooking.startTime}–
                                    {tk.roomBooking.endTime})
                                  </span>
                                </div>
                              )}

                              {tk.gcnDetails && (
                                <div className="bg-[#C10230]/6 border border-[#C10230]/20 px-2.5 py-1.5 text-[11.5px] text-[#02294E] flex items-center justify-between gap-2">
                                  <span className="font-semibold">
                                    {tk.gcnDetails.studentCount} SV ·{' '}
                                    {tk.gcnDetails.decisionNumberDraft}
                                  </span>
                                  <span className="font-eiu-serif tabular-nums font-bold text-[#C10230]">
                                    {tk.gcnDetails.workingDaysElapsed}/7 ngày
                                  </span>
                                </div>
                              )}

                              {tk.eventPublishDetails && (
                                <div className="bg-[#133F68]/6 border border-[#133F68]/20 px-2.5 py-1.5 text-[11.5px] text-[#02294E]">
                                  {tk.eventPublishDetails.sv5tCriterion} · Tối đa{' '}
                                  {tk.eventPublishDetails.maxParticipants} SV
                                </div>
                              )}

                              <div className="text-[11.5px] text-slate-600 space-y-1">
                                <p className="truncate font-medium text-slate-800">
                                  Đề xuất: {tk.requesterUnit}
                                </p>
                                <p className="truncate">
                                  {sanitizeDisplayText(tk.slaLabel)}
                                </p>
                              </div>

                              {/* 3-step micro bar */}
                              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1 flex-1">
                                  {tk.steps.map((step, idx) => (
                                    <span
                                      key={idx}
                                      className={`h-1.5 flex-1 ${
                                        step.status === 'done'
                                          ? 'bg-[#51803A]'
                                          : step.status === 'current'
                                            ? 'bg-[#FCB900]'
                                            : 'bg-slate-200'
                                      }`}
                                    />
                                  ))}
                                </div>
                                <span className="font-eiu-serif tabular-nums text-[11px] font-bold text-slate-600 shrink-0">
                                  {completedSteps}/{tk.steps.length} bước
                                </span>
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
          </div>
        )}

        {/* ================================================================
            TAB 5: BẢNG CÔNG VIỆC — 4-COLUMN KANBAN + BROADCAST PROGRESS
        ================================================================ */}
        {activeTab === 'tasks' && (
          <div className="space-y-5">
            {/* Broadcast 25 Chi hội / 30 CLB Progress Strip */}
            <section className="bg-white border border-slate-200 border-t-2 border-t-[#0054A6]">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-eiu-display text-base font-bold text-[#02294E] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#0054A6]" />
                  <span>Tiến độ Giao việc Đồng loạt Cơ sở (25 Chi hội và 30 CLB)</span>
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setOnlyMyTasks(false)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      !onlyMyTasks
                        ? 'bg-[#133F68] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-[#EAE3D2]'
                    }`}
                  >
                    Tất cả tác vụ ({store.tasks.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnlyMyTasks(true)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      onlyMyTasks
                        ? 'bg-[#133F68] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-[#EAE3D2]'
                    }`}
                  >
                    Liên quan vai trò của tôi
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                {broadcastTasks.map((bt) => {
                  const total = bt.broadcastTotal ?? 1;
                  const done = bt.broadcastCompleted ?? 0;
                  const pct = Math.round((done / total) * 100);
                  const expanded = expandedBroadcastId === bt.id;
                  return (
                    <div key={bt.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h3 className="font-eiu-display text-sm font-bold text-[#02294E] leading-snug">
                            {sanitizeDisplayText(bt.title)}
                          </h3>
                          <p className="text-xs text-slate-600 mt-0.5">
                            <span className="font-eiu-serif font-bold text-[#133F68]">
                              {bt.code}
                            </span>{' '}
                            · {bt.broadcastTargetLabel} · Hạn {bt.dueDateLabel}
                          </p>
                        </div>
                        <span className="font-eiu-serif tabular-nums text-base font-bold text-[#0054A6] shrink-0">
                          {done}/{total} ({pct}%)
                        </span>
                      </div>

                      <div className="h-2 bg-slate-200 overflow-hidden">
                        <div
                          className="h-full transition-all motion-reduce:transition-none"
                          style={{
                            width: `${pct}%`,
                            backgroundColor:
                              pct >= 85 ? '#51803A' : '#0054A6',
                          }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedBroadcastId(expanded ? null : bt.id)
                          }
                          className="text-xs font-semibold text-[#0054A6] hover:text-[#133F68] inline-flex items-center gap-1"
                        >
                          <span>
                            {expanded
                              ? 'Ẩn danh sách đơn vị'
                              : 'Xem chi tiết đơn vị đã nộp và chưa nộp'}
                          </span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform motion-reduce:transition-none ${
                              expanded ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => openTaskSheet(bt.id)}
                          className="text-xs font-bold text-[#133F68] hover:text-[#0054A6]"
                        >
                          Mở thẻ tác vụ →
                        </button>
                      </div>

                      {expanded && bt.broadcastUnits && (
                        <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {bt.broadcastUnits.map((unit) => (
                            <div
                              key={unit.unitCode}
                              className={`px-2.5 py-1.5 text-xs flex items-center justify-between gap-2 ${
                                unit.submitted
                                  ? 'bg-[#51803A]/10 text-[#2E521D]'
                                  : 'bg-[#C10230]/8 text-[#9E0024]'
                              }`}
                            >
                              <span className="font-medium truncate">
                                {unit.unitName}
                              </span>
                              <span className="font-eiu-serif tabular-nums text-[11px] font-bold shrink-0">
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

            {/* Full-Width 4-Column Kanban Board */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
              {(
                [
                  {
                    status: 'todo' as TaskStatus,
                    title: 'Giao việc',
                    accentHex: '#64748B',
                    prev: null,
                    next: 'in_progress' as TaskStatus,
                  },
                  {
                    status: 'in_progress' as TaskStatus,
                    title: 'Đang thực hiện',
                    accentHex: '#0054A6',
                    prev: 'todo' as TaskStatus,
                    next: 'review' as TaskStatus,
                  },
                  {
                    status: 'review' as TaskStatus,
                    title: 'Chờ nghiệm thu',
                    accentHex: '#FCB900',
                    prev: 'in_progress' as TaskStatus,
                    next: 'done' as TaskStatus,
                  },
                  {
                    status: 'done' as TaskStatus,
                    title: 'Đã hoàn thành',
                    accentHex: '#51803A',
                    prev: 'review' as TaskStatus,
                    next: null,
                  },
                ] as const
              ).map((col) => {
                const colTasks = filteredTasks.filter(
                  (t) => t.status === col.status
                );
                return (
                  <div
                    key={col.status}
                    className="bg-[#EFEFEF]/80 border border-slate-200 flex flex-col min-h-[420px]"
                    style={{
                      borderTopWidth: '3px',
                      borderTopColor: col.accentHex,
                    }}
                  >
                    <div className="px-3.5 py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
                      <h3 className="font-eiu-display text-sm font-extrabold text-[#02294E]">
                        {col.title}
                      </h3>
                      <span
                        className={`font-eiu-serif tabular-nums text-xs font-bold rounded-full px-2 py-0.5 ${
                          col.status === 'review'
                            ? 'bg-[#FCB900] text-[#02294E]'
                            : 'text-white'
                        }`}
                        style={
                          col.status === 'review'
                            ? undefined
                            : { backgroundColor: col.accentHex }
                        }
                      >
                        {colTasks.length}
                      </span>
                    </div>

                    <div className="p-2.5 space-y-2.5 flex-1">
                      {colTasks.length === 0 ? (
                        <div className="px-3 py-8 text-center text-xs text-slate-500 border border-dashed border-slate-300 bg-white/60">
                          Chưa có đầu việc ở cột này
                        </div>
                      ) : (
                        colTasks.map((task) => {
                          const prio = getPriorityMeta(task.priority);
                          const ckDone = task.checklist.filter(
                            (c) => c.done
                          ).length;
                          const ckTotal = task.checklist.length;
                          return (
                            <article
                              key={task.id}
                              className="bg-white border border-slate-200 hover:border-[#0054A6] p-3.5 transition-colors motion-reduce:transition-none space-y-2.5"
                            >
                              <button
                                type="button"
                                onClick={() => openTaskSheet(task.id)}
                                className="w-full text-left space-y-2"
                              >
                                <h4 className="font-eiu-display text-[13px] font-bold text-[#02294E] hover:text-[#0054A6] leading-snug break-words">
                                  {sanitizeDisplayText(task.title)}
                                </h4>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-eiu-serif text-xs font-bold text-[#133F68] bg-[#EAE3D2]/70 px-1.5 py-0.5">
                                    {task.code}
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${prio.classes}`}
                                  >
                                    {prio.label}
                                  </span>
                                  {task.isBroadcast && (
                                    <span className="rounded-full bg-[#133F68] text-white px-2 py-0.5 text-[10.5px] font-bold">
                                      Broadcast
                                    </span>
                                  )}
                                </div>

                                {task.isBroadcast &&
                                  task.broadcastTotal &&
                                  task.broadcastCompleted !== undefined && (
                                    <div className="space-y-1">
                                      <div className="flex items-center justify-between text-[11px] font-eiu-serif tabular-nums font-bold text-[#0054A6]">
                                        <span>{task.broadcastTargetLabel}</span>
                                        <span>
                                          {task.broadcastCompleted}/
                                          {task.broadcastTotal}
                                        </span>
                                      </div>
                                      <div className="h-1.5 bg-slate-200 overflow-hidden">
                                        <div
                                          className="h-full bg-[#0054A6]"
                                          style={{
                                            width: `${Math.round(
                                              (task.broadcastCompleted /
                                                task.broadcastTotal) *
                                                100
                                            )}%`,
                                          }}
                                        />
                                      </div>
                                    </div>
                                  )}

                                <div className="text-[11.5px] text-slate-600 space-y-0.5">
                                  <p className="font-medium text-slate-800 truncate">
                                    {task.assigneeName}
                                  </p>
                                  <div className="flex items-center justify-between gap-2 font-eiu-serif tabular-nums">
                                    <span>Hạn {task.dueDateLabel}</span>
                                    <span>
                                      Mục kiểm: {ckDone}/{ckTotal}
                                    </span>
                                  </div>
                                </div>
                              </button>

                              {/* Quick Kanban Column Move Buttons */}
                              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                                {col.prev ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      store.moveTaskStatus(task.id, col.prev!)
                                    }
                                    className="rounded border border-slate-300 hover:border-[#133F68] px-2 py-1 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1"
                                    title="Lùi về bước trước"
                                  >
                                    <ArrowLeft className="w-3 h-3" />
                                    <span>Lùi</span>
                                  </button>
                                ) : (
                                  <span />
                                )}

                                {col.next ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      store.moveTaskStatus(task.id, col.next!)
                                    }
                                    className="rounded bg-[#133F68] hover:bg-[#02294E] text-white px-2.5 py-1 text-[11px] font-bold inline-flex items-center gap-1"
                                  >
                                    <span>Chuyển tiếp</span>
                                    <ArrowRight className="w-3 h-3" />
                                  </button>
                                ) : (
                                  <span className="text-[11px] font-bold text-[#51803A] inline-flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Xong
                                  </span>
                                )}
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
          </div>
        )}

        {/* ================================================================
            TAB 6: HỘI HỌP VÀ BKT — PAPERLESS MEETINGS + LIVE QR + VOTING + AUDIT
        ================================================================ */}
        {activeTab === 'meetings' && (
          <div className="space-y-6">
            {/* Paperless Meetings Horizontal Deck */}
            <section className="space-y-4">
              <div className="bg-white border border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-eiu-display text-base font-bold text-[#02294E]">
                    Phòng họp Không giấy và Biểu quyết Nghị quyết (QĐ 23/QĐ-HSV)
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Điểm danh QR động theo phiên họp, nghiên cứu văn kiện số và biểu quyết trực tuyến từng Nghị quyết.
                  </p>
                </div>
                <span className="font-eiu-serif tabular-nums text-xs font-bold bg-[#133F68] text-white px-3 py-1">
                  {store.meetings.length} phiên họp tháng 12/2026
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                {store.meetings.map((mtg: ProtoMeeting) => {
                  const isCheckedIn = mtg.checkedInPersonaIds.includes(
                    store.activePersona.id
                  );
                  const attendPct =
                    mtg.attendeeCount > 0
                      ? Math.round(
                          (mtg.checkedInCount / mtg.attendeeCount) * 100
                        )
                      : 0;

                  return (
                    <article
                      key={mtg.id}
                      className="bg-white border border-slate-200 border-t-[3px] border-t-[#133F68] flex flex-col"
                    >
                      {/* Meeting Header */}
                      <div className="p-5 border-b border-slate-200 space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-eiu-display text-[15px] font-bold text-[#02294E] leading-snug">
                            {sanitizeDisplayText(mtg.title)}
                          </h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold shrink-0 ${
                              mtg.status === 'ongoing'
                                ? 'bg-[#51803A] text-white'
                                : mtg.status === 'upcoming'
                                  ? 'bg-[#0054A6] text-white'
                                  : 'bg-slate-600 text-white'
                            }`}
                          >
                            {mtg.status === 'ongoing'
                              ? 'Đang diễn ra'
                              : mtg.status === 'upcoming'
                                ? 'Sắp diễn ra'
                                : 'Đã kết thúc'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                          <span className="font-eiu-serif font-bold text-[#133F68]">
                            {mtg.code}
                          </span>
                          <span className="font-eiu-serif tabular-nums">
                            {mtg.dateLabel} · {mtg.startTime}–{mtg.endTime}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#0054A6] font-medium">
                            <MapPin className="w-3.5 h-3.5" />
                            {mtg.location}
                          </span>
                        </div>

                        <div className="text-xs text-slate-600">
                          Chủ tọa:{' '}
                          <span className="font-semibold text-slate-800">
                            {mtg.chairName}
                          </span>{' '}
                          · Thư ký:{' '}
                          <span className="font-semibold text-slate-800">
                            {mtg.secretaryName}
                          </span>
                        </div>

                        {/* Live QR Check-in Strip */}
                        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 bg-[#F8FAFC] border border-slate-200 px-3.5 py-2.5">
                          <div className="flex items-center gap-3 flex-1 min-w-[160px]">
                            <QrCode className="w-5 h-5 text-[#133F68] shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span className="font-semibold text-[#02294E]">
                                  Điểm danh QR
                                </span>
                                <span className="font-eiu-serif tabular-nums font-bold text-[#133F68]">
                                  {mtg.checkedInCount}/{mtg.attendeeCount} (
                                  {attendPct}%)
                                </span>
                              </div>
                              <div className="h-1.5 bg-slate-200 overflow-hidden">
                                <div
                                  className="h-full bg-[#51803A] transition-all motion-reduce:transition-none"
                                  style={{ width: `${attendPct}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          {isCheckedIn ? (
                            <span className="rounded-full bg-[#51803A]/15 text-[#2E521D] px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#51803A]" />
                              <span>Đã điểm danh</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => store.checkInMeeting(mtg.id)}
                              className="rounded bg-[#FCB900] hover:bg-[#e5a800] text-[#02294E] font-eiu-display font-extrabold text-xs px-3.5 min-h-[36px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none shrink-0 cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              <span>Quét QR điểm danh</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Agenda & Paperless Docs */}
                      <div className="px-5 py-4 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAFAFA]">
                        <div>
                          <h4 className="font-eiu-display text-xs font-bold text-[#133F68] mb-2">
                            Chương trình nghị sự
                          </h4>
                          <ol className="space-y-1.5 text-xs text-slate-700 list-decimal pl-4">
                            {mtg.agenda.map((item, idx) => (
                              <li key={idx} className="leading-snug">
                                {sanitizeDisplayText(item)}
                              </li>
                            ))}
                          </ol>
                        </div>
                        <div>
                          <h4 className="font-eiu-display text-xs font-bold text-[#133F68] mb-2">
                            Tài liệu họp số ({mtg.documents.length})
                          </h4>
                          <ul className="space-y-1.5">
                            {mtg.documents.map((doc) => (
                              <li
                                key={doc.id}
                                className="flex items-start gap-2 text-xs text-slate-700 bg-white border border-slate-200 px-2.5 py-2"
                              >
                                <FileText className="w-3.5 h-3.5 text-[#0054A6] shrink-0 mt-0.5" />
                                <span className="min-w-0 flex-1">
                                  <span className="block font-semibold text-[#02294E] leading-snug">
                                    {sanitizeDisplayText(doc.title)}
                                  </span>
                                  <span className="font-eiu-serif text-[11px] text-slate-600">
                                    {doc.code} · {doc.size}
                                  </span>
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Live Resolution Voting */}
                      <div className="p-5 space-y-3">
                        <h4 className="font-eiu-display text-xs font-bold text-[#133F68] flex items-center gap-1.5">
                          <Vote className="w-4 h-4 text-[#C10230]" />
                          <span>Biểu quyết Nghị quyết trực tuyến</span>
                        </h4>

                        <div className="space-y-3">
                          {mtg.resolutions.map((res) => {
                            const myVote =
                              res.votedByPersona[store.activePersona.id];
                            const totalVotes =
                              res.agreeCount +
                              res.disagreeCount +
                              res.abstainCount;
                            const agreePct =
                              totalVotes > 0
                                ? Math.round(
                                    (res.agreeCount / totalVotes) * 100
                                  )
                                : 0;

                            return (
                              <div
                                key={res.id}
                                className="bg-[#F8FAFC] border border-slate-200 p-3.5 space-y-2.5"
                              >
                                <p className="text-xs font-bold text-[#02294E] leading-snug">
                                  {sanitizeDisplayText(res.title)}
                                </p>

                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-eiu-serif tabular-nums">
                                  <span className="text-[#2E521D] font-bold">
                                    Tán thành: {res.agreeCount} ({agreePct}%)
                                  </span>
                                  <span className="text-[#9E0024] font-bold">
                                    Không tán thành: {res.disagreeCount}
                                  </span>
                                  <span className="text-slate-600 font-bold">
                                    Ý kiến khác: {res.abstainCount}
                                  </span>
                                </div>

                                <div className="h-1.5 bg-slate-200 overflow-hidden">
                                  <div
                                    className="h-full bg-[#51803A] transition-all motion-reduce:transition-none"
                                    style={{ width: `${agreePct}%` }}
                                  />
                                </div>

                                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                  {(
                                    [
                                      {
                                        choice: 'agree',
                                        label: 'Tán thành',
                                        activeCls: 'bg-[#51803A] text-white border-[#51803A]',
                                      },
                                      {
                                        choice: 'disagree',
                                        label: 'Không tán thành',
                                        activeCls: 'bg-[#C10230] text-white border-[#C10230]',
                                      },
                                      {
                                        choice: 'abstain',
                                        label: 'Ý kiến khác',
                                        activeCls: 'bg-[#133F68] text-white border-[#133F68]',
                                      },
                                    ] as const
                                  ).map((btn) => {
                                    const selected = myVote === btn.choice;
                                    return (
                                      <button
                                        key={btn.choice}
                                        type="button"
                                        onClick={() =>
                                          store.voteMeetingResolution(
                                            mtg.id,
                                            res.id,
                                            btn.choice
                                          )
                                        }
                                        className={`rounded px-3 min-h-[32px] text-xs font-semibold border transition-colors motion-reduce:transition-none cursor-pointer ${
                                          selected
                                            ? btn.activeCls
                                            : 'bg-white text-slate-700 border-slate-300 hover:bg-[#EAE3D2]/50'
                                        }`}
                                      >
                                        {selected ? '✓ ' : ''}
                                        {btn.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Ban Kiểm tra Audit & Compliance Summary */}
            <section className="bg-white border border-slate-200 border-t-[3px] border-t-[#C10230]">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-eiu-display text-base font-bold text-[#02294E] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#C10230]" />
                  <span>Bảng Tổng hợp Giám sát Ban Kiểm tra (BKT)</span>
                </h2>
                <span className="text-xs font-semibold text-slate-600">
                  Phụ trách: Đ/c Trần Thị Thu Huyền · Trưởng Ban Kiểm tra
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                {/* Audit Column 1: SLA 07 ngày GCN (QĐ 28/QĐ-HSV) */}
                <div className="p-5 space-y-3">
                  <h3 className="font-eiu-display text-sm font-bold text-[#133F68]">
                    Giám sát SLA 07 ngày cấp GCN (QĐ 28)
                  </h3>
                  <ul className="divide-y divide-slate-100 border border-slate-200">
                    {gcnTickets.map((tk) => {
                      const days = tk.gcnDetails?.workingDaysElapsed ?? 0;
                      const isNearLimit = days >= 5 && tk.status !== 'approved';
                      return (
                        <li
                          key={tk.id}
                          className="p-3 flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => openTicketSheet(tk.id)}
                              className="text-left text-xs font-bold text-[#02294E] hover:text-[#0054A6]"
                            >
                              {tk.gcnDetails?.decisionNumberDraft ??
                                tk.ticketCode}
                            </button>
                            <p className="text-[11px] text-slate-600 truncate">
                              {tk.gcnDetails?.eventName ?? tk.title}
                            </p>
                            <p className="text-[11px] text-[#2E521D] mt-0.5">
                              {tk.gcnDetails?.sortedByMssv
                                ? 'Đạt chuẩn Phụ lục 1 (MSSV tăng dần)'
                                : 'Chưa đối soát MSSV'}
                            </p>
                          </div>
                          <span
                            className={`font-eiu-serif tabular-nums text-xs font-bold px-2 py-0.5 shrink-0 ${
                              tk.status === 'approved'
                                ? 'bg-[#51803A] text-white'
                                : isNearLimit
                                  ? 'bg-[#C10230] text-white'
                                  : 'bg-[#FCB900] text-[#02294E]'
                            }`}
                          >
                            {tk.status === 'approved'
                              ? 'Đạt SLA'
                              : `${days}/7 ngày`}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Audit Column 2: Kỷ luật Quy trình Kế hoạch 06 Bước */}
                <div className="p-5 space-y-3">
                  <h3 className="font-eiu-display text-sm font-bold text-[#133F68]">
                    Kiểm soát Vòng duyệt Kế hoạch và BGH
                  </h3>
                  <div className="divide-y divide-slate-100 border border-slate-200 text-xs">
                    <div className="px-3.5 py-2.5 flex items-center justify-between">
                      <span className="text-slate-700">
                        Tổng số Kế hoạch tháng 12
                      </span>
                      <span className="font-eiu-serif tabular-nums font-bold text-[#02294E]">
                        {store.plans.length} hồ sơ
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between">
                      <span className="text-slate-700">
                        Đang ở vòng sửa theo góp ý BGH
                      </span>
                      <span className="font-eiu-serif tabular-nums font-bold text-[#C10230]">
                        {bghRevisionCount} hồ sơ
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between">
                      <span className="text-slate-700">
                        Đã ban hành chính thức (Bước 6)
                      </span>
                      <span className="font-eiu-serif tabular-nums font-bold text-[#51803A]">
                        {
                          store.plans.filter((p) => p.stage === 'approved')
                            .length
                        }{' '}
                        hồ sơ
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between">
                      <span className="text-slate-700">
                        Kế hoạch có đề xuất Ngày tình nguyện
                      </span>
                      <span className="font-eiu-serif tabular-nums font-bold text-[#0054A6]">
                        {store.plans.filter((p) => p.hasVolunteerDays).length}{' '}
                        hồ sơ (100% đúng mốc 03 ngày)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Audit Column 3: Thi đua Cơ sở và Kỷ luật Tiếp nhận Thông báo */}
                <div className="p-5 space-y-3">
                  <h3 className="font-eiu-display text-sm font-bold text-[#133F68]">
                    Chuyên cần Cơ sở và Tiếp nhận Chỉ đạo
                  </h3>
                  <div className="space-y-3">
                    {broadcastTasks.map((bt) => {
                      const total = bt.broadcastTotal ?? 1;
                      const done = bt.broadcastCompleted ?? 0;
                      const pct = Math.round((done / total) * 100);
                      return (
                        <div key={bt.id} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-800">
                              {bt.broadcastTargetLabel}
                            </span>
                            <span className="font-eiu-serif tabular-nums font-bold text-[#133F68]">
                              {done}/{total} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 bg-slate-200 overflow-hidden">
                            <div
                              className="h-full bg-[#0054A6]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">
                          Tỷ lệ xác nhận Thông báo điều hành
                        </span>
                        <span className="font-eiu-serif tabular-nums font-bold text-[#51803A]">
                          {bktReadStats.read}/{bktReadStats.total} (
                          {bktReadStats.pct}%)
                        </span>
                      </div>
                      <div className="h-2 bg-slate-200 overflow-hidden">
                        <div
                          className="h-full bg-[#51803A]"
                          style={{ width: `${bktReadStats.pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* ====================================================================
          WIDE RIGHT SLIDE-OVER DETAIL SHEET (PLANS, TICKETS, TASKS, CALENDAR, ROOM BOOKING, PERSONAL NOTE)
      ==================================================================== */}
      {drawer.kind !== 'none' && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#02294E]/45"
          role="dialog"
          aria-modal="true"
          onClick={() => setDrawer({ kind: 'none' })}
        >
          <div
            className="w-full max-w-2xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* ---------------- SLIDE-OVER: PLAN DETAIL ---------------- */}
            {drawer.kind === 'plan' && activePlan && (
              <>
                <div className="px-6 py-4 bg-[#133F68] text-white border-b-[3px] border-[#A68556] flex items-start justify-between gap-4 shrink-0">
                  <div className="min-w-0">
                    <h2 className="font-eiu-display text-base font-extrabold leading-snug text-white">
                      {sanitizeDisplayText(activePlan.title)}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-[#DED1BE]">
                      <span className="font-eiu-serif font-bold text-[#FCB900]">
                        {activePlan.planCode}
                      </span>
                      <span>· Phiên bản v{activePlan.currentVersion}</span>
                      <span>· {activePlan.submittingUnit}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawer({ kind: 'none' })}
                    aria-label="Đóng chi tiết kế hoạch"
                    className="p-1.5 text-[#DED1BE] hover:text-white shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                  {/* 6-Step Visual Progress Stepper */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-eiu-display text-xs font-bold text-[#133F68]">
                        Tiến trình 06 bước xét duyệt
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getToneBadgeClasses(
                          PLAN_STAGE_META[activePlan.stage].tone
                        )}`}
                      >
                        {PLAN_STAGE_META[activePlan.stage].shortLabel}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
                      {PLAN_STAGE_ORDER.map((stageKey, idx) => {
                        const currentStep =
                          PLAN_STAGE_META[activePlan.stage].stepNumber;
                        const stepNum = idx + 1;
                        const isDone =
                          activePlan.stage === 'approved' ||
                          stepNum < currentStep;
                        const isCurrent =
                          activePlan.stage !== 'approved' &&
                          stepNum === currentStep;
                        const isBghLoopHere =
                          activePlan.stage === 'bgh_revision_needed' &&
                          stepNum === 5;
                        return (
                          <div
                            key={stageKey}
                            className={`px-2 py-2 text-center border text-[11px] ${
                              isBghLoopHere
                                ? 'bg-[#C10230] text-white border-[#C10230] font-bold'
                                : isDone
                                  ? 'bg-[#51803A]/15 text-[#2E521D] border-[#51803A]/35 font-semibold'
                                  : isCurrent
                                    ? 'bg-[#133F68] text-white border-[#133F68] font-bold'
                                    : 'bg-slate-50 text-slate-500 border-slate-200'
                            }`}
                          >
                            <span className="font-eiu-serif block font-bold">
                              B{stepNum}
                            </span>
                            <span className="block truncate">
                              {stageKey === 'unit_submitted'
                                ? 'Cơ sở'
                                : stageKey === 'cluster_dept_review'
                                  ? 'Cụm và Ban'
                                  : stageKey === 'office_format_review'
                                    ? 'VP 206'
                                    : stageKey === 'btk_review'
                                      ? 'BTK'
                                      : stageKey === 'submitted_to_bgh'
                                        ? isBghLoopHere
                                          ? 'Sửa BGH'
                                          : 'Trình BGH'
                                        : 'Ban hành'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* BGH Feedback Callout */}
                  {activePlan.bghFeedback && (
                    <div
                      className={`p-4 border ${
                        activePlan.stage === 'bgh_revision_needed'
                          ? 'bg-[#C10230]/8 border-[#C10230]/35'
                          : 'bg-[#51803A]/8 border-[#51803A]/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span
                          className={`font-eiu-display text-xs font-extrabold inline-flex items-center gap-1.5 ${
                            activePlan.stage === 'bgh_revision_needed'
                              ? 'text-[#9E0024]'
                              : 'text-[#2E521D]'
                          }`}
                        >
                          <AlertTriangle className="w-4 h-4" />
                          <span>
                            Ý kiến Ban Giám hiệu ({activePlan.bghFeedback.reviewer})
                          </span>
                        </span>
                        <span className="font-eiu-serif tabular-nums text-xs text-slate-600">
                          {activePlan.bghFeedback.returnedAt}
                        </span>
                      </div>
                      <p className="text-xs text-slate-800 leading-relaxed">
                        {sanitizeDisplayText(activePlan.bghFeedback.note)}
                      </p>
                      {activePlan.bghFeedback.resolvedInVersion && (
                        <p className="text-[11px] font-bold text-[#2E521D] mt-1.5">
                          Đã tiếp thu điều chỉnh tại phiên bản v
                          {activePlan.bghFeedback.resolvedInVersion}.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Core Metadata Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F8FAFC] border border-slate-200 p-4 text-xs">
                    <div>
                      <span className="text-slate-600 block">Người trình</span>
                      <span className="font-bold text-[#02294E]">
                        {activePlan.submitterName}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-600 block">
                        Ngày tổ chức và Dự toán
                      </span>
                      <span className="font-eiu-serif tabular-nums font-bold text-[#02294E]">
                        {activePlan.eventDateLabel} ·{' '}
                        {formatVndCurrency(activePlan.budgetVnd)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-600 block">
                        Địa điểm dự kiến
                      </span>
                      <span className="font-bold text-[#0054A6]">
                        {getRoomByCode(activePlan.roomCode)?.name ??
                          'Khuôn viên EIU'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-600 block">
                        Thẩm quyền ký ban hành
                      </span>
                      <span className="font-bold text-[#133F68]">
                        {sanitizeDisplayText(activePlan.signingAuthority)} (
                        {activePlan.signerName})
                      </span>
                    </div>
                    {activePlan.hasVolunteerDays &&
                      activePlan.volunteerDaysProposal && (
                        <div className="sm:col-span-2 pt-2 border-t border-slate-200">
                          <span className="text-slate-600 block">
                            Đề xuất Ngày tình nguyện (QĐ 09 và QĐ 28)
                          </span>
                          <span className="font-semibold text-[#2E521D]">
                            {sanitizeDisplayText(
                              activePlan.volunteerDaysProposal
                            )}
                          </span>
                        </div>
                      )}
                  </div>

                  {/* Parallel Review & Office Format Notes */}
                  <div className="space-y-2.5">
                    <h3 className="font-eiu-display text-sm font-bold text-[#133F68]">
                      Thẩm định song song Cụm, Ban và Thể thức Văn phòng 206.B06
                    </h3>
                    <div className="divide-y divide-slate-200 border border-slate-200 text-xs">
                      <div className="p-3 bg-white">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-bold text-[#02294E]">
                            {activePlan.parallelFeedback.clusterReview.reviewer}{' '}
                            ({activePlan.parallelFeedback.clusterReview.role})
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                              activePlan.parallelFeedback.clusterReview
                                .status === 'approved'
                                ? 'bg-[#51803A]/15 text-[#2E521D]'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {activePlan.parallelFeedback.clusterReview
                              .status === 'approved'
                              ? 'Đã thống nhất'
                              : 'Đang chờ'}
                          </span>
                        </div>
                        <p className="text-slate-700">
                          {sanitizeDisplayText(
                            activePlan.parallelFeedback.clusterReview.note
                          )}
                        </p>
                      </div>
                      <div className="p-3 bg-white">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-bold text-[#02294E]">
                            {activePlan.parallelFeedback.deptReview.reviewer} (
                            {activePlan.parallelFeedback.deptReview.role})
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                              activePlan.parallelFeedback.deptReview.status ===
                              'approved'
                                ? 'bg-[#51803A]/15 text-[#2E521D]'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {activePlan.parallelFeedback.deptReview.status ===
                            'approved'
                              ? 'Đã thống nhất'
                              : 'Đang chờ'}
                          </span>
                        </div>
                        <p className="text-slate-700">
                          {sanitizeDisplayText(
                            activePlan.parallelFeedback.deptReview.note
                          )}
                        </p>
                      </div>
                      <div className="p-3 bg-white">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-bold text-[#02294E]">
                            {activePlan.officeFormatNote.reviewer}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                              activePlan.officeFormatNote.status === 'passed'
                                ? 'bg-[#51803A]/15 text-[#2E521D]'
                                : 'bg-[#FCB900]/25 text-[#7A4400]'
                            }`}
                          >
                            {activePlan.officeFormatNote.status === 'passed'
                              ? 'Đạt chuẩn thể thức'
                              : 'Đang rà soát'}
                          </span>
                        </div>
                        <p className="text-slate-700">
                          {sanitizeDisplayText(
                            activePlan.officeFormatNote.note
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Version History (v1 / v2 / ...) */}
                  <div className="space-y-2.5">
                    <h3 className="font-eiu-display text-sm font-bold text-[#133F68] flex items-center gap-1.5">
                      <FileCheck2 className="w-4 h-4 text-[#0054A6]" />
                      <span>
                        Lịch sử phiên bản văn bản ({activePlan.versions.length})
                      </span>
                    </h3>
                    <ul className="divide-y divide-slate-200 border border-slate-200">
                      {[...activePlan.versions].reverse().map((ver) => (
                        <li key={ver.version} className="p-3.5 bg-[#F8FAFC]">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                            <span className="text-xs font-bold text-[#02294E]">
                              {ver.label}
                            </span>
                            <span className="font-eiu-serif tabular-nums text-[11px] text-slate-600">
                              {ver.updatedAt} · {ver.updatedBy}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 leading-relaxed">
                            {sanitizeDisplayText(ver.changeSummary)}
                          </p>
                          <p className="font-eiu-serif text-[11.5px] text-[#0054A6] mt-1 break-all">
                            {ver.documentFileName}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* 1-Click Stage Actions */}
                  {activePlan.stage !== 'approved' && (
                    <div className="bg-[#F8FAFC] border border-slate-200 p-4 space-y-3">
                      <h3 className="font-eiu-display text-xs font-bold text-[#133F68]">
                        Thao tác chuyển chặng trực tiếp
                      </h3>
                      <textarea
                        rows={2}
                        value={workflowNote}
                        onChange={(e) => setWorkflowNote(e.target.value)}
                        placeholder="Ghi chú duyệt bước, nội dung điều chỉnh v2 hoặc ý kiến phản hồi BGH (không bắt buộc)..."
                        className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-[#0054A6] focus:outline-none"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            store.advancePlanStage(activePlan.id, workflowNote);
                            setWorkflowNote('');
                          }}
                          className="rounded bg-[#0054A6] hover:bg-[#133F68] text-white font-eiu-display font-bold text-xs px-4 min-h-[38px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            {PLAN_STAGE_META[activePlan.stage].nextActionLabel}
                          </span>
                        </button>

                        {activePlan.stage === 'submitted_to_bgh' && (
                          <button
                            type="button"
                            onClick={() => {
                              store.requestPlanBghRevision(
                                activePlan.id,
                                workflowNote
                              );
                              setWorkflowNote('');
                            }}
                            className="rounded bg-[#C10230] hover:bg-[#9E0024] text-white font-eiu-display font-bold text-xs px-3.5 min-h-[38px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none cursor-pointer"
                          >
                            <AlertTriangle className="w-4 h-4" />
                            <span>BGH yêu cầu chỉnh sửa</span>
                          </button>
                        )}

                        {activePlan.stage !== 'unit_submitted' && (
                          <button
                            type="button"
                            onClick={() => {
                              store.returnPlanStage(
                                activePlan.id,
                                workflowNote
                              );
                              setWorkflowNote('');
                            }}
                            className="rounded border border-slate-300 hover:border-[#C10230] hover:text-[#C10230] bg-white text-slate-700 font-eiu-display font-bold text-xs px-3.5 min-h-[38px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none cursor-pointer"
                          >
                            <ChevronLeft className="w-4 h-4" />
                            <span>Trả bước trước</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Contextual @tag Comments */}
                  <ContextualCommentPanel
                    comments={activePlan.comments}
                    mentionTargets={store.mentionTargets}
                    placeholder="Góp ý kế hoạch hoặc @tag cán bộ xử lý..."
                    onSubmit={(text) =>
                      store.addPlanComment(activePlan.id, text)
                    }
                  />
                </div>
              </>
            )}

            {/* ---------------- SLIDE-OVER: TICKET DETAIL ---------------- */}
            {drawer.kind === 'ticket' && activeTicket && (
              <>
                <div className="px-6 py-4 bg-[#133F68] text-white border-b-[3px] border-[#A68556] flex items-start justify-between gap-4 shrink-0">
                  <div className="min-w-0">
                    <h2 className="font-eiu-display text-base font-extrabold leading-snug text-white">
                      {sanitizeDisplayText(activeTicket.title)}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-[#DED1BE]">
                      <span className="font-eiu-serif font-bold text-[#FCB900]">
                        {activeTicket.ticketCode}
                      </span>
                      <span>
                        · {TICKET_TYPE_META[activeTicket.type].label}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawer({ kind: 'none' })}
                    aria-label="Đóng chi tiết Ticket"
                    className="p-1.5 text-[#DED1BE] hover:text-white shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                  {/* Status + 3-Step Progression */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${getToneBadgeClasses(
                          TICKET_STATUS_META[activeTicket.status].tone
                        )}`}
                      >
                        {TICKET_STATUS_META[activeTicket.status].label}
                      </span>
                      <span className="text-xs font-semibold text-slate-700">
                        {sanitizeDisplayText(activeTicket.slaLabel)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {activeTicket.steps.map((step, idx) => (
                        <div
                          key={idx}
                          className={`p-3 border text-xs ${
                            step.status === 'done'
                              ? 'bg-[#51803A]/10 border-[#51803A]/35 text-[#2E521D]'
                              : step.status === 'current'
                                ? 'bg-[#133F68] border-[#133F68] text-white'
                                : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                        >
                          <span className="font-eiu-serif font-bold block">
                            Bước {idx + 1}
                          </span>
                          <span className="font-bold block mt-0.5 leading-snug">
                            {step.label}
                          </span>
                          <span className="block text-[11px] opacity-90 mt-0.5">
                            {step.owner}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Description & Parties */}
                  <div className="bg-[#F8FAFC] border border-slate-200 p-4 space-y-3 text-xs">
                    <p className="text-slate-800 leading-relaxed">
                      {sanitizeDisplayText(activeTicket.description)}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200">
                      <div>
                        <span className="text-slate-600 block">
                          Đơn vị đề xuất
                        </span>
                        <span className="font-bold text-[#02294E]">
                          {activeTicket.requesterUnit} (
                          {activeTicket.requesterName})
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-600 block">
                          Đơn vị xử lý chuyên môn
                        </span>
                        <span className="font-bold text-[#02294E]">
                          {activeTicket.handlerUnit} ({activeTicket.handlerName})
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-600 block">
                          Cấp phê duyệt cuối
                        </span>
                        <span className="font-bold text-[#133F68]">
                          {activeTicket.approverName} (
                          {activeTicket.approverRole})
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-600 block">
                          Cập nhật gần nhất
                        </span>
                        <span className="font-eiu-serif tabular-nums font-bold text-[#133F68]">
                          {activeTicket.updatedAt}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Type-specific Structured Details */}
                  {activeTicket.roomBooking && (
                    <div className="border border-[#0054A6]/30 bg-[#0054A6]/5 p-4 space-y-2 text-xs">
                      <h3 className="font-eiu-display text-xs font-extrabold text-[#0054A6]">
                        Thông tin Đặt phòng EIU (Đồng bộ Lịch thông minh khi chốt)
                      </h3>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-slate-600 block">Phòng</span>
                          <span className="font-bold text-[#02294E]">
                            {getRoomByCode(activeTicket.roomBooking.roomCode)
                              ?.name ?? activeTicket.roomBooking.roomCode}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-600 block">
                            Khung thời gian
                          </span>
                          <span className="font-eiu-serif tabular-nums font-bold text-[#02294E]">
                            {formatIsoDateVi(activeTicket.roomBooking.date)} ·{' '}
                            {activeTicket.roomBooking.startTime}–
                            {activeTicket.roomBooking.endTime}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-600 block">
                            Quy mô dự kiến
                          </span>
                          <span className="font-eiu-serif tabular-nums font-bold text-[#02294E]">
                            {activeTicket.roomBooking.expectedAttendees} người
                          </span>
                        </div>
                        {activeTicket.roomBooking.attachedPlanCode && (
                          <div>
                            <span className="text-slate-600 block">
                              Kế hoạch đính kèm
                            </span>
                            <span className="font-eiu-serif font-bold text-[#133F68]">
                              {activeTicket.roomBooking.attachedPlanCode}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {activeTicket.gcnDetails && (
                    <div className="border border-[#C10230]/30 bg-[#C10230]/5 p-4 space-y-2 text-xs">
                      <h3 className="font-eiu-display text-xs font-extrabold text-[#9E0024]">
                        Hồ sơ Cấp Giấy chứng nhận (QĐ 28/QĐ-HSV · SLA 07 ngày)
                      </h3>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-slate-600 block">
                            Dự thảo số QĐ
                          </span>
                          <span className="font-eiu-serif font-bold text-[#02294E]">
                            {activeTicket.gcnDetails.decisionNumberDraft}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-600 block">
                            Số lượng và Ngày TN
                          </span>
                          <span className="font-eiu-serif tabular-nums font-bold text-[#02294E]">
                            {activeTicket.gcnDetails.studentCount} SV · +
                            {activeTicket.gcnDetails.volunteerDays} ngày TN
                          </span>
                        </div>
                        <div className="col-span-2 text-[#2E521D] font-semibold">
                          Phụ lục 1 đã kiểm tra sắp xếp tăng dần theo MSSV · Mặc định hiển thị cụm &quot;(Đã ký)&quot;
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTicket.mediaDetails && (
                    <div className="border border-[#A68556]/40 bg-[#EAE3D2]/30 p-4 space-y-2 text-xs">
                      <h3 className="font-eiu-display text-xs font-extrabold text-[#133F68]">
                        Hạng mục Truyền thông ({activeTicket.mediaDetails.targetRoute})
                      </h3>
                      <ul className="list-disc pl-4 space-y-1 text-slate-800">
                        {activeTicket.mediaDetails.deliverables.map(
                          (item, idx) => (
                            <li key={idx}>{item}</li>
                          )
                        )}
                      </ul>
                    </div>
                  )}

                  {activeTicket.officeAdminDetails && (
                    <div className="border border-[#51803A]/35 bg-[#51803A]/8 p-4 space-y-2 text-xs">
                      <h3 className="font-eiu-display text-xs font-extrabold text-[#2E521D]">
                        Danh mục Hành chính Văn phòng 206.B06
                      </h3>
                      <ul className="list-disc pl-4 space-y-1 text-slate-800">
                        {activeTicket.officeAdminDetails.items.map(
                          (item, idx) => (
                            <li key={idx}>{item}</li>
                          )
                        )}
                      </ul>
                    </div>
                  )}

                  {/* Step Progression Actions */}
                  {activeTicket.status !== 'approved' && (
                    <div className="bg-[#F8FAFC] border border-slate-200 p-4 space-y-3">
                      <textarea
                        rows={2}
                        value={workflowNote}
                        onChange={(e) => setWorkflowNote(e.target.value)}
                        placeholder="Ghi chú xử lý bước hoặc lý do yêu cầu bổ sung hồ sơ..."
                        className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-[#0054A6] focus:outline-none"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            store.advanceTicketStatus(
                              activeTicket.id,
                              workflowNote
                            );
                            setWorkflowNote('');
                          }}
                          className="rounded bg-[#0054A6] hover:bg-[#133F68] text-white font-eiu-display font-bold text-xs px-4 min-h-[38px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            {
                              TICKET_STATUS_META[activeTicket.status]
                                .nextActionLabel
                            }
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            store.returnTicket(activeTicket.id, workflowNote);
                            setWorkflowNote('');
                          }}
                          className="rounded border border-slate-300 hover:border-[#C10230] hover:text-[#C10230] bg-white text-slate-700 font-eiu-display font-bold text-xs px-3.5 min-h-[38px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none cursor-pointer"
                        >
                          <AlertTriangle className="w-4 h-4" />
                          <span>Yêu cầu bổ sung</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Contextual @tag Comments */}
                  <ContextualCommentPanel
                    comments={activeTicket.comments}
                    mentionTargets={store.mentionTargets}
                    placeholder="Trao đổi điều phối hoặc @tag cán bộ liên quan..."
                    onSubmit={(text) =>
                      store.addTicketComment(activeTicket.id, text)
                    }
                  />
                </div>
              </>
            )}

            {/* ---------------- SLIDE-OVER: TASK DETAIL ---------------- */}
            {drawer.kind === 'task' && activeTask && (
              <>
                <div className="px-6 py-4 bg-[#133F68] text-white border-b-[3px] border-[#A68556] flex items-start justify-between gap-4 shrink-0">
                  <div className="min-w-0">
                    <h2 className="font-eiu-display text-base font-extrabold leading-snug text-white">
                      {sanitizeDisplayText(activeTask.title)}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-[#DED1BE]">
                      <span className="font-eiu-serif font-bold text-[#FCB900]">
                        {activeTask.code}
                      </span>
                      <span>· {activeTask.assigneeName}</span>
                      <span>· Hạn {activeTask.dueDateLabel}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawer({ kind: 'none' })}
                    aria-label="Đóng chi tiết công việc"
                    className="p-1.5 text-[#DED1BE] hover:text-white shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                  <p className="text-xs text-slate-800 leading-relaxed bg-[#F8FAFC] border border-slate-200 p-4">
                    {sanitizeDisplayText(activeTask.description)}
                  </p>

                  {/* Move Status Pills */}
                  <div>
                    <span className="font-eiu-display text-xs font-bold text-[#133F68] block mb-2">
                      Cột trạng thái Kanban
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          { id: 'todo', label: 'Giao việc' },
                          { id: 'in_progress', label: 'Đang thực hiện' },
                          { id: 'review', label: 'Chờ nghiệm thu' },
                          { id: 'done', label: 'Đã hoàn thành' },
                        ] as const
                      ).map((st) => {
                        const active = activeTask.status === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() =>
                              store.moveTaskStatus(activeTask.id, st.id)
                            }
                            className={`rounded min-h-[36px] px-2.5 text-xs font-bold border transition-colors motion-reduce:transition-none ${
                              active
                                ? 'bg-[#133F68] text-white border-[#133F68]'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-[#EAE3D2]/50'
                            }`}
                          >
                            {st.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Interactive Checklist */}
                  <div className="space-y-2">
                    <h3 className="font-eiu-display text-sm font-bold text-[#133F68]">
                      Danh mục kiểm tra thực hiện
                    </h3>
                    <ul className="divide-y divide-slate-200 border border-slate-200">
                      {activeTask.checklist.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() =>
                              store.toggleTaskChecklistItem(
                                activeTask.id,
                                item.id
                              )
                            }
                            className="w-full text-left px-3.5 py-3 flex items-start gap-2.5 hover:bg-[#F8FAFC] transition-colors motion-reduce:transition-none"
                          >
                            {item.done ? (
                              <CheckSquare className="w-4 h-4 text-[#51803A] shrink-0 mt-0.5" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                            )}
                            <span
                              className={`text-xs ${
                                item.done
                                  ? 'line-through text-slate-500'
                                  : 'text-slate-800 font-medium'
                              }`}
                            >
                              {sanitizeDisplayText(item.label)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Broadcast Units if applicable */}
                  {activeTask.isBroadcast && activeTask.broadcastUnits && (
                    <div className="space-y-2">
                      <h3 className="font-eiu-display text-sm font-bold text-[#133F68]">
                        Tiến độ đơn vị trực thuộc ({activeTask.broadcastCompleted}/
                        {activeTask.broadcastTotal})
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {activeTask.broadcastUnits.map((unit) => (
                          <div
                            key={unit.unitCode}
                            className={`px-3 py-2 text-xs flex items-center justify-between gap-2 border ${
                              unit.submitted
                                ? 'bg-[#51803A]/10 border-[#51803A]/25 text-[#2E521D]'
                                : 'bg-[#C10230]/8 border-[#C10230]/25 text-[#9E0024]'
                            }`}
                          >
                            <span className="font-semibold truncate">
                              {unit.unitName}
                            </span>
                            <span className="font-eiu-serif tabular-nums text-[11px] font-bold shrink-0">
                              {unit.submitted
                                ? unit.submittedAt ?? 'Đã nộp'
                                : 'Chưa nộp'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <ContextualCommentPanel
                    comments={activeTask.comments}
                    mentionTargets={store.mentionTargets}
                    placeholder="Cập nhật tiến độ hoặc @tag đồng chí phối hợp..."
                    onSubmit={(text) =>
                      store.addTaskComment(activeTask.id, text)
                    }
                  />
                </div>
              </>
            )}

            {/* ---------------- SLIDE-OVER: CALENDAR ITEM PREVIEW ---------------- */}
            {drawer.kind === 'calendar' && activeCalendarItem && (
              <>
                <div className="px-6 py-4 bg-[#133F68] text-white border-b-[3px] border-[#A68556] flex items-start justify-between gap-4 shrink-0">
                  <div className="min-w-0">
                    <h2 className="font-eiu-display text-base font-extrabold leading-snug text-white">
                      {sanitizeDisplayText(activeCalendarItem.title)}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-[#DED1BE]">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                        style={{
                          backgroundColor:
                            CALENDAR_CATEGORY_META[activeCalendarItem.category]
                              .colorHex,
                        }}
                      >
                        {
                          CALENDAR_CATEGORY_META[activeCalendarItem.category]
                            .label
                        }
                      </span>
                      <span className="font-eiu-serif tabular-nums text-[#FCB900] font-bold">
                        {formatIsoDateVi(activeCalendarItem.date)} ·{' '}
                        {activeCalendarItem.startTime}–
                        {activeCalendarItem.endTime}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawer({ kind: 'none' })}
                    aria-label="Đóng xem nhanh lịch"
                    className="p-1.5 text-[#DED1BE] hover:text-white shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                  <div className="bg-[#F8FAFC] border border-slate-200 p-4 space-y-3 text-xs">
                    <p className="text-slate-800 leading-relaxed">
                      {sanitizeDisplayText(activeCalendarItem.description)}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                      <div>
                        <span className="text-slate-600 block">
                          Địa điểm / Không gian
                        </span>
                        <span className="font-bold text-[#02294E]">
                          {activeCalendarItem.location}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-600 block">
                          Đơn vị chủ trì
                        </span>
                        <span className="font-bold text-[#02294E]">
                          {activeCalendarItem.organizer}
                        </span>
                      </div>
                      {activeCalendarItem.roomCode && (
                        <div className="sm:col-span-2">
                          <span className="text-slate-600 block">
                            Thông số Phòng EIU
                          </span>
                          <span className="font-semibold text-[#51803A]">
                            {getRoomByCode(activeCalendarItem.roomCode)?.name} ·{' '}
                            {
                              getRoomByCode(activeCalendarItem.roomCode)
                                ?.capacityLabel
                            }{' '}
                            ·{' '}
                            {
                              getRoomByCode(activeCalendarItem.roomCode)
                                ?.building
                            }
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick Actions: Export .ics + Jump to linked entity */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        store.exportCalendarItemIcs(activeCalendarItem)
                      }
                      className="rounded bg-[#133F68] hover:bg-[#02294E] text-white font-eiu-display font-bold text-xs px-4 min-h-[40px] inline-flex items-center gap-2 transition-colors motion-reduce:transition-none cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-[#FCB900]" />
                      <span>Xuất tệp lịch chuẩn .ics</span>
                    </button>

                    {activeCalendarItem.linkedEntityType === 'plan' &&
                      activeCalendarItem.linkedEntityId && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('plans');
                            openPlanSheet(activeCalendarItem.linkedEntityId!);
                          }}
                          className="rounded border border-[#0054A6] text-[#0054A6] hover:bg-[#0054A6] hover:text-white font-eiu-display font-bold text-xs px-4 min-h-[40px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none"
                        >
                          <span>Mở Hồ sơ Kế hoạch</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}

                    {activeCalendarItem.linkedEntityType === 'ticket' &&
                      activeCalendarItem.linkedEntityId && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('tickets');
                            openTicketSheet(activeCalendarItem.linkedEntityId!);
                          }}
                          className="rounded border border-[#0054A6] text-[#0054A6] hover:bg-[#0054A6] hover:text-white font-eiu-display font-bold text-xs px-4 min-h-[40px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none"
                        >
                          <span>Mở Ticket liên kết</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}

                    {activeCalendarItem.linkedEntityType === 'meeting' && (
                      <button
                        type="button"
                        onClick={() => {
                          setDrawer({ kind: 'none' });
                          setActiveTab('meetings');
                        }}
                        className="rounded border border-[#0054A6] text-[#0054A6] hover:bg-[#0054A6] hover:text-white font-eiu-display font-bold text-xs px-4 min-h-[40px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none"
                      >
                        <span>Vào Phòng họp không giấy</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* ---------------- SLIDE-OVER: TẠO TICKET ĐẶT 08 PHÒNG EIU ---------------- */}
            {drawer.kind === 'book_room' && (
              <>
                <div className="px-6 py-4 bg-[#133F68] text-white border-b-[3px] border-[#FCB900] flex items-start justify-between gap-4 shrink-0">
                  <div>
                    <h2 className="font-eiu-display text-base font-extrabold text-white">
                      Tạo Ticket Đặt 08 Phòng và Không gian EIU
                    </h2>
                    <p className="text-xs text-[#DED1BE] mt-0.5">
                      Hệ thống tự động kiểm tra xung đột lịch theo thời gian thực trước khi chuyển Văn phòng 206.B06 điều phối.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawer({ kind: 'none' })}
                    aria-label="Đóng biểu mẫu đặt phòng"
                    className="p-1.5 text-[#DED1BE] hover:text-white shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form
                  onSubmit={handleCreateRoomBooking}
                  className="flex-1 overflow-y-auto px-6 py-5 space-y-5"
                >
                  {/* Step 1: Visual 8-Room Selector */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <label className="font-eiu-display text-xs font-bold text-[#133F68]">
                        Chọn 01 trong 08 Phòng / Không gian EIU
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setBookingRoomCode('B11.202');
                            setBookingDate('2026-12-08');
                            setBookingStart('08:00');
                            setBookingEnd('11:00');
                          }}
                          className="rounded-full bg-[#C10230]/10 hover:bg-[#C10230]/20 text-[#9E0024] px-2.5 py-0.5 text-[11px] font-semibold"
                        >
                          Thử khung trùng lịch
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setBookingRoomCode('B3.201');
                            setBookingDate('2026-12-09');
                            setBookingStart('08:30');
                            setBookingEnd('11:00');
                          }}
                          className="rounded-full bg-[#51803A]/15 hover:bg-[#51803A]/25 text-[#2E521D] px-2.5 py-0.5 text-[11px] font-semibold"
                        >
                          Chọn khung trống
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {store.rooms.map((room) => {
                        const selected = bookingRoomCode === room.code;
                        return (
                          <button
                            key={room.code}
                            type="button"
                            onClick={() => setBookingRoomCode(room.code)}
                            className={`text-left p-3 border transition-colors motion-reduce:transition-none ${
                              selected
                                ? 'bg-[#02294E] text-white border-[#02294E]'
                                : 'bg-white text-[#02294E] border-slate-200 hover:border-[#0054A6]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-eiu-display text-xs font-bold truncate">
                                {room.name}
                              </span>
                              <span
                                className={`font-eiu-serif text-[11px] font-bold shrink-0 ${
                                  selected ? 'text-[#FCB900]' : 'text-[#0054A6]'
                                }`}
                              >
                                {room.capacityLabel}
                              </span>
                            </div>
                            <span
                              className={`block text-[11px] mt-0.5 truncate ${
                                selected ? 'text-[#DED1BE]' : 'text-slate-600'
                              }`}
                            >
                              {room.code} · {room.usage}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 2: Date & Time Inputs */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label
                        htmlFor="deck-book-date"
                        className="block text-xs font-bold text-[#133F68] mb-1"
                      >
                        Ngày sử dụng
                      </label>
                      <input
                        id="deck-book-date"
                        type="date"
                        value={bookingDate}
                        onChange={(e) => setBookingDate(e.target.value)}
                        className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0054A6] focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="deck-book-start"
                        className="block text-xs font-bold text-[#133F68] mb-1"
                      >
                        Giờ bắt đầu
                      </label>
                      <input
                        id="deck-book-start"
                        type="time"
                        value={bookingStart}
                        onChange={(e) => setBookingStart(e.target.value)}
                        className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0054A6] focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="deck-book-end"
                        className="block text-xs font-bold text-[#133F68] mb-1"
                      >
                        Giờ kết thúc
                      </label>
                      <input
                        id="deck-book-end"
                        type="time"
                        value={bookingEnd}
                        onChange={(e) => setBookingEnd(e.target.value)}
                        className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0054A6] focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  {/* LIVE CONFLICT DETECTION BANNER */}
                  <div
                    className={`p-3.5 border text-xs ${
                      liveRoomConflict.hasConflict
                        ? 'bg-[#C10230]/10 border-[#C10230] text-[#9E0024]'
                        : 'bg-[#51803A]/10 border-[#51803A] text-[#2E521D]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {liveRoomConflict.hasConflict ? (
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#C10230]" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#51803A]" />
                      )}
                      <div className="space-y-1">
                        <p className="font-bold">
                          {liveRoomConflict.hasConflict
                            ? 'Phát hiện xung đột lịch phòng EIU'
                            : 'Kiểm tra lịch hợp lệ · Không trùng khung giờ'}
                        </p>
                        <p className="leading-relaxed">
                          {sanitizeDisplayText(liveRoomConflict.message)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Step 3: Attendees, Plan Code & Purpose */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="deck-book-attendees"
                        className="block text-xs font-bold text-[#133F68] mb-1"
                      >
                        Số lượng người dự kiến
                      </label>
                      <input
                        id="deck-book-attendees"
                        type="number"
                        min={5}
                        max={600}
                        value={bookingAttendees}
                        onChange={(e) =>
                          setBookingAttendees(Number(e.target.value))
                        }
                        className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0054A6] focus:outline-none"
                        required
                      />
                      {(() => {
                        const room = getRoomByCode(bookingRoomCode);
                        if (room && bookingAttendees > room.capacityNumber) {
                          return (
                            <p className="text-[11px] font-semibold text-[#C10230] mt-1">
                              Vượt sức chứa tiêu chuẩn ({room.capacityLabel}) của{' '}
                              {room.shortName}.
                            </p>
                          );
                        }
                        return null;
                      })()}
                    </div>
                    <div>
                      <label
                        htmlFor="deck-book-plan"
                        className="block text-xs font-bold text-[#133F68] mb-1"
                      >
                        Đính kèm mã Kế hoạch (nếu có)
                      </label>
                      <select
                        id="deck-book-plan"
                        value={bookingPlanCode}
                        onChange={(e) => setBookingPlanCode(e.target.value)}
                        className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0054A6] focus:outline-none"
                      >
                        <option value="">Không đính kèm / Hội họp định kỳ</option>
                        {store.plans.map((p) => (
                          <option key={p.id} value={p.planCode}>
                            {p.planCode} ({p.eventDateLabel})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="deck-book-purpose"
                      className="block text-xs font-bold text-[#133F68] mb-1"
                    >
                      Mục đích sử dụng và yêu cầu thiết bị
                    </label>
                    <textarea
                      id="deck-book-purpose"
                      rows={3}
                      value={bookingPurpose}
                      onChange={(e) => setBookingPurpose(e.target.value)}
                      placeholder="Ví dụ: Tổ chức Hội thảo định hướng SV5T Khoa CNTT, cần hỗ trợ máy chiếu và 02 micro không dây..."
                      className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-[#0054A6] focus:outline-none"
                      required
                    />
                  </div>

                  {bookingError && (
                    <p className="text-xs font-bold text-[#C10230]">
                      {bookingError}
                    </p>
                  )}

                  <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setDrawer({ kind: 'none' })}
                      className="rounded border border-slate-300 px-4 min-h-[40px] text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={liveRoomConflict.hasConflict}
                      className="rounded bg-[#0054A6] hover:bg-[#133F68] disabled:opacity-45 disabled:cursor-not-allowed text-white font-eiu-display font-bold text-xs px-5 min-h-[40px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-[#FCB900]" />
                      <span>Gửi Ticket tới Văn phòng 206.B06</span>
                    </button>
                  </div>
                </form>
              </>
            )}

            {/* ---------------- SLIDE-OVER: THÊM GHI CHÚ CÁ NHÂN ---------------- */}
            {drawer.kind === 'add_note' && (
              <>
                <div className="px-6 py-4 bg-[#133F68] text-white border-b-[3px] border-[#A68556] flex items-start justify-between gap-4 shrink-0">
                  <div>
                    <h2 className="font-eiu-display text-base font-extrabold text-white">
                      Thêm Ghi chú Cá nhân vào Lịch Công tác
                    </h2>
                    <p className="text-xs text-[#DED1BE] mt-0.5">
                      Hiển thị riêng tư cho {store.activePersona.honorificName}, không chia sẻ ra lịch chung.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawer({ kind: 'none' })}
                    aria-label="Đóng biểu mẫu ghi chú"
                    className="p-1.5 text-[#DED1BE] hover:text-white shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form
                  onSubmit={handleCreatePersonalNote}
                  className="flex-1 overflow-y-auto px-6 py-5 space-y-4"
                >
                  <div>
                    <label
                      htmlFor="deck-note-title"
                      className="block text-xs font-bold text-[#133F68] mb-1"
                    >
                      Tiêu đề nhắc lịch
                    </label>
                    <input
                      id="deck-note-title"
                      type="text"
                      value={noteTitle}
                      onChange={(e) => setNoteTitle(e.target.value)}
                      placeholder="Ví dụ: Kiểm tra danh sách 12 sinh viên Khoa KHSK trước giờ họp..."
                      className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-[#0054A6] focus:outline-none"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label
                        htmlFor="deck-note-date"
                        className="block text-xs font-bold text-[#133F68] mb-1"
                      >
                        Ngày
                      </label>
                      <input
                        id="deck-note-date"
                        type="date"
                        value={noteDate}
                        onChange={(e) => setNoteDate(e.target.value)}
                        className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0054A6] focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="deck-note-start"
                        className="block text-xs font-bold text-[#133F68] mb-1"
                      >
                        Từ giờ
                      </label>
                      <input
                        id="deck-note-start"
                        type="time"
                        value={noteStart}
                        onChange={(e) => setNoteStart(e.target.value)}
                        className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0054A6] focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="deck-note-end"
                        className="block text-xs font-bold text-[#133F68] mb-1"
                      >
                        Đến giờ
                      </label>
                      <input
                        id="deck-note-end"
                        type="time"
                        value={noteEnd}
                        onChange={(e) => setNoteEnd(e.target.value)}
                        className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0054A6] focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="deck-note-loc"
                      className="block text-xs font-bold text-[#133F68] mb-1"
                    >
                      Địa điểm (không bắt buộc)
                    </label>
                    <input
                      id="deck-note-loc"
                      type="text"
                      value={noteLocation}
                      onChange={(e) => setNoteLocation(e.target.value)}
                      placeholder="Ví dụ: Thư viện EIU hoặc Làm việc trực tuyến"
                      className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-[#0054A6] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="deck-note-desc"
                      className="block text-xs font-bold text-[#133F68] mb-1"
                    >
                      Chi tiết ghi chú
                    </label>
                    <textarea
                      id="deck-note-desc"
                      rows={3}
                      value={noteDescription}
                      onChange={(e) => setNoteDescription(e.target.value)}
                      placeholder="Nội dung cần chuẩn bị..."
                      className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-[#0054A6] focus:outline-none"
                    />
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setDrawer({ kind: 'none' })}
                      className="rounded border border-slate-300 px-4 min-h-[40px] text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      className="rounded bg-[#A68556] hover:bg-[#8E6D3E] text-white font-eiu-display font-bold text-xs px-5 min-h-[40px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none cursor-pointer"
                    >
                      <Clock className="w-4 h-4" />
                      <span>Lưu Ghi chú vào Lịch</span>
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
