'use client';

import { UploadImage } from '@/components/shared/operation-upload';
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Check, Pencil, Plus, Send } from 'lucide-react';
import { NEWS_POSTS } from '@/data/mock-data';
import { formatDateDot } from '@/lib/domain-utils';
import { contentStatusLabel, dayLabel } from '@/lib/operations/model';
import type { Account, OperationsState } from '@/lib/operations/model';
import { publicCatalog, publicNews } from '@/lib/operations/public-content';
import { transitionContent } from '@/lib/operations/workflows';
import { Empty, Modal, Section, Status, styles, useChange } from './ui';
import { ContentDetail } from './workspace-review';
import { PublicationControls, PublicationHistory } from './workspace-publication';

const PER_PAGE = 12;

export function NewsManagerPanel({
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

  const newsItems = state.content.filter((item) => item.kind === 'news');
  const detailItem = newsItems.find((item) => item.id === detailId);
  const drafts = newsItems.filter((item) => item.status === 'draft');
  const inReview = newsItems.filter((item) => item.status === 'review');
  const needsRevision = newsItems.filter((item) => item.status === 'returned');
  const results = newsItems.filter(
    (item) => item.status === 'approved' || (['published', 'rejected'].includes(item.status) && !item.resultDismissed)
  );

  const dynamicPublished = publicNews(state);
  const staticPublished = publicCatalog(state, NEWS_POSTS, true);
  const allGridPosts = [...dynamicPublished, ...staticPublished];

  const totalPages = Math.max(1, Math.ceil(allGridPosts.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageItems = allGridPosts.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);


  return (
    <div className={styles.stack}>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 px-4 py-3">
        <p className="text-slate-600 text-xs sm:text-sm">
          Theo dõi bản thảo, yêu cầu chỉnh sửa và tin đã công bố.
        </p>
        <Link href="/workspace/editor?kind=news" className={styles.primary}>
          <Plus size={16} aria-hidden="true" />
          Thêm tin mới
        </Link>
      </div>

      {feedback}
      <PublicationControls account={account} state={state} kind="news" selected={withdrawal} onClose={() => setWithdrawal(null)} />

      {/* BẢNG KANBAN 4 CỘT */}
      <div className={styles.kanban4} aria-label="Bảng biên tập tin tức">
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
                  <div className={styles.kanbanCardMeta}><span className="eiu-serif-date">{dayLabel(item.date)}</span></div>
                  <div className={styles.kanbanHoverActions}>
                    <Link href={`/workspace/editor?kind=news&id=${item.id}`} className={styles.kanbanMiniBtn}>
                      <Pencil size={12} className="inline mr-1" aria-hidden="true" />
                      Sửa
                    </Link>
                    <button
                      type="button"
                      className={styles.kanbanMiniPrimary}
                      onClick={() =>
                        void edit(
                          (current) => transitionContent(current, account, item.id, 'Trình duyệt'),
                          'Đã gửi duyệt bài viết.'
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
              <Empty>Chưa có tin chờ duyệt.</Empty>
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
              needsRevision.map((item) => {
                const note = item.history.at(-1)?.note;
                return (
                  <article key={item.id} className={styles.kanbanCard}>
                    <span className={styles.kanbanCardTitle}>{item.title}</span>
                    {note && (
                      <div className="text-xs bg-rose-50 border border-rose-200 p-2 text-rose-950">
                        <strong>Ghi chú:</strong> {note}
                      </div>
                    )}
                    <div className={styles.kanbanHoverActions}>
                      <Link
                        href={`/workspace/editor?kind=news&id=${item.id}`}
                        className={styles.kanbanMiniPrimary}
                      >
                        <Pencil size={12} className="inline mr-1" aria-hidden="true" />
                        Chỉnh sửa
                      </Link>
                    </div>
                  </article>
                );
              })
            ) : (
              <Empty>Không có bài cần chỉnh sửa.</Empty>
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
                  {item.status === 'rejected' && item.history.at(-1)?.note && (
                    <div className="text-xs text-rose-900">{item.history.at(-1)?.note}</div>
                  )}
                  <div className={styles.kanbanHoverActions}>
                    {item.status === 'approved' && (
                      <button
                        type="button"
                        className={styles.kanbanMiniPrimary}
                        onClick={() =>
                          void edit(
                            (current) => transitionContent(current, account, item.id, 'Công bố'),
                            'Đã công bố tin tức lên cổng thông tin.'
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

      {/* LƯỚI TIN TỨC 3x4 (12 TIN / TRANG) */}
      <Section
        title="Bản tin đã công bố trên Cổng thông tin"
        side={<span className={styles.hint}><span className="eiu-serif-number">{allGridPosts.length} bài viết</span></span>}
      >
        <div className={styles.padded}>
          {pageItems.length ? (
            <div className={styles.adminGrid3}>
              {pageItems.map((post) => {
                return (
                  <article key={post.id} className={styles.portalCard}>
                    <div>
                      <div className={`${styles.portalCardHeader} eiu-arch-pattern`}>
                        {post.imageUrl && (
                          <UploadImage
                            src={post.imageUrl}
                            alt=""
                            className="absolute inset-0 w-full h-full object-cover opacity-35"
                          />
                        )}
                        <div className="relative z-10 flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 bg-[var(--eiu-cyan-badge)] text-[var(--eiu-navy-deep)] font-eiu-display text-[10px] font-extrabold uppercase">
                            {post.categoryLabel}
                          </span>
                          <Image src="/images/hsv-logo.png" width={24} height={24} alt="HSV" />
                        </div>
                        <div className="relative z-10 flex items-center justify-between text-[11px] text-[var(--eiu-sand)]">
                          <span className="truncate">{post.authorUnit}</span>
                          <span className="eiu-serif-date">{formatDateDot(post.publishedAt)}</span>
                        </div>
                      </div>
                      <div className={styles.portalCardBody}>
                        <h3>{post.title}</h3>
                        <p>{post.summary}</p>
                      </div>
                    </div>
                    <div className={styles.portalCardFooter}>
                      <Link href={`/tin-tuc/${post.slug}`} className={`${styles.inlineLink} text-xs`}>
                        Xem bài
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          className={styles.kanbanMiniDanger}
                          aria-label={`Gỡ công bố ${post.title}`}
                          onClick={() => setWithdrawal(post)}
                        >
                          Gỡ công bố
                        </button>
                      </div>
                    </div>
                    {state.publicationHistory?.[post.id]?.length ? (
                      <div className={styles.padded}><PublicationHistory state={state} id={post.id} /></div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          ) : (
            <Empty>Chưa có bản tin nào được công bố.</Empty>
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

      <Modal
        open={Boolean(detailItem)}
        wide
        title="Chi tiết tin tức"
        onClose={() => setDetailId(null)}
      >
        {detailItem && <ContentDetail account={account} state={state} item={detailItem} />}
      </Modal>
    </div>
  );
}
