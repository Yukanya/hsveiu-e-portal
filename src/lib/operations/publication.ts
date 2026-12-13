import { EVENT_ITEMS, NEWS_POSTS, ONLINE_CONTESTS } from '@/data/mock-data';
import { CONTENT_AREA, isPublicationHidden } from '@/lib/operations/model';
import type { Account, OperationsState } from '@/lib/operations/model';
import { canOperate, createHistory } from '@/lib/operations/workflows';

const catalog = { news: NEWS_POSTS, event: EVENT_ITEMS, contest: ONLINE_CONTESTS };
export type PublicationKind = keyof typeof catalog;

export function publicationRecord(state: OperationsState, kind: PublicationKind, id: string) {
  if (kind === 'news' && state.erasedNewsIds?.includes(id)) return;
  const item = state.content.find((row) => row.id === id);
  if (item) return item.kind === kind && item.status === 'published' && item.visibility === 'public' ? item : undefined;
  return catalog[kind].find((row) => row.id === id);
}

export function eraseWithdrawnNews(state: OperationsState, actor: Account, id: string): OperationsState {
  if (actor.id !== 'tg_tgpt' || !state.accounts.some(a => a.id === actor.id && a.area === 'tg_tgpt'))
    throw new Error('Chỉ Mảng Tuyên giáo được xóa vĩnh viễn tin tức.');
  if (!state.deletedPublicIds?.includes(id) || !publicationRecord(state, 'news', id))
    throw new Error('Tin đã được khôi phục hoặc không còn trong danh sách đã gỡ.');
  return {
    ...state,
    content: state.content.filter(item => item.id !== id),
    deletedPublicIds: state.deletedPublicIds.filter(value => value !== id),
    // Built-in news also comes from a static catalog. Never offer restoration for these IDs.
    erasedNewsIds: [...(state.erasedNewsIds ?? []), id],
    publicationHistory: { ...state.publicationHistory, [id]: createHistory(actor.id, 'Xóa vĩnh viễn tin đã gỡ') },
  };
}

export function withdrawnPublications(state: OperationsState, kind: PublicationKind) {
  return (state.deletedPublicIds ?? []).flatMap((id) => {
    const item = publicationRecord(state, kind, id);
    return item ? [item] : [];
  });
}

export function setPublicationVisibility(state: OperationsState, account: Account, kind: PublicationKind, id: string, visible: boolean) {
  const actor = state.accounts.find((row) => row.id === account.id);
  if (!actor || !canOperate(actor, CONTENT_AREA[kind]) || !publicationRecord(state, kind, id)) {
    throw new Error('Tài khoản chưa có quyền cập nhật nội dung này hoặc bản ghi không còn khả dụng.');
  }
  if (isPublicationHidden(state, id) !== visible) throw new Error('Trạng thái công bố đã thay đổi. Kiểm tra lại bản ghi.');
  const action = visible ? 'Khôi phục công bố' : 'Gỡ công bố';
  return {
    ...state,
    deletedPublicIds: visible ? (state.deletedPublicIds ?? []).filter((value) => value !== id) : [...(state.deletedPublicIds ?? []), id],
    publicationHistory: {
      ...state.publicationHistory,
      [id]: [...(state.publicationHistory?.[id] ?? []), ...createHistory(actor.id, action)],
    },
  };
}
