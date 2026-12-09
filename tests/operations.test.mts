import assert from 'node:assert/strict';
import test from 'node:test';
import { formatEventTimeRange } from '@/lib/domain-utils';
import { documentAuthorities } from '@/lib/operations/document-authorities';
import { INITIAL_STATE } from '@/lib/operations/fixtures';
import { preserveIssuedCertificates } from '@/lib/operations/certificates';
import { contestQuestionIssues, gradeContestEssays, saveContestAnswer, startContest, submitContest } from '@/lib/operations/contests';
import { FieldErrors } from '@/lib/operations/field-errors';
import { provisionUnitAccount, retireUnit, saveRosterMembership, unitDisposition } from '@/lib/operations/organization';
import {
  previewCertificates,
  publicCatalog,
  publicContests,
  publicDocuments,
  publicEvents,
  publicNews,
} from '@/lib/operations/public-content';
import { EVENT_ITEMS } from '@/data/mock-data';
import { setPublicationVisibility } from '@/lib/operations/publication';
import { localDay } from '@/lib/operations/model';
import {
  addContentWorkInformation,
  availableLoanQuantity,
  canSeeDossier,
  cancelRegistration,
  chairProgressItems,
  checkInMember,
  dossierActions,
  handlesTicket,
  nextBranchCode,
  notificationsForAccount,
  openEventCheckin,
  registerEvent,
  requestEventCertificate,
  resolveBroadcastUnitIds,
  sanitizeRichHtml,
  submitMemberDossier,
  submitConsultation,
  transitionContent,
  transitionDossier,
  transitionTicket,
  updateGrant,
  roomBookingsOverlap,
  validateFacilityTicket,
  validateTicketRecipient,
} from '@/lib/operations/workflows';
import type { Content, Dossier, OperationsState, Ticket } from '@/lib/operations/model';

const copy = () => structuredClone(INITIAL_STATE);
const actor = (id: string) => {
  const account = INITIAL_STATE.accounts.find((row) => row.id === id);
  assert.ok(account);
  return account;
};

test('Sổ văn bản tách ban tham mưu khỏi cơ quan ban hành và giữ cơ quan gốc của văn bản đến', () => {
  assert.deepEqual(documentAuthorities({
    issuingBody: 'Văn phòng Hội Sinh viên Trường (Phòng 206.B06)',
    issuingUnitCategory: 'Ban Thư ký HSV trường',
  }), {
    issuingBody: 'Ban Thư ký Hội Sinh viên trường',
    issuingUnitCategory: 'Ban Thư ký HSV trường',
    advisingBody: 'Văn phòng Hội Sinh viên Trường (Phòng 206.B06)',
  });
  assert.deepEqual(documentAuthorities({
    issuingBody: 'Mảng Phong trào | Ban TG-PT',
    issuingUnitCategory: 'Khác',
  }), {
    issuingBody: '',
    issuingUnitCategory: 'Khác',
    advisingBody: 'Mảng Phong trào | Ban TG-PT',
  });
  const external = 'Ban Thư ký Hội Sinh viên Thành phố Hồ Chí Minh';
  assert.equal(documentAuthorities({ issuingBody: external, issuingUnitCategory: 'HSV TP.HCM' }).issuingBody, external);

  const state = copy();
  const legacy = state.content.find((item) => item.id === 'mau-van-ban');
  assert.ok(legacy);
  legacy.visibility = 'public';
  legacy.status = 'published';
  assert.equal(publicDocuments(state).find((item) => item.id === legacy.id)?.issuingBody, 'Ban Thư ký Hội Sinh viên trường');
});

test('Gỡ công bố giữ đăng ký, bảo vệ nguồn công khai và ghi nhận cả hai thao tác', () => {
  const movement = actor('pt_tgpt');
  const id = 'mau-tap-huan';
  const state = copy();
  assert.throws(() => setPublicationVisibility(state, actor('tg_tgpt'), 'event', id, false), /quyền/);
  assert.throws(() => setPublicationVisibility(state, movement, 'event', 'mau-ngay-hoi', false), /khả dụng/);

  const withdrawn = setPublicationVisibility(state, movement, 'event', id, false);
  assert.deepEqual(withdrawn.content, state.content);
  assert.deepEqual(withdrawn.registrations, state.registrations);
  assert.equal(publicEvents(withdrawn).some((item) => item.id === id), false);
  assert.equal(publicEvents(withdrawn, new Set([id])).some((item) => item.id === id), true);
  assert.throws(() => registerEvent(withdrawn, 'member-linh', id, 50), /không nhận đăng ký/);
  assert.throws(() => setPublicationVisibility(withdrawn, movement, 'event', id, false), /đã thay đổi/);

  const restored = setPublicationVisibility(withdrawn, movement, 'event', id, true);
  assert.equal(publicEvents(restored).some((item) => item.id === id), true);
  assert.deepEqual(restored.publicationHistory?.[id].map((item) => item.action), ['Gỡ công bố', 'Khôi phục công bố']);

  const catalogId = EVENT_ITEMS[0].id;
  const hiddenCatalog = setPublicationVisibility(state, movement, 'event', catalogId, false);
  assert.equal(publicCatalog(hiddenCatalog, EVENT_ITEMS, true).some((item) => item.id === catalogId), false);
});

