import { FieldErrors } from '@/lib/operations/field-errors';
import type { Account, Member, Membership, OperationsState } from '@/lib/operations/model';

function activeUnit(state: OperationsState, id: string) {
  const unit = state.units.find((row) => row.id === id && !row.archived);
  if (!unit) throw new Error('Cơ sở Hội không còn hoạt động.');
  return unit;
}

export function saveRosterMembership(
  state: OperationsState,
  unitId: string,
  profile: Omit<Member, 'id'>,
  membership: Pick<Membership, 'role' | 'group'>,
  editingMemberId: string | null
): OperationsState {
  activeUnit(state, unitId);
  const { name, studentId, email } = profile;
  if (!name || !studentId || !email || !membership.role) throw new Error('Nhập đầy đủ họ tên, MSSV, email và chức vụ.');
  if (!/^[^@\s]+@eiu\.edu\.vn$/.test(email)) throw new FieldErrors({ email: 'Email hội viên phải có đuôi @eiu.edu.vn.' });

  const matching = state.members.filter((member) => member.email.toLowerCase() === email || member.studentId === studentId);
  if (matching.length > 1) throw new FieldErrors({ email: 'Email và MSSV đang thuộc các hồ sơ khác nhau.', studentId: 'Email và MSSV đang thuộc các hồ sơ khác nhau.' });

  const editing = editingMemberId ? state.members.find((member) => member.id === editingMemberId) : undefined;
  if (editingMemberId && (!editing || !state.memberships.some((row) => row.memberId === editingMemberId && row.unitId === unitId))) {
    throw new Error('Hội viên hiện không còn thuộc cơ sở này.');
  }
  const match = matching[0];
  if ((editing && match && editing.id !== match.id) ||
    (!editing && match && (match.email.toLowerCase() !== email || match.studentId !== studentId))) {
    throw new FieldErrors({ email: 'Email hoặc MSSV không khớp hồ sơ đã có.', studentId: 'Email hoặc MSSV không khớp hồ sơ đã có.' });
  }

  const id = editing?.id || match?.id || crypto.randomUUID();
  const members = editing
    ? state.members.map((row) => row.id === id ? { ...row, ...profile, id } : row)
    : match ? state.members : [...state.members, { ...profile, id }];
  const link = state.memberships.find((row) => row.unitId === unitId && row.memberId === id);
  return {
    ...state, members,
    memberships: link
      ? state.memberships.map((row) => row === link ? { ...row, ...membership } : row)
      : [...state.memberships, { unitId, memberId: id, ...membership }],
  };
}

export function unitDisposition(state: OperationsState, id: string) {
  const accounts = new Set(state.accounts.filter((row) => row.unitId === id).map((row) => row.id));
  const dossiers = state.dossiers.filter((row) => row.unitId === id);
  const applications = state.applications.filter((row) => row.unitId === id);
  const tickets = state.tickets.filter((row) => row.unitId === id || accounts.has(row.owner) || accounts.has(row.targetAccountId ?? ''));
  if (dossiers.some((row) => row.status !== 'issued') ||
    applications.some((row) => row.status === 'new' || row.status === 'forwarded') ||
    tickets.some((row) => row.status !== 'rejected' && !row.confirmedAt)) return 'blocked';
  return dossiers.length || applications.length || tickets.length ||
    state.memberships.some((row) => row.unitId === id) || state.reports.some((row) => row.unitId === id) ||
    state.tasks.some((row) => accounts.has(row.owner)) || state.appointments.some((row) => accounts.has(row.owner)) ||
    state.broadcasts?.some((row) => row.targetUnitIds.includes(id)) || state.recruitments.some((row) => row.unitId === id)
    ? 'archive' : 'delete';
}

export function retireUnit(state: OperationsState, id: string, expected: 'archive' | 'delete') {
  activeUnit(state, id);
  const decision = unitDisposition(state, id);
  if (decision === 'blocked') throw new Error('Hoàn tất hồ sơ và yêu cầu còn mở của cơ sở trước.');
  if (decision !== expected) throw new Error('Dữ liệu cơ sở đã thay đổi. Kiểm tra lại trước khi xác nhận.');
  return expected === 'archive'
    ? { ...state, units: state.units.map((row) => row.id === id ? { ...row, archived: true } : row) }
    : { ...state, units: state.units.filter((row) => row.id !== id), accounts: state.accounts.filter((row) => row.unitId !== id) };
}

export function provisionUnitAccount(state: OperationsState, unitId: string, id: string, password: NonNullable<Account['password']>) {
  const unit = activeUnit(state, unitId);
  if (!/^[a-z][a-z0-9_]{2,31}$/.test(id)) throw new FieldErrors({ username: 'Tên đăng nhập gồm 3–32 ký tự chữ thường, số hoặc dấu gạch dưới.' });
  if (state.accounts.some((row) => row.id === id)) throw new FieldErrors({ username: 'Tên đăng nhập đã được sử dụng.' });
  if (state.accounts.some((row) => row.unitId === unitId)) throw new Error('Cơ sở Hội đã có tài khoản.');
  return { ...state, accounts: [...state.accounts, { id, name: unit.name, unitId, password }] };
}
