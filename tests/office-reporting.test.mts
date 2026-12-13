import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_STATE } from '@/lib/operations/fixtures';
import { localDay, type ActivityEntry, type Unit } from '@/lib/operations/model';
import { branchNumber, compareUnits } from '@/lib/operations/unit-directory';
import {
  extendDeadline,
  publishRequest,
  reviewReport,
  submitReport,
  visibleReport,
  visibleRequest,
} from '@/lib/operations/reporting';
import { saveActivity, activityWorkbook } from '@/lib/operations/activity-register';
import { notificationsForAccount } from '@/lib/operations/workflows';

const actor = (id: string) => INITIAL_STATE.accounts.find((a) => a.id === id)!;
const manager = actor('tcxdh');
const branch = actor('ch_25cntt01');
const club = actor('clb_sv5t');
const request = {
  id: 'request-one',
  title: 'Báo cáo tháng',
  deadline: localDay(),
  description: 'Điền số liệu',
  attachments: [],
  unitIds: [branch.unitId!, branch.unitId!],
  questions: [{ id: 'count', label: 'Số lượt', required: true, kind: 'number' as const, choices: [] }],
};
const answer = {
  title: '',
  description: '',
  period: '',
  result: '',
  suggestions: '',
  attachments: [],
  answers: { count: '0' },
};

test('Sắp cơ sở theo thứ tự nghiệp vụ và STT bằng số cả với mã Chi hội cũ', () => {
  const units: Unit[] = [
    { id: '2', name: 'Chi hội 25CNTT10', kind: 'branch' },
    { id: '1', name: 'Chi hội 25CNTT02', kind: 'branch' },
    { id: '4', name: 'CLB A', kind: 'club', clubCategory: 'CONG_DONG' },
    { id: '3', name: 'Đội Z', kind: 'club', unitSubType: 'doi', clubCategory: 'HOC_THUAT' },
    { id: '0', name: 'Chi hội 26QTKD01', kind: 'branch' },
  ];
  assert.equal(branchNumber(units[1]), '02');
  assert.deepEqual(
    units.sort(compareUnits).map((u) => u.id),
    ['0', '1', '2', '3', '4']
  );
});

test('Phát yêu cầu, chốt mẫu và nơi nhận, gia hạn đến cả cơ sở chưa có tài khoản', () => {
  const pending = INITIAL_STATE.units.find((u) => !INITIAL_STATE.accounts.some((a) => a.unitId === u.id))!;
  const draft = { ...request, unitIds: [...request.unitIds, pending.id] };
  assert.throws(() => publishRequest(INITIAL_STATE, branch, draft));
  assert.throws(() => publishRequest(INITIAL_STATE, manager, { ...draft, unitIds: [] }));
  const state = publishRequest(INITIAL_STATE, manager, draft);
  const published = state.reportRequests[0];
  assert.deepEqual(published.unitIds, [branch.unitId, pending.id]);
  assert.equal(visibleRequest(club, published), false);
  assert.equal(visibleRequest({ id: 'new', name: pending.name, unitId: pending.id }, published), true);
  const extended = extendDeadline(state, actor('ct'), request.id, localDay(2));
  assert.deepEqual(extended.reportRequests[0].questions, published.questions);
  assert.throws(() => extendDeadline(extended, manager, request.id, localDay(1)));
  assert.equal(notificationsForAccount(extended, branch).filter((n) => n.itemId === request.id).length, 2);
  assert.equal(notificationsForAccount(extended, club).filter((n) => n.itemId === request.id).length, 0);
});

