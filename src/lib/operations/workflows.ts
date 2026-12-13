import { UNIT_REVIEW_LABELS } from '@/lib/operations/model';
import { messageReviews } from '@/lib/operations/member-messages';
import { awardPoints } from '@/lib/operations/points';
import { inferBranchCohort, inferBranchFaculty } from '@/lib/operations/unit-directory';
import { FieldErrors } from '@/lib/operations/field-errors';
import { contestConfigError } from '@/lib/operations/contests';
import { certificateSnapshot, confirmedVolunteerDays, validRegistrationDeadline } from '@/lib/operations/certificates';
import {
  activeBranches,
  AREAS,
  AREA_IDS,
  MEETING_ROOMS,
  ROOM_SESSIONS,
  isFacilityTicket,
  CONTENT_AREA,
  CONTENT_LABELS,
  DOSSIER_LABELS,
  STATUS_LABELS,
  ticketStatusLabel,
  TICKET_DESTINATION,
  TICKET_LABELS,
  isPublicationHidden,
  localDay,
  unitMemberRole,
} from '@/lib/operations/model';
import type {
  Account,
  Area,
  Attachment,
  BranchFacultyShort,
  Content,
  Dossier,
  HistoryEntry,
  LeadershipAccount,
  NotificationPriority,
  OperationsState,
  Registration,
  Ticket,
  Unit,
  ViceChair,
} from '@/lib/operations/model';
import type { ClubCategory } from '@/types';

export const canOperate = (account: Account, area: Area) => account.id === 'ct' || account.area === area;

export function canApprove(account: Account, area: Area, state: OperationsState) {
  return account.id === 'ct' || state.grants[area].some((id) => id === account.id);
}

export function unitAccount(state: OperationsState, unitId?: string) {
  return unitId && state.accounts.find((account) => account.unitId === unitId);
}

function log(actor: string, action: string, note?: string): HistoryEntry {
  return { actor, action, note, at: new Date().toISOString() };
}

export function updateGrant(
  state: OperationsState,
  account: Account,
  area: Area,
  vice: ViceChair,
  grant: boolean
) {
  if (account.id !== 'ct') throw new Error('Chỉ Chủ tịch được phân quyền phê duyệt.');
  const current = state.grants[area];
  return {
    ...state,
    grants: {
      ...state.grants,
      [area]: grant ? [...new Set([...current, vice])] : current.filter((id) => id !== vice),
    },
  };
}

export function canSeeContent(state: OperationsState, account: Account, item: Content) {
  return (
    canOperate(account, CONTENT_AREA[item.kind]) ||
    item.status === 'internal' ||
    (item.status === 'published' && !isPublicationHidden(state, item.id)) ||
    (item.status === 'review' && canApprove(account, CONTENT_AREA[item.kind], state))
  );
}

export function contentActions(state: OperationsState, account: Account, item: Content) {
  const area = CONTENT_AREA[item.kind];
  if (item.status === 'review' && canApprove(account, area, state))
    return ['Phê duyệt', 'Trả bổ sung', 'Từ chối'];
  if (!canOperate(account, area)) return [];
  if (item.status === 'draft' || item.status === 'returned') return ['Trình duyệt'];
  if (item.status === 'approved') return ['Công bố'];
  return [];
}

export function addContentWorkInformation(state: OperationsState, account: Account, id: string, note: string, attachments: Attachment[]) {
  const actor = state.accounts.find((row) => row.id === account.id);
  const item = state.content.find((row) => row.id === id);
  if (!actor || !item || !(
    (item.status === 'review' && canApprove(actor, CONTENT_AREA[item.kind], state)) ||
    (item.status === 'returned' && (actor.area === CONTENT_AREA[item.kind] || (actor.id === 'ct' && item.history[0]?.actor === 'ct')))
  )) throw new Error('Đầu việc đã chuyển bước hoặc tài khoản chưa có quyền bổ sung.');
  if (!note.trim() && !attachments.length) throw new Error('Nhập nội dung hoặc chọn ít nhất một tệp.');
  const update = { ...log(actor.id, 'Gửi thêm thông tin', note.trim() || undefined), attachments };
  return {
    ...state,
    content: state.content.map((row) => row === item ? { ...row, workUpdates: [...(row.workUpdates ?? []), update] } : row),
  };
}

export function transitionContent(
  state: OperationsState,
  account: Account,
  id: string,
  action: string,
  note = ''
) {
  const item = state.content.find((entry) => entry.id === id);
  if (!item || !contentActions(state, account, item).includes(action)) {
    throw new Error('Trạng thái đã thay đổi hoặc tài khoản chưa có quyền xử lý.');
  }
  const advancing = ['Trình duyệt', 'Phê duyệt', 'Công bố'].includes(action);
  if (advancing && item.kind === 'news' && !item.date) throw new Error('Chọn ngày dự kiến đăng trước khi gửi duyệt.');
  if (advancing && item.kind === 'contest') {
    const error = contestConfigError(item);
    if (error) throw new Error(error);
  }
  if (advancing && item.kind === 'event') {
    if (!item.date || !item.end || item.end < item.date || !Number.isInteger(item.capacity) ||
      (item.capacity ?? 0) < 1 || (item.capacity ?? 0) > 5000 || !item.location?.trim()) {
      throw new Error('Kiểm tra ngày, địa điểm và chỉ tiêu sự kiện trước khi gửi.');
    }
    if (!validRegistrationDeadline(item)) throw new Error('Hạn đăng ký không được muộn hơn giờ bắt đầu sự kiện.');
    const volunteerDays = item.volunteerDays ?? 0;
    if (!Number.isInteger(volunteerDays * 2) || volunteerDays < 0 || volunteerDays > 10) {
      throw new Error('Kiểm tra số ngày tình nguyện đã được xác nhận.');
    }
    if (volunteerDays > 0 && !item.volunteerApproval?.trim()) {
      throw new Error('Nhập số hoặc mã căn cứ xác nhận ngày tình nguyện.');
    }
  }
  if ((action === 'Trả bổ sung' || action === 'Từ chối') && !note.trim()) {
    throw new Error(action === 'Từ chối' ? 'Nhập lý do từ chối.' : 'Nhập nội dung cần bổ sung.');
  }
  const status: Content['status'] =
    action === 'Trình duyệt'
      ? 'review'
      : action === 'Phê duyệt'
        ? 'approved'
        : action === 'Công bố'
          ? 'published'
          : action === 'Từ chối'
            ? 'rejected'
            : 'returned';
  const entry: Content = {
    ...item,
    status,
    resultDismissed: false,
    history: [...item.history, log(account.id, action, note)],
  };
  return { ...state, content: state.content.map((record) => (record.id === id ? entry : record)) };
}

