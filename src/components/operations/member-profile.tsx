'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  BadgeCheck,
  BookOpen,
  Camera,
  Check,
  Copy,
  Eye,
  FileBadge,
  GraduationCap,
  Heart,
  Images,
  Landmark,
  Mail,
  Pencil,
  Phone,
  Settings,
  Users,
} from 'lucide-react';
import { UploadImage } from '@/components/shared/operation-upload';
import { saveMemberChange } from '@/lib/operations/store';
import type { Member, OperationsState, PersonalProfile, SharedField } from '@/lib/operations/model';
import { MembershipCard } from './member-card';
import { ProfileHistory } from './member-history';
import {
  defaultSharedFields,
  setSharing,
  sharedFields,
  updateProfile,
  type ProfileView,
} from '@/lib/operations/member-social';
import { Field, Modal, OfficeForm, readImageAttachment, styles, textField, useChange } from './ui';
import css from './member.module.css';

export type MemberProps = { state: OperationsState; member: Member };

export function Avatar({ view, large }: { view: Pick<ProfileView, 'name' | 'avatar'>; large?: boolean }) {
  const names = view.name.trim().split(/\s+/);
  const initials = [names[0], ...(names.length > 1 ? names.slice(-1) : [])]
    .map((name) => name[0])
    .join('')
    .toUpperCase();
  return (
    <span className={large ? css.portrait : css.avatar} aria-hidden="true">
      {initials}
      {view.avatar && (
        <UploadImage
          alt=""
          src={view.avatar}
          onError={(e) => {
            e.currentTarget.hidden = true;
          }}
        />
      )}
    </span>
  );
}

export function ProfileHero({
  view,
  onEdit,
  children,
}: {
  view: ProfileView;
  onEdit?: (type: 'edit' | 'cover' | 'share') => void;
  children?: ReactNode;
}) {
  return (
    <div className={css.hero}>
      <div className={css.cover}>
        {view.cover && (
          <UploadImage src={view.cover} alt="" style={{ objectPosition: `center ${view.position ?? 50}%` }} />
        )}
        {onEdit && (
          <button type="button" onClick={() => onEdit('cover')}>
            <Camera size={17} />
            Đổi ảnh bìa
          </button>
        )}
      </div>
      <div className={css.identity}>
        <div className={css.portraitBox}>
          <Avatar view={view} large />
          {onEdit && (
            <button type="button" aria-label="Đổi ảnh đại diện" onClick={() => onEdit('edit')}>
              <Camera size={19} />
            </button>
          )}
        </div>
        <div className={css.identityText}>
          <h1>{view.name}</h1>
          {view.bio && <p>{view.bio}</p>}
          {view.units.some((unit) => unit.branch) && (
            <span>
              <Landmark size={15} />
              {view.units
                .filter((unit) => unit.branch)
                .map((unit) => unit.name)
                .join(', ')}
            </span>
          )}
        </div>
        {onEdit && (
          <div className={css.tools}>
            <button type="button" className={css.primary} onClick={() => onEdit('edit')}>
              <Pencil size={16} />
              Chỉnh sửa hồ sơ
            </button>
            <button type="button" className={css.action} onClick={() => onEdit('share')}>
              <Settings size={16} />
              Cài đặt riêng tư
            </button>
            <Link
              href="/portal?section=preview"
              className={css.action}
              aria-label="Xem như khách"
              title="Xem như khách"
            >
              <Eye size={19} />
            </Link>
          </div>
        )}
      </div>
      {children}
    </div>
  );
}

