import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_STATE } from '@/lib/operations/fixtures';
import { certificateSnapshot } from '@/lib/operations/certificates';
import { localDay, type Dossier, type OperationsState, type PrivateEvidence } from '@/lib/operations/model';
import {
  academicInfo,
  affiliations,
  certificatesForMember,
  certificateProgress,
  criteria,
  eventRegistration,
  eventsForMember,
  memberMilestones,
  volunteerTotal,
} from '@/lib/operations/member-data';
import {
  canModerate,
  moderate,
  interact,
  profileView,
  saveEvidence,
  savePost,
  setSharing,
  sharedMember,
  updateProfile,
} from '@/lib/operations/member-social';

const [an, linh] = INITIAL_STATE.members;
const input = { text: 'Bài viết của An', images: ['ảnh'], shared: true };
const eventId = 'mau-tap-huan';

function issued() {
  const dossier: Dossier = {
    id: 'issued-1',
    kind: 'certificate',
    title: 'Giấy chứng nhận',
    description: '',
    eventId,
    recipients: [an.id],
    status: 'issued',
    decision: '123/QĐ-HSV',
    history: [],
  };
  dossier.certificates = certificateSnapshot(INITIAL_STATE, dossier, 2);
  return { ...INITIAL_STATE, dossiers: [dossier] };
}

test('Hồ sơ dùng khoa và khóa đã đăng ký, suy ra từ email khi thiếu, giữ vai trò lưu trữ riêng', () => {
  const state = structuredClone(INITIAL_STATE);
  assert.equal(academicInfo(an).cohort, 25);
  assert.equal(academicInfo({ ...an, cohort: 24 }).cohort, 24);
  assert.equal(academicInfo({ ...an, email: 'test@eiu.edu.vn' }).faculty, undefined);
  const unit = affiliations(state, an.id)[0].unit;
  unit.archived = true;
  assert.ok(affiliations(state, an.id).some((row) => row.unit.id === unit.id));
  assert.ok(!memberMilestones(state, an).some((row) => row.key === 'unit:' + unit.id));
  assert.throws(() => updateProfile(state, an, { highlights: ['unit:' + unit.id] }));
  assert.throws(() => updateProfile(state, an, { highlights: Array(4).fill('unit:' + unit.id) }));
  const next = updateProfile(state, an, { bio: 'Giới thiệu' }, '0987654321');
  assert.equal(next.members[0].contact, '0987654321');
  assert.equal(next.members[1], state.members[1]);
  assert.equal(next.memberships, state.memberships);
});

test('Chỉ chia sẻ trường đã chọn và dấu mốc xác nhận, không lộ mã GCN hay dữ liệu cá nhân', () => {
  let state: OperationsState = issued();
  const cert = state.dossiers[0].certificates![0];
  const milestone = 'cert:' + cert.id;
  state = updateProfile(
    state,
    an,
    { highlights: [milestone], interests: 'Thông tin riêng tư', bio: 'Chào EIU' },
    '0999999999'
  );
  state = savePost(state, an, { ...input, text: 'Ghi chú riêng', shared: false });
  state = savePost(state, an, { ...input, milestone });
  assert.equal(sharedMember(state, ''), undefined);
  state = setSharing(state, an, 'enable', ['bio', 'highlights']);
  const token = state.profiles![an.id].shareToken!;
  assert.equal(sharedMember(state, token)?.id, an.id);
  const id = state.posts![0].id;
  state = interact(state, linh, id, 'comment', token, 'Thảo luận nội bộ');
  state = interact(state, linh, id, 'like', token);
  const view = profileView(state, an, 'guest');
  assert.equal(view.bio, 'Chào EIU');
  assert.equal(view.highlights[0].title, cert.eventTitle);
  assert.equal(view.posts.length, 1);
  assert.equal(view.posts[0].likes, undefined);
  for (const secret of [
    cert.certCode,
    cert.decisionNumber,
    cert.id,
    an.email,
    an.studentId,
    token,
    '0999999999',
    'Thông tin riêng tư',
    'Thảo luận nội bộ',
    'Ghi chú riêng',
    linh.name,
  ]) {
    assert.ok(!JSON.stringify(view).includes(secret), secret);
  }
  const signed = profileView(state, an, 'member', linh.id);
  assert.equal(signed.posts[0].comments[0].name, linh.name);
  assert.equal(signed.posts[0].liked, true);
  assert.equal(signed.interests, undefined);
  state = setSharing(state, an, 'fields', []);
  assert.equal(profileView(state, an, 'guest').bio, undefined);
  assert.equal(sharedMember(state, token)?.id, an.id);
});

