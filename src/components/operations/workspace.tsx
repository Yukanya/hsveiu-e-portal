'use client';

import { useState } from 'react';
import { UploadMaintenance } from './upload-maintenance';
import { priorities as PRIORITY_LABELS, messageReviews } from '@/lib/operations/member-messages';
import { QuickMessages } from './member-messages';
import { PositionReviews } from './position-reviews';
import { ModerationPanel } from './workspace-moderation';
import { canModerate } from '@/lib/operations/member-social';
import Link from 'next/link';
import { RichContent } from '@/components/shared/rich-content';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  AlertCircle,
  Archive,
  ArrowRight,
  Bell,
  BellRing,
  CalendarDays,
  CalendarPlus,
  CheckCheck,
  ClipboardCheck,
  ClipboardList,
  FileText,
  House,
  MessageSquareText,
  Inbox,
  ListTodo,
  Newspaper,
  Package,
  SlidersHorizontal,
  Ticket,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import {
  AREAS,
  AREA_IDS,
  CONTENT_AREA,
  CONTENT_LABELS,
  DOSSIER_LABELS,
  TICKET_LABELS,
  dayLabel,
  isFacilityTicket,
  isPublicationHidden,
  localDay,
} from '@/lib/operations/model';
import type {
  Account,
  NotificationPriority,
  OperationsState,
} from '@/lib/operations/model';
import {
  markNotificationsRead,
  readNotificationOnNavigation,
  useNotificationOpened,
  previewEnabled,
  signOutOffice,
  useOfficeAccount,
  useOperations,
  usePreviewEntry,
  useReadNotificationIds,
} from '@/lib/operations/store';
import {
  canApprove,
  canSubmitConsultation,
  canOperate,
  canSeeContent,
  canSeeDossier,
  chairProgressItems,
  dossierActions,
  dossierArea,
  handlesTicket,
  seesTicket,
  notificationsForAccount,
  ticketActions,
} from '@/lib/operations/workflows';
import { PUBLIC_LINKS } from '@/lib/operations/public-links';
import type { OfficeNotification } from '@/lib/operations/workflows';
import {
  AppFooter,
  AppHeader,
  AppLoading,
  Empty,
  Go,
  LoginRedirect,
  OfficeApp,
  Modal,
  Section,
  styles,
  useChange,
} from './ui';
import {
  CALENDAR_CATEGORY_LABELS,
  WorkCalendar,
  buildCalendarItems,
  remainingWeekCount,
} from './workspace-calendar';
import { TasksPanel } from './workspace-tasks';
import { DocumentsPanel } from './workspace-documents';
import { NewsManagerPanel } from './workspace-news';
import { EventsManagerPanel } from './workspace-events';
import { ContestsManagerPanel } from './workspace-contests';
import { OrganizationPanel } from './workspace-organization';
import { ActivityRegister } from './workspace-activity-register';
import { ReportingPanel } from './workspace-reporting';
import { visibleReport, visibleRequest } from '@/lib/operations/reporting';
import { ApprovalPanel, CertificatesPanel, officeHref } from './workspace-review';
import { Assets, ConsultationPanel, Delegation, FacilitiesPanel, TicketsPanel, UnitManagement } from './workspace-requests';

const COMMON = [
  { id: 'overview', label: 'Tổng quan', icon: House },
  { id: 'notifications', label: 'Thông báo', icon: Bell },
  { id: 'calendar', label: 'Lịch công tác', icon: CalendarDays },
  { id: 'tasks', label: 'Việc của tôi', icon: ListTodo },
  { id: 'tickets', label: 'Gửi yêu cầu', icon: Ticket },
  { id: 'facilities', label: 'Mượn tài sản và đặt phòng', icon: Package },
];

type NavEntry = { id: string; label: string; icon: typeof House };
type NavGroup = { title: string; items: NavEntry[] };
const NOTIFICATIONS_PER_PAGE = 25;