test('Cuộc thi đã gỡ cho nộp lượt đang làm và chặn mở lượt mới', () => {
  const contestId = 'mau-cuoc-thi';
  const [member, otherMember] = INITIAL_STATE.members;
  const now = Date.parse(`${localDay()}T12:00:00+07:00`);
  const started = startContest(copy(), member, contestId, now);
  const attempt = started.contestAttempts?.at(-1);
  assert.ok(attempt);
  const withdrawn = setPublicationVisibility(started, actor('pt_tgpt'), 'contest', contestId, false);
  assert.equal(publicContests(withdrawn).some((item) => item.id === contestId), false);
  assert.throws(() => startContest(withdrawn, otherMember, contestId, now), /không mở lượt thi mới/);
  const answered = saveContestAnswer(withdrawn, member.id, attempt.id, attempt.questionIds[0], [1], now + 1000);
  const submitted = submitContest(answered, member.id, attempt.id, now + 2000);
  assert.equal(submitted.contestAttempts?.at(-1)?.score, 100);
});

test('Văn phòng chỉ được tự gửi phiếu cơ sở vật chất và duyệt đặt phòng thủ công', () => {
  const office = actor('vphsv');
  const chair = actor('ct');
  const date = localDay(2);
  const room: Ticket = {
    id: 'room-a', kind: 'room', owner: office.id, targetAccountId: office.id, title: 'Đặt phòng',
    description: 'Sinh hoạt', status: 'new', room: '101.B03', roomSession: 'Chiều', date, attendees: 75, history: [],
  };
  let state = { ...copy(), tickets: [room, { ...room, id: 'room-b', status: 'approved' as const }] };
  assert.throws(() => validateTicketRecipient(state, office, 'office', office.id), /chính tài khoản/);
  assert.throws(() => validateTicketRecipient(state, chair, 'room', chair.id), /Văn phòng/);
  validateTicketRecipient(state, office, 'loan', office.id);
  validateTicketRecipient(state, office, 'room', office.id);
  validateFacilityTicket(state, room, false);
  const timed = { ...room, roomStart: `${date}T13:30`, roomEnd: `${date}T15:30`, roomSession: undefined };
  validateFacilityTicket(state, timed);
  assert.throws(() => validateFacilityTicket(state, { ...timed, roomEnd: timed.roomStart }), /kết thúc/);
  assert.equal(roomBookingsOverlap(timed, { ...timed, roomStart: `${date}T15:30`, roomEnd: `${date}T16:30` }), false);
  assert.equal(roomBookingsOverlap(timed, { ...timed, roomStart: `${date}T15:00`, roomEnd: `${date}T16:30` }), true);
  assert.equal(roomBookingsOverlap(timed, room), true);
  assert.throws(() => transitionTicket(state, chair, room.id, 'Duyệt đặt phòng'), /quyền/);
  const files = [{ name: 'so-do.png' }, { name: 'xac-nhan.pdf' }];
  state = transitionTicket(state, office, room.id, 'Duyệt đặt phòng', 'Văn phòng đã đối chiếu lịch.', files);
  assert.equal(state.tickets[0].status, 'approved');
  assert.deepEqual(state.tickets[0].history.at(-1)?.attachments, files);
});

