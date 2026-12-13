import type {
  Account,
  OperationsState,
  ReportQuestion,
  ReportRequest,
  ReportVersion,
  SubmittedReport,
} from '@/lib/operations/model';
import { dayLabel, localDay } from '@/lib/operations/model';
import { FieldErrors } from '@/lib/operations/field-errors';
import { canOperate, isCalendarDate } from '@/lib/operations/workflows';

export const questionTypes = {
  short: 'Văn bản ngắn',
  long: 'Văn bản dài',
  number: 'Số',
  date: 'Ngày',
  choice: 'Chọn một đáp án',
  files: 'Tải tệp',
};
export const reportStatus = { submitted: 'Chờ duyệt', returned: 'Trả bổ sung', approved: 'Đã duyệt' };
function error(field: string, message: string): never {
  throw new FieldErrors({ [field]: message });
}
function checkManager(account: Account) {
  if (!canOperate(account, 'tcxdh')) throw new Error('Tài khoản chưa có quyền xử lý báo cáo.');
}
const history = (account: Account, action: string, note?: string) => ({
  actor: account.id,
  action,
  note,
  at: new Date().toISOString(),
});

export function visibleRequest(account: Account, request: ReportRequest) {
  return canOperate(account, 'tcxdh') || (!!account.unitId && request.unitIds.includes(account.unitId));
}
export function visibleReport(account: Account, report: SubmittedReport) {
  return canOperate(account, 'tcxdh') || account.unitId === report.unitId;
}
export function publishRequest(
  state: OperationsState,
  account: Account,
  draft: Omit<ReportRequest, 'history'>
) {
  checkManager(account);
  if (state.reportRequests.some((row) => row.id === draft.id)) return state;
  if (!draft.title.trim()) error('title', 'Nhập tiêu đề yêu cầu.');
  if (!draft.description.trim()) error('description', 'Nhập nội dung yêu cầu.');
  if (!isCalendarDate(draft.deadline) || draft.deadline < localDay())
    error('deadline', 'Chọn hạn báo cáo từ hôm nay.');
  const ids = [...new Set(draft.unitIds)];
  if (!ids.length || ids.some((id) => !state.units.some((unit) => unit.id === id && !unit.archived))) {
    error('audience', 'Chọn ít nhất một cơ sở đang hoạt động và kiểm tra lại nơi nhận.');
  }
  const questions: ReportQuestion[] = draft.questions.map((q) => {
    if (!q.label.trim()) error('label-' + q.id, 'Nhập nội dung câu hỏi.');
    if (!Object.hasOwn(questionTypes, q.kind)) error('kind-' + q.id, 'Chọn loại câu hỏi.');
    const choices = q.kind === 'choice' ? q.choices.map((c) => c.trim()).filter(Boolean) : [];
    if (q.kind === 'choice' && (!choices.length || new Set(choices).size !== choices.length))
      error('choices-' + q.id, 'Nhập các lựa chọn khác nhau, mỗi dòng một lựa chọn.');
    return { ...q, label: q.label.trim(), choices };
  });
  const request = { ...draft, unitIds: ids, questions, history: [history(account, 'Phát yêu cầu báo cáo')] };
  return { ...state, reportRequests: [request, ...state.reportRequests] };
}
export function extendDeadline(state: OperationsState, account: Account, id: string, deadline: string) {
  checkManager(account);
  const request = state.reportRequests.find((r) => r.id === id);
  if (!request) throw new Error('Yêu cầu không còn tồn tại.');
  if (!isCalendarDate(deadline) || deadline <= request.deadline || deadline < localDay())
    error('deadline', 'Chọn ngày muộn hơn hạn hiện tại và từ hôm nay.');
  const entry = history(account, 'Gia hạn báo cáo', dayLabel(deadline));
  return {
    ...state,
    reportRequests: state.reportRequests.map((r) =>
      r === request ? { ...r, deadline, history: [...r.history, entry] } : r
    ),
  };
}

export function submitReport(
  state: OperationsState,
  account: Account,
  id: string,
  requestId: string | undefined,
  data: Omit<ReportVersion, 'at' | 'late'>,
  expectedRevision = 0
) {
  const unit = state.units.find((u) => u.id === account.unitId && !u.archived);
  if (!unit) throw new Error('Chỉ cơ sở đang hoạt động được nộp báo cáo.');
  const request = state.reportRequests.find((r) => r.id === requestId);
  if (requestId && (!request || !visibleRequest(account, request)))
    throw new Error('Yêu cầu không thuộc cơ sở này.');
  const previous = state.submittedReports.find(
    (r) => r.id === id || (!!requestId && r.requestId === requestId && r.unitId === unit.id)
  );
  if (
    previous &&
    (previous.id !== id ||
      previous.unitId !== unit.id ||
      previous.requestId !== requestId ||
      previous.status !== 'returned' ||
      previous.history.length !== expectedRevision)
  )
    throw new Error('Bài đã được xử lý. Mở lại báo cáo để xem trạng thái mới.');
  if (!previous && expectedRevision) throw new Error('Không tìm thấy bài cần bổ sung.');
  if (!request && !data.title.trim()) error('title', 'Nhập tiêu đề báo cáo.');
  if ((!request || !request.questions.length) && !data.description.trim())
    error('description', 'Nhập nội dung báo cáo.');
  for (const q of request?.questions ?? []) {
    const value = data.answers[q.id];
    const missing = Array.isArray(value) ? !value.length : !value?.trim();
    if (missing && q.required) error(q.id, 'Trả lời câu hỏi bắt buộc.');
    if (missing) continue;
    if (q.kind === 'files' && !Array.isArray(value)) error(q.id, 'Chọn tệp để tải lên.');
    if (q.kind !== 'files' && typeof value !== 'string') error(q.id, 'Kiểm tra câu trả lời.');
    if (
      typeof value === 'string' &&
      ((q.kind === 'choice' && !q.choices.includes(value)) ||
        (q.kind === 'date' && !isCalendarDate(value)) ||
        (q.kind === 'number' && !Number.isFinite(Number(value))))
    )
      error(q.id, 'Giá trị chưa hợp lệ.');
  }
  const entry = history(account, previous ? 'Nộp lại báo cáo' : 'Nộp báo cáo');
  const version = {
    ...data,
    title: request?.title ?? data.title,
    at: entry.at,
    late: !!request && localDay() > request.deadline,
  };
  const report: SubmittedReport = {
    id,
    requestId,
    unitId: unit.id,
    status: 'submitted',
    history: [...(previous?.history ?? []), entry],
    versions: [...(previous?.versions ?? []), version],
  };
  return { ...state, submittedReports: [report, ...state.submittedReports.filter((r) => r.id !== id)] };
}
export function reviewReport(
  state: OperationsState,
  account: Account,
  id: string,
  status: 'approved' | 'returned',
  reason: string,
  revision: number
) {
  checkManager(account);
  const report = state.submittedReports.find((r) => r.id === id);
  if (!report || report.status !== 'submitted' || report.history.length !== revision)
    throw new Error('Báo cáo đã thay đổi. Mở lại để xử lý.');
  if (status === 'returned' && !reason.trim()) error('reason', 'Nhập nội dung cơ sở cần bổ sung.');
  const entry = history(account, reportStatus[status], reason.trim());
  return {
    ...state,
    submittedReports: state.submittedReports.map((r) =>
      r === report ? { ...r, status, history: [...r.history, entry] } : r
    ),
  };
}
