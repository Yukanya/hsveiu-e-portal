'use client';
import Link from 'next/link';
import { useEventClock } from '@/hooks/use-event-clock';
import { useState } from 'react';
import { CalendarDays, MapPin } from 'lucide-react';
import { BRANCH_UNITS, CLUB_UNITS, ONLINE_CONTESTS } from '@/data/mock-data';
import { registrationBranch, requestAdmission, isOpen, applyToClub, canApply, receivingClubs } from '@/lib/operations/membership';
import { activeBranches, dayLabel, isPublicationHidden } from '@/lib/operations/model';
import { formatEventTimeRange, getEventCardMeta } from '@/lib/domain-utils';
import { SaveEvent } from './save-event';
import { Avatar } from './member-profile';
import { CheckIn } from './member-checkin';
import { enrollmentOpen } from '@/lib/operations/workflows';
import { saveMemberChange } from '@/lib/operations/store';
import {
  affiliations as memberUnits,
  certificateProgress,
  criteria,
  eventRegistration,
  eventsForMember,
} from '@/lib/operations/member-data';
import { contestQuestions, memberContestAttempts, previousQuiz } from '@/lib/operations/contests';
import { hasContestDraft, useContestAttempts } from '@/components/shared/contest-system';
import { MemberContest } from './member-contest';
import type { MemberProps } from './member-profile';
import { Empty, Field, Go, Modal, OfficeForm, Section, Status, styles, textField, useChange } from './ui';
import css from './member.module.css';

// Reveal deep-linked tabs without moving the page vertically.
export function showActiveTab(tab: HTMLAnchorElement | null) {
  const bar = tab?.parentElement;
  if (tab && bar && bar.scrollWidth > bar.clientWidth) {
    bar.scrollLeft +=
      tab.getBoundingClientRect().left - bar.getBoundingClientRect().left - (bar.clientWidth - tab.clientWidth) / 2;
  }
}

function BranchApplication({ state, member }: MemberProps) {
  const { run, feedback } = useChange();
  if (activeBranches(state, member.id).length) return null;
  const last = state.unitRequests?.find(row => row.memberId === member.id && row.kind === 'admission');
  const unit = state.units.find(row => row.id === last?.unitId);
  if (last && isOpen(last)) return (
    <p className={styles.padded}>Hồ sơ gia nhập {unit?.name} đang chờ {last.status === 'waiting' ? 'Chi hội tiếp nhận' : 'Ban Tổ chức và Xây dựng Hội xem xét'}.</p>
  );
  const branch = registrationBranch(state, member);
  return <div className={styles.padded}>
    {last?.status === 'rejected' && <p>{unit?.name} đã từ chối tiếp nhận. {last.history.at(-2)?.note}</p>}
    {branch ? (
      <OfficeForm className={styles.form} onSubmit={e => {
        e.preventDefault();
        void run(() => saveMemberChange(member.id, current => requestAdmission(current, member.id)));
      }}>
        <strong>{branch.name}</strong>
        {feedback}
        <button className={styles.primary}>Gửi hồ sơ gia nhập Chi hội</button>
      </OfficeForm>
    ) : <p className={styles.hint}>Chưa có Chi hội tiếp nhận cho khoa và khóa của bạn.</p>}
  </div>;
}

