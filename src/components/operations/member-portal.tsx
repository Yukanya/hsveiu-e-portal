'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CalendarDays, FileCheck2, UserRound, Users } from 'lucide-react';
import { EVENT_ITEMS, FACULTY_METADATA, ISSUED_CERTIFICATES, ONLINE_CONTESTS } from '@/data/mock-data';
import { DOSSIER_LABELS, attachmentList, dayLabel, isPublicationHidden } from '@/lib/operations/model';
import type { Dossier, Member, OperationsState } from '@/lib/operations/model';
import { contestQuestions, memberContestAttempts, previousQuiz } from '@/lib/operations/contests';
import { MemberContest } from './member-contest';
import { previewCertificates, publicEvents } from '@/lib/operations/public-content';
import {
  previewEnabled,
  signOutMember,
  useMember,
  useOperations,
  usePreviewEntry,
} from '@/lib/operations/store';
import {
  cancelRegistration,
  checkInMember,
  enrollmentOpen,
  registerEvent,
  submitMemberDossier,
} from '@/lib/operations/workflows';
import {
  AppFooter,
  AppHeader,
  AppLoading,
  DetailHeader,
  Empty,
  Field,
  AttachmentField,
  FileLinks,
  Go,
  History,
  LoginRedirect,
  Section,
  Status,
  readAttachments,
  styles,
  textField,
  useChange,
} from './ui';
import { hasContestDraft, useContestAttempts } from '@/components/shared/contest-system';

const TABS = [
  { id: 'profile', label: 'Hồ sơ cá nhân', icon: UserRound },
  { id: 'units', label: 'Đơn vị sinh hoạt', icon: Users },
  { id: 'activities', label: 'Hoạt động và GCN', icon: CalendarDays },
  { id: 'applications', label: 'Hồ sơ và minh chứng', icon: FileCheck2 },
];

function Profile({ state, member }: { state: OperationsState; member: Member }) {
  const { edit, feedback } = useChange();
  const units = state.memberships.filter((row) => row.memberId === member.id);
  return (
    <div className={styles.columns}>
      <Section title="Thông tin hội viên">
        <dl className={`${styles.padded} ${styles.memberProfile}`}>
          <div>
            <dt>Họ và tên</dt>
            <dd>{member.name}</dd>
          </div>
          <div>
            <dt>Mã số sinh viên</dt>
            <dd className={styles.serifNum}>{member.studentId}</dd>
          </div>
          <div>
            <dt>Email EIU</dt>
            <dd>{member.email}</dd>
          </div>
          {member.cohort && <div><dt>Khóa</dt><dd>Khóa {member.cohort}</dd></div>}
          {member.faculty && <div><dt>Khoa</dt><dd>{FACULTY_METADATA[member.faculty].nameVi}</dd></div>}
          <div>
            <dt>Đơn vị sinh hoạt</dt>
            <dd>
              {units
                .map((row) => state.units.find((unit) => unit.id === row.unitId)?.name)
                .filter(Boolean)
                .join(', ') || 'Chưa cập nhật'}
            </dd>
          </div>
        </dl>
      </Section>
      <Section title="Thông tin liên hệ">
        <div className={styles.padded}>
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault();
              const contact = textField(new FormData(event.currentTarget), 'contact');
              void edit(
                (current) => ({
                  ...current,
                  members: current.members.map((row) => (row.id === member.id ? { ...row, contact } : row)),
                }),
                'Đã cập nhật thông tin liên hệ.'
              );
            }}
          >
            <Field label="Số điện thoại">
              <input name="contact" type="tel" defaultValue={member.contact} maxLength={20} />
            </Field>
            <button className={styles.primary}>Lưu thông tin</button>
            {feedback}
          </form>
        </div>
      </Section>
    </div>
  );
}