test('Hai Phó Chủ tịch cùng nhận, người xử lý trước giữ quyền và có thể xin ý kiến hoặc chuyển cho Chủ tịch', () => {
  const [chair, first, second, office, movement] = ['ct', 'pcttt', 'pct_tbkt', 'vphsv', 'pt_tgpt'].map(actor);
  const id = 'ask-leadership';
  let state = copy();
  state.grants.vphsv = ['pcttt', 'pct_tbkt'];
  state = submitConsultation(state, office, 'Xin ý kiến', 'Nội dung', [], id);
  const current = () => state.tickets.find((item) => item.id === id)!;
  const canOpenApprovalNotice = (id: string) => notificationsForAccount(state, actor(id))
    .some((notice) => notice.itemId === current().id && notice.section === 'approval');
  assert.equal(canOpenApprovalNotice(first.id), true);
  assert.equal(canOpenApprovalNotice(second.id), true);
  assert.equal(canOpenApprovalNotice(chair.id), false);
  state = transitionTicket(state, first, id, 'Xin ý kiến Chủ tịch', 'Xin ý kiến về dự thảo.');
  assert.equal(canOpenApprovalNotice(chair.id), true);
  assert.equal(canOpenApprovalNotice(second.id), false);
  assert.throws(() => transitionTicket(state, second, id, 'Phê duyệt'), /quyền/);
  assert.throws(() => transitionTicket(state, chair, id, 'Phê duyệt'), /quyền/);
  state = transitionTicket(state, chair, id, 'Phản hồi ý kiến Chủ tịch', 'Đã có ý kiến.');
  assert.equal(canOpenApprovalNotice(first.id), true);
  assert.equal(handlesTicket(chair, current()), false);
  state = transitionTicket(state, first, id, 'Chuyển quyền phê duyệt cho Chủ tịch');
  assert.equal(canOpenApprovalNotice(chair.id), true);
  assert.throws(() => transitionTicket(state, first, id, 'Phê duyệt'), /quyền/);
  state = transitionTicket(state, chair, id, 'Phê duyệt');
  assert.equal(current().status, 'approved');
  assert.equal(current().history.at(-1)?.actor, chair.id);

  state = submitConsultation(state, movement, 'Xin ý kiến lần hai', 'Nội dung', [], 'no-grant');
  assert.deepEqual(state.tickets[0].consultation?.reviewers, ['ct']);
  assert.throws(() => submitConsultation(state, actor('ch_25cntt01'), 'Xin ý kiến', 'Nội dung', [], 'unit'), /quyền/);
});

test('Thông tin thêm trên đầu việc giữ trạng thái và danh sách tệp trong lịch sử', () => {
  const state = copy();
  const item: Ticket = {
    id: 'shared-task-notes', kind: 'office', owner: 'tg_tgpt', targetAccountId: 'vphsv',
    title: 'Đầu việc', description: 'Chi tiết', status: 'new', history: [],
  };
  state.tickets.push(item);
  const attachments = [{ name: 'minh-chung.pdf' }, { name: 'hinh-anh.png' }];
  const office = actor('vphsv');
  const updated = transitionTicket(state, office, item.id, 'Gửi thêm thông tin', 'Thêm dữ liệu.\nXem hình.', attachments);
  const entry = updated.tickets.at(-1);
  assert.equal(entry?.status, 'new');
  assert.equal(entry?.history[0].note, 'Thêm dữ liệu.\nXem hình.');
  assert.deepEqual(entry?.history[0].attachments, attachments);
  assert.throws(() => transitionTicket(state, actor('pt_tgpt'), item.id, 'Gửi thêm thông tin', 'Ngoài phạm vi.'), /quyền/);
});

test('Bổ sung tệp cho đầu việc duyệt nội dung giữ nguyên phiên bản biên soạn', () => {
  const state = copy();
  const id = 'mau-tin-tuc';
  const prior = state.content.find((item) => item.id === id);
  assert.throws(() => addContentWorkInformation(state, actor('pcttt'), id, 'Ý kiến', []), /quyền/);
  const next = addContentWorkInformation(state, actor('ct'), id, 'Kèm bản mẫu.', [{ name: 'tham-khao.pdf' }]);
  const updated = next.content.find((item) => item.id === id);
  assert.deepEqual(updated?.history, prior?.history);
  assert.equal(updated?.workUpdates?.[0].attachments?.[0].name, 'tham-khao.pdf');
  assert.ok(notificationsForAccount(next, actor('tg_tgpt')).some((notice) => notice.itemId === id && notice.summary === 'Kèm bản mẫu.'));
});

test('Duyệt theo phân công tại thời điểm thao tác và công bố đúng một lần', () => {
  const chair = actor('ct');
  const vice = actor('pcttt');
  const inspector = actor('pct_tbkt');
  const movement = actor('pt_tgpt');
  const id = 'mau-ngay-hoi';
  let state = copy();
  assert.equal(
    publicEvents(state).some((item) => item.id === id),
    false
  );
  assert.throws(() => transitionContent(state, vice, id, 'Phê duyệt'));
  assert.throws(() => updateGrant(state, movement, 'pt_tgpt', 'pcttt', true));
  state = updateGrant(state, chair, 'pt_tgpt', 'pcttt', true);
  state = updateGrant(state, chair, 'pt_tgpt', 'pct_tbkt', true);
  state = transitionContent(state, vice, id, 'Phê duyệt');
  assert.throws(() => transitionContent(state, inspector, id, 'Phê duyệt'));
  assert.throws(() => transitionContent(state, vice, id, 'Công bố'));
  assert.equal(
    publicEvents(state).some((item) => item.id === id),
    false
  );
  state = transitionContent(state, movement, id, 'Công bố');
  assert.equal(
    publicEvents(state).some((item) => item.id === id),
    true
  );
  assert.equal(
    publicNews(state).some((item) => item.id === 'mau-tin-tuc'),
    false
  );
  assert.equal(
    publicDocuments(state).some((item) => item.id === 'mau-van-ban'),
    false
  );
});

