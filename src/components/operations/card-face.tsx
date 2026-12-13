'use client';

import Image from 'next/image';
import { DeterministicQrCode } from '@/components/shared/deterministic-qr';
import type { CardSnapshot } from '@/lib/operations/member-card';
import css from './card.module.css';

export function CardFace({ card, url }: { card: CardSnapshot; url: string }) {
  return (
    <div className={css.frame} data-tier={card.rank}>
      <div
        className={css.card}
        onPointerMove={({ currentTarget, clientX, clientY, pointerType }) => {
          if (pointerType === 'touch') return;
          const bounds = currentTarget.getBoundingClientRect();
          currentTarget.style.setProperty('--light-x', clientX - bounds.left + 'px');
          currentTarget.style.setProperty('--light-y', clientY - bounds.top + 'px');
        }}
      >
        <div aria-hidden className={css.foil}>
          {[0, 1, 2].map((index) => (
            <i
              key={index}
              onAnimationIteration={({ currentTarget }) => {
                currentTarget.style.left = 4 + Math.random() * 90 + '%';
                currentTarget.style.top = 3 + Math.random() * 90 + '%';
              }}
            />
          ))}
        </div>
        <div className={css.head}>
          <Image src="/images/hsv-logo.png" width={64} height={64} alt="" />
          <div>
            <span>Hội Sinh viên Việt Nam</span>Thẻ Hội viên
          </div>
          <strong className={css.pill}>{card.rank}</strong>
        </div>
        <div className={css.holder}>
          <strong>{card.name}</strong>
          {card.branch}
          <small className={css.affiliations}>
            Hội Sinh viên Việt Nam trường Đại học Quốc tế Miền Đông
            <br />
            Hội Sinh viên Việt Nam TP. Hồ Chí Minh
          </small>
        </div>
        <div className={css.bottom}>
          <div>
            <span>Số thẻ</span>HSV-{card.studentId}
          </div>
          <div className={css.qr}>
            <DeterministicQrCode value={url} size={220} label="Mã QR thẻ Hội viên" />
            Quét để tra cứu
          </div>
        </div>
      </div>
    </div>
  );
}