function specializedGroups(account: Account): NavGroup[] {
  const certificates = { id: 'certificates', label: 'Giấy chứng nhận', icon: FileText };
  const activities = { id: 'activity-register', label: 'Quản lý hoạt động', icon: ClipboardList };
  const reports = { id: 'reports', label: account.unitId ? 'Báo cáo' : 'Yêu cầu báo cáo', icon: ClipboardList };
  const isLeadership = ['ct', 'pcttt', 'pct_tbkt'].includes(account.id);

  if (isLeadership) {
    const topUngrouped: NavEntry[] = [{ id: 'approval', label: 'Phê duyệt', icon: ClipboardCheck }];
    if (account.id === 'ct') {
      topUngrouped.push(
        { id: 'delegation', label: 'Phân quyền phê duyệt', icon: SlidersHorizontal },
        { id: 'progress', label: 'Tiến độ các đơn vị', icon: ClipboardList }
      );
    }

    const groups: NavGroup[] = [{ title: '', items: topUngrouped }];

    const vpItems: NavEntry[] = [
      {
        id: 'document',
        label: account.id === 'ct' ? 'Văn thư và kho văn bản' : 'Kho văn bản nội bộ',
        icon: Archive,
      },
      ...(account.id === 'ct' ? [{ id: 'assets', label: 'Quản lý tài sản', icon: Package }] : []),
    ];
    groups.push({ title: 'Tổ Văn phòng', items: vpItems });

    if (account.id === 'ct') {
      groups.push(
        { title: AREAS.tg_tgpt, items: [{ id: 'news', label: 'Biên tập tin tức', icon: Newspaper }] },
        {
          title: AREAS.pt_tgpt,
          items: [
            { id: 'event', label: 'Sự kiện và điểm danh', icon: CalendarPlus },
            { id: 'contest', label: 'Cuộc thi', icon: Trophy },
            activities, certificates,
          ],
        },
        {
          title: 'Ban Tổ chức và Xây dựng Hội',
          items: [
            { id: 'organization', label: 'Cơ sở Hội và tài khoản', icon: Users },
            reports,
          ],
        }
      );
    }
    if (account.id !== 'ct') groups.push({ title: 'Hoạt động', items: [certificates] });
    return groups;
  }

  const items: NavEntry[] = [
    {
      id: 'document',
      label: canOperate(account, 'vphsv') ? 'Văn thư và kho văn bản' : 'Kho văn bản nội bộ',
      icon: Archive,
    },
    ...(canOperate(account, 'vphsv') ? [{ id: 'assets', label: 'Quản lý tài sản', icon: Package }] : []),
    ...(account.id === 'vphsv' ? [{ id: 'facility-review', label: 'Duyệt mượn tài sản và đặt phòng', icon: ClipboardCheck }] : []),
    ...(canSubmitConsultation(account) ? [{ id: 'consultation', label: 'Trình xin ý kiến Thường trực', icon: MessageSquareText }] : []),
    ...(canOperate(account, 'tg_tgpt') ? [{ id: 'news', label: 'Biên tập tin tức', icon: Newspaper }] : []),
    ...(account.id === 'tg_tgpt' ? [{ id: 'quick', label: 'Thông báo nhanh', icon: BellRing }] : []),
    ...(canOperate(account, 'tcxdh')
      ? [{ id: 'organization', label: 'Cơ sở Hội và tài khoản', icon: Users }]
      : []),
    ...(account.unitId ? [{ id: 'unit', label: 'Đơn vị của tôi', icon: Users }] : []),
    ...(account.unitId || canOperate(account, 'tcxdh') ? [reports] : []),
  ];

  const groups = [{ title: '', items }];
  if (account.id === 'pt_tgpt') {
    groups.push({ title: 'Hoạt động', items: [
      { id: 'event', label: 'Sự kiện và điểm danh', icon: CalendarPlus },
      { id: 'contest', label: 'Cuộc thi', icon: Trophy }, activities, certificates,
    ] });
  } else if (account.id === 'vphsv') groups.push({ title: 'Hoạt động', items: [certificates] });
  return groups;
}

function ticketHref(account: Account, item: OperationsState['tickets'][number], requestedSection?: string) {
  if (!seesTicket(account, item)) return;
  if (item.kind === 'consultation') return officeHref(item.owner === account.id ? 'consultation' : 'approval', item.id);
  if (isFacilityTicket(item.kind)) {
    const outgoing = item.owner === account.id && (requestedSection === 'facilities' || !handlesTicket(account, item)
      || item.status === 'returned' || item.status === 'done');
    return officeHref(outgoing ? 'facilities' : 'facility-review', item.id);
  }
  if (item.confirmedAt) return;
  return officeHref(item.owner === account.id ? 'tickets' : 'tasks', item.id);
}

