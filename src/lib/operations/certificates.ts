import { dayLabel, localDay } from '@/lib/operations/model';
import type { CertificateSnapshot, Content, Dossier, OperationsState } from '@/lib/operations/model';

const hoursBySlot = {
  MORNING: ['07:30', '11:30'],
  AFTERNOON: ['12:30', '16:30'],
  EVENING: ['16:30', '20:30'],
  MULTI_DAY: ['07:30', '20:30'],
} as const;

export function eventTimes(event: Pick<Content, 'date' | 'end' | 'timeSlot'>) {
  const [start, end] = (event.timeSlot && hoursBySlot[event.timeSlot]) || ['08:00', '17:00'];
  return {
    startTime: `${event.date}T${start}:00+07:00`,
    endTime: `${event.end || event.date}T${end}:00+07:00`,
  };
}

export function validRegistrationDeadline(event: Pick<Content, 'date' | 'timeSlot' | 'registrationDeadline'>) {
  const deadline = event.registrationDeadline;
  return !deadline || (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(deadline) &&
    Date.parse(deadline + '+07:00') <= Date.parse(eventTimes(event).startTime));
}

export function confirmedVolunteerDays(event?: Content) {
  return event?.volunteerApproval?.trim() && Number.isFinite(event.volunteerDays)
    ? Math.max(0, event.volunteerDays ?? 0)
    : 0;
}

export function certificateSnapshot(state: OperationsState, item: Dossier, volunteerDays: number): CertificateSnapshot[] {
  const event = state.content.find((row) => row.id === item.eventId);
  const recipients = new Set(item.recipients);
  return state.members
    .filter((member) => recipients.has(member.id))
    .sort((a, b) => a.studentId.localeCompare(b.studentId))
    .map((member, index) => ({
      id: `${item.id}-${member.id}`,
      memberId: member.id,
      certSerialNumber: index + 1,
      certCode: `MAU-${item.id.slice(0, 8).toUpperCase()}-${String(index + 1).padStart(2, '0')}`,
      decisionNumber: item.decision || '',
      decisionDate: dayLabel(item.history.at(-1)?.at || localDay()),
      headerMode: 'HOI_SINH_VIEN',
      studentId: member.studentId,
      fullName: member.name,
      email: member.email,
      unitName: 'Hội Sinh viên EIU',
      eventId: item.eventId || '',
      eventTitle: event?.title || item.title,
      roleTitle: 'Sinh viên tham gia',
      multiplierApplied: 1,
      volunteerDays,
      evidenceNote: 'Giấy chứng nhận mẫu',
      signerName: 'Chủ tịch HSV trường',
      signerTitle: 'Chủ tịch',
    }));
}

export function preserveIssuedCertificates(state: OperationsState): OperationsState {
  if (!state.dossiers.some((item) => item.kind === 'certificate' && item.status === 'issued' && !item.certificates)) {
    return state;
  }
  return {
    ...state,
    dossiers: state.dossiers.map((item) => item.kind === 'certificate' && item.status === 'issued' && !item.certificates
      ? { ...item, certificates: certificateSnapshot(state, item, 0) }
      : item),
  };
}
