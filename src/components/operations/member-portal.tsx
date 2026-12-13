'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { BookOpenCheck, CalendarDays, FileCheck2, Newspaper, Users } from 'lucide-react';
import { profileView, sharedMember, type ProfileView } from '@/lib/operations/member-social';
import { previewEnabled, signOutMember, useMember, useOperations, usePreviewEntry } from '@/lib/operations/store';
import { AppFooter, AppHeader, AppLoading, Empty, LoginRedirect, Section, styles } from './ui';
import { ProfileAside, ProfileEditor, ProfileHero, Sharing, type MemberProps } from './member-profile';
import { Wall } from './member-wall';
import { Activities, Memberships, showActiveTab } from './member-activities';
import { Certificates, PersonalNotebook } from './member-records';
import { MemberBell, Priorities } from './member-notices';
import css from './member.module.css';

const tabs = [
  { id: 'profile', label: 'Trang cá nhân', icon: Newspaper },
  { id: 'units', label: 'Đơn vị', icon: Users },
  { id: 'activities', label: 'Hoạt động', icon: CalendarDays },
  { id: 'certificates', label: 'Giấy chứng nhận', icon: FileCheck2 },
  { id: 'sv5t', label: 'Sinh viên 5 tốt', icon: BookOpenCheck },
];

function SharedBody({
  view,
  token,
  viewer,
}: {
  view: ProfileView;
  token?: string;
  viewer?: MemberProps['member'];
}) {
  const hasAside =
    view.faculty ||
    view.cohort ||
    view.interests ||
    view.units.length ||
    view.achievements.length ||
    view.positions.length;
  return (
    <>
      <ProfileHero view={view} />
      <div className={hasAside ? css.layout : css.single}>
        {hasAside ? <ProfileAside view={view} /> : null}
        <div className={css.feed}>
          {token && !viewer && (
            <Link href={`/dang-nhap?next=${encodeURIComponent('/hoi-vien/' + token)}`} className={css.action}>
              Đăng nhập EIU để thích và bình luận
            </Link>
          )}
          <Wall view={view} viewer={viewer} token={token} />
        </div>
      </div>
    </>
  );
}

export function SharedProfile({ token }: { token: string }) {
  const state = useOperations();
  const viewer = useMember();
  const ready = usePreviewEntry();
  if (!ready && previewEnabled) return <AppLoading type="member" />;
  const member = ready && sharedMember(state, token);
  return (
    <div className={`${styles.app} ${css.portal}`}>
      <AppHeader
        type="member"
        tools={
          viewer && (
            <Link className={css.back} href="/portal">
              Hồ sơ của tôi
            </Link>
          )
        }
      />
      <main id="main-content" className={css.main} tabIndex={-1}>
        {member ? (
          <SharedBody
            key={token + viewer?.id}
            view={profileView(state, member, viewer ? 'member' : 'guest', viewer?.id)}
            viewer={viewer}
            token={token}
          />
        ) : (
          <Section title="Liên kết không khả dụng">
            <Empty>Liên kết đã bị thu hồi hoặc không có trong trình duyệt này.</Empty>
          </Section>
        )}
      </main>
      <AppFooter />
    </div>
  );
}

