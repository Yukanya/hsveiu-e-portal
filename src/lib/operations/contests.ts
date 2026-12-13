import { awardPoints } from '@/lib/operations/points';
import { isPublicationHidden } from '@/lib/operations/model';
import type { Account, Content, ContestAnswer, ContestAttempt, ContestQuestionDraft, Member, OperationsState } from '@/lib/operations/model';

export function contestQuestions(contest: Content) {
  if (contest.contestQuestions?.length) return contest.contestQuestions;
  return contest.quiz ? [{
    id: `${contest.id}-q1`,
    type: 'single' as const,
    prompt: contest.quiz.question,
    options: contest.quiz.options,
    correctIndexes: [contest.quiz.correct],
  }] : [];
}

export function contestConfigError(contest: Content, requireQuestions = true) {
  const { opens, closes } = contestWindow(contest);
  if (!(opens < closes)) return 'Kiểm tra ngày mở và ngày đóng thi.';
  const rules = [
    [contest.durationMinutes ?? 15, 5, 180, 'Thời lượng phải từ 5 đến 180 phút.'],
    [contest.passScore ?? 70, 10, 100, 'Điểm đạt phải từ 10 đến 100%.'],
    [contest.maxAttempts ?? 1, 1, 10, 'Số lượt thi phải từ 1 đến 10.'],
  ] as const;
  for (const [value, min, max, message] of rules) {
    if (!Number.isInteger(value) || value < min || value > max) return message;
  }
  if (!requireQuestions) return;
  const questions = contestQuestions(contest);
  if (!questions.length) return 'Thêm ít nhất một câu hỏi.';
  if (new Set(questions.map((question) => question.id)).size !== questions.length) return 'Mỗi câu hỏi cần có mã riêng.';
  return contestQuestionIssues(questions)[0]?.message;
}

export function contestQuestionIssues(questions: ContestQuestionDraft[]) {
  const issues: { index: number; field: 'prompt' | 'options' | 'correct'; message: string }[] = [];
  for (const [index, question] of questions.entries()) {
    const label = `Câu ${index + 1}`;
    if (!question.prompt.trim()) issues.push({ index, field: 'prompt', message: `${label} cần nội dung.` });
    if (question.type === 'essay') continue;
    const options = question.options.map((option) => option.trim());
    if (question.type === 'boolean' && options.length !== 2) {
      issues.push({ index, field: 'options', message: `${label} đúng/sai cần đúng hai phương án.` });
    } else if (options.length < 2 || options.some((option) => !option) || new Set(options).size !== options.length) {
      issues.push({ index, field: 'options', message: `${label} cần ít nhất hai phương án khác nhau và điền đủ các phương án.` });
    }
    const indexes = new Set(question.correctIndexes);
    if (!indexes.size || (question.type !== 'multiple' && indexes.size !== 1)
      || [...indexes].some((value) => !Number.isInteger(value) || value < 0 || value >= options.length)) {
      issues.push({ index, field: 'correct', message: `Chọn đáp án hợp lệ cho ${label.toLowerCase()}.` });
    }
  }
  return issues;
}

export function contestWindow(contest: Content) {
  return {
    opens: Date.parse(`${contest.date}T00:00:00+07:00`),
    closes: Date.parse(`${contest.end || contest.date}T23:59:59.999+07:00`),
  };
}

export function memberContestAttempts(state: OperationsState, memberId: string, contestId: string) {
  return (state.contestAttempts ?? []).filter((row) => row.contestId === contestId && row.memberId === memberId);
}

export function previousQuiz(state: OperationsState, memberId: string, contestId: string) {
  return state.quizResults.find((row) => row.contestId === contestId && row.memberId === memberId);
}

function publishedContest(state: OperationsState, id: string) {
  const contest = state.content.find((row) => row.id === id && row.kind === 'contest' && row.status === 'published' && row.visibility === 'public');
  if (!contest) throw new Error('Cuộc thi chưa được công bố.');
  return contest;
}

function replaceAttempt(state: OperationsState, updated: ContestAttempt) {
  const next = { ...state, contestAttempts: (state.contestAttempts ?? []).map((row) => row.id === updated.id ? updated : row) };
  if (updated.submittedAt === undefined || !updated.passed) return next;
  return awardPoints(next, updated.memberId, updated.contestId, updated.hsvPoints ?? 0);
}

