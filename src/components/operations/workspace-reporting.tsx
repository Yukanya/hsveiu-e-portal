'use client';

import { useState, type ReactNode } from 'react';
import { Eye, Plus } from 'lucide-react';
import {
  dayLabel,
  type Account,
  type OperationsState,
  type ReportRequest,
  type ReportVersion,
  type SubmittedReport,
} from '@/lib/operations/model';
import { canOperate } from '@/lib/operations/workflows';
import {
  extendDeadline,
  reportStatus,
  reviewReport,
  visibleReport,
  visibleRequest,
} from '@/lib/operations/reporting';
import {
  DetailAttributes,
  Empty,
  Field,
  FileLinks,
  History,
  Modal,
  OfficeForm,
  Section,
  styles,
  textField,
  useChange,
} from './ui';
import { ReportEditor, RequestEditor } from './workspace-report-forms';

function ReportTable({
  headings,
  children,
  empty,
}: {
  headings: string[];
  children: ReactNode[];
  empty: string;
}) {
  return children.length ? (
    <div className={styles.tableWrap}>
      <table className={styles.table + ' ' + styles.reportTable}>
        <thead>
          <tr>
            {headings.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  ) : (
    <Empty>{empty}</Empty>
  );
}
function Version({ version, request }: { version: ReportVersion; request?: ReportRequest }) {
  const text = [
    ['Nội dung', version.description],
    ['Kỳ báo cáo', version.period],
    ['Kết quả', version.result],
    ['Kiến nghị', version.suggestions],
  ];
  return (
    <div className={styles.stack}>
      {text
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label}>
            <strong>{label}</strong>
            <p className={styles.preserveLines}>{value}</p>
          </div>
        ))}
      {request?.questions.map((q) => {
        const answer = version.answers[q.id];
        return (
          <div key={q.id}>
            <strong>{q.label}</strong>
            {Array.isArray(answer) && answer.length ? (
              <FileLinks files={answer} />
            ) : (
              <p className={styles.preserveLines}>{(typeof answer === 'string' && answer) || '—'}</p>
            )}
          </div>
        );
      })}
      <FileLinks files={version.attachments} />
    </div>
  );
}

function SubmissionDetail({
  report,
  request,
  manager,
  unitName,
  account,
  onEdit,
}: {
  report: SubmittedReport;
  request?: ReportRequest;
  manager: boolean;
  unitName: string;
  account: Account;
  onEdit: () => void;
}) {
  const version = report.versions.at(-1)!;
  const { edit, feedback } = useChange();
  const [returning, setReturning] = useState<'pointer' | 'keyboard'>();
  return (
    <div className={styles.stack} data-expandable-report={manager || undefined}>
      <DetailAttributes>
        {Object.entries({
          'Cơ sở gửi': unitName,
          'Hình thức': request ? 'Theo yêu cầu' : 'Tự phát',
          'Trạng thái': reportStatus[report.status],
          'Lần nộp gần nhất':
            new Date(version.at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) +
            (version.late ? ' · Nộp trễ' : ''),
        }).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </DetailAttributes>
      <Version version={version} request={request} />
      {report.versions.slice(0, -1).map((v, i) => (
        <details key={i}>
          <summary>
            Lần nộp {i + 1} · {new Date(v.at).toLocaleString('vi-VN')}
            {v.late && ' · Nộp trễ'}
          </summary>
          <Version version={v} request={request} />
        </details>
      ))}
      <History entries={report.history} expanded />
      {manager && report.status === 'submitted' && (
        <OfficeForm
          className={styles.form}
          data-motion={returning}
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const reason = textField(new FormData(form), 'reason');
            const status = returning ? 'returned' : 'approved';
            if (
              await edit(
                (s) => reviewReport(s, account, report.id, status, reason, report.history.length),
                'Đã cập nhật báo cáo.',
                form
              )
            )
              setReturning(undefined);
          }}
        >
          {returning && (
            <Field label="Nội dung yêu cầu bổ sung">
              <textarea name="reason" required />
            </Field>
          )}
          <div className={styles.dialogActions}>
            {returning ? (
              <>
                <button data-tone="supplement" className={styles.secondary}>
                  Gửi yêu cầu bổ sung
                </button>
                <button type="button" className={styles.secondary} onClick={() => setReturning(undefined)}>
                  Quay lại
                </button>
              </>
            ) : (
              <>
                <button className={styles.primary}>Duyệt báo cáo</button>
                <button
                  type="button"
                  data-tone="supplement"
                  className={styles.secondary}
                  onClick={(event) => setReturning(event.detail > 0 ? 'pointer' : 'keyboard')}
                >
                  Trả bổ sung
                </button>
              </>
            )}
          </div>
        </OfficeForm>
      )}
      {!manager && report.status === 'returned' && (
        <button className={styles.primary} onClick={onEdit}>
          Bổ sung báo cáo
        </button>
      )}
      {feedback}
    </div>
  );
}

