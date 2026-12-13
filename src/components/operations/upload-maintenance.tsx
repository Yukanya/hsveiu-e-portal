'use client';

import { useState } from 'react';
import { scanLegacyUploads, removeLegacyUploads, type FileSummary } from '@/lib/operations/uploads';
import { Modal, styles, useChange } from './ui';

export function UploadMaintenance() {
  const [scan, setScan] = useState<FileSummary>();
  const { run, feedback } = useChange();
  const [busy, setBusy] = useState(false);
  async function inspect() {
    setBusy(true);
    await run(async () => setScan(await scanLegacyUploads()), '');
    setBusy(false);
  }
  async function remove() {
    if (!scan) return;
    setBusy(true);
    await run(async () => {
      await removeLegacyUploads(scan.refs);
      setScan(undefined);
    }, 'Đã dọn tệp cũ không còn sử dụng trên trình duyệt này.');
    setBusy(false);
  }
  return (
    <div className={styles.padded}>
      <button type="button" className={styles.secondary} disabled={busy} onClick={inspect}>
        Kiểm tra tệp cũ trên máy
      </button>
      {!scan && feedback}
      <Modal open={!!scan} title="Tệp cũ không còn sử dụng" onClose={() => setScan(undefined)}>
        {scan && (
          <div className={styles.stack}>
            <p>
              {scan.refs.length} tệp · {scan.bytes.toLocaleString('vi-VN')} byte trên trình duyệt này.
            </p>
            <p>Các tệp còn trong hồ sơ, bản nháp hoặc lịch sử được giữ lại. Tệp đã xóa không thể khôi phục.</p>
            {feedback}
            <div className={styles.actions}>
              <button type="button" className={styles.secondary} onClick={() => setScan(undefined)}>
                Đóng
              </button>
              {!!scan.refs.length && (
                <button type="button" disabled={busy} className={styles.primary} onClick={remove}>
                  Xác nhận dọn tệp
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
