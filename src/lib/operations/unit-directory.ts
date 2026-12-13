import type { Account, BranchFacultyShort, Membership, Unit } from '@/lib/operations/model';
import type { ClubCategory } from '@/types';

export const branchFaculty: Record<string, BranchFacultyShort> = { BBS: 'QTKD', CIT: 'CNTT', SET: 'KT', SNS: 'KHSK' };
export const facultyOrder: BranchFacultyShort[] = ['QTKD', 'CNTT', 'KT', 'KHSK'];
export const categoryNames: Record<ClubCategory, string> = {
  HOC_THUAT: 'Học thuật',
  NGHE_THUAT: 'Nghệ thuật',
  THE_THAO: 'Thể thao',
  CONG_DONG: 'Cộng đồng',
};
export const unitTypes = { branch: 'Chi hội', clb: 'CLB', doi: 'Đội', nhom: 'Nhóm' };
const collator = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' });

// Old preview states only supplied one branch login. Keep custom account names and passwords.
export function ensureBranchAccounts(units: Unit[], accounts: Account[]): Account[] {
  const result = [...accounts];
  const assigned = new Set(accounts.map(row => row.unitId));
  const taken = new Set(accounts.map(row => row.id));
  for (const unit of units) {
    if (unit.kind !== 'branch' || unit.archived || assigned.has(unit.id)) continue;
    const base = 'ch_' + (unit.code || unit.id).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 23);
    let id = base;
    for (let n = 2; taken.has(id); n++) id = base + '_' + n;
    taken.add(id);
    assigned.add(unit.id);
    result.push({ id, unitId: unit.id, name: unit.name });
  }
  return result;
}

export function branchNumber(unit: Unit) {
  const code = (unit.code || unit.name.replace(/^Chi hội\s+/i, '')).trim();
  return /^(?:\d{2})(?:QTKD|CNTT|KT|KHSK|BBS|CIT|SET|SNS)(\d+)$/i.exec(code)?.[1];
}

export function compareUnits(left: Unit, right: Unit) {
  if (left.kind !== right.kind) return left.kind === 'branch' ? -1 : 1;
  const rank = (values: readonly string[], key?: string) =>
    key && values.includes(key) ? values.indexOf(key) : values.length;
  if (left.kind === 'branch') {
    return (
      rank(facultyOrder, inferBranchFaculty(left)) - rank(facultyOrder, inferBranchFaculty(right)) ||
      (inferBranchCohort(left) || Infinity) - (inferBranchCohort(right) || Infinity) ||
      Number(branchNumber(left) ?? Infinity) - Number(branchNumber(right) ?? Infinity) ||
      collator.compare(left.name, right.name)
    );
  }
  const categories = Object.keys(categoryNames);
  return (
    rank(categories, left.clubCategory) - rank(categories, right.clubCategory) ||
    collator.compare(left.name, right.name)
  );
}

export function inferBranchCohort(u: Unit): number {
  if (u.cohort) return u.cohort;
  const raw = (u.code || u.name.replace(/^Chi hội\s+/i, '')).trim();
  const m = raw.match(/^(\d{2})/);
  return m ? Number(m[1]) : 0;
}

export function inferBranchFaculty(u: Unit): BranchFacultyShort | undefined {
  if (u.facultyCode) return u.facultyCode;
  const text = `${u.code || ''} ${u.name}`.toUpperCase();
  if (text.includes('QTKD') || text.includes('BBS')) return 'QTKD';
  if (text.includes('CNTT') || text.includes('CIT')) return 'CNTT';
  if (text.includes('KHSK') || text.includes('SNS')) return 'KHSK';
  if (text.includes('KT') || text.includes('SET')) return 'KT';
  return undefined;
}

export function boardMember(member: Membership) {
  return member.group
    ? member.group === 'board'
    : /chủ nhiệm|chi hội trưởng|đội trưởng|trưởng nhóm|phó|điều hành|thư ký/i.test(member.role);
}
