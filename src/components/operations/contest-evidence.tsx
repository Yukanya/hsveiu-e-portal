'use client';

import { useState } from 'react';
import { criteria } from '@/lib/operations/member-data';
import { localDay, type Criterion } from '@/lib/operations/model';
import { saveEvidence } from '@/lib/operations/member-social';
import { saveMemberChange, useOperations } from '@/lib/operations/store';

export function ContestEvidence({
  memberId,
  resultId,
  title,
  score,
}: {
  memberId: string;
  resultId: string;
  title: string;
  score: number;
}) {
  const state = useOperations();
  const [open, setOpen] = useState(false);
  const [criterion, setCriterion] = useState<Criterion>('Học tập tốt');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (state.evidence?.some((row) => row.memberId === memberId && row.resultId === resultId))
    return (
      <p role="status" className="text-sm text-emerald-800">
        Đã lưu kết quả vào Sổ tay.
      </p>
    );
  async function confirm() {
    setBusy(true);
    const today = localDay();
    const year = Number(today.slice(0, 4)) - Number(Number(today.slice(5, 7)) < 9);
    try {
      await saveMemberChange(memberId, (current, member) =>
        saveEvidence(current, member, {
          id: crypto.randomUUID(),
          resultId,
          memberId,
          year,
          title,
          criterion,
          note: 'Kết quả cuộc thi · ' + score + '%',
          files: [],
        })
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa lưu được minh chứng.');
    } finally {
      setBusy(false);
    }
  }
  if (!open)
    return (
      <button
        type="button"
        className="min-h-11 font-semibold text-[#0054A6] underline"
        onClick={() => setOpen(true)}
      >
        Thêm vào Sổ tay
      </button>
    );
  return (
    <div className="flex flex-wrap items-center gap-3 py-2">
      <label className="grid gap-1 text-sm">
        Tiêu chuẩn phấn đấu
        <select
          className="min-h-11 border border-slate-400 bg-white px-3"
          value={criterion}
          onChange={(e) => setCriterion(e.target.value as Criterion)}
        >
          {criteria.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <button type="button" className="min-h-11 bg-[#0054A6] px-4 text-white" disabled={busy} onClick={confirm}>
        Xác nhận lưu
      </button>
      <button type="button" className="min-h-11 px-2" disabled={busy} onClick={() => setOpen(false)}>
        Hủy
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
