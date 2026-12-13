import { FieldErrors } from '@/lib/operations/field-errors';
import type { Account, ActivityEntry, OperationsState } from '@/lib/operations/model';
import { canOperate, isCalendarDate } from '@/lib/operations/workflows';

export const activityTypes: Record<number, string> = {
  1: 'Đăng cai tổ chức',
  2: 'Tham gia với đơn vị khác',
  3: 'Hoạt động của đơn vị',
};
export const activityScales: Record<number, string> = {
  1: 'Cấp Thành phố',
  2: 'Cấp cụm',
  3: 'Cấp Đơn vị',
  4: 'Cấp cơ sở trực thuộc',
  5: 'Cấp Chi đoàn / Chi hội / Liên đội',
  6: 'Cấp Trung ương',
  7: 'Cấp CLB, đội nhóm',
};
export const metricNames = [
  'Số công trình thanh niên',
  'Số phần việc thanh niên',
  'Số lớp học tập / tập huấn / bồi dưỡng',
  'Số tin/bài',
  'Số cá nhân được tuyên dương',
  'Số tập thể được tuyên dương',
  'Số đoàn viên được kết nạp',
  'Số đảng viên được kết nạp',
  'Số chi đoàn được thành lập',
  'Số chi đoàn ngoài nhà nước được thành lập',
];
function validLinks(urls: string[]) {
  return (
    urls.length > 0 &&
    urls.every((raw) => {
      try {
        return /^https?:\/\//i.test(raw) && ['http:', 'https:'].includes(new URL(raw).protocol);
      } catch {
        return false;
      }
    })
  );
}
const whole = (n?: number) => n !== undefined && Number.isSafeInteger(n) && n >= 0;

export function saveActivity(state: OperationsState, account: Account, row: ActivityEntry) {
  if (!canOperate(account, 'pt_tgpt')) throw new Error('Tài khoản chưa có quyền cập nhật sổ hoạt động.');
  const previous = state.activityRegister.find((entry) => entry.id === row.id);
  if ((previous?.updatedAt ?? '') !== row.updatedAt)
    throw new Error('Hoạt động đã thay đổi. Mở lại để chỉnh sửa.');
  const errors: Record<string, string> = {};
  for (const key of ['title', 'organizer', 'summary', 'evaluation'] as const)
    if (!row[key].trim()) errors[key] = 'Điền thông tin vào ô này.';
  if (!activityTypes[row.type]) errors.type = 'Chọn loại hoạt động.';
  if (!activityScales[row.scale]) errors.scale = 'Chọn quy mô hoạt động.';
  if (!isCalendarDate(row.start)) errors.start = 'Chọn ngày bắt đầu hợp lệ.';
  if (!isCalendarDate(row.end) || row.end < row.start)
    errors.end = 'Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.';
  if (!whole(row.participants)) errors.participants = 'Nhập số người là số nguyên không âm.';
  if (row.budget !== undefined && !whole(row.budget))
    errors.budget = 'Nhập số tiền bằng đồng, là số nguyên không âm.';
  if (row.summary.length > 7000) errors.summary = 'Tóm tắt tối đa 7.000 ký tự.';
  for (const key of ['documents', 'evidence'] as const)
    if (!validLinks(row[key])) errors[key] = 'Nhập đường dẫn HTTP hoặc HTTPS hợp lệ, mỗi dòng một đường dẫn.';
  const seen = new Set<string>();
  if (row.metrics.length > 2) errors.metric1 = 'Chọn tối đa hai chỉ tiêu.';
  row.metrics.forEach((metric, i) => {
    if (!metric) return;
    if (!metricNames.includes(metric.name) || seen.has(metric.name))
      errors['metric' + i] = 'Chọn tối đa hai chỉ tiêu khác nhau.';
    if (!whole(metric.value)) errors['value' + i] = 'Nhập số nguyên không âm.';
    seen.add(metric.name);
  });
  if (Object.keys(errors).length) throw new FieldErrors(errors);
  const modified = Math.max(Date.now(), previous ? Date.parse(previous.updatedAt) + 1 : 0);
  const saved = { ...row, updatedAt: new Date(modified).toISOString() };
  return {
    ...state,
    activityRegister: [saved, ...state.activityRegister.filter((entry) => entry.id !== row.id)],
  };
}

export function activityWorkbook(rows: ActivityEntry[]) {
  const headings = [
    'Loại hoạt động',
    'Quy mô hoạt động',
    'Tên hoạt động',
    'Đơn vị tổ chức',
    'Ngày bắt đầu',
    'Ngày kết thúc',
    'Đơn vị phối hợp',
    'Số lượng tham gia',
    'Tổng kinh phí (VNĐ)',
    'Link văn bản',
    'Link minh chứng',
    'Số liệu khác 1',
    'Giá trị 1',
    'Số liệu khác 2',
    'Giá trị 2',
    'Tóm tắt hoạt động',
    'Đánh giá hiệu quả hoạt động',
  ];
  const header = (labels: string[]) =>
    labels.map((value) => ({
      value,
      fontWeight: 'bold' as const,
      backgroundColor: '#133F68',
      color: '#FFFFFF',
    }));
  const data = rows.map((r) => [
    r.type,
    r.scale,
    r.title,
    r.organizer,
    r.start,
    r.end,
    r.partner,
    r.participants,
    r.budget ?? null,
    r.documents.join('\n'),
    r.evidence.join('\n'),
    r.metrics[0]?.name ?? null,
    r.metrics[0]?.value ?? null,
    r.metrics[1]?.name ?? null,
    r.metrics[1]?.value ?? null,
    r.summary,
    r.evaluation,
  ]);
  const legend = (label: string, values: Record<number, string>) =>
    Object.entries(values).map(([code, name]) => [label, Number(code), name]);
  return [
    {
      sheet: 'Hoạt động',
      data: [header(headings), ...data],
      columns: headings.map((_, i) => ({ width: [2, 3, 9, 10, 15, 16].includes(i) ? 42 : 20 })),
    },
    {
      sheet: 'Bảng mã',
      data: [
        header(['Trường', 'Mã', 'Giá trị']),
        ...legend('Loại hoạt động', activityTypes),
        ...legend('Quy mô hoạt động', activityScales),
      ],
      columns: [{ width: 24 }, { width: 10 }, { width: 38 }],
    },
  ];
}