test('Đổi hoặc thu hồi liên kết chặn cả thao tác từ thẻ trình duyệt cũ', () => {
  let state: OperationsState = setSharing(INITIAL_STATE, an, 'enable', []);
  state = savePost(state, an, input);
  const old = state.profiles![an.id].shareToken!;
  const id = state.posts![0].id;
  assert.throws(() => interact(state, linh, state.posts![1].id, 'like', old));
  state = setSharing(state, an, 'rotate', []);
  const token = state.profiles![an.id].shareToken!;
  assert.notEqual(token, old);
  assert.equal(sharedMember(state, old), undefined);
  assert.throws(() => interact(state, linh, id, 'comment', old, 'Nội dung'));
  state = setSharing(state, an, 'disable', []);
  assert.equal(sharedMember(state, token), undefined);
  assert.throws(() => interact(state, linh, id, 'like', token));
  assert.equal(profileView(state, an, 'owner').posts.length, 2);
});

test('Chỉ chủ tường ghim, sửa, xóa và ẩn bình luận, không sinh yêu cầu E-Office', () => {
  let state: OperationsState = setSharing(INITIAL_STATE, an, 'enable', []);
  state = savePost(state, an, input);
  const token = state.profiles![an.id].shareToken!;
  const { id, at } = state.posts![0];
  assert.throws(() => interact(state, linh, id, 'pin', token));
  assert.throws(() => interact(state, linh, id, 'delete', token));
  assert.throws(() => savePost(state, linh, input, id, at));
  assert.throws(() => savePost(state, an, input, id, 'phiên cũ'));
  state = interact(state, an, id, 'pin');
  state = interact(state, an, state.posts![1].id, 'pin');
  assert.equal(state.posts!.filter((item) => item.pinned).length, 1);
  state = interact(state, linh, id, 'like', token);
  state = interact(state, linh, id, 'like', token);
  assert.equal(state.posts![0].likes.length, 0);
  state = interact(state, linh, id, 'comment', token, 'Xin chào');
  const comment = state.posts![0].comments[0].id;
  assert.throws(() => interact(state, linh, id, 'hide', token, '', comment));
  state = interact(state, an, id, 'hide', undefined, '', comment);
  assert.equal(profileView(state, an, 'member', linh.id).posts[0].comments.length, 0);
  state = interact(state, an, id, 'restore', undefined, '', comment);
  state = savePost(state, an, { ...input, text: 'Đã sửa' }, id, at);
  assert.equal(profileView(state, an, 'member', linh.id).posts[0].comments.length, 1);
  state = interact(state, an, id, 'delete');
  assert.equal(profileView(state, an, 'member', linh.id).posts.length, 0);
  assert.equal(state.tickets, INITIAL_STATE.tickets);
  assert.equal(state.dossiers, INITIAL_STATE.dossiers);
});

