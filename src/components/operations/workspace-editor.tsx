'use client';

import { UploadImage } from '@/components/shared/operation-upload';
import { releaseRemoved, isUploadReference, MAX_UPLOAD_MB } from '@/lib/operations/uploads';
import { eventTimes, validRegistrationDeadline } from '@/lib/operations/certificates';
import { useEffect, useRef, useState, type SetStateAction } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { contestConfigError, contestQuestionIssues } from '@/lib/operations/contests';
import { RichContent } from '@/components/shared/rich-content';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Calendar, Clock, Eye, MapPin, Plus, Send, Save, Trash2 } from 'lucide-react';
import {
  CONTENT_AREA,
  CONTENT_LABELS,
  dayLabel,
  localDay,
} from '@/lib/operations/model';
import type {
  Account,
  Content,
  ContentKind,
  ContestQuestionDraft,
  ContestQuestionType,
  EditorBlock,
} from '@/lib/operations/model';
import {
  saveOperationsChange,
  previewEnabled,
  signOutOffice,
  useOfficeAccount,
  useOperations,
  usePreviewEntry,
} from '@/lib/operations/store';
import {
  canOperate,
  createHistory,
  sanitizeRichHtml,
} from '@/lib/operations/workflows';
import type { ContestTopicCategory } from '@/types';
import {
  AppFooter,
  AppHeader,
  AppLoading,
  OfficeApp,
  Empty,
  Field,
  LoginRedirect,
  Modal,
  RequiredMark,
  Section,
  readImageAttachment,
  styles,
  useChange,
} from './ui';
import {
  WysiwygModuleEditor,
  blocksToHtml,
  blocksToPlainText,
  htmlToBlocks,
} from './wysiwyg-editor';
import { officeHref } from './workspace-review';
import { validateRequiredText } from './form-validation';

const QUESTION_TYPE_LABELS: Record<ContestQuestionType, string> = {
  single: 'Trắc nghiệm chọn một',
  multiple: 'Trắc nghiệm chọn nhiều',
  boolean: 'Đúng / Sai',
  essay: 'Tự luận',
};

const CONTEST_TOPICS: ContestTopicCategory[] = [
  'Lý luận và Quy chế Hội',
  'Học thuật và Chuyên môn',
  'Hội nhập và Ngoại ngữ',
  'Phát triển bền vững và Kỹ năng',
];

const SV5T_TARGETS = [
  'Đạo đức tốt',
  'Học tập tốt',
  'Thể lực tốt',
  'Tình nguyện tốt',
  'Hội nhập tốt',
] as const;

function editorDefaults(existing?: Content) {
  const blocks: EditorBlock[] = existing?.blocks?.length ? existing.blocks : [{
    id: crypto.randomUUID(), type: 'paragraph', text: existing?.description || '',
  }];
  const questions: ContestQuestionDraft[] = existing?.contestQuestions?.length ? existing.contestQuestions : [{
    id: crypto.randomUUID(),
    type: 'single',
    prompt: existing?.quiz?.question || '',
    options: existing?.quiz?.options ?? ['', '', ''],
    correctIndexes: [existing?.quiz?.correct ?? 0],
  }];
  return {
    title: existing?.title || '',
    date: existing?.date ?? localDay(2),
    end: existing?.end || localDay(7),
    imageUrl: existing?.imageUrl || '',
    newsCategory: existing?.newsCategory ?? 'TIN_HOAT_DONG' as const,
    newsLevel: existing?.newsLevel ?? 'CAP_TRUONG' as const,
    summary: existing?.description?.split('\n')[0] || '',
    leadQuote: existing?.leadQuote || '',
    location: existing?.location || 'Hội trường B3, EIU',
    locationArea: existing?.locationArea ?? 'EIU' as const,
    timeSlot: existing?.timeSlot ?? 'MORNING' as const,
    hsvPoints: String(existing?.hsvPoints ?? 0),
    registrationDeadline: existing?.registrationDeadline ?? '',
    capacity: existing?.capacity || 80,
    sv5tCriterion: existing?.sv5tCriterion ?? 'Hội nhập tốt' as const,
    volunteerDays: (existing?.volunteerDays ?? 0) as number | '',
    volunteerApproval: existing?.volunteerApproval || '',
    hasTrainingPoints: Boolean(existing?.hasTrainingPoints),
    topic: existing?.topic ?? 'Lý luận và Quy chế Hội' as const,
    durationMinutes: existing?.durationMinutes ?? 15,
    passScore: existing?.passScore ?? 70,
    maxAttempts: existing?.maxAttempts ?? 2,
    shuffleQuestions: Boolean(existing?.shuffleQuestions),
    questions,
    blocks,
    html: existing?.contentHtml || blocksToHtml(blocks),
    editorMode: existing?.editorMode ?? 'module' as const,
  };
}

type EditorFields = ReturnType<typeof editorDefaults>;
type LocalDraft = { revision: string; fields: EditorFields };

function getLocalDraft(key: string): LocalDraft | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const draft = JSON.parse(raw) as LocalDraft;
    return typeof draft.revision === 'string' && Array.isArray(draft.fields?.blocks) && Array.isArray(draft.fields?.questions) ? draft : null;
  } catch {
    return null;
  }
}

function listDrafts(prefix: string) {
  try {
    return Object.keys(localStorage).filter(key => key === prefix || key.startsWith(prefix + ':'))
      .flatMap(key => { const draft = getLocalDraft(key); return draft ? [{ key, ...draft }] : []; });
  } catch { return []; }
}