test('Hồ sơ SV5T đi qua cơ sở được chọn, chuyên môn, phê duyệt và kết quả Hội đồng', () => {
  const id = 'mau-sv5t';
  const branch = actor('ch_25cntt01');
  const club = actor('clb_sv5t');
  const chair = actor('ct');
  const member = INITIAL_STATE.members[0];
  let state = copy();
  const getDossier = () => state.dossiers.find((item) => item.id === id)!;
  assert.equal(canSeeDossier(state, club, getDossier()), false);
  assert.deepEqual(dossierActions(state, chair, getDossier()), []);
  assert.throws(() => transitionDossier(state, branch, id, 'Trả bổ sung'));
  state = transitionDossier(state, branch, id, 'Trả bổ sung', 'Thêm minh chứng.');
  assert.equal(canSeeDossier(state, actor('tcxdh'), getDossier()), false);
  assert.throws(() => submitMemberDossier(state, INITIAL_STATE.members[1], getDossier(), id));
  state = submitMemberDossier(state, member, getDossier(), id);
  state = transitionDossier(state, branch, id, 'Xác nhận và chuyển hồ sơ');
  state = transitionDossier(state, actor('tcxdh'), id, 'Chuyển thẩm định');
  state = transitionDossier(state, actor('pt_tgpt'), id, 'Xác nhận chuyên môn');
  state = transitionDossier(state, actor('tcxdh'), id, 'Trình phê duyệt');
  state = transitionDossier(state, actor('pct_tbkt'), id, 'Phê duyệt');
  assert.throws(() => transitionDossier(state, actor('pct_tbkt'), id, 'Ghi nhận ban hành', '42/QĐ-HSV'));
  assert.throws(() => transitionDossier(state, chair, id, 'Ghi nhận ban hành', '42/QĐ-HSV'));
  state = transitionDossier(state, chair, id, 'Ghi nhận ban hành', '42/QĐ-HSV', 'Hội đồng thông qua.');
  assert.equal(getDossier().status, 'issued');
});

test('Danh sách chờ nhận suất khi có chỗ, QR chặn điểm danh trùng và mã hết hạn', () => {
  const eventId = 'mau-tap-huan';
  const stateWithQr = { ...copy(), checkins: [{ eventId, code: 'QR123', until: 5, closed: false }] };
  const full = registerEvent(stateWithQr, 'member-linh', eventId, 1);
  assert.equal(full.registrations.at(-1)?.status, 'waiting');
  assert.throws(() => checkInMember(full, 'member-linh', 'QR123', 1));
  const slot = cancelRegistration(full, 'member-an', eventId, 1);
  assert.equal(slot.registrations[0].status, 'registered');
  assert.throws(() => checkInMember(slot, 'member-linh', 'QR123', 5));
  const checked = checkInMember(slot, 'member-linh', 'qr123', 4);
  assert.equal(checked.registrations[0].status, 'present');
  assert.throws(() => checkInMember(checked, 'member-linh', 'QR123', 4));
});

test('GCN xuất hiện sau ban hành và danh sách tăng dần theo MSSV', () => {
  const record: Dossier = {
    id: 'gcn',
    title: 'Hồ sơ GCN',
    description: 'Bản mẫu',
    kind: 'certificate',
    eventId: 'mau-tap-huan',
    recipients: ['member-linh', 'member-an'],
    status: 'office',
    history: [],
  };
  let state: OperationsState = { ...copy(), dossiers: [record] };
  state = transitionDossier(state, actor('vphsv'), 'gcn', 'Xác nhận danh sách');
  state = transitionDossier(state, actor('ct'), 'gcn', 'Phê duyệt');
  assert.equal(previewCertificates(state).length, 0);
  state = transitionDossier(state, actor('ct'), 'gcn', 'Ghi nhận ban hành', '43/QĐ-HSV');
  assert.deepEqual(
    previewCertificates(state).map((item) => item.studentId),
    ['2524800101', '2533400102']
  );
  assert.equal(publicDocuments(state).find((item) => item.id === 'qd-gcn')?.documentNumber, '43/QĐ-HSV');
});

test('Văn phòng chặn trùng khoảng mượn và ghi nhận bàn giao, trả', () => {
  let state = copy();
  const original = state.tickets.find((item) => item.id === 'mau-muon')!;
  state.tickets.push({ ...original, id: 'second' });
  const office = actor('vphsv');
  assert.throws(() => transitionTicket(state, actor('pt_tgpt'), original.id, 'Duyệt mượn'));
  state = transitionTicket(state, office, original.id, 'Duyệt mượn');
  assert.throws(() => transitionTicket(state, office, 'second', 'Duyệt mượn'));
  state = transitionTicket(state, office, original.id, 'Ghi nhận bàn giao');
  state = transitionTicket(state, office, original.id, 'Ghi nhận trả');
  state = transitionTicket(state, office, 'second', 'Duyệt mượn');
  assert.equal(state.tickets.find((item) => item.id === 'second')?.status, 'approved');
});