function Memberships({ state, member }: { state: OperationsState; member: Member }) {
  const affiliations = state.memberships.filter((row) => row.memberId === member.id);
  const applications = state.applications.filter((row) => row.memberId === member.id);
  const recruiting = state.recruitments.filter(
    (row) =>
      enrollmentOpen(state, row.unitId) && !affiliations.some((membership) => membership.unitId === row.unitId)
  );
  const [selected, setSelected] = useState('');
  const { edit, feedback } = useChange();
  return (
    <div className={styles.columns}>
      <Section title="Đang sinh hoạt">
        {affiliations.length ? (
          <ul className={styles.list}>
            {affiliations.map((row) => (
              <li className={styles.row} key={row.unitId}>
                <span>
                  <strong>{state.units.find((unit) => unit.id === row.unitId)?.name}</strong>
                  <small>{row.role}</small>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Chưa có đơn vị được xác nhận.</Empty>
        )}
        {applications.length > 0 && (
          <>
            <div className={styles.panelHead}>
              <h2>Đơn đã gửi</h2>
            </div>
            <ul className={styles.list}>
              {applications.map((row) => (
                <li key={row.id} className={styles.row}>
                  <strong>{state.units.find((unit) => unit.id === row.unitId)?.name}</strong>
                  <Status value={row.status} />
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>
      <Section title="Đợt tuyển đang mở">
        {recruiting.length ? (
          <ul className={styles.list}>
            {recruiting.map((row) => (
              <li className={styles.row} key={row.unitId}>
                <span>
                  <strong>{row.title}</strong>
                  <small>
                    {state.units.find((unit) => unit.id === row.unitId)?.name} · Hạn {dayLabel(row.end)}
                  </small>
                </span>
                <button
                  className={styles.secondary}
                  disabled={applications.some(
                    (application) => application.unitId === row.unitId && application.status !== 'rejected'
                  )}
                  type="button"
                  onClick={() => setSelected(row.unitId)}
                >
                  Ứng tuyển
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Chưa có đợt tuyển phù hợp.</Empty>
        )}
        {selected && (
          <div className={styles.padded}>
            <form
              className={styles.form}
              onSubmit={(event) => {
                event.preventDefault();
                const description = textField(new FormData(event.currentTarget), 'reason');
                void edit((current) => {
                  if (!enrollmentOpen(current, selected)) throw new Error('Đợt tuyển đã kết thúc.');
                  if (
                    current.applications.some(
                      (row) =>
                        row.unitId === selected && row.memberId === member.id && row.status !== 'rejected'
                    )
                  )
                    throw new Error('Bạn đã ứng tuyển đợt này.');
                  return {
                    ...current,
                    applications: [
                      {
                        id: crypto.randomUUID(),
                        unitId: selected,
                        memberId: member.id,
                        description,
                        status: 'new',
                      },
                      ...current.applications,
                    ],
                  };
                }, 'Đã gửi đơn ứng tuyển.').then((saved) => {
                  if (saved) setSelected('');
                });
              }}
            >
              <Field label="Lý do ứng tuyển">
                <textarea name="reason" required />
              </Field>
              <button className={styles.primary}>Gửi đơn ứng tuyển</button>
            </form>
          </div>
        )}
        {feedback}
      </Section>
    </div>
  );
}

function Applications({ state, member }: { state: OperationsState; member: Member }) {
  const records = state.dossiers.filter((item) => item.memberId === member.id);
  const [selected, setSelected] = useState<string>();
  const [formOpen, setFormOpen] = useState(false);
  const picked = selected ? records.find((item) => item.id === selected) : records[0];
  const editing = picked?.status === 'returned' && formOpen ? picked : undefined;
  const units = state.units.filter((unit) =>
    !unit.archived && state.memberships.some((row) => row.memberId === member.id && row.unitId === unit.id)
  );
  const { run, feedback } = useChange();
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSaving(true);
    const success = await run(async () => {
      const kind: Dossier['kind'] = data.get('kind') === 'award' ? 'award' : 'sv5t';
      const title = textField(data, 'title');
      if (!title) throw new Error('Nhập tiêu đề hồ sơ.');
      const attachments = await readAttachments(data);
      if (!attachments.length && !attachmentList(editing?.attachments, editing?.evidence).length) throw new Error('Chọn tệp minh chứng trước khi nộp hồ sơ.');
      const { changeOperations } = await import('@/lib/operations/store');
      changeOperations((current) =>
        submitMemberDossier(
          current,
          member,
          {
            title,
            description: textField(data, 'description'),
            kind,
            unitId: textField(data, 'unit'),
            attachments,
          },
          editing?.id
        )
      );
    }, 'Đã gửi hồ sơ đến cơ sở tiếp nhận.');
    setSaving(false);
    if (success) {
      setFormOpen(false);
      setSelected(undefined);
    }
  }

  return (
    <div className={styles.columns}>
      <Section
        title="Hồ sơ đã nộp"
        side={
          <button
            type="button"
            className={styles.secondary}
            disabled={!units.length}
            onClick={() => {
              setSelected('new');
              setFormOpen(true);
            }}
          >
            Nộp hồ sơ
          </button>
        }
      >
        {records.length ? (
          <ul className={styles.list}>
            {records.map((item) => (
              <li key={item.id}>
                <button
                  className={styles.rowLink}
                  data-selected={!formOpen && picked?.id === item.id ? 'true' : undefined}
                  aria-current={!formOpen && picked?.id === item.id ? 'true' : undefined}
                  type="button"
                  onClick={() => {
                    setSelected(item.id);
                    setFormOpen(false);
                  }}
                >
                  <span>
                    <strong>{item.title}</strong>
                    <small>{DOSSIER_LABELS[item.kind]}</small>
                  </span>
                  <Status value={item.status} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Bạn chưa gửi hồ sơ xét chọn.</Empty>
        )}
      </Section>
      <Section title={formOpen ? 'Nộp hồ sơ cùng minh chứng' : 'Chi tiết hồ sơ'}>
        {formOpen ? (
          <div className={styles.padded}>
            <form className={styles.form} onSubmit={submit}>
              <Field label="Loại hồ sơ">
                <select name="kind" defaultValue={editing?.kind || 'sv5t'}>
                  <option value="sv5t">Sinh viên 5 tốt</option>
                  <option value="award">Khen thưởng cá nhân</option>
                </select>
              </Field>
              <Field label="Cơ sở tiếp nhận">
                <select name="unit" defaultValue={editing?.unitId || ''} required>
                  <option value="">Chọn một đơn vị</option>
                  {units
                    .filter((unit) => !editing || editing.unitId === unit.id)
                    .map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {unit.name}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Tiêu đề">
                <input name="title" defaultValue={editing?.title} required />
              </Field>
              <Field label="Tóm tắt minh chứng">
                <textarea name="description" defaultValue={editing?.description} required />
              </Field>
              <AttachmentField label="Tệp minh chứng" required={!attachmentList(editing?.attachments, editing?.evidence).length} />
              <FileLinks files={editing?.attachments} legacy={editing?.evidence} />
              <div className={styles.dialogActions}>
                <button disabled={saving} className={styles.primary}>
                  {saving ? 'Đang nộp…' : editing ? 'Gửi lại hồ sơ' : 'Nộp hồ sơ'}
                </button>
                <button
                  type="button"
                  className={styles.secondary} data-tone="danger"
                  onClick={() => {
                    setSelected(undefined);
                    setFormOpen(false);
                  }}
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        ) : picked ? (
          <div className={`${styles.padded} ${styles.detail} ${styles.stack}`}>
            <div>
              <DetailHeader title={picked.title} status={picked.status} />
              <p>{picked.description}</p>
              <p className={styles.hint}>
                Cơ sở tiếp nhận · {state.units.find((row) => row.id === picked.unitId)?.name}
              </p>
              <FileLinks files={picked.attachments} legacy={picked.evidence} />
              {picked.decision && <p>Quyết định {picked.decision}</p>}
            </div>
            {picked.status === 'returned' && (
              <button type="button" className={styles.secondary} onClick={() => setFormOpen(true)}>
                Bổ sung hồ sơ
              </button>
            )}
            <History entries={picked.history} />
          </div>
        ) : (
          <Empty>
            {units.length
              ? 'Chọn hoặc nộp một hồ sơ để theo dõi.'
              : 'Cần có đơn vị sinh hoạt đã xác nhận để nộp.'}
          </Empty>
        )}
        {feedback}
      </Section>
    </div>
  );
}

function Activities({
  state,
  member,
  code,
  contestId,
}: {
  state: OperationsState;
  member: Member;
  code: string;
  contestId?: string;
}) {
  const { edit, feedback } = useChange();
  const { attempts } = useContestAttempts();
  const registered = state.registrations.filter((row) => row.memberId === member.id);
  const events = publicEvents(state, new Set(registered.map((row) => row.eventId)));
  const oldRegistered = EVENT_ITEMS.filter((item) => registered.some((row) => row.eventId === item.id));
  const certificates = [
    ...previewCertificates(state).filter((row) => row.memberId === member.id),
    ...ISSUED_CERTIFICATES.filter((row) => row.studentId === member.studentId),
  ];
  const contests = state.content.filter(
    (item) => item.kind === 'contest' && item.status === 'published' && item.visibility === 'public' && contestQuestions(item).length > 0
      && (!isPublicationHidden(state, item.id) || memberContestAttempts(state, member.id, item.id).length > 0
        || previousQuiz(state, member.id, item.id))
  );
  const previousCatalogContests = ONLINE_CONTESTS.filter((item) => attempts[item.id] || hasContestDraft(member.id, item.id));
  const [activeContest, setContest] = useState(contestId || '');
  const chosen = contests.find((item) => item.id === activeContest);
  return (
    <div className={styles.stack}>
      <div className={styles.columns}>
        <Section title="Sự kiện và đăng ký" side={<Go href="/su-kien">Xem sự kiện</Go>}>
          {!events.length && !oldRegistered.length && <Empty>Chưa có hoạt động để hiển thị.</Empty>}
          <ul className={styles.list}>
            {[...events, ...oldRegistered].map((item) => {
              const entry = registered.find((row) => row.eventId === item.id);
              const available = !['Đã kết thúc', 'Chưa mở đăng ký'].includes(item.statusTag || '');
              return (
                <li key={item.id} className={styles.padded}>
                  <div className={styles.form}>
                    <div>
                      <strong>{item.title}</strong>
                      <p className={styles.hint}>
                        {dayLabel(item.startTime)} · {item.location}
                      </p>
                    </div>
                    <div className={styles.actions}>
                      {entry && <Status value={entry.status} />}
                      {entry ? (
                        entry.status !== 'present' && (
                          <button
                            type="button"
                            className={styles.secondary}
                            onClick={() =>
                              void edit(
                                (current) =>
                                  cancelRegistration(current, member.id, item.id, item.maxParticipants),
                                'Đã hủy đăng ký.'
                              )
                            }
                          >
                            Hủy đăng ký
                          </button>
                        )
                      ) : (
                        <button
                          type="button"
                          disabled={!available}
                          className={styles.secondary}
                          onClick={() =>
                            void edit(
                              (current) => registerEvent(current, member.id, item.id, item.maxParticipants),
                              'Đã ghi nhận đăng ký.'
                            )
                          }
                        >
                          Đăng ký tham gia
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>
        <Section title="Điểm danh sự kiện">
          <div className={styles.padded}>
            <form
              className={styles.form}
              onSubmit={(event) => {
                event.preventDefault();
                const entered = textField(new FormData(event.currentTarget), 'code');
                void edit((current) => checkInMember(current, member.id, entered), 'Điểm danh thành công.');
              }}
            >
              <Field label="Mã điểm danh">
                <input name="code" defaultValue={code} autoComplete="off" required />
              </Field>
              <button className={styles.primary}>Xác nhận điểm danh</button>
              <p className={styles.hint}>Quét QR tại sự kiện hoặc nhập mã từ ban tổ chức.</p>
              {feedback}
            </form>
          </div>
        </Section>
      </div>
      <div className={styles.columns}>
        <Section title="Cuộc thi" side={<Go href="/cuoc-thi">Xem cuộc thi</Go>}>
          <ul className={styles.list}>
            {contests.map((item) => (
              <li key={item.id} className={styles.row}>
                <span>
                  <strong>{item.title}</strong>
                  <small>
                    {memberContestAttempts(state, member.id, item.id).some((row) => row.submittedAt !== undefined)
                      ? 'Đã nộp bài'
                      : `Đến ${dayLabel(item.end || item.date)}`}
                  </small>
                </span>
                <button className={styles.secondary} type="button" onClick={() => setContest(item.id)}>
                  {memberContestAttempts(state, member.id, item.id).length > 0
                    ? 'Mở lượt thi'
                    : 'Mở cuộc thi'}
                </button>
              </li>
            ))}
          </ul>
          {activeContest && !chosen && ONLINE_CONTESTS.some((item) => item.id === activeContest) && (
            <div className={styles.padded}>
              {isPublicationHidden(state, activeContest) && !previousCatalogContests.some((item) => item.id === activeContest) ? <p>Cuộc thi đã gỡ công bố.</p>
                : <Go href={`/cuoc-thi?contest=${encodeURIComponent(activeContest)}`}>Mở phòng thi công khai</Go>}
            </div>
          )}
          {chosen && <MemberContest key={chosen.id} state={state} member={member} contest={chosen} />}
          <ul className={styles.list}>
            {previousCatalogContests.map((item) => (
              <li key={item.id}>
                <Link className={styles.rowLink} href={`/cuoc-thi?contest=${encodeURIComponent(item.id)}`}>
                  <span>
                    <strong>{item.title}</strong>
                    <small>{attempts[item.id] ? `Điểm cao nhất · ${attempts[item.id].bestScore}%` : 'Đang làm bài'}</small>
                  </span>
                  <Status value={attempts[item.id] ? 'done' : 'working'} />
                </Link>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Giấy chứng nhận">
          {certificates.length ? (
            <ul className={styles.list}>
              {certificates.map((item) => (
                <li key={item.id}>
                  <Link href={`/tra-cuu-gcn?q=${encodeURIComponent(item.certCode)}`} className={styles.rowLink}>
                    <span>
                      <strong>{item.eventTitle}</strong>
                      <small className={styles.serifNum}>
                        {item.certCode} · {item.decisionNumber}
                      </small>
                    </span>
                    <FileCheck2 size={16} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>GCN sẽ xuất hiện sau khi có quyết định công nhận.</Empty>
          )}
        </Section>
      </div>
    </div>
  );
}

function MemberDesk({ state, member }: { state: OperationsState; member: Member }) {
  const search = useSearchParams();
  const router = useRouter();
  const code = search.get('checkin') || '';
  const contestId = search.get('contest') || undefined;
  const section =
    search.get('section') ||
    (search.get('tab') === 'activities' || code || contestId ? 'activities' : 'profile');
  const current = TABS.find((tab) => tab.id === section) || TABS[0];
  return (
    <div className={styles.app}>
      <AppHeader
        type="member"
        account={member.name}
        accountCode={member.studentId}
        onLogout={() => {
          signOutMember();
          router.replace('/portal');
        }}
      />
      <main className={styles.memberMain} id="main-content" tabIndex={-1}>
        <div className={styles.pageHeading}>
          <h1>Hồ sơ Hội viên</h1>
          <div className={styles.crimsonRule} />
          <p>
            {member.name} · <span className={styles.serifNum}>{member.studentId}</span>
          </p>
        </div>
        <nav className={styles.tabs} aria-label="Điều hướng Hồ sơ Hội viên">
          {TABS.map((tab) => (
            <Link
              key={tab.id}
              aria-current={tab.id === current.id ? 'page' : undefined}
              href={tab.id === 'profile' ? '/portal' : `/portal?section=${tab.id}`}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
        {current.id === 'profile' && <Profile state={state} member={member} />}
        {current.id === 'units' && <Memberships state={state} member={member} />}
        {current.id === 'activities' && (
          <Activities
            key={`${code}:${contestId}`}
            state={state}
            member={member}
            code={code}
            contestId={contestId}
          />
        )}
        {current.id === 'applications' && <Applications state={state} member={member} />}
      </main>
      <AppFooter />
    </div>
  );
}

export function MemberPortal() {
  const state = useOperations();
  const member = useMember();
  const ready = usePreviewEntry();
  if (previewEnabled && !ready) return <AppLoading type="member" />;
  if (!member) return <LoginRedirect type="member" />;
  return <MemberDesk key={member.id} state={state} member={member} />;
}
