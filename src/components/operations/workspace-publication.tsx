'use client';

import { useState } from 'react';
import { saveOfficeChange } from '@/lib/operations/store';
import { eraseWithdrawnNews, setPublicationVisibility, withdrawnPublications } from '@/lib/operations/publication';
import type { PublicationKind } from '@/lib/operations/publication';
import type { Account, OperationsState } from '@/lib/operations/model';
import { History, Modal, Section, styles, useChange } from './ui';

export function PublicationHistory({ state, id }: { state: OperationsState; id: string }) {
  const entries = state.publicationHistory?.[id];
  return entries?.length ? <History entries={entries} /> : null;
}

export function PublicationControls({
  account,
  state,
  kind,
  selected,
  onClose,
}: {
  account: Account;
  state: OperationsState;
  kind: PublicationKind;
  selected: { id: string; title: string } | null;
  onClose: () => void;
}) {
  const [erasing, setErasing] = useState<{ id: string; title: string } | null>(null);
  const { edit, run, feedback } = useChange();
  const [busy, setBusy] = useState(false);
  const withdrawn = withdrawnPublications(state, kind);

  async function save(id: string, title: string, visible: boolean) {
    setBusy(true);
    const done = await edit(
      (current) => setPublicationVisibility(current, account, kind, id, visible),
      visible ? `Đã khôi phục công bố “${title}”.` : `Đã gỡ công bố “${title}”.`
    );
    setBusy(false);
    if (done && !visible) onClose();
  }

  return (
    <>
      {!selected && !erasing && feedback}
      <Modal open={!!erasing} title="Xóa vĩnh viễn tin tức" onClose={() => setErasing(null)}>
        {erasing && (
          <div className={styles.stack}>
            <p>
              Tin “<strong>{erasing.title}</strong>” sẽ bị xóa vĩnh viễn. Không thể khôi phục nội dung sau khi xóa.
            </p>
            {feedback}
            <div className={styles.dialogActions}>
              <button className={styles.secondary} type="button" onClick={() => setErasing(null)}>
                Hủy
              </button>
              <button
                className={styles.secondary}
                type="button"
                data-tone="danger"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const done = await run(
                    () =>
                      saveOfficeChange(account.id, (current, actor) =>
                        eraseWithdrawnNews(current, actor, erasing.id)
                      ),
                    'Đã xóa vĩnh viễn tin tức.'
                  );
                  setBusy(false);
                  if (done) setErasing(null);
                }}
              >
                Xác nhận xóa vĩnh viễn
              </button>
            </div>
          </div>
        )}
      </Modal>
      {withdrawn.length > 0 && (
        <Section title="Đã gỡ công bố">
          <ul className={styles.list}>
            {withdrawn.map((item) => (
              <li key={item.id} className={styles.padded}>
                <div className={styles.actions}>
                  <strong>{item.title}</strong>
                  <button
                    type="button"
                    className={styles.secondary}
                    disabled={busy}
                    onClick={() => void save(item.id, item.title, true)}
                  >
                    Khôi phục công bố
                  </button>
                  {kind === 'news' && account.id === 'tg_tgpt' && (
                    <button
                      type="button"
                      className={styles.secondary}
                      data-tone="danger"
                      disabled={busy}
                      onClick={() => setErasing(item)}
                    >
                      Xóa vĩnh viễn
                    </button>
                  )}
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
            <p>
              <strong>{selected.title}</strong>
            </p>
            <p>
              Nội dung sẽ ngừng hiển thị trên Cổng thông tin. Lịch sử và các dữ liệu liên quan vẫn được lưu để tra
              cứu hoặc khôi phục công bố.
            </p>
            {feedback}
            <div className={styles.dialogActions}>
              <button type="button" className={styles.secondary} data-tone="danger" onClick={onClose}>
                Hủy
              </button>
              <button
                type="button"
                className={styles.secondary}
                data-tone="danger"
                disabled={busy}
                onClick={() => void save(selected.id, selected.title, false)}
              >
                Xác nhận gỡ công bố
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
