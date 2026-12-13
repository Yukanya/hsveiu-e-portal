'use client';

import { useState } from 'react';
import { ArrowRightLeft, BellRing, UserCheck, Users } from 'lucide-react';
import { boardMember, compareUnits } from '@/lib/operations/unit-directory';
import { UNIT_REVIEW_LABELS } from '@/lib/operations/model';
import { membersByStudentId } from '@/lib/operations/organization';
import type { Account, Member, Membership, OperationsState, Unit, UnitRequest } from '@/lib/operations/model';
import {
  decideUnitRequest,
  proposeCore,
  proposeRemoval,
  proposeTransfer,
  receiveMembers,
} from '@/lib/operations/membership';
import { saveOfficeChange } from '@/lib/operations/store';
import { Empty, Field, History, Modal, OfficeForm, Section, styles, textField, useChange } from './ui';
import { ComposeMessage } from './member-messages';

type Props = { account: Account; state: OperationsState; unit: Unit };

function MemberChoice({ choices, unitName, core }: { choices: Member[]; unitName: string; core: boolean }) {
  const [query, setQuery] = useState('');
  const [chosenId, setChosenId] = useState('');
  const matches = membersByStudentId(choices, query);
  const member = chosenId
    ? choices.find((m) => m.id === chosenId)
    : matches.length === 1 ? matches[0] : undefined;
  const invalid = !member && (query.length >= 10 || /\D/.test(query));
  const message = /\D/.test(query) || query.length > 10
    ? 'MSSV phải gồm 10 chữ số.'
    : matches.length > 1
      ? 'Có nhiều Hội viên trùng MSSV. Hãy chọn từ danh sách.'
      : core
        ? 'Không có Hội viên đủ điều kiện trong Chi hội khớp MSSV này.'
        : 'Không tìm thấy MSSV này trong Chi hội.';

  return (
    <>
      <Field label="Tìm theo MSSV" support={
        <small id="member-search-hint" role="status" className={invalid ? styles.fieldError : styles.hint}>
          {member ? 'Đã chọn ' + member.name + '.' : invalid ? message : 'Nhập đủ 10 chữ số hoặc chọn Hội viên bên dưới.'}
        </small>
      }>
        <input name="lookup" inputMode="numeric" autoComplete="off" aria-describedby="member-search-hint"
          aria-invalid={invalid || undefined} value={member?.studentId ?? query}
          onChange={(event) => {
            setChosenId('');
            setQuery(event.target.value.trim());
          }} />
      </Field>
      <Field label="Hội viên">
        <select name="member" value={member?.id ?? ''} required onChange={(event) => {
          setChosenId(event.target.value);
          setQuery('');
        }}>
          <option value="" disabled>Chọn trong danh sách {unitName}</option>
          {choices.map((m) => (
            <option key={m.id} value={m.id}>{m.name} · {m.studentId}</option>
          ))}
        </select>
      </Field>
    </>
  );
}