test('Thông báo tự tổng hợp theo quyền duyệt, trả bổ sung và cô lập cơ sở', () => {
  const chair = actor('ct');
  const vice = actor('pcttt');
  const movement = actor('pt_tgpt');
  const club = actor('clb_sv5t');
  let state = copy();

  assert.equal(
    notificationsForAccount(state, chair).some(
      (item) => item.category === 'approval' && item.itemId === 'mau-ngay-hoi'
    ),
    true
  );
  assert.equal(
    notificationsForAccount(state, vice).some(
      (item) => item.category === 'approval' && item.itemId === 'mau-ngay-hoi'
    ),
    false
  );

  state = updateGrant(state, chair, 'pt_tgpt', 'pcttt', true);
  assert.equal(
    notificationsForAccount(state, vice).some(
      (item) => item.category === 'approval' && item.itemId === 'mau-ngay-hoi'
    ),
    true
  );

  state = transitionContent(state, vice, 'mau-ngay-hoi', 'Trả bổ sung', 'Bổ sung dự toán kinh phí.');
  const returned = notificationsForAccount(state, movement).find(
    (item) => item.category === 'returned' && item.itemId === 'mau-ngay-hoi'
  );
  assert.ok(returned);
  assert.match(returned.summary, /Bổ sung dự toán kinh phí\./);

  assert.equal(
    notificationsForAccount(state, club).some((item) => item.itemId === 'mau-sv5t'),
    false
  );
  assert.equal(returned.priority, 'important');

  state = {
    ...state,
    tasks: [
      { id: 'qua-han', owner: 'pt_tgpt', title: 'Tổng hợp số liệu trễ hạn', due: localDay(-1), done: false },
      ...state.tasks,
    ],
  };
  assert.equal(
    notificationsForAccount(state, movement).some(
      (item) => item.itemId === 'qua-han' && item.priority === 'critical'
    ),
    true
  );
});

test('Luồng Trello Việc của tôi, Yêu cầu lại, Xác nhận hoàn thành và Tiến độ Chủ tịch 24 giờ', () => {
  let state = copy();
  const sender = actor('pt_tgpt');
  const receiver = actor('tg_tgpt');
  const id = 'mau-design';

  state = transitionTicket(state, receiver, id, 'Tiếp nhận');
  assert.equal(state.tickets.find((t) => t.id === id)?.status, 'working');

  state = transitionTicket(state, receiver, id, 'Yêu cầu bổ sung', 'Bổ sung kích thước băng rôn.');
  assert.equal(state.tickets.find((t) => t.id === id)?.status, 'returned');

  state = transitionTicket(state, sender, id, 'Gửi bổ sung', 'Đã gửi kích thước 3x1m.');
  assert.equal(state.tickets.find((t) => t.id === id)?.status, 'working');

  state = transitionTicket(state, receiver, id, 'Hoàn thành');
  assert.equal(state.tickets.find((t) => t.id === id)?.status, 'done');

  state = transitionTicket(state, sender, id, 'Yêu cầu lại', 'Chỉnh lại phông chữ tiêu đề.');
  assert.equal(state.tickets.find((t) => t.id === id)?.status, 'working');

  state = transitionTicket(state, receiver, id, 'Hoàn thành');
  state = transitionTicket(state, sender, id, 'Xác nhận hoàn thành');
  const finished = state.tickets.find((t) => t.id === id)!;
  assert.ok(finished.confirmedAt);

  const nowMs = Date.parse(finished.confirmedAt);
  assert.equal(
    chairProgressItems(state, 'tg_tgpt', nowMs + 3_600_000).some(
      (item) => item.id === id && item.statusTag === 'Hoàn tất'
    ),
    true
  );
  assert.equal(
    chairProgressItems(state, 'tg_tgpt', nowMs + 90_000_000).some((item) => item.id === id),
    false
  );
});

