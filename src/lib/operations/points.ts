import type { OperationsState } from './model';

export const ranks = [
  { name: 'Standard', min: 0, label: 'Không yêu cầu điểm' },
  { name: 'Bronze', min: 2, label: 'Từ 2 điểm' },
  { name: 'Silver', min: 31, label: 'Trên 30 điểm' },
  { name: 'Titanium', min: 51, label: 'Trên 50 điểm' },
  { name: 'Gold', min: 101, label: 'Trên 100 điểm' },
  { name: 'Diamond', min: 201, label: 'Trên 200 điểm' },
] as const;

export function cardRank(total: number) {
  return ranks.findLast((row) => total >= row.min) ?? ranks[0];
}
export function pointsFor(state: OperationsState, memberId: string) {
  return (state.pointAwards ?? [])
    .filter((row) => row.memberId === memberId)
    .reduce((sum, row) => sum + row.points, 0);
}
export function awardPoints(
  state: OperationsState,
  memberId: string,
  contentId: string,
  points: number
): OperationsState {
  const awards = state.pointAwards ?? [];
  if (
    !Number.isSafeInteger(points) ||
    points <= 0 ||
    awards.some((row) => row.memberId === memberId && row.contentId === contentId)
  )
    return state;
  const item = state.content.find((row) => row.id === contentId);
  if (!item || (item.kind !== 'event' && item.kind !== 'contest')) return state;
  const award = { memberId, contentId, points, title: item.title, at: new Date().toISOString() };
  return { ...state, pointAwards: [award, ...awards] };
}