export function UnitRoster({ state, account, unit, roster }: Props & { roster: Membership[] }) {
  const { run, feedback, clearFeedback } = useChange();
  const [dialog, setDialog] = useState<'refuse' | 'transfer' | 'core' | 'send' | 'all' | 'remove'>();
  const [selected, setSelected] = useState('');
  const [batch, setBatch] = useState<string[]>([]);
  const [sentCount, setSentCount] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
  const [busy, setBusy] = useState(false);
  const members = new Map(state.members.map((m) => [m.id, m]));
  const requests = (state.unitRequests ?? []).filter((r) => r.unitId === unit.id);
  const waiting = requests.filter((r) => r.status === 'waiting');
  const finished = requests.filter((r) => r.status === 'approved' || r.status === 'rejected');
  const pending = requests.filter((r) => r.status === 'review');
  const proposed = new Set(pending.filter((r) => r.kind === 'core').map((r) => r.memberId));
  const eligible = roster.filter(
    (row) => !boardMember(row) && row.group !== 'core' && !proposed.has(row.memberId)
  );
  const targets = dialog === 'transfer' ? roster : eligible;
  const selectedRequest = waiting.find((r) => r.id === selected);
  function open(kind: NonNullable<typeof dialog>) {
    clearFeedback();
    setDialog(kind);
  }
  function close() {
    setDialog(undefined);
    setSelected('');
  }
  async function save(change: Parameters<typeof saveOfficeChange>[1], text: string) {
    if (busy) return;
    setBusy(true);
    const ok = await run(() => saveOfficeChange(account.id, change), text);
    setBusy(false);
    if (ok) close();
  }
  return (
    <>
      {!dialog && feedback}
      {unit.kind === 'branch' && (
        <Section
          title={'Chờ tiếp nhận (' + waiting.length + ')'}
          side={
            waiting.length > 0 && (
              <button
                type="button"
                className={styles.primary}
                disabled={busy}
                onClick={() => {
                  setBatch(waiting.map((r) => r.id));
                  open('all');
                }}
              >
                <Users size={15} />
                Tiếp nhận tất cả
              </button>
            )
          }
        >
          {waiting.length ? (
            <ul className={styles.list}>
              {waiting.map((row) => {
                const member = members.get(row.memberId);
                const last = row.history.at(-1);
                return (
                  <li key={row.id} className={`${styles.row} max-sm:flex-col max-sm:items-start!`}>
                    <span>
                      <strong>{member?.name}</strong>
                      <small>
                        {member?.studentId} · {member?.email}
                      </small>
                      {last?.actor === 'tcxdh' && <small>TCXDH trả lại · {last.note}</small>}
                    </span>
                    <div className={styles.actions}>
                      <button
                        type="button"
                        className={styles.primary}
                        disabled={busy}
                        onClick={() =>
                          void save((s, a) => receiveMembers(s, a, [row.id]), 'Đã tiếp nhận ' + member?.name + '.')
                        }
                      >
                        Tiếp nhận Hội viên
                      </button>
                      <button
                        type="button"
                        className={styles.secondary}
                        data-tone="danger"
                        disabled={busy}
                        onClick={() => {
                          setSelected(row.id);
                          open('refuse');
                        }}
                      >
                        Từ chối
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>Không có hồ sơ chờ tiếp nhận.</Empty>
          )}
        </Section>
      )}
      <Section
        title={
          unit.kind === 'branch'
            ? 'Danh sách Hội viên'
            : unit.unitSubType === 'doi'
              ? 'Đội viên và cộng tác viên'
              : 'Thành viên và cộng tác viên'
        }
      >
        <div className={styles.padded}>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.secondary}
              disabled={!roster.length}
              onClick={() => {
                setSentCount(0);
                open('send');
              }}
            >
              <BellRing size={15} />
              Gửi thông báo
            </button>
            {unit.kind === 'branch' && (
              <button
                type="button"
                className={styles.secondary}
                disabled={!roster.length}
                onClick={() => open('transfer')}
              >
                <ArrowRightLeft size={15} />
                Đề nghị chuyển Chi hội
              </button>
            )}
            {unit.kind === 'branch' && (
              <button
                type="button"
                className={styles.secondary}
                disabled={!eligible.length}
                onClick={() => open('core')}
              >
                <UserCheck size={15} />
                Đề nghị duyệt Hội viên nòng cốt
              </button>
            )}
          </div>
        </div>
        {sentCount > 0 && (
          <p role="status" className={styles.success}>
            Đã gửi thông báo đến {sentCount} thành viên.
          </p>
        )}
        {roster.length ? (
          <ul className={styles.list}>
            {roster.map((row) => {
              const member = members.get(row.memberId);
              return (
                <li className={`${styles.row} flex-wrap`} key={row.memberId}>
                  <span>
                    <strong>{member?.name}</strong>
                    <small>{member?.studentId}</small>
                  </span>
                  <span>
                    {row.role}
                    {unit.kind === 'branch' && row.group === 'core'
                      ? ' · Nòng cốt'
                      : proposed.has(row.memberId)
                        ? ' · Chờ duyệt nòng cốt'
                        : ''}
                  </span>
                  {unit.kind === 'club' &&
                    (pending.some((r) => r.memberId === row.memberId && r.kind === 'remove') ? (
                      <small>Chờ duyệt xóa</small>
                    ) : (
                      <button
                        type="button"
                        className={styles.secondary}
                        data-tone="danger"
                        onClick={() => {
                          setSelected(row.memberId);
                          open('remove');
                        }}
                      >
                        Xóa thành viên
                      </button>
                    ))}
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty>Chưa có thành viên.</Empty>
        )}
      </Section>
      {pending.length > 0 && (
        <Section title="Chờ Ban Tổ chức và Xây dựng Hội duyệt">
          <ul className={styles.list}>
            {pending.map((row) => (
              <li className={styles.row} key={row.id}>
                <span>
                  <strong>{members.get(row.memberId)?.name}</strong>
                  <small>{row.history.at(-1)?.note}</small>
                </span>
                <span>{UNIT_REVIEW_LABELS[row.kind]}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {finished.length > 0 && (
        <details className={styles.history} onToggle={(event) => setShowHistory(event.currentTarget.open)}>
          <summary>Lịch sử thay đổi thành viên ({finished.length})</summary>
          {showHistory && (
            <ul className={styles.list}>
              {finished.map((row) => (
                <li className={styles.padded} key={row.id}>
                  <strong>{members.get(row.memberId)?.name}</strong> ·{' '}
                  {row.kind === 'admission' ? 'Gia nhập Chi hội' : UNIT_REVIEW_LABELS[row.kind]} ·{' '}
                  {row.status === 'approved' ? 'Đã duyệt' : 'Từ chối'}
                  <History entries={row.history} />
                </li>
              ))}
            </ul>
          )}
        </details>
      )}
      <Modal open={dialog === 'all'} title="Tiếp nhận tất cả" onClose={close}>
        <p>
          Tiếp nhận {batch.length} Hội viên vào {unit.name}? Danh sách sẽ được cập nhật ngay.
        </p>
        {feedback}
        <div className={styles.dialogActions}>
          <button className={styles.secondary} onClick={close}>
            Hủy
          </button>
          <button
            className={styles.primary}
            disabled={busy}
            onClick={() =>
              void save((s, a) => receiveMembers(s, a, batch), 'Đã tiếp nhận ' + batch.length + ' Hội viên.')
            }
          >
            Xác nhận tiếp nhận
          </button>
        </div>
      </Modal>
      {dialog === 'send' && (
        <ComposeMessage state={state} account={account} onSent={setSentCount} onClose={close} />
      )}
      {(dialog === 'remove' || dialog === 'refuse' || dialog === 'core' || dialog === 'transfer') && (
        <Modal
          open
          title={
            dialog === 'remove'
              ? 'Đề nghị xóa thành viên'
              : dialog === 'refuse'
                ? 'Từ chối tiếp nhận'
                : dialog === 'core'
                  ? 'Đề nghị duyệt Hội viên nòng cốt'
                  : 'Đề nghị chuyển Chi hội'
          }
          onClose={close}
        >
          <OfficeForm
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const reason = textField(data, 'reason');
              const memberId = textField(data, 'member');
              void save(
                (s, a) => {
                  if (dialog === 'remove') return proposeRemoval(s, a, selected, reason);
                  if (dialog === 'refuse') return receiveMembers(s, a, [selected], reason);
                  const studentId = textField(data, 'lookup');
                  if (!s.members.some((m) => m.id === memberId && m.studentId === studentId)) {
                    throw new Error('Hồ sơ đã thay đổi. Hãy chọn lại Hội viên.');
                  }
                  return dialog === 'transfer'
                    ? proposeTransfer(s, a, memberId, textField(data, 'destination'), reason)
                    : proposeCore(s, a, memberId, reason);
                },
                'Đã gửi đề nghị đến Ban Tổ chức và Xây dựng Hội.'
              );
            }}
          >
            {dialog === 'remove' ? (
              <p>
                Chỉ gỡ <strong>{members.get(selected)?.name}</strong> khỏi {unit.name} sau khi TCXDH duyệt. Hồ sơ
                và lịch sử vẫn được giữ.
              </p>
            ) : dialog === 'refuse' ? (
              <strong>
                {selectedRequest ? members.get(selectedRequest.memberId)?.name : 'Hồ sơ đã thay đổi'}
              </strong>
            ) : (
              <MemberChoice
                unitName={unit.name}
                core={dialog === 'core'}
                choices={targets.map((row) => members.get(row.memberId)).filter((m) => m !== undefined)}
              />
            )}
            {dialog === 'transfer' && (
              <Field label="Chi hội mới">
                <select name="destination" defaultValue="" required>
                  <option value="" disabled>
                    Chọn Chi hội sau khi chuyển ngành
                  </option>
                  {state.units
                    .filter((u) => u.kind === 'branch' && u.id !== unit.id && !u.archived)
                    .sort(compareUnits)
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                </select>
              </Field>
            )}
            <Field
              label={
                dialog === 'remove'
                  ? 'Lý do xóa thành viên'
                  : dialog === 'refuse'
                    ? 'Lý do từ chối'
                    : 'Lý do đề nghị'
              }
            >
              <textarea name="reason" required maxLength={1200} rows={3} />
            </Field>
            {feedback}
            <div className={styles.dialogActions}>
              <button type="button" className={styles.secondary} data-dismiss-dialog>
                Hủy
              </button>
              <button className={styles.primary} disabled={busy}>
                Gửi TCXDH duyệt
              </button>
            </div>
          </OfficeForm>
        </Modal>
      )}
    </>
  );
}

export function UnitReviews({
  state,
  account,
  requests,
}: {
  state: OperationsState;
  account: Account;
  requests: UnitRequest[];
}) {
  const { run, feedback } = useChange();
  return (
    <>
      {feedback}
      {requests.map((row) => {
        const member = state.members.find((m) => m.id === row.memberId);
        return (
          <OfficeForm
            key={row.id}
            className={styles.form}
            onSubmit={(e) => {
              e.preventDefault();
              const approve = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'approve';
              const note = textField(new FormData(e.currentTarget), 'note');
              void run(
                () => saveOfficeChange(account.id, (s, a) => decideUnitRequest(s, a, row.id, approve, note)),
                approve ? 'Đã duyệt đề nghị.' : 'Đã trả lời đơn vị.'
              );
            }}
          >
            <div>
              <strong>
                {row.kind === 'admission'
                  ? 'Đề nghị từ chối tiếp nhận'
                  : 'Chờ duyệt ' + UNIT_REVIEW_LABELS[row.kind]}
              </strong>
              <p>
                {member?.name} · {member?.studentId} · {member?.email}
              </p>
              <p className="whitespace-pre-wrap break-words">{row.history.at(-1)?.note}</p>
            </div>
            <Field label="Phản hồi cho đơn vị" support="Nêu lý do nếu không duyệt.">
              <input name="note" maxLength={500} />
            </Field>
            <div className={styles.actions}>
              <button className={styles.primary} value="approve">
                {
                  {
                    core: 'Duyệt nòng cốt',
                    admission: 'Duyệt từ chối',
                    join: 'Duyệt thêm thành viên',
                    remove: 'Duyệt xóa thành viên',
                  }[row.kind]
                }
              </button>
              <button className={styles.secondary} value="deny">
                {row.kind === 'admission' ? 'Trả lại Chi hội' : 'Không duyệt'}
              </button>
            </div>
          </OfficeForm>
        );
      })}
    </>
  );
}