test('Sổ phấn đấu có năm tiêu chuẩn, tách năm học và tài khoản, không gửi xét', () => {
  let state: OperationsState = INITIAL_STATE;
  assert.equal(new Set(criteria).size, 5);
  const entry: PrivateEvidence = {
    id: 'ev',
    memberId: an.id,
    year: 2026,
    criterion: criteria[0],
    title: 'Tên minh chứng',
    note: 'Mật',
    files: [{ name: 'Tệp riêng', url: 'eiu-private' }],
  };
  state = saveEvidence(state, an, entry);
  state = saveEvidence(state, an, { ...entry, id: 'old', year: 2025 });
  assert.throws(() => saveEvidence(state, linh, entry, true));
  assert.throws(() => saveEvidence(state, linh, { ...entry, memberId: linh.id }));
  state = saveEvidence(state, an, { ...entry, note: 'Cập nhật' });
  assert.equal(state.evidence!.length, 2);
  assert.deepEqual(state.evidence![0].files, entry.files);
  assert.doesNotMatch(JSON.stringify(profileView(state, an, 'member', linh.id)), /minh chứng|eiu-private|Cập nhật/);
  state = saveEvidence(state, an, entry, true);
  assert.equal(state.evidence![0].year, 2025);
  assert.equal(state.dossiers, INITIAL_STATE.dossiers);
  assert.equal(state.tickets, INITIAL_STATE.tickets);
});

test('Chỉ hiện tiến độ GCN cho người có tên, cộng số ngày đã quy đổi một lần mỗi sự kiện', () => {
  const state = issued();
  const cert = state.dossiers[0].certificates![0];
  assert.equal(certificatesForMember(state, an)[0].certCode, cert.certCode);
  assert.equal(certificatesForMember(state, linh).length, 0);
  assert.equal(
    volunteerTotal([
      cert,
      { ...cert, multiplierApplied: 3, volunteerDays: 3 },
      { ...cert, eventId: 'khac', volunteerDays: 0.5 },
    ]),
    3.5
  );
  state.dossiers[0].status = 'approval';
  assert.equal(certificatesForMember(state, an).length, 0);
  assert.equal(certificateProgress(state, an.id, eventId), 'Chờ phê duyệt');
  assert.equal(certificateProgress(state, linh.id, eventId), 'Đã điểm danh');
});

test('Gỡ sự kiện vẫn giữ lịch sử người tham dự, không cho gắn dấu mốc mới', () => {
  const state = structuredClone(INITIAL_STATE);
  state.registrations[0].status = 'present';
  const key = 'event:' + eventId;
  assert.ok(memberMilestones(state, an).some((row) => row.key === key));
  state.deletedPublicIds = [eventId];
  assert.ok(eventsForMember(state, an.id).some((item) => item.id === eventId));
  assert.ok(!eventsForMember(state, linh.id).some((item) => item.id === eventId));
  assert.throws(() => savePost(state, an, { ...input, milestone: key }));
  assert.throws(() => eventRegistration(state, linh.id, eventId, false));
});

test('Đăng ký dùng cùng sức chứa, hàng chờ và hạn công bố của sự kiện', () => {
  let state: OperationsState = structuredClone(INITIAL_STATE);
  const id = 'mau-ngay-hoi';
  assert.throws(() => eventRegistration(state, an.id, id, false));
  const event = state.content.find((item) => item.id === id)!;
  event.status = 'published';
  event.capacity = 1;
  state = eventRegistration(state, an.id, id, false);
  state = eventRegistration(state, linh.id, id, false);
  assert.equal(state.registrations.at(-1)?.status, 'waiting');
  state = eventRegistration(state, an.id, id, true);
  assert.equal(state.registrations.at(-1)?.status, 'registered');
  event.date = event.end = localDay(-2);
  assert.throws(() => eventRegistration(state, an.id, id, false));
});

function reported() {
  let state: OperationsState = setSharing(INITIAL_STATE, an, 'enable', []);
  const token = state.profiles![an.id].shareToken!;
  state = savePost(state, an, input);
  const post = state.posts![0];
  state = interact(state, linh, post.id, 'comment', token, 'Bình luận cần xem lại');
  const comment = state.posts![0].comments[0];
  state = interact(state, linh, post.id, 'report', token, 'Lý do về bài');
  const report = state.violations![0];
  state = interact(state, an, post.id, 'report', undefined, 'Lý do về bình luận', comment.id);
  const commentReport = state.violations![0];
  const office = (id: string) => state.accounts.find((row) => row.id === id)!;
  return { state, token, post, comment, report, commentReport, office };
}

