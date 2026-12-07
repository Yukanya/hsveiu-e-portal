import { Suspense } from 'react';
import { WorkspaceEditor } from '@/components/operations/workspace-editor';

export default function WorkspaceEditorPage() {
  return (
    <Suspense fallback={<main id="main-content" className="p-6">Đang tải trình biên soạn…</main>}>
      <WorkspaceEditor />
    </Suspense>
  );
}