export function dossierArea(dossier: Dossier): Area {
  return dossier.kind === 'certificate' ? 'pt_tgpt' : 'tcxdh';
}

export function canSeeDossier(state: OperationsState, account: Account, item: Dossier) {
  if (item.kind !== 'certificate') return false;
  if (canOperate(account, 'pt_tgpt') || canOperate(account, 'vphsv')) return true;
  return (
    ['approval', 'issuing', 'issued'].includes(item.status) && canApprove(account, dossierArea(item), state)
  );
}

export function dossierActions(state: OperationsState, account: Account, item: Dossier) {
  if (!canSeeDossier(state, account, item)) return [];
  switch (item.status) {
    case 'office':
      return canOperate(account, 'vphsv') ? ['Xác nhận danh sách', 'Trả bổ sung'] : [];
    case 'approval':
      return canApprove(account, dossierArea(item), state) ? ['Phê duyệt', 'Trả bổ sung'] : [];
    case 'issuing':
      return account.id === 'ct' ? ['Ghi nhận ban hành'] : [];
    case 'returned':
      if (item.memberId) return [];
      return (account.unitId && account.unitId === item.unitId) ||
        (item.kind === 'certificate' && canOperate(account, 'pt_tgpt'))
        ? ['Gửi lại hồ sơ']
        : [];
    default:
      return [];
  }
}

export function transitionDossier(
  state: OperationsState,
  account: Account,
  id: string,
  action: string,
  note = ''
) {
  const item = state.dossiers.find((entry) => entry.id === id);
  if (!item || !dossierActions(state, account, item).includes(action)) {
    throw new Error('Trạng thái đã thay đổi hoặc tài khoản chưa có quyền xử lý.');
  }
  if ((action === 'Trả bổ sung' || action === 'Ghi nhận ban hành') && !note.trim()) {
    throw new Error(action === 'Trả bổ sung' ? 'Nhập nội dung cần bổ sung.' : 'Nhập số quyết định đã ký.');
  }
  const destination: Record<string, Dossier['status']> = {
    'Xác nhận danh sách': 'approval',
    'Phê duyệt': 'issuing',
    'Trả bổ sung': 'returned',
    'Ghi nhận ban hành': 'issued',
    'Gửi lại hồ sơ': 'office',
  };
  const updatedRecipients =
    action === 'Gửi lại hồ sơ' && item.kind === 'certificate'
      ? sealedAttendance(state, item.eventId)
      : item.recipients;
  const entry: Dossier = {
    ...item,
    recipients: updatedRecipients,
    status: destination[action],
    previousStep: item.status,
    history: [...item.history, log(account.id, action, note)],
    ...(action === 'Ghi nhận ban hành' ? { decision: note.trim() } : {}),
  };
  if (entry.status === 'issued' && entry.kind === 'certificate') {
    const event = state.content.find((record) => record.id === entry.eventId);
    entry.certificates = certificateSnapshot(state, entry, confirmedVolunteerDays(event));
  }
  return { ...state, dossiers: state.dossiers.map((record) => (record.id === id ? entry : record)) };
}

export function canSubmitConsultation(account: Account) {
  return AREA_IDS.some((area) => account.id === area);
}

export function validateTicketRecipient(state: OperationsState, account: Account, kind: Ticket['kind'], recipientId: string) {
  const actor = state.accounts.find((entry) => entry.id === account.id
    && (!entry.unitId || state.units.some((unit) => unit.id === entry.unitId && !unit.archived)));
  if (!actor) throw new Error('Tài khoản gửi không còn hoạt động.');
  if (isFacilityTicket(kind) && recipientId !== 'vphsv') throw new Error('Phiếu này được gửi trực tiếp đến Văn phòng.');
  if (recipientId === account.id && !(isFacilityTicket(kind) && account.id === 'vphsv')) {
    throw new Error('Không thể gửi yêu cầu cho chính tài khoản đang đăng nhập.');
  }
  const target = state.accounts.find((item) => item.id === recipientId
    && (!item.unitId || state.units.some((unit) => unit.id === item.unitId && !unit.archived)));
  if (!target) throw new Error('Đơn vị tiếp nhận không còn hoạt động.');
  if (actor.unitId && (recipientId === 'ct' || recipientId === 'pcttt' || recipientId === 'pct_tbkt')) {
    throw new Error('Cơ sở Hội gửi yêu cầu đến ban chuyên môn hoặc cơ sở Hội.');
  }
}

export function submitConsultation(
  state: OperationsState, account: Account, title: string, description: string, attachments: Attachment[], id: string,
) {
  const actor = state.accounts.find((item) => item.id === account.id);
  if (!actor?.area || !canSubmitConsultation(actor)) throw new Error('Tài khoản không có quyền trình xin ý kiến.');
  if (!title.trim() || !description.trim()) throw new Error('Nhập tiêu đề và nội dung cần xin ý kiến.');
  const assigned = state.grants[actor.area];
  const ticket: Ticket = {
    id, kind: 'consultation', owner: actor.id, title, description, attachments, status: 'new',
    consultation: { area: actor.area, reviewers: assigned.length ? [...assigned] : ['ct'] },
    history: createHistory(actor.id, 'Trình xin ý kiến Thường trực'),
  };
  return { ...state, tickets: [ticket, ...state.tickets] };
}

export function handlesTicket(account: Account, ticket: Ticket) {
  if (isFacilityTicket(ticket.kind)) return account.id === 'vphsv';
  if (ticket.kind === 'consultation') {
    const review = ticket.consultation;
    if (!review) return false;
    if (review.awaitingChair) return account.id === 'ct';
    return review.assignedTo === account.id
      || (!review.assignedTo && review.reviewers.some((id) => id === account.id));
  }
  if (ticket.targetAccountId) return account.id === ticket.targetAccountId;
  const receiver = TICKET_DESTINATION[ticket.kind];
  return account.id === 'ct' || account.id === receiver;
}

export function seesTicket(account: Account, ticket: Ticket) {
  return ticket.owner === account.id || handlesTicket(account, ticket)
    || (ticket.kind === 'consultation' && ticket.consultation?.assignedTo === account.id);
}