test('Báo cáo vi phạm chỉ xử lý tại Tuyên giáo và Chủ tịch, không tạo ticket', () => {
  const { state, token, post, report, commentReport, office } = reported();
  assert.equal(state.violations!.length, 2);
  assert.deepEqual(
    state.accounts
      .filter(canModerate)
      .map((account) => account.id)
      .sort(),
    ['ct', 'tg_tgpt']
  );
  for (const account of state.accounts.filter((account) => !canModerate(account))) {
    assert.throws(() => moderate(state, account, report.id, 'Ẩn', 'Lý do', 0));
  }
  assert.throws(() => interact(state, an, post.id, 'report', undefined, 'Tự báo cáo'));
  assert.throws(() => interact(state, linh, post.id, 'report', token, 'Trùng'));
  assert.throws(() => moderate(state, office('ct'), report.id, 'Ẩn', '   ', 0));
  assert.deepEqual(report.snapshot.images, input.images);
  assert.deepEqual(commentReport.snapshot.images, []);
  const kept = moderate(state, office('tg_tgpt'), report.id, 'Giữ nguyên', 'Đã kiểm tra', 0);
  assert.equal(kept.tickets, INITIAL_STATE.tickets);
  assert.equal(kept.dossiers, INITIAL_STATE.dossiers);
  assert.equal(kept.violations!.find((row) => row.id === report.id)?.history[0].actor, 'tg_tgpt');
  assert.doesNotMatch(JSON.stringify(profileView(kept, an, 'guest')), /Lý do về|Đã kiểm tra/);
});

test('Ẩn và khôi phục bình luận độc lập với bài viết, chủ tường không thể bỏ quyết định của cán bộ', () => {
  const { state, post, comment, report, commentReport, office } = reported();
  const hidden = moderate(state, office('tg_tgpt'), commentReport.id, 'Ẩn', 'Không phù hợp', 0);
  assert.equal(profileView(hidden, an, 'member', linh.id).posts[0].comments.length, 0);
  assert.throws(() => interact(hidden, an, post.id, 'restore', undefined, '', comment.id));
  assert.throws(() => moderate(hidden, office('ct'), commentReport.id, 'Khôi phục', 'Thao tác cũ', 0));
  const visible = moderate(hidden, office('ct'), commentReport.id, 'Khôi phục', 'Đã xác minh', 1);
  assert.equal(profileView(visible, an, 'member', linh.id).posts[0].comments.length, 1);
  const hiddenPost = moderate(visible, office('ct'), report.id, 'Ẩn', 'Không phù hợp', 0);
  assert.equal(profileView(hiddenPost, an, 'guest').posts.length, 0);
  assert.throws(() => savePost(hiddenPost, an, input, post.id, post.at));
  const restored = moderate(hiddenPost, office('tg_tgpt'), report.id, 'Khôi phục', 'Đã xác minh', 1);
  assert.equal(profileView(restored, an, 'guest').posts.length, 1);
  assert.equal(restored.tickets, INITIAL_STATE.tickets);
});

test('Giữ bản sao nội dung lúc báo cáo, xóa bài không thể khôi phục từ phân hệ xử lý', () => {
  const { state, post, report, office } = reported();
  const edited = savePost(state, an, { ...input, shared: false, text: 'Nội dung riêng' }, post.id, post.at);
  const deleted = interact(edited, an, post.id, 'delete');
  assert.equal(deleted.violations!.find((row) => row.id === report.id)?.snapshot.text, post.text);
  assert.throws(() => moderate(deleted, office('ct'), report.id, 'Khôi phục', 'Đã xóa', 0));
  const resolved = moderate(deleted, office('tg_tgpt'), report.id, 'Giữ nguyên', 'Đã xóa', 0);
  assert.equal(
    resolved.posts?.some((row) => row.id === post.id),
    false
  );
});