function EditorInner({
  account,
  kind,
  existing,
}: {
  account: Account;
  kind: 'news' | 'event' | 'contest';
  existing?: Content;
}) {
  const router = useRouter();
  const { run, feedback } = useChange();
  const formRef = useRef<HTMLFormElement>(null);
  const [originalHistory] = useState(() => JSON.stringify(existing?.history ?? null));
  const prefix = `eiuhsv:editor-draft:1:${account.id}:${kind}:${existing?.id ?? 'new'}`;
  const freshKey = () => prefix + ':' + crypto.randomUUID();
  const [draftKey, setDraftKey] = useState(freshKey);
  const savedCopy = useRef<string | null>(null);
  const [choices, setChoices] = useState(() => listDrafts(prefix));
  useEffect(() => {
    const refresh = () => setChoices(listDrafts(prefix));
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [prefix]);
  const [defaults] = useState(() => editorDefaults(existing));
  const [stored, setStored] = useState<LocalDraft | null>(null);
  const restored = stored?.revision === originalHistory;
  const [fields, setFields] = useState(() => restored && stored ? { ...defaults, ...stored.fields } : defaults);
  const [formVersion, setFormVersion] = useState(0);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [draftProblem, setDraftProblem] = useState('');
  const [coverError, setCoverError] = useState('');
  const [coverUploading, setCoverUploading] = useState(false);
  const [bodyUploading, setBodyUploading] = useState(false);
  const [checkQuestions, setCheckQuestions] = useState(false);
  const [addedQuestion, setAddedQuestion] = useState<string>();
  const [saving, setSaving] = useState(false);
  const canPersist = useRef(true);
  const snapshot = JSON.stringify({ revision: originalHistory, fields: {
    ...fields,
    html: fields.editorMode === 'module' ? '' : fields.html,
    blocks: fields.editorMode === 'advanced' ? [] : fields.blocks,
  } });
  const dirty = fields !== defaults;
  const uploading = coverUploading || bodyUploading;

  useEffect(() => {
    if (!dirty || !canPersist.current) return;
    let message = '';
    try {
      if (localStorage.getItem(draftKey) !== savedCopy.current) {
        // Another tab changed the selected draft. Preserve both copies.
        const nextKey = prefix + ':' + crypto.randomUUID();
        localStorage.setItem(nextKey, snapshot);
        savedCopy.current = snapshot;
        const timer = setTimeout(() => {
          setDraftKey(nextKey);
          setChoices(listDrafts(prefix));
          setDraftProblem('Bản nháp đã thay đổi ở tab khác. Đã giữ phần bạn sửa thành bản riêng.');
        }, 0);
        return () => clearTimeout(timer);
      }
      window.localStorage.setItem(draftKey, snapshot);
      releaseRemoved(savedCopy.current, snapshot);
      savedCopy.current = snapshot;
    } catch {
      message = 'Trình duyệt chưa lưu được bản đang soạn. Hãy dùng Lưu bản thảo trước khi rời trang.';
    }
    const timer = window.setTimeout(() => setDraftProblem(message), 0);
    return () => window.clearTimeout(timer);
  }, [dirty, draftKey, snapshot, prefix]);

  useEffect(() => {
    if (!dirty || !draftProblem) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, draftProblem]);

  function clearLocalDraft() {
    try {
      if (localStorage.getItem(draftKey) !== savedCopy.current) {
        setDraftProblem('Bản nháp đã thay đổi ở tab khác. Hãy mở lại trước khi xóa.'); return false;
      }
      window.localStorage.removeItem(draftKey);
      releaseRemoved(savedCopy.current, '');
      savedCopy.current = null;
      setChoices(listDrafts(prefix));
    } catch {
      setDraftProblem('Trình duyệt chưa cho phép xóa bản đang soạn này.');
      return false;
    }
    return true;
  }

  function openDraft(key?: string) {
    if (dirty && draftProblem && !window.confirm('Có thay đổi chưa lưu trên máy. Bạn vẫn muốn rời bản đang soạn?')) return;
    const draft = key ? getLocalDraft(key) : null;
    if (key && (!draft || draft.revision !== originalHistory)) {
      setDraftProblem('Bản nháp đã thay đổi. Hãy chọn lại.'); setChoices(listDrafts(prefix)); return;
    }
    savedCopy.current = key ? localStorage.getItem(key) : null;
    setChoices(listDrafts(prefix));
    setDraftKey(key || freshKey());
    setStored(draft);
    setFields(draft ? { ...defaults, ...draft.fields } : defaults);
    setDraftProblem('');
    setCoverError('');
    setCheckQuestions(false);
    setAddedQuestion(undefined);
    setFormVersion(value => value + 1);
  }

  function discard() {
    if (!clearLocalDraft()) return;
    setFields(defaults);
    setStored(null);
    setCoverError('');
    setCheckQuestions(false);
    setAddedQuestion(undefined);
    setDraftProblem('');
    setFormVersion((value) => value + 1);
    setDiscardOpen(false);
  }

  function updateField<K extends keyof EditorFields>(name: K, update: SetStateAction<EditorFields[K]>) {
    setFields((current) => ({
      ...current,
      [name]: typeof update === 'function' ? (update as (value: EditorFields[K]) => EditorFields[K])(current[name]) : update,
    }));
  }

  const {
    title, date, end, imageUrl, newsCategory, newsLevel, summary, leadQuote, location, locationArea,
    timeSlot, capacity, registrationDeadline, hsvPoints, sv5tCriterion, volunteerDays, volunteerApproval, hasTrainingPoints, topic,
    durationMinutes, passScore, maxAttempts, shuffleQuestions, questions, blocks, html, editorMode,
  } = fields;
  const questionIssues = checkQuestions ? contestQuestionIssues(questions) : [];
  const hasUploadedCover = isUploadReference(imageUrl) || imageUrl.startsWith('data:');

  function addQuestion(type: ContestQuestionType, pointer: boolean) {
    const id = crypto.randomUUID();
    setAddedQuestion(pointer ? id : undefined);
    updateField('questions', (prev) => [
      ...prev,
      {
        id,
        type,
        prompt: '',
        options: type === 'boolean' ? ['Đúng', 'Sai'] : type === 'essay' ? [] : ['', '', ''],
        correctIndexes: type === 'essay' ? [] : [0],
        essayGuideline: type === 'essay' ? '' : undefined,
      },
    ]);
  }

  async function save(submitForReview: boolean) {
    if (uploading) return;
    const form = formRef.current;
    if (!form) return;
    const errors: Record<string, string> = {};
    if (kind !== 'news' && account.area === 'pt_tgpt' && (!/^\d+$/.test(hsvPoints) || !Number.isSafeInteger(Number(hsvPoints)))) {
      errors.hsvPoints = 'Nhập số nguyên từ 0 trở lên.';
    }
    if (kind === 'event' && !validRegistrationDeadline({ date, timeSlot, registrationDeadline })) {
      errors.registrationDeadline = 'Chọn hạn đăng ký không muộn hơn giờ bắt đầu sự kiện.';
    }
    if (submitForReview && kind === 'news' && !date) {
      errors.date = 'Chọn ngày dự kiến đăng trước khi gửi duyệt.';
    }
    if (submitForReview && kind === 'event' && Number(volunteerDays) > 0 && !volunteerApproval.trim()) {
      errors.volunteerApproval = 'Nhập số hoặc mã căn cứ xác nhận ngày tình nguyện.';
    }
    if (end && date && end < date && kind !== 'news') {
      errors.end = kind === 'contest' ? 'Ngày đóng thi phải từ ngày mở thi trở đi.' : 'Ngày kết thúc phải từ ngày bắt đầu trở đi.';
    }
    const validateQuestions = kind === 'contest' && submitForReview;
    setCheckQuestions(validateQuestions);
    const issues = validateQuestions ? contestQuestionIssues(questions) : [];
    if (!validateRequiredText(form, errors)) return;
    if (validateQuestions && (!questions.length || issues.length)) {
      requestAnimationFrame(() => document.getElementById('editor-question-issues')?.focus());
      return;
    }
    setSaving(true);
    const id = existing?.id || `${kind}-${crypto.randomUUID().slice(0, 8)}`;
    const ok = await run(async () => {
      const normalizedBlocks = editorMode === 'advanced' ? htmlToBlocks(html) : blocks;
      const bodyText = blocksToPlainText(normalizedBlocks);
      const description =
        kind === 'news'
          ? [summary.trim() || title.trim(), bodyText].filter(Boolean).join('\n')
          : bodyText || summary.trim() || title.trim();

      const status: Content['status'] = submitForReview ? 'review' : 'draft';
      const actionName = submitForReview
        ? existing?.status === 'returned'
          ? 'Gửi duyệt lại'
          : 'Trình duyệt'
        : 'Lưu bản thảo';

      const content: Content = {
        ...existing,
        id,
        kind,
        title: title.trim(),
        description,
        status,
        visibility: 'public',
        date,
        end: kind === 'event' || kind === 'contest' ? end : undefined,
        location: kind === 'event' ? location.trim() : undefined,
        locationArea: kind === 'event' ? locationArea : undefined,
        timeSlot: kind === 'event' ? timeSlot : undefined,
        hsvPoints: kind === 'news' ? undefined : account.area === 'pt_tgpt' ? Number(hsvPoints) : existing?.hsvPoints ?? 0,
        registrationDeadline: kind === 'event' ? registrationDeadline || undefined : undefined,
        capacity: kind === 'event' ? Number(capacity) : undefined,
        imageUrl: imageUrl.trim() || undefined,
        newsCategory: kind === 'news' ? newsCategory : undefined,
        newsLevel: kind === 'news' ? newsLevel : undefined,
        leadQuote: kind === 'news' ? leadQuote.trim() || undefined : undefined,
        sv5tCriterion: kind === 'event' || kind === 'contest' ? sv5tCriterion : undefined,
        volunteerDays: kind === 'event' || kind === 'contest' ? Number(volunteerDays) : undefined,
        volunteerApproval: kind === 'event' && Number(volunteerDays) > 0 ? volunteerApproval.trim() || undefined : undefined,
        hasTrainingPoints: kind === 'event' ? hasTrainingPoints : undefined,
        topic: kind === 'contest' ? topic : undefined,
        durationMinutes: kind === 'contest' ? Number(durationMinutes) : undefined,
        passScore: kind === 'contest' ? Number(passScore) : undefined,
        maxAttempts: kind === 'contest' ? Number(maxAttempts) : undefined,
        shuffleQuestions: kind === 'contest' ? shuffleQuestions : undefined,
        contestQuestions: kind === 'contest' ? questions : undefined,
        quiz: undefined,
        blocks: normalizedBlocks,
        contentHtml: sanitizeRichHtml(editorMode === 'advanced' ? html : blocksToHtml(normalizedBlocks)),
        editorMode,
        resultDismissed: false,
        history: [...(existing?.history || []), ...createHistory(account.id, actionName)],
      };

      if (kind === 'contest') {
        const error = contestConfigError(content, submitForReview);
        if (error) throw new Error(error);
      }
      await saveOperationsChange((current) => {
        const actor = current.accounts.find((entry) => entry.id === account.id);
        const saved = current.content.find((entry) => entry.id === id);
        if (!actor || !canOperate(actor, CONTENT_AREA[kind])) throw new Error('Tài khoản chưa có quyền lưu nội dung.');
        if (actor.area !== 'pt_tgpt' && content.registrationDeadline !== saved?.registrationDeadline)
          throw new Error('Chỉ Phong trào được đặt hạn đăng ký.');
        if (actor.area !== 'pt_tgpt' && (content.hsvPoints ?? 0) !== (saved?.hsvPoints ?? 0)) {
          throw new Error('Chỉ Phong trào được đặt HSVPoint.');
        }
        if (existing && (!saved || !isEditableContent(actor, saved, kind) || JSON.stringify(saved.history) !== originalHistory)) {
          throw new Error('Nội dung đã thay đổi. Mở lại bản thảo trước khi lưu.');
        }
        if (!existing && saved) throw new Error('Mã nội dung đã tồn tại. Vui lòng thử lại.');
        const updated = saved ? { ...content, workUpdates: saved.workUpdates } : content;
        return { ...current, content: saved ? current.content.map((entry) => entry.id === id ? updated : entry) : [updated, ...current.content] };
      });
    }, submitForReview ? 'Đã gửi duyệt thành công.' : 'Đã lưu bản thảo.');
    setSaving(false);
    if (ok) {
      canPersist.current = false;
      const cleared = clearLocalDraft();
      router.push(`${officeHref(kind)}&saved=${encodeURIComponent(id)}${cleared ? '' : '&draftRetained=1'}`);
    }
  }

  return (
    <main id="main-content" className={styles.editorMain}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link href={officeHref(kind)} className={styles.secondary}>
          <ArrowLeft size={16} aria-hidden="true" />
          Quay lại {CONTENT_LABELS[kind]}
        </Link>
        <div className={styles.dialogActions}>
          <button
            type="button"
            className={styles.secondary}
            data-tone="danger"
            disabled={saving || uploading || (dirty && Boolean(draftProblem))}
            onClick={() => router.push(officeHref(kind))}
          >
            Hủy bỏ
          </button>
          <Link href="#editor-preview" className={styles.secondary}><Eye size={15} aria-hidden="true" /> Xem trước</Link>
          <button type="button" className={styles.secondary} disabled={saving || uploading} onClick={() => void save(false)}>
            <Save size={15} aria-hidden="true" />
            Lưu bản thảo
          </button>
          <button type="button" className={styles.primary} disabled={saving || uploading} onClick={() => void save(true)}>
            <Send size={15} aria-hidden="true" />
            {existing?.status === 'returned' ? 'Gửi duyệt lại' : 'Gửi duyệt'}
          </button>
        </div>
      </div>

      <div className={styles.pageHeading}>
        <h1>
          {existing ? `Chỉnh sửa ${CONTENT_LABELS[kind].toLowerCase()}` : `Biên soạn ${CONTENT_LABELS[kind].toLowerCase()} mới`}
        </h1>
        <div className={styles.crimsonRule} />
      </div>

      {feedback}
      <div className="flex flex-wrap items-end gap-3">
        <label className={styles.field} style={{maxWidth: '100%'}}>Bản đang soạn trên máy
          <select className="max-w-full" value="" disabled={saving || uploading || !choices.some(row => row.key !== draftKey)} onChange={event => openDraft(event.target.value)}>
            <option disabled value="">{choices.some(row => row.key !== draftKey) ? 'Chọn bản để mở lại' : 'Chưa có bản khác'}</option>
            {choices.filter(row => row.key !== draftKey).map((row, i) =>
              <option key={row.key} value={row.key} disabled={row.revision !== originalHistory}>
                {row.fields.title || 'Chưa đặt tên'} · {i + 1}{row.revision !== originalHistory ? ' (phiên bản cũ)' : ''}
              </option>)}
          </select>
        </label>
        {dirty && <button type="button" className={styles.secondary} disabled={saving || uploading} onClick={() => openDraft()}>Soạn bản khác</button>}
      </div>
      {(dirty || stored || draftProblem) && (
        <div className={styles.draftNotice}>
          <div>
            <p role="status" className={styles.hint}>{dirty
              ? restored ? 'Đã khôi phục bản đang soạn trên trình duyệt này.' : 'Đang soạn. Trình duyệt giữ lại phần chưa lưu.'
              : 'Bản đang soạn cũ thuộc một phiên bản khác của hồ sơ.'}</p>
            {draftProblem && <p role="alert" className={styles.fieldError}>{draftProblem}</p>}
          </div>
          <button type="button" className={styles.secondary} disabled={uploading} onClick={() => setDiscardOpen(true)}>Bỏ bản đang soạn</button>
        </div>
      )}
      <Modal open={discardOpen} title="Bỏ bản đang soạn?" onClose={() => setDiscardOpen(false)}>
        <div className={`${styles.padded} ${styles.stack}`}>
          <p>Phần nhập chưa lưu trên trình duyệt này sẽ bị xóa. Trình biên soạn sẽ trở về nội dung đã lưu gần nhất.</p>
          <div className={styles.dialogActions}>
            <button type="button" className={styles.secondary} onClick={() => setDiscardOpen(false)}>Tiếp tục soạn</button>
            <button type="button" className={styles.secondary} data-tone="danger" onClick={discard}>Bỏ bản đang soạn</button>
          </div>
        </div>
      </Modal>

      <form data-office-form key={formVersion} ref={formRef} className={styles.editorColumns} onSubmit={(event) => event.preventDefault()}>
        {/* CỘT TRÁI: TRÌNH BIÊN SOẠN */}
        <div className={styles.stack}>
          <Section title="Thông tin cơ bản">
            <div className={`${styles.padded} ${styles.form}`}>
              <Field label={`Tiêu đề ${CONTENT_LABELS[kind].toLowerCase()}`}>
                <input
                  name="title"
                  value={title}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="Nhập tiêu đề"
                  required
                />
              </Field>

              {kind !== 'news' && account.area === 'pt_tgpt' && (
                <Field label="HSVPoint" support={kind === 'event' ? 'Sự kiện và chương trình cộng điểm một lần khi điểm danh thành công.' : 'Cộng một lần khi có kết quả đạt.'}>
                  <input name="hsvPoints" inputMode="numeric" required pattern="[0-9]+" value={hsvPoints}
                    onChange={event => updateField('hsvPoints', event.target.value)} />
                </Field>
              )}

              {kind === 'news' && (
                <>
                  <div className={styles.formGrid}>
                    <Field label="Chuyên mục">
                      <select
                        value={newsCategory}
                        onChange={(e) => updateField('newsCategory', e.target.value as NonNullable<Content['newsCategory']>)}
                      >
                        <option value="TIN_HOAT_DONG">Tin hoạt động</option>
                        <option value="SINH_VIEN_5_TOT">Phong trào Sinh viên 5 tốt</option>
                        <option value="TUYEN_TRUYEN">Tuyên truyền</option>
                        <option value="THONG_BAO">Thông báo</option>
                      </select>
                    </Field>
                    <Field label="Cấp bản tin">
                      <select
                        value={newsLevel}
                        onChange={(e) => updateField('newsLevel', e.target.value as NonNullable<Content['newsLevel']>)}
                      >
                        <option value="CAP_TRUONG">Tin tức cấp trường</option>
                        <option value="CO_SO_HOI">Tin cơ sở Hội</option>
                      </select>
                    </Field>
                  </div>
                  <div className={styles.formGrid}>
                    <Field label="Ngày dự kiến đăng" required support={<small className={styles.hint}>Bắt buộc khi gửi duyệt</small>}>
                      <input type="date" name="date" value={date} onChange={(e) => updateField('date', e.target.value)} />
                    </Field>
                    <Field label="Đường dẫn ảnh bìa">
                      <input
                        disabled={coverUploading}
                        value={hasUploadedCover ? '' : imageUrl}
                        onChange={(e) => { updateField('imageUrl', e.target.value); setCoverError(''); }}
                        placeholder={hasUploadedCover ? 'Đã chọn ảnh từ máy' : 'https://…'}
                      />
                    </Field>
                  </div>
                  <Field label="Tải ảnh bìa từ máy" support={<>
                    <small className={styles.hint} id="editor-cover-hint">JPG, PNG hoặc WebP, tối đa {MAX_UPLOAD_MB} MB.</small>
                    {coverUploading && <small role="status" className={styles.hint}>Đang lưu ảnh bìa vào trình duyệt…</small>}
                    {coverError && <small role="alert" id="editor-cover-error" className={styles.fieldError}>{coverError}</small>}
                  </>}>
                    <input
                      type="file"
                      name="coverFile"
                      disabled={coverUploading}
                      accept=".png,.jpg,.jpeg,.webp"
                      aria-invalid={Boolean(coverError) || undefined}
                      aria-describedby={coverError ? 'editor-cover-hint editor-cover-error' : 'editor-cover-hint'}
                      onChange={async (event) => {
                        const input = event.currentTarget;
                        const file = input.files?.[0];
                        if (!file) return;
                        setCoverError('');
                        setCoverUploading(true);
                        try {
                          const image = await readImageAttachment(file);
                          if (input.isConnected && input.files?.[0] === file) updateField('imageUrl', image.url);
                        } catch (error) {
                          if (!input.isConnected || input.files?.[0] !== file) return;
                          input.value = '';
                          setCoverError(error instanceof Error ? error.message : 'Chưa tải được ảnh bìa.');
                        } finally {
                          setCoverUploading(false);
                        }
                      }}
                    />
                  </Field>
                  {hasUploadedCover && (
                    <div><button type="button" className={styles.inlineLink} disabled={coverUploading} onClick={() => {
                      updateField('imageUrl', '');
                      const picker = formRef.current?.elements.namedItem('coverFile');
                      if (picker instanceof HTMLInputElement) picker.value = '';
                    }}>Bỏ ảnh bìa đã tải</button></div>
                  )}
                  <Field label="Tóm tắt ngắn (hiển thị trên thẻ tin tức)">
                    <textarea
                      rows={2}
                      value={summary}
                      onChange={(e) => updateField('summary', e.target.value)}
                      placeholder="1–2 câu giới thiệu nội dung trọng tâm của bài viết…"
                    />
                  </Field>
                  <Field label="Trích dẫn nổi bật">
                    <input
                      value={leadQuote}
                      onChange={(e) => updateField('leadQuote', e.target.value)}
                      placeholder="Câu nhấn mạnh hiển thị đầu bài viết (tùy chọn)"
                    />
                  </Field>
                </>
              )}

              {kind === 'event' && (
                <>
                  <div className={styles.formGrid}>
                    <Field label="Ngày bắt đầu">
                      <input type="date" required value={date} onChange={(e) => updateField('date', e.target.value)} />
                    </Field>
                    <Field label="Ngày kết thúc">
                      <input type="date" required min={date || undefined} value={end} name="end" onChange={(e) => updateField('end', e.target.value)} />
                    </Field>
                  </div>
                  <div className={styles.formGrid}>
                    <Field label="Hạn đăng ký" support="Giờ Việt Nam. Mặc định 00:00 ngày bắt đầu.">
                      <input type="datetime-local" name="registrationDeadline" disabled={account.area !== 'pt_tgpt'}
                        max={date ? eventTimes({date, timeSlot}).startTime.slice(0,16) : undefined}
                        value={registrationDeadline || (date ? date + 'T00:00' : '')}
                        onChange={e => updateField('registrationDeadline', e.target.value)} />
                    </Field>
                    <Field label="Địa điểm tổ chức">
                      <input required name="location" value={location} onChange={(e) => updateField('location', e.target.value)} />
                    </Field>
                    <Field label="Khu vực">
                      <select
                        value={locationArea}
                        onChange={(e) => updateField('locationArea', e.target.value as 'EIU' | 'HCM' | 'OTHER')}
                      >
                        <option value="EIU">EIU</option>
                        <option value="HCM">Thành phố Hồ Chí Minh</option>
                        <option value="OTHER">Khác</option>
                      </select>
                    </Field>
                  </div>
                  <div className={styles.formGrid}>
                    <Field label="Khung giờ">
                      <select
                        value={timeSlot}
                        onChange={(e) =>
                          updateField('timeSlot', e.target.value as 'MORNING' | 'AFTERNOON' | 'EVENING' | 'MULTI_DAY')
                        }
                      >
                        <option value="MORNING">Sáng (7h30 – 11h30)</option>
                        <option value="AFTERNOON">Chiều (12h30 – 16h30)</option>
                        <option value="EVENING">Tối (16h30 – 20h30)</option>
                        <option value="MULTI_DAY">Nhiều ngày</option>
                      </select>
                    </Field>
                    <Field label="Chỉ tiêu sinh viên">
                      <input
                        type="number"
                        min={1}
                        max={5000}
                        required
                        value={capacity}
                        onChange={(e) => updateField('capacity', Number(e.target.value))}
                      />
                    </Field>
                  </div>
                  <div className={styles.formGrid}>
                    <Field label="Tiêu chuẩn SV5T">
                      <select
                        value={sv5tCriterion}
                        onChange={(e) => updateField('sv5tCriterion', e.target.value as (typeof SV5T_TARGETS)[number])}
                      >
                        {SV5T_TARGETS.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Số ngày tình nguyện">
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={10}
                        required
                        value={volunteerDays}
                        onChange={(e) => updateField('volunteerDays', e.target.value === '' ? '' : Number(e.target.value))}
                      />
                    </Field>
                    {Number(volunteerDays) > 0 && (
                      <Field label="Số hoặc mã căn cứ xác nhận ngày tình nguyện" required support={<small className={styles.hint}>Bắt buộc khi gửi duyệt</small>}>
                        <input name="volunteerApproval" value={volunteerApproval} onChange={(e) => updateField('volunteerApproval', e.target.value)} />
                      </Field>
                    )}
                  </div>
                  <label className={styles.checks}>
                    <input
                      type="checkbox"
                      checked={hasTrainingPoints}
                      onChange={(e) => updateField('hasTrainingPoints', e.target.checked)}
                    />
                    <span>Cộng 1 điểm rèn luyện khi hoàn thành</span>
                  </label>
                </>
              )}

              {kind === 'contest' && (
                <>
                  <div className={styles.formGrid}>
                    <Field label="Chủ đề cuộc thi">
                      <select
                        value={topic}
                        onChange={(e) => updateField('topic', e.target.value as ContestTopicCategory)}
                      >
                        {CONTEST_TOPICS.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Tiêu chuẩn SV5T">
                      <select
                        value={sv5tCriterion}
                        onChange={(e) => updateField('sv5tCriterion', e.target.value as (typeof SV5T_TARGETS)[number])}
                      >
                        {SV5T_TARGETS.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <div className={styles.formGrid}>
                    <Field label="Ngày mở thi">
                      <input type="date" required value={date} onChange={(e) => updateField('date', e.target.value)} />
                    </Field>
                    <Field label="Ngày đóng thi">
                      <input type="date" required min={date || undefined} value={end} name="end" onChange={(e) => updateField('end', e.target.value)} />
                    </Field>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <Field label="Thời lượng (phút)">
                      <input
                        type="number"
                        min={5}
                        max={180}
                        required
                        value={durationMinutes}
                        onChange={(e) => updateField('durationMinutes', Number(e.target.value))}
                      />
                    </Field>
                    <Field label="Điểm đạt (%)">
                      <input
                        type="number"
                        min={10}
                        max={100}
                        required
                        value={passScore}
                        onChange={(e) => updateField('passScore', Number(e.target.value))}
                      />
                    </Field>
                    <Field label="Lượt thi tối đa">
                      <input
                        type="number"
                        min={1}
                        max={10}
                        required
                        value={maxAttempts}
                        onChange={(e) => updateField('maxAttempts', Number(e.target.value))}
                      />
                    </Field>
                  </div>
                  <div className="flex flex-wrap gap-5">
                    <label className={styles.checks}>
                      <input
                        type="checkbox"
                        checked={shuffleQuestions}
                        onChange={(e) => updateField('shuffleQuestions', e.target.checked)}
                      />
                      <span>Xáo trộn thứ tự câu hỏi</span>
                    </label>
                  </div>
                </>
              )}

              <div className={styles.field}>
                <span>{kind === 'news' ? 'Nội dung bài viết' : 'Mô tả thể lệ và nội dung'}</span>
                <WysiwygModuleEditor
                  blocks={blocks}
                  onBlocksChange={(value) => updateField('blocks', value)}
                  html={html}
                  onHtmlChange={(value) => updateField('html', value)}
                  mode={editorMode}
                  onModeChange={(value) => updateField('editorMode', value)}
                  onUploadingChange={setBodyUploading}
                />
              </div>


            </div>
          </Section>

          {kind === 'contest' && (
            <Section
              title="Ngân hàng câu hỏi cuộc thi"
              side={
                <span className={styles.hint}><span className="eiu-serif-number">{questions.length} câu hỏi</span></span>
              }
            >
              <div className={`${styles.padded} ${styles.stack}`}>
                <div className="flex flex-wrap gap-2">
                  {(Object.entries(QUESTION_TYPE_LABELS) as Array<[ContestQuestionType, string]>).map(
                    ([qType, label]) => (
                      <button
                        key={qType}
                        type="button"
                        className={styles.secondary}
                        onClick={(event) => addQuestion(qType, event.detail > 0)}
                      >
                        <Plus size={14} aria-hidden="true" />
                        {label}
                      </button>
                    )
                  )}
                </div>

                {checkQuestions && (!questions.length || questionIssues.length > 0) && (
                <div id="editor-question-issues" tabIndex={-1} className={styles.stack}>
                  <p className={styles.fieldError} role="alert">{questions.length ? 'Kiểm tra các câu hỏi sau trước khi gửi duyệt.' : 'Thêm ít nhất một câu hỏi có nội dung.'}</p>
                  {questionIssues.length > 0 && <ul className="list-disc ps-5">
                    {questionIssues.map(({ index, field, message }) => {
                      const target = `editor-question-${index}-${field}`;
                      return <li key={target}><a className={styles.inlineLink} href={`#${target}`}
                        onClick={(event) => { event.preventDefault(); document.getElementById(target)?.focus(); }}>{message}</a></li>;
                    })}
                  </ul>}
                </div>)}
                {questions.map((q, qIdx) => {
                  const issue = (field: 'prompt' | 'options' | 'correct') => questionIssues.find((row) => row.index === qIdx && row.field === field)?.message;
                  const promptError = issue('prompt');
                  const optionError = issue('options');
                  const correctError = issue('correct');
                  return <div key={q.id} className={styles.wysiwygBlockCard}
                    data-question-motion={addedQuestion === q.id ? 'pointer' : undefined}>
                    <div className={styles.wysiwygBlockHead}>
                      <span className={styles.wysiwygBlockLabel}>
                        Câu {qIdx + 1} · {QUESTION_TYPE_LABELS[q.type]}
                      </span>
                      <button
                        type="button"
                        className={styles.kanbanMiniDanger}
                        aria-label={`Xóa câu hỏi ${qIdx + 1}`}
                        disabled={questions.length <= 1}
                        onClick={() => updateField('questions', (prev) => prev.filter((item) => item.id !== q.id))}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                    <Field label={`Nội dung câu hỏi ${qIdx + 1}`} required
                      support={promptError && <p id={`editor-question-${qIdx}-prompt-error`} className={styles.fieldError}>{promptError}</p>}>
                    <input
                      id={`editor-question-${qIdx}-prompt`}
                      aria-invalid={Boolean(promptError) || undefined}
                      aria-describedby={promptError ? `editor-question-${qIdx}-prompt-error` : undefined}
                      value={q.prompt}
                      onChange={(e) =>
                        updateField('questions', (prev) =>
                          prev.map((item) => (item.id === q.id ? { ...item, prompt: e.target.value } : item))
                        )
                      }
                      placeholder="Nhập nội dung câu hỏi…"
                      className="w-full border border-slate-300 rounded px-3 py-2 text-sm font-semibold"
                    />
                    </Field>
                    {q.type === 'essay' ? (
                      <textarea
                        rows={2}
                        value={q.essayGuideline || ''}
                        onChange={(e) =>
                          updateField('questions', (prev) =>
                            prev.map((item) =>
                              item.id === q.id ? { ...item, essayGuideline: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Gợi ý đáp án / Tiêu chí chấm tự luận…"
                        className="w-full border border-slate-300 rounded px-3 py-2 text-xs"
                      />
                    ) : (
                      <fieldset className={`${styles.stack} ${correctError ? styles.fieldGroupError : ''}`}>
                        <legend>Phương án và đáp án đúng<RequiredMark /></legend>
                        {q.options.map((opt, optIdx) => {
                          const checked = q.correctIndexes.includes(optIdx);
                          return (
                            <div key={optIdx} className="flex items-center gap-2">
                              <input
                                type={q.type === 'multiple' ? 'checkbox' : 'radio'}
                                name={`correct-${q.id}`}
                                checked={checked}
                                id={optIdx === 0 ? `editor-question-${qIdx}-correct` : undefined}
                                aria-invalid={Boolean(correctError) || undefined}
                                aria-describedby={correctError ? `editor-question-${qIdx}-correct-error` : undefined}
                                aria-label={`Đáp án đúng câu ${qIdx + 1} phương án ${optIdx + 1}`}
                                onChange={() =>
                                  updateField('questions', (prev) =>
                                    prev.map((item) => {
                                      if (item.id !== q.id) return item;
                                      if (item.type === 'multiple') {
                                        const exists = item.correctIndexes.includes(optIdx);
                                        return {
                                          ...item,
                                          correctIndexes: exists
                                            ? item.correctIndexes.filter((x) => x !== optIdx)
                                            : [...item.correctIndexes, optIdx],
                                        };
                                      }
                                      return { ...item, correctIndexes: [optIdx] };
                                    })
                                  )
                                }
                              />
                              <input
                                id={optIdx === 0 ? `editor-question-${qIdx}-options` : undefined}
                                aria-label={`Phương án ${optIdx + 1} câu ${qIdx + 1}`}
                                aria-invalid={Boolean(optionError) || undefined}
                                aria-describedby={optionError ? `editor-question-${qIdx}-options-error` : undefined}
                                value={opt}
                                readOnly={q.type === 'boolean'}
                                onChange={(e) =>
                                  updateField('questions', (prev) =>
                                    prev.map((item) =>
                                      item.id === q.id
                                        ? {
                                            ...item,
                                            options: item.options.map((o, i) =>
                                              i === optIdx ? e.target.value : o
                                            ),
                                          }
                                        : item
                                    )
                                  )
                                }
                                placeholder={`Phương án ${optIdx + 1}`}
                                className="flex-1 border border-slate-300 rounded px-2.5 py-1.5 text-sm"
                              />
                            </div>
                          );
                        })}
                        {q.type !== 'boolean' && q.options.length < 5 && (
                          <button
                            type="button"
                            className={`${styles.inlineLink} text-xs`}
                            onClick={() =>
                              updateField('questions', (prev) =>
                                prev.map((item) =>
                                  item.id === q.id ? { ...item, options: [...item.options, ''] } : item
                                )
                              )
                            }
                          >
                            + Thêm phương án
                          </button>
                        )}
                        {optionError && <p id={`editor-question-${qIdx}-options-error`} className={styles.fieldError}>{optionError}</p>}
                        {correctError && <p id={`editor-question-${qIdx}-correct-error`} className={styles.fieldError}>{correctError}</p>}
                      </fieldset>
                    )}
                  </div>;
                })}
              </div>
            </Section>
          )}
        </div>

        {/* CỘT PHẢI: XEM TRƯỚC TRỰC TIẾP GIỐNG CỔNG THÔNG TIN */}
        <Section title="Xem trước trên Cổng thông tin" id="editor-preview" className={styles.anchorPanel}>
          <div className={styles.padded}>
            <div className="border border-slate-200 bg-white">
              <div className={`${styles.previewHero} eiu-arch-pattern`}>
                <div>
                  <span className={styles.previewTag}>
                    {kind === 'news'
                      ? newsCategory === 'SINH_VIEN_5_TOT'
                        ? 'Sinh viên 5 tốt'
                        : 'Tin tức sinh viên'
                      : kind === 'event'
                        ? `Sự kiện · ${sv5tCriterion}`
                        : `Cuộc thi · ${topic}`}
                  </span>
                  <div className="text-xs text-[var(--eiu-sand)] mt-1">
                    <span className="eiu-serif-date">
                      {dayLabel(date)}
                      {end && (kind === 'event' || kind === 'contest') ? ` – ${dayLabel(end)}` : ''}
                    </span>
                  </div>
                </div>
                <Image src="/images/hsv-logo.png" width={30} height={30} alt="HSV EIU" />
              </div>

              {imageUrl && (
                <div className="bg-[var(--eiu-navy-deep)] border-b border-slate-200 max-h-56 overflow-hidden">
                  <UploadImage src={imageUrl} alt={title || 'Ảnh minh họa'} className="w-full h-48 object-cover" />
                </div>
              )}

              <div className="p-4 space-y-3">
                <h3 className="font-eiu-display font-extrabold text-lg text-[var(--eiu-navy-primary)] leading-snug text-balance">
                  {title || `Tiêu đề ${CONTENT_LABELS[kind].toLowerCase()} sẽ hiển thị tại đây`}
                </h3>

                {kind !== 'news' && /^\d+$/.test(hsvPoints) && Number(hsvPoints) > 0 && <strong>+{Number(hsvPoints)} HSVPoint</strong>}
                {kind === 'news' && summary && (
                  <p className="text-sm font-medium text-slate-700 leading-relaxed">{summary}</p>
                )}

                {kind === 'news' && leadQuote && (
                  <blockquote className="bg-[var(--eiu-sand-menu)]/40 p-3 font-eiu-serif italic text-[var(--eiu-navy-deep)]">
                    “{leadQuote}”
                  </blockquote>
                )}

                {kind === 'event' && (
                  <div className="grid gap-1.5 text-xs text-slate-600 border-y border-slate-100 py-2.5">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={14} className="text-[var(--eiu-gold-contrast)]" aria-hidden="true" />
                      {location || 'EIU'} ({locationArea})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar size={14} className="text-[var(--eiu-gold-contrast)]" aria-hidden="true" />
                      <span>
                        Chỉ tiêu: <strong className="eiu-serif-number">{capacity}</strong>
                        {Number(volunteerDays) > 0 && <strong className="eiu-serif-number"> · +{volunteerDays} ngày TN</strong>}
                        {hasTrainingPoints ? ' · +1 ĐRL' : ''}
                      </span>
                    </span>
                  </div>
                )}

                {kind === 'contest' && (
                  <div className="flex flex-wrap gap-3 text-xs text-slate-600 border-y border-slate-100 py-2.5">
                    <span className="inline-flex items-center gap-1">
                      <Clock size={14} className="text-[var(--eiu-gold-contrast)]" aria-hidden="true" />
                      <span className="eiu-serif-date">{durationMinutes} phút</span>
                    </span>
                    <span className="eiu-serif-number">{questions.length} câu hỏi</span>
                    <span className="eiu-serif-number">Đạt: {passScore}%</span>
                  </div>
                )}

                <RichContent blocks={blocks} html={editorMode === 'advanced' ? html : undefined} />
              </div>
            </div>
          </div>
        </Section>
      </form>
    </main>
  );
}

function isEditableContent(account: Account, item: Content, kind: ContentKind) {
  return item.kind === kind && canOperate(account, CONTENT_AREA[item.kind]) && ['draft', 'returned'].includes(item.status);
}

export function WorkspaceEditor() {
  const account = useOfficeAccount();
  const state = useOperations();
  const ready = usePreviewEntry();
  const search = useSearchParams();
  const router = useRouter();
  if (previewEnabled && !ready) return <AppLoading type="office" />;
  if (!account) return <LoginRedirect type="office" />;

  const kindParam = (search.get('kind') || 'news') as ContentKind;
  const kind: 'news' | 'event' | 'contest' =
    kindParam === 'event' || kindParam === 'contest' ? kindParam : 'news';
  const editId = search.get('id') || '';
  const existing = editId ? state.content.find((item) => item.id === editId) : undefined;
  const editorKey = `${account.id}:${kind}:${editId}`;

  return (
    <OfficeApp>
      <AppHeader
        type="office"
        account={account.name}
        onLogout={() => {
          signOutOffice();
          router.replace('/workspace');
        }}
      />
      {!canOperate(account, CONTENT_AREA[kind]) || (editId && (!existing || !isEditableContent(account, existing, kind))) ? (
        <main id="main-content" className={styles.editorMain}>
          <Section title="Nội dung chưa mở để chỉnh sửa">
            <Empty>Quay lại danh sách và mở một bản thảo hoặc nội dung cần bổ sung.</Empty>
          </Section>
        </main>
      ) : (
        <EditorInner key={editorKey} account={account} kind={kind} existing={existing} />
      )}
      <AppFooter />
    </OfficeApp>
  );
}
