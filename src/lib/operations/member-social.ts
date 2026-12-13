import type {
  Account,
  Member,
  OperationsState,
  PersonalProfile,
  PrivateEvidence,
  SharedField,
  ViolationReport,
  WallPost,
} from '@/lib/operations/model';
import {
  academicInfo,
  affiliations,
  criteria,
  memberMilestones,
  validMilestone,
} from '@/lib/operations/member-data';

export const defaultSharedFields: SharedField[] = ['avatar', 'cover', 'bio'];
export const sharedFields: Record<Exclude<SharedField, 'highlights'>, string> = {
  avatar: 'Ảnh đại diện',
  cover: 'Ảnh bìa',
  bio: 'Giới thiệu ngắn',
  faculty: 'Khoa',
  cohort: 'Khóa',
  interests: 'Sở thích',
  units: 'Đơn vị và vai trò',
  achievements: 'Thành tích',
  positions: 'Chức vụ đã duyệt',
};

export function updateProfile(
  state: OperationsState,
  member: Member,
  changes: Partial<PersonalProfile>,
  contact?: string
) {
  const profile = { ...state.profiles?.[member.id], ...changes };
  if (
    changes.highlights &&
    (changes.highlights.length > 3 || changes.highlights.some((key) => !validMilestone(state, member, key)))
  ) {
    throw new Error('Chọn tối đa ba dấu mốc còn khả dụng.');
  }
  return {
    ...state,
    profiles: { ...state.profiles, [member.id]: profile },
    members:
      contact === undefined
        ? state.members
        : state.members.map((row) => (row.id === member.id ? { ...row, contact } : row)),
  };
}

export function setSharing(
  state: OperationsState,
  member: Member,
  action: 'enable' | 'rotate' | 'disable' | 'fields',
  fields: SharedField[]
) {
  const current = state.profiles?.[member.id]?.shareToken;
  const shareToken =
    action === 'fields'
      ? current
      : action === 'disable'
        ? undefined
        : action === 'enable' && current
          ? current
          : crypto.randomUUID();
  return updateProfile(state, member, { fields, shareToken });
}

export function sharedMember(state: OperationsState, token: string) {
  return token ? state.members.find((member) => state.profiles?.[member.id]?.shareToken === token) : undefined;
}

export function profileView(
  state: OperationsState,
  member: Member,
  mode: 'owner' | 'member' | 'guest',
  viewerId?: string
) {
  const owner = mode === 'owner';
  const social = mode !== 'guest';
  const profile = state.profiles?.[member.id];
  const visible = (field: SharedField) => owner || (profile?.fields ?? defaultSharedFields).includes(field);
  const info = academicInfo(member);
  const marks = memberMilestones(state, member);
  // Never hand the shared page an issued certificate, a student identifier, or the underlying private profile.
  function summary(key?: string) {
    const mark = marks.find((item) => item.key === key);
    return mark && { title: mark.title, detail: mark.detail };
  }
  const posts = (state.posts ?? [])
    .filter((post) => post.author === member.id && (owner || (post.shared && !post.hidden)))
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.at.localeCompare(a.at))
    .map((post) => ({
      id: post.id,
      mine: viewerId === post.author,
      at: post.at,
      text: post.text,
      images: post.images,
      editedAt: post.editedAt,
      pinned: post.pinned,
      shared: post.shared,
      hidden: post.hidden,
      milestone: summary(post.milestone),
      likes: social ? post.likes.length : undefined,
      liked: social && post.likes.some((row) => row.author === viewerId),
      comments: social
        ? post.comments
            .filter((comment) => !comment.hidden && (owner || !comment.hiddenByOwner))
            .map((comment) => ({
              id: comment.id,
              text: comment.text,
              at: comment.at,
              mine: comment.author === viewerId,
              hiddenByOwner: comment.hiddenByOwner,
              name: state.members.find((m) => m.id === comment.author)?.name ?? 'Sinh viên EIU',
            }))
        : [],
    }));
  return {
    name: member.name,
    avatar: visible('avatar') ? profile?.avatar : undefined,
    cover: visible('cover') ? profile?.cover : undefined,
    position: visible('cover') ? profile?.coverPosition : undefined,
    bio: visible('bio') ? profile?.bio : undefined,
    interests: visible('interests') ? profile?.interests : undefined,
    ...(visible('faculty') && { faculty: info.faculty }),
    ...(visible('cohort') && { cohort: info.cohort }),
    units: visible('units')
      ? affiliations(state, member.id)
          .filter((row) => !row.unit.archived)
          .map(({ unit, role }) => ({ name: unit.name, role, branch: unit.kind === 'branch' }))
      : [],
    achievements: visible('achievements') ? (profile?.achievements ?? []) : [],
    positions: visible('positions')
      ? (state.positions ?? [])
          .filter((row) => row.memberId === member.id && row.status === 'approved')
          .map((row) => ({ role: row.role, unitName: row.unitName }))
      : [],
    highlights: visible('highlights') ? (profile?.highlights ?? []).flatMap((key) => summary(key) ?? []) : [],
    posts,
  };
}

