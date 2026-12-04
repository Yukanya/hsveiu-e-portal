'use client';

import { Suspense } from 'react';
import { useProtoEofficeStore } from '@/components/prototypes/eoffice/proto-data';
import {
  ProtoPicker,
  useProtoVariantPicker,
} from '@/components/prototypes/eoffice/proto-picker';
import { VariantCommandSplit } from '@/components/prototypes/eoffice/variant-command-split';
import { VariantPipelineDeck } from '@/components/prototypes/eoffice/variant-pipeline-deck';
import { VariantInboxFirst } from '@/components/prototypes/eoffice/variant-inbox-first';

const EOFFICE_VARIANTS = [
  { id: 'command-split', label: 'Command Split' },
  { id: 'pipeline-deck', label: 'Pipeline Deck' },
  { id: 'inbox-first', label: 'Inbox First' },
] as const;

function EofficePrototypeStage() {
  const store = useProtoEofficeStore('loc-ct');
  const { activeIndex, mountKey, selectVariant } = useProtoVariantPicker(
    EOFFICE_VARIANTS.length
  );

  return (
    <main id="main-content" className="min-h-screen bg-[#F5F5F5]">
      <div key={mountKey}>
        {activeIndex === 0 && <VariantCommandSplit store={store} />}
        {activeIndex === 1 && <VariantPipelineDeck store={store} />}
        {activeIndex === 2 && <VariantInboxFirst store={store} />}
      </div>

      <ProtoPicker
        variants={EOFFICE_VARIANTS}
        activeIndex={activeIndex}
        onSelect={selectVariant}
        showReplay={false}
      />
    </main>
  );
}

export default function EofficePrototypePage() {
  return (
    <Suspense
      fallback={
        <main
          id="main-content"
          className="min-h-screen bg-[#F5F5F5] flex items-center justify-center text-sm text-slate-600"
        >
          Đang tải bản mẫu E-Office Hội Sinh viên EIU...
        </main>
      }
    >
      <EofficePrototypeStage />
    </Suspense>
  );
}
