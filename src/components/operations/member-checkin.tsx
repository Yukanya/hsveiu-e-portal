'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ScanLine } from 'lucide-react';
import { saveMemberChange } from '@/lib/operations/store';
import { checkInMember } from '@/lib/operations/workflows';
import { Modal, Section, styles, useChange } from './ui';
import type { MemberProps } from './member-profile';
import css from './member.module.css';

function Scanner({ onRead }: { onRead: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | undefined;
    let timer: number | undefined;
    const close = () => {
      stopped = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
    async function start() {
      const player = video.current;
      if (!player) return;
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Hãy mở trang qua HTTPS hoặc dùng camera điện thoại quét QR tại sự kiện.');
        return;
      }
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      if (stopped) {
        close();
        return;
      }
      player.srcObject = stream;
      await player.play();
      const { default: decode } = await import('jsqr');
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error();
      const scan = () => {
        if (stopped) return;
        if (player.videoWidth && player.readyState >= 2) {
          const side = Math.min(player.videoWidth, player.videoHeight);
          canvas.width = canvas.height = Math.min(side, 640);
          context.drawImage(
            player,
            (player.videoWidth - side) / 2,
            (player.videoHeight - side) / 2,
            side,
            side,
            0,
            0,
            canvas.width,
            canvas.height
          );
          const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
          const result = decode(pixels.data, pixels.width, pixels.height);
          if (result) {
            let url: URL | undefined;
            try {
              url = new URL(result.data);
            } catch {
              /* Not a URL from this portal. */
            }
            const code = url?.searchParams.get('checkin');
            if (url?.origin === window.location.origin && url.pathname === '/portal' && code) {
              close();
              onRead(code);
              return;
            }
            setError('QR này không phải mã điểm danh của cổng Hội Sinh viên.');
          }
        }
        timer = window.setTimeout(scan, 150);
      };
      scan();
    }
    void start().catch(() => {
      if (!stopped) setError('Không mở được camera. Hãy cho phép truy cập camera rồi quét lại.');
      close();
    });
    return close;
  }, [onRead]);
  return (
    <>
      <video ref={video} muted playsInline className={css.scanner} aria-label="Camera quét QR" />
      {error && <p role="alert">{error}</p>}
    </>
  );
}

export function CheckIn({ state, member, code, eventId }: MemberProps & { code: string; eventId: string }) {
  const [open, setOpen] = useState(false);
  const [scanned, setScanned] = useState(code);
  const { run, feedback, clearFeedback } = useChange();
  const [saving, setSaving] = useState(false);
  const scanId = useRef(0);
  const [receipt, setReceipt] = useState<{
    memberId: string;
    eventId: string;
    code: string;
    points: number;
    pointer: boolean;
  }>();
  const session = state.checkins.find((row) => row.code === scanned);
  const done =
    session &&
    state.registrations.some(
      (row) => row.memberId === member.id && row.eventId === session.eventId && row.status === 'present'
    );
  const [now, setNow] = useState(() => Date.now());
  const onRead = useCallback((value: string) => {
    setNow(Date.now());
    setScanned(value);
    setOpen(false);
  }, []);
  const expiry = session?.until;
  useEffect(() => {
    if (!expiry) return;
    const timeout = window.setTimeout(() => setNow(Date.now()), Math.max(0, expiry - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [expiry]);
  const valid = session && !session.closed && session.until > now && (!eventId || session.eventId === eventId);
  const result = receipt?.memberId === member.id && receipt.eventId === session?.eventId && receipt.code === scanned
    ? receipt
    : undefined;

  async function confirm(pointer: boolean) {
    if (!session || !valid || done || saving) return;
    const attempt = scanId.current;
    const record = { memberId: member.id, eventId: session.eventId, code: scanned, pointer, points: 0 };
    setSaving(true);
    try {
      const saved = await run(() => saveMemberChange(member.id, (current) => {
        const next = checkInMember(current, member.id, scanned);
        const matches = (award: { memberId: string; contentId: string }) =>
          award.memberId === record.memberId && award.contentId === record.eventId;
        if (!current.pointAwards?.some(matches)) {
          record.points = next.pointAwards?.find(matches)?.points ?? 0;
        }
        return next;
      }), '');
      if (attempt !== scanId.current) clearFeedback();
      else if (saved) setReceipt(record);
    } finally {
      setSaving(false);
    }
  }

  function startScan() {
    scanId.current += 1;
    setReceipt(undefined);
    clearFeedback();
    setOpen(true);
  }

  return (
    <Section title="Điểm danh sự kiện">
      <div className={css.checkin}>
        {scanned && (
          <p role="status" aria-atomic="true">
            {done && !saving ? (
              <>
                {result && (
                  <Check size={18} aria-hidden="true" className={css.checkinMark} data-enter={result.pointer} />
                )}
                Đã điểm danh{result && result.points > 0 && ` · +${result.points} HSVPoint`}
              </>
            ) : valid ? (
              state.content.find((row) => row.id === session.eventId)?.title
            ) : (
              'QR không hợp lệ, đã hết hạn hoặc thuộc sự kiện khác.'
            )}
          </p>
        )}
        {valid && !done && (
          <button
            type="button"
            className={styles.primary}
            disabled={saving}
            onClick={(event) => void confirm(event.detail > 0)}
          >
            Xác nhận điểm danh
          </button>
        )}
        <button type="button" className={styles.secondary} onClick={startScan}>
          <ScanLine size={18} /> Quét mã QR
        </button>
        {feedback}
      </div>
      <Modal open={open} title="Quét mã QR điểm danh" onClose={() => setOpen(false)}>
        {open && <Scanner onRead={onRead} />}
      </Modal>
    </Section>
  );
}
