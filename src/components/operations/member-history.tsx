'use client';
import { useState } from 'react';
import { Award, BriefcaseBusiness, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Achievement } from '@/lib/operations/model';
import { positionUnits, requestPosition, saveAchievement } from '@/lib/operations/member-history';
import { saveMemberChange } from '@/lib/operations/store';
import type { ProfileView } from '@/lib/operations/member-social';
import type { MemberProps } from './member-profile';
import { Field, Modal, OfficeForm, styles, textField, useChange } from './ui';
import css from './member.module.css';

function PositionForm({ state, member, close }: MemberProps & { close: () => void }) {
  const options = positionUnits(state);
  const [id, setId] = useState('');
  const { run, feedback } = useChange();
  const unit = options.find((row) => row.id === id);
  return (
    <Modal open title="Thêm chức vụ" onClose={close}>
      <OfficeForm
        className={styles.form}
        onSubmit={async (event) => {
          event.preventDefault();
          const role = textField(new FormData(event.currentTarget), 'role');
          if (
            await run(
              () => saveMemberChange(member.id, (current, actor) => requestPosition(current, actor, id, role)),
              ''
            )
          )
            close();
        }}
      >
        <Field label="Đơn vị">
          <select name="unit" value={id} required onChange={(e) => setId(e.target.value)}>
            <option value="">Chọn đơn vị</option>
            {options.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Chức vụ">
          <select key={id} name="role" required disabled={!unit} defaultValue="">
            <option value="">Chọn chức vụ</option>
            {unit?.roles.map((role) => (
              <option key={role}>{role}</option>
            ))}
          </select>
        </Field>
        {feedback}
        <button className={styles.primary} disabled={!unit}>
          Gửi Ban Tổ chức và Xây dựng Hội duyệt
        </button>
      </OfficeForm>
    </Modal>
  );
}
function AwardForm({
  owner,
  item,
  remove,
  close,
}: {
  owner: MemberProps;
  item: Achievement;
  remove: boolean;
  close: () => void;
}) {
  const { run, feedback } = useChange();
  return (
    <Modal open title={remove ? 'Xóa thành tích?' : item.id ? 'Sửa thành tích' : 'Thêm thành tích'} onClose={close}>
      <OfficeForm
        className={styles.form}
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const entry = remove
            ? item
            : {
                id: item.id || crypto.randomUUID(),
                title: textField(data, 'title'),
                unit: textField(data, 'unit'),
                date: textField(data, 'date'),
              };
          if (
            await run(
              () =>
                saveMemberChange(owner.member.id, (state, actor) => saveAchievement(state, actor, entry, remove)),
              ''
            )
          )
            close();
        }}
      >
        {remove ? (
          <p>
            {item.title} · {item.unit}
          </p>
        ) : (
          <>
            <Field label="Thành tích">
              <input name="title" maxLength={200} defaultValue={item.title} required />
            </Field>
            <Field label="Thời gian">
              <input name="date" type="month" defaultValue={item.date} placeholder="YYYY-MM" required />
            </Field>
            <Field label="Đơn vị">
              <input name="unit" maxLength={180} defaultValue={item.unit} required />
            </Field>
          </>
        )}
        {feedback}
        <button className={styles.primary}>{remove ? 'Xác nhận xóa' : 'Lưu thành tích'}</button>
      </OfficeForm>
    </Modal>
  );
}

export function ProfileHistory({ owner, view }: { owner?: MemberProps; view: ProfileView }) {
  const [editing, setEditing] = useState<{ item: Achievement; remove: boolean }>();
  const [adding, setAdding] = useState(false);
  const positions = owner
    ? (owner.state.positions ?? []).filter((row) => row.memberId === owner.member.id)
    : view.positions;
  return (
    <>
      {(owner || positions.length > 0) && (
        <section id="positions">
          <h2>Chức vụ</h2>
          {positions.map((row, i) => (
            <div key={i} className={css.historyItem}>
              <BriefcaseBusiness />
              <div>
                <strong>{row.role}</strong>
                <span>{row.unitName}</span>
                {'status' in row && (
                  <small>
                    {row.status === 'approved'
                      ? 'Đã duyệt'
                      : row.status === 'pending'
                        ? 'Chờ TCXDH duyệt'
                        : 'Đã từ chối'}
                    {'reason' in row && row.reason ? ' · ' + row.reason : ''}
                  </small>
                )}
              </div>
            </div>
          ))}
          {owner && (
            <button type="button" onClick={() => setAdding(true)}>
              <Plus /> Thêm chức vụ
            </button>
          )}
        </section>
      )}
      {(owner || view.achievements.length > 0) && (
        <section>
          <h2>Thành tích</h2>
          {view.achievements.map((item) => (
            <div key={item.id} className={css.historyItem}>
              <Award />
              <div>
                <strong>{item.title}</strong>
                <span>{item.unit}</span>
                <small>{item.date.split('-').reverse().join('/')}</small>
              </div>
              {owner && (
                <div className={css.historyActions}>
                  <button
                    type="button"
                    aria-label="Sửa thành tích"
                    onClick={() => setEditing({ item, remove: false })}
                  >
                    <Pencil />
                  </button>
                  <button
                    type="button"
                    aria-label="Xóa thành tích"
                    onClick={() => setEditing({ item, remove: true })}
                  >
                    <Trash2 />
                  </button>
                </div>
              )}
            </div>
          ))}
          {owner && (
            <button
              type="button"
              onClick={() => setEditing({ item: { id: '', title: '', unit: '', date: '' }, remove: false })}
            >
              <Plus /> Thêm thành tích
            </button>
          )}
        </section>
      )}
      {owner && adding && <PositionForm {...owner} close={() => setAdding(false)} />}
      {owner && editing && <AwardForm owner={owner} {...editing} close={() => setEditing(undefined)} />}
    </>
  );
}