export function isCalendarDate(date?: string): date is string {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

function isRoomTime(value?: string): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(value) && isCalendarDate(value.slice(0, 10)));
}

function roomRange(ticket: Ticket) {
  if (isRoomTime(ticket.roomStart) && isRoomTime(ticket.roomEnd)) return [ticket.roomStart, ticket.roomEnd];
  // A legacy booking records only a session, so keep it visible as a potential clash that day.
  if (isCalendarDate(ticket.date) && ticket.roomSession) return [`${ticket.date}T00:00`, `${ticket.date}T24:00`];
}

export function roomBookingsOverlap(first: Ticket, second: Ticket) {
  if (first.room !== second.room) return false;
  if (!first.roomStart && !second.roomStart) return first.date === second.date && first.roomSession === second.roomSession;
  const left = roomRange(first);
  const right = roomRange(second);
  return Boolean(left && right && left[0] < right[1] && right[0] < left[1]);
}

export function validateFacilityTicket(state: OperationsState, ticket: Ticket, creating = true) {
  if (ticket.kind === 'room') {
    if (!ticket.room || !Object.hasOwn(MEETING_ROOMS, ticket.room)) throw new FieldErrors({ room: 'Chọn phòng sử dụng.' });
    if (creating || ticket.roomStart || ticket.roomEnd) {
      const { roomStart, roomEnd } = ticket;
      if (!isRoomTime(roomStart) || !isRoomTime(roomEnd) || roomEnd <= roomStart) {
        throw new FieldErrors({ roomEnd: 'Chọn ngày giờ kết thúc sau ngày giờ bắt đầu.' });
      }
      if (creating && Date.parse(`${roomStart}:00+07:00`) < Math.floor(Date.now() / 60_000) * 60_000) throw new FieldErrors({ roomStart: 'Chọn thời gian bắt đầu từ hiện tại trở đi.' });
    } else if (!isCalendarDate(ticket.date) || !ticket.roomSession || !ROOM_SESSIONS.includes(ticket.roomSession)) {
      throw new Error('Kiểm tra ngày sử dụng và buổi ghi trên phiếu.');
    }
    if (ticket.attendees !== undefined && (!Number.isInteger(ticket.attendees) || ticket.attendees < 1)) {
      throw new FieldErrors({ attendees: 'Nhập số người dự kiến hợp lệ.' });
    }
    return;
  }

  const requestedQuantity = ticket.quantity ?? (creating ? 0 : 1);
  if (!isCalendarDate(ticket.date) || !isCalendarDate(ticket.end) || ticket.end < ticket.date || (creating && ticket.date < localDay())) {
    throw new FieldErrors({ end: 'Chọn ngày mượn và ngày trả hợp lệ.' });
  }
  if (!Number.isInteger(requestedQuantity) || requestedQuantity < 1) throw new FieldErrors({ quantity: 'Nhập số lượng mượn hợp lệ.' });
  if (!ticket.assetId && ticket.otherAssetName?.trim()) {
    const name = ticket.otherAssetName.trim().toLocaleLowerCase('vi');
    if (state.assets.some((asset) => [asset.code, asset.name].some((value) => value.trim().toLocaleLowerCase('vi') === name))) {
      throw new FieldErrors({ otherAssetName: 'Tài sản này có trong danh mục. Hãy chọn tài sản theo tên hoặc mã.' });
    }
    return;
  }
  const available = availableLoanQuantity(state, ticket);
  if (available === undefined) throw new FieldErrors({ asset: 'Chọn tài sản trong danh mục hoặc nhập tên tài sản khác.' });
  if (requestedQuantity > available) throw new FieldErrors({
    quantity: 'Tài sản đã được đặt hết hoặc không đủ số lượng trong khoảng thời gian này.',
  });
}

export function availableLoanQuantity(state: OperationsState, ticket: Pick<Ticket, 'assetId' | 'date' | 'end'> & { id?: string }) {
  const asset = state.assets.find((item) => item.id === ticket.assetId);
  const { date, end } = ticket;
  if (!asset || !isCalendarDate(date) || !isCalendarDate(end) || end < date) return;
  const changes = new Map<number, number>();
  const day = (value: string) => Date.parse(`${value}T00:00:00Z`);
  const bump = (date: number, delta: number) => changes.set(date, (changes.get(date) ?? 0) + delta);
  for (const other of state.tickets) {
    if (other.id === ticket.id || other.kind !== 'loan' || other.assetId !== asset.id ||
      !['approved', 'borrowed'].includes(other.status) || !other.date || !other.end ||
      other.date > end || other.end < date) continue;
    const start = other.date > date ? other.date : date;
    const last = other.end < end ? other.end : end;
    bump(day(start), other.quantity ?? 1);
    bump(day(last) + 86_400_000, -(other.quantity ?? 1));
  }
  let concurrent = 0;
  let peak = 0;
  for (const date of [...changes.keys()].sort((a, b) => a - b)) {
    concurrent += changes.get(date) ?? 0;
    peak = Math.max(peak, concurrent);
  }
  return Math.max(0, (asset.quantity ?? 1) - peak);
}

export function canAddTicketInformation(account: Account, ticket: Ticket) {
  return !isFacilityTicket(ticket.kind) && seesTicket(account, ticket) && !ticket.confirmedAt && ticket.status !== 'rejected';
}

const TICKET_ACTION_ALIASES: Record<string, string> = {
  'Hoàn tất': 'Hoàn thành',
  'Trả bổ sung': 'Yêu cầu bổ sung',
  'Gửi lại yêu cầu': 'Gửi bổ sung',
};

