'use client';

import { messageReviews } from '@/lib/operations/member-messages';
import { MessageReview } from './member-messages';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, ChevronRight, QrCode } from 'lucide-react';
import { DeterministicQrCode } from '@/components/shared/deterministic-qr';
import { documentAuthorities } from '@/lib/operations/document-authorities';
import { RichContent } from '@/components/shared/rich-content';
import { saveOperationsChange } from '@/lib/operations/store';
import { officeHref, PUBLIC_LINKS } from '@/lib/operations/public-links';
import {
  AREAS,
  AREA_IDS,
  CONTENT_AREA,
  CONTENT_LABELS,
  DOSSIER_LABELS,
  contentHistory,
  contentStatusLabel,
  dayLabel,
  isPublicationHidden,
  ticketStatusLabel,
} from '@/lib/operations/model';
import type { Account, Content, Dossier, OperationsState } from '@/lib/operations/model';
import {
  addContentWorkInformation,
  canApprove,
  canOperate,
  canOpenCheckin,
  openEventCheckin,
  requestEventCertificate,
  canSeeDossier,
  contentActions,
  dossierActions,
  dossierArea,
  seesTicket,
  transitionContent,
  transitionDossier,
} from '@/lib/operations/workflows';
import { OfficeForm, ResponseFields,
  DetailHeader,
  Empty,
  Feedback,
  Field,
  FileLinks,
  Go,
  History,
  Modal,
  MobileEmptyGroups,
  Section,
  Status,
  WorkCard,
  dialogActionTone,
  orderDialogActions,
  readAttachments,
  styles,
  textField,
  useChange,
} from './ui';

import { TicketDetail } from './workspace-requests';

export { officeHref } from '@/lib/operations/public-links';

export function ReviewActions({
  actions,
  change,
  information,
}: {
  actions: string[];
  change: (action: string, note: string) => Promise<boolean>;
  information?: { expanded: boolean; toggle: (pointer: boolean) => void };
}) {
  const [pending, setPending] = useState<{ action: string; pointer: boolean }>();
  const [saving, setSaving] = useState(false);
  const validPending = pending && actions.includes(pending.action) ? pending.action : '';
  if (!actions.length && !information) return null;
  const buttons = information ? [...actions, 'Gửi thêm thông tin'] : actions;
  async function submit(action: string, note = '') {
    setSaving(true);
    if (await change(action, note)) setPending(undefined);
    setSaving(false);
  }
  return (
    <div className={styles.form}>
      <div className={styles.dialogActions}>
        {orderDialogActions(buttons).map((action) => (
          <button
            key={action}
            type="button"
            disabled={saving}
            className={styles.secondary}
            data-tone={dialogActionTone(action)}
            aria-expanded={action === 'Gửi thêm thông tin' ? information?.expanded
              : ['Trả bổ sung', 'Từ chối', 'Ghi nhận ban hành', 'Gửi lại yêu cầu'].includes(action) ? validPending === action : undefined}
            onClick={(event) => {
              if (action === 'Gửi thêm thông tin') information?.toggle(event.detail > 0);
              else if (['Trả bổ sung', 'Từ chối', 'Ghi nhận ban hành', 'Gửi lại yêu cầu'].includes(action))
                setPending({ action, pointer: event.detail > 0 });
              else void submit(action);
            }}
          >
            {action}
          </button>
        ))}
      </div>
      {validPending && (
        <OfficeForm
          className={styles.form}
          key={validPending}
          data-motion={pending?.pointer ? 'pointer' : undefined}
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            void submit(validPending, textField(data, 'note'));
          }}
        >
          {validPending === 'Ghi nhận ban hành' ? (
            <Field label="Số quyết định đã ký">
              <input name="note" placeholder="Ví dụ 42/QĐ-HSV" required />
            </Field>
          ) : (
            <Field label="Nội dung phản hồi"><textarea name="note" required /></Field>
          )}
          <div className={styles.dialogActions}>
            <button className={styles.primary} data-tone={dialogActionTone(validPending)} disabled={saving}>
              Xác nhận
            </button>
            <button className={styles.secondary} data-tone="danger" type="button" onClick={() => setPending(undefined)}>
              Hủy
            </button>
          </div>
        </OfficeForm>
      )}
    </div>
  );
}

