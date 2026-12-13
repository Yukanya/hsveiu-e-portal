import type { Account, Member, OperationsState, Position, Achievement } from './model';
import { compareUnits } from '@/lib/operations/unit-directory';

const department = ['Trưởng Ban', 'Phó Ban', 'Cán bộ', 'Cộng tác viên'];
const offices = [
  {
    id: 'school:executive',
    name: 'Ban Chấp hành Hội Sinh viên trường',
    roles: ['Chủ tịch', 'Phó Chủ tịch Thường trực', 'Phó Chủ tịch', 'Ủy viên Ban Thư ký', 'Ủy viên Ban Chấp hành'],
  },
  {
    id: 'school:audit',
    name: 'Ban Kiểm tra Hội Sinh viên trường',
    roles: ['Trưởng Ban Kiểm tra', 'Phó Ban Kiểm tra', 'Ủy viên Ban Kiểm tra'],
  },
  {
    id: 'school:office',
    name: 'Văn phòng Hội Sinh viên trường',
    roles: ['Chánh Văn phòng', 'Tổng Thư ký', 'Cán bộ', 'Cộng tác viên'],
  },
  { id: 'school:media', name: 'Ban Tuyên giáo - Phong trào', roles: department },
  { id: 'school:organization', name: 'Ban Tổ chức và Xây dựng Hội', roles: department },
];
const unitRoles = {
  branch: ['Chi hội Trưởng', 'Chi hội Phó', 'Ủy viên Ban Chấp hành'],
  clb: ['Chủ nhiệm', 'Phó Chủ nhiệm', 'Ủy viên Ban Chủ nhiệm'],
  doi: ['Đội trưởng', 'Đội phó', 'Ủy viên Ban Điều hành'],
  nhom: ['Nhóm trưởng', 'Nhóm phó', 'Ủy viên Ban Điều hành'],
};
export function positionUnits(state: OperationsState) {
  return [
    ...offices,
    ...state.units
      .filter((row) => !row.archived)
      .sort(compareUnits)
      .map((unit) => ({
        id: unit.id,
        name: unit.name,
        roles: unitRoles[unit.kind === 'branch' ? 'branch' : (unit.unitSubType ?? 'clb')],
      })),
  ];
}

export function requestPosition(state: OperationsState, member: Member, unitId: string, role: string) {
  const unit = positionUnits(state).find((item) => item.id === unitId);
  if (!unit?.roles.includes(role)) throw new Error('Chọn lại đơn vị và chức vụ.');
  const rows = state.positions ?? [];
  if (
    rows.some(
      (item) =>
        item.memberId === member.id && item.unitId === unitId && item.role === role && item.status !== 'rejected'
    )
  )
    throw new Error('Chức vụ đã được gửi hoặc phê duyệt.');
  const position: Position = {
    id: crypto.randomUUID(),
    memberId: member.id,
    unitId,
    unitName: unit.name,
    role,
    status: 'pending',
    at: new Date().toISOString(),
  };
  return { ...state, positions: [position, ...rows] };
}

export function decidePosition(
  state: OperationsState,
  account: Account,
  id: string,
  approve: boolean,
  reason: string
) {
  if (account.id !== 'tcxdh') throw new Error('Chỉ Ban Tổ chức và Xây dựng Hội được duyệt chức vụ.');
  const target = state.positions?.find((item) => item.id === id);
  if (!target || target.status !== 'pending') throw new Error('Yêu cầu này đã được xử lý hoặc thu hồi.');
  if (
    approve &&
    !positionUnits(state).some((unit) => unit.id === target.unitId && unit.roles.includes(target.role))
  )
    throw new Error('Đơn vị hoặc chức vụ không còn hiệu lực.');
  if (!approve && !reason.trim()) throw new Error('Nhập lý do từ chối.');
  const updated: Position = {
    ...target,
    status: approve ? 'approved' : 'rejected',
    reason: reason.trim(),
    reviewedAt: new Date().toISOString(),
    reviewer: account.id,
  };
  return { ...state, positions: state.positions?.map((item) => (item === target ? updated : item)) };
}

export function saveAchievement(state: OperationsState, member: Member, input: Achievement, remove = false) {
  const rows = state.profiles?.[member.id]?.achievements ?? [];
  if (!input.title.trim() || !input.unit.trim() || !/^\d{4}-(0[1-9]|1[0-2])$/.test(input.date))
    throw new Error('Nhập tên thành tích, tháng, năm và đơn vị.');
  const achievements = rows.filter((row) => row.id !== input.id);
  if (!remove) achievements.push(input);
  achievements.sort((a, b) => b.date.localeCompare(a.date));
  return {
    ...state,
    profiles: { ...state.profiles, [member.id]: { ...state.profiles?.[member.id], achievements } },
  };
}