test('nextBranchCode sinh mã Chi hội nối tiếp và resolveBroadcastUnitIds lọc đúng cơ sở', () => {
  const units = INITIAL_STATE.units;
  const first27 = nextBranchCode(units, 27, 'QTKD');
  assert.equal(first27.code, '27QTKD01');
  assert.equal(first27.username, 'ch_27qtkd01');

  const second27 = nextBranchCode(
    [...units, { id: 'b27', name: 'Chi hội 27QTKD01', kind: 'branch', code: '27QTKD01', cohort: 27, facultyCode: 'QTKD' }],
    27,
    'QTKD'
  );
  assert.equal(second27.code, '27QTKD02');
  assert.equal(second27.username, 'ch_27qtkd02');

  const cnttBranches = resolveBroadcastUnitIds(units, {
    mode: 'branch_faculties',
    faculties: ['CNTT'],
  });
  assert.ok(cnttBranches.length > 0);
  assert.ok(cnttBranches.every((id) => units.find((u) => u.id === id)?.facultyCode === 'CNTT'));

  const sportsClubs = resolveBroadcastUnitIds(units, {
    mode: 'club_categories',
    clubCategories: ['THE_THAO'],
  });
  assert.ok(sportsClubs.length > 0);
  assert.ok(sportsClubs.every((id) => units.find((u) => u.id === id)?.clubCategory === 'THE_THAO'));

  const legacyFiltered = resolveBroadcastUnitIds(
    [{ id: 'chi-hoi-25cntt01', name: 'Chi hội 25CNTT01', kind: 'branch' }],
    { mode: 'branch_faculties', faculties: ['CNTT'] }
  );
  assert.deepEqual(legacyFiltered, ['chi-hoi-25cntt01']);
});

test('Từ chối tin tức kèm lý do, sanitizeRichHtml và nhận Broadcast tại cơ sở', () => {
  let state = copy();
  const chair = actor('ct');
  const branch = actor('ch_25cntt01');

  assert.throws(() => transitionContent(state, chair, 'mau-tin-tuc', 'Từ chối'));
  state = transitionContent(state, chair, 'mau-tin-tuc', 'Từ chối', 'Không phù hợp định hướng.');
  assert.equal(state.content.find((c) => c.id === 'mau-tin-tuc')?.status, 'rejected');

  assert.equal(
    sanitizeRichHtml('<p onclick="alert(1)">OK</p><script>evil()</script>'),
    '<p>OK</p>'
  );

  const targetIds = resolveBroadcastUnitIds(state.units, {
    mode: 'branch_faculties',
    faculties: ['CNTT'],
  });
  state = {
    ...state,
    broadcasts: [
      {
        id: 'bc-1',
        senderId: 'tcxdh',
        title: 'Triệu tập họp Chi hội CNTT',
        body: 'Họp tại 206.B06',
        priority: 'important',
        targetUnitIds: targetIds,
        createdAt: new Date().toISOString(),
      },
    ],
  };
  assert.equal(
    notificationsForAccount(state, branch).some(
      (n) => n.category === 'broadcast' && n.title === 'Triệu tập họp Chi hội CNTT'
    ),
    true
  );
  assert.equal(
    notificationsForAccount(state, actor('clb_sv5t')).some((n) => n.category === 'broadcast'),
    false
  );
});

test('Mượn tài sản tính lượng dùng đồng thời theo ngày và không mở lại phiếu đã trả', () => {
  const state = copy();
  const ticket = state.tickets.find((row) => row.id === 'mau-muon')!;
  const asset = state.assets.find((row) => row.id === ticket.assetId)!;
  asset.quantity = 2;
  const loan = { ...ticket, date: '2026-12-10', end: '2026-12-12', quantity: 1 };
  const existing: Ticket[] = [
    { ...loan, id: 'first', end: '2026-12-10', status: 'approved' },
    { ...loan, id: 'later', date: '2026-12-12', status: 'borrowed' },
  ];
  state.tickets = [loan, ...existing];
  const office = actor('vphsv');
  const approved = transitionTicket(state, office, loan.id, 'Duyệt mượn');
  assert.equal(approved.tickets[0].status, 'approved');
  assert.throws(() => transitionTicket({
    ...state, tickets: [loan, ...existing, { ...existing[0], id: 'same-day' }],
  }, office, loan.id, 'Duyệt mượn'), /không đủ số lượng/);
  const borrowed = transitionTicket(approved, office, loan.id, 'Ghi nhận bàn giao');
  const returned = transitionTicket(borrowed, office, loan.id, 'Ghi nhận trả');
  assert.throws(() => transitionTicket(returned, actor(loan.owner), loan.id, 'Yêu cầu lại', 'Mượn lại'));
});

test('Chặn gửi phiếu vượt tồn và kiểm tra lại khi bàn giao tài sản chưa được trả', () => {
  const state = copy();
  const date = localDay(2);
  const seed = state.tickets.find((item) => item.kind === 'loan')!;
  const loan = { ...seed, date, end: date, quantity: 1 };
  const existing = { ...loan, id: 'reserved', status: 'approved' as const };
  assert.throws(() => validateFacilityTicket(state, { ...loan, quantity: 2 }), /không đủ số lượng/);
  assert.throws(() => validateFacilityTicket({ ...state, tickets: [existing] }, loan), /không đủ số lượng/);
  validateFacilityTicket(state, { ...loan, assetId: undefined, otherAssetName: 'Máy chiếu ngoài danh mục' });
  assert.throws(() => validateFacilityTicket(state, { ...loan, assetId: undefined, otherAssetName: 'TS-001' }), /có trong danh mục/);

  const overdue = { ...existing, status: 'borrowed' as const, date: localDay(-2), end: localDay(-1) };
  assert.throws(() => transitionTicket({ ...state, tickets: [{ ...loan, status: 'approved' }, overdue] },
    actor('vphsv'), loan.id, 'Ghi nhận bàn giao'), /không đủ số lượng để bàn giao/);
});

