import { decodeEiuEmail } from '@/data/mock-data';
import {
  localDay,
  MEMBER_COHORTS,
  activeBranches,
  unitMemberRole,
  validStudentId,
  type Account,
  type Member,
  type OperationsState,
  type Ticket,
  type Unit,
  type UnitRequest,
} from '@/lib/operations/model';
import {
  boardMember,
  ensureBranchAccounts,
  facultyOrder,
  branchFaculty,
  inferBranchCohort,
  inferBranchFaculty,
} from '@/lib/operations/unit-directory';

export function cohorts(state: OperationsState) {
  return [
    ...new Set([
      ...MEMBER_COHORTS,
      ...(state.addedCohorts ?? []),
      ...state.units
        .filter((u) => u.kind === 'branch' && !u.archived)
        .map(inferBranchCohort)
        .filter(Boolean),
    ]),
  ].sort((a, b) => a - b);
}
export function addCohort(state: OperationsState, actor: Account, cohort: number): OperationsState {
  if (actor.id !== 'tcxdh' || !state.accounts.some((a) => a.id === actor.id))
    throw new Error('Chỉ Ban Tổ chức và Xây dựng Hội được thêm khóa.');
  if (!Number.isInteger(cohort) || cohort < 10 || cohort > 99) throw new Error('Nhập mã khóa gồm hai chữ số.');
  if (cohorts(state).includes(cohort)) throw new Error('Khóa đã tồn tại.');
  const additions = facultyOrder.map((facultyCode): Unit => {
    const code = String(cohort) + facultyCode + '01';
    const id = 'chi-hoi-' + code.toLowerCase();
    if (state.units.some((u) => u.id === id || u.code === code))
      throw new Error('Mã Chi hội ' + code + ' đã tồn tại.');
    return { id, code, cohort, facultyCode, name: 'Chi hội ' + code, kind: 'branch', unitSubType: 'branch' };
  });
  const units = [...state.units, ...additions];
  return {
    ...state,
    units,
    addedCohorts: [...(state.addedCohorts ?? []), cohort],
    accounts: ensureBranchAccounts(units, state.accounts),
  };
}

export function registrationBranch(state: OperationsState, profile: Pick<Member, 'cohort' | 'faculty' | 'email'>) {
  const decoded = decodeEiuEmail(profile.email);
  const faculty = branchFaculty[profile.faculty ?? decoded.facultyCode];
  const cohort = profile.cohort ?? (decoded.cohortYear ? decoded.cohortYear % 100 : undefined);
  const code = String(cohort) + faculty + '01';
  return state.units.find(
    (u) =>
      u.kind === 'branch' &&
      !u.archived &&
      inferBranchCohort(u) === cohort &&
      inferBranchFaculty(u) === faculty &&
      (u.code || u.name.replace(/^Chi hội\s+/i, '')).toUpperCase() === code &&
      state.accounts.some((a) => a.unitId === u.id)
  );
}

const entry = (actor: string, action: string, note?: string) => ({
  actor,
  action,
  note: note?.trim() || undefined,
  at: new Date().toISOString(),
});
function senderUnit(state: OperationsState, actor: Account) {
  const id = state.accounts.find((a) => a.id === actor.id)?.unitId;
  const unit = state.units.find((u) => u.id === id && !u.archived);
  if (!unit) throw new Error('Tài khoản không thuộc một cơ sở Hội đang hoạt động.');
  return unit;
}

export function requestAdmission(state: OperationsState, memberId: string): OperationsState {
  const member = state.members.find((m) => m.id === memberId);
  const unitId = member && registrationBranch(state, member)?.id;
  if (!unitId)
    throw new Error(
      'Chưa có Chi hội số 01 đang tiếp nhận cho khoa và khóa này. Vui lòng liên hệ Ban Tổ chức và Xây dựng Hội.'
    );
  if (
    activeBranches(state, memberId).length ||
    state.unitRequests?.some((r) => r.kind === 'admission' && r.memberId === memberId && isOpen(r))
  )
    throw new Error('Đã có Chi hội hoặc hồ sơ đang được xử lý.');
  const request: UnitRequest = {
    id: crypto.randomUUID(),
    kind: 'admission',
    unitId,
    memberId,
    status: 'waiting',
    history: [entry(memberId, 'Gửi hồ sơ gia nhập Chi hội')],
  };
  return { ...state, unitRequests: [request, ...(state.unitRequests ?? [])] };
}

export function isOpen(row: UnitRequest) {
  return row.status === 'waiting' || row.status === 'review';
}

