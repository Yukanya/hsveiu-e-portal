import type { GradedQuizFeedback } from '@/types';
import { serialized } from '@/lib/operations/store';

export interface ContestAttemptRecord {
  contestId: string;
  attemptId?: string;
  attemptsUsed: number;
  bestScore: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  answers: Record<string, number>;
  feedbackByQuestion?: Record<string, GradedQuizFeedback>;
  completedAt: string;
}

export interface QuizDraft {
  answers: Record<string, number>;
  endsAt: number;
  ownerPage?: string;
  attemptId?: string;
  pending?: boolean;
}

export const ATTEMPTS = 'hsv-eiu-review-quiz-attempts';
export const QUIZ_CHANGE = 'hsv-eiu-review-quiz-change';
export const DRAFT_PREFIX = 'hsv-eiu-review-quiz:';
export const draftKey = (member: string, quiz: string) => DRAFT_PREFIX + member + ':' + quiz;
export const lastScore = (row: ContestAttemptRecord) =>
  Math.round((100 * row.correctCount) / Math.max(row.totalQuestions, 1));

export function loadContestDraft(member: string, quiz: string): QuizDraft | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(draftKey(member, quiz));
  if (!raw) return null;
  const draft = JSON.parse(raw);
  if (!draft?.answers || !Number.isFinite(draft.endsAt)) throw new Error('Không đọc được bài làm đã lưu.');
  return draft;
}

export function saveDraft(member: string, quiz: string, draft: QuizDraft) {
  localStorage.setItem(draftKey(member, quiz), JSON.stringify(draft));
}

type Results = Record<string, Record<string, ContestAttemptRecord>>;
const results = (): Results => JSON.parse(localStorage.getItem(ATTEMPTS) || '{}');

export function beginQuiz(member: string, quiz: string, minutes: number, max: number, ownerPage: string) {
  return serialized(ATTEMPTS, () => {
    if (loadContestDraft(member, quiz)) throw new Error('Lượt thi đang mở hoặc đang chờ nộp.');
    if ((results()[member]?.[quiz]?.attemptsUsed ?? 0) >= max) throw new Error('Bạn đã hết lượt thi.');
    const draft: QuizDraft = {
      answers: {},
      endsAt: Date.now() + minutes * 60000,
      attemptId: crypto.randomUUID(),
      ownerPage,
    };
    saveDraft(member, quiz, draft);
    return draft;
  });
}

export function mergeAttempt(prior: ContestAttemptRecord | undefined, record: ContestAttemptRecord) {
  if (!prior) return record;
  if (record.attemptId && prior.attemptId === record.attemptId) return prior;
  return {
    ...record,
    attemptsUsed: prior.attemptsUsed + 1,
    bestScore: Math.max(prior.bestScore, record.bestScore),
    passed: prior.passed || record.passed,
  };
}

// The pending draft stays available until the complete result has been persisted.
export async function finishQuiz(member: string, quiz: string, draft: QuizDraft) {
  const id = draft.attemptId ?? String(draft.endsAt);
  const current = loadContestDraft(member, quiz);
  if (!current || (current.attemptId ?? String(current.endsAt)) !== id) {
    const prior = results()[member]?.[quiz];
    if (prior?.attemptId === id) return prior;
    throw new Error('Lượt thi đã thay đổi.');
  }
  const frozen = current.pending ? current : { ...current, pending: true };
  if (!current.pending) saveDraft(member, quiz, frozen);
  const res = await fetch('/api/contests/grade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contestId: quiz, answers: frozen.answers }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error('Chưa chấm được bài.');
  const data = await res.json();
  if (!data.success || data.contestId !== quiz || !Number.isFinite(data.scorePct) || !data.totalQuestions)
    throw new Error('Chưa nhận được kết quả hợp lệ.');
  return serialized(ATTEMPTS, () => {
    const all = results();
    const previous = all[member] ?? {};
    const active = loadContestDraft(member, quiz);
    if (!active || (active.attemptId ?? String(active.endsAt)) !== id) {
      if (previous[quiz]?.attemptId === id) return previous[quiz];
      throw new Error('Lượt thi đã thay đổi.');
    }
    const next = mergeAttempt(previous[quiz], {
      contestId: quiz,
      attemptId: id,
      attemptsUsed: 1,
      bestScore: data.scorePct,
      correctCount: data.correctCount,
      totalQuestions: data.totalQuestions,
      passed: data.passed,
      answers: frozen.answers,
      feedbackByQuestion: data.feedbackByQuestion,
      completedAt: new Date().toISOString(),
    });
    localStorage.setItem(ATTEMPTS, JSON.stringify({ ...all, [member]: { ...previous, [quiz]: next } }));
    localStorage.removeItem(draftKey(member, quiz));
    window.dispatchEvent(new Event(QUIZ_CHANGE));
    return next;
  });
}
