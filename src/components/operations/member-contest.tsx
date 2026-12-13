'use client';

import { useEffect, useState } from 'react';
import {
  contestQuestions,
  contestWindow,
  memberContestAttempts,
  previousQuiz,
  saveContestAnswer,
  startContest,
  submitContest,
} from '@/lib/operations/contests';
import { isPublicationHidden } from '@/lib/operations/model';
import type { Content, ContestAnswer, Member, OperationsState } from '@/lib/operations/model';
import { saveMemberChange, saveOperationsChange } from '@/lib/operations/store';
import { ContestEvidence } from './contest-evidence';
import { pageId, useExamExit } from './exam-session';
import { Modal, Feedback, Field, styles, useChange } from './ui';

export function MemberContest({
  state,
  member,
  contest,
}: {
  state: OperationsState;
  member: Member;
  contest: Content;
}) {
  const attempts = memberContestAttempts(state, member.id, contest.id);
  const legacy = previousQuiz(state, member.id, contest.id);
  const active = attempts.find((row) => row.submittedAt === undefined);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState('');
  const { edit, feedback } = useChange();
  const attemptId = active?.id;
  const deadline = active?.deadline;
  const [confirm, setConfirm] = useState(false);
  const [leaving, setLeaving] = useState<HTMLElement>();
  const [local, setLocal] = useState<{ id: string; values: Record<string, ContestAnswer> }>();
  const owned = !active?.ownerPage || active.ownerPage === pageId;
  useExamExit(
    Boolean(active && owned),
    () => {
      if (attemptId)
        void saveOperationsChange((s) => submitContest(s, member.id, attemptId)).catch(() =>
          setError('Chưa nộp được bài. Vui lòng thử lại.')
        );
    },
    (target) => {
      setLeaving(target);
      setConfirm(true);
    }
  );
  const memberId = member.id;

  useEffect(() => {
    if (!attemptId || deadline === undefined || !owned) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current < deadline) return;
      window.clearInterval(timer);
      void saveOperationsChange((state) => submitContest(state, memberId, attemptId, current)).catch((cause) =>
        setError(cause instanceof Error ? cause.message : 'Chưa lưu được bài thi.')
      );
    }, 350);
    return () => window.clearInterval(timer);
  }, [attemptId, deadline, memberId, owned]);

  const { opens, closes } = contestWindow(contest);
  const allowedAttempts = contest.maxAttempts ?? 1;
  const usedAttempts = attempts.length + Number(Boolean(legacy));

  async function answer(questionId: string, choice: ContestAnswer, at: number) {
    if (!attemptId || !owned) return;
    setLocal((old) => ({
      id: attemptId,
      values: { ...(old?.id === attemptId ? old.values : {}), [questionId]: choice },
    }));
    try {
      await saveMemberChange(memberId, (state) =>
        saveContestAnswer(state, memberId, attemptId, questionId, choice, at)
      );
      setError('');
    } catch (cause) {
      setLocal(undefined);
      setError(cause instanceof Error ? cause.message : 'Chưa lưu được câu trả lời.');
    }
  }

  if (!active)
    return (
      <div className={`${styles.padded} ${styles.stack}`}>
        <h3 className="font-semibold">{contest.title}</h3>
        <p>Thi mô phỏng · Đóng hoặc tải lại trang khi đang thi sẽ nộp bài và tính một lượt.</p>
        <p>
          {contestQuestions(contest).length} câu · {contest.durationMinutes ?? 15} phút · Đạt từ{' '}
          {contest.passScore ?? 70}%
        </p>
        {Boolean(contest.hsvPoints) && <p>+{contest.hsvPoints} HSVPoint khi đạt</p>}
        <p>
          Lượt đã dùng · {usedAttempts}/{allowedAttempts}
        </p>
        {legacy && <p>Lượt trước · {legacy.correct ? '100%' : '0%'}</p>}
        {attempts.map((row, index) => (
          <div key={row.id}>
            <p>
              Lượt {index + 1 + Number(Boolean(legacy))} ·{' '}
              {row.score === undefined ? 'Chờ chấm tự luận' : `${row.score}% · ${row.passed ? 'Đạt' : 'Chưa đạt'}`}
            </p>
            {row.passed && (
              <ContestEvidence
                memberId={member.id}
                resultId={'office:' + row.id}
                title={contest.title}
                score={row.score ?? 0}
              />
            )}
          </div>
        ))}
        {isPublicationHidden(state, contest.id) ? (
          <p>Cuộc thi đã gỡ công bố. Các lượt thi đã lưu vẫn có trong hồ sơ.</p>
        ) : now >= opens && now < closes && usedAttempts < allowedAttempts ? (
          <button
            type="button"
            className={styles.primary}
            onClick={() => {
              setConfirm(false);
              setLeaving(undefined);
              setNow(Date.now());
              void edit((current) => startContest(current, member, contest.id, Date.now(), pageId), '');
            }}
          >
            Bắt đầu làm bài
          </button>
        ) : now < opens || now >= closes ? (
          <p>Cuộc thi chưa mở hoặc đã kết thúc.</p>
        ) : (
          <p>Bạn đã sử dụng hết lượt thi.</p>
        )}
        <Feedback error={error} />
        {feedback}
      </div>
    );

  if (!owned) return <p className={styles.padded}>Lượt thi đang mở ở tab khác hoặc đang chờ nộp.</p>;
  const seconds = Math.max(0, Math.ceil((active.deadline - now) / 1000));
  const questions = new Map(contestQuestions(contest).map((question) => [question.id, question]));
  return (
    <form
      className={`${styles.padded} ${styles.form}`}
      onSubmit={(event) => {
        event.preventDefault();
        setLeaving(undefined);
        setConfirm(true);
      }}
    >
      <p>Thi mô phỏng · Đóng hoặc tải lại trang sẽ nộp bài và tính một lượt.</p>
      <p className="font-semibold">
        Thời gian còn lại · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
      </p>
      {active.questionIds.map((id, index) => {
        const question = questions.get(id);
        if (!question) return null;
        const value = (local?.id === active.id ? local.values[id] : undefined) ?? active.answers[id];
        const selected = Array.isArray(value) ? value : [];
        const multiple = question.type === 'multiple';
        const label = `Câu ${index + 1}. ${question.prompt}`;
        if (question.type === 'essay')
          return (
            <Field key={id} label={label}>
              <textarea
                disabled={!seconds}
                maxLength={5000}
                value={typeof value === 'string' ? value : ''}
                onChange={(event) => answer(id, event.target.value, Date.now())}
              />
            </Field>
          );
        return (
          <fieldset disabled={!seconds} className={styles.form} key={id}>
            <legend className="font-semibold">{label}</legend>
            {multiple && <p className={styles.hint}>Chọn tất cả đáp án phù hợp.</p>}
            {question.options.map((option, optionIndex) => (
              <label key={optionIndex} className={styles.checks}>
                <input
                  type={multiple ? 'checkbox' : 'radio'}
                  name={id}
                  checked={selected.includes(optionIndex)}
                  onChange={(event) =>
                    answer(
                      id,
                      multiple
                        ? event.target.checked
                          ? [...selected, optionIndex]
                          : selected.filter((value) => value !== optionIndex)
                        : [optionIndex],
                      Date.now()
                    )
                  }
                />
                {option}
              </label>
            ))}
          </fieldset>
        );
      })}
      <button className={styles.primary}>Nộp bài</button>
      <Modal open={confirm} title="Xác nhận nộp bài thi" onClose={() => setConfirm(false)}>
        <p>
          Đã trả lời {Object.keys(active.answers).length}/{active.questionIds.length} câu. Nộp bài sẽ kết thúc lượt
          thi này.
        </p>
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} onClick={() => setConfirm(false)}>
            Làm tiếp
          </button>
          <button
            type="button"
            className={styles.primary}
            onClick={() => {
              setConfirm(false);
              void edit((current) => submitContest(current, memberId, active.id), 'Đã nộp bài.').then((saved) => {
                if (saved && leaving) requestAnimationFrame(() => leaving.click());
              });
            }}
          >
            Nộp bài ngay
          </button>
        </div>
      </Modal>
      <Feedback error={error} />
      {feedback}
    </form>
  );
}