function RequestDetail({
  request,
  reports,
  state,
  account,
  manager,
  open,
  onSubmit,
}: {
  request: ReportRequest;
  reports: SubmittedReport[];
  state: OperationsState;
  account: Account;
  manager: boolean;
  open: (id: string) => void;
  onSubmit: () => void;
}) {
  const [extend, setExtend] = useState<'pointer' | 'keyboard'>();
  const { edit, feedback } = useChange();
  const own = reports.find((r) => r.unitId === account.unitId);
  return (
    <div className={styles.stack} data-expandable-report={manager || undefined}>
      <DetailAttributes>
        <div>
          <dt>Hạn báo cáo</dt>
          <dd>{dayLabel(request.deadline)}</dd>
        </div>
        {manager && (
          <div>
            <dt>Tiến độ nộp</dt>
            <dd>
              {reports.length} / {request.unitIds.length} cơ sở
            </dd>
          </div>
        )}
      </DetailAttributes>
      <p className={styles.preserveLines}>{request.description}</p>
      <FileLinks files={request.attachments} />
      {request.questions.length > 0 && (
        <div>
          <strong>Mẫu trả lời</strong>
          <ol>
            {request.questions.map((q) => (
              <li key={q.id}>
                {q.label}
                {q.required && ' *'}
              </li>
            ))}
          </ol>
        </div>
      )}
      {manager ? (
        <>
          <ReportTable headings={['Cơ sở nhận', 'Trạng thái', 'Bài nộp']} empty="Chưa có nơi nhận.">
            {request.unitIds.map((id) => {
              const report = reports.find((r) => r.unitId === id);
              return (
                <tr key={id}>
                  <th scope="row">{state.units.find((u) => u.id === id)?.name ?? id}</th>
                  <td data-label="Trạng thái">
                    {report ? reportStatus[report.status] : 'Chưa nộp'}
                    {report?.versions.at(-1)?.late && ' · Nộp trễ'}
                  </td>
                  <td>
                    {report ? (
                      <button className={styles.secondary} onClick={() => open(report.id)}>
                        Xem bài
                      </button>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              );
            })}
          </ReportTable>
          {extend ? (
            <OfficeForm
              className={styles.form}
              data-motion={extend}
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                if (
                  await edit(
                    (s) => extendDeadline(s, account, request.id, textField(new FormData(form), 'deadline')),
                    'Đã gia hạn.',
                    form
                  )
                )
                  setExtend(undefined);
              }}
            >
              <Field label="Hạn báo cáo mới">
                <input type="date" name="deadline" required min={request.deadline} />
              </Field>
              <button className={styles.primary}>Lưu hạn mới</button>
            </OfficeForm>
          ) : (
            <button className={styles.secondary} onClick={(event) => setExtend(event.detail > 0 ? 'pointer' : 'keyboard')}>
              Gia hạn báo cáo
            </button>
          )}
        </>
      ) : own ? (
        <button className={styles.secondary} onClick={() => open(own.id)}>
          Xem bài đã gửi
        </button>
      ) : (
        <button className={styles.primary} onClick={onSubmit}>
          Nộp báo cáo
        </button>
      )}
      <History entries={request.history} />
      {feedback}
    </div>
  );
}

