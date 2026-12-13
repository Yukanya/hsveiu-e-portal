import { documentAuthorities, SCHOOL_DOCUMENT_ISSUERS } from '@/lib/operations/document-authorities';
import type {
  EventItem,
  NewsPost,
  OfficialDocumentItem,
  OnlineContestItem,
} from '@/types';
import { contestQuestions, contestWindow } from '@/lib/operations/contests';
import { certificateSnapshot, confirmedVolunteerDays, eventTimes } from '@/lib/operations/certificates';
import { AREAS, attachmentList, dayLabel, isPublicationHidden, localDay } from '@/lib/operations/model';
import type { Content, EditorBlock, OperationsState } from '@/lib/operations/model';

const published = (state: OperationsState, retainedIds?: ReadonlySet<string>) =>
  state.content.filter((item) => item.visibility === 'public' && item.status === 'published'
    && (retainedIds?.has(item.id) || !isPublicationHidden(state, item.id)));

export function publicCatalog<T extends { id: string }>(state: OperationsState, items: readonly T[], preview: boolean) {
  return preview ? items.filter((item) => !isPublicationHidden(state, item.id)) : items;
}

const CATEGORY_LABELS: Record<NonNullable<Content['newsCategory']>, string> = {
  TIN_HOAT_DONG: 'Tin hoạt động',
  SINH_VIEN_5_TOT: 'Sinh viên 5 tốt',
  TUYEN_TRUYEN: 'Tuyên truyền',
  THONG_BAO: 'Thông báo',
};

type PublishedNews = NewsPost & { body?: { blocks: EditorBlock[]; html?: string } };

export function publicNews(state: OperationsState): PublishedNews[] {
  return published(state)
    .filter((item) => item.kind === 'news')
    .map((item) => ({
      id: item.id,
      slug: item.id,
      title: item.title,
      category: item.newsCategory || 'TIN_HOAT_DONG',
      categoryLabel: CATEGORY_LABELS[item.newsCategory || 'TIN_HOAT_DONG'],
      summary: item.description.split('\n')[0] || item.title,
      publishedAt: item.history.at(-1)?.at || item.date,
      authorUnit: AREAS.tg_tgpt,
      viewCount: 0,
      imageUrl: item.imageUrl,
      leadQuote: item.leadQuote,
      newsLevel: item.newsLevel || 'CAP_TRUONG',
      body: item.blocks?.length || (item.editorMode === 'advanced' && item.contentHtml)
        ? { blocks: item.blocks ?? [], html: item.editorMode === 'advanced' ? item.contentHtml : undefined }
        : undefined,
      sections: item.description.includes('\n')
        ? [{ heading: 'Nội dung', paragraphs: item.description.split('\n').slice(1).filter(Boolean) }]
        : [],
    }));
}

export function publicEvents(state: OperationsState, retainedIds?: ReadonlySet<string>): EventItem[] {
  return published(state, retainedIds)
    .filter((item) => item.kind === 'event')
    .map((item) => ({
      ...eventTimes(item),
      registrationDeadline: item.registrationDeadline,
      id: item.id,
      slug: item.id,
      title: item.title,
      organizerUnit: AREAS.pt_tgpt,
      organizerCode: 'PT-TGPT',
      description: item.description,
      location: item.location || 'EIU',
      locationArea: item.locationArea || 'EIU',
      timeSlot: item.timeSlot || 'MORNING',
      category: 'Hoạt động Hội',
      volunteerCategory: '',
      hsvPoints: item.hsvPoints ?? 0,
      baseVolunteerDays: confirmedVolunteerDays(item),
      hasTrainingPoints: Boolean(item.hasTrainingPoints),
      trainingPoints: item.hasTrainingPoints ? 1 : 0,
      statusTag: (item.end || item.date) < localDay() ? 'Đã kết thúc' : 'Đang mở đăng ký',
      preApprovalStatus: confirmedVolunteerDays(item) > 0 ? 'approved_3days_prior' : 'no_volunteer_days',
      decisionNumber: state.dossiers.find((row) => row.eventId === item.id && row.kind === 'certificate' && row.status === 'issued')?.decision,
      certWorkflowStatus: state.dossiers.some((row) => row.eventId === item.id && row.kind === 'certificate' && row.status === 'issued')
        ? 'decision_issued' : 'upcoming',
      sv5tCriterion: item.sv5tCriterion || 'Hội nhập tốt',
      registeredCount: state.registrations.filter((row) => row.eventId === item.id && row.status !== 'waiting')
        .length,
      maxParticipants: item.capacity || 0,
      isGreenEvent: false,
      imageUrl: item.imageUrl,
    }));
}

