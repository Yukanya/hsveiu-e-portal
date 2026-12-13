import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import { previewCardKey, verifyCard } from '@/lib/server/member-card';
import { CardFace } from '@/components/operations/card-face';
import css from '@/components/operations/card.module.css';

export const metadata = {
  title: 'Thẻ Hội viên EIU',
  robots: { index: false, follow: false },
  referrer: 'no-referrer' as const,
};

type Props = { params: Promise<{ token: string }> };
async function Lookup({ params }: Props) {
  const { token } = await params;
  const card = verifyCard(token, previewCardKey());
  if (!card) notFound();
  const h = await headers();
  const origin =
    process.env.HSV_CARD_ORIGIN ||
    (h.get('x-forwarded-proto') === 'https' ? 'https' : 'http') + '://' + h.get('host');
  return <CardFace card={card} url={origin + '/the-hoi-vien/' + token} />;
}
export default function CardPage(props: Props) {
  return (
    <main id="main-content" className={css.lookup}>
      <Suspense fallback={null}>
        <Lookup {...props} />
      </Suspense>
    </main>
  );
}