export function ReportingPanel({
  account,
  state,
  id,
}: {
  account: Account;
  state: OperationsState;
  id?: string;
}) {
  const creation = useChange();
  const manager = canOperate(account, 'tcxdh');
  const requests = state.reportRequests.filter((r) => visibleRequest(account, r));
  const reports = state.submittedReports.filter((r) => visibleReport(account, r));
  const [selection, setSelection] = useState<string | undefined>(id);
  const [editor, setEditor] = useState<{
    kind: 'request' | 'submit';
    request?: ReportRequest;
    previous?: SubmittedReport;
  }>();
  const request = requests.find((r) => r.id === selection);
  const report = reports.find((r) => r.id === selection);
  const parent = requests.find((r) => r.id === report?.requestId);
  const legacy = state.reports.filter((r) => r.unitId === account.unitId);
  const show = (id: string) => {
    setEditor(undefined);
    setSelection(id);
  };
  const close = () => {
    creation.clearFeedback();
    setEditor(undefined);
    setSelection(undefined);
  };
  const detailButton = (id: string) => (
    <button className={styles.secondary} onClick={() => show(id)}>
      <Eye size={15} />
      Chi tiết
    </button>
  );
  return (
    <div className={styles.stack}>
      {selection && !report && !request && <Empty>Bản ghi không thuộc phạm vi của tài khoản.</Empty>}
      <Section
        title={manager ? 'Yêu cầu đã phát' : 'Yêu cầu từ Ban Tổ chức và Xây dựng Hội'}
        side={
          manager && (
            <button className={styles.primary} onClick={() => setEditor({ kind: 'request' })}>
              <Plus size={16} />
              Tạo yêu cầu
            </button>
          )
        }
      >
        <ReportTable
          headings={['Tiêu đề', 'Hạn báo cáo', manager ? 'Tiến độ nộp' : 'Trạng thái', 'Chi tiết']}
          empty={manager ? 'Chưa phát yêu cầu báo cáo.' : 'Cơ sở chưa nhận được yêu cầu báo cáo.'}
        >
          {requests.map((r) => {
            const matches = reports.filter((s) => s.requestId === r.id);
            return (
              <tr key={r.id}>
                <th scope="row">{r.title}</th>
                <td data-label="Hạn báo cáo">{dayLabel(r.deadline)}</td>
                <td data-label={manager ? 'Tiến độ nộp' : 'Trạng thái'}>
                  {manager
                    ? matches.length + ' / ' + r.unitIds.length + ' cơ sở'
                    : matches[0]
                      ? reportStatus[matches[0].status]
                      : 'Chưa nộp'}
                </td>
                <td>{detailButton(r.id)}</td>
              </tr>
            );
          })}
        </ReportTable>
      </Section>
      <Section
        title={manager ? 'Báo cáo từ cơ sở' : 'Báo cáo đã gửi'}
        side={
          !manager && (
            <button className={styles.primary} onClick={() => setEditor({ kind: 'submit' })}>
              <Plus size={16} />
              Báo cáo tự phát
            </button>
          )
        }
      >
        <ReportTable
          headings={['Tiêu đề', manager ? 'Cơ sở gửi' : 'Hình thức', 'Trạng thái', 'Chi tiết']}
          empty="Chưa có báo cáo đã gửi."
        >
          {reports.map((r) => (
            <tr key={r.id}>
              <th scope="row">{r.versions.at(-1)?.title}</th>
              <td data-label={manager ? 'Cơ sở gửi' : 'Hình thức'}>
                {manager
                  ? state.units.find((u) => u.id === r.unitId)?.name
                  : r.requestId
                    ? 'Theo yêu cầu'
                    : 'Tự phát'}
              </td>
              <td data-label="Trạng thái">
                {reportStatus[r.status]}
                {r.versions.at(-1)?.late && ' · Nộp trễ'}
              </td>
              <td>{detailButton(r.id)}</td>
            </tr>
          ))}
        </ReportTable>
      </Section>
      {legacy.length > 0 && (
        <Section title="Bản ghi cũ">
          <ul className={styles.list}>
            {legacy.map((r) => (
              <li className={styles.padded} key={r.id}>
                <strong>{r.title}</strong>
                <p>{r.period}</p>
                <p className={styles.preserveLines}>{r.description}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Modal
        key={editor?.kind ?? selection}
        open={!!(editor || request || report)}
        wide
        onClose={close}
        title={
          editor?.kind === 'request'
            ? 'Tạo yêu cầu báo cáo'
            : editor
              ? editor.previous
                ? 'Bổ sung báo cáo'
                : editor.request
                  ? 'Nộp báo cáo'
                  : 'Báo cáo tự phát'
              : (request?.title ?? report?.versions.at(-1)?.title ?? 'Báo cáo')
        }
      >
        {!editor && creation.feedback}
        {editor?.kind === 'request' ? (
          <RequestEditor changes={creation} account={account} state={state} saved={show} />
        ) : editor ? (
          <ReportEditor changes={creation} account={account} request={editor.request} previous={editor.previous} saved={show} />
        ) : request ? (
          <RequestDetail
            request={request}
            state={state}
            account={account}
            manager={manager}
            reports={reports.filter((r) => r.requestId === request.id)}
            open={(id) => { creation.clearFeedback(); show(id); }}
            onSubmit={() => setEditor({ kind: 'submit', request })}
          />
        ) : (
          report && (
            <SubmissionDetail
              account={account}
              manager={manager}
              report={report}
              request={parent}
              unitName={state.units.find((u) => u.id === report.unitId)?.name ?? report.unitId}
              onEdit={() => { creation.clearFeedback(); setEditor({ kind: 'submit', request: parent, previous: report }); }}
            />
          )
        )}
      </Modal>
    </div>
  );
}
