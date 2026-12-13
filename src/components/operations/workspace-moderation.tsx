'use client';

import { useState } from 'react';
import { type Account, type OperationsState, type ViolationReport } from '@/lib/operations/model';
import { canModerate, moderate, reportedContent } from '@/lib/operations/member-social';
import { saveOfficeChange } from '@/lib/operations/store';
import { Empty, Field, History, OfficeForm, Section, styles, textField, useChange } from './ui';
import { Gallery } from './member-profile';

function Report({ state, account, report }: { state: OperationsState; account: Account; report: ViolationReport }) {
  const { run, feedback } = useChange();
  const target = reportedContent(state, report);
  const latest = report.history.at(-1);
  const status =
    latest?.action === 'Ẩn'
      ? 'Đã ẩn'
      : latest?.action === 'Khôi phục'
        ? 'Đã khôi phục'
        : latest
          ? 'Đã giữ nguyên'
          : 'Chờ xử lý';
  const post = state.posts?.find((item) => item.id === report.postId);
  const stillShared = post?.shared && state.profiles?.[post.author]?.shareToken;
  const name = (id: string) => state.members.find((row) => row.id === id)?.name ?? 'Sinh viên EIU';
  const [busy, setBusy] = useState(false);
  return (
    <Section
      id={'report-' + report.id}
      title={`${report.commentId ? 'Bình luận' : 'Bài viết'} · ${name(report.author)}`}
      side={<strong>{status}</strong>}
    >
      <div className={styles.padded}>
        <div className={styles.stack}>
          <p>
            {name(report.reporter)} đã báo cáo ngày{' '}
            {new Date(report.at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
          </p>
          <p className={styles.longNote}>
            <strong>Lý do</strong> · {report.reason}
          </p>
          <div className={styles.detailHead}>
            <h3>Nội dung khi báo cáo</h3>
          </div>
          {report.snapshot.text && <p className={styles.longNote}>{report.snapshot.text}</p>}
          <Gallery images={report.snapshot.images} />
          {report.snapshot.milestone && <p>Dấu mốc · {report.snapshot.milestone}</p>}
          {!target && <p>Tác giả đã xóa nội dung này.</p>}
          {stillShared && target && target.text !== report.snapshot.text && (
            <p className={styles.longNote}>Nội dung hiện tại · {target.text}</p>
          )}
          {report.history.length > 0 && <History entries={report.history} />}
          {(target || !latest) && (
            <OfficeForm
              key={report.history.length}
              className={styles.form}
              onSubmit={async (e) => {
                e.preventDefault();
                const action = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value');
                if (action !== 'Ẩn' && action !== 'Khôi phục' && action !== 'Giữ nguyên') return;
                const reason = textField(new FormData(e.currentTarget), 'reason');
                setBusy(true);
                await run(
                  () =>
                    saveOfficeChange(account.id, (current, actor) =>
                      moderate(current, actor, report.id, action, reason, report.history.length)
                    ),
                  'Đã ghi nhận kết quả xử lý.'
                );
                setBusy(false);
              }}
            >
              <Field label="Lý do xử lý" support="Người báo cáo và tác giả sẽ thấy phản hồi này.">
                <textarea name="reason" required rows={2} maxLength={1000} />
              </Field>
              <div className={styles.actions}>
                {target?.hidden ? (
                  <button className={styles.primary} value="Khôi phục" disabled={busy}>
                    Khôi phục
                  </button>
                ) : (
                  <>
                    {(!latest || !target) && (
                      <button className={styles.primary} value="Giữ nguyên" disabled={busy}>
                        Giữ nguyên
                      </button>
                    )}
                    {target && (
                      <button className={styles.secondary} value="Ẩn" disabled={busy}>
                        Ẩn nội dung
                      </button>
                    )}
                  </>
                )}
              </div>
            </OfficeForm>
          )}
          {feedback}
        </div>
      </div>
    </Section>
  );
}

export function ModerationPanel({ state, account }: { state: OperationsState; account: Account }) {
  if (!canModerate(account)) return <Empty>Chưa có quyền truy cập.</Empty>;
  const reports = [...(state.violations ?? [])].sort(
    (a, b) => Number(!!a.history.length) - Number(!!b.history.length)
  );
  return (
    <div className={styles.stack}>
      {!reports.length && <Empty>Chưa có báo cáo vi phạm.</Empty>}
      {reports.map((report) => (
        <Report key={report.id} report={report} account={account} state={state} />
      ))}
    </div>
  );
}