export function ticketActions(account: Account, ticket: Ticket) {
  if (ticket.confirmedAt) return [];
  if (ticket.status === 'returned' && ticket.owner === account.id) return ['Gửi bổ sung'];
  if (ticket.status === 'done' && ticket.owner === account.id && ticket.kind !== 'consultation') {
    return ['loan', 'membership', 'transfer'].includes(ticket.kind) ? ['Xác nhận hoàn thành'] : ['Xác nhận hoàn thành', 'Yêu cầu lại'];
  }
  if (!handlesTicket(account, ticket)) return [];
  if (ticket.kind === 'loan') {
    if (ticket.status === 'new' || ticket.status === 'working') return ['Duyệt mượn', 'Yêu cầu bổ sung', 'Từ chối'];
    if (ticket.status === 'approved') return ['Ghi nhận bàn giao'];
    if (ticket.status === 'borrowed') return ['Ghi nhận trả'];
    return [];
  }
  if (ticket.kind === 'room') {
    return ticket.status === 'new' || ticket.status === 'working'
      ? ['Duyệt đặt phòng', 'Yêu cầu bổ sung', 'Từ chối'] : [];
  }
  if (ticket.kind === 'consultation') {
    if (ticket.status !== 'new' && ticket.status !== 'working') return [];
    if (ticket.consultation?.awaitingChair) return ['Phản hồi ý kiến Chủ tịch'];
    return account.id === 'ct'
      ? ['Phê duyệt', 'Gửi ý kiến', 'Yêu cầu bổ sung', 'Từ chối']
      : ['Phê duyệt', 'Gửi ý kiến', 'Yêu cầu bổ sung', 'Từ chối', 'Xin ý kiến Chủ tịch', 'Chuyển quyền phê duyệt cho Chủ tịch'];
  }
  if (ticket.kind === 'membership' || ticket.kind === 'transfer') {
    if (ticket.status === 'new') return ['Tiếp nhận', 'Duyệt cập nhật', 'Yêu cầu bổ sung', 'Từ chối'];
    if (ticket.status === 'working') return ['Duyệt cập nhật', 'Yêu cầu bổ sung', 'Từ chối'];
    return [];
  }
  if (ticket.status === 'new') return ['Tiếp nhận', 'Yêu cầu bổ sung', 'Từ chối'];
  if (ticket.status === 'working') return ['Hoàn thành', 'Yêu cầu bổ sung'];
  return [];
}

export function transitionTicket(
  state: OperationsState,
  account: Account,
  id: string,
  action: string,
  note = '',
  attachments: Attachment[] = []
) {
  const canonical = TICKET_ACTION_ALIASES[action] || action;
  const ticket = state.tickets.find((item) => item.id === id);
  const actor = state.accounts.find((entry) => entry.id === account.id
    && (!entry.unitId || state.units.some((unit) => unit.id === entry.unitId && !unit.archived)));
  const addingInformation = canonical === 'Gửi thêm thông tin';
  if (!ticket || !actor || !(addingInformation ? canAddTicketInformation(actor, ticket) : ticketActions(actor, ticket).includes(canonical))) {
    throw new Error('Yêu cầu đã thay đổi hoặc tài khoản chưa có quyền xử lý.');
  }
  if (['Yêu cầu bổ sung', 'Từ chối', 'Gửi ý kiến', 'Phản hồi ý kiến Chủ tịch', 'Yêu cầu lại'].includes(canonical) && !note.trim()) {
    throw new Error('Nhập nội dung phản hồi.');
  }
  if ((addingInformation || canonical === 'Gửi bổ sung') && !note.trim() && !attachments.length) {
    throw new Error('Nhập nội dung hoặc chọn ít nhất một tệp.');
  }
  const history = [...ticket.history, {
    ...log(actor.id, canonical, note.trim() || undefined),
    attachments: attachments.length ? attachments : undefined,
  }];
  if (addingInformation) {
    return { ...state, tickets: state.tickets.map((item) => item.id === id ? { ...item, history } : item) };
  }
  if (['Duyệt đặt phòng', 'Duyệt mượn', 'Ghi nhận bàn giao'].includes(canonical)) {
    validateFacilityTicket(state, ticket, false);
  }
  if (canonical === 'Ghi nhận bàn giao' && ticket.assetId) {
    const asset = state.assets.find((item) => item.id === ticket.assetId);
    const checkedOut = state.tickets
      .filter((item) => item.kind === 'loan' && item.assetId === asset?.id && item.status === 'borrowed')
      .reduce((total, item) => total + (item.quantity ?? 1), 0);
    if (checkedOut + (ticket.quantity ?? 1) > (asset?.quantity ?? 1)) {
      throw new Error('Tài sản đang được mượn, không đủ số lượng để bàn giao.');
    }
  }
  let memberships = state.memberships;
  if (canonical === 'Duyệt cập nhật') {
    const { memberId, unitId } = ticket;
    if (!memberId || !unitId) throw new Error('Thiếu hội viên hoặc đơn vị tiếp nhận.');
    if (memberships.some((row) => row.unitId === unitId && row.memberId === memberId))
      throw new Error('Hội viên đã thuộc đơn vị này.');
    const unit = state.units.find((entry) => entry.id === unitId);
    if (!unit || unit.archived) throw new Error('Đơn vị tiếp nhận không còn hoạt động.');
    if (ticket.kind === 'transfer' && ticket.sourceUnitId) {
      const current = activeBranches(state, memberId);
      if (unit.kind !== 'branch' || current.length !== 1 || current[0].id !== ticket.sourceUnitId)
        throw new Error('Chi hội sinh hoạt đã thay đổi. Kiểm tra lại đề nghị chuyển.');
      if (state.unitRequests?.some(r => r.kind === 'core' && r.status === 'review' && r.memberId === memberId && r.unitId === ticket.sourceUnitId))
        throw new Error('Xử lý đề nghị nòng cốt ở Chi hội cũ trước khi chuyển.');
    }
    if (unit.kind === 'branch' && ticket.kind !== 'transfer' && activeBranches(state, memberId).length)
      throw new Error('Hội viên đã có Chi hội. Vui lòng gửi yêu cầu chuyển sinh hoạt Hội.');
    memberships = memberships.filter((row) => {
      if (row.memberId !== memberId) return true;
      if (row.unitId === unitId) return false;
      if (ticket.sourceUnitId) return row.unitId !== ticket.sourceUnitId;
      return (
        ticket.kind !== 'transfer' ||
        !state.units.some((entry) => entry.id === row.unitId && entry.kind === 'branch')
      );
    });
    memberships.push({ unitId, memberId, role: unitMemberRole(unit) });
  }
  const map: Record<string, Ticket['status']> = {
    'Duyệt mượn': 'approved',
    'Duyệt đặt phòng': 'approved',
    'Phê duyệt': 'approved',
    'Gửi ý kiến': 'done',
    'Xin ý kiến Chủ tịch': 'working',
    'Phản hồi ý kiến Chủ tịch': 'working',
    'Chuyển quyền phê duyệt cho Chủ tịch': 'working',
    'Từ chối': 'rejected',
    'Ghi nhận bàn giao': 'borrowed',
    'Ghi nhận trả': 'done',
    'Duyệt cập nhật': 'done',
    'Tiếp nhận': 'working',
    'Yêu cầu bổ sung': 'returned',
    'Hoàn thành': 'done',
    'Gửi bổ sung': 'working',
    'Yêu cầu lại': 'working',
    'Xác nhận hoàn thành': 'done',
  };
  const nextSupplement =
    ['Yêu cầu bổ sung', 'Yêu cầu lại', 'Từ chối', 'Gửi bổ sung'].includes(canonical)
      ? note.trim()
      : canonical === 'Hoàn thành'
        ? undefined
        : ticket.supplementNote;
  let consultation = ticket.consultation;
  if (consultation && handlesTicket(actor, ticket)) {
    consultation = { ...consultation };
    if (canonical === 'Chuyển quyền phê duyệt cho Chủ tịch') {
      consultation.assignedTo = 'ct';
    } else if (canonical === 'Phản hồi ý kiến Chủ tịch') {
      consultation.awaitingChair = false;
    } else {
      consultation.assignedTo ??= actor.id as LeadershipAccount;
      if (canonical === 'Xin ý kiến Chủ tịch') consultation.awaitingChair = true;
    }
  }
  const entry: Ticket = {
    ...ticket,
    consultation,
    status: map[canonical],
    supplementNote: nextSupplement,
    confirmedAt:
      canonical === 'Xác nhận hoàn thành'
        ? new Date().toISOString()
        : canonical === 'Yêu cầu lại'
          ? undefined
          : ticket.confirmedAt,
    history,
  };
  const applications = state.applications.map((row) => {
    if (row.id !== ticket.applicationId) return row;
    if (canonical === 'Duyệt cập nhật') return { ...row, status: 'done' as const };
    if (canonical === 'Từ chối') return { ...row, status: 'rejected' as const };
    return row;
  });
  return {
    ...state,
    memberships,
    applications,
    tickets: state.tickets.map((record) => (record.id === id ? entry : record)),
  };
}

