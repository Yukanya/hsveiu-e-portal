import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import jsQR from 'jsqr';
import { DeterministicQrCode } from '@/components/shared/deterministic-qr';
import { buildCertVerifyUrl } from '@/lib/domain-utils';
import { daySegments } from '@/lib/operations/calendar';
import { INITIAL_STATE } from '@/lib/operations/fixtures';
import { cardRequest } from '@/lib/operations/member-card';
import { dayLabel, localDay, type PrivateEvidence, type Ticket } from '@/lib/operations/model';
import { retireUnit, saveRosterMembership, unitDisposition } from '@/lib/operations/organization';
import { eventRegistration } from '@/lib/operations/member-data';
import { saveEvidence } from '@/lib/operations/member-social';
import { lastScore, mergeAttempt } from '@/lib/operations/quiz';
import { parseState } from '@/lib/operations/store';
import { saveContestAnswer, startContest, submitContest } from '@/lib/operations/contests';
import { ticketActions } from '@/lib/operations/workflows';
import { previewCardKey } from '@/lib/server/member-card';

const [an, linh] = INITIAL_STATE.members;

test('Chỉ dùng dữ liệu mẫu khi khóa chưa tồn tại, chặn dữ liệu hỏng', () => {
  assert.equal(parseState(null), INITIAL_STATE);
  for (const raw of ['', '{', 'null', '{}', JSON.stringify({ ...INITIAL_STATE, units: null })])
    assert.throws(() => parseState(raw), /dừng ghi/);
  assert.equal(parseState(JSON.stringify(INITIAL_STATE)).members[0].id, an.id);
});

test('Lưu riêng điểm tốt nhất, đáp án mới nhất và không tăng lượt khi gửi lại', () => {
  const first = {
    contestId: 'test',
    attemptId: 'one',
    correctCount: 5,
    totalQuestions: 5,
    bestScore: 100,
    passed: true,
    attemptsUsed: 1,
    answers: { q1: 1 },
    completedAt: '2026-12-13',
  };
  const second = { ...first, attemptId: 'two', correctCount: 0, bestScore: 0, passed: false, answers: { q1: 0 } };
  const result = mergeAttempt(first, second);
  assert.equal(lastScore(result), 0);
  assert.equal(result.bestScore, 100);
  assert.equal(result.passed, true);
  assert.equal(result.attemptsUsed, 2);
  assert.equal(mergeAttempt(result, second), result);
});

test('Hết giờ chốt từ đáp án trước hạn, chỉ một lượt và một lần cộng HSVPoint', () => {
  let state = structuredClone(INITIAL_STATE);
  const contest = state.content.find((row) => row.id === 'mau-cuoc-thi')!;
  contest.hsvPoints = 8;
  state = startContest(state, an, contest.id, Date.now(), 'page-1');
  const attempt = state.contestAttempts![0];
  state = saveContestAnswer(state, an.id, attempt.id, attempt.questionIds[0], [1], attempt.deadline - 1);
  assert.throws(() => saveContestAnswer(state, an.id, attempt.id, attempt.questionIds[0], [0], attempt.deadline));
  state = submitContest(state, an.id, attempt.id, attempt.deadline + 300);
  assert.equal(submitContest(state, an.id, attempt.id), state);
  assert.equal(state.contestAttempts?.length, 1);
  assert.equal(state.contestAttempts?.[0].submittedAt, attempt.deadline);
  assert.deepEqual(
    state.pointAwards?.map((row) => row.points),
    [8]
  );
});

test('Hết hạn không thêm vào danh sách chờ dù vẫn còn trước giờ tổ chức', () => {
  const state = structuredClone(INITIAL_STATE);
  const event = state.content.find((row) => row.id === 'mau-tap-huan')!;
  event.date = event.end = localDay(1);
  event.capacity = 1;
  event.registrationDeadline = localDay(-1) + 'T23:50';
  assert.throws(() => eventRegistration(state, linh.id, event.id, false));
  event.registrationDeadline = undefined;
  assert.equal(eventRegistration(state, linh.id, event.id, false).registrations.at(-1)?.status, 'waiting');
});

test('Khóa thẻ mẫu chỉ hoạt động khi bật bản mẫu và tách khóa chính thức', () => {
  const saved = { ...process.env };
  try {
    process.env = {
      ...saved,
      NODE_ENV: 'production',
      NEXT_PUBLIC_EIU_REVIEW: '0',
      HSV_PREVIEW_CARD_SIGNING_KEY: 'test',
    };
    assert.equal(previewCardKey(), '');
    process.env.NEXT_PUBLIC_EIU_REVIEW = '1';
    process.env.HSV_CARD_SIGNING_KEY = 'test';
    assert.equal(previewCardKey(), '');
    process.env.HSV_CARD_SIGNING_KEY = 'live';
    assert.equal(previewCardKey(), 'test');
  } finally {
    process.env = saved;
  }
});