test('Thêm hội viên giữ hồ sơ gốc, cấp tài khoản giữ cơ sở và lưu trữ giữ lịch sử', () => {
  const state = copy();
  const [an, other] = state.members;
  const unit = { id: 'test-unit', name: 'Đơn vị thử', kind: 'club' as const };
  state.units.push(unit);
  assert.equal(unitDisposition(state, unit.id), 'delete');
  assert.throws(() => saveRosterMembership(state, unit.id, { ...an, studentId: other.studentId }, { role: 'Thành viên' }, null));
  const added = saveRosterMembership(state, unit.id, { ...an, name: 'Tên nhập khi thêm' }, { role: 'Thành viên' }, null);
  assert.equal(added.members.find((row) => row.id === an.id)?.name, an.name);
  assert.equal(added.memberships.at(-1)?.memberId, an.id);
  const password = { salt: 'test', digest: 'test' };
  assert.throws(() => provisionUnitAccount(added, unit.id, 'ct', password));
  const provisioned = provisionUnitAccount(added, unit.id, 'clb_test', password);
  assert.equal(provisioned.units, added.units);
  assert.equal(provisioned.accounts.at(-1)?.unitId, unit.id);
  const active = { ...provisioned, tickets: [...provisioned.tickets, { ...state.tickets[0], owner: 'clb_test', status: 'new' as const }] };
  assert.equal(unitDisposition(active, unit.id), 'blocked');
  assert.throws(() => retireUnit(active, unit.id, 'archive'));
  const archived = retireUnit(provisioned, unit.id, 'archive');
  assert.equal(archived.units.at(-1)?.archived, true);
  assert.equal(archived.memberships, added.memberships);
  assert.throws(() => retireUnit(provisioned, unit.id, 'delete'));
});

test('GCN trả bổ sung lấy danh sách điểm danh mới, ban hành giữ mã và thông tin hội viên', () => {
  const state = copy();
  const eventId = 'mau-tap-huan';
  const event = state.content.find((row) => row.id === eventId)!;
  Object.assign(event, { volunteerApproval: '12/QĐ-HSV', volunteerDays: 1.5, timeSlot: 'AFTERNOON' });
  const [first, second] = state.members;
  state.registrations = [
    { eventId, memberId: first.id, status: 'present' },
    { eventId, memberId: second.id, status: 'registered' },
  ];
  const movement = actor('pt_tgpt');
  const office = actor('vphsv');
  const chair = actor('ct');
  const id = 'new-test-gcn';
  const submitted = requestEventCertificate(state, movement, eventId, id);
  assert.throws(() => openEventCheckin(submitted, movement, eventId));
  const returned = transitionDossier(submitted, office, id, 'Trả bổ sung', 'Kiểm tra lượt điểm danh.');
  const checkedIn = openEventCheckin(returned, movement, eventId);
  assert.throws(() => transitionDossier(checkedIn, movement, id, 'Gửi lại hồ sơ'));
  const present = checkInMember(checkedIn, second.id, checkedIn.checkins[0].code);
  present.checkins = present.checkins.map((row) => ({ ...row, closed: true }));
  const resubmitted = transitionDossier(present, movement, id, 'Gửi lại hồ sơ');
  assert.equal(resubmitted.dossiers[0].recipients?.length, 2);
  const confirmed = transitionDossier(resubmitted, office, id, 'Xác nhận danh sách');
  const approved = transitionDossier(confirmed, chair, id, 'Phê duyệt');
  const issued = transitionDossier(approved, chair, id, 'Ghi nhận ban hành', '43/QĐ-HSV');
  const certificates = previewCertificates(issued);
  assert.equal(certificates[0].volunteerDays, 1.5);
  assert.equal(publicEvents(issued).find((row) => row.id === eventId)?.startTime.slice(11, 16), '12:30');
  assert.equal(formatEventTimeRange('2026-12-06T00:30:00Z', '2026-12-07T13:30:00Z'), '07:30, 06/12/2026 – 20:30, 07/12/2026');
  const legacy = preserveIssuedCertificates({ ...issued, dossiers: [{ ...issued.dossiers[0], certificates: undefined }] });
  assert.deepEqual(previewCertificates(legacy).map((row) => row.certCode), certificates.map((row) => row.certCode));
  assert.deepEqual(previewCertificates({
    ...issued, members: issued.members.map((row) => ({ ...row, name: 'Tên mới', studentId: '9999999999' })),
  }), certificates);
  assert.equal(publicEvents({ ...issued, content: issued.content.map((row) => ({ ...row, volunteerApproval: undefined })) })
    .find((row) => row.id === eventId)?.baseVolunteerDays, 0);
});

