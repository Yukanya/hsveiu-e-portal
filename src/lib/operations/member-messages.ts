import { decodeEiuEmail } from '@/data/mock-data';
import type { Account, MemberMessage, OperationsState } from '@/lib/operations/model';

export const priorities = {
  critical: 'Đặc biệt quan trọng',
  important: 'Quan trọng',
  attention: 'Cần chú ý',
  info: 'Thông báo',
};

export function canReviewMessage(state: OperationsState, account: Account) {
  const assigned = state.grants.tg_tgpt;
  return assigned.length ? assigned.some((id) => id === account.id) : account.id === 'ct';
}
export function messageReviews(state: OperationsState, account: Account) {
  return canReviewMessage(state, account)
    ? (state.memberMessages ?? []).filter((item) => item.status === 'review')
    : [];
}

export type Audience = 'all' | 'unit' | 'faculty' | 'cohort' | 'custom';
export function audienceMembers(state: OperationsState, account: Account, filter: Audience, value: string) {
  const unitId = account.unitId || (filter === 'unit' ? value : undefined);
  if (!account.unitId && account.id !== 'tg_tgpt') return [];
  if (unitId || filter === 'unit') {
    if (!state.units.some((u) => u.id === unitId && !u.archived)) return [];
    const roster = new Set(state.memberships.filter((m) => m.unitId === unitId).map((m) => m.memberId));
    return state.members.filter((m) => roster.has(m.id));
  }
  if (filter === 'faculty' || filter === 'cohort')
    return state.members.filter((m) => {
      const decoded = decodeEiuEmail(m.email);
      return filter === 'faculty'
        ? (m.faculty ?? decoded.facultyCode) === value
        : (m.cohort ?? (decoded.cohortYear ? decoded.cohortYear % 100 : undefined)) === Number(value);
    });
  return state.members;
}

type Draft = Pick<MemberMessage, 'title' | 'priority' | 'body' | 'contentHtml' | 'memberIds'>;
export function sendMemberMessage(state: OperationsState, actor: Account, draft: Draft): OperationsState {
  const sender = state.accounts.find((a) => a.id === actor.id);
  const review = sender?.id === 'tg_tgpt' && sender.area === 'tg_tgpt';
  if (!sender || (!review && !sender.unitId)) throw new Error('Không có quyền gửi thông báo Hội viên.');
  const allowed = new Set(audienceMembers(state, sender, 'all', '').map((m) => m.id));
  const memberIds = [...new Set(draft.memberIds)];
  if (!memberIds.length || memberIds.some((id) => !allowed.has(id)))
    throw new Error('Chọn người nhận trong phạm vi của đơn vị.');
  if (!draft.title.trim() || !draft.body.trim()) throw new Error('Nhập tiêu đề và nội dung thông báo.');
  const message: MemberMessage = {
    id: crypto.randomUUID(),
    senderId: sender.id,
    title: draft.title.trim(),
    body: draft.body.trim(),
    priority: draft.priority,
    contentHtml: draft.contentHtml,
    memberIds,
    createdAt: new Date().toISOString(),
    status: review ? 'review' : 'sent',
  };
  return { ...state, memberMessages: [message, ...(state.memberMessages ?? [])] };
}
export function reviewMessage(
  state: OperationsState,
  actor: Account,
  id: string,
  approve: boolean,
  reason: string
): OperationsState {
  const message = messageReviews(state, actor).find((m) => m.id === id);
  if (!message || message.senderId !== 'tg_tgpt' || !state.accounts.some((a) => a.id === actor.id))
    throw new Error('Thông báo đã được xử lý hoặc quyền duyệt đã thay đổi.');
  if (!approve && !reason.trim()) throw new Error('Nhập lý do từ chối thông báo.');
  const reviewed: MemberMessage = {
    ...message,
    status: approve ? 'sent' : 'rejected',
    reviewedBy: actor.id,
    reviewedAt: new Date().toISOString(),
    reason: reason.trim(),
  };
  return { ...state, memberMessages: state.memberMessages!.map((m) => (m === message ? reviewed : m)) };
}
export function inbox(state: OperationsState, memberId: string) {
  return (state.memberMessages ?? [])
    .filter((m) => m.status === 'sent' && m.memberIds.includes(memberId))
    .sort((a, b) => (b.reviewedAt ?? b.createdAt).localeCompare(a.reviewedAt ?? a.createdAt));
}
