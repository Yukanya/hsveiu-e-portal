'use client';

import { ExamRecovery } from './exam-session';
import { previewEnabled, useStorageFailure } from '@/lib/operations/store';
import { type ReactNode } from 'react';
import styles from './operations.module.css';

export function StorageGuard({ children }: { children: ReactNode }) {
  const failure = useStorageFailure();
  // Card verification is independent of the review database on the scanning device.
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/the-hoi-vien/')) return children;
  if (!failure)
    return (
      <>
        {previewEnabled && <ExamRecovery />}
        {children}
      </>
    );
  const raw = failure.raw;
  function download() {
    const url = URL.createObjectURL(new Blob([raw ?? ''], { type: 'application/octet-stream' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hsv-eiu-phuc-hoi.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <main id="main-content" className="mx-auto my-16 max-w-xl bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold text-[#02294E]">Cần khôi phục dữ liệu</h1>
      <p role="alert" className="my-4">
        {failure.message} Hãy kiểm tra quyền lưu trữ của trình duyệt rồi thử lại.
      </p>
      {raw && <p className="mb-5">Bản phục hồi chứa dữ liệu cá nhân. Hãy giữ tệp ở nơi riêng tư.</p>}
      <div className="flex flex-wrap gap-3">
        <button className={styles.primary} onClick={() => location.reload()}>
          Thử lại
        </button>
        {raw && (
          <button className={styles.secondary} onClick={download}>
            Tải dữ liệu để phục hồi
          </button>
        )}
      </div>
    </main>
  );
}
