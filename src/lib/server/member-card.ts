import { createHmac, timingSafeEqual } from 'node:crypto';
import { snapshot, type CardRequest, type CardSnapshot } from '@/lib/operations/member-card';
import { ranks } from '@/lib/operations/points';

export function previewCardKey() {
  if (process.env.NODE_ENV !== 'development' && process.env.NEXT_PUBLIC_EIU_REVIEW !== '1') return '';
  const key = process.env.HSV_PREVIEW_CARD_SIGNING_KEY;
  return key && key !== process.env.HSV_CARD_SIGNING_KEY ? key : '';
}

function signature(payload: string, key: string) {
  return createHmac('sha256', key)
    .update('eiu-preview-card-v1.' + payload)
    .digest('base64url');
}

const validText = (value: unknown) => typeof value === 'string' && value.trim() && value.length <= 160;

// Only for the local review portal. Membership and points must be read from
// authenticated records before allowing issuance outside this prototype.
export function signPreviewCard(input: CardRequest, key: string) {
  const { member, membership, unit, points } = input ?? {};
  if (
    !key ||
    !validText(member?.id) ||
    !validText(unit?.id) ||
    !validText(unit?.name) ||
    !validText(member.name) ||
    member.id !== membership?.memberId ||
    unit.id !== membership.unitId ||
    unit.kind !== 'branch' ||
    unit.archived ||
    typeof member.studentId !== 'string' ||
    !/^\d{10}$/.test(member.studentId) ||
    !Number.isSafeInteger(points) ||
    points < 0
  )
    return null;
  const { studentId, name, branch, rank } = snapshot(input);
  const payload = Buffer.from(JSON.stringify([studentId, name, branch, rank])).toString('base64url');
  return payload + '.' + signature(payload, key);
}

export function verifyCard(token: string, key: string): CardSnapshot | null {
  if (!key || token.length > 2000 || !/^[\w-]+\.[\w-]{43}$/.test(token)) return null;
  const [payload, mac] = token.split('.');
  if (!timingSafeEqual(Buffer.from(mac), Buffer.from(signature(payload, key)))) return null;
  try {
    const [studentId, name, branch, signedRank] = JSON.parse(Buffer.from(payload, 'base64url').toString());
    // Preserve QR codes issued before the top tier was renamed.
    const rank = signedRank === 'Platinum' ? 'Diamond' : signedRank;
    if (
      !ranks.some((row) => row.name === rank) ||
      !validText(name) ||
      !validText(branch) ||
      !/^\d{10}$/.test(studentId)
    )
      return null;
    return { studentId, name, branch, rank };
  } catch {
    return null;
  }
}