test('Một bài theo yêu cầu, nộp trễ, trả bổ sung giữ phiên bản và chỉ đúng cơ sở được xem', () => {
  let state = publishRequest(INITIAL_STATE, manager, request);
  state = { ...state, reportRequests: state.reportRequests.map((r) => ({ ...r, deadline: localDay(-1) })) };
  assert.throws(() => submitReport(state, club, 'r', request.id, answer));
  assert.throws(() => submitReport(state, branch, 'r', request.id, { ...answer, answers: {} }));
  state = submitReport(state, branch, 'r', request.id, answer);
  assert.equal(state.submittedReports[0].versions[0].late, true);
  assert.equal(visibleReport(club, state.submittedReports[0]), false);
  assert.throws(() => submitReport(state, branch, 'duplicate', request.id, answer));
  assert.throws(() => reviewReport(state, manager, 'r', 'returned', '', 1));
  state = reviewReport(state, manager, 'r', 'returned', 'Bổ sung số liệu', 1);
  assert.throws(() => submitReport(state, branch, 'r', request.id, answer, 1));
  state = submitReport(state, branch, 'r', request.id, { ...answer, answers: { count: '12' } }, 2);
  state = reviewReport(state, actor('ct'), 'r', 'approved', '', 3);
  assert.deepEqual(
    state.submittedReports[0].versions.map((v) => v.answers.count),
    ['0', '12']
  );
  assert.throws(() => submitReport(state, branch, 'r', request.id, answer, 4));
  assert.throws(() => submitReport(state, branch, 's', undefined, answer));
  state = submitReport(state, branch, 's', undefined, {
    ...answer,
    title: 'Đột xuất',
    description: 'Kết quả',
  });
  assert.equal(state.submittedReports[0].requestId, undefined);
});

test('Hoạt động độc lập, kiểm tra giá trị và xuất đủ cột với ngày dạng text', () => {
  const row: ActivityEntry = {
    id: 'event-log',
    type: 3,
    scale: 5,
    title: 'Đợt sinh hoạt',
    start: '2026-01-10',
    end: '2026-01-10',
    organizer: 'Chi hội',
    partner: '',
    participants: 0,
    budget: 0,
    metrics: [],
    documents: ['https://example.org/document'],
    evidence: ['https://example.org/proof'],
    summary: 'Nội dung',
    evaluation: 'Kết quả',
    updatedAt: '',
  };
  assert.throws(() => saveActivity(INITIAL_STATE, manager, row));
  for (const patch of [
    { end: '2026-01-09' },
    { start: '2026-02-30' },
    { participants: -1 },
    { evidence: [] },
    { budget: 1.5 },
    { summary: 'A'.repeat(7001) },
  ]) {
    assert.throws(() => saveActivity(INITIAL_STATE, actor('pt_tgpt'), { ...row, ...patch }));
  }
  const state = saveActivity(INITIAL_STATE, actor('pt_tgpt'), row);
  assert.throws(() => saveActivity(state, actor('ct'), row));
  assert.equal(state.content, INITIAL_STATE.content);
  const [data, legend] = activityWorkbook(state.activityRegister);
  assert.deepEqual(data.data[1].slice(0, 9), [
    3,
    5,
    'Đợt sinh hoạt',
    'Chi hội',
    '2026-01-10',
    '2026-01-10',
    '',
    0,
    0,
  ]);
  assert.equal(legend.data.length, 11);
});

test('Mẫu riêng kiểm tra cả sáu loại trường và giữ minh chứng của từng phiên bản', () => {
  const questions = (['short', 'long', 'number', 'date', 'choice', 'files'] as const).map((kind) => ({
    id: kind,
    label: kind,
    required: true,
    kind,
    choices: kind === 'choice' ? ['Có', 'Chưa'] : [],
  }));
  const state = publishRequest(INITIAL_STATE, manager, { ...request, questions });
  const answers = {
    short: 'Kết quả tháng',
    long: 'Chi tiết',
    number: '0',
    date: '2026-10-20',
    choice: 'Có',
    files: [{ name: 'A.pdf' }, { name: 'B.pdf' }],
  };
  for (const key of ['short', 'long', 'number', 'date', 'choice', 'files']) {
    assert.throws(() =>
      submitReport(state, branch, 's', request.id, { ...answer, answers: { ...answers, [key]: '' } })
    );
  }
  for (const patch of [{ date: '2026-02-30' }, { number: 'x' }, { choice: 'Khác' }, { files: 'A.pdf' }]) {
    assert.throws(() =>
      submitReport(state, branch, 's', request.id, { ...answer, answers: { ...answers, ...patch } })
    );
  }
  const submitted = submitReport(state, branch, 's', request.id, { ...answer, answers });
  assert.deepEqual(submitted.submittedReports[0].versions[0].answers.files, answers.files);
});
