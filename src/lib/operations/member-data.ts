import { decodeEiuEmail, EVENT_ITEMS, FACULTY_METADATA, ISSUED_CERTIFICATES } from '@/data/mock-data';
import { getEventCardMeta } from '@/lib/domain-utils';
import { previewCertificates, publicEvents } from '@/lib/operations/public-content';
import { isPublicationHidden, type Criterion, type Member, type OperationsState } from '@/lib/operations/model';
import { cancelRegistration, registerEvent } from '@/lib/operations/workflows';
import type { EventItem, IssuedCertificateRecord } from '@/types';

export const criteria: Criterion[] = [
  'Đạo đức tốt',
  'Học tập tốt',
  'Thể lực tốt',
  'Tình nguyện tốt',
  'Hội nhập tốt',
];

export function academicInfo(member: Member) {
  const decoded = decodeEiuEmail(member.email);
  return {
    faculty: member.faculty
      ? FACULTY_METADATA[member.faculty].nameVi
      : decoded.cohortYear
        ? decoded.facultyName
        : undefined,
    cohort: member.cohort ?? (decoded.cohortYear ? decoded.cohortYear % 100 : undefined),
  };
}

export function affiliations(state: OperationsState, memberId: string) {
  return state.memberships
    .filter((row) => row.memberId === memberId)
    .flatMap((row) => {
      const unit = state.units.find((item) => item.id === row.unitId);
      return unit ? [{ unit, role: row.group === 'core' && unit.kind === 'branch' ? 'Hội viên nòng cốt' : row.role }] : [];
    });
}

export function certificatesForMember(state: OperationsState, member: Member): IssuedCertificateRecord[] {
  const combined = [
    ...ISSUED_CERTIFICATES.filter((row) => row.studentId === member.studentId),
    ...previewCertificates(state).filter((row) => row.memberId === member.id),
  ];
  return [...new Map(combined.map((row) => [row.certCode.trim().toUpperCase(), row])).values()];
}

// A certificate already contains the converted amount. Multiple roles in one event count once.
export function volunteerTotal(records: IssuedCertificateRecord[]) {
  const amounts = new Map<string, number>();
  for (const row of records) {
    const key = row.eventId || row.certCode;
    if (Number.isFinite(row.volunteerDays)) amounts.set(key, Math.max(amounts.get(key) ?? 0, row.volunteerDays));
  }
  return Array.from(amounts.values()).reduce((total, days) => total + days, 0);
}

export function withRegistrationCounts(state: OperationsState, items: readonly EventItem[]) {
  const counts = new Map<string, number>();
  for (const row of state.registrations) {
    if (row.status !== 'waiting') counts.set(row.eventId, (counts.get(row.eventId) ?? 0) + 1);
  }
  return items.map(item => ({ ...item, registeredCount: item.registeredCount + (counts.get(item.id) ?? 0) }));
}

export function eventsForMember(state: OperationsState, memberId: string) {
  const registered = new Set(
    state.registrations.filter((row) => row.memberId === memberId).map((row) => row.eventId)
  );
  const events = [
    ...withRegistrationCounts(state, EVENT_ITEMS).filter((item) => registered.has(item.id) || !isPublicationHidden(state, item.id)),
    ...publicEvents(state, registered),
  ];
  return [...new Map(events.map((item) => [item.id, item])).values()];
}

export function registrationCapacity(state: OperationsState, item: EventItem) {
  if (state.content.some((row) => row.kind === 'event' && row.id === item.id)) return item.maxParticipants;
  return Math.max(0, item.maxParticipants - (EVENT_ITEMS.find(event => event.id === item.id)?.registeredCount ?? item.registeredCount));
}

export function eventRegistration(state: OperationsState, memberId: string, eventId: string, cancel: boolean) {
  const item = eventsForMember(state, memberId).find((row) => row.id === eventId);
  if (!item) throw new Error('Không tìm thấy sự kiện.');
  const capacity = registrationCapacity(state, item);
  if (cancel) return cancelRegistration(state, memberId, eventId, capacity);
  if (!capacity && item.maxParticipants > 0) throw new Error('Sự kiện đã đủ suất.');
  const meta = getEventCardMeta(item, { nowMs: Date.now() });
  const supportsWaitlist = state.content.some(row => row.kind === 'event' && row.id === item.id);
  if (!meta.isOpen && !(supportsWaitlist && meta.fullBeforeDeadline))
    throw new Error('Sự kiện không còn mở đăng ký.');
  return registerEvent(state, memberId, eventId, capacity);
}

export function certificateProgress(state: OperationsState, memberId: string, eventId: string) {
  const entry = state.dossiers.find(
    (row) => row.eventId === eventId && row.kind === 'certificate' && row.recipients?.includes(memberId)
  );
  if (!entry) return 'Đã điểm danh';
  switch (entry.status) {
    case 'office':
      return 'Văn phòng đang rà soát';
    case 'approval':
      return 'Chờ phê duyệt';
    case 'returned':
      return 'Ban tổ chức đang bổ sung';
    case 'issuing':
      return 'Chờ ban hành';
    case 'issued':
      return 'Đã ban hành';
    default:
      return 'Đã điểm danh';
  }
}

export type Milestone = { key: string; title: string; detail: string };
export function memberMilestones(state: OperationsState, member: Member): Milestone[] {
  const present = new Set(
    state.registrations
      .filter((row) => row.memberId === member.id && row.status === 'present')
      .map((row) => row.eventId)
  );
  return [
    ...certificatesForMember(state, member).map((row) => ({
      key: 'cert:' + row.id,
      title: row.eventTitle,
      detail: `${row.roleTitle} · GCN ngày ${row.decisionDate}`,
    })),
    ...eventsForMember(state, member.id)
      .filter((item) => present.has(item.id) && !isPublicationHidden(state, item.id))
      .map((item) => ({
        key: 'event:' + item.id,
        title: item.title,
        detail: 'Đã tham gia hoạt động',
      })),
    ...affiliations(state, member.id)
      .filter((row) => !row.unit.archived)
      .map(({ unit, role }) => ({
        key: 'unit:' + unit.id,
        title: unit.name,
        detail: role,
      })),
  ];
}

export function validMilestone(state: OperationsState, member: Member, key: string) {
  return memberMilestones(state, member).some((item) => item.key === key);
}
