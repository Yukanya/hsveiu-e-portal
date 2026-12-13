import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_STATE } from '@/lib/operations/fixtures';
import { type OperationsState } from '@/lib/operations/model';
import { awardPoints, pointsFor, cardRank } from '@/lib/operations/points';
import { cardRequest } from '@/lib/operations/member-card';
import { signPreviewCard, verifyCard } from '@/lib/server/member-card';
import { requestPosition, decidePosition, saveAchievement, positionUnits } from '@/lib/operations/member-history';
import { profileView, setSharing } from '@/lib/operations/member-social';
import { checkInMember } from '@/lib/operations/workflows';
import { startContest, saveContestAnswer, submitContest, gradeContestEssays } from '@/lib/operations/contests';

const [an, linh] = INITIAL_STATE.members;
const eventId = 'mau-tap-huan';
const actor = (id: string) => INITIAL_STATE.accounts.find((item) => item.id === id)!;

test('Sáu hạng thẻ dùng đúng biên nguyên, không cần huy hiệu', () => {
  assert.deepEqual(
    [0, 1, 2, 30, 31, 50, 51, 100, 101, 200, 201, 3000].map((n) => cardRank(n).name),
    [
      'Standard',
      'Standard',
      'Bronze',
      'Bronze',
      'Silver',
      'Silver',
      'Titanium',
      'Titanium',
      'Gold',
      'Gold',
      'Diamond',
      'Diamond',
    ]
  );
});

test('Điểm danh thành công cộng một lần, không tính lại theo cấu hình hoặc năm', () => {
  const state = structuredClone(INITIAL_STATE);
  state.checkins = [{ eventId, until: 100, code: 'valid', closed: false }];
  const event = state.content.find((row) => row.id === eventId)!;
  event.hsvPoints = 31;
  assert.throws(() => checkInMember(state, an.id, 'valid', 100));
  assert.throws(() => checkInMember(state, linh.id, 'valid', 1));
  assert.equal(pointsFor(state, an.id), 0);
  const next = checkInMember(state, an.id, 'valid', 90);
  assert.throws(() => checkInMember(next, an.id, 'valid', 91));
  event.hsvPoints = 101;
  assert.equal(awardPoints(next, an.id, eventId, 101), next);
  assert.equal(pointsFor({ ...next, content: [] }, an.id), 31);
  assert.equal(pointsFor(next, linh.id), 0);
  for (const points of [0, -1, 1.5, Infinity]) assert.equal(awardPoints(state, an.id, eventId, points), state);
});

test('Chỉ tính lượt thi mới đã đạt, kể cả tự luận. Lượt thi sau không cộng trùng', () => {
  let state: OperationsState = structuredClone(INITIAL_STATE);
  const now = Date.parse('2026-12-06T08:00:00+07:00');
  state.content.push({
    id: 'essay',
    kind: 'contest',
    status: 'published',
    visibility: 'public',
    date: '2026-12-06',
    end: '2026-12-07',
    title: 'Thi',
    description: '',
    history: [],
    maxAttempts: 4,
    hsvPoints: 11,
    contestQuestions: [{ id: 'q', type: 'essay', prompt: 'Ý kiến', options: [], correctIndexes: [] }],
  });
  for (const [index, score] of [100, 50, 80, 100].entries()) {
    state = startContest(state, an, 'essay', now);
    const attempt = state.contestAttempts!.at(-1)!;
    if (!index) delete attempt.hsvPoints; // older attempt
    state = saveContestAnswer(state, an.id, attempt.id, 'q', 'Bài thi', now);
    state = submitContest(state, an.id, attempt.id, now);
    assert.equal(pointsFor(state, an.id), index === 3 ? 11 : 0);
    state = gradeContestEssays(state, actor('pt_tgpt'), attempt.id, { q: score });
    assert.equal(pointsFor(state, an.id), index >= 2 ? 11 : 0);
  }
});

test('Thẻ ký chỉ chứa ảnh chụp thông tin tối thiểu với Chi hội đã xác nhận', () => {
  const state = structuredClone(INITIAL_STATE);
  const key = crypto.randomUUID();
  assert.equal(cardRequest(state, linh), undefined);
  const input = cardRequest(state, an)!;
  assert.equal(signPreviewCard({ ...input, unit: { ...input.unit, kind: 'club' } }, key), null);
  assert.equal(signPreviewCard({ ...input, membership: { ...input.membership, memberId: linh.id } }, key), null);
  const token = signPreviewCard(input, key)!;
  input.points = 99;
  assert.deepEqual(verifyCard(token, key), {
    name: an.name,
    studentId: an.studentId,
    branch: input.unit.name,
    rank: 'Standard',
  });
  assert.equal(verifyCard('x' + token, key), null);
  assert.equal(verifyCard(token, crypto.randomUUID()), null);
  state.units.find((row) => row.id === input.unit.id)!.archived = true;
  assert.equal(cardRequest(state, an), undefined);
});

test('Chức vụ độc lập với sinh hoạt, chỉ TCXDH duyệt, chia sẻ hai mục riêng biệt', () => {
  let state: OperationsState = structuredClone(INITIAL_STATE);
  const branch = positionUnits(state).find((row) => row.name === 'Chi hội 25CNTT01')!;
  assert.throws(() => requestPosition(state, linh, branch.id, 'Chủ tịch'));
  state = requestPosition(state, linh, branch.id, 'Chi hội Phó');
  assert.throws(() => requestPosition(state, linh, branch.id, 'Chi hội Phó'));
  const id = state.positions![0].id;
  state = requestPosition(state, linh, 'school:office', 'Chánh Văn phòng');
  const award = { id: '1', title: 'Giải nhất', unit: 'EIU', date: '2026-12' };
  assert.throws(() => saveAchievement(state, linh, { ...award, date: '2026-13' }));
  state = saveAchievement(state, linh, award);
  assert.throws(() => decidePosition(state, actor('ct'), id, true, ''));
  state = decidePosition(state, actor('tcxdh'), id, true, 'Duyệt nội bộ');
  assert.equal(cardRequest(state, linh), undefined);
  const view = () => profileView(state, linh, 'guest');
  assert.deepEqual(view().positions, []);
  assert.deepEqual(view().achievements, []);
  state = setSharing(state, linh, 'enable', ['positions']);
  assert.deepEqual(view().positions, [{ role: 'Chi hội Phó', unitName: branch.name }]);
  assert.deepEqual(view().achievements, []);
  state = setSharing(state, linh, 'fields', ['achievements']);
  assert.deepEqual(view().positions, []);
  assert.deepEqual(view().achievements, [award]);
  assert.equal(state.memberships.length, INITIAL_STATE.memberships.length);
});
