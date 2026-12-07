'use client';

import { useEffect, useState } from 'react';
import { contestQuestions, contestWindow, memberContestAttempts, previousQuiz, saveContestAnswer, startContest, submitContest } from '@/lib/operations/contests';
import { isPublicationHidden } from '@/lib/operations/model';
import type { Content, ContestAnswer, Member, OperationsState } from '@/lib/operations/model';
import { changeOperations } from '@/lib/operations/store';
import { Feedback, Field, styles, useChange } from './ui';

export function MemberContest({ state, member, contest }: { state: OperationsState; member: Member; contest: Content }) {
  const attempts = memberContestAttempts(state, member.id, contest.id);
  const legacy = previousQuiz(state, member.id, contest.id);
  const active = attempts.find((row) => row.submittedAt === undefined);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState('');
  const { edit, feedback } = useChange();
  const attemptId = active?.id;
  const deadline = active?.deadline;
  const memberId = member.id;

  useEffect(() => {
    if (!attemptId || deadline === undefined) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current < deadline) return;
      window.clearInterval(timer);
      try {
        changeOperations((state) => submitContest(state, memberId, attemptId, current));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Chưa lưu được bài thi.');
      }
    }, 350);
    return () => window.clearInterval(timer);
  }, [attemptId, deadline, memberId]);

  const { opens, closes } = contestWindow(contest);
  const allowedAttempts = contest.maxAttempts ?? 1;
  const usedAttempts = attempts.length + Number(Boolean(legacy));

  function answer(questionId: string, choice: ContestAnswer) {
    if (!attemptId) return;
    try {
      changeOperations((state) => saveContestAnswer(state, memberId, attemptId, questionId, choice));
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa lưu được câu trả lời.');
    }
  }

  if (!active) return (
    <div className={`${styles.padded} ${styles.stack}`}>
      <h3 className="font-semibold">{contest.title}</h3>
      <p>{contestQuestions(contest).length} câu · {contest.durationMinutes ?? 15} phút · Đạt từ {contest.passScore ?? 70}%</p>
      <p>Lượt đã dùng · {usedAttempts}/{allowedAttempts}</p>
      {legacy && <p>Lượt trước · {legacy.correct ? '100%' : '0%'}</p>}
      {attempts.map((row, index) => (
        <p key={row.id}>Lượt {index + 1 + Number(Boolean(legacy))} · {row.score === undefined
          ? 'Chờ chấm tự luận' : `${row.score}% · ${row.passed ? 'Đạt' : 'Chưa đạt'}`}</p>
      ))}
      {isPublicationHidden(state, contest.id) ? <p>Cuộc thi đã gỡ công bố. Các lượt thi đã lưu vẫn có trong hồ sơ.</p>
        : now >= opens && now < closes && usedAttempts < allowedAttempts
        ? <button type="button" className={styles.primary} onClick={() => {
            setNow(Date.now());
            void edit((current) => startContest(current, member, contest.id), '');
          }}>Bắt đầu làm bài</button>
        : now < opens || now >= closes ? <p>Cuộc thi chưa mở hoặc đã kết thúc.</p> : <p>Bạn đã sử dụng hết lượt thi.</p>}
      <Feedback error={error} />
      {feedback}
    </div>
  );

  const seconds = Math.max(0, Math.ceil((active.deadline - now) / 1000));
  const questions = new Map(contestQuestions(contest).map((question) => [question.id, question]));
  return (
    <form className={`${styles.padded} ${styles.form}`} onSubmit={(event) => {
      event.preventDefault();
      void edit((current) => submitContest(current, memberId, active.id), 'Đã nộp bài.');
    }}>
      <p className="font-semibold">Thời gian còn lại · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</p>
      {active.questionIds.map((id, index) => {
        const question = questions.get(id);
        if (!question) return null;
        const value = active.answers[id];
        const selected = Array.isArray(value) ? value : [];
        const multiple = question.type === 'multiple';
        const label = `Câu ${index + 1}. ${question.prompt}`;
        if (question.type === 'essay') return (
          <Field key={id} label={label}>
            <textarea maxLength={5000} value={typeof value === 'string' ? value : ''} onChange={(event) => answer(id, event.target.value)} />
          </Field>
        );
        return <fieldset className={styles.form} key={id}>
          <legend className="font-semibold">{label}</legend>
          {multiple && <p className={styles.hint}>Chọn tất cả đáp án phù hợp.</p>}
          {question.options.map((option, optionIndex) => (
            <label key={optionIndex} className={styles.checks}>
              <input type={multiple ? 'checkbox' : 'radio'} name={id} checked={selected.includes(optionIndex)} onChange={(event) =>
                answer(id, multiple ? event.target.checked ? [...selected, optionIndex] : selected.filter((value) => value !== optionIndex) : [optionIndex])
              } />
              {option}
            </label>
          ))}
        </fieldset>;
      })}
      <button className={styles.primary}>Nộp bài</button>
      <Feedback error={error} />
      {feedback}
    </form>
  );
}
