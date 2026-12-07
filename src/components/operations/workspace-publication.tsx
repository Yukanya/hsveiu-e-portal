'use client';

import { useState } from 'react';
import { setPublicationVisibility, withdrawnPublications } from '@/lib/operations/publication';
import type { PublicationKind } from '@/lib/operations/publication';
import type { Account, OperationsState } from '@/lib/operations/model';
import { History, Modal, Section, styles, useChange } from './ui';

export function PublicationHistory({ state, id }: { state: OperationsState; id: string }) {
  const entries = state.publicationHistory?.[id];
  return entries?.length ? <History entries={entries} /> : null;
}

export function PublicationControls({ account, state, kind, selected, onClose }: {
  account: Account;
  state: OperationsState;
  kind: PublicationKind;
  selected: { id: string; title: string } | null;
  onClose: () => void;
}) {
  const { edit, feedback } = useChange();
  const [busy, setBusy] = useState(false);
  const withdrawn = withdrawnPublications(state, kind);

  async function save(id: string, title: string, visible: boolean) {
    setBusy(true);
    const done = await edit(
      (current) => setPublicationVisibility(current, account, kind, id, visible),
      visible ? `Đã khôi phục công bố “${title}”.` : `Đã gỡ công bố “${title}”.`,
    );
    setBusy(false);
    if (done && !visible) onClose();
  }

  return (
    <>
      {!selected && feedback}
      {withdrawn.length > 0 && (
        <Section title="Đã gỡ công bố">
          <ul className={styles.list}>
            {withdrawn.map((item) => (
              <li key={item.id} className={styles.padded}>
                <div className={styles.actions}>
                  <strong>{item.title}</strong>
                  <button type="button" className={styles.secondary} disabled={busy} onClick={() => void save(item.id, item.title, true)}>
                    Khôi phục công bố
                  </button>
                </div>
                <PublicationHistory state={state} id={item.id} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Modal open={Boolean(selected)} title="Gỡ công bố" onClose={onClose}>
        {selected && (
          <div className={styles.stack}>
            <p><strong>{selected.title}</strong></p>
            <p>Nội dung sẽ ngừng hiển thị trên Cổng thông tin. Lịch sử và các dữ liệu liên quan vẫn được lưu để tra cứu hoặc khôi phục công bố.</p>
            {feedback}
            <div className={styles.dialogActions}>
              <button type="button" className={styles.secondary} data-tone="danger" onClick={onClose}>Hủy</button>
              <button type="button" className={styles.secondary} data-tone="danger" disabled={busy} onClick={() => void save(selected.id, selected.title, false)}>Xác nhận gỡ công bố</button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
