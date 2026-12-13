'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Flag,
  Globe2,
  ImagePlus,
  LockKeyhole,
  MessageCircle,
  Pencil,
  Pin,
  Send,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import type { Member, WallPost } from '@/lib/operations/model';
import { saveMemberChange } from '@/lib/operations/store';
import { interact, savePost, type ProfileView, type PostView } from '@/lib/operations/member-social';
import { Avatar, Gallery, Stamp } from './member-profile';
import { Empty, Field, Modal, OfficeForm, readImageAttachment, styles, textField, useChange } from './ui';
import css from './member.module.css';

type Owner = { member: Member; posts: WallPost[]; enabled: boolean };

type ComposeField = 'text' | 'images';
function Compose({
  owner,
  post: initialPost,
  focus = 'text',
  close,
}: {
  owner: Owner;
  post?: WallPost;
  focus?: ComposeField;
  close: () => void;
}) {
  const [post] = useState(initialPost);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const field = input.current?.form?.elements.namedItem(focus);
    if (field instanceof HTMLElement) field.focus();
  }, [focus]);
  const { run, feedback } = useChange();
  const [busy, setBusy] = useState(false);
  const [kept, setKept] = useState(post?.images ?? []);
  return (
    <Modal open onClose={close} title={post ? 'Chỉnh sửa bài viết' : 'Tạo bài viết'}>
      <OfficeForm
        className={styles.form}
        onSubmit={async (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setBusy(true);
          const ok = await run(async (uploads) => {
            const files = data
              .getAll('images')
              .filter((file): file is File => file instanceof File && Boolean(file.name));
            const images = [...kept];
            for (const file of files) images.push((await readImageAttachment(file, uploads)).url);
            await saveMemberChange(owner.member.id, (state, actor) =>
              savePost(
                state,
                actor,
                {
                  text: textField(data, 'text'),
                  images,
                  milestone: post?.milestone,
                  shared: data.has('shared'),
                },
                post?.id,
                post?.editedAt ?? post?.at
              )
            );
          }, '');
          setBusy(false);
          if (ok) close();
        }}
      >
        <Field label="Nội dung">
          <textarea
            name="text"
            ref={input}
            rows={5}
            placeholder="Bạn muốn chia sẻ điều gì?"
            defaultValue={post?.text}
            maxLength={5000}
          />
        </Field>
        {kept.map((image, index) => (
          <div key={image} className={css.tools}>
            <Gallery images={[image]} />
            <button
              type="button"
              className={css.action}
              onClick={() => setKept(kept.filter((src) => src !== image))}
            >
              Gỡ ảnh {index + 1}
            </button>
          </div>
        ))}
        <Field label="Hình ảnh" support="Có thể chọn nhiều ảnh JPG, PNG, WebP, tối đa 100 MB mỗi ảnh.">
          <input type="file" multiple name="images" accept="image/jpeg,image/png,image/webp" />
        </Field>
        <label className={css.check}>
          <input type="checkbox" name="shared" defaultChecked={post?.shared} />
          Hiện trên trang chia sẻ
        </label>
        {!owner.enabled && (
          <p className={styles.hint}>
            Hồ sơ đang riêng tư. Bài được chọn chỉ hiện với người khác khi bạn bật chia sẻ hồ sơ.
          </p>
        )}
        {feedback}
        <button disabled={busy} className={styles.primary}>
          {busy ? 'Đang lưu…' : post ? 'Lưu bài viết' : 'Đăng bài'}
        </button>
      </OfficeForm>
    </Modal>
  );
}

const time = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
});

