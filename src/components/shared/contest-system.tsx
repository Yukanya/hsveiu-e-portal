'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import Link from 'next/link';
import { useMember } from '@/lib/operations/store';
import type { Member } from '@/lib/operations/model';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import type { GradedQuizFeedback, OnlineContestItem } from '@/types';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  ListChecks,
  Play,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Timer,
  X,
} from 'lucide-react';

import { ATTEMPTS, QUIZ_CHANGE, beginQuiz, finishQuiz, loadContestDraft, saveDraft, lastScore, type ContestAttemptRecord, type QuizDraft } from '@/lib/operations/quiz';
import { ContestEvidence } from '@/components/operations/contest-evidence';
import { pageId, useExamExit } from '@/components/operations/exam-session';
export type { ContestAttemptRecord } from '@/lib/operations/quiz';

function subscribeContest(callback: () => void) {
  window.addEventListener(QUIZ_CHANGE, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(QUIZ_CHANGE, callback);
    window.removeEventListener('storage', callback);
  };
}

export function hasContestDraft(memberId: string, contestId: string) {
  try { return Boolean(loadContestDraft(memberId, contestId)); } catch { return false; }
}

function getContestAttemptsSnapshot(): string {
  try {
    return window.localStorage.getItem(ATTEMPTS) || '';
  } catch {
    return '';
  }
}

function getServerContestAttemptsSnapshot(): string {
  return '';
}

export function useContestAttempts() {
  const member = useMember();
  const rawMap = useSyncExternalStore(
    subscribeContest,
    getContestAttemptsSnapshot,
    getServerContestAttemptsSnapshot
  );

  const memberId = member?.id;
  const attempts = useMemo<Record<string, ContestAttemptRecord>>(() => {
    if (!rawMap || !memberId) return {};
    try {
      return (JSON.parse(rawMap) as Record<string, Record<string, ContestAttemptRecord>>)[memberId] || {};
    } catch {
      return {};
    }
  }, [rawMap, memberId]);

  return { attempts };
}

export function formatContestTimeRange(
  startIso?: string | null,
  endIso?: string | null
): string {
  if (!startIso || !endIso) return 'Thời gian đang cập nhật';
  const s = new Date(startIso);
  const e = new Date(endIso);
  if (isNaN(s.getTime()) || isNaN(e.getTime()))
    return 'Thời gian đang cập nhật';
  const pad = (n: number) => String(n).padStart(2, '0');
  const startStr = `${pad(s.getDate())}/${pad(s.getMonth() + 1)}`;
  const endStr = `${pad(e.getDate())}/${pad(e.getMonth() + 1)}/${e.getFullYear()}`;
  const endTimeStr = `${pad(e.getHours())}:${pad(e.getMinutes())}`;
  return `${startStr} – ${endStr} (đến ${endTimeStr})`;
}

export interface ContestCardMeta {
  deadline: string;
  label: string;
  rawTag: OnlineContestItem['statusTag'];
  bgClass: string;
  isOpen: boolean;
  ctaText: string;
}

