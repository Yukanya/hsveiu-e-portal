import { FieldErrors } from '@/lib/operations/field-errors';
import { activeBranches, validStudentId } from '@/lib/operations/model';
import type { Account, Member, Membership, OperationsState } from '@/lib/operations/model';

function activeUnit(state: OperationsState, id: string) {
  const unit = state.units.find((row) => row.id === id && !row.archived);
  if (!unit) throw new Error('Cơ sở Hội không còn hoạt động.');
  return unit;
}

export function membersByStudentId(members: Member[], studentId: string) {
  return validStudentId(studentId) ? members.filter((member) => member.studentId === studentId) : [];
}

export function rosterIdentity(
  state: OperationsState,
  unitId: string,
  studentId: string,
  editingMemberId: string | null
): { member?: Member; error?: string } {
  const editing = editingMemberId ? state.members.find((m) => m.id === editingMemberId) : undefined;
  const linked = (id: string) => state.memberships.some((row) => row.memberId === id && row.unitId === unitId);
  if (editingMemberId && (!editing || !linked(editingMemberId))) {
    return { error: 'Hội viên không còn thuộc cơ sở này. Hãy mở lại danh sách.' };
  }
  if (!validStudentId(studentId)) {
    return { member: editing, error: 'MSSV phải gồm 10 chữ số.' };
  }
  if (editing && validStudentId(editing.studentId) && editing.studentId !== studentId) {
    return { error: 'MSSV đã hợp lệ và không thể thay đổi. Hãy mở lại hồ sơ.' };
  }

  const matches = membersByStudentId(state.members, studentId);
  if (editing) {
    if (matches.some((m) => m.id !== editing.id)) {
      return { member: editing, error: 'MSSV này đã thuộc một hồ sơ khác.' };
    }
    return { member: editing };
  }
  if (matches.length > 1) return { error: 'Có nhiều hồ sơ trùng MSSV. Hãy xác minh trước khi thêm.' };
  const member = matches[0];
  if (!member) return { error: 'Không tìm thấy MSSV. Hãy yêu cầu sinh viên đăng ký tài khoản Hội viên trước.' };
  if (linked(member.id)) return { member, error: 'Hội viên đã có trong danh sách. Chọn Sửa để cập nhật chức vụ.' };
  return { member };
}

export function saveRosterMembership(
  state: OperationsState,
  unitId: string,
  identity: Pick<Member, 'id' | 'studentId'>,
  membership: Pick<Membership, 'role' | 'group'>,
  editingMemberId: string | null
): OperationsState {
  const unit = activeUnit(state, unitId);
  const { studentId } = identity;
  const { member, error } = rosterIdentity(state, unitId, studentId, editingMemberId);
  if (error) throw new FieldErrors({ studentId: error });
  if (!member || member.id !== identity.id) throw new Error('Hồ sơ đã thay đổi. Hãy kiểm tra lại MSSV.');
  if (!membership.role.trim()) throw new FieldErrors({ role: 'Nhập chức vụ.' });
  const id = member.id;
  if (unit.kind === 'branch' && !editingMemberId && activeBranches(state, id).some(row => row.id !== unitId))
    throw new Error('Hội viên đã có Chi hội. Vui lòng gửi yêu cầu chuyển sinh hoạt Hội.');
  if (!editingMemberId && unit.kind === 'branch' && state.unitRequests?.some(r => r.kind === 'admission' && r.memberId === id && ['waiting', 'review'].includes(r.status)))
    throw new Error('Hồ sơ đang chờ tiếp nhận. Hoàn tất yêu cầu tại Chi hội trước.');
  if (state.unitRequests?.some(r => r.memberId === id && r.unitId === unitId && r.status === 'review'))
    throw new Error('Xử lý hồ sơ chờ duyệt của thành viên trước khi sửa danh sách.');

  // The account owns the profile. The only permitted correction is a malformed legacy MSSV.
  const members = studentId === member.studentId
    ? state.members
    : state.members.map((row) => row.id === id ? { ...row, studentId } : row);
  const { role, group } = membership;
  return {
    ...state, members,
    memberships: editingMemberId
      ? state.memberships.map((row) => row.unitId === unitId && row.memberId === id ? { ...row, role, group } : row)
      : [...state.memberships, { unitId, memberId: id, role, group }],
  };
}

export function unitDisposition(state: OperationsState, id: string) {
  const accounts = new Set(state.accounts.filter((row) => row.unitId === id).map((row) => row.id));
  const dossiers = state.dossiers.filter((row) => row.unitId === id);
  const applications = state.applications.filter((row) => row.unitId === id);
  const tickets = state.tickets.filter((row) => row.unitId === id || accounts.has(row.owner) || accounts.has(row.targetAccountId ?? ''));
  const reports = state.submittedReports.filter(row => row.unitId === id);
  const requests = state.reportRequests.filter(row => row.unitIds.includes(id));
  if (state.unitRequests?.some(row => row.unitId === id && ['waiting', 'review'].includes(row.status))) return 'blocked';
  if (state.positions?.some(row => row.unitId === id && row.status === 'pending')) return 'blocked';
  if (reports.some(row => row.status !== 'approved') ||
      requests.some(request => !reports.some(row => row.requestId === request.id))) return 'blocked';
  if (dossiers.some((row) => row.kind === 'certificate' && row.status !== 'issued') ||
    applications.some((row) => row.status === 'new' || row.status === 'forwarded') ||
    tickets.some(row => {
      if (row.kind === 'consultation' && ['approved', 'done'].includes(row.status)) return false;
      if (row.kind === 'room' && row.status === 'approved') {
        const end = row.roomEnd || (row.date && row.date + 'T24:00');
        return !end || !(Date.parse(end + '+07:00') <= Date.now());
      }
      return row.status !== 'rejected' && !row.confirmedAt;
    })) return 'blocked';
  return 'archive';
}

export function retireUnit(state: OperationsState, id: string, expected: 'archive' | 'delete' = 'archive') {
  activeUnit(state, id);
  if (expected !== 'archive') throw new Error('Chỉ được lưu trữ cơ sở Hội.');
  if (unitDisposition(state, id) === 'blocked') throw new Error('Hoàn tất hồ sơ, chức vụ và yêu cầu còn mở trước khi lưu trữ.');
  return { ...state, units: state.units.map(row => row.id === id ? { ...row, archived: true } : row) };
}

export function provisionUnitAccount(state: OperationsState, unitId: string, id: string, password: NonNullable<Account['password']>) {
  const unit = activeUnit(state, unitId);
  if (!/^[a-z][a-z0-9_]{2,31}$/.test(id)) throw new FieldErrors({ username: 'Tên đăng nhập gồm 3–32 ký tự chữ thường, số hoặc dấu gạch dưới.' });
  if (state.accounts.some((row) => row.id === id)) throw new FieldErrors({ username: 'Tên đăng nhập đã được sử dụng.' });
  if (state.accounts.some((row) => row.unitId === unitId)) throw new Error('Cơ sở Hội đã có tài khoản.');
  return { ...state, accounts: [...state.accounts, { id, name: unit.name, unitId, password }] };
}
