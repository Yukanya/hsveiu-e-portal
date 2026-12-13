import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { NEWS_POSTS } from '@/data/mock-data';
import { INITIAL_STATE } from '@/lib/operations/fixtures';
import { activeBranches, isPublicationHidden, type OperationsState } from '@/lib/operations/model';
import { ensureBranchAccounts } from '@/lib/operations/unit-directory';
import {
  addCohort,
  registrationBranch,
  cohorts,
  requestAdmission,
  receiveMembers,
  decideUnitRequest,
  proposeCore,
  proposeTransfer,
  proposeRemoval,
  applyToClub,
  respondToApplication,
} from '@/lib/operations/membership';
import { audienceMembers, inbox, sendMemberMessage, reviewMessage } from '@/lib/operations/member-messages';
import { membersByStudentId, rosterIdentity, saveRosterMembership, unitDisposition } from '@/lib/operations/organization';
import { notificationsForAccount, transitionTicket } from '@/lib/operations/workflows';
import { cardRequest } from '@/lib/operations/member-card';
import { verifyCard, signPreviewCard } from '@/lib/server/member-card';
import { publicCatalog, publicNews } from '@/lib/operations/public-content';
import { eraseWithdrawnNews, withdrawnPublications, setPublicationVisibility } from '@/lib/operations/publication';

const actor = (id: string) => INITIAL_STATE.accounts.find((a) => a.id === id)!;
const branch = actor('ch_25cntt01'),
  club = actor('clb_sv5t'),
  tc = actor('tcxdh'),
  tg = actor('tg_tgpt'),
  ct = actor('ct');
const [an, linh, minh] = INITIAL_STATE.members;

test('Dò MSSV chỉ khớp đủ 10 chữ số trong danh sách đã chọn, giữ số 0 đầu', () => {
  const candidate = { ...an, studentId: '0012345678' };
  for (const input of ['001234567', '00123456789', '001234567x', linh.studentId]) {
    assert.deepEqual(membersByStudentId([candidate, minh], input), []);
  }
  assert.deepEqual(membersByStudentId([candidate, minh], candidate.studentId), [candidate]);
  assert.deepEqual(membersByStudentId([an], an.studentId), [an]);
});

test('Thêm nhân sự chỉ liên kết một tài khoản đã có, chặn mã lạ, trùng và thay đổi trong lúc lưu', () => {
  const unitId = club.unitId!;
  const link = { role: 'Thành viên' };
  const add = (state: OperationsState, studentId = minh.studentId) =>
    saveRosterMembership(state, unitId, { id: minh.id, studentId }, link, null);
  const state = structuredClone(INITIAL_STATE);
  assert.equal(rosterIdentity(state, unitId, minh.studentId, null).member?.id, minh.id);
  assert.throws(() => add(state, '0000000000'), /đăng ký tài khoản/);
  assert.throws(() => add(state, '123'), /10 chữ số/);
  const added = add(state);
  assert.equal(added.members, state.members);
  assert.throws(() => add(added), /đã có trong danh sách/);
  state.members.push({ ...minh, id: 'another', name: 'Hồ sơ khác' });
  assert.equal(rosterIdentity(state, unitId, minh.studentId, null).member, undefined);
  assert.throws(() => add(state), /trùng MSSV/);
  state.members = state.members.filter((m) => m.id !== minh.id);
  assert.throws(() => add(state), /Hồ sơ đã thay đổi/);
});

test('Sửa nhân sự chỉ cập nhật chức vụ và nhóm của đơn vị, giữ cả dữ liệu vừa đổi ở tab khác', () => {
  const state = structuredClone(INITIAL_STATE);
  const unitId = branch.unitId!;
  const link = { group: 'board' as const, role: 'Chi hội trưởng' };
  const edit = (studentId: string) => saveRosterMembership(state, unitId, { ...an, studentId }, link, an.id);
  state.members[0].contact = '0900123456';
  const saved = edit(an.studentId);
  assert.equal(saved.members, state.members);
  assert.equal(saved.members[0].contact, '0900123456');
  assert.equal(saved.memberships.find((r) => r.unitId === unitId && r.memberId === an.id)?.role, link.role);
  assert.deepEqual(saved.memberships.filter((r) => r.unitId !== unitId), state.memberships.filter((r) => r.unitId !== unitId));
  assert.throws(() => edit('0012345678'), /không thể thay đổi/);
  state.memberships = state.memberships.filter((m) => m.unitId !== unitId);
  assert.throws(() => edit(an.studentId), /không còn thuộc/);
});