export type ProfileView = ReturnType<typeof profileView>;
export type PostView = ProfileView['posts'][number];

type PostInput = Pick<WallPost, 'images' | 'text' | 'shared' | 'milestone'>;

export function savePost(
  state: OperationsState,
  member: Member,
  input: PostInput,
  id?: string,
  expectedVersion?: string
) {
  const posts = state.posts ?? [];
  const target = posts.find((row) => row.id === id);
  if (
    id &&
    (!target || target.author !== member.id || target.hidden || (target.editedAt ?? target.at) !== expectedVersion)
  ) {
    throw new Error('Bài viết đã thay đổi hoặc bị ẩn. Hãy mở lại bài viết.');
  }
  const text = input.text.trim();
  if (!text && !input.images.length && !input.milestone) throw new Error('Nhập nội dung hoặc chọn ảnh.');
  if (input.milestone && !validMilestone(state, member, input.milestone))
    throw new Error('Dấu mốc không còn khả dụng.');
  const at = new Date().toISOString();
  const fields = { text, shared: input.shared, images: input.images, milestone: input.milestone };
  const post: WallPost = target
    ? { ...target, ...fields, editedAt: at }
    : { ...fields, id: crypto.randomUUID(), author: member.id, at, likes: [], comments: [] };
  return { ...state, posts: target ? posts.map((row) => (row === target ? post : row)) : [post, ...posts] };
}

type Interaction = 'pin' | 'delete' | 'like' | 'comment' | 'report' | 'hide' | 'restore';

