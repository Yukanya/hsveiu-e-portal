import { activeBranches, validStudentId } from '@/lib/operations/model';
import type { Member, OperationsState } from '@/lib/operations/model';
import { cardRank, pointsFor, ranks } from '@/lib/operations/points';

export function cardRequest(state: OperationsState, member: Member) {
  const branches = activeBranches(state, member.id);
  if (branches.length !== 1 || !validStudentId(member.studentId)) return;
  const [unit] = branches;
  return {
    member: { id: member.id, studentId: member.studentId, name: member.name },
    membership: { memberId: member.id, unitId: unit.id },
    unit: { id: unit.id, name: unit.name, kind: unit.kind, archived: unit.archived },
    points: pointsFor(state, member.id),
  };
}

export type CardRequest = NonNullable<ReturnType<typeof cardRequest>>;
export type CardSnapshot = {
  studentId: string;
  name: string;
  branch: string;
  rank: (typeof ranks)[number]['name'];
};

export function snapshot({ member, unit, points }: CardRequest): CardSnapshot {
  return { studentId: member.studentId, name: member.name, branch: unit.name, rank: cardRank(points).name };
}
