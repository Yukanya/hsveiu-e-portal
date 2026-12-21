'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Check, Clock, Pencil, Plus, Send } from 'lucide-react';
import { ONLINE_CONTESTS } from '@/data/mock-data';
import { gradeContestEssays, pendingEssayQuestions } from '@/lib/operations/contests';
import { contentStatusLabel, dayLabel } from '@/lib/operations/model';
import type { Account, OperationsState } from '@/lib/operations/model';
import { publicCatalog, publicContests } from '@/lib/operations/public-content';
import { transitionContent } from '@/lib/operations/workflows';
import { OfficeForm, Empty, Field, Modal, Section, Status, styles, useChange } from './ui';
import { ContentDetail } from './workspace-review';
import { PublicationControls, PublicationHistory } from './workspace-publication';

const PER_PAGE = 12;

export function ContestsManagerPanel({
  account,
  state,
  initialId,
}: {
  account: Account;
  state: OperationsState;
  initialId?: string;
}) {
  const { edit, feedback } = useChange();
  const [page, setPage] = useState(1);
  const [withdrawal, setWithdrawal] = useState<{ id: string; title: string } | null>(null);
  const [detailId, setDetailId] = useState<string | null>(initialId ?? null);

  const contests = state.content.filter((item) => item.kind === 'contest');
  const detailContest = contests.find((item) => item.id === detailId);
  const drafts = contests.filter((item) => item.status === 'draft');
  const inReview = contests.filter((item) => item.status === 'review');
  const needsRevision = contests.filter((item) => item.status === 'returned');
  const results = contests.filter(
    (item) => item.status === 'approved' || (['published', 'rejected'].includes(item.status) && !item.resultDismissed)
  );

  const dynamicPublished = publicContests(state);
  const staticPublished = publicCatalog(state, ONLINE_CONTESTS, true);
  const allGridContests = [...dynamicPublished, ...staticPublished];

  const totalPages = Math.max(1, Math.ceil(allGridContests.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageItems = allGridContests.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);


  const pendingAttempts = (state.contestAttempts ?? []).flatMap((attempt) => {
    const contest = contests.find((row) => row.id === attempt.contestId && row.status === 'published');
    if (!contest || attempt.submittedAt === undefined || attempt.score !== undefined) return [];
    const questions = pendingEssayQuestions(contest, attempt);
    return questions.length ? [{ attempt, contest, questions }] : [];
  });

  return (
    <div className={styles.stack}>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 px-4 py-3">
        <p className="text-slate-600 text-xs sm:text-sm">
          Tổ chức cuộc thi trực tuyến dạng module câu hỏi đa dạng (trắc nghiệm một đáp án, nhiều đáp án, đúng/sai, tự luận).
        </p>
        <Link href="/workspace/editor?kind=contest" className={styles.primary}>
          <Plus size={16} aria-hidden="true" />
          Thêm cuộc thi mới
        </Link>
      </div>

      {feedback}
      <PublicationControls account={account} state={state} kind="contest" selected={withdrawal} onClose={() => setWithdrawal(null)} />

      {pendingAttempts.length > 0 && (
        <Section title="Bài tự luận chờ chấm">
          {pendingAttempts.map(({ attempt, contest, questions }) => (
            <details key={attempt.id} className={styles.padded}>
              <summary className="cursor-pointer font-semibold">
                {contest.title} · {state.members.find((row) => row.id === attempt.memberId)?.name || 'Hội viên'}
              </summary>
              <OfficeForm className={styles.form} onSubmit={(event) => {
                event.preventDefault();
                const formData = new FormData(event.currentTarget);
                const scores = Object.fromEntries(questions.map(({ id }) => [id, Number(formData.get(id))]));
                void edit((current) => gradeContestEssays(current, account, attempt.id, scores), 'Đã chấm bài tự luận.');
              }}>
                {questions.map((question) => (
                  <div key={question.id} className={styles.stack}>
                    <p className="font-semibold">{question.prompt}</p>
                    {question.essayGuideline && <p className={styles.hint}>{question.essayGuideline}</p>}
                    <p className="whitespace-pre-wrap">{attempt.answers[question.id]}</p>
                    <Field label={`Điểm câu hỏi: ${question.prompt}`}><input name={question.id} type="number" required min={0} max={100} step="any" /></Field>
                  </div>
                ))}
                <button className={styles.primary}>Lưu điểm tự luận</button>
              </OfficeForm>
            </details>
          ))}
        </Section>
      )}

      <div className={styles.kanban4} aria-label="Bảng biên soạn cuộc thi">
        <section className={styles.kanbanCol} aria-label="Cột Bản thảo">
          <div className={styles.kanbanColHead}>
            <h2>Bản thảo</h2>
            <span className={styles.tagChip}><span className="eiu-serif-number">{drafts.length}</span></span>
          </div>
          <div className={styles.kanbanList}>
            {drafts.length ? (
              drafts.map((item) => (
                <article key={item.id} className={styles.kanbanCard}>
                  <span className={styles.kanbanCardTitle}>{item.title}</span>
                  <div className={styles.kanbanCardMeta}>
                    <span className="eiu-serif-number">{item.contestQuestions?.length || 1} câu · {item.durationMinutes ?? 15} phút</span>
                  </div>
                  <div className={styles.kanbanHoverActions}>
                    <Link href={`/workspace/editor?kind=contest&id=${item.id}`} className={styles.kanbanMiniBtn}>
                      <Pencil size={12} className="inline mr-1" aria-hidden="true" />
                      Sửa
                    </Link>
                    <button
                      type="button"
                      className={styles.kanbanMiniPrimary}
                      onClick={() =>
                        void edit(
                          (current) => transitionContent(current, account, item.id, 'Trình duyệt'),
                          'Đã gửi duyệt cuộc thi.'
                        )
                      }
                    >
                      <Send size={12} className="inline mr-1" aria-hidden="true" />
                      Gửi duyệt
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <Empty>Chưa có bản thảo.</Empty>
            )}
          </div>
        </section>

        <section className={styles.kanbanCol} aria-label="Cột Chờ duyệt">
          <div className={styles.kanbanColHead}>
            <h2>Chờ duyệt</h2>
            <span className={styles.tagChip}><span className="eiu-serif-number">{inReview.length}</span></span>
          </div>
          <div className={styles.kanbanList}>
            {inReview.length ? (
              inReview.map((item) => (
                <article key={item.id} className={styles.kanbanCard}>
                  <button
                    type="button"
                    className={`${styles.kanbanCardTitle} text-left hover:underline cursor-pointer`}
                    onClick={() => setDetailId(item.id)}
                  >
                    {item.title}
                  </button>
                  <div className={styles.kanbanCardMeta}><span className="eiu-serif-date">{dayLabel(item.date)}</span></div>
                  <div>
                    <Status value="review" />
                  </div>
                </article>
              ))
            ) : (
              <Empty>Chưa có cuộc thi chờ duyệt.</Empty>
            )}
          </div>
        </section>

        <section className={styles.kanbanCol} aria-label="Cột Cần chỉnh sửa">
          <div className={styles.kanbanColHead}>
            <h2>Cần chỉnh sửa</h2>
            <span className={styles.tagChip}><span className="eiu-serif-number">{needsRevision.length}</span></span>
          </div>
          <div className={styles.kanbanList}>
            {needsRevision.length ? (
              needsRevision.map((item) => (
                <article key={item.id} className={styles.kanbanCard}>
                  <span className={styles.kanbanCardTitle}>{item.title}</span>
                  {item.history.at(-1)?.note && (
                    <div className="text-xs bg-rose-50 border border-rose-200 p-2 text-rose-950">
                      {item.history.at(-1)?.note}
                    </div>
                  )}
                  <div className={styles.kanbanHoverActions}>
                    <Link
                      href={`/workspace/editor?kind=contest&id=${item.id}`}
                      className={styles.kanbanMiniPrimary}
                    >
                      <Pencil size={12} className="inline mr-1" aria-hidden="true" />
                      Chỉnh sửa
                    </Link>
                  </div>
                </article>
              ))
            ) : (
              <Empty>Không có mục cần chỉnh sửa.</Empty>
            )}
          </div>
        </section>

        <section className={styles.kanbanCol} aria-label="Cột Kết quả">
          <div className={styles.kanbanColHead}>
            <h2>Kết quả</h2>
            <span className={styles.tagChip}><span className="eiu-serif-number">{results.length}</span></span>
          </div>
          <div className={styles.kanbanList}>
            {results.length ? (
              results.map((item) => (
                <article key={item.id} className={styles.kanbanCard} data-hover-actions="true">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      className={`${styles.kanbanCardTitle} text-left hover:underline cursor-pointer`}
                      onClick={() => setDetailId(item.id)}
                    >
                      {item.title}
                    </button>
                    <Status value={item.status} label={contentStatusLabel(state, item)} />
                  </div>
                  <div className={styles.kanbanHoverActions}>
                    {item.status === 'approved' && (
                      <button
                        type="button"
                        className={styles.kanbanMiniPrimary}
                        onClick={() =>
                          void edit(
                            (current) => transitionContent(current, account, item.id, 'Công bố'),
                            'Đã công bố cuộc thi.'
                          )
                        }
                      >
                        Công bố
                      </button>
                    )}
                    {item.status !== 'approved' && <button
                      type="button"
                      className={styles.kanbanMiniBtn}
                      onClick={() =>
                        void edit(
                          (current) => ({
                            ...current,
                            content: current.content.map((c) =>
                              c.id === item.id ? { ...c, resultDismissed: true } : c
                            ),
                          }),
                          'Đã ẩn thẻ khỏi cột Kết quả.'
                        )
                      }
                    >
                      <Check size={12} className="inline mr-1" aria-hidden="true" />
                      Ẩn kết quả
                    </button>}
                  </div>
                </article>
              ))
            ) : (
              <Empty>Chưa có kết quả duyệt mới.</Empty>
            )}
          </div>
        </section>
      </div>

      <Section
        title="Cuộc thi trực tuyến đã công bố"
        side={<span className={styles.hint}><span className="eiu-serif-number">{allGridContests.length} cuộc thi</span></span>}
      >
        <div className={styles.padded}>
          {pageItems.length ? (
            <div className={styles.adminGrid3}>
              {pageItems.map((contest) => {
                return (
                  <article key={contest.id} className={styles.portalCard}>
                    <div>
                      <div className={`${styles.portalCardHeader} eiu-arch-pattern`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 bg-[var(--eiu-cyan-badge)] text-[var(--eiu-navy-deep)] font-eiu-display text-[10px] font-extrabold uppercase">
                            {contest.sv5tCriterion}
                          </span>
                          <Image src="/images/hsv-logo.png" width={22} height={22} alt="HSV" />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-[var(--eiu-sand)]">
                          <span className="truncate">{contest.topic}</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock size={11} aria-hidden="true" />
                            <span className="eiu-serif-date">{contest.durationMinutes} phút</span>
                          </span>
                        </div>
                      </div>
                      <div className={styles.portalCardBody}>
                        <h3>{contest.title}</h3>
                        <p>
                          <span className="eiu-serif-number">{contest.questionCount} câu · Đạt {contest.passScore}% · {contest.participantsCount} lượt</span>
                        </p>
                      </div>
                    </div>
                    <div className={styles.portalCardFooter}>
                      <Link href={`/cuoc-thi?contest=${contest.id}`} className={`${styles.inlineLink} text-xs`}>
                        Mở phòng thi
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          className={styles.kanbanMiniDanger}
                          aria-label={`Gỡ công bố ${contest.title}`}
                          onClick={() => setWithdrawal(contest)}
                        >
                          Gỡ công bố
                        </button>
                      </div>
                    </div>
                    {state.publicationHistory?.[contest.id]?.length ? (
                      <div className={styles.padded}><PublicationHistory state={state} id={contest.id} /></div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          ) : (
            <Empty>Chưa có cuộc thi nào.</Empty>
          )}

          {totalPages > 1 && (
            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                type="button"
                className={styles.secondary}
                disabled={safePage <= 1}
                onClick={() => setPage(safePage - 1)}
              >
                Trước
              </button>
              <span className="px-3 text-sm font-semibold text-[var(--eiu-navy-primary)]">
                <span className="eiu-serif-number">Trang {safePage} / {totalPages}</span>
              </span>
              <button
                type="button"
                className={styles.secondary}
                disabled={safePage >= totalPages}
                onClick={() => setPage(safePage + 1)}
              >
                Sau
              </button>
            </div>
          )}
        </div>
      </Section>

      <Modal open={Boolean(detailContest)} wide title="Chi tiết cuộc thi" onClose={() => setDetailId(null)}>
        {detailContest && <ContentDetail account={account} state={state} item={detailContest} />}
      </Modal>
    </div>
  );
}