function notificationHref(account: Account, state: OperationsState, sections: ReadonlySet<string>, notice: OfficeNotification) {
  const id = notice.itemId;
  if (!id) return;
  if (['quick', 'unit', 'organization'].includes(notice.section) && sections.has(notice.section)) return officeHref(notice.section, id);
  if (notice.section === 'approval' && sections.has('approval') && approvalItems(account, state).some((item) => item.id === id)) {
    return officeHref('approval', id);
  }
  if (notice.section === 'reports' && sections.has('reports')) {
    if (state.reportRequests.some(r => r.id === id && visibleRequest(account, r)) ||
        state.submittedReports.some(r => r.id === id && visibleReport(account, r))) return officeHref('reports', id);
    return;
  }
  if (notice.section === 'tasks' && state.tasks.some((item) => item.id === id && item.owner === account.id)) {
    return officeHref('tasks', id);
  }
  if (['approval', 'consultation', 'facilities', 'facility-review', 'assets', 'tickets', 'tasks'].includes(notice.section)) {
    const ticket = state.tickets.find((item) => item.id === id);
    if (ticket) return ticketHref(account, ticket, notice.section);
  }
  if (notice.section === 'certificates' || notice.section === 'approval') {
    const dossier = state.dossiers.find((item) => item.id === id);
    if (dossier) return sections.has('certificates') && canSeeDossier(state, account, dossier) ? officeHref('certificates', id) : undefined;
  }
  const item = state.content.find((row) => row.id === id && (notice.section === 'approval' || row.kind === notice.section));
  if (!item || !canSeeContent(state, account, item)) return;
  if (sections.has(item.kind)) return officeHref(item.kind, id);
  if (item.status === 'published' && item.visibility === 'public' && !isPublicationHidden(state, id)) {
    return PUBLIC_LINKS[item.kind](id);
  }
}

function approvalItems(account: Account, state: OperationsState) {
  return [
    ...messageReviews(state, account).map(item => ({
      title: item.title, meta: 'Thông báo nhanh', href: officeHref('approval', item.id),
      id: item.id, kind: 'approval' as const, overdue: false,
    })),
    ...state.tickets
      .filter((item) => item.kind === 'consultation' && handlesTicket(account, item)
        && (item.status === 'new' || item.status === 'working'))
      .map((item) => ({
        title: item.title,
        meta: TICKET_LABELS.consultation,
        href: officeHref('approval', item.id),
        id: item.id,
        kind: 'approval' as const,
        overdue: false,
      })),
    ...state.content
      .filter((item) => item.status === 'review' && canApprove(account, CONTENT_AREA[item.kind], state))
      .map((item) => ({
        title: item.title,
        meta: CONTENT_LABELS[item.kind],
        href: officeHref('approval', item.id),
        id: item.id,
        kind: 'approval' as const,
        overdue: false,
      })),
    ...state.dossiers.filter(item => item.kind === 'certificate')
      .filter(
        (item) =>
          (item.status === 'approval' && canApprove(account, dossierArea(item), state)) ||
          (item.status === 'issuing' && account.id === 'ct')
      )
      .map((item) => ({
        title: item.title,
        meta: item.status === 'issuing' ? 'Ghi nhận ban hành' : DOSSIER_LABELS[item.kind],
        href: officeHref('approval', item.id),
        id: item.id,
        kind: 'approval' as const,
        overdue: false,
      })),
  ];
}

type QueueFilter = 'all' | 'approval' | 'task' | 'dossier' | 'ticket' | 'content';

const QUEUE_TYPE_LABELS: Record<Exclude<QueueFilter, 'all'>, string> = {
  approval: 'Phê duyệt',
  task: 'Đến hạn',
  dossier: 'Giấy chứng nhận',
  ticket: 'Yêu cầu',
  content: 'Nội dung',
};