export function startContest(state: OperationsState, member: Member, contestId: string, now = Date.now(), ownerPage?: string): OperationsState {
  const contest = publishedContest(state, contestId);
  if (isPublicationHidden(state, contestId)) throw new Error('Cuộc thi đã gỡ công bố và không mở lượt thi mới.');
  const error = contestConfigError(contest);
  if (error) throw new Error(error);
  const { opens, closes } = contestWindow(contest);
  if (!(now >= opens && now < closes)) throw new Error('Cuộc thi chưa mở hoặc đã kết thúc.');
  const attempts = memberContestAttempts(state, member.id, contestId);
  if (attempts.some((row) => row.submittedAt === undefined)) throw new Error('Bạn có một lượt thi đang làm.');
  if (attempts.length + Number(Boolean(previousQuiz(state, member.id, contestId))) >= (contest.maxAttempts ?? 1)) {
    throw new Error('Bạn đã sử dụng hết lượt thi.');
  }
  const questionIds = contestQuestions(contest).map((question) => question.id);
  if (contest.shuffleQuestions) {
    for (let index = questionIds.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [questionIds[index], questionIds[other]] = [questionIds[other], questionIds[index]];
    }
  }
  const attempt: ContestAttempt = {
    id: crypto.randomUUID(), contestId, memberId: member.id, questionIds, ownerPage,
    hsvPoints: contest.hsvPoints ?? 0,
    startedAt: now, deadline: Math.min(closes, now + (contest.durationMinutes ?? 15) * 60_000),
    answers: {},
  };
  return { ...state, contestAttempts: [...(state.contestAttempts ?? []), attempt] };
}

export function saveContestAnswer(state: OperationsState, memberId: string, attemptId: string, questionId: string, answer: ContestAnswer, now = Date.now()) {
  const attempt = state.contestAttempts?.find((row) => row.id === attemptId && row.memberId === memberId);
  if (!attempt || attempt.submittedAt !== undefined || now >= attempt.deadline) throw new Error('Lượt thi đã kết thúc.');
  const contest = publishedContest(state, attempt.contestId);
  const question = contestQuestions(contest).find((row) => row.id === questionId && attempt.questionIds.includes(row.id));
  if (!question) throw new Error('Không tìm thấy câu hỏi trong lượt thi.');
  const validAnswer = question.type === 'essay'
    ? typeof answer === 'string' && answer.length <= 5000
    : Array.isArray(answer) && (question.type === 'multiple' || answer.length <= 1)
      && answer.every((index) => Number.isInteger(index) && index >= 0 && index < question.options.length);
  if (!validAnswer) throw new Error('Câu trả lời chưa hợp lệ.');
  return replaceAttempt(state, { ...attempt, answers: { ...attempt.answers, [questionId]: answer } });
}

export function pendingEssayQuestions(contest: Content, attempt: ContestAttempt) {
  return contestQuestions(contest).filter((row) =>
    row.type === 'essay' && typeof attempt.answers[row.id] === 'string' && String(attempt.answers[row.id]).trim()
      && attempt.essayScores?.[row.id] === undefined);
}

function scoreAttempt(contest: Content, attempt: ContestAttempt) {
  if (pendingEssayQuestions(contest, attempt).length) return attempt;
  const questions = contestQuestions(contest);
  const total = questions.reduce((sum, question) => {
    const answer = attempt.answers[question.id];
    if (question.type === 'essay') return sum + (attempt.essayScores?.[question.id] ?? 0);
    const selected = new Set(Array.isArray(answer) ? answer : []);
    const expected = new Set(question.correctIndexes);
    return sum + (selected.size === expected.size && [...expected].every((index) => selected.has(index)) ? 100 : 0);
  }, 0);
  const score = Math.round(total / questions.length);
  return { ...attempt, score, passed: score >= (contest.passScore ?? 70) };
}

export function submitContest(state: OperationsState, memberId: string, attemptId: string, now = Date.now()) {
  const attempt = state.contestAttempts?.find((row) => row.id === attemptId && row.memberId === memberId);
  if (!attempt) throw new Error('Không tìm thấy lượt thi.');
  if (attempt.submittedAt !== undefined) return state;
  const contest = publishedContest(state, attempt.contestId);
  return replaceAttempt(state, scoreAttempt(contest, { ...attempt, submittedAt: Math.min(now, attempt.deadline) }));
}

export function gradeContestEssays(state: OperationsState, account: Account, attemptId: string, scores: Record<string, number>) {
  if (account.id !== 'ct' && account.area !== 'pt_tgpt') throw new Error('Tài khoản chưa có quyền chấm tự luận.');
  const attempt = state.contestAttempts?.find((row) => row.id === attemptId);
  if (!attempt || attempt.submittedAt === undefined) throw new Error('Bài làm chưa được nộp.');
  const contest = publishedContest(state, attempt.contestId);
  const pending = pendingEssayQuestions(contest, attempt);
  if (!pending.length) throw new Error('Bài làm đã được chấm.');
  const essayScores = { ...attempt.essayScores };
  for (const { id } of pending) {
    if (!Number.isFinite(scores[id]) || scores[id] < 0 || scores[id] > 100) {
      throw new Error('Nhập đầy đủ điểm tự luận trong khoảng 0–100.');
    }
    essayScores[id] = scores[id];
  }
  return replaceAttempt(state, scoreAttempt(contest, { ...attempt, essayScores }));
}
