'use client';

import { useEffect, useState } from 'react';
import { Check, ChevronRight, Coins, LockKeyhole, Sparkles } from 'lucide-react';
import { activeBranches, validStudentId } from '@/lib/operations/model';
import { cardRequest, snapshot, type CardRequest } from '@/lib/operations/member-card';
import { cardRank, pointsFor, ranks } from '@/lib/operations/points';
import type { MemberProps } from './member-profile';
import { CardFace } from './card-face';
import { Modal } from './ui';
import css from './card.module.css';

function IssuedCard({ data }: { data: CardRequest }) {
  const body = JSON.stringify(data);
  const [url, setUrl] = useState('');
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/member-card', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((result) => {
        if (!controller.signal.aborted) setUrl(result.url);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [body, attempt]);
  if (error)
    return (
      <button
        type="button"
        className={css.road}
        onClick={() => {
          setError(false);
          retry((n) => n + 1);
        }}
      >
        Chưa tải được thẻ Hội viên. Thử lại
      </button>
    );
  if (!url)
    return (
      <div className={css.loading} role="status">
        Đang tải thẻ Hội viên…
      </div>
    );
  return (
    <a
      href={url}
      className={css.zoom}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Mở thẻ Hội viên trong trang riêng"
    >
      <CardFace card={snapshot(data)} url={url} />
    </a>
  );
}

export function MembershipCard({ state, member }: MemberProps) {
  const data = cardRequest(state, member);
  const problem = !validStudentId(member.studentId) ? 'Hãy liên hệ Chi hội để sửa MSSV thành 10 chữ số trước khi cấp thẻ.'
    : activeBranches(state, member.id).length > 1 ? 'Có nhiều Chi hội trên hồ sơ. Vui lòng liên hệ Ban Tổ chức và Xây dựng Hội để xác nhận lại trước khi cấp thẻ.' : '';
  const total = data?.points ?? pointsFor(state, member.id);
  const current = cardRank(total);
  const [show, setShow] = useState(false);
  const awards = state.pointAwards?.filter((row) => row.memberId === member.id);
  return (
    <div>
      {problem && <p role="alert">{problem}</p>}
      {data && <IssuedCard data={data} key={JSON.stringify(data)} />}
      <button type="button" className={css.road} onClick={() => setShow(true)}>
        <Coins size={18} />
        <strong>{total} HSVPoint</strong>
        <span>Lộ trình lên hạng</span>
        <ChevronRight size={16} />
      </button>
      <Modal open={show} wide title="Lộ trình lên hạng" onClose={() => setShow(false)}>
        <p>
          Bạn đã tích lũy <strong>{total} HSVPoint</strong>. Điểm được giữ trọn đời.
        </p>
        {!data && !problem && <p>Thẻ Hội viên sẽ hiển thị khi Chi hội xác nhận bạn là Hội viên.</p>}
        <ol className={css.ranks}>
          {ranks.map(({ name, min, label }, i) => {
            const active = current.name === name;
            const earned = total >= min;
            return (
              <li key={name} data-active={active} data-tier={name}>
                <div>
                  <strong className={css.pill}>{name}</strong>
                  <span className={css.status}>
                    {active ? (
                      <>
                        <Sparkles size={14} />
                        Đang ở đây
                      </>
                    ) : earned ? (
                      <>
                        <Check size={14} />
                        Đã đạt
                      </>
                    ) : (
                      <>
                        <LockKeyhole size={14} />
                        Bậc {i + 1}
                      </>
                    )}
                  </span>
                </div>
                <strong>{label}</strong>
                <progress value={earned ? 1 : total / min} max={1} aria-label={name} />
                <small>
                  {active
                    ? 'Hạng hiện tại'
                    : earned
                      ? 'Đã vượt mốc này'
                      : 'Còn thiếu ' + (min - total) + ' HSVPoint'}
                </small>
              </li>
            );
          })}
        </ol>
        {!!awards?.length && (
          <>
            <h3>Lịch sử nhận điểm</h3>
            {awards.map((item) => (
              <div key={item.contentId} className={css.award}>
                <div>
                  {item.title}
                  <small>{new Date(item.at).toLocaleDateString('vi-VN')}</small>
                </div>
                <strong>+{item.points} HSVPoint</strong>
              </div>
            ))}
          </>
        )}
      </Modal>
    </div>
  );
}