export function ContentDetail({
  account,
  state,
  item,
  change,
  workActions,
}: {
  account: Account;
  state: OperationsState;
  item: Content;
  workActions?: boolean;
  change?: (action: string, note: string) => Promise<boolean>;
}) {
  const { edit, run, feedback } = useChange();
  const [addingInformation, setAddingInformation] = useState<'pointer' | 'keyboard'>();
  const [savingInformation, setSavingInformation] = useState(false);

  async function addInformation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSavingInformation(true);
    const ok = await run(async (uploads) => {
      const files = await readAttachments(data, uploads);
      await saveOperationsChange((current) => addContentWorkInformation(current, account, item.id, textField(data, 'note'), files));
    }, 'Đã gửi thông tin bổ sung.');
    setSavingInformation(false);
    if (ok) setAddingInformation(undefined);
  }

  const authorities = item.kind === 'document' ? documentAuthorities(item) : undefined;

  return (
    <div className={`${styles.padded} ${styles.stack} ${styles.detail}`}>
      <div>
        <DetailHeader title={item.title} status={item.status} label={contentStatusLabel(state, item)} />
        <p>{item.description}</p>
        <p className={styles.hint}>
          <span className="eiu-serif-date">
            {dayLabel(item.date)}
            {item.end ? ` – ${dayLabel(item.end)}` : ''}
          </span>
          {item.location ? ` · ${item.location}` : ''}
        </p>
        {authorities && (
          <>
            <p>
              {item.direction === 'in' ? 'Văn bản đến' : 'Văn bản đi'}
              {item.number && <> · <span className="eiu-serif-code">{item.number}</span></>}
            </p>
            <p><strong>Cơ quan ban hành</strong> · {authorities.issuingBody || 'Chưa xác định'}</p>
            <p><strong>Cơ quan tham mưu</strong> · {authorities.advisingBody || 'Chưa ghi nhận'}</p>
          </>
        )}
        {item.hsvPoints ? <p>+{item.hsvPoints} HSVPoint</p> : null}
        {item.kind === 'event' && item.volunteerApproval && <p>Căn cứ công nhận ngày tình nguyện · {item.volunteerApproval} · {item.volunteerDays} ngày</p>}
        <FileLinks files={item.attachments} legacy={item.attachment} />
        {item.quiz && (
          <p>
            <strong>Câu hỏi mẫu</strong> · {item.quiz.question}
          </p>
        )}
      </div>
      {(item.kind === 'news' || item.kind === 'event') && (
        <details className={styles.previewBox} open={item.kind === 'news'}>
          <summary>Xem trước hiển thị cổng công khai</summary>
          <div className={styles.previewCard}>
            <div className={`${styles.previewHero} eiu-arch-pattern`}>
              <div>
                <span className={styles.previewTag}>
                  {item.kind === 'news' ? 'Tin tức sinh viên' : 'Sự kiện phong trào'}
                </span>
                <div className="text-xs text-[var(--eiu-sand)] mt-1">
                  <span className="eiu-serif-date">
                    {dayLabel(item.date)}
                  </span>
                  {item.location ? ` · ${item.location}` : ''}
                </div>
              </div>
              <Image src="/images/hsv-logo.png" width={28} height={28} alt="Hội Sinh viên EIU" />
            </div>
            <div className={styles.previewBody}>
              <h4>{item.title}</h4>
              {item.blocks?.length || (item.editorMode === 'advanced' && item.contentHtml) ? (
                <RichContent blocks={item.blocks} html={item.editorMode === 'advanced' ? item.contentHtml : undefined} />
              ) : <p>{item.description}</p>}
              <div className={styles.previewMeta}>
                <span className={item.kind === 'news' ? 'eiu-serif-text' : 'eiu-serif-number'}>
                  {item.hsvPoints ? `+${item.hsvPoints} HSVPoint · ` : ''}
                  {item.kind === 'news' ? 'Ban Tuyên giáo – Phong trào' : `Chỉ tiêu: ${item.capacity || 50} sinh viên`}
                </span>
                <span className="eiu-serif-text font-bold text-[var(--eiu-navy-primary)]">
                  {item.kind === 'news' ? 'Đọc tiếp' : 'Đăng ký tham gia'}
                </span>
              </div>
            </div>
          </div>
        </details>
      )}
      {item.kind !== 'document' && ['draft', 'returned'].includes(item.status) && canOperate(account, CONTENT_AREA[item.kind]) && (
        <Link className={styles.inlineLink} href={`/workspace/editor?kind=${item.kind}&id=${encodeURIComponent(item.id)}`}>
          Mở trình biên soạn <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      )}
      <ReviewActions
        actions={contentActions(state, account, item)}
        information={workActions ? {
          expanded: Boolean(addingInformation),
          toggle: (pointer) => setAddingInformation(addingInformation ? undefined : pointer ? 'pointer' : 'keyboard'),
        } : undefined}
        change={change ?? ((action, note) =>
          edit((current) => transitionContent(current, account, item.id, action, note), 'Đã cập nhật nội dung.')
        )}
      />
      {workActions && addingInformation && <OfficeForm className={styles.form} data-motion={addingInformation} onSubmit={addInformation}>
        <ResponseFields />
        <div className={styles.dialogActions}>
          <button className={styles.primary} disabled={savingInformation}>Gửi thông tin</button>
          <button type="button" className={styles.secondary} data-tone="danger" onClick={() => setAddingInformation(undefined)}>Hủy</button>
        </div>
      </OfficeForm>}
      {feedback}
      {item.status === 'published' && !isPublicationHidden(state, item.id) && (
        <Link className={styles.inlineLink} href={PUBLIC_LINKS[item.kind](item.id)}>
          Xem trên cổng công khai <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      )}
      <History entries={[...contentHistory(item), ...(state.publicationHistory?.[item.id] ?? [])]} expanded={Boolean(item.workUpdates?.length)} />
    </div>
  );
}

