'use client';

import { useEffect, useState, useEffectEvent } from 'react';
import { saveOperationsChange, useOperations } from '@/lib/operations/store';
import { submitContest } from '@/lib/operations/contests';
import { DRAFT_PREFIX, finishQuiz, loadContestDraft } from '@/lib/operations/quiz';

// A live page holds its lock even when the student switches tabs.
// Closing the page releases it, including when no unload event was delivered.
export const pageId = typeof window === 'undefined' ? '' : crypto.getRandomValues(new Uint32Array(4)).join('-');
const lock = (id: string) => 'hsv-exam-page:' + id;
const marker = (id: string) => lock(id) + ':closed';

export function useExamExit(active: boolean, end: () => void, requestExit?: (target: HTMLElement) => void) {
  const finish = useEffectEvent(end);
  const ask = useEffectEvent((target: HTMLElement) => {
    if (!requestExit) return false;
    requestExit(target);
    return true;
  });
  useEffect(() => {
    if (!active) return;
    function before(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    function leaving() {
      if (!navigator.locks) localStorage.setItem(marker(pageId), '1');
      finish();
    }
    function link(e: MouseEvent) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      const target = e.target instanceof Element ? e.target.closest('a,button[aria-label="Đăng xuất"]') : null;
      if (
        !target ||
        target.getAttribute('target') === '_blank' ||
        target.hasAttribute('download') ||
        target.getAttribute('href')?.startsWith('#')
      )
        return;
      if (target instanceof HTMLElement && ask(target)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (!window.confirm('Nộp bài và rời cuộc thi? Lượt thi này sẽ được tính.')) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      window.removeEventListener('beforeunload', before);
      finish();
    }
    window.addEventListener('beforeunload', before);
    window.addEventListener('pagehide', leaving);
    window.addEventListener('popstate', leaving);
    document.addEventListener('click', link, true);
    return () => {
      window.removeEventListener('beforeunload', before);
      window.removeEventListener('pagehide', leaving);
      window.removeEventListener('popstate', leaving);
      document.removeEventListener('click', link, true);
    };
  }, [active]);
}

export function ExamRecovery() {
  const { contestAttempts } = useOperations();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let release: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    if (navigator.locks) void navigator.locks.request(lock(pageId), () => held);
    function close() {
      release();
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) location.reload();
    }
    window.addEventListener('pagehide', close);
    window.addEventListener('pageshow', restore);
    return () => {
      window.removeEventListener('pagehide', close);
      window.removeEventListener('pageshow', restore);
      release();
    };
  }, []);
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function recover() {
      try {
        const locks = await navigator.locks?.query();
        if (stopped) return;
        const gone = (owner?: string) =>
          owner &&
          owner !== pageId &&
          (localStorage.getItem(marker(owner)) ||
            (locks && !locks.held?.some((item) => item.name === lock(owner))));
        const now = Date.now();
        let next = Infinity;
        for (const row of contestAttempts ?? []) {
          if (row.submittedAt !== undefined) continue;
          if (row.deadline <= now || gone(row.ownerPage)) {
            await saveOperationsChange((current) => submitContest(current, row.memberId, row.id, now));
          } else next = Math.min(next, row.deadline);
        }
        let pending = false;
        for (const key of Object.keys(localStorage).filter((key) => key.startsWith(DRAFT_PREFIX))) {
          const [member, quiz] = key.slice(DRAFT_PREFIX.length).split(':');
          const draft = loadContestDraft(member, quiz);
          if (!draft || (draft.ownerPage === pageId && !draft.pending)) continue;
          if (draft.pending || draft.endsAt <= now || gone(draft.ownerPage)) {
            try {
              await finishQuiz(member, quiz, draft);
            } catch {
              pending = true;
            }
          } else next = Math.min(next, draft.endsAt);
        }
        if (!stopped) {
          setError(pending ? 'Có bài thi đang chờ nộp. Kiểm tra kết nối rồi thử lại.' : '');
          if (Number.isFinite(next))
            timer = setTimeout(recover, Math.min(10000, Math.max(100, next - Date.now())));
        }
      } catch {
        if (!stopped) setError('Chưa lưu được kết quả thi. Hãy thử lại.');
      }
    }
    function run() {
      clearTimeout(timer);
      void recover();
    }
    function changed(e: StorageEvent) {
      if (e.key?.startsWith('hsv-exam-page:') || e.key?.startsWith(DRAFT_PREFIX)) run();
    }
    run();
    window.addEventListener('online', run);
    window.addEventListener('storage', changed);
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener('online', run);
      window.removeEventListener('storage', changed);
    };
  }, [contestAttempts, retry]);
  return error ? (
    <div role="alert" className="bg-amber-50 p-3 text-center">
      {error}{' '}
      <button className="underline" onClick={() => setRetry(retry + 1)}>
        Thử lại
      </button>
    </div>
  ) : null;
}