function Post({
  view,
  post,
  owner,
  viewer,
  token,
  focused,
}: {
  view: ProfileView;
  post: PostView;
  owner?: Owner;
  viewer?: Member;
  token?: string;
  focused?: boolean;
}) {
  const [mode, setMode] = useState<'edit' | 'delete' | 'report'>();
  const [commentId, setCommentId] = useState<string>();
  const [expanded, setExpanded] = useState(Boolean(focused));
  const { run, feedback } = useChange();
  const [busy, setBusy] = useState(false);
  const canInteract = viewer && !post.hidden;
  const original = owner?.posts.find((item) => item.id === post.id);
  function report(id?: string) {
    setCommentId(id);
    setMode('report');
  }
  async function act(action: Parameters<typeof interact>[3], text?: string, targetId?: string) {
    if (!viewer || busy) return false;
    setBusy(true);
    const ok = await run(
      () =>
        saveMemberChange(viewer.id, (state, actor) =>
          interact(state, actor, post.id, action, token, text, action === 'report' ? commentId : targetId)
        ),
      action === 'report' ? 'Đã gửi báo cáo tới Hội Sinh viên.' : ''
    );
    setBusy(false);
    if (ok) setMode(undefined);
    return ok;
  }
  return (
    <article id={'post-' + post.id} className={css.post} data-focused={focused}>
      <div className={css.byline}>
        <Avatar view={view} />
        <div>
          <h3>{view.name}</h3>
          <small>
            <time dateTime={post.at}>{time.format(new Date(post.at))}</time>
            {post.editedAt && ' · Đã sửa'}
            {owner &&
              (post.shared && owner.enabled && !post.hidden ? (
                <>
                  <Globe2 size={13} />
                  Đã chia sẻ
                </>
              ) : (
                <>
                  <LockKeyhole size={13} />
                  Riêng tư
                </>
              ))}
          </small>
        </div>
        {post.pinned && (
          <span className={css.pin}>
            <Pin size={14} />
            Đã ghim
          </span>
        )}
      </div>
      {post.hidden && (
        <p role="status" className={styles.error}>
          Bài đã bị ẩn sau khi xem xét báo cáo.
        </p>
      )}
      {post.text && <p className={css.prose}>{post.text}</p>}
      {post.milestone && <Stamp mark={post.milestone} />}
      <Gallery images={post.images} />
      {(canInteract || owner) && (
        <div className={css.postTools}>
          {canInteract && (
            <>
              <button type="button" aria-pressed={post.liked} onClick={() => void act('like')} disabled={busy}>
                <ThumbsUp size={17} />
                Thích{post.likes ? ` (${post.likes})` : ''}
              </button>
              <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                <MessageCircle size={17} />
                Bình luận{post.comments.length ? ` (${post.comments.length})` : ''}
              </button>
            </>
          )}
          {owner ? (
            <>
              {!post.hidden && (
                <>
                  <button
                    type="button"
                    onClick={() => void act('pin')}
                    aria-label={post.pinned ? 'Bỏ ghim' : 'Ghim bài viết'}
                    title={post.pinned ? 'Bỏ ghim' : 'Ghim bài viết'}
                    aria-pressed={Boolean(post.pinned)}
                  >
                    <Pin size={17} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('edit')}
                    aria-label="Chỉnh sửa bài viết"
                    title="Chỉnh sửa bài viết"
                  >
                    <Pencil size={16} />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setMode('delete')}
                aria-label="Xóa bài viết"
                title="Xóa bài viết"
              >
                <Trash2 size={16} />
              </button>
            </>
          ) : (
            !post.mine && (
              <button type="button" onClick={() => report()}>
                <Flag size={15} />
                Báo cáo
              </button>
            )
          )}
        </div>
      )}
      {canInteract && expanded && (
        <div className={css.comments}>
          {post.comments.map((comment) => (
            <div key={comment.id} className={css.comment}>
              <div>
                <strong>{comment.name}</strong>
                <small>{time.format(new Date(comment.at))}</small>
                <p>{comment.text}</p>
                {comment.hiddenByOwner && <small>Đã ẩn với người khác</small>}
              </div>
              {owner && (
                <button
                  type="button"
                  title={comment.hiddenByOwner ? 'Hiện lại bình luận' : 'Ẩn bình luận'}
                  aria-label={comment.hiddenByOwner ? 'Hiện lại bình luận' : 'Ẩn bình luận'}
                  disabled={busy}
                  onClick={() => void act(comment.hiddenByOwner ? 'restore' : 'hide', undefined, comment.id)}
                >
                  {comment.hiddenByOwner ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
              )}
              {!comment.mine && post.shared && (
                <button
                  aria-label="Báo cáo bình luận"
                  title="Báo cáo bình luận"
                  type="button"
                  onClick={() => report(comment.id)}
                >
                  <Flag size={15} />
                </button>
              )}
            </div>
          ))}
          <OfficeForm
            className={css.comment}
            onSubmit={async (event) => {
              event.preventDefault();
              const form = event.currentTarget;
              if (await act('comment', textField(new FormData(form), 'comment'))) form.reset();
            }}
          >
            <input
              name="comment"
              placeholder="Viết bình luận…"
              aria-label="Viết bình luận"
              required
              maxLength={1000}
            />
            <button disabled={busy} className={css.primary} aria-label="Gửi bình luận">
              <Send size={18} />
            </button>
          </OfficeForm>
        </div>
      )}
      {!mode && feedback}
      {owner && original && mode === 'edit' && (
        <Compose owner={owner} post={original} close={() => setMode(undefined)} />
      )}
      <Modal open={mode === 'delete'} title="Xóa bài viết?" onClose={() => setMode(undefined)}>
        <div className={styles.stack}>
          <p>Bài viết, ảnh và các bình luận sẽ biến mất khỏi tường cá nhân.</p>
          <button className={css.action} data-danger disabled={busy} onClick={() => void act('delete')}>
            Xác nhận xóa
          </button>
          {feedback}
        </div>
      </Modal>
      <Modal
        open={mode === 'report'}
        title={commentId ? 'Báo cáo bình luận' : 'Báo cáo bài viết'}
        onClose={() => setMode(undefined)}
      >
        <OfficeForm
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault();
            void act('report', textField(new FormData(event.currentTarget), 'reason'));
          }}
        >
          <p className={styles.hint}>
            Ban Tuyên giáo và Chủ tịch sẽ thấy tên bạn, lý do và bản sao nội dung được báo cáo.
          </p>
          <Field label="Lý do báo cáo">
            <textarea name="reason" required maxLength={1000} />
          </Field>
          {feedback}
          <button disabled={busy} className={styles.primary}>
            Gửi báo cáo
          </button>
        </OfficeForm>
      </Modal>
    </article>
  );
}

