'use client';

import type { Account, OperationsState, Position } from '@/lib/operations/model';
import { decidePosition } from '@/lib/operations/member-history';
import { saveOfficeChange } from '@/lib/operations/store';
import { Empty, Field, OfficeForm, Section, styles, textField, useChange } from './ui';

function Request({ row, account, state }: { row: Position; account: Account; state: OperationsState }) {
  const { run, feedback } = useChange();
  const student = state.members.find((item) => item.id === row.memberId);
  return (
    <li className={styles.padded}>
      <strong>
        {student?.name} · {student?.studentId}
      </strong>
      <p>
        {row.role} · {row.unitName}
      </p>
      <small>{new Date(row.at).toLocaleDateString('vi-VN')}</small>
      {row.status === 'pending' ? (
        <OfficeForm
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault();
            const approve = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'approve';
            const reason = textField(new FormData(e.currentTarget), 'reason');
            void run(
              () =>
                saveOfficeChange(account.id, (current, actor) =>
                  decidePosition(current, actor, row.id, approve, reason)
                ),
              approve ? 'Đã duyệt chức vụ.' : 'Đã từ chối.'
            );
          }}
        >
          <Field label="Phản hồi cho sinh viên" support="Cần nêu lý do khi từ chối.">
            <input name="reason" maxLength={500} />
          </Field>
          <div className={styles.actions}>
            <button value="approve" className={styles.primary}>
              Duyệt chức vụ
            </button>
            <button value="reject" className={styles.secondary}>
              Từ chối
            </button>
          </div>
        </OfficeForm>
      ) : (
        <p>
          {row.status === 'approved' ? 'Đã duyệt' : 'Đã từ chối'} {row.reason}
        </p>
      )}
      {feedback}
    </li>
  );
}
export function PositionReviews({ state, account }: { state: OperationsState; account: Account }) {
  if (account.id !== 'tcxdh') return <Empty>Chưa có quyền truy cập.</Empty>;
  const rows = state.positions ?? [];
  return (
    <div className={styles.stack}>
      {[true, false].map((pending) => {
        const items = rows.filter((row) => (row.status === 'pending') === pending);
        return (
          <Section key={String(pending)} title={pending ? 'Chờ duyệt' : 'Đã xử lý'}>
            {items.length ? (
              <ul className={styles.list}>
                {items.map((row) => (
                  <Request key={row.id} row={row} account={account} state={state} />
                ))}
              </ul>
            ) : (
              <Empty>{pending ? 'Chưa có chức vụ cần duyệt.' : 'Chưa có kết quả.'}</Empty>
            )}
          </Section>
        );
      })}
    </div>
  );
}