export function interact(
  state: OperationsState,
  member: Member,
  postId: string,
  action: Interaction,
  token?: string,
  content = '',
  commentId?: string
) {
  const posts = state.posts ?? [];
  const post = posts.find((row) => row.id === postId);
  const owner = post?.author === member.id;
  if (!post || (!owner && (!post.shared || !token || sharedMember(state, token)?.id !== post.author))) {
    throw new Error('Bạn không còn quyền xem bài viết này.');
  }
  if (owner && action === 'delete') return { ...state, posts: posts.filter((row) => row !== post) };
  if (post.hidden) throw new Error('Bài viết đã bị ẩn.');
  const patch = (values: Partial<WallPost>) => ({
    ...state,
    posts: posts.map((row) => (row === post ? { ...row, ...values } : row)),
  });
  const at = new Date().toISOString();
  const author = member.id;
  if (owner && action === 'pin') {
    return {
      ...state,
      posts: posts.map((row) => (row.author === author ? { ...row, pinned: row === post && !post.pinned } : row)),
    };
  }
  if (action === 'like') {
    return patch({
      likes: post.likes.some((row) => row.author === author)
        ? post.likes.filter((row) => row.author !== author)
        : [...post.likes, { author, at }],
    });
  }
  if (owner && (action === 'hide' || action === 'restore')) {
    const comment = post.comments.find((row) => row.id === commentId);
    if (!comment || comment.hidden) throw new Error('Bình luận không còn khả dụng.');
    return patch({
      comments: post.comments.map((row) => (row === comment ? { ...row, hiddenByOwner: action === 'hide' } : row)),
    });
  }
  const text = content.trim();
  if (!text) throw new Error('Cần nhập nội dung.');
  if (action === 'comment') {
    return patch({ comments: [...post.comments, { id: crypto.randomUUID(), author, text, at }] });
  }
  const target = commentId ? post.comments.find((row) => row.id === commentId) : post;
  if (
    action !== 'report' ||
    !target ||
    target.hidden ||
    (!owner && 'hiddenByOwner' in target && target.hiddenByOwner) ||
    target.author === member.id ||
    !post.shared
  ) {
    throw new Error('Nội dung không thể báo cáo.');
  }
  const records = state.violations ?? [];
  if (
    records.some(
      (row) =>
        row.postId === post.id && row.commentId === commentId && row.reporter === author && !row.history.length
    )
  ) {
    throw new Error('Báo cáo này đang được xem xét.');
  }
  const report: ViolationReport = {
    id: crypto.randomUUID(),
    author: target.author,
    postId,
    commentId,
    at,
    reporter: author,
    reason: text,
    history: [],
    snapshot: {
      text: target.text,
      images: commentId ? [] : post.images,
      milestone: commentId
        ? undefined
        : memberMilestones(state, state.members.find((row) => row.id === post.author)!).find(
            (mark) => mark.key === post.milestone
          )?.title,
    },
  };
  return { ...state, violations: [report, ...records] };
}

export function canModerate(account: Account) {
  return account.id === 'ct' || account.id === 'tg_tgpt';
}

export function reportedContent(state: OperationsState, report: ViolationReport) {
  const post = state.posts?.find((row) => row.id === report.postId);
  return report.commentId ? post?.comments.find((row) => row.id === report.commentId) : post;
}

export function moderate(
  state: OperationsState,
  account: Account,
  id: string,
  action: 'Giữ nguyên' | 'Ẩn' | 'Khôi phục',
  note: string,
  version: number
) {
  const report = state.violations?.find((row) => row.id === id);
  if (!report || !canModerate(account) || !state.accounts.some((row) => row.id === account.id))
    throw new Error('Không có quyền xử lý.');
  if (!note.trim()) throw new Error('Nhập lý do xử lý.');
  const target = reportedContent(state, report);
  if (
    report.history.length !== version ||
    (action !== 'Giữ nguyên' && !target) ||
    (action === 'Giữ nguyên' && version > 0) ||
    Boolean(target?.hidden) !== (action === 'Khôi phục')
  )
    throw new Error('Nội dung đã thay đổi. Hãy mở lại báo cáo.');
  const log = { actor: account.id, at: new Date().toISOString(), note: note.trim(), action };
  const hidden = action === 'Ẩn';
  return {
    ...state,
    violations: state.violations?.map((row) =>
      row.postId === report.postId && row.commentId === report.commentId
        ? { ...row, history: [...row.history, log] }
        : row
    ),
    posts: state.posts?.map((row) =>
      row.id !== report.postId
        ? row
        : report.commentId
          ? { ...row, comments: row.comments.map((c) => (c.id === report.commentId ? { ...c, hidden } : c)) }
          : { ...row, hidden }
    ),
  };
}

export function saveEvidence(state: OperationsState, member: Member, entry: PrivateEvidence, remove = false) {
  const all = state.evidence ?? [];
  const previous = all.find((row) => row.id === entry.id);
  if (!remove && entry.resultId && all.some(row => row.memberId === member.id && row.resultId === entry.resultId && row.id !== entry.id))
    throw new Error('Kết quả này đã có trong Sổ tay.');
  if (
    entry.memberId !== member.id ||
    (previous && previous.memberId !== member.id) ||
    !criteria.includes(entry.criterion) ||
    !entry.title.trim()
  )
    throw new Error('Kiểm tra lại minh chứng.');
  const rest = all.filter((row) => row.id !== entry.id);
  return { ...state, evidence: remove ? rest : [entry, ...rest] };
}