function Overview({
  account,
  state,
  unreadCount,
}: {
  account: Account;
  state: OperationsState;
  unreadCount: number;
}) {
  const [filter, setFilter] = useState<QueueFilter>('all');
  const today = localDay();
  const approvals = approvalItems(account, state);
  const due = state.tasks
    .flatMap((task) => task.owner === account.id && !task.done && task.due && task.due <= localDay(3)
      ? [{ ...task, due: task.due }] : [])
    .sort((a, b) => a.due.localeCompare(b.due));
  const tickets = state.tickets.filter(
    (item) =>
      !item.confirmedAt && item.kind !== 'consultation' &&
      ticketActions(account, item).length > 0 &&
      (['new', 'working', 'returned'].includes(item.status) || (item.kind === 'loan' && ['approved', 'borrowed'].includes(item.status)))
  );
  const cases = state.dossiers.filter(
    (item) =>
      !['approval', 'issuing', 'issued'].includes(item.status) && dossierActions(state, account, item).length
  );
  const content = state.content.filter(
    (item) =>
      ['draft', 'returned', 'approved'].includes(item.status) && canOperate(account, CONTENT_AREA[item.kind])
  );
  const rows = [
    ...approvals,
    ...due.map((task) => ({
      id: task.id,
      href: officeHref('tasks', task.id),
      title: task.title,
      meta: `Đến hạn ${dayLabel(task.due)}`,
      kind: 'task' as const,
      overdue: task.due < today,
    })),
    ...cases.map((item) => ({
      id: item.id,
      href: officeHref('certificates', item.id),
      title: item.title,
      meta: DOSSIER_LABELS[item.kind],
      kind: 'dossier' as const,
      overdue: false,
    })),
    ...tickets.flatMap((item) => {
      const href = ticketHref(account, item);
      return href ? [{
        id: item.id,
        href,
        title: item.title,
        meta: TICKET_LABELS[item.kind],
        kind: 'ticket' as const,
        overdue: Boolean(item.dueDate && item.dueDate < today),
      }] : [];
    }),
    ...content.map((item) => ({
      id: item.id,
      href: officeHref(item.kind, item.id),
      title: item.title,
      meta: CONTENT_LABELS[item.kind],
      kind: 'content' as const,
      overdue: false,
    })),
  ];
  const filteredRows = filter === 'all' ? rows : rows.filter((item) => item.kind === filter);
  const agendaItems = buildCalendarItems(account, state).filter(
    (item) => item.date.slice(0, 10) >= today && item.date.slice(0, 10) <= localDay(6)
  );

  const weekCalendarCount = remainingWeekCount(account, state);

  return (
    <>
      <div className={styles.metricStrip}>
        <Link href={officeHref('notifications')}>
          <strong>{unreadCount}</strong>
          <span>Thông báo chưa đọc</span>
        </Link>
        <Link href="#work-queue" onClick={() => setFilter('all')}>
          <strong>{rows.length}</strong>
          <span>Mục cần xử lý</span>
        </Link>
        <Link href={officeHref('calendar')}>
          <strong>{weekCalendarCount}</strong>
          <span>Lịch tuần này</span>
        </Link>
      </div>
      <div className={styles.desk}>
        <Section title="Hàng đợi cần xử lý" id="work-queue" className={styles.anchorPanel}>
          <div className={`${styles.filterRow} ${styles.queueFilters}`} role="group" aria-label="Lọc hàng đợi theo loại">
            {(
              [
                ['all', `Tất cả (${rows.length})`],
                ['approval', 'Phê duyệt'],
                ['task', 'Đến hạn'],
                ['dossier', 'Giấy chứng nhận'],
                ['ticket', 'Yêu cầu'],
                ['content', 'Nội dung'],
              ] as Array<[QueueFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={styles.filterPill}
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
          {filteredRows.length ? (
            <ul className={styles.list}>
              {filteredRows.map((item) => (
                <li key={`${item.kind}-${item.id}`}>
                  <Link href={item.href} className={styles.rowLink}>
                    <span>
                      <strong>{item.title}</strong>
                      <small>{item.meta}</small>
                    </span>
                    <span className="inline-flex items-center gap-2 shrink-0">
                      <span
                        className={styles.tagChip}
                        data-tone={item.overdue ? 'overdue' : item.kind === 'task' ? 'deadline' : undefined}
                      >
                        {item.overdue ? 'Quá hạn' : QUEUE_TYPE_LABELS[item.kind]}
                      </span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Không có mục nào trong bộ lọc này.</Empty>
          )}
        </Section>
        <Section title="Lịch sắp tới" side={<Go href={officeHref('calendar')}>Xem lịch</Go>}>
          {agendaItems.length ? (
            <ul className={styles.list}>
              {agendaItems.map((item) => (
                <li className={styles.row} key={item.id}>
                  <time className={styles.dateStamp} dateTime={item.date}>
                    {dayLabel(item.date).slice(0, 5)}
                  </time>
                  <span className="flex-1 min-w-0">
                    <strong>{item.title}</strong>
                    <small>
                      {[
                        !item.allDay && item.date.includes('T') ? item.date.slice(11, 16) : '',
                        item.location,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                  </span>
                  <span
                    className={styles.tagChip}
                    data-tone={item.category === 'personal' ? 'event' : item.category}
                  >
                    {CALENDAR_CATEGORY_LABELS[item.category]}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Chưa có lịch trong 7 ngày tới.</Empty>
          )}
        </Section>
      </div>
    </>
  );
}

type NotificationFilter = 'all' | 'unread' | NotificationPriority;

function NotificationIcon({ category }: { category: OfficeNotification['category'] }) {
  switch (category) {
    case 'approval':
      return <ClipboardCheck size={16} aria-hidden="true" />;
    case 'returned':
      return <AlertCircle size={16} aria-hidden="true" />;
    case 'queue':
      return <Inbox size={16} aria-hidden="true" />;
    default:
      return <BellRing size={16} aria-hidden="true" />;
  }
}

function NotificationsPanel({
  accountId,
  notifications,
  readIds,
  unreadCount,
  hrefFor,
}: {
  accountId: string;
  hrefFor: (notice: OfficeNotification) => string | undefined;
  notifications: OfficeNotification[];
  readIds: ReadonlySet<string>;
  unreadCount: number;
}) {
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [page, setPage] = useState(1);
  const [broadcastModal, setBroadcastModal] = useState<OfficeNotification | null>(null);

  const visible = notifications.filter((item) => {
    if (filter === 'unread') return !readIds.has(item.id);
    if (filter === 'all') return true;
    return item.priority === filter;
  });
  const totalPages = Math.max(1, Math.ceil(visible.length / NOTIFICATIONS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const firstItem = (currentPage - 1) * NOTIFICATIONS_PER_PAGE;
  const pageItems = visible.slice(firstItem, firstItem + NOTIFICATIONS_PER_PAGE);

  return (
    <>
      <Section
        title="Danh sách thông báo"
        side={
          notifications.length > 0 && unreadCount > 0 ? (
            <button
              type="button"
              className={styles.secondary}
              onClick={() =>
                markNotificationsRead(
                  accountId,
                  notifications.map((item) => item.id)
                )
              }
            >
              <CheckCheck size={16} aria-hidden="true" />
              Đánh dấu tất cả đã đọc
            </button>
          ) : undefined
        }
      >
        <div className={styles.filterRow} role="group" aria-label="Lọc thông báo theo mức độ">
          {(
            [
              ['all', `Tất cả (${notifications.length})`],
              ['unread', `Chưa đọc (${unreadCount})`],
              ['critical', 'Đặc biệt quan trọng'],
              ['important', 'Quan trọng'],
              ['attention', 'Cần chú ý'],
              ['info', 'Thông báo'],
            ] as Array<[NotificationFilter, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={styles.filterPill}
              aria-pressed={filter === key}
              onClick={() => {
                setFilter(key);
                setPage(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {pageItems.length ? (
          <ul className={styles.list}>
            {pageItems.map((item) => {
              const unread = !readIds.has(item.id);
              const href = hrefFor(item);
              const openable = Boolean(href) || item.category === 'broadcast';
              const inner = (
                <>
                  <div className={styles.notifBody}>
                    <span className={styles.notifIcon} data-category={item.category}>
                      <NotificationIcon category={item.category} />
                    </span>
                    <span className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-[var(--eiu-navy-deep)]">
                          {unread && <span className={styles.unreadDot} aria-label="Chưa đọc" />}
                          {item.title}
                        </strong>
                        <span className={styles.priorityChip} data-priority={item.priority}>
                          {PRIORITY_LABELS[item.priority]}
                        </span>
                      </div>
                      <small className="block text-[#475569] mt-0.5">{item.summary}</small>
                      {!openable && <small className={styles.hint}>Hồ sơ đã chuyển bước hoặc không còn thuộc phạm vi truy cập.</small>}
                      {item.at && (
                        <small className="block text-[var(--muted)] mt-0.5">
                          <span className="eiu-serif-date">
                            {dayLabel(item.at)}{' '}
                            {item.at.includes('T')
                              ? new Date(item.at).toLocaleTimeString('vi-VN', {
                                  timeZone: 'Asia/Ho_Chi_Minh',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : ''}
                          </span>
                        </small>
                      )}
                    </span>
                  </div>
                  {openable && <ArrowRight size={16} className="shrink-0 mt-1 text-[var(--hsv-blue)]" aria-hidden="true" />}
                </>
              );

              return (
                <li key={item.id}>
                  {item.category === 'broadcast' ? (
                    <button
                      type="button"
                      className={`${styles.notifRow} w-full text-left cursor-pointer ${
                        unread ? styles.notifUnread : ''
                      }`}
                      onClick={() => {
                        markNotificationsRead(accountId, [item.id]);
                        setBroadcastModal(item);
                      }}
                    >
                      {inner}
                    </button>
                  ) : href ? (
                    <Link
                      href={href}
                      className={`${styles.notifRow} ${unread ? styles.notifUnread : ''}`}
                      onNavigate={() => readNotificationOnNavigation(accountId, item.id, href)}
                    >
                      {inner}
                    </Link>
                  ) : (
                    <div className={`${styles.notifRow} ${unread ? styles.notifUnread : ''}`}>{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty>Không có thông báo nào trong mục này.</Empty>
        )}
        {totalPages > 1 && (
          <nav className={`${styles.actions} ${styles.padded}`} aria-label="Phân trang thông báo">
            <button
              type="button"
              className={styles.secondary}
              aria-disabled={currentPage === 1}
              onClick={() => setPage(Math.max(1, currentPage - 1))}
            >
              Trang trước
            </button>
            <span className={styles.hint} role="status">{firstItem + 1}–{firstItem + pageItems.length} / {visible.length}</span>
            <button
              type="button"
              className={styles.secondary}
              aria-disabled={currentPage === totalPages}
              onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
            >
              Trang sau
            </button>
          </nav>
        )}
      </Section>

      <Modal
        open={Boolean(broadcastModal)}
        wide
        title="Thông báo từ Ban Tổ chức và Xây dựng Hội"
        onClose={() => setBroadcastModal(null)}
      >
        {broadcastModal && (
          <div className={styles.detail}>
            <div className={`${styles.broadcastHero} eiu-arch-pattern`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className={styles.priorityChip} data-priority={broadcastModal.priority}>
                  {PRIORITY_LABELS[broadcastModal.priority]}
                </span>
                <span className="text-xs text-[var(--eiu-sand)]">
                  <span className="eiu-serif-date">{dayLabel(broadcastModal.at)}</span>
                </span>
              </div>
              <h3 className="font-eiu-display font-extrabold text-xl text-white leading-snug">
                {broadcastModal.title}
              </h3>
              {broadcastModal.senderName && (
                <p className="text-xs text-[var(--eiu-sand)] mt-1.5">
                  Đơn vị phát hành: <strong className="text-[var(--eiu-amber)]">{broadcastModal.senderName}</strong>
                </p>
              )}
            </div>
            {broadcastModal.contentHtml ? (
              <RichContent html={broadcastModal.contentHtml} />
            ) : (
              <p>{broadcastModal.body || broadcastModal.summary}</p>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}

const PROGRESS_TAG_TONE: Record<'Đã gửi đến' | 'Đang xử lý' | 'Quá hạn' | 'Hoàn tất', string> = {
  'Đã gửi đến': 'new',
  'Đang xử lý': 'working',
  'Quá hạn': 'rejected',
  'Hoàn tất': 'done',
};

function Progress({ account, state }: { account: Account; state: OperationsState }) {
  const { edit, feedback } = useChange();
  if (account.id !== 'ct') {
    return (
      <Section title="Tiến độ các đơn vị">
        <Empty>Mục theo dõi tiến độ 4 ban chỉ hiển thị ở tài khoản Chủ tịch.</Empty>
      </Section>
    );
  }

  return (
    <div className={styles.stack}>
      {feedback}
      <div className={styles.kanban4} aria-label="Tiến độ công việc 4 ban chuyên môn">
        {AREA_IDS.map((area) => {
          const items = chairProgressItems(state, area);
          return (
            <section key={area} className={styles.kanbanCol} aria-label={AREAS[area]}>
              <div className={styles.kanbanColHead}>
                <h2>{AREAS[area]}</h2>
                <span className={styles.tagChip}><span className="eiu-serif-number">{items.length}</span></span>
              </div>
              <div className={styles.kanbanList}>
                {items.length ? (
                  items.map((item) => (
                    <article key={`${item.sourceType}-${item.id}`} className={styles.kanbanCard}>
                      <div className="flex items-start justify-between gap-2">
                        <span className={styles.kanbanCardTitle}>{item.title}</span>
                        <span
                          className={styles.status}
                          data-status={PROGRESS_TAG_TONE[item.statusTag]}
                        >
                          {item.statusTag}
                        </span>
                      </div>
                      <div className={styles.kanbanCardMeta}>{item.ownerLabel}</div>
                      {item.due && (
                        <div className={styles.kanbanCardMeta}>
                          Hạn: <span className="eiu-serif-date">{dayLabel(item.due)}</span>
                        </div>
                      )}
                      {item.canDismiss && (
                        <div className={styles.kanbanHoverActions}>
                          <button
                            type="button"
                            className={styles.kanbanMiniDanger}
                            onClick={() =>
                              void edit(
                                (current) => ({
                                  ...current,
                                  tasks:
                                    item.sourceType === 'task'
                                      ? current.tasks.map((t) =>
                                          t.id === item.id ? { ...t, dismissedByChair: true } : t
                                        )
                                      : current.tasks,
                                  tickets:
                                    item.sourceType === 'ticket'
                                      ? current.tickets.map((t) =>
                                          t.id === item.id ? { ...t, dismissedByChair: true } : t
                                        )
                                      : current.tickets,
                                }),
                                'Đã xóa mục hoàn tất khỏi bảng theo dõi.'
                              )
                            }
                          >
                            <Trash2 size={13} className="inline mr-1" aria-hidden="true" />
                            Xóa
                          </button>
                        </div>
                      )}
                    </article>
                  ))
                ) : (
                  <Empty>Chưa có đầu việc.</Empty>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function OfficeDesk({ account, state }: { account: Account; state: OperationsState }) {
  const search = useSearchParams();
  const router = useRouter();
  const requested = search.get('section') || 'overview';
  const id = search.get('id') || undefined;
  const savedId = search.get('saved');
  const groups = specializedGroups(account);
  if (account.unitId) {
    const count = (state.unitRequests ?? []).filter(r => r.unitId === account.unitId && r.status === 'waiting').length
      + state.applications.filter(r => r.unitId === account.unitId && r.status === 'new').length;
    const menu = groups[0].items.find(item => item.id === 'unit');
    if (count && menu) menu.label += ' (' + count + ')';
  }
  if (account.id === 'tcxdh') {
    const count = state.unitRequests?.filter(row => row.status === 'review').length;
    const organization = groups[0].items.find(item => item.id === 'organization');
    if (count && organization) organization.label += ' (' + count + ')';
    const pending = state.positions?.filter(row => row.status === 'pending').length;
    groups[0].items.push({id: 'positions', icon: Users, label: 'Duyệt chức vụ' + (pending ? ` (${pending})` : '')});
  }
  if (canModerate(account) && state.violations?.length) {
    const pending = state.violations.filter(row => !row.history.length).length;
    groups[0].items.push({
      id: 'moderation', icon: AlertCircle,
      label: 'Báo cáo vi phạm' + (pending ? ` (${pending})` : ''),
    });
  }
  const allSpecialized = groups.flatMap((group) => group.items);
  const legacyFacility = id && state.tickets.find((item) => item.id === id && isFacilityTicket(item.kind));
  const effectiveSection = legacyFacility && (requested === 'assets' || requested === 'tickets' || requested === 'tasks')
    ? legacyFacility.owner === account.id && requested === 'tickets' ? 'facilities'
      : account.id === 'vphsv' ? 'facility-review' : legacyFacility.owner === account.id ? 'facilities' : requested
    : requested === 'dossiers'
      ? state.dossiers.some(item => item.id === id && canSeeDossier(state, account, item)) ? 'certificates' : 'overview'
      : requested === 'approval' && state.dossiers.some(item => item.id === id && item.kind !== 'certificate') ? 'overview' : requested;
  const selected = [...COMMON, ...allSpecialized].find((item) => item.id === effectiveSection);
  const section = selected?.id || 'overview';
  const allowedSections = new Set([...COMMON, ...allSpecialized].map((item) => item.id));
  const navigate = (next: string, nextId?: string) => router.push(officeHref(next, nextId));
  const readIds = useReadNotificationIds(account.id);
  const notifications = notificationsForAccount(state, account);
  const destination = id && selected ? officeHref(section, id) : undefined;
  useNotificationOpened(destination && notifications.some((item) => notificationHref(account, state, allowedSections, item) === destination)
    ? destination : undefined);
  const unreadNotifs = notifications.filter((item) => !readIds.has(item.id)).length;
  const saved = savedId && selected && ['news', 'event', 'contest'].includes(section)
    ? state.content.find((item) => item.id === savedId && item.kind === section
      && item.history.at(-1)?.actor === account.id && ['draft', 'review'].includes(item.status))
    : undefined;
  const current = selected || COMMON[0];

  const renderLink = ({ id: menuId, label, icon: Icon }: NavEntry) => (
    <Link
      key={menuId}
      href={officeHref(menuId)}
      aria-current={section === menuId ? 'page' : undefined}
      onClick={(event) => event.currentTarget.closest('details')?.removeAttribute('open')}
    >
      <Icon size={18} aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );

  function content() {
    if (!selected)
      return (
        <Section title="Chưa có quyền truy cập">
          <Empty>Chọn một mục trong thanh điều hướng để tiếp tục.</Empty>
        </Section>
      );
    switch (section) {
      case 'notifications':
        return (
          <NotificationsPanel
            accountId={account.id}
            notifications={notifications}
            readIds={readIds}
            unreadCount={unreadNotifs}
            hrefFor={(notice) => notificationHref(account, state, allowedSections, notice)}
          />
        );
      case 'calendar':
        return <WorkCalendar account={account} state={state} />;
      case 'tasks':
        return <TasksPanel key={id} account={account} state={state} initialId={id} />;
      case 'tickets':
        return <TicketsPanel account={account} state={state} id={id} navigate={navigate} />;
      case 'approval':
        return <ApprovalPanel key={id} state={state} account={account} id={id} />;
      case 'delegation':
        return <Delegation state={state} account={account} />;
      case 'progress':
        return <Progress account={account} state={state} />;
      case 'document':
        return <DocumentsPanel key={id} account={account} state={state} initialId={id} />;
      case 'assets':
        return <Assets state={state} />;
      case 'facilities':
        return <FacilitiesPanel key={id} account={account} state={state} id={id} />;
      case 'facility-review':
        return <FacilitiesPanel key={id} account={account} state={state} id={id} review />;
      case 'consultation':
        return <ConsultationPanel key={id} account={account} state={state} id={id} />;
      case 'positions':
        return <PositionReviews state={state} account={account} />;
      case 'organization':
        return <OrganizationPanel key={id} initialId={id} account={account} state={state} />;
      case 'unit':
        return <UnitManagement account={account} state={state} />;
      case 'certificates':
        return <CertificatesPanel key={id} account={account} state={state} id={id} />;
      case 'moderation':
        return <ModerationPanel account={account} state={state} />;
      case 'activity-register':
        return <ActivityRegister account={account} state={state} />;
      case 'reports':
        return <ReportingPanel key={id} account={account} state={state} id={id} />;
      case 'quick':
        return <QuickMessages key={id} account={account} state={state} id={id} />;
      case 'news':
        return <NewsManagerPanel key={id} account={account} state={state} initialId={id} />;
      case 'event':
        return <EventsManagerPanel key={id} account={account} state={state} initialId={id} navigate={navigate} />;
      case 'contest':
        return <ContestsManagerPanel key={id} account={account} state={state} initialId={id} />;
      default:
        return <Overview account={account} state={state} unreadCount={unreadNotifs} />;
    }
  }

  return (
    <OfficeApp>
      <AppHeader
        type="office"
        account={account.name}
        onLogout={() => {
          signOutOffice();
          router.replace('/workspace');
        }}
      />
      <div className={styles.shell}>
        <aside className={styles.sidebar}>
          <nav aria-label="Điều hướng E-Office">
            <div className={`${styles.navGroup} ${styles.quickNav}`}>
              {COMMON.map(({ id: commonId, label, icon: Icon }) => (
                <Link
                  key={commonId}
                  href={officeHref(commonId)}
                  aria-current={section === commonId && selected ? 'page' : undefined}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{label}</span>
                  {commonId === 'notifications' && unreadNotifs > 0 && (
                    <span className={styles.navBadge} aria-hidden="true">
                      <span className="eiu-serif-number">{unreadNotifs}</span>
                    </span>
                  )}
                </Link>
              ))}
            </div>
            {groups.length > 0 && (
              <>
                <div className={styles.desktopSpecialized}>
                  <p className={styles.navLabel}>Chức năng chuyên môn</p>
                  {groups.map((group) => (
                    <div key={group.title || 'top'} className={group.title ? styles.navSubgroup : undefined}>
                      {group.title && <div className={styles.navSubgroupTitle}>{group.title}</div>}
                      <div className={styles.navGroup}>{group.items.map(renderLink)}</div>
                    </div>
                  ))}
                </div>
                <details className={styles.mobileSpecialized}>
                  <summary>Chức năng chuyên môn</summary>
                  <div className={styles.mobileMenuList}>{allSpecialized.map(renderLink)}</div>
                </details>
              </>
            )}
          </nav>
        </aside>
        <main className={styles.main} id="main-content" tabIndex={-1}>
          <div className={styles.pageHeading}>
            <h1>{current.label}</h1>
            <div className={styles.crimsonRule} />
          </div>
          {saved && (
            <div className={styles.success} role="status">
              {saved.status === 'review' ? 'Đã gửi duyệt' : 'Đã lưu bản thảo'} “{saved.title}”.{' '}
              <Go href={officeHref(section, saved.id)}>Mở bản vừa lưu</Go>
              {search.has('draftRetained') && <p>Trình duyệt vẫn giữ bản đang soạn trên thiết bị này.</p>}
            </div>
          )}
          <div key={section}>{content()}</div>
          {account.id === 'ct' && section === 'overview' && <UploadMaintenance />}
        </main>
      </div>
      <AppFooter />
    </OfficeApp>
  );
}

export function Workspace() {
  const account = useOfficeAccount();
  const state = useOperations();
  const ready = usePreviewEntry();
  if (previewEnabled && !ready) return <AppLoading type="office" />;
  if (!account) return <LoginRedirect type="office" />;
  return <OfficeDesk key={account.id} account={account} state={state} />;
}
