import { Suspense } from 'react';
import { SharedProfile } from '@/components/operations/member-portal';

export const metadata = { robots: { index: false, follow: false }, referrer: 'no-referrer' };

async function Profile({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <SharedProfile token={token} />;
}

export default function Page({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<main id="main-content">Đang mở hồ sơ…</main>}>
      <Profile params={params} />
    </Suspense>
  );
}