export function registerEvent(state: OperationsState, memberId: string, eventId: string, capacity: number) {
  if (state.registrations.some((item) => item.memberId === memberId && item.eventId === eventId)) return state;
  if (isPublicationHidden(state, eventId)) throw new Error('Sự kiện đã gỡ công bố và không nhận đăng ký mới.');
  const occupied = state.registrations.filter(
    (row) => row.eventId === eventId && row.status !== 'waiting'
  ).length;
  const status: Registration['status'] = capacity > 0 && occupied >= capacity ? 'waiting' : 'registered';
  return { ...state, registrations: [...state.registrations, { eventId, memberId, status }] };
}

export function cancelRegistration(
  state: OperationsState,
  memberId: string,
  eventId: string,
  capacity: number
): OperationsState {
  const current = state.registrations.find((row) => row.memberId === memberId && row.eventId === eventId);
  if (!current || current.status === 'present') return state;
  const remaining = state.registrations.filter((row) => row !== current);
  const occupied = remaining.filter((row) => row.eventId === eventId && row.status !== 'waiting').length;
  const next =
    capacity === 0 || occupied < capacity
      ? remaining.find((row) => row.eventId === eventId && row.status === 'waiting')
      : undefined;
  return {
    ...state,
    registrations: remaining.map((row) => (row === next ? { ...row, status: 'registered' } : row)),
  };
}


export function canOpenCheckin(state: OperationsState, account: Account, eventId: string) {
  const event = state.content.find((item) => item.id === eventId);
  return canOperate(account, 'pt_tgpt') && event?.kind === 'event' && event.status === 'published'
    && !state.dossiers.some((item) => item.eventId === eventId && item.kind === 'certificate' && item.status !== 'returned');
}

export function openEventCheckin(state: OperationsState, account: Account, eventId: string): OperationsState {
  if (!canOpenCheckin(state, account, eventId)) throw new Error('Danh sách điểm danh đã chốt.');
  const session = {
    eventId,
    code: crypto.randomUUID().slice(0, 8).toUpperCase(),
    until: Date.now() + 15 * 60_000,
    closed: false,
  };
  return { ...state, checkins: [session, ...state.checkins.filter((row) => row.eventId !== eventId)] };
}

export function sealedAttendance(state: OperationsState, eventId?: string) {
  if (state.checkins.some((row) => row.eventId === eventId && !row.closed && row.until > Date.now())) {
    throw new Error('Đóng phiên điểm danh trước khi chốt danh sách.');
  }
  const present = new Set(state.registrations
    .filter((row) => row.eventId === eventId && row.status === 'present')
    .map((row) => row.memberId));
  const recipients = state.members.filter((row) => present.has(row.id))
    .sort((a, b) => a.studentId.localeCompare(b.studentId))
    .map((row) => row.id);
  if (!recipients.length) throw new Error('Chưa có hội viên đã điểm danh.');
  return recipients;
}

export function requestEventCertificate(state: OperationsState, account: Account, eventId: string, id: string) {
  if (!canOpenCheckin(state, account, eventId) || state.dossiers.some((row) => row.eventId === eventId && row.kind === 'certificate')) {
    throw new Error('Sự kiện đã có đề nghị hoặc chưa mở để cấp GCN.');
  }
  const event = state.content.find((row) => row.id === eventId)!;
  const dossier: Dossier = {
    id, kind: 'certificate', eventId, title: `Cấp GCN · ${event.title}`,
    description: 'Danh sách tổng hợp từ kết quả điểm danh, sắp xếp tăng dần theo MSSV.',
    recipients: sealedAttendance(state, eventId), status: 'office',
    history: createHistory(account.id, 'Gửi Văn phòng rà soát'),
  };
  return { ...state, dossiers: [dossier, ...state.dossiers] };
}

export function checkInMember(
  state: OperationsState,
  memberId: string,
  code: string,
  now = Date.now()
): OperationsState {
  const session = state.checkins.find((row) => row.code.toUpperCase() === code.trim().toUpperCase());
  if (!session || session.closed || session.until <= now) throw new Error('Mã điểm danh sai hoặc đã hết hạn.');
  if (state.dossiers.some((row) => row.kind === 'certificate' && row.eventId === session.eventId && row.status !== 'returned')) {
    throw new Error('Danh sách điểm danh đã chốt để xử lý GCN.');
  }
  const row = state.registrations.find(
    (entry) => entry.memberId === memberId && entry.eventId === session.eventId
  );
  if (row?.status === 'present') throw new Error('Hội viên đã điểm danh cho sự kiện này.');
  if (!row || row.status !== 'registered') throw new Error('Cần có suất đăng ký đã xác nhận để điểm danh.');
  const event = state.content.find(item => item.id === session.eventId);
  const updated = awardPoints(state, memberId, session.eventId, event?.hsvPoints ?? 0);
  return {
    ...updated,
    registrations: state.registrations.map((entry) =>
      entry === row ? { ...entry, status: 'present' } : entry
    ),
  };
}

