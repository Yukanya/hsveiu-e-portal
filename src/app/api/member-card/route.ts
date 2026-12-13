import { networkInterfaces } from 'node:os';
import { previewCardKey, signPreviewCard } from '@/lib/server/member-card';

function cardOrigin(request: Request) {
  const origin = new URL(process.env.HSV_CARD_ORIGIN || request.headers.get('origin') || request.url);
  if (
    process.env.NODE_ENV === 'development' &&
    !process.env.HSV_CARD_ORIGIN &&
    ['localhost', '127.0.0.1'].includes(origin.hostname)
  ) {
    // A phone scanning a localhost QR would otherwise try its own loopback interface.
    const address = Object.values(networkInterfaces())
      .flat()
      .find((info) => info?.family === 'IPv4' && /^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./.test(info.address));
    if (address) origin.hostname = address.address;
  }
  return origin.origin;
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== 'development' && process.env.NEXT_PUBLIC_EIU_REVIEW !== '1')
    return new Response(null, { status: 404 });
  const key = previewCardKey();
  if (!key) return new Response(null, { status: 503 });
  if (
    !request.headers.get('content-type')?.startsWith('application/json') ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return new Response(null, { status: 403 });
  const token = signPreviewCard(await request.json().catch(() => null), key);
  if (!token) return new Response(null, { status: 400 });
  return Response.json(
    { url: cardOrigin(request) + '/the-hoi-vien/' + token },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
