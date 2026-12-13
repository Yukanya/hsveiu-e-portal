'use client';

import { inbox, priorities } from '@/lib/operations/member-messages';
import { RichContent } from '@/components/shared/rich-content';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, CalendarClock, ChevronRight, NotebookPen, ScanLine } from 'lucide-react';
import { ONLINE_CONTESTS } from '@/data/mock-data';
import { hasContestDraft, useContestAttempts } from '@/components/shared/contest-system';
import { certificatesForMember, eventsForMember } from '@/lib/operations/member-data';
import { contestQuestions, contestWindow, memberContestAttempts, previousQuiz } from '@/lib/operations/contests';
import { STATUS_LABELS, isPublicationHidden, localDay, type OperationsState } from '@/lib/operations/model';
import { formatEventTimeRange } from '@/lib/domain-utils';
import { saveMemberChange } from '@/lib/operations/store';
import { Empty, Modal, styles, useChange } from './ui';
import { contestHref } from './member-activities';
import type { MemberProps } from './member-profile';
import css from './member.module.css';

function useClock() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

const eventHref = (id: string) => '/portal?section=activities&event=' + encodeURIComponent(id);
const postHref = (id: string) => `/portal?post=${encodeURIComponent(id)}#post-${encodeURIComponent(id)}`;

function registeredEvents(state: OperationsState, memberId: string) {
  const events = eventsForMember(state, memberId);
  return state.registrations
    .filter((row) => row.memberId === memberId)
    .flatMap((row) => {
      const event = events.find((item) => item.id === row.eventId);
      return event ? [{ event, status: row.status }] : [];
    })
    .sort((a, b) => a.event.startTime.localeCompare(b.event.startTime));
}

export function Priorities({ state, member }: MemberProps) {
  const now = useClock();
  const tasks = (state.contestAttempts ?? [])
    .filter((row) => row.memberId === member.id && row.submittedAt === undefined && row.deadline > now)
    .sort((a, b) => a.deadline - b.deadline)
    .map((row) => ({
      title: state.content.find((item) => item.id === row.contestId)?.title ?? 'Cuộc thi',
      href: contestHref(row.contestId),
      action: 'Tiếp tục bài thi',
      icon: NotebookPen,
    }));
  for (const contest of ONLINE_CONTESTS.filter((item) => hasContestDraft(member.id, item.id))) {
    tasks.push({
      title: contest.title,
      href: '/cuoc-thi?contest=' + encodeURIComponent(contest.id),
      action: 'Xem trạng thái nộp bài',
      icon: NotebookPen,
    });
  }
  const agenda = registeredEvents(state, member.id).filter((row) => row.status === 'registered');
  const checkins = agenda.filter(({ event }) =>
    state.checkins.some((session) => session.eventId === event.id && !session.closed && session.until > now)
  );
  for (const { event } of checkins)
    tasks.push({ title: event.title, href: eventHref(event.id), action: 'Điểm danh', icon: ScanLine });
  const next = agenda.find((row) => Date.parse(row.event.endTime) >= now && !checkins.includes(row));
  if (next)
    tasks.push({
      title: next.event.title,
      href: eventHref(next.event.id),
      action: 'Xem lịch',
      icon: CalendarClock,
    });
  if (!tasks.length) {
    const available = state.content.find((item) => {
      if (
        item.kind !== 'contest' ||
        item.status !== 'published' ||
        item.visibility !== 'public' ||
        isPublicationHidden(state, item.id) ||
        !contestQuestions(item).length
      )
        return false;
      const { opens, closes } = contestWindow(item);
      return (
        now >= opens &&
        now < closes &&
        !memberContestAttempts(state, member.id, item.id).length &&
        !previousQuiz(state, member.id, item.id)
      );
    });
    if (!available) return null;
    return (
      <section className={css.priorities}>
        <h2>Cuộc thi đang mở</h2>
        <Link href={contestHref(available.id)}>
          <NotebookPen size={23} />
          <span>
            <strong>{available.title}</strong>
          </span>
          <b>
            Xem cuộc thi
            <ChevronRight size={15} />
          </b>
        </Link>
      </section>
    );
  }
  return (
    <section className={css.priorities}>
      <h2>
        {tasks.length === 1 && next && !next.event.startTime.startsWith(localDay())
          ? 'Lịch sắp tới'
          : 'Việc cần làm hôm nay'}
      </h2>
      {tasks.map(({ title, action, href, icon: Icon }) => (
        <Link href={href} key={href}>
          <Icon size={23} />
          <span>
            <strong>{title}</strong>
            {next && href === eventHref(next.event.id) && (
              <small>
                {formatEventTimeRange(next.event.startTime, next.event.endTime)} · {next.event.location}
              </small>
            )}
          </span>
          <b>
            {action}
            <ChevronRight size={15} />
          </b>
        </Link>
      ))}
    </section>
  );
}