test('Cuộc thi chấm từng loại câu, trả điểm sau tự luận và giới hạn theo lượt đã dùng', () => {
  const state = copy();
  const member = state.members[0];
  const contest: Content = {
    id: 'test-contest', kind: 'contest', title: 'Cuộc thi tổng hợp', description: 'Bốn loại câu',
    date: '2026-12-06', end: '2026-12-07', status: 'published', visibility: 'public', history: [],
    durationMinutes: 10, passScore: 90, maxAttempts: 1,
    contestQuestions: [
      { id: 'single', type: 'single', prompt: 'Một', options: ['A', 'B'], correctIndexes: [1] },
      { id: 'multi', type: 'multiple', prompt: 'Nhiều', options: ['A', 'B', 'C'], correctIndexes: [0, 2] },
      { id: 'boolean', type: 'boolean', prompt: 'Đúng hay sai?', options: ['Đúng', 'Sai'], correctIndexes: [0] },
      { id: 'essay', type: 'essay', prompt: 'Giải thích', options: [], correctIndexes: [] },
    ],
  };
  state.content.push(contest);
  const now = Date.parse('2026-12-07T23:58:00+07:00');
  let started = startContest(state, member, contest.id, now);
  const attempt = started.contestAttempts![0];
  assert.equal(attempt.deadline, Date.parse('2026-12-07T23:59:59.999+07:00'));
  assert.throws(() => saveContestAnswer(started, member.id, attempt.id, 'single', [0, 1], now));
  assert.throws(() => saveContestAnswer(started, member.id, attempt.id, 'single', [1], attempt.deadline));
  for (const [question, answer] of Object.entries({ single: [1], multi: [2, 0], boolean: [0], essay: 'Giải thích đầy đủ.' })) {
    started = saveContestAnswer(started, member.id, attempt.id, question, answer, now);
  }
  const submitted = submitContest(started, member.id, attempt.id, attempt.deadline + 50);
  assert.equal(submitted.contestAttempts![0].score, undefined);
  assert.equal(submitContest(submitted, member.id, attempt.id, attempt.deadline), submitted);
  assert.throws(() => startContest(submitted, member, contest.id, now));
  assert.throws(() => gradeContestEssays(submitted, actor('tg_tgpt'), attempt.id, { essay: 80 }));
  assert.throws(() => gradeContestEssays(submitted, actor('pt_tgpt'), attempt.id, { essay: 150 }));
  const graded = gradeContestEssays(submitted, actor('pt_tgpt'), attempt.id, { essay: 80 });
  assert.equal(graded.contestAttempts![0].score, 95);
  assert.equal(graded.contestAttempts![0].passed, true);
});

test('Số lượng hiện khi mượn khớp mức Văn phòng kiểm tra lúc duyệt', () => {
  const state = copy();
  const loan = { ...state.tickets.find((row) => row.kind === 'loan')!, quantity: 1, date: localDay(2), end: localDay(3) };
  state.assets = [{ id: loan.assetId!, code: 'LOA', name: 'Loa', quantity: 2 }];
  state.tickets = [{ ...loan, id: 'already-approved', status: 'approved', quantity: 1 }, loan];

  assert.equal(availableLoanQuantity(state, { assetId: loan.assetId, date: loan.date }), undefined);
  assert.equal(availableLoanQuantity(state, loan), 1);
  assert.doesNotThrow(() => validateFacilityTicket(state, loan));
  assert.throws(() => transitionTicket({
    ...state, assets: state.assets.map((asset) => ({ ...asset, quantity: 0 })),
  }, actor('vphsv'), loan.id, 'Duyệt mượn'), (error: unknown) =>
    error instanceof FieldErrors && Boolean(error.fields.quantity));
});

test('Cuộc thi có lỗi cho từng câu và từng nhóm cần sửa', () => {
  const issues = contestQuestionIssues([
    { id: 'single', type: 'single', prompt: '', options: ['A', 'A'], correctIndexes: [] },
    { id: 'essay', type: 'essay', prompt: '   ', options: [], correctIndexes: [] },
    { id: 'valid', type: 'multiple', prompt: 'Chọn A và B', options: ['A', 'B'], correctIndexes: [0, 1] },
  ]);
  assert.deepEqual(issues.map(({ index, field }) => [index, field]), [
    [0, 'prompt'], [0, 'options'], [0, 'correct'], [1, 'prompt'],
  ]);
});