export function enrollmentOpen(state: OperationsState, unitId: string) {
  return state.units.some((unit) => unit.id === unitId && !unit.archived)
    && state.recruitments.some((item) => item.unitId === unitId && item.open && item.end >= localDay());
}

export function createHistory(actor: string, action: string) {
  return [log(actor, action)];
}

export interface OfficeNotification {
  id: string;
  category: 'approval' | 'returned' | 'queue' | 'update' | 'broadcast';
  priority: NotificationPriority;
  title: string;
  summary: string;
  at: string;
  section: string;
  itemId?: string;
  body?: string;
  contentHtml?: string;
  senderName?: string;
}

function ticketSection(account: Account, item: Ticket) {
  if (item.kind === 'consultation') return item.owner === account.id ? 'consultation' : 'approval';
  if (isFacilityTicket(item.kind)) return item.owner === account.id ? 'facilities' : 'facility-review';
  return item.owner === account.id ? 'tickets' : 'tasks';
}

const latestTimestamp = (history: HistoryEntry[], fallbackDate?: string) =>
  history.at(-1)?.at || (fallbackDate ? `${fallbackDate.slice(0, 10)}T08:00:00+07:00` : '');

export function notificationsForAccount(state: OperationsState, account: Account): OfficeNotification[] {
  const result: OfficeNotification[] = [];
  const notificationIds = new Set<string>();
  const covered = new Set<string>();
  const today = localDay();
  const push = (item: OfficeNotification) => {
    if (notificationIds.has(item.id)) return;
    notificationIds.add(item.id);
    if (item.itemId) covered.add(item.itemId);
    result.push(item);
  };

  for (const row of state.unitRequests ?? []) {
    const last = row.history.at(-1);
    const review = row.status === 'review' && account.id === 'tcxdh';
    if (!last || (!review && (account.unitId !== row.unitId || last.actor === account.id))) continue;
    const person = state.members.find(m => m.id === row.memberId);
    const unit = state.units.find(u => u.id === row.unitId);
    const title = review ? 'Chờ duyệt ' + UNIT_REVIEW_LABELS[row.kind]
      : row.status === 'waiting' ? 'Hồ sơ chờ tiếp nhận' : last.action + ' · ' + UNIT_REVIEW_LABELS[row.kind];
    push({ id:'roster:'+row.id+':'+row.history.length, itemId:row.unitId, section:review?'organization':'unit',
      category:review?'approval':'queue', title, priority:'important', at:last.at,
      summary:[unit?.name, person?.name, last.note].filter(Boolean).join(' · ') });
  }
  for (const row of state.applications) {
    if (row.unitId !== account.unitId || row.status !== 'new') continue;
    push({ id:'join:'+row.id, itemId:row.unitId, section:'unit', category:'queue',
      title:'Đơn ứng tuyển mới', summary:state.members.find(m=>m.id===row.memberId)?.name ?? row.description,
      priority:'important', at:row.createdAt??'' });
  }
  for (const item of messageReviews(state, account)) {
    push({ id:'quick:'+item.id, itemId:item.id, category:'approval', priority:item.priority,
      title:'Duyệt thông báo nhanh · '+item.title, summary:item.memberIds.length+' người nhận', at:item.createdAt, section:'approval' });
  }
  for (const item of state.memberMessages ?? []) {
    if (item.senderId === account.id && item.reviewedAt) push({
      id:'quick-result:'+item.id, itemId:item.id, category:'update', priority:item.priority, title:item.title,
      summary:item.status==='sent'?'Đã duyệt và gửi đến Hội viên.':'Từ chối · '+item.reason, at:item.reviewedAt, section:'quick'
    });
  }
  for (const b of state.broadcasts || []) {
    if (account.unitId && b.targetUnitIds.includes(account.unitId)) {
      push({
        id: `broadcast:${b.id}`,
        category: 'broadcast',
        priority: b.priority,
        title: b.title,
        summary: b.body,
        at: b.createdAt,
        section: 'notifications',
        body: b.body,
        contentHtml: b.contentHtml,
        senderName:
          state.accounts.find((a) => a.id === b.senderId)?.name || AREAS.tcxdh,
      });
    }
  }

  for (const task of state.tasks) {
    if (task.owner === account.id && !task.done && task.due && task.due < today) {
      push({
        id: `critical:task:${task.id}:${task.due}`,
        category: 'queue',
        priority: 'critical',
        title: task.title,
        summary: `Đầu việc đã quá hạn (${task.due})`,
        at: `${task.due}T08:00:00+07:00`,
        section: 'tasks',
        itemId: task.id,
      });
    }
  }

  for (const item of state.content) {
    const workUpdate = item.workUpdates?.at(-1);
    if (workUpdate && workUpdate.actor !== account.id &&
      (canOperate(account, CONTENT_AREA[item.kind]) || (item.status === 'review' && canApprove(account, CONTENT_AREA[item.kind], state)))) {
      push({
        id: `update:content-work:${item.id}:${workUpdate.at}`,
        category: 'update', priority: 'info', title: item.title,
        summary: workUpdate.note || 'Có tệp đính kèm mới.',
        at: workUpdate.at, section: item.status === 'review' && canApprove(account, CONTENT_AREA[item.kind], state)
          ? 'approval' : item.kind, itemId: item.id,
      });
    }
    if (item.status === 'review' && canApprove(account, CONTENT_AREA[item.kind], state)) {
      const at = latestTimestamp(item.history, item.date);
      push({
        id: `approval:content:${item.id}:${at}`,
        category: 'approval',
        priority: 'important',
        title: item.title,
        summary: `${CONTENT_LABELS[item.kind]} · Chờ phê duyệt`,
        at,
        section: 'approval',
        itemId: item.id,
      });
    } else if (item.status === 'returned' && canOperate(account, CONTENT_AREA[item.kind])) {
      const last = item.history.at(-1);
      const at = latestTimestamp(item.history, item.date);
      push({
        id: `returned:content:${item.id}:${at}`,
        category: 'returned',
        priority: 'important',
        title: item.title,
        summary: last?.note ? `Cần chỉnh sửa: ${last.note}` : `${CONTENT_LABELS[item.kind]} · Cần chỉnh sửa`,
        at,
        section: item.kind,
        itemId: item.id,
      });
    }
  }

  for (const item of state.dossiers) {
    if (item.kind !== 'certificate') continue;
    const at = latestTimestamp(item.history);
    const last = item.history.at(-1);
    if (
      (item.status === 'approval' && canApprove(account, dossierArea(item), state)) ||
      (item.status === 'issuing' && account.id === 'ct')
    ) {
      push({
        id: `approval:dossier:${item.id}:${at}`,
        category: 'approval',
        priority: 'important',
        title: item.title,
        summary:
          item.status === 'issuing'
            ? `${DOSSIER_LABELS[item.kind]} · Chờ Chủ tịch ghi nhận ban hành`
            : `${DOSSIER_LABELS[item.kind]} · Chờ phê duyệt`,
        at,
        section: 'approval',
        itemId: item.id,
      });
    } else if (item.status === 'returned' && dossierActions(state, account, item).includes('Gửi lại hồ sơ')) {
      push({
        id: `returned:dossier:${item.id}:${at}`,
        category: 'returned',
        priority: 'important',
        title: item.title,
        summary: last?.note ? `Cần bổ sung: ${last.note}` : `${DOSSIER_LABELS[item.kind]} · Cần bổ sung`,
        at,
        section: 'certificates',
        itemId: item.id,
      });
    } else if (
      ['base', 'organize', 'expert', 'office'].includes(item.status) &&
      dossierActions(state, account, item).length > 0
    ) {
      push({
        id: `queue:dossier:${item.id}:${at}`,
        category: 'queue',
        priority: 'attention',
        title: item.title,
        summary: `${DOSSIER_LABELS[item.kind]} · ${STATUS_LABELS[item.status]}`,
        at,
        section: 'certificates',
        itemId: item.id,
      });
    }
  }

  for (const item of state.tickets) {
    if (item.confirmedAt) continue;
    const at = latestTimestamp(item.history, item.date);
    const last = item.history.at(-1);
    if (item.kind === 'consultation' && handlesTicket(account, item)
      && (item.status === 'new' || item.status === 'working')) {
      push({
        id: `approval:consultation:${item.id}:${at}`,
        category: 'approval', priority: 'important', title: item.title,
        summary: ticketStatusLabel(item), at, section: 'approval', itemId: item.id,
      });
      continue;
    }
    const overdue = Boolean(item.dueDate && item.dueDate < today && !['done', 'rejected'].includes(item.status));

    if (overdue && handlesTicket(account, item)) {
      push({
        id: `critical:ticket:${item.id}:${at}`,
        category: 'queue',
        priority: 'critical',
        title: item.title,
        summary: `Yêu cầu quá hạn đề xuất (${item.dueDate})`,
        at,
        section: isFacilityTicket(item.kind) ? 'facility-review' : 'tasks',
        itemId: item.id,
      });
    } else if (item.status === 'returned' && item.owner === account.id) {
      push({
        id: `returned:ticket:${item.id}:${at}`,
        category: 'returned',
        priority: 'important',
        title: item.title,
        summary: item.supplementNote || last?.note
          ? `Yêu cầu bổ sung: ${item.supplementNote || last?.note}`
          : `${TICKET_LABELS[item.kind]} · Cần bổ sung thông tin`,
        at,
        section: ticketSection(account, item),
        itemId: item.id,
      });
    } else if (item.status === 'rejected' && item.owner === account.id) {
      push({
        id: `rejected:ticket:${item.id}:${at}`,
        category: 'returned',
        priority: 'important',
        title: item.title,
        summary: item.supplementNote || last?.note ? `Bị từ chối: ${item.supplementNote || last?.note}` : 'Yêu cầu bị từ chối',
        at,
        section: ticketSection(account, item),
        itemId: item.id,
      });
    } else if (item.status === 'done' && item.owner === account.id && item.kind !== 'consultation') {
      push({
        id: `done:ticket:${item.id}:${at}`,
        category: 'update',
        priority: 'info',
        title: item.title,
        summary: 'Đơn vị thực hiện đã hoàn thành · Chờ xác nhận hoặc yêu cầu lại',
        at,
        section: ticketSection(account, item),
        itemId: item.id,
      });
    } else if (item.status === 'new' && handlesTicket(account, item) && (item.owner !== account.id || isFacilityTicket(item.kind))) {
      push({
        id: `queue:ticket:${item.id}:${at}`,
        category: 'queue',
        priority: 'attention',
        title: item.title,
        summary: `${TICKET_LABELS[item.kind]} · Được gửi đến`,
        at,
        section: isFacilityTicket(item.kind) ? 'facility-review' : 'tasks',
        itemId: item.id,
      });
    }
  }

  for (const item of state.content) {
    const last = item.history.at(-1);
    if (!covered.has(item.id) && canSeeContent(state, account, item) && last && last.actor !== account.id) {
      push({
        id: `update:content:${item.id}:${last.at}`,
        category: 'update',
        priority: 'info',
        title: item.title,
        summary: `${CONTENT_LABELS[item.kind]} · ${last.action}${last.note ? `: ${last.note}` : ''}`,
        at: last.at,
        section: item.kind,
        itemId: item.id,
      });
    }
  }

  for (const item of state.dossiers) {
    if (item.kind !== 'certificate') continue;
    const last = item.history.at(-1);
    if (!covered.has(item.id) && canSeeDossier(state, account, item) && last && last.actor !== account.id) {
      push({
        id: `update:dossier:${item.id}:${last.at}`,
        category: 'update',
        priority: 'info',
        title: item.title,
        summary: `${DOSSIER_LABELS[item.kind]} · ${last.action}${last.note ? `: ${last.note}` : ''}`,
        at: last.at,
        section: 'certificates',
        itemId: item.id,
      });
    }
  }

  for (const item of state.tickets) {
    if (item.confirmedAt) continue;
    const last = item.history.at(-1);
    if (!covered.has(item.id) && seesTicket(account, item) && last && last.actor !== account.id) {
      push({
        id: `update:ticket:${item.id}:${last.at}`,
        category: 'update',
        priority: 'info',
        title: item.title,
        summary: `${ticketStatusLabel(item)} · ${last.action}${last.note ? `: ${last.note}` : ''}`,
        at: last.at,
        section: ticketSection(account, item),
        itemId: item.id,
      });
    }
  }

  for (const request of state.reportRequests) {
    if (!account.unitId || !request.unitIds.includes(account.unitId)) continue;
    for (const [index, entry] of request.history.entries()) push({
      id: 'report-request:' + request.id + ':' + index, category: 'queue', priority: 'important',
      title: request.title, summary: entry.action + (entry.note ? ' · ' + entry.note : ''),
      at: entry.at, section: 'reports', itemId: request.id,
    });
  }
  for (const report of state.submittedReports) {
    const entry = report.history.at(-1);
    if (!entry || entry.actor === account.id) continue;
    const incoming = report.status === 'submitted' && canOperate(account, 'tcxdh');
    if (!incoming && (account.unitId !== report.unitId || report.status === 'submitted')) continue;
    push({ id: 'report:' + report.id + ':' + report.history.length, category: report.status === 'returned' ? 'returned' : 'update',
      priority: 'important', title: report.versions.at(-1)!.title, summary: entry.action + (entry.note ? ' · ' + entry.note : ''),
      at: entry.at, section: 'reports', itemId: report.id });
  }
  return result.sort((a, b) => b.at.localeCompare(a.at));
}