export function getContestCardMeta(
  c: OnlineContestItem,
  nowMs: number | null = typeof window !== 'undefined' ? Date.now() : null
): ContestCardMeta {
  const e = c.endTime ? new Date(c.endTime) : null;
  const s = c.startTime ? new Date(c.startTime) : null;
  const hasValidEnd = Boolean(e && !isNaN(e.getTime()));
  const hasValidStart = Boolean(s && !isNaN(s.getTime()));
  const pad = (n: number) => String(n).padStart(2, '0');
  const endDateFormatted = hasValidEnd
    ? `${pad((e as Date).getHours())}:${pad((e as Date).getMinutes())} ${pad(
        (e as Date).getDate()
      )}/${pad((e as Date).getMonth() + 1)}/${(e as Date).getFullYear()}`
    : 'Đang cập nhật';
  const startDateFormatted = hasValidStart
    ? `${pad((s as Date).getDate())}/${pad((s as Date).getMonth() + 1)}/${(
        s as Date
      ).getFullYear()}`
    : 'Đang cập nhật';

  let effectiveTag = c.statusTag;
  if (nowMs !== null && hasValidEnd && nowMs > (e as Date).getTime()) {
    effectiveTag = 'Đã kết thúc';
  } else if (
    (effectiveTag === 'Đang mở đăng ký' ||
      effectiveTag === 'Còn 5 ngày' ||
      effectiveTag === 'Còn 2 ngày') &&
    c.maxParticipants > 0 &&
    c.participantsCount >= c.maxParticipants
  ) {
    effectiveTag = 'Đã đóng đăng ký';
  }

  switch (effectiveTag) {
    case 'Chưa mở đăng ký':
      return {
        deadline: `Mở thi: ${startDateFormatted}`,
        label: 'Chưa mở thi',
        rawTag: c.statusTag,
        bgClass: 'bg-slate-600 text-white',
        isOpen: false,
        ctaText: 'CHƯA MỞ THI',
      };
    case 'Đang mở đăng ký':
      return {
        deadline: endDateFormatted,
        label: 'Đang mở thi',
        rawTag: c.statusTag,
        bgClass: 'bg-[#51803A] text-white',
        isOpen: true,
        ctaText: 'THAM GIA THI NGAY',
      };
    case 'Còn 5 ngày':
      return {
        deadline: endDateFormatted,
        label: 'Còn 5 ngày',
        rawTag: c.statusTag,
        bgClass: 'bg-[#FCB900] text-[#02294E]',
        isOpen: true,
        ctaText: 'THAM GIA THI NGAY',
      };
    case 'Còn 2 ngày':
      return {
        deadline: endDateFormatted,
        label: 'Còn 2 ngày',
        rawTag: c.statusTag,
        bgClass: 'bg-[#C10230] text-white',
        isOpen: true,
        ctaText: 'THAM GIA THI NGAY',
      };
    case 'Đã đóng đăng ký':
      return {
        deadline: endDateFormatted,
        label: 'Đã đóng bài thi',
        rawTag: c.statusTag,
        bgClass: 'bg-[#EEB31D] text-[#02294E]',
        isOpen: false,
        ctaText: 'ĐÃ ĐÓNG BÀI THI',
      };
    case 'Đang diễn ra':
      return {
        deadline: endDateFormatted,
        label: 'Đang diễn ra',
        rawTag: c.statusTag,
        bgClass: 'bg-[#0054A6] text-white',
        isOpen: true,
        ctaText: 'THAM GIA THI NGAY',
      };
    case 'Đã kết thúc':
    default:
      return {
        deadline: `Hoàn tất: ${
          hasValidEnd
            ? `${pad((e as Date).getDate())}/${pad(
                (e as Date).getMonth() + 1
              )}/${(e as Date).getFullYear()}`
            : 'Đang cập nhật'
        }`,
        label: 'Đã kết thúc',
        rawTag: c.statusTag,
        bgClass: 'bg-slate-700 text-slate-100',
        isOpen: false,
        ctaText: 'NHẬN GCN',
      };
  }
}

const subscribeEmpty = () => () => {};

