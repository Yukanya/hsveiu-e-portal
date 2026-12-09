'use client';

import { FieldErrors } from '@/lib/operations/field-errors';

import { useId, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ChevronRight, Plus, Settings } from 'lucide-react';
import {
  AREAS,
  AREA_IDS,
  LEADERSHIP_ACCOUNTS,
  MEETING_ROOMS,
  isFacilityTicket,
  ticketStatusLabel,
  TICKET_DESTINATION,
  VICE_CHAIRS,
  VICE_IDS,
  dayLabel,
  localDay,
  unitMemberRole,
} from '@/lib/operations/model';
import type { Account, MeetingRoom, OperationsState, Ticket, TicketKind } from '@/lib/operations/model';
import { changeOperations } from '@/lib/operations/store';
import {
  canAddTicketInformation,
  createHistory,
  enrollmentOpen,
  handlesTicket,
  roomBookingsOverlap,
  submitConsultation,
  ticketActions,
  transitionTicket,
  updateGrant,
  availableLoanQuantity,
  validateFacilityTicket,
  validateTicketRecipient,
} from '@/lib/operations/workflows';
import { OfficeForm, RequiredMark, ResponseFields,
  AttachmentField,
  DetailAttributes,
  DetailHeader,
  Empty,
  Field,
  FileLinks,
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
import { officeHref } from '@/lib/operations/public-links';

type TargetSelection = 'ct' | 'pcttt' | 'pct_tbkt' | 'vphsv' | 'tg_tgpt' | 'pt_tgpt' | 'tcxdh' | 'unit';

const FIVE_COLUMNS: Array<{
  key: 'vphsv' | 'tg_tgpt' | 'pt_tgpt' | 'tcxdh' | 'unit';
  title: string;
}> = [
  { key: 'vphsv', title: 'Tổ Văn phòng' },
  { key: 'tg_tgpt', title: AREAS.tg_tgpt },
  { key: 'pt_tgpt', title: AREAS.pt_tgpt },
  { key: 'tcxdh', title: 'Ban Tổ chức và Xây dựng Hội' },
  { key: 'unit', title: 'Cơ sở Hội' },
];

function ticketColumnGroup(ticket: Ticket): 'leadership' | 'vphsv' | 'tg_tgpt' | 'pt_tgpt' | 'tcxdh' | 'unit' {
  if (ticket.targetGroup) return ticket.targetGroup;
  if (ticket.targetAccountId && ['ct', 'pcttt', 'pct_tbkt'].includes(ticket.targetAccountId))
    return 'leadership';
  if (
    ticket.targetAccountId &&
    ['vphsv', 'tg_tgpt', 'pt_tgpt', 'tcxdh'].includes(ticket.targetAccountId)
  )
    return ticket.targetAccountId as 'vphsv' | 'tg_tgpt' | 'pt_tgpt' | 'tcxdh';
  if (ticket.targetAccountId) return 'unit';
  const dest = TICKET_DESTINATION[ticket.kind];
  if (dest === 'pct_tbkt') return 'leadership';
  return dest;
}

export function TicketForm({
  account, state, preferred = 'office', onDone,
}: {
  account: Account;
  state: OperationsState;
  preferred?: TicketKind;
  onDone: (id: string) => void;
}) {
  const unitAccounts = state.accounts.filter((row) => row.id !== account.id
    && state.units.some((unit) => unit.id === row.unitId && !unit.archived));
  const orgKind = preferred === 'membership' || preferred === 'transfer' ? preferred : 'organization';
  const desiredTarget = preferred === 'creative' || preferred === 'event' || preferred === 'membership' || preferred === 'transfer' || preferred === 'organization'
    ? TICKET_DESTINATION[preferred] : 'vphsv';
  const [target, setTarget] = useState<TargetSelection | null>(desiredTarget === account.id ? null : desiredTarget);
  const [targetError, setTargetError] = useState(false);
  const targetErrorId = useId();
  const assignedUnit = orgKind === 'membership' ? state.units.find((unit) => unit.id === account.unitId && !unit.archived) : undefined;
  const [saving, setSaving] = useState(false);
  const { run, feedback } = useChange();
  const targetGroups: Array<{ label: string; choices: { id: TargetSelection; label: string }[] }> = [
    { label: 'Các ban chuyên môn', choices: AREA_IDS.map((id) => ({ id, label: AREAS[id] })) },
    { label: 'Chi hội, CLB, Đội, Nhóm', choices: unitAccounts.length ? [{ id: 'unit', label: 'Cơ sở Hội' }] : [] },
  ];
  if (!account.unitId) targetGroups.push({ label: 'Thường trực Hội', choices: [
    { id: 'ct', label: LEADERSHIP_ACCOUNTS.ct },
    { id: 'pcttt', label: LEADERSHIP_ACCOUNTS.pcttt },
    { id: 'pct_tbkt', label: LEADERSHIP_ACCOUNTS.pct_tbkt },
  ] });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const id = crypto.randomUUID();
    setSaving(true);
    const ok = await run(async () => {
      const title = textField(data, 'title');
      const description = textField(data, 'description');
      if (!title || !description) throw new Error('Nhập tiêu đề và nội dung yêu cầu.');
      if (!target) throw new Error('Chọn đơn vị tiếp nhận.');
      const targetAccountId = target === 'unit' ? textField(data, 'targetUnitAccount') : target;
      const kind = target === 'tg_tgpt' ? 'creative' : target === 'pt_tgpt' ? 'event' : target === 'tcxdh' ? orgKind : 'office';
      const attachments = await readAttachments(data);
      const membership = kind === 'membership' || kind === 'transfer';
      const unitId = kind === 'membership' && assignedUnit ? assignedUnit.id : textField(data, 'unit');
      const memberId = textField(data, 'member');
      changeOperations((current) => {
        validateTicketRecipient(current, account, kind, targetAccountId);
        if (target === 'unit' && !current.accounts.some((row) => row.id === targetAccountId && row.unitId)) {
          throw new FieldErrors({ targetUnitAccount: 'Chọn Cơ sở Hội tiếp nhận.' });
        }
        if (membership && current.memberships.some((row) => row.unitId === unitId && row.memberId === memberId)) {
          throw new FieldErrors({ member: 'Hội viên đã thuộc đơn vị này.' });
        }
        if (membership && (!current.members.some((row) => row.id === memberId)
          || !current.units.some((row) => row.id === unitId && !row.archived && (kind !== 'transfer' || row.kind === 'branch')))) {
          throw new Error('Chọn đúng hội viên và đơn vị tiếp nhận.');
        }
        const targetGroup = target === 'ct' || target === 'pcttt' || target === 'pct_tbkt' ? 'leadership' : target;
        const item: Ticket = {
          id, kind, owner: account.id, targetAccountId, targetGroup, title, description, attachments,
          dueDate: textField(data, 'dueDate') || undefined,
          status: 'new',
          history: createHistory(account.id, 'Gửi yêu cầu'),
          unitId: unitId || undefined,
          memberId: memberId || undefined,
        };
        return { ...current, tickets: [item, ...current.tickets] };
      });
    }, 'Đã gửi yêu cầu tới đơn vị tiếp nhận.', form);
    setSaving(false);
    if (ok) onDone(id);
  }

  return (
    <OfficeForm className={styles.form} onSubmit={submit} check={() => {
      setTargetError(!target);
      return Boolean(target);
    }}>
      <input type="hidden" name="recipient" value={target ?? ''} />
      <Field label="Tiêu đề yêu cầu"><input name="title" required maxLength={160} /></Field>
      <fieldset className={`${styles.field} ${targetError ? styles.fieldGroupError : ''}`} aria-describedby={targetError ? targetErrorId : undefined}>
        <legend>Đơn vị tiếp nhận<RequiredMark /></legend>
        {targetGroups.map(({ label, choices }) => {
          const available = choices.filter((choice) => choice.id !== account.id);
          return available.length > 0 && (
            <div key={label} className={styles.recipientGroup} role="group" aria-label={label}>
              <span>{label}</span>
              <div className={styles.unitPickerGrid}>
                {available.map((choice) => (
                  <button key={choice.id} type="button" className={styles.unitPickBtn}
                    aria-pressed={target === choice.id} onClick={() => { setTarget(choice.id); setTargetError(false); }}>
                    {choice.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
        {targetError && <p id={targetErrorId} className={styles.fieldError} role="alert">Chọn đơn vị tiếp nhận.</p>}
      </fieldset>

      {target === 'unit' && (
        <Field label="Chọn Cơ sở Hội">
          <select name="targetUnitAccount" required defaultValue="">
            <option value="">Chọn Chi hội, CLB, Đội hoặc Nhóm</option>
            {unitAccounts.map((acc) => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
          </select>
        </Field>
      )}

      {target === 'tcxdh' && (orgKind === 'membership' || orgKind === 'transfer') && (
        <div className={styles.formGrid}>
          <Field label="Hội viên">
            <select name="member" required>
              <option value="">Chọn hội viên</option>
              {state.members.map((row) => <option key={row.id} value={row.id}>{row.name} · {row.studentId}</option>)}
            </select>
          </Field>
          {assignedUnit ? (
            <div><strong>Đơn vị tiếp nhận hồ sơ</strong><p>{assignedUnit.name}</p></div>
          ) : (
            <Field label="Đơn vị tiếp nhận hồ sơ">
              <select name="unit" required>
                <option value="">Chọn đơn vị</option>
                {state.units.filter((row) => !row.archived && (orgKind !== 'transfer' || (row.kind === 'branch' && row.id !== account.unitId)))
                  .map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select>
            </Field>
          )}
        </div>
      )}

      <Field label="Mô tả nội dung"><textarea name="description" required maxLength={2000} rows={5} /></Field>
      <div className={styles.formGrid}>
        <Field label="Đề xuất hoàn thành"><input type="date" name="dueDate" min={localDay()} /></Field>
        <AttachmentField />
      </div>
      <button className={styles.primary} disabled={saving}>{saving ? 'Đang gửi…' : 'Gửi yêu cầu'}</button>
      {feedback}
    </OfficeForm>
  );
}

const NOTE_REQUIRED = ['Yêu cầu bổ sung', 'Từ chối', 'Yêu cầu lại', 'Gửi ý kiến', 'Phản hồi ý kiến Chủ tịch'];
const DIRECT_ACTIONS = ['Tiếp nhận', 'Xác nhận hoàn thành'];

function facilityDateTime(value: string) {
  return `${value.slice(11, 16)} ${dayLabel(value)}`;
}

export function TicketDetail({ account, state, item, view = 'sender', onDone, onResponse }: {
  account: Account;
  state: OperationsState;
  item: Ticket;
  view?: 'sender' | 'receiver';
  onDone?: (createdId: string) => void;
  onResponse?: (action: string) => void;
}) {
  const { run, feedback } = useChange();
  const [pending, setPending] = useState('');
  const [saving, setSaving] = useState(false);
  const [repeatLoan, setRepeatLoan] = useState(false);
  const unit = state.units.find((row) => row.id === item.unitId);
  const member = state.members.find((row) => row.id === item.memberId);
  const asset = state.assets.find((row) => row.id === item.assetId);
  const room = item.room && MEETING_ROOMS[item.room];
  const senderActions = ['Gửi bổ sung', 'Yêu cầu lại', 'Xác nhận hoàn thành'];
  const allowed = ticketActions(account, item)
    .filter((action) => view === 'sender' ? senderActions.includes(action) : !senderActions.includes(action));
  if (canAddTicketInformation(account, item) && !allowed.includes('Gửi bổ sung')) allowed.push('Gửi thêm thông tin');
  const validPending = allowed.includes(pending) ? pending : '';
  const reviewer = item.consultation?.assignedTo;
  const receiverName = item.consultation
    ? item.consultation.awaitingChair ? LEADERSHIP_ACCOUNTS.ct
      : reviewer ? LEADERSHIP_ACCOUNTS[reviewer]
        : item.consultation.reviewers.map((id) => LEADERSHIP_ACCOUNTS[id]).join(', ')
    : state.accounts.find((row) => row.id === (item.targetAccountId || TICKET_DESTINATION[item.kind]))?.name;
  const senderName = state.accounts.find((row) => row.id === item.owner)?.name ?? item.owner;
  const overlapping = view === 'receiver' && room && item.status !== 'approved'
    ? state.tickets.filter((row) => row.kind === 'room' && row.status === 'approved'
      && row.id !== item.id && roomBookingsOverlap(row, item))
    : [];

  async function respond(action: string, data?: FormData) {
    setSaving(true);
    const ok = await run(async () => {
      const note = data ? textField(data, 'note') : '';
      const attachments = data ? await readAttachments(data) : [];
      const commit = () => changeOperations((current) => transitionTicket(current, account, item.id, action, note, attachments));
      if (isFacilityTicket(item.kind) && navigator.locks) await navigator.locks.request('hsv-eiu-facilities', commit);
      else if (item.kind === 'consultation' && navigator.locks) await navigator.locks.request(`hsv-eiu-consultation:${item.id}`, commit);
      else commit();
    }, 'Đã ghi nhận phản hồi.');
    setSaving(false);
    if (ok) {
      setPending('');
      onResponse?.(action);
    }
  }

  return (
    <div className={`${styles.stack} ${styles.detail}`}>
      <DetailHeader title={item.title} status={item.status} label={ticketStatusLabel(item)} />
      <p className={styles.longNote}>{item.description}</p>
      <DetailAttributes>
        <div><dt>Đơn vị gửi</dt><dd>{senderName}</dd></div>
        {receiverName && <div><dt>Đơn vị tiếp nhận</dt><dd>{receiverName}</dd></div>}
        {item.dueDate && <div><dt>Hạn xử lý</dt><dd>{dayLabel(item.dueDate)}</dd></div>}
        {item.kind === 'loan' && <>
          <div><dt>Tài sản</dt><dd>{asset ? `${asset.code} · ${asset.name}` : item.otherAssetName || 'Chưa xác định'}</dd></div>
          <div><dt>Số lượng mượn</dt><dd>{item.quantity ?? 1}</dd></div>
          {item.date && <div><dt>Ngày mượn</dt><dd>{dayLabel(item.date)}</dd></div>}
          {item.end && <div><dt>Ngày trả</dt><dd>{dayLabel(item.end)}</dd></div>}
        </>}
        {room && <>
          <div><dt>Phòng</dt><dd>{room.name} – {item.room}</dd></div>
          <div><dt>Sức chứa</dt><dd>{room.capacity} người</dd></div>
          {item.roomStart && item.roomEnd ? <>
            <div><dt>Bắt đầu</dt><dd>{facilityDateTime(item.roomStart)}</dd></div>
            <div><dt>Kết thúc</dt><dd>{facilityDateTime(item.roomEnd)}</dd></div>
          </> : item.date && <div><dt>Thời gian sử dụng</dt><dd>{item.roomSession} · {dayLabel(item.date)}</dd></div>}
          {item.attendees && <div><dt>Số người dự kiến</dt><dd>{item.attendees}</dd></div>}
        </>}
        {member && <div><dt>Hội viên</dt><dd>{member.name} · {member.studentId}</dd></div>}
        {unit && <div><dt>Cơ sở Hội</dt><dd>{unit.name}</dd></div>}
      </DetailAttributes>
      {view === 'receiver' && item.kind === 'loan' && item.otherAssetName &&
        <p className={styles.hint}>Tài sản ngoài danh mục. Văn phòng kiểm tra số lượng thực tế trước khi duyệt.</p>}
      {view === 'receiver' && room && item.attendees && item.attendees > room.capacity &&
        <p className={styles.hint}>Số người dự kiến vượt sức chứa của phòng.</p>}
      {overlapping.length > 0 && <p className={styles.hint}>Kiểm tra lịch phòng với các phiếu đã duyệt · {overlapping.map((row) => row.title).join(', ')}.</p>}
      <FileLinks files={item.attachments} legacy={item.attachment} />

      {(allowed.length > 0 || (view === 'sender' && item.kind === 'loan' && item.status === 'done')) && (
        <div className={styles.dialogActions}>
          {orderDialogActions(allowed).map((action) => (
            <button key={action} type="button" className={styles.secondary} data-tone={dialogActionTone(action)} disabled={saving}
              aria-expanded={DIRECT_ACTIONS.includes(action) ? undefined : validPending === action}
              onClick={() => {
                setRepeatLoan(false);
                if (DIRECT_ACTIONS.includes(action)) void respond(action);
                else setPending(action);
              }}>
              {action}
            </button>
          ))}
          {view === 'sender' && item.kind === 'loan' && item.status === 'done' && (
            <button className={styles.secondary} type="button" aria-expanded={repeatLoan} onClick={() => { setPending(''); setRepeatLoan(!repeatLoan); }}>
              Mượn lại
            </button>
          )}
        </div>
      )}
      {validPending && (
        <OfficeForm key={validPending} className={styles.form} onSubmit={(event) => {
          event.preventDefault();
          void respond(validPending, new FormData(event.currentTarget));
        }}>
          {validPending === 'Chuyển quyền phê duyệt cho Chủ tịch' && (
            <p className={styles.hint}>Chủ tịch sẽ tiếp nhận quyền xử lý riêng phiếu này.</p>
          )}
          {['Gửi bổ sung', 'Gửi thêm thông tin'].includes(validPending) ? <ResponseFields /> : <>
            <Field label={NOTE_REQUIRED.includes(validPending) ? 'Nội dung phản hồi' : 'Nội dung bổ sung'}>
              <textarea name="note" rows={5} required={NOTE_REQUIRED.includes(validPending)} />
            </Field>
            <AttachmentField />
          </>}
          <div className={styles.dialogActions}>
            <button className={styles.primary} data-tone={dialogActionTone(validPending)} disabled={saving}>{validPending === 'Gửi thêm thông tin' ? 'Gửi thông tin' : 'Xác nhận'}</button>
            <button type="button" className={styles.secondary} data-tone="danger" onClick={() => setPending('')}>Hủy</button>
          </div>
        </OfficeForm>
      )}
      {repeatLoan && <FacilityForm account={account} state={state} kind="loan" previous={item} onDone={(id) => {
        setRepeatLoan(false);
        onDone?.(id);
      }} />}
      {feedback}
      <History entries={item.history} expanded={item.history.some((row) => row.note || row.attachments?.length)} />
    </div>
  );
}

export function TicketsPanel({
  account,
  state,
  id,
  navigate,
}: {
  account: Account;
  state: OperationsState;
  id?: string;
  navigate: (section: string, id?: string) => void;
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(id || null);

  const sentTickets = state.tickets.filter((item) => item.owner === account.id && !item.confirmedAt
    && !isFacilityTicket(item.kind) && item.kind !== 'consultation');
  const columns = FIVE_COLUMNS.map((column) => ({
    ...column, items: sentTickets.filter((item) => ticketColumnGroup(item) === column.key),
  }));
  const leadershipTickets = sentTickets.filter((item) => ticketColumnGroup(item) === 'leadership');
  const chosen = activeId ? sentTickets.find((item) => item.id === activeId) : undefined;

  return (
    <div className={styles.stack}>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 px-4 py-3">
        <p className="text-slate-600 text-xs sm:text-sm">
          Theo dõi yêu cầu đã gửi và phản hồi của đơn vị tiếp nhận.
        </p>
        <button type="button" className={styles.primary} onClick={() => setCreateOpen(true)}>
          <Plus size={16} aria-hidden="true" />
          Tạo yêu cầu
        </button>
      </div>

      {!account.unitId && leadershipTickets.length > 0 && (
        <Section title="Yêu cầu gửi Thường trực Hội">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3">
            {leadershipTickets.map((item) => {
              const targetAcc = state.accounts.find((a) => a.id === item.targetAccountId);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`${styles.kanbanCard} text-left cursor-pointer`}
                  onClick={() => setActiveId(item.id)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={styles.kanbanCardTitle}>{item.title}</span>
                    <span className={styles.status} data-status={item.status}>
                      {ticketStatusLabel(item)}
                    </span>
                  </div>
                  <div className={styles.kanbanCardMeta}>
                    Gửi: <strong>{targetAcc?.name || 'Thường trực Hội'}</strong>
                  </div>
                </button>
              );
            })}
          </div>
        </Section>
      )}

      <div className={styles.kanban5} aria-label="Bảng theo dõi yêu cầu 5 đơn vị">
        {columns.map((col) => {
          const colItems = col.items;
          return (
            <section key={col.key} className={styles.kanbanCol} data-empty-group={!colItems.length || undefined} aria-label={col.title}>
              <div className={styles.kanbanColHead}>
                <h2>{col.title}</h2>
                <span className={`${styles.tagChip} ${styles.serifNum}`}>{colItems.length}</span>
              </div>
              <div className={styles.kanbanList}>
                {colItems.length ? (
                  colItems.map((item) => {
                    const targetAcc = item.targetAccountId
                      ? state.accounts.find((a) => a.id === item.targetAccountId)
                      : undefined;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`${styles.kanbanCard} text-left cursor-pointer`}
                        onClick={() => setActiveId(item.id)}
                      >
                        <span className={styles.kanbanCardTitle}>{item.title}</span>
                        {col.key === 'unit' && targetAcc && (
                          <div className={styles.kanbanCardMeta}>
                            Đơn vị: <strong>{targetAcc.name}</strong>
                          </div>
                        )}
                        {item.dueDate && (
                          <div className={`${styles.kanbanCardMeta} ${styles.serifNum}`}>
                            Đề xuất: {dayLabel(item.dueDate)}
                          </div>
                        )}
                        <div>
                          <span className={styles.status} data-status={item.status}>
                            {ticketStatusLabel(item)}
                          </span>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <Empty>Chưa có yêu cầu.</Empty>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <MobileEmptyGroups groups={columns.filter((col) => !col.items.length).map((col) => ({
        label: col.title, reason: 'Chưa có yêu cầu.',
      }))} />

      <Modal open={createOpen} title="Tạo yêu cầu mới" wide onClose={() => setCreateOpen(false)}>
        <TicketForm
          account={account}
          state={state}
          onDone={(createdId) => {
            setCreateOpen(false);
            setActiveId(createdId);
            navigate('tickets', createdId);
          }}
        />
      </Modal>

      <Modal
        open={Boolean(chosen)}
        title="Chi tiết yêu cầu đã gửi"
        wide
        onClose={() => setActiveId(null)}
      >
        {chosen && (
          <TicketDetail
            key={chosen.id}
            account={account}
            state={state}
            item={chosen}
          />
        )}
      </Modal>
    </div>
  );
}

function FacilityForm({ account, state, kind, previous, onDone }: {
  account: Account;
  state: OperationsState;
  kind: 'loan' | 'room';
  previous?: Ticket;
  onDone: (id: string) => void;
}) {
  const { run, feedback } = useChange();
  const [saving, setSaving] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState(previous?.otherAssetName ? 'other' : previous?.assetId ?? '');
  const [date, setDate] = useState('');
  const [end, setEnd] = useState('');
  const maximum = availableLoanQuantity(state, { assetId: selectedAsset, date, end });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const id = crypto.randomUUID();
    setSaving(true);
    const ok = await run(async () => {
      const title = textField(data, 'title');
      const description = textField(data, 'description');
      if (!title || !description) throw new Error('Nhập tiêu đề và mục đích sử dụng.');
      const attendees = textField(data, 'attendees');
      const roomStart = textField(data, 'roomStart');
      const item: Ticket = {
        id, kind, owner: account.id, targetAccountId: 'vphsv', targetGroup: 'vphsv', status: 'new',
        title, description, attachments: await readAttachments(data),
        date: kind === 'room' ? roomStart.slice(0, 10) : textField(data, 'date'),
        ...(kind === 'room' ? {
          room: textField(data, 'room') as MeetingRoom,
          roomStart,
          roomEnd: textField(data, 'roomEnd'),
          attendees: attendees ? Number(attendees) : undefined,
        } : {
          end: textField(data, 'end'),
          assetId: selectedAsset === 'other' ? undefined : textField(data, 'asset'),
          otherAssetName: selectedAsset === 'other' ? textField(data, 'otherAssetName') : undefined,
          quantity: Number(data.get('quantity')),
        }),
        history: createHistory(account.id, previous ? `Gửi yêu cầu mượn lại · ${previous.title}`
          : kind === 'room' ? 'Gửi yêu cầu đặt phòng' : 'Gửi yêu cầu mượn tài sản'),
      };
      const commit = () => changeOperations((current) => {
        validateTicketRecipient(current, account, kind, 'vphsv');
        validateFacilityTicket(current, item);
        return { ...current, tickets: [item, ...current.tickets] };
      });
      if (navigator.locks) await navigator.locks.request('hsv-eiu-facilities', commit);
      else commit();
    }, 'Đã gửi phiếu đến Văn phòng.', form);
    setSaving(false);
    if (ok) onDone(id);
  }

  return (
    <OfficeForm className={styles.form} onSubmit={submit}>
      <p className={styles.hint}>Đơn vị tiếp nhận · {AREAS.vphsv}</p>
      <Field label="Tiêu đề phiếu"><input name="title" defaultValue={previous?.title} required maxLength={160} /></Field>
      {kind === 'loan' ? <>
        <div className={styles.formGrid}>
          <Field label="Tài sản">
            <select name="asset" value={selectedAsset} onChange={(event) => setSelectedAsset(event.target.value)} required>
              <option value="">Chọn tài sản</option>
              {state.assets.map((row) => <option key={row.id} value={row.id}>{row.code} · {row.name} · Tổng số {row.quantity ?? 1}</option>)}
              <option value="other">Khác</option>
            </select>
          </Field>
          <Field label="Số lượng mượn" support={maximum !== undefined && <small className={styles.hint}>Có thể mượn tối đa {maximum}.</small>}><input name="quantity" type="number" min={1} max={maximum} defaultValue={previous?.quantity ?? 1} required /></Field>
        </div>
        {selectedAsset === 'other' && <Field label="Tên tài sản khác">
          <input name="otherAssetName" required maxLength={160} defaultValue={previous?.otherAssetName} />
        </Field>}
        {selectedAsset === 'other' && <p className={styles.hint}>Văn phòng kiểm tra số lượng thủ công.</p>}
        <div className={styles.formGrid}>
          <Field label="Ngày mượn"><input name="date" type="date" min={localDay()} value={date} onChange={(event) => setDate(event.target.value)} required /></Field>
          <Field label="Ngày trả"><input name="end" type="date" min={localDay()} value={end} onChange={(event) => setEnd(event.target.value)} required /></Field>
        </div>
      </> : <>
        <Field label="Phòng">
          <select name="room" defaultValue="" required>
            <option value="">Chọn phòng</option>
            {Object.entries(MEETING_ROOMS).map(([code, room]) => (
              <option key={code} value={code}>{room.name} – {code} · {room.capacity} chỗ</option>
            ))}
          </select>
        </Field>
        <div className={styles.formGrid}>
          <Field label="Ngày giờ bắt đầu"><input name="roomStart" type="datetime-local" min={`${localDay()}T00:00`} required /></Field>
          <Field label="Ngày giờ kết thúc"><input name="roomEnd" type="datetime-local" min={`${localDay()}T00:00`} required /></Field>
        </div>
        <Field label="Số người dự kiến (tùy chọn)"><input name="attendees" type="number" min={1} /></Field>
      </>}
      <Field label="Mục đích sử dụng"><textarea name="description" rows={5} required defaultValue={previous?.description} /></Field>
      <AttachmentField />
      <button className={styles.primary} disabled={saving}>{saving ? 'Đang gửi…' : 'Gửi phiếu đến Văn phòng'}</button>
      {feedback}
    </OfficeForm>
  );
}

export function FacilitiesPanel({ account, state, id, review = false }: {
  account: Account;
  state: OperationsState;
  id?: string;
  review?: boolean;
}) {
  const [kind, setKind] = useState<'loan' | 'room'>();
  const [activeId, setActiveId] = useState(id);
  const records = state.tickets.filter((item) => isFacilityTicket(item.kind)
    && (review ? handlesTicket(account, item) : item.owner === account.id));
  const selected = records.find((item) => item.id === activeId);

  function card(item: Ticket) {
    const sender = state.accounts.find((row) => row.id === item.owner)?.name ?? item.owner;
    const resource = item.room
      ? MEETING_ROOMS[item.room].name
      : state.assets.find((row) => row.id === item.assetId)?.name ?? item.otherAssetName;
    const schedule = item.roomStart ? facilityDateTime(item.roomStart)
      : [item.roomSession, item.date && dayLabel(item.date)].filter(Boolean).join(' · ');
    return <WorkCard key={item.id} title={item.title} onOpen={() => setActiveId(item.id)}
      meta={review ? `Đơn vị yêu cầu · ${sender}` : item.kind === 'room' ? 'Đặt phòng' : 'Mượn tài sản'}
      note={[resource, schedule].filter(Boolean).join(' · ')} badge={ticketStatusLabel(item)} />;
  }

  const columns = [
    { title: 'Được gửi đến', items: records.filter((item) => item.status === 'new') },
    { title: 'Đang xử lý', items: records.filter((item) => item.status === 'working' || item.status === 'returned'
      || item.status === 'borrowed' || (item.kind === 'loan' && item.status === 'approved')) },
    { title: 'Đã hoàn thành', items: records.filter((item) => item.status === 'done' || item.status === 'rejected'
      || (item.kind === 'room' && item.status === 'approved')) },
  ];

  return (
    <div className={styles.stack}>
      {review ? (
        <div className={styles.kanban3}>
          {columns.map(({ title, items }) => <section key={title} className={styles.kanbanCol} aria-label={title}>
            <div className={styles.kanbanColHead}><h2>{title}</h2><span className={styles.tagChip}>{items.length}</span></div>
            <div className={styles.kanbanList}>{items.length ? items.map(card) : <Empty>Chưa có phiếu.</Empty>}</div>
          </section>)}
        </div>
      ) : (
        <>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={() => setKind('loan')}><Plus size={16} aria-hidden="true" /> Mượn tài sản</button>
            <button type="button" className={styles.secondary} onClick={() => setKind('room')}><Plus size={16} aria-hidden="true" /> Đặt phòng</button>
          </div>
          <Section title="Phiếu đã gửi">
            <div className={styles.kanbanList}>{records.length ? records.map(card) : <Empty>Chưa gửi phiếu mượn tài sản hoặc đặt phòng.</Empty>}</div>
          </Section>
          <Modal open={Boolean(kind)} title={kind === 'room' ? 'Tạo phiếu đặt phòng' : 'Tạo phiếu mượn tài sản'} wide onClose={() => setKind(undefined)}>
            {kind && <FacilityForm account={account} state={state} kind={kind} onDone={(createdId) => {
              setKind(undefined);
              setActiveId(createdId);
            }} />}
          </Modal>
        </>
      )}
      <Modal open={Boolean(selected)} title={review ? 'Xử lý phiếu' : 'Chi tiết phiếu đã gửi'} wide onClose={() => setActiveId(undefined)}>
        {selected && <TicketDetail key={selected.id} account={account} state={state} item={selected}
          view={review ? 'receiver' : 'sender'} onDone={setActiveId} />}
      </Modal>
    </div>
  );
}

export function ConsultationPanel({ account, state, id }: { account: Account; state: OperationsState; id?: string }) {
  const [activeId, setActiveId] = useState(id);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const { run, feedback } = useChange();
  const records = state.tickets.filter((item) => item.kind === 'consultation' && item.owner === account.id);
  const selected = records.find((item) => item.id === activeId);
  const assigned = account.area ? state.grants[account.area].map((role) => LEADERSHIP_ACCOUNTS[role]) : [];

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const createdId = crypto.randomUUID();
    setSaving(true);
    const ok = await run(async () => {
      const files = await readAttachments(data);
      changeOperations((current) => submitConsultation(current, account, textField(data, 'title'), textField(data, 'description'), files, createdId));
    }, 'Đã trình xin ý kiến.');
    setSaving(false);
    if (ok) {
      setCreating(false);
      setActiveId(createdId);
    }
  }

  return (
    <div className={styles.stack}>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={() => setCreating(true)}><Plus size={16} aria-hidden="true" /> Tạo phiếu xin ý kiến</button>
      </div>
      {!creating && feedback}
      <Section title="Phiếu đã trình">
        <div className={styles.kanbanList}>
          {records.length ? records.map((item) => <WorkCard key={item.id} title={item.title}
            meta={item.history.at(-1)?.action ?? 'Đã trình'}
            badge={ticketStatusLabel(item)} onOpen={() => setActiveId(item.id)} />) : <Empty>Chưa trình phiếu xin ý kiến.</Empty>}
        </div>
      </Section>
      <Modal open={creating} title="Trình xin ý kiến Thường trực" wide onClose={() => setCreating(false)}>
        <OfficeForm className={styles.form} onSubmit={create}>
          <p className={styles.hint}>Người tiếp nhận · {assigned.length ? assigned.join(', ') : LEADERSHIP_ACCOUNTS.ct}</p>
          <Field label="Tiêu đề"><input name="title" required maxLength={160} /></Field>
          <Field label="Nội dung cần xin ý kiến"><textarea name="description" rows={6} required /></Field>
          <AttachmentField />
          <button className={styles.primary} disabled={saving}>{saving ? 'Đang gửi…' : 'Trình xin ý kiến'}</button>
          {feedback}
        </OfficeForm>
      </Modal>
      <Modal open={Boolean(selected)} title="Chi tiết phiếu xin ý kiến" wide onClose={() => setActiveId(undefined)}>
        {selected && <TicketDetail key={selected.id} account={account} state={state} item={selected} />}
      </Modal>
    </div>
  );
}

export function Assets({ state }: { state: OperationsState }) {
  const [editing, setEditing] = useState<string | null>(null);
  const asset = state.assets.find((item) => item.id === editing);
  const { edit, feedback } = useChange();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const code = textField(data, 'code');
    const name = textField(data, 'name');
    const quantity = Number(data.get('quantity'));
    const saved = await edit((current) => {
      if (!code || !name) throw new Error('Điền đủ thông tin tài sản.');
      if (!Number.isInteger(quantity) || quantity < 0) throw new FieldErrors({ quantity: 'Nhập số nguyên từ 0 trở lên.' });
      if (current.assets.some((row) => row.code.trim().toLowerCase() === code.toLowerCase() && row.id !== asset?.id))
        throw new FieldErrors({ code: 'Mã tài sản đã được sử dụng.' });
      const replacement = { id: asset?.id || crypto.randomUUID(), code, name, quantity };
      return {
        ...current,
        assets: asset
          ? current.assets.map((row) => (row.id === asset.id ? replacement : row))
          : [...current.assets, replacement],
      };
    }, 'Đã lưu thông tin tài sản.', form);
    if (saved) setEditing(null);
  }

  return (
    <div className={styles.stack}>
      <Section
        title="Danh mục tài sản"
        side={
          <button
            type="button"
            className={styles.secondary}
            onClick={() => setEditing(editing === 'new' ? null : 'new')}
          >
            <Plus size={16} aria-hidden="true" /> Thêm tài sản
          </button>
        }
      >
        <div className={`${styles.tableWrap} relative`} role="region" aria-label="Bảng danh mục tài sản" tabIndex={0}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className="text-center" scope="col">Mã tài sản</th>
                <th>Tên tài sản</th>
                <th className="text-center">Số lượng</th>
                <th className="text-center" scope="col">Trạng thái</th>
                <th className="text-center" scope="col">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {state.assets.map((item) => {
                const borrowedCount = state.tickets
                  .filter(
                    (ticket) =>
                      ticket.kind === 'loan' &&
                      ticket.assetId === item.id &&
                      ticket.status === 'borrowed'
                  )
                  .reduce((sum, ticket) => sum + (ticket.quantity ?? 1), 0);
                return (
                  <tr key={item.id}>
                    <td className={`text-center ${styles.serifNum}`}>{item.code}</td>
                    <td>
                      <strong>{item.name}</strong>
                    </td>
                    <td className={`text-center ${styles.serifNum}`}>{item.quantity ?? 1}</td>
                    <td className="text-center">
                      {borrowedCount > 0 ? (
                        <span className={styles.status} data-status="borrowed">
                          <span className={styles.serifNum}>{borrowedCount}</span> đang mượn
                        </span>
                      ) : (
                        <span className={styles.status}>{item.quantity === 0 ? 'Hết số lượng' : 'Nhàn rỗi'}</span>
                      )}
                    </td>
                    <td className="text-center">
                      <button
                        type="button"
                        className={`${styles.secondary} ${styles.assetEdit}`}
                        aria-label={`Chỉnh sửa ${item.name}`}
                        onClick={() => setEditing(item.id)}
                      >
                        <Settings size={16} aria-hidden="true" />
                        Chỉnh sửa
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {editing && (
          <div className={styles.padded}>
            <OfficeForm className={styles.form} key={editing} onSubmit={save}>
              <div className={styles.formGrid}>
                <Field label="Mã tài sản">
                  <input name="code" defaultValue={asset?.code} required />
                </Field>
                <Field label="Tên tài sản">
                  <input name="name" defaultValue={asset?.name} required />
                </Field>
              </div>
              <div className={styles.formGrid}>
                <Field label="Số lượng">
                  <input name="quantity" type="number" min={0} defaultValue={asset?.quantity ?? 1} required />
                </Field>
              </div>
              <div className={styles.dialogActions}>
                <button className={styles.primary}>Lưu tài sản</button>
                <button className={styles.secondary} data-tone="danger" type="button" onClick={() => setEditing(null)}>
                  Hủy
                </button>
              </div>
            </OfficeForm>
          </div>
        )}
        {feedback && <div className={styles.padded}>{feedback}</div>}
      </Section>
    </div>
  );
}

export function Delegation({ account, state }: { account: Account; state: OperationsState }) {
  const { edit, feedback } = useChange();
  return (
    <Section title="Phân công theo mảng">
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Mảng nghiệp vụ</th>
              {VICE_IDS.map((vice) => (
                <th key={vice}>{VICE_CHAIRS[vice]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {AREA_IDS.map((area) => (
              <tr key={area}>
                <th scope="row">{AREAS[area]}</th>
                {VICE_IDS.map((vice) => (
                  <td key={vice}>
                    <label className={styles.checks}>
                      <input
                        type="checkbox"
                        checked={state.grants[area].includes(vice)}
                        aria-label={`${AREAS[area]} · ${vice}`}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          void edit(
                            (current) => updateGrant(current, account, area, vice, checked),
                            'Đã lưu phân công.'
                          );
                        }}
                      />{' '}
                      <span>{state.grants[area].includes(vice) ? 'Được duyệt' : 'Chưa giao'}</span>
                    </label>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {feedback && <div className={styles.padded}>{feedback}</div>}
    </Section>
  );
}

export function UnitManagement({
  account,
  state,
  navigate,
}: {
  account: Account;
  state: OperationsState;
  navigate: (section: string, id?: string) => void;
}) {
  const [request, setRequest] = useState<TicketKind>();
  const unit = state.units.find((row) => row.id === account.unitId);
  const { edit, feedback } = useChange();
  if (!unit) return <Empty>Chưa xác định được đơn vị.</Empty>;
  const unitId = unit.id;
  const roster = state.memberships.filter((row) => row.unitId === unitId);
  const memberLabel = unitMemberRole(unit).toLowerCase();
  const recruitment = state.recruitments.find((row) => row.unitId === unitId);
  const applications = state.applications.filter((row) => row.unitId === unitId);
  return (
    <div className={styles.stack}>
      <div className={styles.columns}>
        <Section title={unit.kind === 'branch' ? 'Danh sách hội viên' : unit.unitSubType === 'doi' ? 'Đội viên và cộng tác viên' : 'Thành viên và cộng tác viên'}>
          {roster.length ? (
            <ul className={styles.list}>
              {roster.map((row) => {
                const member = state.members.find((item) => item.id === row.memberId);
                return (
                  <li className={styles.row} key={row.memberId}>
                    <span>
                      <strong>{member?.name}</strong>
                      <small>{member?.studentId}</small>
                    </span>
                    <span>{row.role}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>Chưa có {memberLabel} được duyệt.</Empty>
          )}
          <div className={`${styles.padded} ${styles.actions}`}>
            <button type="button" className={styles.secondary} onClick={() => setRequest('membership')}>
              {unit.kind === 'branch' ? 'Đề nghị kết nạp' : `Đề nghị thêm ${memberLabel}`}
            </button>
            {unit.kind === 'branch' && (
              <button type="button" className={styles.secondary} onClick={() => setRequest('transfer')}>
                Đề nghị chuyển sinh hoạt
              </button>
            )}
          </div>
          {request && (
            <div className={styles.padded}>
              <TicketForm
                key={request}
                account={account}
                state={state}
                preferred={request}
                onDone={(id) => {
                  setRequest(undefined);
                  navigate('tickets', id);
                }}
              />
            </div>
          )}
        </Section>
        <Section title={unit.kind === 'branch' ? 'Báo cáo học kỳ' : 'Hoạt động của đơn vị'}>
          <div className={styles.padded}>
            <OfficeForm
              className={styles.form}
              onSubmit={(event) => {
                event.preventDefault();
                const form = event.currentTarget;
                const data = new FormData(form);
                const title = textField(data, 'title');
                void edit((current) => {
                  if (!title) throw new Error('Nhập tên báo cáo hoặc hoạt động.');
                  return {
                    ...current,
                    reports: [
                      {
                        id: crypto.randomUUID(),
                        unitId,
                        title,
                        period: textField(data, 'period'),
                        description: textField(data, 'description'),
                      },
                      ...current.reports,
                    ],
                  };
                }, 'Đã lưu vào sổ hoạt động.').then((saved) => {
                  if (saved) form.reset();
                });
              }}
            >
              <Field label={unit.kind === 'branch' ? 'Tên báo cáo' : 'Tên hoạt động'}>
                <input name="title" required />
              </Field>
              <Field label={unit.kind === 'branch' ? 'Học kỳ' : 'Thời gian thực hiện'}>
                <input name="period" required />
              </Field>
              <Field label="Kết quả hoạt động">
                <textarea name="description" required />
              </Field>
              <button className={styles.primary}>Lưu {unit.kind === 'branch' ? 'báo cáo' : 'hoạt động'}</button>
            </OfficeForm>
          </div>
          <ul className={styles.list}>
            {state.reports
              .filter((row) => row.unitId === unitId)
              .map((report) => (
                <li key={report.id} className={styles.padded}>
                  <strong>{report.title}</strong>
                  <p className={styles.hint}>
                    {report.period} · {report.description}
                  </p>
                </li>
              ))}
          </ul>
        </Section>
      </div>
      {unit.kind === 'club' && (
        <div className={styles.columns}>
          <Section title="Đợt tuyển thành viên">
            <div className={styles.padded}>
              <OfficeForm
                className={styles.form}
                key={recruitment?.title}
                onSubmit={(event) => {
                  event.preventDefault();
                  const form = event.currentTarget;
                  const data = new FormData(form);
                  const title = textField(data, 'title');
                  const end = textField(data, 'end');
                  const open = data.get('open') === 'on';
                  void edit((current) => {
                    if (!title) throw new Error('Nhập tên đợt tuyển.');
                    const existing = current.recruitments.find((row) => row.unitId === unitId);
                    if (open && (!enrollmentOpen(current, unitId) || end !== existing?.end) && end <= localDay()) {
                      throw new FieldErrors({ end: 'Chọn hạn đăng ký sau ngày hiện tại khi mở đợt tuyển.' });
                    }
                    return {
                      ...current,
                      recruitments: [
                        { unitId, title, end, open },
                        ...current.recruitments.filter((row) => row.unitId !== unitId),
                      ],
                    };
                  }, 'Đã cập nhật đợt tuyển.', form);
                }}
              >
                <Field label="Tên đợt tuyển">
                  <input name="title" defaultValue={recruitment?.title} required />
                </Field>
                <Field label="Hạn đăng ký">
                  <input type="date" name="end" defaultValue={recruitment?.end || localDay(14)} required />
                </Field>
                <label className={styles.checks}>
                  <input type="checkbox" name="open" defaultChecked={enrollmentOpen(state, unitId)} /> Mở đăng
                  ký
                </label>
                <button className={styles.primary}>Lưu đợt tuyển</button>
              </OfficeForm>
            </div>
          </Section>
          <Section title="Đơn ứng tuyển">
            {!applications.length && <Empty>Chưa có đơn ứng tuyển cho đơn vị.</Empty>}
            <ul className={styles.list}>
              {applications.map((application) => (
                <li key={application.id} className={styles.padded}>
                  <p>
                    <strong>{state.members.find((row) => row.id === application.memberId)?.name}</strong> ·{' '}
                    <Status value={application.status} />
                  </p>
                  <p className={styles.hint}>{application.description}</p>
                  {application.status === 'new' && (
                    <div className={styles.actions}>
                      <button
                        type="button"
                        className={styles.secondary}
                        onClick={() =>
                          void edit((current) => {
                            const latest = current.applications.find((item) => item.id === application.id);
                            if (latest?.status !== 'new') throw new Error('Đơn đã được xử lý.');
                            validateTicketRecipient(current, account, 'membership', 'tcxdh');
                            const ticket: Ticket = {
                              id: crypto.randomUUID(),
                              kind: 'membership',
                              owner: account.id,
                              status: 'new',
                              title: `Duyệt thành viên · ${unit.name}`,
                              description: application.description,
                              unitId,
                              memberId: application.memberId,
                              applicationId: application.id,
                              history: createHistory(account.id, 'Trình Ban Tổ chức và Xây dựng Hội'),
                            };
                            return {
                              ...current,
                              applications: current.applications.map((row) =>
                                row.id === application.id ? { ...row, status: 'forwarded' } : row
                              ),
                              tickets: [ticket, ...current.tickets],
                            };
                          }, 'Đã trình Ban Tổ chức và Xây dựng Hội.')
                        }
                      >
                        Trình Ban Tổ chức
                      </button>
                      <button
                        type="button"
                        className={styles.secondary}
                        onClick={() =>
                          void edit(
                            (current) => ({
                              ...current,
                              applications: current.applications.map((row) =>
                                row.id === application.id && row.status === 'new'
                                  ? { ...row, status: 'rejected' }
                                  : row
                              ),
                            }),
                            'Đã từ chối đơn.'
                          )
                        }
                      >
                        Từ chối
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        </div>
      )}
      {feedback}
      <Link className={styles.inlineLink} href={officeHref('dossiers')}>
        {unit.kind === 'branch' ? 'Xác nhận minh chứng và sơ duyệt hồ sơ' : 'Hồ sơ khen thưởng và danh hiệu'}{' '}
        <ChevronRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}
