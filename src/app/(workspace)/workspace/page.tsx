import { Suspense } from 'react';
import { Workspace } from '@/components/operations/workspace';

export default function WorkspacePage() {
  return <Suspense fallback={<main id="main-content" className="p-6">Đang tải E-Office…</main>}><Workspace /></Suspense>;
}