export function ProfileAside({ view, owner }: { view: ProfileView; owner?: MemberProps }) {
  const query = useSearchParams();
  const [expanded, setExpanded] = useState(query.has('positions'));
  const [pointer, setPointer] = useState(false);
  const info = owner || view.faculty || view.cohort || view.interests;
  return (
    <div className={css.sideColumn}>
      {owner && <MembershipCard {...owner} />}
      <aside className={css.aside} data-open={expanded} data-motion={pointer ? 'pointer' : undefined}>
        <button
          type="button"
          className={css.moreInfo}
          aria-expanded={expanded}
          onClick={(event) => {
            setPointer(event.detail > 0);
            setExpanded(!expanded);
          }}
          onKeyDown={() => setPointer(false)}
          onTransitionEnd={(event) => {
            if (event.propertyName === 'transform') setPointer(false);
          }}
        >
          {expanded ? 'Thu gọn thông tin cá nhân' : 'Xem thông tin cá nhân'}
        </button>
        {info && (
          <section>
            <h2>Giới thiệu</h2>
            {view.faculty && (
              <p>
                <GraduationCap />
                {view.faculty}
              </p>
            )}
            {view.cohort && (
              <p>
                <BookOpen />
                Khóa {view.cohort}
              </p>
            )}
            {owner && (
              <>
                <p>
                  <FileBadge />
                  <span>
                    MSSV <strong className="eiu-serif-number">{owner.member.studentId}</strong>
                  </span>
                </p>
                <p>
                  <Mail />
                  {owner.member.email}
                </p>
                {owner.member.contact && (
                  <p>
                    <Phone />
                    {owner.member.contact}
                  </p>
                )}
              </>
            )}
            {view.interests && (
              <p>
                <Heart />
                {view.interests}
              </p>
            )}
          </section>
        )}
        {view.units.length > 0 && (
          <section>
            <h2>Đơn vị sinh hoạt</h2>
            {view.units.map(({ name, role }) => (
              <p key={name}>
                <Users />
                <span>
                  {name}
                  <small>{role}</small>
                </span>
              </p>
            ))}
            {owner && <Link href="/portal?section=units">Xem đơn vị của tôi</Link>}
          </section>
        )}
        <ProfileHistory owner={owner} view={view} />
      </aside>
    </div>
  );
}

function PhotoField({ cover, current, position }: { cover?: boolean; current?: string; position?: number }) {
  const [photo, setPhoto] = useState('');
  const [removed, setRemoved] = useState(false);
  const [offset, setOffset] = useState(position ?? 50);
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo);
    },
    [photo]
  );
  const src = photo || current;
  return (
    <>
      {cover && (
        <div className={css.coverPreview}>
          {src && !removed && (
            <UploadImage src={src} alt="Xem trước ảnh bìa" style={{ objectPosition: `center ${offset}%` }} />
          )}
        </div>
      )}
      {!cover && src && !removed && (
        <span className={css.avatar}>
          <UploadImage src={src} alt="Xem trước ảnh đại diện" />
        </span>
      )}
      <Field label={cover ? 'Ảnh bìa' : 'Ảnh đại diện'} support="JPG, PNG hoặc WebP, tối đa 100 MB.">
        <input
          type="file"
          accept="image/jpeg,image/webp,image/png"
          name="photo"
          disabled={removed}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            setPhoto(file ? URL.createObjectURL(file) : '');
          }}
        />
      </Field>
      {cover && src && !removed && (
        <Field label="Vị trí ảnh bìa">
          <input
            name="position"
            type="range"
            min="0"
            max="100"
            value={offset}
            onChange={(event) => setOffset(Number(event.target.value))}
          />
        </Field>
      )}
      {current && (
        <label className={css.check}>
          <input
            type="checkbox"
            name="remove"
            checked={removed}
            onChange={(event) => setRemoved(event.target.checked)}
          />
          {cover ? 'Khôi phục ảnh bìa mặc định' : 'Gỡ ảnh đại diện'}
        </label>
      )}
    </>
  );
}

export function ProfileEditor({
  member,
  profile,
  mode,
  close,
}: {
  member: Member;
  profile: PersonalProfile;
  mode: 'cover' | 'edit';
  close: () => void;
}) {
  const { run, feedback } = useChange();
  const [busy, setBusy] = useState(false);
  const cover = mode === 'cover';
  return (
    <Modal open title={cover ? 'Đổi ảnh bìa' : 'Chỉnh sửa hồ sơ'} onClose={close}>
      <OfficeForm
        className={styles.form}
        onSubmit={async (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setBusy(true);
          const saved = await run(async (uploads) => {
            const file = data.get('photo');
            const uploaded = file instanceof File && file.name ? (await readImageAttachment(file, uploads)).url : undefined;
            const photo = data.has('remove') ? undefined : uploaded || (cover ? profile.cover : profile.avatar);
            const changes = cover
              ? { cover: photo, coverPosition: Number(data.get('position') ?? 50) }
              : {
                  avatar: photo,
                  bio: textField(data, 'bio'),
                  interests: textField(data, 'interests'),
                };
            await saveMemberChange(member.id, (state, actor) =>
              updateProfile(state, actor, changes, cover ? undefined : textField(data, 'contact'))
            );
          }, '');
          setBusy(false);
          if (saved) close();
        }}
      >
        <PhotoField
          current={cover ? profile.cover : profile.avatar}
          position={profile.coverPosition}
          cover={cover}
        />
        {!cover && (
          <>
            <Field label="Giới thiệu ngắn">
              <textarea name="bio" maxLength={200} rows={2} defaultValue={profile.bio} />
            </Field>
            <Field label="Sở thích">
              <input name="interests" maxLength={180} defaultValue={profile.interests} />
            </Field>
            <Field label="Số điện thoại" support="Chỉ hiển thị trong hồ sơ riêng và thông tin liên hệ của đơn vị.">
              <input name="contact" type="tel" maxLength={20} defaultValue={member.contact} />
            </Field>
          </>
        )}
        {feedback}
        <button className={styles.primary} disabled={busy}>
          {busy ? 'Đang lưu…' : 'Lưu thay đổi'}
        </button>
      </OfficeForm>
    </Modal>
  );
}