test('Quét lại QR GCN và liên kết dài hơn 213 byte, không cắt chuỗi', () => {
  for (const url of [buildCertVerifyUrl('32-001/GCN-HSV'), 'https://example.edu.vn/' + 'abc'.repeat(100)]) {
    const svg = renderToStaticMarkup(DeterministicQrCode({ value: url }));
    const size = Number(svg.match(/viewBox="0 0 (\d+)/)?.[1]) * 6;
    const pixels = new Uint8ClampedArray(size * size * 4).fill(255);
    // Each dark SVG segment from QRCodeSVG is one horizontal run of modules.
    for (const [, x, y, width] of svg.matchAll(/M(\d+)[, ](\d+) ?h(\d+)v1H/g)) {
      for (let row = 0; row < 6; row++) {
        const offset = ((Number(y) * 6 + row) * size + Number(x) * 6) * 4;
        for (let i = 0; i < Number(width) * 6; i++) pixels.fill(0, offset + 4 * i, offset + 4 * i + 3);
      }
    }
    assert.equal(jsQR(pixels, size, size)?.data, url);
  }
  assert.match(renderToStaticMarkup(DeterministicQrCode({ value: 'a'.repeat(2332) })), /role="alert"/);
});

test('Ngày ban hành theo Việt Nam, bảo toàn ngày đã chốt', () => {
  assert.equal(dayLabel('2026-12-12T17:01:00Z'), '13/12/2026');
  assert.equal(dayLabel('2026-12-12T23:59:00Z'), '13/12/2026');
  assert.equal(dayLabel('2026-12-12'), '12/12/2026');
});

test('MSSV không hợp lệ hoặc nhiều Chi hội đều chặn cấp thẻ', () => {
  const state = structuredClone(INITIAL_STATE);
  const branch = cardRequest(state, an)!.unit;
  const other = state.units.find((unit) => unit.kind === 'branch' && unit.id !== branch.id)!;
  const link = { role: 'Hội viên' };
  assert.throws(() => saveRosterMembership(state, branch.id, { ...an, studentId: '123' }, link, an.id));
  assert.throws(() => saveRosterMembership(state, other.id, an, link, null), /chuyển sinh hoạt/);
  assert.equal(cardRequest(state, { ...an, studentId: '123' }), undefined);
  state.memberships.push({ unitId: other.id, memberId: an.id, ...link });
  assert.equal(cardRequest(state, an), undefined);
});

test('Lưu trữ cả đơn vị trống, chặn chức vụ chờ và lịch phòng chưa hết', () => {
  const state = structuredClone(INITIAL_STATE);
  const unit = { id: 'temp', name: 'Test', kind: 'club' as const };
  state.units.push(unit);
  assert.equal(retireUnit(state, unit.id).units.at(-1)?.archived, true);
  state.positions = [
    {
      id: 'p',
      status: 'pending',
      unitId: unit.id,
      unitName: unit.name,
      memberId: an.id,
      role: 'Chủ nhiệm',
      at: localDay(),
    },
  ];
  assert.equal(unitDisposition(state, unit.id), 'blocked');
  state.positions[0].status = 'approved';
  const booking: Ticket = {
    ...state.tickets[0],
    kind: 'room',
    status: 'approved',
    unitId: unit.id,
    roomEnd: localDay(1) + 'T10:00',
  };
  state.tickets.push(booking);
  assert.equal(unitDisposition(state, unit.id), 'blocked');
  booking.roomEnd = localDay(-1) + 'T11:00';
  assert.equal(unitDisposition(state, unit.id), 'archive');
});

test('Không mở lại kết nạp và chuyển sinh hoạt đã hoàn tất', () => {
  const owner = INITIAL_STATE.accounts[0];
  for (const kind of ['membership', 'transfer'] as const)
    assert.deepEqual(
      ticketActions(owner, {
        ...INITIAL_STATE.tickets[0],
        kind,
        owner: owner.id,
        status: 'done',
        confirmedAt: undefined,
      }),
      ['Xác nhận hoàn thành']
    );
});

test('Lịch tuần giữ phút lẻ, lịch trùng và cuộc họp qua ngày', () => {
  const items = [
    { date: '2026-12-13T10:15', endDate: '2026-12-13T11:45' },
    { date: '2026-12-13T10:30', endDate: '2026-12-13T11:00' },
    { date: '2026-12-13T23:00', endDate: '2026-12-14T00:30' },
  ];
  const rows = daySegments(items, '2026-12-13');
  assert.deepEqual(
    rows.map((row) => [row.start, row.end, row.columns]),
    [
      [615, 705, 2],
      [630, 660, 2],
      [1380, 1440, 1],
    ]
  );
  assert.equal(daySegments(items, '2026-12-14')[0].end, 30);
});

test('Cùng kết quả chỉ lưu một minh chứng riêng tư cho mỗi Hội viên', () => {
  const entry: PrivateEvidence = {
    id: '1',
    memberId: an.id,
    resultId: 'office:abc',
    title: 'Cuộc thi',
    year: 2026,
    criterion: 'Học tập tốt',
    note: '100%',
    files: [],
  };
  const next = saveEvidence(INITIAL_STATE, an, entry);
  assert.throws(() => saveEvidence(next, an, { ...entry, id: '2' }), /đã có/);
  assert.equal(saveEvidence(next, an, { ...entry, note: 'Đã đạt' }).evidence?.length, 1);
});
