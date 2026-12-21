'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Check, MapPin, Pencil, Plus, QrCode, Send } from 'lucide-react';
import { EVENT_ITEMS } from '@/data/mock-data';
import { contentStatusLabel, dayLabel } from '@/lib/operations/model';
import type { Account, Content, OperationsState } from '@/lib/operations/model';
import { publicCatalog, publicEvents } from '@/lib/operations/public-content';
import { transitionContent } from '@/lib/operations/workflows';
import { Empty, Modal, Section, Status, styles, useChange } from './ui';
import { Attendance, ContentDetail, officeHref } from './workspace-review';
import { PublicationControls, PublicationHistory } from './workspace-publication';

const PER_PAGE = 12;

export function EventsManagerPanel({
  account,
  state,
  initialId,
  navigate,
}: {
  account: Account;
  state: OperationsState;
  initialId?: string;
  navigate: (section: string, id?: string) => void;
}) {
  const { edit, feedback } = useChange();
  const [page, setPage] = useState(1);
  const [withdrawal, setWithdrawal] = useState<{ id: string; title: string } | null>(null);
  const [detailId, setDetailId] = useState<string | null>(initialId ?? null);
  const [attendanceEvent, setAttendanceEvent] = useState<Content | null>(null);

  const events = state.content.filter((item) => item.kind === 'event');
  const detailEvent = events.find((item) => item.id === detailId);
  const drafts = events.filter((item) => item.status === 'draft');
  const waitingApproval = events.filter((item) => item.status === 'review');
  const needsRevision = events.filter((item) => item.status === 'returned');

  const isCompletedEvent = (item: Content) =>
    item.status === 'published' &&
    (Boolean(item.completed) ||
      state.dossiers.some((d) => d.eventId === item.id && d.kind === 'certificate'));

  const approvedActive = events.filter(
    (item) => item.status === 'approved' || (item.status === 'published' && !isCompletedEvent(item))
  );
  const completedCol = events.filter((item) => isCompletedEvent(item) && !item.resultDismissed);

  const dynamicPublished = publicEvents(state);
  const staticPublished = publicCatalog(state, EVENT_ITEMS, true);
  const allGridEvents = [...dynamicPublished, ...staticPublished];

  const totalPages = Math.max(1, Math.ceil(allGridEvents.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageItems = allGridEvents.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);


  return (
    <div className={styles.stack}>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 px-4 py-3">
        <p className="text-slate-600 text-xs sm:text-sm">
          Quản lý quy trình duyệt sự kiện, mở điểm danh QR, đề nghị cấp GCN và danh sách sự kiện trên Cổng thông tin.
        </p>
        <Link href="/workspace/editor?kind=event" className={styles.primary}>
          <Plus size={16} aria-hidden="true" />
          Thêm sự kiện mới
        </Link>
      </div>

      {feedback}
      <PublicationControls account={account} state={state} kind="event" selected={withdrawal} onClose={() => setWithdrawal(null)} />

      {drafts.length > 0 && (
        <Section title="Bản nháp sự kiện đang soạn">
          <div className="flex flex-wrap gap-2.5 p-3">
            {drafts.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                <strong className="text-[var(--eiu-navy-deep)]">{item.title}</strong>
                <Link href={`/workspace/editor?kind=event&id=${item.id}`} className={styles.kanbanMiniBtn}>
                  Sửa
                </Link>
                <button
                  type="button"
                  className={styles.kanbanMiniPrimary}
                  onClick={() =>
                    void edit(
                      (current) => transitionContent(current, account, item.id, 'Trình duyệt'),
                      'Đã gửi duyệt sự kiện.'
                    )
                  }
                >
                  <Send size={12} className="inline mr-1" aria-hidden="true" />
                  Gửi duyệt
                </button>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* BẢNG KANBAN 4 CỘT SỰ KIỆN */}
      <div className={styles.kanban4} aria-label="Bảng quy trình sự kiện">
        <section className={styles.kanbanCol} aria-label="Cột Đang chờ duyệt">
          <div className={styles.kanbanColHead}>
            <h2>Đang chờ duyệt</h2>
            <span className={styles.tagChip}><span className="eiu-serif-number">{waitingApproval.length}</span></span>
          </div>
          <div className={styles.kanbanList}>
            {waitingApproval.length ? (
              waitingApproval.map((item) => (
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
              <Empty>Chưa có sự kiện chờ duyệt.</Empty>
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
                      href={`/workspace/editor?kind=event&id=${item.id}`}
                      className={styles.kanbanMiniPrimary}
                    >
                      <Pencil size={12} className="inline mr-1" aria-hidden="true" />
                      Chỉnh sửa
                    </Link>
                  </div>
                </article>
              ))
            ) : (
              <Empty>Không có sự kiện cần chỉnh sửa.</Empty>
            )}
          </div>
        </section>

        <section className={styles.kanbanCol} aria-label="Cột Công bố và điểm danh">
          <div className={styles.kanbanColHead}>
            <h2>Công bố và điểm danh</h2>
            <span className={styles.tagChip}><span className="eiu-serif-number">{approvedActive.length}</span></span>
          </div>
          <div className={styles.kanbanList}>
            {approvedActive.length ? (
              approvedActive.map((item) => (
                <article key={item.id} className={styles.kanbanCard}>
                  <button
                    type="button"
                    className={`${styles.kanbanCardTitle} text-left hover:underline cursor-pointer`}
                    onClick={() => setDetailId(item.id)}
                  >
                    {item.title}
                  </button>
                  <div className={styles.kanbanCardMeta}>{item.location || 'EIU'}</div>
                  <div className="flex items-center justify-between gap-2">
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
                            'Đã công bố sự kiện.'
                          )
                        }
                      >
                        Công bố
                      </button>
                    )}
                    {item.status === 'published' && (
                      <>
                        <button
                          type="button"
                          className={styles.kanbanMiniPrimary}
                          onClick={() => setAttendanceEvent(item)}
                        >
                          <QrCode size={12} className="inline mr-1" aria-hidden="true" />
                          Điểm danh và GCN
                        </button>
                        <button
                          type="button"
                          className={styles.kanbanMiniBtn}
                          onClick={() =>
                            void edit(
                              (current) => ({
                                ...current,
                                content: current.content.map((c) =>
                                  c.id === item.id ? { ...c, completed: true } : c
                                ),
                              }),
                              'Đã chuyển sự kiện sang cột Đã hoàn tất.'
                            )
                          }
                        >
                          Chuyển hoàn tất
                        </button>
                      </>
                    )}
                  </div>
                </article>
              ))
            ) : (
              <Empty>Chưa có sự kiện đã duyệt.</Empty>
            )}
          </div>
        </section>

        <section className={styles.kanbanCol} aria-label="Cột Đã hoàn tất">
          <div className={styles.kanbanColHead}>
            <h2>Đã hoàn tất</h2>
            <span className={styles.tagChip}><span className="eiu-serif-number">{completedCol.length}</span></span>
          </div>
          <div className={styles.kanbanList}>
            {completedCol.length ? (
              completedCol.map((item) => (
                <article key={item.id} className={styles.kanbanCard} data-hover-actions="true">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      className={`${styles.kanbanCardTitle} text-left hover:underline cursor-pointer`}
                      onClick={() => setDetailId(item.id)}
                    >
                      {item.title}
                    </button>
                    <span className={styles.status} data-status="done">
                      Đã hoàn tất
                    </span>
                  </div>
                  <div className={styles.kanbanCardMeta}><span className="eiu-serif-date">{dayLabel(item.date)}</span></div>
                  <div className={styles.kanbanHoverActions}>
                    <button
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
                          'Đã ẩn thẻ khỏi cột Hoàn tất.'
                        )
                      }
                    >
                      <Check size={12} className="inline mr-1" aria-hidden="true" />
                      Ẩn kết quả
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <Empty>Chưa có sự kiện hoàn tất.</Empty>
            )}
          </div>
        </section>
      </div>

      {/* LƯỚI SỰ KIỆN 3x4 */}
      <Section
        title="Sự kiện đã công bố trên Cổng thông tin"
        side={<span className={styles.hint}><span className="eiu-serif-number">{allGridEvents.length} sự kiện</span></span>}
      >
        <div className={styles.padded}>
          {pageItems.length ? (
            <div className={styles.adminGrid3}>
              {pageItems.map((ev) => {
                const dynContent = events.find((c) => c.id === ev.id);
                return (
                  <article key={ev.id} className={styles.portalCard}>
                    <div>
                      <div className={`${styles.portalCardHeader} eiu-arch-pattern`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 bg-[var(--eiu-cyan-badge)] text-[var(--eiu-navy-deep)] font-eiu-display text-[10px] font-extrabold uppercase">
                            {ev.sv5tCriterion}
                          </span>
                          {ev.baseVolunteerDays > 0 && (
                            <span className="px-2 py-0.5 bg-[var(--eiu-amber)] text-[var(--eiu-navy-deep)] font-bold text-[10px]">
                              <span className="eiu-serif-number">+{ev.baseVolunteerDays} ngày TN</span>
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-[var(--eiu-sand)]">
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin size={12} aria-hidden="true" />
                            {ev.location}
                          </span>
                          <Image src="/images/hsv-logo.png" width={22} height={22} alt="HSV" />
                        </div>
                      </div>
                      <div className={styles.portalCardBody}>
                        <h3>{ev.title}</h3>
                        <p>
                          <span className="eiu-serif-number">{ev.registeredCount}/{ev.maxParticipants || '∞'} đăng ký · {ev.statusTag || 'Đang mở'}</span>
                        </p>
                      </div>
                    </div>
                    <div className={styles.portalCardFooter}>
                      {dynContent ? (
                        <button
                          type="button"
                          className={styles.kanbanMiniPrimary}
                          onClick={() => setAttendanceEvent(dynContent)}
                        >
                          <QrCode size={12} className="inline mr-1" aria-hidden="true" />
                          Điểm danh
                        </button>
                      ) : (
                        <Link href={`/su-kien?event=${ev.id}`} className={`${styles.inlineLink} text-xs`}>
                          Xem trang
                        </Link>
                      )}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          className={styles.kanbanMiniDanger}
                          aria-label={`Gỡ công bố ${ev.title}`}
                          onClick={() => setWithdrawal(ev)}
                        >
                          Gỡ công bố
                        </button>
                      </div>
                    </div>
                    {state.publicationHistory?.[ev.id]?.length ? (
                      <div className={styles.padded}><PublicationHistory state={state} id={ev.id} /></div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          ) : (
            <Empty>Chưa có sự kiện nào.</Empty>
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

      <Modal open={Boolean(detailEvent)} wide title="Chi tiết sự kiện" onClose={() => setDetailId(null)}>
        {detailEvent && <ContentDetail account={account} state={state} item={detailEvent} />}
      </Modal>

      <Modal
        open={Boolean(attendanceEvent)}
        wide
        title={attendanceEvent ? `Điểm danh QR và GCN · ${attendanceEvent.title}` : 'Điểm danh'}
        onClose={() => setAttendanceEvent(null)}
      >
        {attendanceEvent && (
          <Attendance
            key={attendanceEvent.id}
            account={account}
            state={state}
            event={attendanceEvent}
            navigate={(sec, docId) => {
              setAttendanceEvent(null);
              navigate(sec, docId);
              if (typeof window === 'undefined') return;
              window.history.pushState(null, '', officeHref(sec, docId));
            }}
          />
        )}
      </Modal>
    </div>
  );
}