export function Sharing({
  member,
  profile,
  close,
}: {
  member: Member;
  profile: PersonalProfile;
  close: () => void;
}) {
  const { run, feedback } = useChange();
  const [copied, setCopied] = useState(false);
  const link = profile.shareToken && new URL('/hoi-vien/' + profile.shareToken, window.location.origin).href;
  return (
    <Modal open title="Cài đặt riêng tư" onClose={close} guardChanges={false}>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const button = (event.nativeEvent as SubmitEvent).submitter;
          const action = button?.getAttribute('value');
          const mode = action === 'rotate' || action === 'disable' ? action : link ? 'fields' : 'enable';
          setCopied(false);
          void run(
            () =>
              saveMemberChange(member.id, (state, actor) =>
                setSharing(state, actor, mode, data.getAll('fields') as SharedField[])
              ),
            mode === 'disable' ? 'Đã thu hồi liên kết.' : 'Đã lưu phạm vi chia sẻ.'
          );
        }}
      >
        <p>
          Bản mẫu chỉ hoạt động trong cùng trình duyệt. Người có liên kết xem được tên, bài viết bạn chọn chia sẻ và
          các mục được đánh dấu dưới đây.
        </p>
        <fieldset className={css.choices}>
          <legend className={css.legend}>Thông tin được chia sẻ</legend>
          {(Object.keys(sharedFields) as (keyof typeof sharedFields)[]).map((key) => (
            <label key={key} className={css.check}>
              <input
                name="fields"
                value={key}
                type="checkbox"
                defaultChecked={(profile.fields ?? defaultSharedFields).includes(key)}
              />
              {sharedFields[key]}
            </label>
          ))}
        </fieldset>
        <p className={styles.hint}>
          Liên kết hồ sơ không hiển thị MSSV, email, điện thoại hay sổ tay phấn đấu. Người có mã QR thẻ Hội viên xem
          được số thẻ chứa MSSV. Hãy kiểm tra chữ và ảnh trước khi chia sẻ.
        </p>
        <button className={styles.primary}>{link ? 'Lưu lựa chọn' : 'Bật chia sẻ'}</button>
        {link && (
          <>
            <Field label="Liên kết hồ sơ">
              <input readOnly value={link} onFocus={(event) => event.target.select()} />
            </Field>
            <div className={css.tools}>
              <button
                type="button"
                className={css.action}
                onClick={() =>
                  void run(async () => {
                    try {
                      await navigator.clipboard.writeText(link);
                      setCopied(true);
                    } catch {
                      throw new Error('Trình duyệt chặn sao chép. Hãy chọn ô liên kết và sao chép thủ công.');
                    }
                  }, 'Đã sao chép liên kết.')
                }
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}Sao chép
              </button>
              <button className={css.action} value="rotate">
                Đổi liên kết
              </button>
              <button className={css.action} data-danger value="disable">
                Thu hồi liên kết
              </button>
            </div>
            <Link className={styles.inlineLink} href="/portal?section=preview" onClick={close}>
              Xem như khách
            </Link>
          </>
        )}
        {feedback}
      </form>
    </Modal>
  );
}

export function Stamp({ mark }: { mark: { title: string; detail: string } }) {
  return (
    <div className={css.stamp}>
      <BadgeCheck size={24} />
      <div>
        <strong>{mark.title}</strong>
        <small>{mark.detail} · Đã xác nhận</small>
      </div>
    </div>
  );
}

export function Gallery({ images }: { images: string[] }) {
  const [selected, setSelected] = useState('');
  if (!images.length) return null;
  return (
    <div className={css.gallery} data-many={images.length > 1}>
      {images.map((src, index) => (
        <button key={src} type="button" onClick={() => setSelected(src)} aria-label={`Xem ảnh ${index + 1}`}>
          <Images />
          <UploadImage src={src} alt={`Ảnh bài viết ${index + 1}`} />
        </button>
      ))}
      <Modal open={Boolean(selected)} title="Ảnh bài viết" wide onClose={() => setSelected('')}>
        {selected && <UploadImage src={selected} className={css.zoom} alt="Ảnh phóng to" />}
      </Modal>
    </div>
  );
}