export interface ChairProgressItem {
  id: string;
  sourceType: 'task' | 'ticket';
  title: string;
  ownerLabel: string;
  due?: string;
  statusTag: 'Đã gửi đến' | 'Đang xử lý' | 'Quá hạn' | 'Hoàn tất';
  canDismiss: boolean;
}

export function chairProgressItems(
  state: OperationsState,
  area: Area,
  nowMs = Date.now()
): ChairProgressItem[] {
  const today = localDay();
  const items: ChairProgressItem[] = [];

  for (const task of state.tasks) {
    if (task.owner !== area || task.dismissedByChair) continue;
    if (task.confirmedAt && nowMs - Date.parse(task.confirmedAt) > 86_400_000) continue;
    const isDone = task.done || Boolean(task.confirmedAt);
    const statusTag: ChairProgressItem['statusTag'] = isDone
      ? 'Hoàn tất'
      : task.due && task.due < today
        ? 'Quá hạn'
        : 'Đang xử lý';
    items.push({
      id: task.id,
      sourceType: 'task',
      title: task.title,
      ownerLabel: 'Đầu việc nội bộ',
      due: task.due,
      statusTag,
      canDismiss: isDone,
    });
  }

  for (const ticket of state.tickets) {
    if (ticket.dismissedByChair || ticket.status === 'rejected') continue;
    const belongsToArea =
      ticket.targetAccountId === area ||
      ticket.targetGroup === area ||
      (!ticket.targetAccountId && TICKET_DESTINATION[ticket.kind] === area);
    if (!belongsToArea) continue;
    if (ticket.confirmedAt && nowMs - Date.parse(ticket.confirmedAt) > 86_400_000) continue;
    const isDone = ticket.status === 'done' || (ticket.kind === 'room' && ticket.status === 'approved') || Boolean(ticket.confirmedAt);
    const due = ticket.dueDate || ticket.date;
    const statusTag: ChairProgressItem['statusTag'] = isDone
      ? 'Hoàn tất'
      : due && due < today
        ? 'Quá hạn'
        : ticket.status === 'new'
          ? 'Đã gửi đến'
          : 'Đang xử lý';
    const senderName = state.accounts.find((a) => a.id === ticket.owner)?.name || ticket.owner;
    items.push({
      id: ticket.id,
      sourceType: 'ticket',
      title: ticket.title,
      ownerLabel: `Từ: ${senderName}`,
      due,
      statusTag,
      canDismiss: isDone,
    });
  }

  return items;
}