export function receiveMembers(
  state: OperationsState,
  actor: Account,
  ids: string[],
  refusalReason?: string
): OperationsState {
  const unit = senderUnit(state, actor);
  const selected = new Set(ids);
  const requests = (state.unitRequests ?? []).filter((r) => selected.has(r.id));
  const refusing = refusalReason !== undefined;
  if (
    unit.kind !== 'branch' ||
    !ids.length ||
    requests.length !== ids.length ||
    requests.some((r) => r.unitId !== unit.id || r.kind !== 'admission' || r.status !== 'waiting')
  )
    throw new Error('Danh sách chờ đã thay đổi. Vui lòng kiểm tra lại.');
  if (refusing && (ids.length !== 1 || !refusalReason.trim()))
    throw new Error('Nhập lý do từ chối cho từng hồ sơ.');
  const memberships = [...state.memberships];
  if (!refusing) {
    const branches = new Set(state.units.filter((u) => u.kind === 'branch' && !u.archived).map((u) => u.id));
    const existing = new Set(state.memberships.filter((m) => branches.has(m.unitId)).map((m) => m.memberId));
    const valid = new Set(state.members.filter((m) => validStudentId(m.studentId)).map((m) => m.id));
    for (const { memberId } of requests) {
      if (existing.has(memberId) || !valid.has(memberId))
        throw new Error('Hồ sơ đã có Chi hội hoặc MSSV không hợp lệ. Kiểm tra lại trước khi tiếp nhận.');
      existing.add(memberId);
      memberships.push({ memberId, unitId: unit.id, role: unitMemberRole(unit), group: 'regular' });
    }
  }
  const change = entry(actor.id, refusing ? 'Đề nghị từ chối' : 'Tiếp nhận Hội viên', refusalReason);
  return {
    ...state,
    memberships,
    unitRequests: state.unitRequests!.map((r) =>
      selected.has(r.id) ? { ...r, status: refusing ? 'review' : 'approved', history: [...r.history, change] } : r
    ),
  };
}

export function proposeCore(
  state: OperationsState,
  actor: Account,
  memberId: string,
  reason: string
): OperationsState {
  const unit = senderUnit(state, actor);
  const link = state.memberships.find((m) => m.memberId === memberId && m.unitId === unit.id);
  if (unit.kind !== 'branch' || !link || boardMember(link) || link.group === 'core')
    throw new Error('Chọn thành viên thường của đơn vị.');
  if (!reason.trim()) throw new Error('Nhập lý do đề nghị.');
  if (
    state.unitRequests?.some(
      (r) => r.kind === 'core' && r.unitId === unit.id && r.memberId === memberId && isOpen(r)
    )
  )
    throw new Error('Đã có đề nghị nòng cốt chờ duyệt.');
  const request: UnitRequest = {
    id: crypto.randomUUID(),
    kind: 'core',
    memberId,
    unitId: unit.id,
    status: 'review',
    history: [entry(actor.id, 'Đề nghị Hội viên nòng cốt', reason)],
  };
  return { ...state, unitRequests: [request, ...(state.unitRequests ?? [])] };
}

export function receivingClubs(state: OperationsState) {
  const assigned = new Set(state.accounts.map((a) => a.unitId));
  return state.units.filter((u) => u.kind === 'club' && !u.archived && assigned.has(u.id));
}
export function canApply(state: OperationsState, memberId: string, unitId: string) {
  return (
    !state.memberships.some((m) => m.memberId === memberId && m.unitId === unitId) &&
    !state.applications.some(
      (r) => r.memberId === memberId && r.unitId === unitId && ['new', 'forwarded'].includes(r.status)
    )
  );
}
export function applyToClub(
  state: OperationsState,
  memberId: string,
  unitId: string,
  description: string
): OperationsState {
  if (!receivingClubs(state).some((u) => u.id === unitId) || !state.members.some((m) => m.id === memberId))
    throw new Error('Đơn vị chưa thể tiếp nhận yêu cầu.');
  if (!canApply(state, memberId, unitId)) throw new Error('Bạn đã thuộc đơn vị hoặc đã có đơn đang chờ xử lý.');
  if (!description.trim()) throw new Error('Nhập lý do tham gia.');
  const recruitment = state.recruitments.find((r) => r.unitId === unitId && r.open && r.end >= localDay());
  return {
    ...state,
    applications: [
      {
        id: crypto.randomUUID(),
        unitId,
        memberId,
        createdAt: new Date().toISOString(),
        description: description.trim(),
        recruitmentTitle: recruitment?.title,
        status: 'new',
      },
      ...state.applications,
    ],
  };
}
export function respondToApplication(
  state: OperationsState,
  actor: Account,
  id: string,
  accept: boolean
): OperationsState {
  const unit = senderUnit(state, actor);
  const application = state.applications.find((r) => r.id === id && r.status === 'new' && r.unitId === unit.id);
  if (unit.kind !== 'club' || !application) throw new Error('Đơn đã xử lý hoặc không thuộc đơn vị này.');
  const applications = state.applications.map((r) =>
    r === application ? { ...r, status: accept ? ('forwarded' as const) : ('rejected' as const) } : r
  );
  if (!accept) return { ...state, applications };
  if (state.memberships.some((m) => m.memberId === application.memberId && m.unitId === unit.id))
    throw new Error('Người này đã là thành viên.');
  const row: UnitRequest = {
    id: crypto.randomUUID(),
    kind: 'join',
    applicationId: id,
    memberId: application.memberId,
    unitId: unit.id,
    status: 'review',
    history: [entry(actor.id, 'Đồng ý tiếp nhận', application.description)],
  };
  return { ...state, applications, unitRequests: [row, ...(state.unitRequests ?? [])] };
}
export function proposeRemoval(
  state: OperationsState,
  actor: Account,
  memberId: string,
  reason: string
): OperationsState {
  const unit = senderUnit(state, actor);
  if (unit.kind !== 'club' || !state.memberships.some((m) => m.unitId === unit.id && m.memberId === memberId))
    throw new Error('Chọn thành viên của CLB, Đội hoặc Nhóm này.');
  if (!reason.trim()) throw new Error('Nhập lý do xóa thành viên.');
  if (
    state.unitRequests?.some(
      (r) => r.unitId === unit.id && r.memberId === memberId && r.kind === 'remove' && isOpen(r)
    )
  )
    throw new Error('Đã có yêu cầu xóa chờ duyệt.');
  const row: UnitRequest = {
    id: crypto.randomUUID(),
    kind: 'remove',
    unitId: unit.id,
    memberId,
    status: 'review',
    history: [entry(actor.id, 'Đề nghị xóa thành viên', reason)],
  };
  return { ...state, unitRequests: [row, ...(state.unitRequests ?? [])] };
}

