'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { previewEnabled, saveMemberChange } from '@/lib/operations/store';
import type { EventItem } from '@/types';
import type { Member, OperationsState } from '@/lib/operations/model';
import { updateProfile } from '@/lib/operations/member-social';
import css from './member.module.css';

export function SaveEvent({ state, member, event }: { state: OperationsState; member?: Member; event: EventItem }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [press, setPress] = useState<'idle' | 'down' | 'up'>('idle');
  function release() {
    setPress((phase) => phase === 'down' ? 'up' : phase);
  }
  if (!previewEnabled) return null;
  const saved = !!member && !!state.profiles?.[member.id]?.savedEvents?.includes(event.id);
  const label = (saved ? 'Bỏ lưu ' : 'Lưu ') + event.title;
  if (!member)
    return (
      <Link
        className={css.star}
        title="Đăng nhập để lưu sự kiện"
        aria-label={label}
        href={'/portal?section=activities&event=' + encodeURIComponent(event.id)}
      >
        <Star size={20} />
      </Link>
    );
  async function toggle(id: string) {
    setBusy(true);
    setError('');
    try {
      await saveMemberChange(id, (current, actor) => {
        const ids = new Set(current.profiles?.[id]?.savedEvents);
        if (saved) ids.delete(event.id);
        else ids.add(event.id);
        return updateProfile(current, actor, { savedEvents: [...ids] });
      });
    } catch {
      setError('Chưa lưu được. Hãy thử lại.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className={css.star}
        type="button"
        title={saved ? 'Bỏ lưu' : 'Lưu sự kiện'}
        aria-label={label}
        aria-pressed={saved}
        disabled={busy}
        data-motion={press === 'idle' ? undefined : 'pointer'}
        data-pressed={press === 'down' || undefined}
        onPointerDown={(e) => {
          if (e.isPrimary && e.button === 0 && !busy) setPress('down');
        }}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={() => setPress('idle')}
        onClick={(e) => {
          if (!e.detail) setPress('idle');
          void toggle(member.id);
        }}
      >
        <Star size={20} fill={saved ? 'currentColor' : 'none'} />
      </button>
      {error && <small role="alert">{error}</small>}
    </>
  );
}