export function publicContests(state: OperationsState): OnlineContestItem[] {
  return published(state)
    .filter((item) => item.kind === 'contest' && (item.quiz || (item.contestQuestions?.length ?? 0) > 0))
    .flatMap((item) => {
      const { opens, closes } = contestWindow(item);
      if (!(opens < closes)) return [];
      const criterion = item.sv5tCriterion || 'Đạo đức tốt';
      const topic = item.topic || 'Lý luận và Quy chế Hội';
      const questions = contestQuestions(item).map((question) => ({
        id: question.id,
        topic,
        sv5tTarget: criterion,
        question: question.prompt,
        options: question.options,
      }));
      const participantIds = new Set([
        ...state.quizResults.filter((row) => row.contestId === item.id).map((row) => row.memberId),
        ...(state.contestAttempts ?? []).filter((row) => row.contestId === item.id && row.submittedAt !== undefined).map((row) => row.memberId),
      ]);
      return {
        id: item.id,
        slug: item.id,
        title: item.title,
        description: item.description,
        topic,
        sv5tCriterion: criterion,
        durationMinutes: item.durationMinutes ?? 15,
        questionCount: questions.length || 1,
        passScore: item.passScore ?? 70,
        maxAttempts: item.maxAttempts ?? 1,
        hasTrainingPoints: false,
        trainingPoints: 0,
        hsvPoints: item.hsvPoints ?? 0,
        baseVolunteerDays: item.volunteerDays ?? 0,
        statusTag:
          localDay() < item.date
            ? 'Chưa mở đăng ký'
            : (item.end || item.date) < localDay()
              ? 'Đã kết thúc'
              : 'Đang mở đăng ký',
        startTime: new Date(opens).toISOString(),
        endTime: new Date(closes).toISOString(),
        participantsCount: participantIds.size,
        maxParticipants: 0,
        questions,
      };
    });
}

export function publicDocuments(state: OperationsState): OfficialDocumentItem[] {
  const documents = published(state)
    .filter((item) => item.kind === 'document')
    .map(
      (item): OfficialDocumentItem => {
        const attachments = attachmentList(item.attachments, item.attachment);
        const { issuingBody, issuingUnitCategory } = documentAuthorities(item);
        return {
          id: item.id,
          qrSlug: item.id,
          title: item.title,
          documentNumber: item.number || 'Văn bản mẫu',
          docType: item.docType || 'KHÁC',
          signedDate: dayLabel(item.date),
          effectiveDate: item.effectiveDate ? dayLabel(item.effectiveDate) : 'Chưa xác định',
          field: item.docField || 'Khác',
          status: 'Còn hiệu lực',
          signerName: item.signerName || '',
          signerTitle: item.signerTitle || '',
          issuingBody: issuingBody || 'Chưa xác định',
          issuingUnitCategory,
          summary: item.description,
          attachments,
          attachmentName: attachments[0]?.name || '',
          fileUrl: attachments[0]?.url,
        };
      }
    );
  const decisions = state.dossiers
    .filter((item) => item.kind === 'certificate' && item.status === 'issued' && item.decision)
    .map(
      (item): OfficialDocumentItem => ({
        id: `qd-${item.id}`,
        qrSlug: `qd-${item.id}`,
        title: item.title,
        documentNumber: item.decision || '',
        docType: 'QUYẾT ĐỊNH',
        signedDate: item.certificates?.[0]?.decisionDate || dayLabel(item.history.at(-1)?.at || localDay()),
        effectiveDate: item.certificates?.[0]?.decisionDate || dayLabel(item.history.at(-1)?.at || localDay()),
        field: 'Ngày tình nguyện và Giấy chứng nhận',
        status: 'Còn hiệu lực',
        signerName: 'Chủ tịch HSV trường',
        signerTitle: 'Chủ tịch',
        issuingBody: SCHOOL_DOCUMENT_ISSUERS['Ban Thư ký HSV trường'],
        issuingUnitCategory: 'Ban Thư ký HSV trường',
        summary: 'Quyết định công nhận minh họa từ bản mẫu E-Office.',
        attachmentName: '',
      })
    );
  return [...documents, ...decisions];
}

export function previewCertificates(state: OperationsState) {
  return state.dossiers
    .filter((item) => item.kind === 'certificate' && item.status === 'issued' && item.decision)
    .flatMap((item) => item.certificates ?? certificateSnapshot(state, item, 0));
}