export function Attendance({
  account,
  state,
  event,
  navigate,
}: {
  account: Account;
  state: OperationsState;
  event: Content;
  navigate: (section: string, id?: string) => void;
}) {
  const { edit, feedback } = useChange();
  const session = state.checkins.find((row) => row.eventId === event.id);
  const { registrations, members, present, waiting } = useMemo(() => {
    const members = new Map(state.members.map(row => [row.id, row]));
    const registrations = state.registrations.filter(row => row.eventId === event.id);
    registrations.sort((a, b) => (members.get(a.memberId)?.studentId ?? '').localeCompare(members.get(b.memberId)?.studentId ?? ''));
    const present = registrations.filter(row => row.status === 'present');
    const waiting = registrations.filter(row => row.status === 'waiting').length;
    return { registrations, members, present, waiting };
  }, [state.members, state.registrations, event.id]);
  const existing = state.dossiers.find((row) => row.eventId === event.id && row.kind === 'certificate');
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!session || session.closed) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(0, session.until - Date.now()));
    return () => window.clearTimeout(timer);
  }, [session]);
  const active = session && !session.closed && session.until > now;
  const checkinPath = active ? `/portal?section=activities&checkin=${session.code}` : '';
  const checkinUrl =
    checkinPath && typeof window !== 'undefined'
      ? new URL(checkinPath, window.location.origin).href
      : checkinPath;

  function open() {
    void edit((current) => openEventCheckin(current, account, event.id), 'Đã mở phiên điểm danh 15 phút.');
  }

  async function certificate() {
    const id = crypto.randomUUID();
    const success = await edit((current) => requestEventCertificate(current, account, event.id, id));
    if (success) navigate('certificates', id);
  }

  return (
    <Section title="Điểm danh và đề nghị cấp GCN" side={<QrCode size={20} aria-hidden="true" />}>
      <div className={`${styles.padded} ${styles.stack}`}>
        <div className={styles.actions}>
          <button className={styles.primary} type="button" onClick={open} disabled={!canOpenCheckin(state, account, event.id)}>
            {active ? 'Đổi mã QR' : 'Mở phiên QR'}
          </button>
          {active && (
            <button
              className={styles.secondary}
              type="button"
              onClick={() =>
                void edit(
                  (current) => ({
                    ...current,
                    checkins: current.checkins.map((row) =>
                      row.eventId === event.id ? { ...row, closed: true } : row
                    ),
                  }),
                  'Đã đóng phiên điểm danh.'
                )
              }
            >
              Đóng phiên
            </button>
          )}
        </div>
        {active && (
          <div className={styles.qr}>
            <DeterministicQrCode value={checkinUrl} size={108} label="QR điểm danh sự kiện" />
            <div>
              <p className={styles.hint}>
                Hết hạn lúc{' '}
                {new Date(session.until).toLocaleTimeString('vi-VN', {
                  timeZone: 'Asia/Ho_Chi_Minh',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>
        )}
        <p>
          {present.length} đã điểm danh · {registrations.length - waiting - present.length}{' '}
          đã đăng ký · {waiting} trong danh sách chờ
        </p>
        {registrations.length > 0 && (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>MSSV</th>
                  <th>Hội viên</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {registrations.map((row) => {
                    const member = members.get(row.memberId);
                    return (
                      <tr key={row.memberId}>
                        <td><span className="eiu-serif-number">{member?.studentId}</span></td>
                        <td>{member?.name}</td>
                        <td>
                          <Status value={row.status} />
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
        {existing ? (
          <Go href={officeHref('certificates', existing.id)}>Xem đề nghị cấp GCN</Go>
        ) : (
          <button
            type="button"
            className={styles.primary}
            disabled={!present.length || Boolean(active)}
            onClick={() => void certificate()}
          >
            Gửi đề nghị cấp GCN
          </button>
        )}
        {active && <p className={styles.hint}>Đóng phiên để chốt danh sách trước khi gửi đề nghị.</p>}
        {feedback}
      </div>
    </Section>
  );
}

function DossierDetail({
  state,
  account,
  item,
  change,
}: {
  state: OperationsState;
  account: Account;
  item: Dossier;
  change: (action: string, note: string) => Promise<boolean>;
}) {
  const recipients = item.certificates?.map((row) => ({ id: row.memberId, name: row.fullName, studentId: row.studentId, email: row.email }))
    ?? state.members.filter((member) => item.recipients?.includes(member.id))
      .sort((a, b) => a.studentId.localeCompare(b.studentId));
  return (
    <div className={`${styles.padded} ${styles.stack} ${styles.detail}`}>
      <div>
        <DetailHeader title={item.title} status={item.status} />
        <p>{item.description}</p>
        <p className={styles.hint}>
          {DOSSIER_LABELS[item.kind]}
          {item.unitId && ` · ${state.units.find((row) => row.id === item.unitId)?.name || item.unitId}`}
        </p>
        <FileLinks files={item.attachments} legacy={item.evidence} />
      </div>
      {recipients.length > 0 && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>STT</th>
                <th>MSSV</th>
                <th>Họ và tên</th>
                <th>Email EIU</th>
              </tr>
            </thead>
            <tbody>
              {recipients.map((member, index) => (
                <tr key={member.id}>
                  <td><span className="eiu-serif-number">{index + 1}</span></td>
                  <td><span className="eiu-serif-number">{member.studentId}</span></td>
                  <td>{member.name}</td>
                  <td>{member.email}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {item.decision && (
        <p>
          <strong>Quyết định</strong> · {item.decision}
          {item.council && (
            <>
              <br />
              <strong>Kết quả Hội đồng</strong> · {item.council}
            </>
          )}
        </p>
      )}
      <ReviewActions
        actions={dossierActions(state, account, item)}
        change={change}
      />
      <History entries={item.history} />
    </div>
  );
}

export function CertificatesPanel({ state, account, id }: {
  state: OperationsState; account: Account; id?: string;
}) {
  const { edit, feedback } = useChange();
  const records = state.dossiers.filter((item) => canSeeDossier(state, account, item));
  const selected = id ? records.find((item) => item.id === id) : records[0];
  return <div className={styles.columns}>
    <Section title="Đề nghị cấp giấy chứng nhận">
      {records.length ? <ul className={styles.list}>{records.map((item) => <li key={item.id}>
        <Link href={officeHref('certificates', item.id)} className={styles.rowLink} aria-current={selected?.id === item.id ? 'page' : undefined}>
          <strong>{item.title}</strong><Status value={item.status} />
        </Link>
      </li>)}</ul> : <Empty>Chưa có đề nghị cấp giấy chứng nhận.</Empty>}
    </Section>
    <Section title="Chi tiết đề nghị">{feedback}
      {selected ? <DossierDetail key={selected.id} state={state} account={account} item={selected}
        change={(action, note) => edit((current) => transitionDossier(current, account, selected.id, action, note))} />
        : <Empty>Chọn đề nghị thuộc phạm vi xử lý.</Empty>}
    </Section>
  </div>;
}

export function ApprovalPanel({
  state,
  account,
  id,
}: {
  state: OperationsState;
  account: Account;
  id?: string;
}) {
  const { edit, feedback, clearFeedback } = useChange();
  const [modalId, setModalId] = useState<string | null>(id || null);
  const [result, setResult] = useState<{ message: string; pointer: boolean }>();
  const pointerAction = useRef(false);
  const consultationPointer = useRef(false);
  const currentReview = useRef(modalId);
  const resultRef = useRef<HTMLDivElement>(null);

  const content = state.content.filter(
    (item) => item.status === 'review' && canApprove(account, CONTENT_AREA[item.kind], state)
  );
  const dossiers = state.dossiers.filter((item) => item.kind === 'certificate').filter(
    (item) =>
      (item.status === 'approval' && canApprove(account, dossierArea(item), state)) ||
      (item.status === 'issuing' && account.id === 'ct')
  );

  const consultations = state.tickets.filter((item) => item.kind === 'consultation'
    && item.owner !== account.id && seesTicket(account, item));

  const pendingMessages = messageReviews(state, account);
  const activeMessage = pendingMessages.find(item => item.id === modalId);
  const areaColumns = AREA_IDS.map((area) => ({
    area, label: AREAS[area], messages: area === 'tg_tgpt' ? pendingMessages : [],
    areaContent: content.filter((item) => CONTENT_AREA[item.kind] === area),
    areaDossiers: dossiers.filter((item) => dossierArea(item) === area),
    areaConsultations: consultations.filter((item) => item.consultation?.area === area
      && (item.status === 'new' || item.status === 'working' || item.status === 'returned')),
    emptyMessage: canApprove(account, area, state)
      ? 'Chưa có hồ sơ chờ duyệt.' : 'Chưa phân công duyệt mảng này.',
  }));
  const activeContent = modalId ? content.find((item) => item.id === modalId) : undefined;
  const selectedDossier =
    !activeContent && modalId ? dossiers.find((item) => item.id === modalId) : undefined;
  const activeConsultation = consultations.find((item) => item.id === modalId);
  const modalOpen = Boolean(activeMessage || activeContent || selectedDossier || activeConsultation);

  useLayoutEffect(() => {
    // The dialog restores focus on unmount. Focus the result once its text is in the DOM.
    if (result && !modalOpen) resultRef.current?.focus();
  }, [result, modalOpen]);

  function selectReview(next: string | null) {
    currentReview.current = next;
    pointerAction.current = false;
    consultationPointer.current = false;
    clearFeedback();
    setResult(undefined);
    setModalId(next);
  }

  function finishReview(message = '', pointer = false) {
    if (currentReview.current !== modalId) return;
    currentReview.current = null;
    setModalId(null);
    if (message) setResult({ message, pointer });
  }

  async function saveReview(change: Parameters<typeof edit>[0], message: string) {
    // Capture the confirming action before the write, not the click that opened the review.
    const pointer = pointerAction.current;
    const ok = await edit(change, '');
    if (ok) finishReview(message, pointer);
    return ok;
  }

  return (
    <div
      className={styles.stack}
      onClickCapture={(event) => {
        pointerAction.current = event.detail > 0 && event.target instanceof Element &&
          Boolean(event.target.closest('dialog button'));
      }}
      onKeyDownCapture={() => { pointerAction.current = false; }}
      onSubmitCapture={() => {
        if (activeConsultation) consultationPointer.current = pointerAction.current;
      }}
    >
      <div ref={resultRef} tabIndex={-1} className={`${styles.approvalResult} empty:hidden`}
        data-motion={result?.pointer ? 'pointer' : undefined}>
        {!modalOpen && <>{feedback}<Feedback message={result?.message} /></>}
      </div>
      <div className={styles.kanban4} aria-label="Bảng phê duyệt theo 4 mảng">
        {areaColumns.map(({ area, label, areaContent, areaDossiers, areaConsultations, messages, emptyMessage }) => {
          const empty = !messages.length && !areaContent.length && !areaDossiers.length && !areaConsultations.length;
          return (
            <section key={area} className={styles.kanbanCol} data-empty-group={empty || undefined} aria-label={label}>
              <div className={styles.kanbanColHead}>
                <h2>{label}</h2>
              </div>
              <div className={styles.kanbanList}>
                {empty ? (
                  <Empty>{emptyMessage}</Empty>
                ) : (
                  <>
                    {messages.map(item => (
                      <WorkCard key={item.id} title={item.title} meta="Thông báo nhanh"
                        badge={item.memberIds.length + ' người nhận'} onOpen={() => selectReview(item.id)} />
                    ))}
                    {areaConsultations.map((item) => (
                      <WorkCard key={item.id} title={item.title} meta="Trình xin ý kiến Thường trực"
                        badge={ticketStatusLabel(item)} onOpen={() => selectReview(item.id)} />
                    ))}
                    {areaContent.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`${styles.kanbanCard} text-left cursor-pointer`}
                        onClick={() => selectReview(item.id)}
                      >
                        <span className={styles.kanbanCardTitle}>{item.title}</span>
                        <div className={styles.kanbanCardMeta}>
                          {CONTENT_LABELS[item.kind]} · <span className="eiu-serif-date">{dayLabel(item.date)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <Status value={item.status} />
                          <ChevronRight size={15} className="text-[var(--hsv-blue)]" aria-hidden="true" />
                        </div>
                      </button>
                    ))}
                    {areaDossiers.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`${styles.kanbanCard} text-left cursor-pointer`}
                        onClick={() => selectReview(item.id)}
                      >
                        <span className={styles.kanbanCardTitle}>{item.title}</span>
                        <div className={styles.kanbanCardMeta}>{DOSSIER_LABELS[item.kind]}</div>
                        <div className="flex items-center justify-between gap-2">
                          <Status value={item.status} />
                          <ChevronRight size={15} className="text-[var(--hsv-blue)]" aria-hidden="true" />
                        </div>
                      </button>
                    ))}
                  </>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <MobileEmptyGroups groups={areaColumns.filter((col) => !col.messages.length && !col.areaContent.length && !col.areaDossiers.length && !col.areaConsultations.length)
        .map((col) => ({ label: col.label, reason: col.emptyMessage }))} />

      <Modal
        open={modalOpen}
        wide
        title="Chi tiết phê duyệt"
        onClose={() => selectReview(null)}
      >
        {modalOpen && feedback}
        {activeMessage ? (
          <MessageReview item={activeMessage} account={account} state={state} onDone={() => finishReview()} />
        ) : activeConsultation ? (
          <TicketDetail key={activeConsultation.id} account={account} state={state} item={activeConsultation} view="receiver"
            onResponse={(action) => {
              if (action === 'Phản hồi ý kiến Chủ tịch') {
                finishReview('Đã gửi ý kiến về người phụ trách phiếu.', consultationPointer.current);
              }
              if (action === 'Chuyển quyền phê duyệt cho Chủ tịch') {
                finishReview('Đã chuyển quyền xử lý phiếu này cho Chủ tịch.', consultationPointer.current);
              }
            }} />
        ) : activeContent ? (
          <ContentDetail
            key={activeContent.id}
            state={state}
            account={account}
            item={activeContent}
            change={(action, note) => saveReview(
              (current) => transitionContent(current, account, activeContent.id, action, note),
              `Đã ${action.toLowerCase()} “${activeContent.title}”.`
            )}
          />
        ) : selectedDossier ? (
          <DossierDetail
            key={selectedDossier.id}
            state={state}
            account={account}
            item={selectedDossier}
            change={(action, note) =>
              saveReview(
                (current) => transitionDossier(current, account, selectedDossier.id, action, note),
                'Đã cập nhật hồ sơ.'
              )
            }
          />
        ) : (
          <Empty>Tác vụ chưa có hoặc đã được tài khoản khác xử lý.</Empty>
        )}
      </Modal>
    </div>
  );
}