test('Chỉ sửa MSSV cũ sai định dạng thành mã hợp lệ chưa có chủ, không đổi người hoặc hồ sơ gốc', () => {
  const state = structuredClone(INITIAL_STATE);
  state.members[0].studentId = '123';
  const edit = (studentId: string) =>
    saveRosterMembership(state, branch.unitId!, { id: an.id, studentId }, { role: 'Hội viên' }, an.id);
  assert.throws(() => edit('123'), /10 chữ số/);
  assert.throws(() => edit(linh.studentId), /hồ sơ khác/);
  const corrected = edit('0012345678');
  assert.deepEqual(corrected.members, [{ ...an, studentId: '0012345678' }, ...state.members.slice(1)]);
  assert.equal(state.members[0].studentId, '123');
});

test('Mỗi Chi hội hoạt động có tài khoản riêng, giữ mật khẩu cũ và ưu tiên đúng mã 01', () => {
  const { units, accounts } = INITIAL_STATE;
  const branches = units.filter((u) => u.kind === 'branch');
  assert.equal(branches.length, 25);
  for (const u of branches) assert.equal(accounts.filter((a) => a.unitId === u.id).length, 1);
  const custom = { ...branch, id: 'ch_custom', password: { salt: 's', digest: 'd' } };
  const restored = ensureBranchAccounts(units, [custom, { id: 'ch_25qtkd01', name: 'Cũ' }]);
  assert.deepEqual(
    restored.filter((a) => a.unitId === branch.unitId),
    [custom]
  );
  assert.equal(new Set(restored.map((a) => a.id)).size, restored.length);
  assert.deepEqual(ensureBranchAccounts(units, restored), restored);
  assert.deepEqual(cohorts(INITIAL_STATE), [21, 22, 23, 24, 25, 26]);
  for (const [faculty, code] of [
    ['BBS', 'QTKD'],
    ['CIT', 'CNTT'],
    ['SET', 'KT'],
    ['SNS', 'KHSK'],
  ] as const)
    assert.equal(registrationBranch(INITIAL_STATE, { faculty, cohort: 25, email: '' })?.code, '25' + code + '01');
  assert.equal(
    registrationBranch({ ...INITIAL_STATE, units: units.filter((u) => u.id !== branch.unitId) }, an),
    undefined
  );
});

test('TCXDH thêm khóa một lần, tự cấp tài khoản cho từng khoa', () => {
  assert.throws(() => addCohort(INITIAL_STATE, ct, 27));
  assert.throws(() => addCohort(INITIAL_STATE, tc, 2.5));
  const state = addCohort(INITIAL_STATE, tc, 27);
  assert.throws(() => addCohort(state, tc, 27));
  assert.equal(cohorts(state).at(-1), 27);
  for (const faculty of ['BBS', 'CIT', 'SET', 'SNS'] as const) {
    const branch = registrationBranch(state, { cohort: 27, faculty, email: '' })!;
    assert.ok(branch.code?.endsWith('01'));
    assert.equal(state.accounts.filter((a) => a.unitId === branch.id).length, 1);
  }
});