export function ContestCard({
  contest,
  attempt,
  onOpenModal,
}: {
  contest: OnlineContestItem;
  attempt?: ContestAttemptRecord;
  onOpenModal: (c: OnlineContestItem) => void;
}) {
  const mounted = useSyncExternalStore(subscribeEmpty, () => true, () => false);
  const meta = getContestCardMeta(contest, mounted ? undefined : null);
  const maxParticipants = Number(contest.maxParticipants) || 1;
  const participantsCount =
    Number(contest.participantsCount) + (attempt ? 1 : 0);
  const fillPct = Math.min(
    100,
    Math.max(0, Math.round((participantsCount / maxParticipants) * 100))
  );

  return (
    <article className="bg-white border border-slate-200/90 hover:border-[#133F68] focus-within:border-[#133F68] hover:-translate-y-1 hover:shadow-md transition-all duration-300 ease-out flex flex-col justify-between group motion-reduce:hover:translate-y-0">
      {/* Header Thẻ Cuộc thi: Chiều cao h-36 đồng bộ /su-kien, tag thu nhỏ 75%, toàn vùng bấm được */}
      <div
        onClick={() => onOpenModal(contest)}
        className="h-36 bg-[#02294E] eiu-arch-pattern text-white p-5 flex flex-col justify-between relative overflow-hidden cursor-pointer select-none transition-all duration-200 hover:brightness-110"
      >
        <div className="flex items-start justify-between gap-2 relative z-10 w-full pointer-events-none">
          {/* Tag trạng thái bên trái (07 Tag chuẩn, thu nhỏ 75%) */}
          <div className="flex flex-col gap-1">
            <span
              className={`px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wider font-eiu-display shrink-0 shadow-2xs ${meta.bgClass}`}
            >
              {meta.label}
            </span>
          </div>

          {/* Cột 3 box bên phải (thu nhỏ 75%) */}
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[9px] font-bold px-2 py-0.5 bg-white text-[#133F68] text-right shadow-2xs">
              <span className="eiu-serif-text">Tiêu chuẩn: {contest.sv5tCriterion}</span>
            </span>
            <span className="text-[9px] font-bold px-2 py-0.5 bg-[#FCB900] text-[#02294E] text-right shadow-2xs">
              <span className="eiu-serif-number">
                {contest.baseVolunteerDays > 0
                  ? `+${Number(contest.baseVolunteerDays).toFixed(1)} Ngày TN`
                  : `${contest.questionCount} Câu • ${contest.durationMinutes} Phút`}
              </span>
            </span>
            {contest.hasTrainingPoints && (
              <span className="text-[9px] font-bold px-2 py-0.5 bg-[#EAE3D2] text-[#133F68] text-right shadow-2xs">
                <span className="eiu-serif-number">+{contest.trainingPoints ?? 1} ĐRL</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Thân thẻ: Tiêu đề, Quy cách thi, Thời gian font sans-serif đồng nhất & Thanh tiến độ */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <h3 className="text-[15.5px] font-bold text-[#133F68] leading-snug line-clamp-2 break-words font-eiu-display min-h-[42px]">
            <button
              type="button"
              onClick={() => onOpenModal(contest)}
              aria-label={`${contest.title} — ${
                attempt?.passed
                  ? `Đã đạt ${attempt.bestScore}%`
                  : meta.label
              }`}
              className="text-left font-bold text-[#133F68] hover:text-[#C10230] transition-colors cursor-pointer w-full leading-snug line-clamp-2 break-words font-eiu-display focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0054A6] rounded-xs"
            >
              {contest.title}
            </button>
          </h3>
          {contest.hsvPoints ? <p className="text-xs font-semibold text-[#133F68]">+{contest.hsvPoints} HSVPoint khi đạt</p> : null}

          <p className="text-xs text-slate-600 flex items-center gap-1.5 min-w-0 font-sans font-normal">
            <ListChecks className="w-3.5 h-3.5 text-[#8E6D3E] shrink-0" />
            <span className="line-clamp-1 truncate">
              {contest.questionCount} câu hỏi • {contest.durationMinutes} phút •
              Đạt ≥ {contest.passScore}%
            </span>
          </p>

          <p className="text-xs text-slate-600 flex items-center gap-1.5 min-w-0 font-sans font-normal">
            <Clock className="w-3.5 h-3.5 text-[#8E6D3E] shrink-0" />
            <span className="line-clamp-1 truncate">
              {formatContestTimeRange(contest.startTime, contest.endTime)}
            </span>
          </p>

          {/* Cây số lượng dự thi & Hạn dự thi */}
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between text-[11px] text-slate-600 font-sans tabular-nums">
              <span>
                Đã dự thi: {participantsCount}/{maxParticipants}
              </span>
              <span>{fillPct}%</span>
            </div>
            <div className="h-1.5 bg-slate-200 overflow-hidden">
              <div
                className={`h-full transition-all duration-700 ease-out ${
                  fillPct >= 100
                    ? 'bg-[#51803A]'
                    : fillPct >= 85
                    ? 'bg-[#EEB31D]'
                    : 'bg-[#0054A6]'
                }`}
                style={{ width: `${fillPct}%` }}
              />
            </div>
            <div className="flex justify-end pt-0.5">
              <span className="text-[11px] text-slate-500 font-sans font-normal">
                Hạn dự thi: {meta.deadline}
              </span>
            </div>
          </div>
        </div>

        {/* Chân thẻ: CTA đồng bộ trạng thái (1 điểm dừng Tab tại tiêu đề thẻ) */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
          <button
            type="button"
            tabIndex={-1}
            onClick={() => onOpenModal(contest)}
            className={`inline-flex items-center gap-1 font-bold uppercase font-eiu-display focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0054A6] rounded-xs group/link min-h-[36px] cursor-pointer ${
              attempt?.passed
                ? 'text-[#51803A]'
                : meta.isOpen
                ? 'text-[#0054A6] hover:text-[#C10230]'
                : meta.label === 'Đã kết thúc'
                ? 'text-[#133F68] hover:text-[#C10230]'
                : 'text-slate-600 hover:text-[#133F68]'
            }`}
          >
            <ChevronRight className="w-3.5 h-3.5 transition-transform duration-200 ease-out group-hover/link:translate-x-0.5 motion-reduce:transition-none" />
            <span>
              {attempt?.passed
                ? `✓ ĐÃ ĐẠT (${attempt.bestScore}%)`
                : attempt
                ? `LÀM LẠI (${attempt.bestScore}%)`
                : meta.isOpen
                ? 'THAM GIA THI NGAY'
                : meta.label === 'Đã kết thúc'
                ? 'NHẬN GCN'
                : meta.ctaText}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}

type ModalStep = 'intro' | 'exam' | 'pending' | 'result';
type ExamConfirmMode = 'back' | 'submit' | null;

export function ContestExamModal({
  contest,
  withdrawn = false,
  attempt,
  onClose,
}: {
  contest: OnlineContestItem | null;
  withdrawn?: boolean;
  attempt?: ContestAttemptRecord;
  onClose: () => void;
}) {
  const member = useMember();
  if (!contest || !member) return null;

  return (
    <ContestExamModalInner
      key={`${member.id}:${contest.id}`}
      member={member}
      contest={contest}
      withdrawn={withdrawn}
      attempt={attempt}
      onClose={onClose}
    />
  );
}

function ContestExamModalInner({
  member,
  contest,
  withdrawn,
  attempt,
  onClose,
}: {
  member: Member;
  contest: OnlineContestItem;
  withdrawn: boolean;
  attempt?: ContestAttemptRecord;
  onClose: () => void;
}) {
  const meta = getContestCardMeta(contest);
  const initialShowStoredResult = Boolean(attempt && (!meta.isOpen || withdrawn));

  const [step, setStep] = useState<ModalStep>(initialShowStoredResult ? 'result' : 'intro');
  const [draft, setDraft] = useState<QuizDraft | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [problem, setProblem] = useState('');
  const inFlight = useRef(false);
  const hasSavedDraft = !draft && hasContestDraft(member.id, contest.id);
  const [latestResult, setLatestResult] = useState<ContestAttemptRecord | null>(
    () => attempt || null
  );
  const [confirmMode, setConfirmMode] = useState<ExamConfirmMode>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const modalDialogRef = useRef<HTMLDivElement>(null);
  const confirmDialogRef = useRef<HTMLDivElement>(null);

  const handleSubmitExam = useCallback(async (nextStep: ModalStep = 'result') => {
    if (!draft || inFlight.current) return;
    inFlight.current = true;
    setIsSubmitting(true);
    setConfirmMode(null);
    setProblem('');
    setStep('pending');
    try {
      const record = await finishQuiz(member.id, contest.id, draft);
      setLatestResult(record);
      setDraft(null);
      setStep(nextStep);
    } catch {
      setProblem('Chờ nộp · Kiểm tra kết nối và dung lượng trình duyệt rồi thử lại.');
    } finally {
      inFlight.current = false;
      setIsSubmitting(false);
    }
  }, [draft, member.id, contest.id]);

  useExamExit(step === 'exam', () => void handleSubmitExam());
  useEffect(() => {
    if (!draft || step !== 'exam') return;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((draft.endsAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (!left) void handleSubmitExam();
    }, 500);
    return () => clearInterval(timer);
  }, [step, draft, handleSubmitExam]);
  useEffect(() => {
    if (step !== 'pending') return;
    const retry = () => void handleSubmitExam();
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [step, handleSubmitExam]);

  function choose(question: string, option: number, now: number) {
    if (!draft || inFlight.current || step !== 'exam') return;
    if (now >= draft.endsAt) { void handleSubmitExam(); return; }
    try {
      const current = loadContestDraft(member.id, contest.id);
      if (!current || current.pending || current.attemptId !== draft.attemptId) throw new Error();
      const next = { ...draft, answers: { ...answers, [question]: option } };
      saveDraft(member.id, contest.id, next);
      setAnswers(next.answers);
      setDraft(next);
      setProblem('');
    } catch { setProblem('Không lưu được lựa chọn. Vui lòng kiểm tra dung lượng trình duyệt.'); }
  }

  const handleDialogEscape = useCallback(() => {
    if (step === 'exam') {
      setConfirmMode('back');
    } else {
      onClose();
    }
  }, [step, onClose]);

  const handleConfirmEscape = useCallback(() => {
    setConfirmMode(null);
  }, []);

  const canOpen = !withdrawn || step === 'exam' || step === 'pending' || Boolean(latestResult || hasSavedDraft);
  useFocusTrap(canOpen, modalDialogRef, handleDialogEscape);
  useFocusTrap(Boolean(confirmMode), confirmDialogRef, handleConfirmEscape);

  const attemptsUsed = attempt?.attemptsUsed ?? 0;
  const canRetake =
    !withdrawn && meta.isOpen && attemptsUsed < contest.maxAttempts;

  const startExam = async () => {
    if (!canRetake || inFlight.current) return;
    try {
      const next = await beginQuiz(member.id, contest.id, contest.durationMinutes, contest.maxAttempts, pageId);
      setProblem('');
      setDraft(next);
      setAnswers({});
      setSecondsLeft(contest.durationMinutes * 60);
      setStep('exam');
    } catch (error) { setProblem(error instanceof Error ? error.message : 'Không mở được lượt thi.'); }
  };

  if (!canOpen) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const answeredCount = Object.keys(answers).length;
  const totalQ = contest.questions.length;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && step !== 'exam' && !confirmMode) {
          onClose();
        }
      }}
    >
      <div
        ref={modalDialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-contest-title"
        tabIndex={-1}
        className="bg-white border-2 border-[#133F68] w-full max-w-2xl my-auto shadow-2xl relative overflow-hidden focus:outline-none"
      >
        {/* Header Modal */}
        <div className="bg-[#133F68] text-white px-5 sm:px-6 py-4 flex items-center justify-between gap-3 border-b-3 border-[#A68556]">
          <span className="text-xs font-bold uppercase tracking-wider font-eiu-display">
            {step === 'exam'
              ? 'Phòng Thi Trực Tuyến'
              : step === 'result'
              ? 'Kết Quả Bài Thi'
              : meta.isOpen
              ? 'Thông Tin và Thể Lệ Cuộc Thi'
              : meta.label === 'Đã kết thúc'
              ? 'Kết Quả Cuộc Thi và Nhận E-Certificate'
              : 'Thông Tin Chi Tiết Cuộc Thi'}
          </span>
          <button
            type="button"
            onClick={() => {
              if (step === 'exam') {
                setConfirmMode('back');
              } else {
                onClose();
              }
            }}
            aria-label="Đóng cửa sổ cuộc thi"
            className="w-11 h-11 -mr-2 rounded-full hover:bg-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="bg-slate-50 px-5 py-2 text-xs text-slate-700">Thi mô phỏng · Đóng hoặc tải lại trang khi đang thi sẽ nộp bài và tính một lượt.</p>
        {problem && <p role="alert" className="px-5 py-3 text-[#C10230]">{problem}</p>}
        {step === 'pending' && <div className="p-5">
          <p role="status">{isSubmitting ? 'Đang nộp bài…' : 'Đáp án đã khóa. Hệ thống sẽ thử lại khi có mạng.'}</p>
          {!isSubmitting && <button className="mt-3 min-h-11 bg-[#0054A6] px-4 text-white" onClick={() => void handleSubmitExam()}>Thử nộp lại</button>}
        </div>}
        {/* Sticky Countdown Bar + Thanh nhảy câu hỏi (1..N) khi đang thi */}
        {step === 'exam' && (
          <div className="bg-[#02294E] text-white px-5 sm:px-6 py-2.5 space-y-2 border-b border-white/15 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Timer
                  className={`w-4 h-4 ${
                    secondsLeft <= 60 ? 'text-[#FCB900]' : 'text-[#00BCFF]'
                  }`}
                />
                <span className="font-sans text-[#DED1BE]">
                  Thời gian còn lại:
                </span>
                <span
                  className={`text-base font-bold tabular-nums ${
                    secondsLeft <= 60 ? 'text-[#FCB900]' : 'text-white'
                  }`}
                >
                  <span className="eiu-serif-date">{mins}:{secs}</span>
                </span>
              </div>
              <div className="font-sans text-[#DED1BE] tabular-nums">
                Đã hoàn thành:{' '}
                <strong className="text-white">
                  {answeredCount}/{totalQ}
                </strong>{' '}
                câu
              </div>
            </div>

            {/* Thanh nhảy nhanh câu hỏi (Question Jump Map) */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/10">
              <span className="text-[11px] text-[#DED1BE] font-sans mr-1">
                Chuyển nhanh câu:
              </span>
              {contest.questions.map((q, qIdx) => {
                const isAnswered = answers[q.id] !== undefined;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      const el = document.getElementById(
                        `exam-question-${q.id}`
                      );
                      el?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'nearest',
                      });
                    }}
                    aria-label={`Câu ${qIdx + 1}: ${
                      isAnswered ? 'Đã chọn đáp án' : 'Chưa trả lời'
                    }`}
                    className={`w-7 h-7 text-xs font-bold font-sans tabular-nums flex items-center justify-center transition-colors cursor-pointer ${
                      isAnswered
                        ? 'bg-[#FCB900] text-[#02294E] font-extrabold'
                        : 'bg-white/10 hover:bg-white/25 text-white border border-white/25'
                    }`}
                  >
                    {qIdx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Nội dung Modal */}
        <div className="p-5 sm:p-6 space-y-5 text-xs max-h-[calc(90vh-140px)] overflow-y-auto">
          {/* Header thông tin cuộc thi */}
          <div className="space-y-2 pb-3.5 border-b border-slate-200">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider font-eiu-display ${meta.bgClass}`}
              >
                {meta.label}
              </span>
              <span className="px-2.5 py-0.5 bg-[#FCB900] text-[#02294E] text-[10.5px] font-bold uppercase font-eiu-display">
                SV5T: {contest.sv5tCriterion}
              </span>
              {contest.hasTrainingPoints && (
                <span className="px-2.5 py-0.5 bg-[#EAE3D2] text-[#133F68] text-[10.5px] font-bold">
                  <span className="eiu-serif-number">+{contest.trainingPoints ?? 1} Điểm rèn luyện</span>
                </span>
              )}
              {contest.baseVolunteerDays > 0 && (
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-900 text-[10.5px] font-bold">
                  <span className="eiu-serif-number">+{contest.baseVolunteerDays.toFixed(1)} Ngày tình nguyện</span>
                </span>
              )}
            </div>

            <h3
              id="modal-contest-title"
              className="text-base sm:text-lg font-bold text-[#133F68] leading-snug font-eiu-display"
            >
              {contest.title}
            </h3>

            {step === 'intro' && (
              <p className="text-slate-600 leading-relaxed font-sans">
                {contest.description}
              </p>
            )}
          </div>

          {/* STEP 1: INTRO / THỂ LỆ / NHẬN GCN */}
          {step === 'intro' && (
            <div className="space-y-4">
              {/* Bảng thông số cuộc thi */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-[#F8FAFC] border border-slate-200 p-3">
                  <div className="text-[11px] text-slate-500 font-sans">
                    Số lượng câu hỏi
                  </div>
                  <div className="text-sm font-bold text-[#133F68] mt-0.5 tabular-nums">
                    <span className="eiu-serif-number">{contest.questionCount} câu trắc nghiệm</span>
                  </div>
                </div>
                <div className="bg-[#F8FAFC] border border-slate-200 p-3">
                  <div className="text-[11px] text-slate-500 font-sans">
                    Thời gian làm bài
                  </div>
                  <div className="text-sm font-bold text-[#133F68] mt-0.5 tabular-nums">
                    <span className="eiu-serif-date">{contest.durationMinutes} phút</span>
                  </div>
                </div>
                <div className="bg-[#F8FAFC] border border-slate-200 p-3">
                  <div className="text-[11px] text-slate-500 font-sans">
                    Ngưỡng đạt chuẩn
                  </div>
                  <div className="text-sm font-bold text-[#51803A] mt-0.5 tabular-nums">
                    <span className="eiu-serif-number">≥ {contest.passScore}% câu đúng</span>
                  </div>
                </div>
                <div className="bg-[#F8FAFC] border border-slate-200 p-3">
                  <div className="text-[11px] text-slate-500 font-sans">
                    Số lượt thi tối đa
                  </div>
                  <div className="text-sm font-bold text-[#133F68] mt-0.5 tabular-nums">
                    <span className="eiu-serif-number">{attemptsUsed} / {contest.maxAttempts} lượt</span>
                  </div>
                </div>
              </div>

              {/* Thông tin thí sinh dự thi */}
              <div className="bg-[#F0F6FC] border border-[#0054A6]/25 p-4 space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0054A6] font-eiu-display flex items-center justify-between gap-2 pb-1.5 border-b border-[#0054A6]/15">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>THÔNG TIN THÍ SINH DỰ THI:</span>
                  </span>
                  <span className="text-[10px] font-normal text-slate-600 font-sans normal-case">
                    Đồng bộ từ phiên đăng nhập EIU SSO
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-700 font-sans">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-slate-600">Họ và tên:</span>
                    <strong className="text-[#133F68] font-bold">
                      {member.name}
                    </strong>
                  </div>
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-slate-600">MSSV:</span>
                    <strong className="eiu-serif-number font-bold text-[#133F68]">
                      {member.studentId}
                    </strong>
                  </div>
                  <div className="sm:col-span-2 flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-slate-600">Email xác thực:</span>
                    <strong className="text-[#0054A6] font-semibold">
                      {member.email}
                    </strong>
                  </div>
                </div>
              </div>

              {hasSavedDraft && <p role="status">Lượt thi đang mở ở tab khác hoặc đang chờ nộp. Kết quả sẽ được cập nhật sau khi nộp.</p>}

              {/* Nếu đã có lịch sử thi */}
              {attempt && (
                <div
                  className={`p-3.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    attempt.passed
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : 'bg-[#FFF9F0] border-amber-300 text-slate-900'
                  }`}
                >
                  <div>
                    <div className="font-bold font-eiu-display uppercase">
                      Điểm cao nhất · {attempt.bestScore}% · {attempt.passed ? 'Đã đạt' : 'Chưa đạt'}
                    </div>
                    <p className="text-sm">Lần thi gần nhất · {lastScore(attempt)}%
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      setAnswers(attempt.answers);
                      if (attempt.feedbackByQuestion) {
                        setLatestResult(attempt);
                        setStep('result');
                        return;
                      }
                      try {
                        const res = await fetch('/api/contests/grade', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            contestId: contest.id,
                            answers: attempt.answers,
                          }),
                        });
                        if (!res.ok) throw new Error('Không chấm được bài thi.');
        const payload = (await res.json()) as {
                          feedbackByQuestion?: Record<string, GradedQuizFeedback>;
                        };
                        setLatestResult({
                          ...attempt,
                          feedbackByQuestion: payload.feedbackByQuestion,
                        });
                      } catch {
                        setLatestResult(attempt);
                      }
                      setStep('result');
                    }}
                    className="px-3.5 py-2 bg-white border border-slate-300 hover:border-[#133F68] text-[#133F68] font-bold uppercase font-eiu-display shrink-0 cursor-pointer"
                  >
                    Xem lại bài làm
                  </button>
                </div>
              )}

              {/* Khu vực đã kết thúc: Cấp GCN */}
              {meta.label === 'Đã kết thúc' && (
                <div className="bg-slate-50 border border-slate-200 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#133F68] font-eiu-display uppercase">
                      Quyết định Công nhận và E-Certificate
                    </span>
                    {contest.decisionNumber && (
                      <span className="px-2 py-0.5 bg-[#133F68] text-white font-bold text-[11px]">
                        <span className="eiu-serif-code">Số {contest.decisionNumber}</span>
                      </span>
                    )}
                  </div>
                  <p className="text-slate-600 font-sans leading-relaxed">
                    Cuộc thi đã kết thúc và hoàn tất tổng hợp danh sách công
                    nhận kết quả. Sinh viên đạt chuẩn có thể tra cứu và tải Giấy
                    chứng nhận điện tử kèm mã QR xác thực.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Link
                      href={`/tra-cuu-gcn${
                        contest.decisionNumber
                          ? `?q=${encodeURIComponent(contest.decisionNumber)}`
                          : ''
                      }`}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#133F68] hover:bg-[#0054A6] text-white font-bold uppercase tracking-wider font-eiu-display"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Tra cứu và Nhận GCN Điện tử</span>
                    </Link>
                  </div>
                </div>
              )}

              {/* Nút hành động chính */}
              <div className="pt-2 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold uppercase font-eiu-display cursor-pointer"
                >
                  Đóng
                </button>
                {canRetake && !hasSavedDraft && (
                  <button
                    type="button"
                    onClick={startExam}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#0054A6] hover:bg-[#133F68] text-white font-bold uppercase tracking-wider font-eiu-display cursor-pointer transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      {attempt
                        ? 'Thi lại (Cải thiện điểm)'
                        : 'Bắt đầu làm bài thi'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STEP 2: PHÒNG LÀM BÀI TRẮC NGHIỆM */}
          {step === 'exam' && (
            <div className="space-y-4">
              {contest.questions.map((q, qIdx) => {
                const chosen = answers[q.id];
                return (
                  <div
                    key={q.id}
                    id={`exam-question-${q.id}`}
                    className="bg-white border border-slate-200 p-4 sm:p-5 space-y-3 scroll-mt-4"
                  >
                    <div className="font-sans text-sm sm:text-[15px] font-extrabold uppercase tracking-wide text-[#C10230]">
                      Câu {qIdx + 1}
                    </div>

                    <h4 className="text-sm font-bold text-[#133F68] leading-snug font-sans">
                      {q.question}
                    </h4>

                    <div className="space-y-2 text-xs">
                      {q.options.map((opt, optIdx) => {
                        const isPicked = chosen === optIdx;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => choose(q.id, optIdx, Date.now())}
                            className={`w-full text-left p-3 border transition-colors flex items-start gap-2.5 cursor-pointer font-sans ${
                              isPicked
                                ? 'border-2 border-[#0054A6] bg-[#F0F6FC] text-[#133F68] font-semibold'
                                : 'border-slate-200 hover:border-[#0054A6] bg-[#F8FAFC] text-slate-800'
                            }`}
                          >
                            <span className="eiu-serif-code font-bold shrink-0">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setConfirmMode('back')}
                  className="px-4 py-2.5 border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold uppercase font-eiu-display cursor-pointer"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmMode('submit')}
                  className="px-6 py-2.5 text-xs font-bold uppercase tracking-wider font-eiu-display bg-[#133F68] hover:bg-[#02294E] text-white cursor-pointer transition-colors"
                >
                  Nộp bài
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: KẾT QUẢ & ĐÁP ÁN GIẢI THÍCH */}
          {step === 'result' && latestResult && (
            <div className="space-y-4">
              <div
                className={`p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  lastScore(latestResult) >= contest.passScore
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : 'bg-[#FFF9F0] border-amber-300 text-slate-900'
                }`}
              >
                <div className="space-y-1">
                  <div className="text-sm font-bold uppercase font-eiu-display flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      Kết quả: {latestResult.correctCount} /{' '}
                      {latestResult.totalQuestions} câu ({lastScore(latestResult)}
                      %)
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed font-sans">
                    {lastScore(latestResult) >= contest.passScore
                      ? `${member.name}, bạn đã hoàn thành cuộc thi với mức điểm đạt chuẩn ${contest.passScore}%.`
                      : `Bạn cần đạt tối thiểu ${contest.passScore}% để được công nhận hoàn thành cuộc thi. Hãy xem giải thích chi tiết bên dưới.`}
                  </p>
                </div>

                {canRetake && !hasSavedDraft && (
                  <button
                    type="button"
                    onClick={startExam}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#133F68] hover:bg-[#0054A6] text-white text-xs font-bold uppercase tracking-wider shrink-0 cursor-pointer font-eiu-display"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Làm lại bài thi</span>
                  </button>
                )}
              </div>

              <p>Điểm cao nhất · {latestResult.bestScore}% · {latestResult.passed ? 'Đã đạt' : 'Chưa đạt'}</p>
              {lastScore(latestResult) >= contest.passScore && <ContestEvidence memberId={member.id} title={contest.title}
                resultId={'quiz:' + contest.id + ':' + (latestResult.attemptId ?? latestResult.completedAt)} score={lastScore(latestResult)} />}
              <div className="space-y-3">
                {contest.questions.map((q, qIdx) => {
                  const chosen = latestResult.answers[q.id];
                  const fb = latestResult.feedbackByQuestion?.[q.id];
                  return (
                    <div
                      key={q.id}
                      className="bg-white border border-slate-200 p-4 space-y-2.5"
                    >
                      <div className="font-sans text-sm sm:text-[15px] font-extrabold uppercase tracking-wide text-[#C10230]">
                        Câu {qIdx + 1}
                      </div>
                      <h4 className="text-xs sm:text-sm font-bold text-[#133F68] font-sans">
                        {q.question}
                      </h4>
                      <div className="space-y-1.5 text-xs font-sans">
                        {q.options.map((opt, optIdx) => {
                          const isPicked = chosen === optIdx;
                          const isRight = fb ? fb.correctIndex === optIdx : false;
                          let cls =
                            'border-slate-200 bg-[#F8FAFC] text-slate-700';
                          if (isRight) {
                            cls =
                              'border-2 border-[#51803A] bg-emerald-50 text-emerald-950 font-semibold';
                          } else if (isPicked && !isRight) {
                            cls =
                              'border-2 border-[#C10230] bg-rose-50 text-rose-950';
                          }
                          return (
                            <div
                              key={opt}
                              className={`p-2.5 border flex items-start gap-2 ${cls}`}
                            >
                              <span className="eiu-serif-code font-bold shrink-0">
                                {String.fromCharCode(65 + optIdx)}.
                              </span>
                              <span>{opt}</span>
                            </div>
                          );
                        })}
                      </div>
                      {fb?.explanation && (
                        <div className="p-3 bg-[#F0F6FC] border border-[#0054A6]/25 text-xs text-slate-700 leading-relaxed font-sans">
                          <strong className="text-[#133F68]">
                            Căn cứ và Giải thích:
                          </strong>{' '}
                          {fb.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 flex justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 bg-[#133F68] hover:bg-[#0054A6] text-white font-bold uppercase font-eiu-display cursor-pointer"
                >
                  Hoàn tất
                </button>
              </div>
            </div>
          )}
        </div>

        {/* POPUP XÁC NHẬN MỜ NỀN PHÍA SAU KHI QUAY LẠI HOẶC NỘP BÀI */}
        {confirmMode && (
          <div
            className="absolute inset-0 z-30 bg-[#02294E]/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmMode(null);
            }}
          >
            <div
              ref={confirmDialogRef}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="exam-confirm-title"
              tabIndex={-1}
              className="bg-white border-2 border-[#133F68] w-full max-w-md shadow-2xl overflow-hidden focus:outline-none"
            >
              <div className="bg-[#133F68] text-white px-5 py-3.5 border-b-3 border-[#A68556]">
                <h4
                  id="exam-confirm-title"
                  className="text-xs font-bold uppercase tracking-wider font-eiu-display"
                >
                  {confirmMode === 'back'
                    ? 'Nộp bài và rời cuộc thi?'
                    : 'Xác nhận nộp bài thi'}
                </h4>
              </div>
              <div className="p-5 space-y-4">
                <p className="text-sm text-slate-700 leading-relaxed font-sans">
                  {confirmMode === 'back'
                    ? 'Nộp bài sẽ kết thúc lượt thi này. Bạn có thể chọn Làm tiếp để quay lại.'
                    : answeredCount < totalQ
                    ? `Bạn mới hoàn thành ${answeredCount}/${totalQ} câu hỏi. Bạn có chắc chắn muốn nộp bài thi ngay bây giờ?`
                    : `Bạn đã hoàn thành ${answeredCount}/${totalQ} câu hỏi. Xác nhận nộp bài để hệ thống chấm điểm?`}
                </p>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  {confirmMode === 'back' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setConfirmMode(null)}
                        className="min-h-[44px] px-3.5 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold uppercase tracking-wider font-eiu-display cursor-pointer"
                      >
                        Làm tiếp
                      </button>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => void handleSubmitExam('result')}
                        className="min-h-[44px] px-4 py-2 bg-[#C10230] hover:bg-[#9E0024] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider font-eiu-display cursor-pointer transition-colors"
                      >
                        {isSubmitting ? 'Đang chấm...' : 'Nộp bài ngay'}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setConfirmMode(null)}
                        className="min-h-[44px] px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold uppercase tracking-wider font-eiu-display cursor-pointer"
                      >
                        Quay lại
                      </button>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => void handleSubmitExam('result')}
                        className="min-h-[44px] px-5 py-2 bg-[#133F68] hover:bg-[#02294E] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider font-eiu-display cursor-pointer transition-colors"
                      >
                        {isSubmitting ? 'Đang chấm...' : 'Nộp bài'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