export function Wall({
  view,
  owner,
  viewer,
  token,
  focused,
}: {
  view: ProfileView;
  owner?: Owner;
  viewer?: Member;
  token?: string;
  focused?: string;
}) {
  const [composing, setComposing] = useState<ComposeField>();
  return (
    <>
      {owner && (
        <section className={css.composer}>
          <button type="button" onClick={() => setComposing('text')}>
            <Avatar view={view} />
            <span>Bạn muốn chia sẻ điều gì?</span>
            <Pencil size={17} />
          </button>
          <div>
            <button type="button" onClick={() => setComposing('images')}>
              <ImagePlus size={18} />
              Hình ảnh
            </button>
          </div>
          {composing && <Compose owner={owner} focus={composing} close={() => setComposing(undefined)} />}
        </section>
      )}
      {focused && !view.posts.some((post) => post.id === focused) && <Empty>Bài viết không còn khả dụng.</Empty>}
      {!view.posts.length && (
        <Empty>
          {owner ? 'Chưa có bài viết. Hãy lưu lại một kỷ niệm đầu tiên ở EIU.' : 'Chưa có bài viết được chia sẻ.'}
        </Empty>
      )}
      {view.posts.map((post) => (
        <Post
          key={post.id}
          view={view}
          post={post}
          owner={owner}
          viewer={viewer}
          token={token}
          focused={focused === post.id}
        />
      ))}
    </>
  );
}