export function decideUnitRequest(
  state: OperationsState,
  actor: Account,
  id: string,
  approve: boolean,
  note: string
): OperationsState {
  const request = state.unitRequests?.find((r) => r.id === id);
  if (
    actor.id !== 'tcxdh' ||
    !state.accounts.some((a) => a.id === actor.id) ||
    !request ||
    request.status !== 'review' ||
    !state.units.some((u) => u.id === request.unitId && !u.archived)
  )
    throw new Error('Không có quyền duyệt hoặc hồ sơ đã được xử lý.');
  if (!approve && !note.trim()) throw new Error('Nhập lý do không duyệt.');
  let { memberships, applications } = state;
  const unit = state.units.find((u) => u.id === request.unitId)!;
  const link = memberships.find((m) => m.unitId === request.unitId && m.memberId === request.memberId);
  if (request.kind === 'core' && approve) {
    if (unit.kind !== 'branch' || !link || boardMember(link) || link.group === 'core')
      throw new Error('Danh sách đã thay đổi. Vui lòng kiểm tra lại đề nghị.');
    memberships = memberships.map((m) => (m === link ? { ...m, group: 'core' } : m));
  }
  if (request.kind === 'remove' && approve) {
    if (unit.kind !== 'club' || !link) throw new Error('Thành viên không còn thuộc đơn vị này.');
    memberships = memberships.filter((m) => m !== link);
  }
  if (request.kind === 'join') {
    const application = applications.find(
      (r) =>
        r.id === request.applicationId &&
        r.unitId === unit.id &&
        r.memberId === request.memberId &&
        r.status === 'forwarded'
    );
    if (unit.kind !== 'club' || !application) throw new Error('Đơn tham gia không còn chờ duyệt.');
    if (approve) {
      if (link) throw new Error('Người này đã là thành viên.');
      memberships = [
        ...memberships,
        { unitId: unit.id, memberId: request.memberId, role: unitMemberRole(unit), group: 'regular' },
      ];
    }
    applications = applications.map((r) =>
      r === application ? { ...r, status: approve ? 'done' : 'rejected' } : r
    );
  }
  const status =
    request.kind === 'admission' ? (approve ? 'rejected' : 'waiting') : approve ? 'approved' : 'rejected';
  const change = entry(actor.id, approve ? 'Duyệt đề nghị' : 'Không duyệt đề nghị', note);
  return {
    ...state,
    memberships,
    applications,
    unitRequests: state.unitRequests!.map((r) =>
      r === request ? { ...r, status, history: [...r.history, change] } : r
    ),
  };
}

export function proposeTransfer(
  state: OperationsState,
  actor: Account,
  memberId: string,
  unitId: string,
  reason: string
): OperationsState {
  const from = senderUnit(state, actor);
  const to = state.units.find((u) => u.id === unitId && u.kind === 'branch' && !u.archived);
  const member = state.members.find((m) => m.id === memberId);
  const current = activeBranches(state, memberId);
  if (!member || !to || to.id === from.id || current.length !== 1 || current[0].id !== from.id)
    throw new Error('Chọn Hội viên thuộc Chi hội của bạn và một Chi hội khác đang hoạt động.');
  if (!reason.trim()) throw new Error('Nhập lý do chuyển Chi hội.');
  if (
    state.tickets.some(
      (t) => t.kind === 'transfer' && t.memberId === memberId && !['done', 'rejected'].includes(t.status)
    )
  )
    throw new Error('Đã có đề nghị chuyển Chi hội đang xử lý.');
  const ticket: Ticket = {
    id: crypto.randomUUID(),
    kind: 'transfer',
    owner: actor.id,
    targetAccountId: 'tcxdh',
    targetGroup: 'tcxdh',
    memberId,
    sourceUnitId: from.id,
    unitId,
    status: 'new',
    title: 'Chuyển Chi hội · ' + member.name + ' · ' + member.studentId,
    description: from.name + ' → ' + to.name + '\n' + reason.trim(),
    history: [entry(actor.id, 'Đề nghị chuyển Chi hội')],
  };
  return { ...state, tickets: [ticket, ...state.tickets] };
}