export function Memberships({
  state,
  member,
  unitId,
  applicationId,
}: MemberProps & { unitId: string; applicationId: string | null }) {
  const affiliations = memberUnits(state, member.id);
  const applications = state.applications.filter((row) => row.memberId === member.id);
  applications.sort((a, b) => Number(b.id === applicationId) - Number(a.id === applicationId));
  const clubs = receivingClubs(state).filter(u => canApply(state, member.id, u.id));
  const [selected, setSelected] = useState(clubs.some(u => u.id === unitId) ? unitId : '');
  const [roster, setRoster] = useState('');
  const unit = affiliations.find((row) => row.unit.id === roster)?.unit;
  const selectedName = state.units.find((row) => row.id === selected)?.name;
  const { run, feedback } = useChange();
  return (
    <div className={styles.stack}>
      <Section title="Đơn vị của tôi" side={<Go href="/to-chuc">Khám phá</Go>}>
        <BranchApplication state={state} member={member} />
        {affiliations.length ? (
          <ul className={styles.list}>
            {affiliations.map(({ unit, role }) => (
              <li key={unit.id} className={styles.row}>
                <button type="button" className={css.unitRow} onClick={() => setRoster(unit.id)}>
                  <span>
                    <strong>{unit.name}</strong>
                    <small>
                      {role}
                      {unit.archived ? ' · Đã lưu trữ' : ''}
                    </small>
                  </span>
                </button>
                {!unit.archived && [...BRANCH_UNITS, ...CLUB_UNITS].some((row) => row.slug === unit.id) && (
                  <Go href={`/to-chuc/${encodeURIComponent(unit.id)}`}>Giới thiệu</Go>
                )}
              </li>
            ))}
          </ul>
        ) : null}
        {applications.length > 0 && (
          <>
            <div className={styles.panelHead}>
              <h2>Đơn đã gửi</h2>
            </div>
            <ul className={styles.list}>
              {applications.map((row) => (
                <li
                  key={row.id}
                  id={'application-' + row.id}
                  aria-current={row.id === applicationId || undefined}
                  className={styles.row}
                >
                  <span><strong>{state.units.find((unit) => unit.id === row.unitId)?.name}</strong>
                    <small>{row.recruitmentTitle || 'Yêu cầu tham gia'}{row.createdAt && ' · ' + dayLabel(row.createdAt)}</small>
                  </span>
                  <Status value={row.status} />
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>
      {unit && (
        <Modal open title={unit.name} onClose={() => setRoster('')}>
          <ul className={styles.list}>
            {state.memberships
              .filter((row) => row.unitId === unit.id)
              .map((row) => {
                const person = state.members.find((item) => item.id === row.memberId);
                return (
                  person && (
                    <li className={css.person} key={person.id}>
                      <Avatar view={{ name: person.name, avatar: state.profiles?.[person.id]?.avatar }} />
                      {person.name}
                    </li>
                  )
                );
              })}
          </ul>
        </Modal>
      )}
      {clubs.length > 0 && <Section title="Tham gia CLB, Đội, Nhóm">
        <div className={styles.padded}>
          <Field label="Đơn vị muốn tham gia">
            <select value={selected} onChange={e => setSelected(e.target.value)}>
              <option value="">Chọn CLB, Đội hoặc Nhóm</option>
              {clubs.map(u => <option value={u.id} key={u.id}>{u.name}</option>)}
            </select>
          </Field>
        </div>
      </Section>}
      {selected && (
        <Modal open title={`${enrollmentOpen(state, selected) ? 'Ứng tuyển' : 'Yêu cầu tham gia'} · ${selectedName}`} onClose={() => setSelected('')}>
          <OfficeForm
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault();
              const description = textField(new FormData(event.currentTarget), 'reason');
              void run(
                () =>
                  saveMemberChange(member.id, current => applyToClub(current, member.id, selected, description)),
                'Đã gửi yêu cầu tham gia.'
              ).then((saved) => {
                if (saved) setSelected('');
              });
            }}
          >
            <Field label={enrollmentOpen(state, selected) ? 'Lý do ứng tuyển' : 'Lý do tham gia'}>
              <textarea name="reason" required />
            </Field>
            <button className={styles.primary}>{enrollmentOpen(state, selected) ? 'Gửi đơn ứng tuyển' : 'Gửi yêu cầu tham gia'}</button>
            {feedback}
          </OfficeForm>
        </Modal>
      )}
      {!selected && feedback}
    </div>
  );
}

export const contestHref = (id: string) => '/portal?section=activities&contest=' + encodeURIComponent(id);

function Contests({ state, member, contestId }: MemberProps & { contestId: string }) {
  const { attempts } = useContestAttempts();
  const contests = state.content.filter(
    (item) =>
      item.kind === 'contest' &&
      item.status === 'published' &&
      item.visibility === 'public' &&
      contestQuestions(item).length > 0 &&
      (!isPublicationHidden(state, item.id) ||
        memberContestAttempts(state, member.id, item.id).length > 0 ||
        previousQuiz(state, member.id, item.id))
  );
  const previousCatalogContests = ONLINE_CONTESTS.filter(
    (item) => attempts[item.id] || hasContestDraft(member.id, item.id)
  );
  const activeContest = contestId;
  const chosen = contests.find((item) => item.id === activeContest);
  return (
    <Section title="Cuộc thi mô phỏng" side={<Go href="/cuoc-thi">Xem cuộc thi</Go>}>
      {chosen && <MemberContest key={chosen.id} state={state} member={member} contest={chosen} />}
      {activeContest && !chosen && !ONLINE_CONTESTS.some((row) => row.id === activeContest) && (
        <Empty>Cuộc thi không còn khả dụng.</Empty>
      )}
      <ul className={styles.list}>
        {contests
          .filter((row) => row !== chosen)
          .map((item) => (
            <li key={item.id} className={styles.row}>
              <span>
                <strong>{item.title}</strong>
                <small>
                  {memberContestAttempts(state, member.id, item.id).some((row) => row.submittedAt !== undefined)
                    ? 'Đã nộp bài'
                    : `Đến ${dayLabel(item.end || item.date)}`}
                </small>
              </span>
              {Boolean(item.hsvPoints) && <strong>+{item.hsvPoints} HSVPoint</strong>}
              <Link className={styles.secondary} href={contestHref(item.id)}>
                {memberContestAttempts(state, member.id, item.id).length > 0 ? 'Mở lượt thi' : 'Mở cuộc thi'}
              </Link>
            </li>
          ))}
      </ul>
      {activeContest && !chosen && ONLINE_CONTESTS.some((item) => item.id === activeContest) && (
        <div className={styles.padded}>
          {isPublicationHidden(state, activeContest) &&
          !previousCatalogContests.some((item) => item.id === activeContest) ? (
            <p>Cuộc thi đã gỡ công bố.</p>
          ) : (
            <Go href={`/cuoc-thi?contest=${encodeURIComponent(activeContest)}`}>Mở phòng thi công khai</Go>
          )}
        </div>
      )}
      <ul className={styles.list}>
        {previousCatalogContests.map((item) => (
          <li key={item.id}>
            <Link className={styles.rowLink} href={`/cuoc-thi?contest=${encodeURIComponent(item.id)}`}>
              <span>
                <strong>{item.title}</strong>
                <small>
                  {attempts[item.id] ? `Điểm cao nhất · ${attempts[item.id].bestScore}%` : 'Đang làm bài'}
                </small>
              </span>
              <Status value={attempts[item.id] ? 'done' : 'working'} />
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

const views = [
  ['calendar', 'Lịch của tôi'],
  ['events', 'Sự kiện'],
  ['saved', 'Lưu sự kiện'],
  ['contests', 'Cuộc thi'],
  ['history', 'Đã tham gia'],
];

export function Activities({
  state,
  member,
  code,
  selected,
  contest,
  section,
}: MemberProps & {
  code: string;
  selected: string;
  contest: string;
  section: string;
}) {
  const { run, feedback } = useChange();
  const [criterion, setCriterion] = useState('');
  const [year, setYear] = useState('');
  const [initial] = useState(() => Date.now());
  const now = useEventClock() ?? initial;
  const view = code
    ? 'calendar'
    : contest
      ? 'contests'
      : selected
        ? 'events'
        : views.some((row) => row[0] === section)
          ? section
          : 'calendar';
  const registered = state.registrations.filter((item) => item.memberId === member.id);
  const history = view === 'history';
  const calendar = view === 'calendar';
  const events = eventsForMember(state, member.id)
    .filter((item) => {
      const entry = registered.find((row) => row.eventId === item.id);
      if (selected) return item.id === selected;
      if (view === 'saved')
        return state.profiles?.[member.id]?.savedEvents?.includes(item.id) && !isPublicationHidden(state, item.id);
      if (history) return entry?.status === 'present';
      if (calendar) return entry && entry.status !== 'present';
      return !isPublicationHidden(state, item.id);
    })
    .sort((a, b) => {
      const diff = Date.parse(a.startTime) - Date.parse(b.startTime);
      if (history) return -diff;
      const pastA = Date.parse(a.endTime) < now;
      const pastB = Date.parse(b.endTime) < now;
      return pastA === pastB ? (pastA ? -diff : diff) : Number(pastA) - Number(pastB);
    });
  const filtered = events.filter(
    (item) => (!criterion || item.sv5tCriterion === criterion) && (!year || item.startTime.startsWith(year))
  );
  return (
    <div className={styles.stack}>
      <nav className={css.filters} aria-label="Nhóm hoạt động">
        {views.map(([key, label]) => (
          <Link
            key={key}
            ref={view === key ? showActiveTab : undefined}
            aria-current={view === key ? 'page' : undefined}
            href={`/portal?section=activities&view=${key}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      {view === 'contests' ? (
        <Contests state={state} member={member} contestId={contest} />
      ) : (
        <>
          {(calendar || selected) && (
            <CheckIn key={code + selected} member={member} state={state} code={code} eventId={selected} />
          )}
          <Section
            title={selected ? 'Chi tiết sự kiện' : views.find((row) => row[0] === view)![1]}
            side={<Go href="/su-kien">Xem sự kiện</Go>}
          >
            {!selected && !calendar && (
              <div className={css.filterFields}>
                <Field label="Năm">
                  <select value={year} onChange={(e) => setYear(e.target.value)}>
                    <option value="">Tất cả các năm</option>
                    {[...new Set(events.map((item) => item.startTime.slice(0, 4)))]
                      .sort()
                      .reverse()
                      .map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                  </select>
                </Field>
                <Field label="Tiêu chuẩn">
                  <select value={criterion} onChange={(e) => setCriterion(e.target.value)}>
                    <option value="">Tất cả tiêu chuẩn</option>
                    {criteria.map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </Field>
              </div>
            )}
            {feedback}
            {!filtered.length && (
              <Empty>
                {selected
                  ? 'Sự kiện không còn khả dụng.'
                  : calendar
                    ? 'Bạn chưa có lịch đăng ký. Khám phá sự kiện để tham gia.'
                    : 'Chưa có hoạt động phù hợp.'}
              </Empty>
            )}
            <ul className={styles.list}>
              {filtered.map((item) => {
                const points = item.hsvPoints;
                const entry = registered.find((row) => row.eventId === item.id);
                const meta = getEventCardMeta(item, { nowMs: now, isAlreadyRegistered: Boolean(entry) });
                const dynamic = state.content.some((row) => row.id === item.id && row.kind === 'event');
                const waitlist =
                  dynamic && meta.fullBeforeDeadline;
                const change = (cancel: boolean) =>
                  void run(
                    () =>
                      saveMemberChange(member.id, (current) =>
                        eventRegistration(current, member.id, item.id, cancel)
                      ),
                    cancel ? 'Đã hủy đăng ký.' : 'Đã ghi nhận yêu cầu tham gia.'
                  );
                return (
                  <li key={item.id} className={css.event}>
                    <div>
                      <h3>{item.title}</h3>
                      <p>
                        <CalendarDays size={16} />
                        {formatEventTimeRange(item.startTime, item.endTime)}
                      </p>
                      <p>
                        <MapPin size={16} />
                        {item.location}
                      </p>
                      {(meta.isOpen || meta.label === 'Đã đóng đăng ký') && <p>Hạn đăng ký · {meta.deadline}</p>}
                      {Boolean(points) && <p>+{points} HSVPoint</p>}
                      {selected && item.description && <p>{item.description}</p>}
                      {entry?.status === 'present' && (
                        <Link className={styles.inlineLink} href="/portal?section=certificates">
                          {certificateProgress(state, member.id, item.id)} · Xem GCN
                        </Link>
                      )}
                    </div>
                    <div className={css.tools}>
                      {!isPublicationHidden(state, item.id) && (
                        <SaveEvent state={state} member={member} event={item} />
                      )}
                      {entry ? (
                        <>
                          <Status value={entry.status} />
                          {entry.status !== 'present' && (
                            <button type="button" className={css.action} onClick={() => change(true)}>
                              Hủy đăng ký
                            </button>
                          )}
                        </>
                      ) : meta.isOpen || waitlist ? (
                        <button type="button" className={css.primary} onClick={() => change(false)}>
                          {waitlist ? 'Vào danh sách chờ' : 'Đăng ký tham gia'}
                        </button>
                      ) : (
                        <span>{meta.label}</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Section>
        </>
      )}
    </div>
  );
}