export function nextBranchCode(
  units: Unit[],
  cohort: number,
  facultyCode: BranchFacultyShort
): { code: string; username: string } {
  const prefix = `${cohort}${facultyCode}`;
  let maxIndex = 0;
  for (const unit of units) {
    if (unit.kind !== 'branch') continue;
    const rawCode = (unit.code || unit.name.replace(/^Chi hội\s+/i, '')).trim().toUpperCase();
    const match = rawCode.match(new RegExp(`^${prefix}(\\d+)$`));
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxIndex) maxIndex = n;
    }
  }
  const code = `${prefix}${String(maxIndex + 1).padStart(2, '0')}`;
  return { code, username: `ch_${code.toLowerCase()}` };
}

export type BroadcastAudienceMode =
  | 'all_branches'
  | 'branch_cohorts'
  | 'branch_faculties'
  | 'all_clubs'
  | 'club_categories'
  | 'custom';

export interface BroadcastAudienceFilter {
  mode: BroadcastAudienceMode;
  cohorts?: number[];
  faculties?: BranchFacultyShort[];
  clubCategories?: ClubCategory[];
  customUnitIds?: string[];
}

export function resolveBroadcastUnitIds(allUnits: Unit[], filter: BroadcastAudienceFilter): string[] {
  const units = allUnits.filter((unit) => !unit.archived);
  switch (filter.mode) {
    case 'all_branches':
      return units.filter((u) => u.kind === 'branch').map((u) => u.id);
    case 'branch_cohorts': {
      const cohorts = new Set(filter.cohorts || []);
      return units.filter((u) => u.kind === 'branch' && cohorts.has(inferBranchCohort(u))).map((u) => u.id);
    }
    case 'branch_faculties': {
      const faculties = new Set(filter.faculties || []);
      return units
        .filter((u) => {
          if (u.kind !== 'branch') return false;
          const fac = inferBranchFaculty(u);
          return Boolean(fac && faculties.has(fac));
        })
        .map((u) => u.id);
    }
    case 'all_clubs':
      return units.filter((u) => u.kind === 'club').map((u) => u.id);
    case 'club_categories': {
      const categories = new Set(filter.clubCategories || []);
      return units
        .filter((u) => u.kind === 'club' && u.clubCategory && categories.has(u.clubCategory))
        .map((u) => u.id);
    }
    case 'custom': {
      const allowed = new Set(units.map((u) => u.id));
      return (filter.customUnitIds || []).filter((id) => allowed.has(id));
    }
    default:
      return [];
  }
}

export function sanitizeRichHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<(object|embed|style|link|meta)[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"');
}
