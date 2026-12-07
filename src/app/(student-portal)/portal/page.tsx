import { Suspense } from 'react';
import { MemberPortal } from '@/components/operations/member-portal';

export default function MemberPortalPage() {
  return <Suspense fallback={<main id="main-content" className="p-6">Đang tải Hồ sơ Hội viên…</main>}><MemberPortal /></Suspense>;
}