function waiting() {
  const s = structuredClone(INITIAL_STATE);
  s.memberships = s.memberships.filter((m) => m.unitId !== branch.unitId);
  s.members = s.members.map((m) => ({ ...m, faculty: 'CIT', cohort: 25 }));
  return s.members.reduce((next, m) => requestAdmission(next, m.id), s);
}
test('Tiếp nhận tất cả chỉ xử lý hồ sơ đang chờ của đúng Chi hội, từ chối phải có lý do và TCXDH xử lý', () => {
  const initial = waiting();
  const [a, b, c] = initial.unitRequests!;
  assert.equal(cardRequest(initial, an), undefined);
  assert.throws(() => requestAdmission(initial, an.id));
  assert.throws(() => receiveMembers(initial, club, [a.id]));
  assert.throws(() => receiveMembers(initial, actor('ch_25cntt02'), [a.id]));
  assert.throws(() => receiveMembers(initial, branch, [a.id], '  '));
  assert.throws(() => receiveMembers(initial, branch, [a.id, b.id], 'Lý do'));
  let s = receiveMembers(initial, branch, [a.id], 'Kiểm tra lại');
  assert.equal(unitDisposition(s, branch.unitId!), 'blocked');
  assert.throws(() => receiveMembers(s, branch, [a.id, b.id]));
  assert.throws(() => decideUnitRequest(s, ct, a.id, true, ''));
  s = receiveMembers(s, branch, [b.id, c.id]);
  assert.equal(cardRequest(s, an)?.unit.id, branch.unitId);
  assert.equal(activeBranches(s, a.memberId).length, 0);
  assert.throws(() => receiveMembers(s, branch, [b.id]));
  const denied = decideUnitRequest(s, tc, a.id, true, '');
  assert.equal(denied.unitRequests![0].status, 'rejected');
  assert.equal(activeBranches(denied, a.memberId).length, 0);
  s = decideUnitRequest(s, tc, a.id, false, 'Đúng khóa');
  assert.equal(s.unitRequests![0].status, 'waiting');
  s = receiveMembers(s, branch, [a.id]);
  assert.equal(activeBranches(s, a.memberId).length, 1);
  assert.equal(s.unitRequests![0].history.length, 4);
});
test('Chỉ Chi hội đề nghị nòng cốt, TCXDH duyệt theo đơn vị. Chuyển Chi hội giữ CLB và kiểm tra đơn vị gốc', () => {
  let s = structuredClone(INITIAL_STATE);
  const target = actor('ch_25qtkd01').unitId!;
  assert.throws(() => proposeCore(s, club, an.id, 'Test'));
  assert.throws(() => proposeCore(s, branch, linh.id, 'Test'));
  assert.throws(() => proposeCore(s, branch, an.id, ' '));
  s = proposeCore(s, branch, an.id, 'Tích cực');
  assert.throws(() => proposeCore(s, branch, an.id, 'Trùng'));
  assert.ok(
    notificationsForAccount(s, tc).some(
      (n) => n.itemId === branch.unitId && n.section === 'organization' && n.title.includes('nòng cốt')
    )
  );
  assert.throws(() => decideUnitRequest(s, ct, s.unitRequests![0].id, true, ''));
  s = decideUnitRequest(s, tc, s.unitRequests![0].id, true, '');
  assert.deepEqual(
    s.memberships.filter((m) => m.group === 'core').map((m) => m.unitId),
    [branch.unitId]
  );
  assert.throws(() => proposeTransfer(s, club, an.id, target, 'Chuyển ngành'));
  s = proposeTransfer(s, branch, an.id, target, 'Chuyển ngành');
  assert.throws(() => proposeTransfer(s, branch, an.id, target, 'Trùng'));
  assert.throws(() => transitionTicket({ ...s, memberships: [] }, tc, s.tickets[0].id, 'Duyệt cập nhật'));
  s = transitionTicket(s, tc, s.tickets[0].id, 'Duyệt cập nhật');
  assert.equal(cardRequest(s, an)?.unit.id, target);
  assert.ok(s.memberships.some((m) => m.memberId === an.id && m.unitId === club.unitId));
});
test('CLB, Đội, Nhóm nhận đơn cả ngoài đợt và chỉ thêm, gỡ liên kết sau khi TCXDH duyệt', () => {
  for (const type of ['clb', 'doi', 'nhom'] as const) {
    let s = structuredClone(INITIAL_STATE);
    s.units.find((u) => u.id === club.unitId)!.unitSubType = type;
    s.recruitments = [];
    const uid = club.unitId!;
    assert.throws(() => applyToClub(s, minh.id, branch.unitId!, 'Lý do'));
    s = applyToClub(s, minh.id, uid, 'Tham gia');
    assert.throws(() => applyToClub(s, minh.id, uid, 'Lặp'));
    const id = s.applications[0].id;
    assert.throws(() => respondToApplication(s, branch, id, true));
    assert.equal(respondToApplication(s, club, id, false).applications[0].status, 'rejected');
    s = respondToApplication(s, club, id, true);
    assert.equal(s.memberships.length, INITIAL_STATE.memberships.length);
    assert.throws(() => respondToApplication(s, club, id, false));
    const decide = (state: OperationsState, ok: boolean) =>
      decideUnitRequest(state, tc, state.unitRequests![0].id, ok, 'Phản hồi');
    assert.equal(decide(s, false).applications[0].status, 'rejected');
    s = decide(s, true);
    assert.equal(s.memberships.at(-1)?.memberId, minh.id);
    assert.throws(() => proposeRemoval(s, club, minh.id, ' '));
    s = proposeRemoval(s, club, minh.id, 'Theo nguyện vọng');
    assert.equal(decide(s, false).memberships.length, INITIAL_STATE.memberships.length + 1);
    s = decide(s, true);
    assert.deepEqual(s.memberships, INITIAL_STATE.memberships);
    assert.deepEqual(s.members, INITIAL_STATE.members);
    assert.equal(s.unitRequests!.length, 2);
    assert.doesNotThrow(() => applyToClub(s, minh.id, uid, 'Tham gia lại'));
  }
});
test('Chỉ gửi trong danh sách đơn vị. Tuyên giáo chờ đúng Thường trực đang phụ trách, không gửi hai lần', () => {
  let s = structuredClone(INITIAL_STATE);
  const draft = { title: 'Lịch họp', body: 'Ngày mai', priority: 'important' as const, memberIds: [an.id] };
  assert.throws(() => sendMemberMessage(s, tc, draft));
  assert.throws(() => sendMemberMessage(s, branch, { ...draft, memberIds: [linh.id] }));
  assert.equal(audienceMembers(s, tg, 'unit', club.unitId!).length, 2);
  assert.equal(
    audienceMembers(s, tg, 'faculty', 'BBS').some((m) => m.id === linh.id),
    true
  );
  assert.ok(audienceMembers(s, tg, 'cohort', '25').length);
  s = sendMemberMessage(s, branch, draft);
  assert.equal(inbox(s, an.id).length, 1);
  assert.equal(inbox(s, linh.id).length, 0);
  s = sendMemberMessage(s, tg, { ...draft, memberIds: [linh.id, an.id] });
  const id = s.memberMessages![0].id;
  assert.ok(notificationsForAccount(s, ct).some((n) => n.itemId === id));
  assert.equal(inbox(s, linh.id).length, 0);
  assert.equal(inbox(reviewMessage(s, ct, id, false, 'Sửa lịch'), linh.id).length, 0);
  s.grants.tg_tgpt = ['pcttt'];
  assert.throws(() => reviewMessage(s, ct, id, true, ''));
  assert.throws(() => reviewMessage(s, actor('pct_tbkt'), id, true, ''));
  assert.throws(() => reviewMessage(s, tg, id, true, ''));
  s = reviewMessage(s, actor('pcttt'), id, true, '');
  assert.equal(inbox(s, linh.id).length, 1);
  assert.equal(inbox(s, an.id).length, 2);
  assert.throws(() => reviewMessage(s, actor('pcttt'), id, true, ''));
});
test('Xóa vĩnh viễn chỉ áp dụng cho tin đã gỡ, cả tin tĩnh và tin biên tập', () => {
  const s = structuredClone(INITIAL_STATE);
  const dynamic = s.content.find((x) => x.kind === 'news')!;
  dynamic.status = 'published';
  dynamic.visibility = 'public';
  for (const id of [NEWS_POSTS[0].id, dynamic.id]) {
    assert.throws(() => eraseWithdrawnNews(s, tg, id));
    const hidden = setPublicationVisibility(s, tg, 'news', id, false);
    assert.throws(() => eraseWithdrawnNews(hidden, ct, id));
    const next = eraseWithdrawnNews(hidden, tg, id);
    assert.ok(isPublicationHidden(next, id));
    assert.ok(!withdrawnPublications(next, 'news').some((r) => r.id === id));
    assert.ok(!publicCatalog(next, NEWS_POSTS, true).some((r) => r.id === id));
    assert.ok(!publicNews(next).some((r) => r.id === id));
    assert.ok(!next.content.some((r) => r.id === id));
    assert.equal(next.publicationHistory?.[id].length, 1);
    assert.throws(() => setPublicationVisibility(next, tg, 'news', id, true));
  }
});
test('Hạng Diamond trên 200 điểm và tương thích QR Platinum đã ký', () => {
  const key = crypto.randomUUID();
  const input = { ...cardRequest(INITIAL_STATE, an)!, points: 201 };
  assert.equal(verifyCard(signPreviewCard(input, key)!, key)?.rank, 'Diamond');
  const payload = Buffer.from(JSON.stringify([an.studentId, an.name, input.unit.name, 'Platinum'])).toString(
    'base64url'
  );
  const mac = createHmac('sha256', key)
    .update('eiu-preview-card-v1.' + payload)
    .digest('base64url');
  assert.equal(verifyCard(payload + '.' + mac, key)?.rank, 'Diamond');
  assert.equal(verifyCard(payload + '.' + mac, crypto.randomUUID()), null);
});