interface Notice {
  id: string;
  title: string;
  detail: string;
  href: string;
  messageId?: string;
}

export function MemberBell({ state, member }: MemberProps) {
  const [open, setOpen] = useState(false);
  const now = useClock();
  const { attempts } = useContestAttempts();
  const { run, feedback } = useChange();
  const [selected, setSelected] = useState('');
  const messages = inbox(state, member.id);
  const message = messages.find(row => row.id === selected);
  const sender = (id: string) => state.accounts.find(a => a.id === id)?.name ?? 'Hội Sinh viên';
  const notices: Notice[] = messages.map(item => ({
    id: 'message:' + item.id, messageId: item.id, title: item.title, href: '',
    detail: sender(item.senderId) + ' · ' + priorities[item.priority],
  }));
  const name = (id: string) => state.members.find((row) => row.id === id)?.name ?? 'Sinh viên EIU';
  for (const { event, status } of registeredEvents(state, member.id)) {
    const active =
      status === 'registered' &&
      state.checkins.find((row) => row.eventId === event.id && !row.closed && row.until > now);
    const today =
      status === 'registered' && event.startTime.startsWith(localDay()) && Date.parse(event.endTime) > now;
    notices.push({
      id: `event:${event.id}:${status}:${active ? active.until : today ? 'today' : ''}`,
      title: active ? 'Đang mở điểm danh' : today ? 'Lịch hôm nay' : STATUS_LABELS[status],
      detail: event.title,
      href: eventHref(event.id),
    });
  }
  for (const row of state.unitRequests ?? []) {
    if (row.memberId !== member.id || row.kind === 'join' || (row.status !== 'approved' && row.status !== 'rejected')) continue;
    const accepted = row.status === 'approved';
    if (row.kind === 'remove' && !accepted) continue;
    notices.push({
      id: 'roster:' + row.id, href: '/portal?section=units',
      title: row.kind === 'admission' ? (accepted ? 'Đã tiếp nhận Hội viên' : 'Chi hội từ chối tiếp nhận')
        : row.kind === 'remove' ? 'Đã rời đơn vị' : (accepted ? 'Đã duyệt Hội viên nòng cốt' : 'Đề nghị nòng cốt chưa được duyệt'),
      detail: [state.units.find(u => u.id === row.unitId)?.name,
        row.kind === 'admission' && !accepted ? row.history.at(-2)?.note : undefined].filter(Boolean).join(' · '),
    });
  }
  for (const row of state.positions ?? []) {
    if (row.memberId !== member.id || row.status === 'pending') continue;
    notices.push({
      id: 'position:' + row.id,
      title: row.status === 'approved' ? 'Chức vụ đã được duyệt' : 'Chức vụ bị từ chối',
      detail: [row.role, row.unitName, row.reason].filter(Boolean).join(' · '),
      href: '/portal?section=profile&positions=1#positions',
    });
  }
  for (const row of state.violations ?? []) {
    const latest = row.history.at(-1);
    if (!latest || (row.author !== member.id && row.reporter !== member.id)) continue;
    notices.push({
      id: 'review:' + row.id + latest.at,
      title: 'Kết quả báo cáo · ' + latest.action,
      detail: (row.commentId ? 'Bình luận' : 'Bài viết') + ' · ' + latest.note,
      href: '/portal?report=' + encodeURIComponent(row.id),
    });
  }
  const social: (Notice & { at: string })[] = [];
  for (const post of state.posts ?? []) {
    if (post.author !== member.id || post.hidden) continue;
    for (const item of post.comments) {
      if (item.author !== member.id && !item.hidden && !item.hiddenByOwner)
        social.push({
          id: 'comment:' + item.id,
          title: name(item.author) + ' đã bình luận',
          detail: item.text,
          href: postHref(post.id),
          at: item.at,
        });
    }
    for (const item of post.likes) {
      if (item.author !== member.id)
        social.push({
          id: 'like:' + post.id + item.author + item.at,
          title: name(item.author) + ' đã thích bài viết',
          detail: post.text || 'Bài viết của bạn',
          href: postHref(post.id),
          at: item.at,
        });
    }
  }
  notices.push(...social.sort((a, b) => b.at.localeCompare(a.at)));
  for (const item of state.applications.filter((row) => row.memberId === member.id)) {
    notices.push({
      id: 'application:' + item.id + item.status,
      title: 'Ứng tuyển · ' + STATUS_LABELS[item.status],
      detail: state.units.find((row) => row.id === item.unitId)?.name ?? 'Đơn vị',
      href:
        '/portal?section=units&application=' +
        encodeURIComponent(item.id) +
        '#application-' +
        encodeURIComponent(item.id),
    });
  }
  for (const item of certificatesForMember(state, member)) {
    notices.push({
      id: 'cert:' + item.id,
      title: 'Đã cấp GCN',
      detail: item.eventTitle,
      href: '/portal?section=certificates&id=' + encodeURIComponent(item.id),
    });
  }
  for (const item of state.contestAttempts ?? []) {
    if (item.memberId !== member.id || item.submittedAt === undefined) continue;
    notices.push({
      id: 'quiz:' + item.id + item.score,
      title: item.score === undefined ? 'Chờ chấm tự luận' : `Kết quả thi · ${item.score}%`,
      detail: state.content.find((row) => row.id === item.contestId)?.title ?? 'Cuộc thi',
      href: contestHref(item.contestId),
    });
  }
  for (const contest of ONLINE_CONTESTS) {
    const result = attempts[contest.id];
    if (result)
      notices.push({
        id: 'result:' + contest.id + result.completedAt,
        title: `Kết quả thi · ${result.bestScore}%`,
        detail: contest.title,
        href: '/cuoc-thi?contest=' + encodeURIComponent(contest.id),
      });
  }
  const read = new Set(state.memberRead?.[member.id]);
  const count = notices.filter((row) => !read.has(row.id)).length;
  function mark(ids: string[]) {
    void run(
      () =>
        saveMemberChange(member.id, (current) => ({
          ...current,
          memberRead: {
            ...current.memberRead,
            [member.id]: [...new Set([...(current.memberRead?.[member.id] ?? []), ...ids])],
          },
        })),
      ''
    );
  }
  return (
    <>
      <button
        type="button"
        className={css.bell}
        onClick={() => setOpen(true)}
        aria-label={`Thông báo, ${count} chưa đọc`}
      >
        <Bell size={21} />
        {count > 0 && <span>{count}</span>}
      </button>
      <Modal open={!!message} title={message?.title ?? 'Thông báo'} onClose={() => setSelected('')}>
        {message && <div className={styles.stack}>
          <p className={styles.hint}>{sender(message.senderId)} · {priorities[message.priority]} · {new Date(message.reviewedAt ?? message.createdAt).toLocaleString('vi-VN', {timeZone:'Asia/Ho_Chi_Minh'})}</p>
          {message.contentHtml ? <RichContent html={message.contentHtml} /> : <p className="whitespace-pre-wrap break-words">{message.body}</p>}
          <button type="button" className={styles.secondary} onClick={() => {setSelected('');setOpen(true)}}>Quay lại thông báo</button>
        </div>}
      </Modal>
      <Modal open={open} title="Thông báo" onClose={() => setOpen(false)}>
        {count > 0 && (
          <button type="button" className={css.action} onClick={() => mark(notices.map((item) => item.id))}>
            Đánh dấu tất cả đã đọc
          </button>
        )}
        {!notices.length && <Empty>Chưa có thông báo.</Empty>}
        {feedback}
        <ul className={styles.list}>
          {notices
            .sort((a, b) => Number(read.has(a.id)) - Number(read.has(b.id)))
            .map((row) => (
              <li key={row.id}>
                {row.messageId ? (
                  <button type="button" className={styles.rowLink} onClick={() => {
                    mark([row.id]); setSelected(row.messageId!); setOpen(false);
                  }}>
                    <span><strong>{row.title}</strong><small>{row.detail}</small></span>
                    {!read.has(row.id) && <span className={css.unread}>Mới</span>}
                  </button>
                ) : <Link
                  className={styles.rowLink}
                  href={row.href}
                  onClick={() => {
                    mark([row.id]);
                    setOpen(false);
                  }}
                >
                  <span>
                    <strong>{row.title}</strong>
                    <small>{row.detail}</small>
                  </span>
                  {!read.has(row.id) && <span className={css.unread}>Mới</span>}
                </Link>}
              </li>
            ))}
        </ul>
      </Modal>
    </>
  );
}