function MemberDesk({ state, member }: MemberProps) {
  const search = useSearchParams();
  const router = useRouter();
  const code = search.get('checkin') ?? '';
  const contest = search.get('contest') ?? '';
  const event = search.get('event') ?? '';
  const unit = search.get('unit') ?? '';
  const post = search.get('post') ?? '';
  const rawSection = search.get('section') || search.get('tab');
  const requested = rawSection === 'applications' ? 'sv5t' : rawSection;
  const section =
    code || contest || event
      ? 'activities'
      : unit
        ? 'units'
        : (tabs.find((tab) => tab.id === requested)?.id ?? 'profile');
  const [editing, setEditing] = useState<'cover' | 'edit' | 'share'>();
  const profile = state.profiles?.[member.id] ?? {};
  const view = profileView(state, member, 'owner', member.id);
  const preview = requested === 'preview';
  const report = state.violations?.find(
    (item) => item.id === search.get('report') && (item.reporter === member.id || item.author === member.id)
  );
  const review = report?.history.at(-1);
  const first = section === 'profile';
  const content = (
    <>
      {first && (
        <div className={css.layout}>
          <ProfileAside key={search.get('positions')} view={view} owner={{ state, member }} />
          <div className={css.feed}>
            {review && (
              <section className={css.review}>
                <h2>Kết quả báo cáo · {review.action}</h2>
                <p>
                  {report?.commentId ? 'Bình luận' : 'Bài viết'} · {review.note}
                </p>
              </section>
            )}
            <Priorities state={state} member={member} />
            <Wall
              key={post}
              view={view}
              viewer={member}
              focused={post}
              owner={{
                member,
                posts: state.posts?.filter((item) => item.author === member.id) ?? [],
                enabled: Boolean(profile.shareToken),
              }}
            />
          </div>
        </div>
      )}
      {section === 'units' && (
        <Memberships
          key={unit}
          state={state}
          member={member}
          unitId={unit}
          applicationId={search.get('application')}
        />
      )}
      {section === 'activities' && (
        <Activities
          key={search.toString()}
          state={state}
          member={member}
          code={code}
          selected={event}
          contest={contest}
          section={search.get('view') ?? ''}
        />
      )}
      {section === 'certificates' && (
        <Certificates key={search.get('id')} state={state} member={member} initialId={search.get('id') ?? ''} />
      )}
      {section === 'sv5t' && <PersonalNotebook state={state} member={member} />}
    </>
  );
  const nav = (
    <nav className={css.tabs} aria-label="Điều hướng Hồ sơ Hội viên">
      {tabs.map(({ id, label, icon: Icon }) => (
        <Link
          key={id}
          href={id === 'profile' ? '/portal' : '/portal?section=' + id}
          ref={section === id ? showActiveTab : undefined}
          aria-current={section === id ? 'page' : undefined}
        >
          <Icon size={18} />
          {label}
        </Link>
      ))}
    </nav>
  );
  return (
    <div className={`${styles.app} ${css.portal}`}>
      {preview ? (
        <AppHeader
          type="member"
          tools={
            <Link className={css.back} href="/portal">
              Thoát xem trước
            </Link>
          }
        />
      ) : (
        <AppHeader
          type="member"
          account={member.name}
          onLogout={() => {
            signOutMember();
            router.replace('/portal');
          }}
          tools={
            <>
              <Link className={css.home} href="/">
                Cổng thông tin
              </Link>
              <MemberBell member={member} state={state} />
            </>
          }
        />
      )}
      <main id="main-content" className={css.main} tabIndex={-1}>
        {preview ? (
          <>
            <p className={css.preview}>
              Xem như khách · {profile.shareToken ? 'Đang chia sẻ' : 'Chưa bật chia sẻ'}
            </p>
            <SharedBody view={profileView(state, member, 'guest')} />
          </>
        ) : (
          <>
            {first ? (
              <ProfileHero view={view} onEdit={setEditing}>
                {nav}
              </ProfileHero>
            ) : (
              <div className={css.compact}>
                <h1>Hồ sơ Hội viên</h1>
                {nav}
              </div>
            )}
            {content}
            {editing === 'share' && (
              <Sharing member={member} profile={profile} close={() => setEditing(undefined)} />
            )}
            {(editing === 'edit' || editing === 'cover') && (
              <ProfileEditor mode={editing} member={member} profile={profile} close={() => setEditing(undefined)} />
            )}
          </>
        )}
      </main>
      <AppFooter />
    </div>
  );
}

export function MemberPortal() {
  const state = useOperations();
  const member = useMember();
  const ready = usePreviewEntry();
  if (previewEnabled && !ready) return <AppLoading type="member" />;
  if (!member) return <LoginRedirect type="member" />;
  return <MemberDesk key={member.id} state={state} member={member} />;
}
