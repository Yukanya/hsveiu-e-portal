'use client';

import React from 'react';
import Link from 'next/link';
import { AWARD_PROGRAMS, ONLINE_CONTESTS } from '@/data/mock-data';
import {
  ContestAttemptRecord,
  ContestCard,
  getContestCardMeta,
} from '@/components/shared/contest-system';
import { DeterministicQrCode } from '@/components/shared/deterministic-qr';
import type { PortalPersonaState } from '@/lib/portal-storage';
import type { PortalTabId } from '@/components/portal/tabs/overview-sv5t-tabs';
import type {
  AwardProgramCategory,
  AwardProgramItem,
  EventItem,
  IssuedCertificateRecord,
  OnlineContestItem,
  StaffMember,
} from '@/types';
import {
  ArrowRight,
  Calendar,
  ExternalLink,
  FileText,
  MapPin,
  Printer,
} from 'lucide-react';

interface ApplicationsActivitiesAndCertsTabsProps {
  activeTab: PortalTabId;
  currentPersona: StaffMember;
  portalState: PortalPersonaState;
  awardFilter: 'ALL' | AwardProgramCategory | 'SUBMITTED';
  setAwardFilter: React.Dispatch<
    React.SetStateAction<'ALL' | AwardProgramCategory | 'SUBMITTED'>
  >;
  setActiveAwardProgram: React.Dispatch<React.SetStateAction<AwardProgramItem | null>>;
  activitySubFilter: 'ALL' | 'EVENTS' | 'QUIZ';
  setActivitySubFilter: React.Dispatch<React.SetStateAction<'ALL' | 'EVENTS' | 'QUIZ'>>;
  portalQuizFilter: 'ALL' | 'OPEN' | 'PASSED' | 'ENDED';
  setPortalQuizFilter: React.Dispatch<
    React.SetStateAction<'ALL' | 'OPEN' | 'PASSED' | 'ENDED'>
  >;
  registeredEvents: EventItem[];
  handleCancelRegisteredEvent: (eventId: string) => void;
  contestAttempts: Record<string, ContestAttemptRecord>;
  passedContests: OnlineContestItem[];
  setActiveModalContest: React.Dispatch<React.SetStateAction<OnlineContestItem | null>>;
  setQrModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setSupportModalState: React.Dispatch<
    React.SetStateAction<{
      open: boolean;
      prefillCategory?: string;
      prefillContent?: string;
    }>
  >;
  personalCerts: IssuedCertificateRecord[];
  certVolunteerDays: number;
  setPreviewCert: React.Dispatch<React.SetStateAction<IssuedCertificateRecord | null>>;
  setTranscriptOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export function ApplicationsActivitiesAndCertsTabs({
  activeTab,
  currentPersona,
  portalState,
  awardFilter,
  setAwardFilter,
  setActiveAwardProgram,
  activitySubFilter,
  setActivitySubFilter,
  portalQuizFilter,
  setPortalQuizFilter,
  registeredEvents,
  handleCancelRegisteredEvent,
  contestAttempts,
  passedContests,
  setActiveModalContest,
  setQrModalOpen,
  setSupportModalState,
  personalCerts,
  certVolunteerDays,
  setPreviewCert,
  setTranscriptOpen,
}: ApplicationsActivitiesAndCertsTabsProps) {
  return (
    <>
        {/* ------------------------------------------------------------------
            TAB 3: XÉT CHỌN HỒ SƠ (DANH HIỆU, KHEN THƯỞNG, HỌC BỔNG AUTO-FILL)
           ------------------------------------------------------------------ */}
        {activeTab === 'applications' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div
                role="group"
                aria-label="Lọc đợt xét chọn hồ sơ"
                className="flex flex-wrap items-center gap-2"
              >
                {(
                  [
                    { id: 'ALL', label: `Tất cả (${AWARD_PROGRAMS.length})` },
                    { id: 'DANH_HIEU', label: 'Danh hiệu' },
                    { id: 'KHEN_THUONG', label: 'Khen thưởng' },
                    { id: 'HOC_BONG', label: 'Học bổng' },
                    {
                      id: 'SUBMITTED',
                      label: `Đã nộp (${portalState.awardApplications.length})`,
                    },
                  ] as const
                ).map((pill) => {
                  const active = awardFilter === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setAwardFilter(pill.id)}
                      className={`min-h-[44px] sm:min-h-[36px] px-4 py-1.5 rounded-full text-xs font-bold font-eiu-display cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#C10230] text-white'
                          : 'bg-slate-100 text-[#133F68] hover:bg-[#EAE3D2]'
                      }`}
                    >
                      {pill.label}
                    </button>
                  );
                })}
              </div>

              <span className="text-xs text-slate-600">
                Hỗ trợ tự động điền thông tin từ Hồ sơ Hội viên
              </span>
            </div>

            {(() => {
              const filteredPrograms = AWARD_PROGRAMS.filter((prog) => {
                if (awardFilter === 'ALL') return true;
                if (awardFilter === 'SUBMITTED') {
                  return portalState.awardApplications.some(
                    (a) => a.programId === prog.id
                  );
                }
                return prog.category === awardFilter;
              });

              if (filteredPrograms.length === 0) {
                return (
                  <div className="bg-white border border-slate-200 p-8 text-center space-y-3">
                    <p className="text-sm font-bold text-[#133F68] font-eiu-display">
                      Bạn chưa nộp hồ sơ nào trong nhóm lọc này
                    </p>
                    <button
                      type="button"
                      onClick={() => setAwardFilter('ALL')}
                      className="min-h-[44px] sm:min-h-[38px] px-4 py-2 bg-[#133F68] text-white text-xs font-bold rounded-full font-eiu-display cursor-pointer"
                    >
                      Xem tất cả đợt xét chọn
                    </button>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredPrograms.map((prog) => {
                    const submitted = portalState.awardApplications.find(
                      (a) => a.programId === prog.id
                    );
                    const isOpen = prog.status === 'OPEN';

                    return (
                      <article
                        key={prog.id}
                        className="bg-white border border-slate-200 border-t-2 border-t-[#133F68] p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="text-base font-bold text-[#133F68] font-eiu-display leading-snug">
                              {prog.title}
                            </h3>
                            <span
                              className={`px-2.5 py-0.5 text-[11px] font-bold shrink-0 ${
                                submitted
                                  ? 'bg-[#51803A] text-white'
                                  : isOpen
                                  ? 'bg-[#0054A6]/10 text-[#0054A6]'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {submitted
                                ? 'Đã nộp hồ sơ'
                                : isOpen
                                ? 'Đang mở'
                                : 'Sắp mở'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                            <span className="px-2 py-0.5 bg-[#EAE3D2] text-[#133F68] font-bold">
                              {prog.categoryLabel}
                            </span>
                            <span>{prog.issuingBody}</span>
                            <span aria-hidden="true">•</span>
                            <span className="font-eiu-serif font-bold text-[#C10230]">
                              Hạn: {prog.deadline}
                            </span>
                          </div>

                          <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                            {prog.summary}
                          </p>

                          <div className="bg-[#F8FAFC] border border-slate-200 p-3 space-y-1 text-xs">
                            <div className="font-bold text-[#133F68]">
                              Tiêu chuẩn nổi bật
                            </div>
                            <ul className="list-disc pl-4 space-y-1 text-slate-700">
                              {prog.requirements.slice(0, 3).map((req) => (
                                <li key={req}>{req}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs text-slate-600">
                            {submitted
                              ? `Mã hồ sơ: ${submitted.id}`
                              : `Tự động điền sẵn ${personalCerts.length + portalState.externalEvidences.length} minh chứng`}
                          </span>

                          {isOpen ? (
                            <button
                              type="button"
                              onClick={() => setActiveAwardProgram(prog)}
                              className={`min-h-[44px] sm:min-h-[38px] px-4 py-2 text-xs font-bold uppercase tracking-wider font-eiu-display cursor-pointer transition-colors ${
                                submitted
                                  ? 'bg-[#51803A] hover:bg-[#3f662d] text-white'
                                  : 'bg-[#0054A6] hover:bg-[#133F68] text-white'
                              }`}
                            >
                              {submitted
                                ? 'Xem hồ sơ đã gửi'
                                : 'Làm hồ sơ trực tuyến'}
                            </button>
                          ) : (
                            <span className="min-h-[38px] inline-flex items-center px-3.5 py-2 bg-slate-100 text-slate-600 text-xs font-bold font-eiu-display">
                              Chưa mở cổng nộp
                            </span>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* ------------------------------------------------------------------
            TAB 4: SỰ KIỆN VÀ CUỘC THI
           ------------------------------------------------------------------ */}
        {activeTab === 'activities' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div
                role="group"
                aria-label="Lọc mục hoạt động"
                className="flex flex-wrap items-center gap-2"
              >
                {(
                  [
                    { id: 'ALL', label: 'Tất cả hoạt động' },
                    {
                      id: 'EVENTS',
                      label: `Sự kiện của tôi (${registeredEvents.length + personalCerts.length})`,
                    },
                    {
                      id: 'QUIZ',
                      label: `Cuộc thi trực tuyến (${ONLINE_CONTESTS.length})`,
                    },
                  ] as const
                ).map((item) => {
                  const active = activitySubFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setActivitySubFilter(item.id)}
                      className={`min-h-[44px] sm:min-h-[36px] px-4 py-1.5 rounded-full text-xs font-bold font-eiu-display cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#C10230] text-white'
                          : 'bg-slate-100 text-[#133F68] hover:bg-[#EAE3D2]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <Link
                href="/su-kien"
                className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 text-xs font-bold text-[#0054A6] hover:text-[#C10230] font-eiu-display"
              >
                <span>Khám phá sự kiện đang mở</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {activitySubFilter !== 'QUIZ' && (
              <div className="space-y-6">
                {/* 1. Vé QR sự kiện đã đăng ký */}
                <section className="bg-white border border-slate-200 border-t-2 border-t-[#0054A6]">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-[#133F68] font-eiu-display">
                      Vé QR sự kiện đã đăng ký ({registeredEvents.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setQrModalOpen(true)}
                      className="text-xs font-bold text-[#0054A6] hover:text-[#C10230] cursor-pointer"
                    >
                      Mở QR Hội viên
                    </button>
                  </div>

                  {registeredEvents.length > 0 ? (
                    <div className="divide-y divide-slate-200">
                      {registeredEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-start gap-4 min-w-0">
                            <div className="border-2 border-[#133F68] p-1 bg-white shrink-0">
                              <DeterministicQrCode
                                value={`CHECKIN:${ev.id}:${currentPersona.studentId}`}
                                size={64}
                                label={`Vé QR sự kiện ${ev.title}`}
                              />
                            </div>
                            <div className="space-y-1 text-xs min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="px-2 py-0.5 bg-[#51803A] text-white text-[11px] font-bold">
                                  Đã đăng ký
                                </span>
                                <span className="px-2 py-0.5 bg-[#EAE3D2] text-[#133F68] text-[11px] font-bold font-eiu-serif">
                                  +{ev.baseVolunteerDays.toFixed(1)} ngày TN
                                </span>
                                {ev.hasTrainingPoints && (
                                  <span className="px-2 py-0.5 bg-[#FCB900] text-[#02294E] text-[11px] font-bold font-eiu-serif">
                                    +{ev.trainingPoints ?? 1} ĐRL
                                  </span>
                                )}
                              </div>
                              <h3 className="text-sm font-bold text-[#133F68] font-eiu-display leading-snug">
                                {ev.title}
                              </h3>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600">
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5 text-[#8E6D3E]" />
                                  {ev.location}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5 text-[#0054A6]" />
                                  {new Date(ev.startTime).toLocaleDateString('vi-VN')}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2 shrink-0">
                            <Link
                              href={`/su-kien?event=${encodeURIComponent(ev.id)}`}
                              className="min-h-[44px] sm:min-h-[36px] inline-flex items-center justify-center gap-1 px-3.5 py-1.5 bg-[#133F68] hover:bg-[#0054A6] text-white text-xs font-bold uppercase font-eiu-display"
                            >
                              <span>Chi tiết</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleCancelRegisteredEvent(ev.id)}
                              className="min-h-[44px] sm:min-h-[34px] px-3 py-1 border border-slate-300 hover:border-[#C10230] text-slate-700 hover:text-[#C10230] text-[11px] font-bold uppercase font-eiu-display cursor-pointer"
                            >
                              Hủy đăng ký
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-xs sm:text-[13px] text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <span>
                        Chưa có vé sự kiện nào đang chờ điểm danh. Đăng ký tham gia sự kiện tại EIU để nhận mã QR tại đây.
                      </span>
                      <Link
                        href="/su-kien"
                        className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#133F68] hover:bg-[#0054A6] text-white text-xs font-bold uppercase font-eiu-display shrink-0"
                      >
                        <span>Mở Lịch Sự kiện</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  )}
                </section>

                {/* 2. Lịch sử hoạt động đã công nhận + Đối soát điểm danh */}
                <section className="bg-white border border-slate-200 border-t-2 border-t-[#133F68]">
                  <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-[#133F68] font-eiu-display">
                      Lịch sử hoạt động đã công nhận ({personalCerts.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        setSupportModalState({
                          open: true,
                          prefillCategory:
                            'Quy đổi Ngày tình nguyện và Cấp Giấy chứng nhận',
                          prefillContent:
                            'Tôi đã tham gia quét QR điểm danh sự kiện nhưng chưa thấy cập nhật trên hệ thống. Nhờ Ban Kiểm tra hỗ trợ đối soát: ',
                        })
                      }
                      className="min-h-[40px] sm:min-h-[34px] px-3 py-1 border border-slate-300 hover:border-[#0054A6] text-[#133F68] text-xs font-semibold cursor-pointer"
                    >
                      Báo thiếu điểm danh
                    </button>
                  </div>

                  {personalCerts.length > 0 ? (
                    <div className="divide-y divide-slate-200 text-xs sm:text-[13px]">
                      {personalCerts.map((cert) => (
                        <div
                          key={cert.id}
                          className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <h3 className="font-bold text-[#133F68] font-eiu-display">
                              {cert.eventTitle}
                            </h3>
                            <div className="text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                              <span>{cert.roleTitle}</span>
                              <span className="font-eiu-serif font-bold text-[#51803A]">
                                +{cert.volunteerDays.toFixed(1)} ngày tình nguyện
                              </span>
                              <span className="font-eiu-serif text-slate-500">
                                {cert.decisionNumber} ({cert.decisionDate})
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setSupportModalState({
                                open: true,
                                prefillCategory:
                                  'Quy đổi Ngày tình nguyện và Cấp Giấy chứng nhận',
                                prefillContent: `Đề nghị đối soát thông tin điểm danh / ngày tình nguyện cho chương trình "${cert.eventTitle}" (Mã GCN: ${cert.certCode}): `,
                              })
                            }
                            className="min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 border border-slate-300 hover:border-[#0054A6] text-[#133F68] text-xs font-semibold shrink-0 cursor-pointer self-start sm:self-center"
                          >
                            Đối soát điểm danh
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-xs text-slate-600">
                      Chưa ghi nhận hoạt động công nhận nào trong học kỳ này.
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* 3. Cuộc thi trắc nghiệm trực tuyến */}
            {activitySubFilter !== 'EVENTS' && (
              <section className="space-y-4">
                <div className="bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        { id: 'ALL', label: `Tất cả (${ONLINE_CONTESTS.length})` },
                        { id: 'OPEN', label: 'Đang mở thi' },
                        { id: 'PASSED', label: `Đã đạt (${passedContests.length})` },
                        { id: 'ENDED', label: 'Đã kết thúc' },
                      ] as const
                    ).map((pill) => {
                      const active = portalQuizFilter === pill.id;
                      return (
                        <button
                          key={pill.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setPortalQuizFilter(pill.id)}
                          className={`min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 rounded-full text-xs font-bold font-eiu-display cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#133F68] text-white'
                              : 'bg-slate-100 text-[#133F68] hover:bg-[#EAE3D2]'
                          }`}
                        >
                          {pill.label}
                        </button>
                      );
                    })}
                  </div>

                  <Link
                    href="/cuoc-thi"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0054A6] hover:text-[#C10230] font-eiu-display"
                  >
                    <span>Trang Cuộc thi đầy đủ</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {(() => {
                  const visibleContests = ONLINE_CONTESTS.filter((c) => {
                    const meta = getContestCardMeta(c);
                    if (portalQuizFilter === 'OPEN') return meta.isOpen;
                    if (portalQuizFilter === 'PASSED')
                      return Boolean(contestAttempts[c.id]?.passed);
                    if (portalQuizFilter === 'ENDED')
                      return meta.label === 'Đã kết thúc';
                    return true;
                  });

                  if (visibleContests.length === 0) {
                    return (
                      <div className="bg-white border border-slate-200 p-8 text-center space-y-3">
                        <p className="text-sm font-bold text-[#133F68] font-eiu-display">
                          Chưa có cuộc thi nào trong mục lọc này
                        </p>
                        <button
                          type="button"
                          onClick={() => setPortalQuizFilter('ALL')}
                          className="min-h-[44px] sm:min-h-[38px] px-4 py-2 bg-[#133F68] text-white text-xs font-bold rounded-full font-eiu-display cursor-pointer"
                        >
                          Xem tất cả cuộc thi
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {visibleContests.map((contest) => (
                        <ContestCard
                          key={contest.id}
                          contest={contest}
                          attempt={contestAttempts[contest.id]}
                          onOpenModal={setActiveModalContest}
                        />
                      ))}
                    </div>
                  );
                })()}
              </section>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------
            TAB 5: KHO GIẤY CHỨNG NHẬN VÀ BẢNG TỔNG HỢP NGOẠI KHÓA
           ------------------------------------------------------------------ */}
        {activeTab === 'certificates' && (
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 border-t-2 border-t-[#133F68] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-base sm:text-lg font-bold text-[#133F68] font-eiu-display">
                  Kho Giấy chứng nhận điện tử ({personalCerts.length})
                </h2>
                <p className="text-xs sm:text-[13px] text-slate-600">
                  Tổng ngày tình nguyện từ các quyết định công nhận:{' '}
                  <strong className="font-eiu-serif text-[#51803A]">
                    +{certVolunteerDays.toFixed(1)} ngày
                  </strong>{' '}
                  • Toàn bộ giấy chứng nhận có mã QR xác thực chống làm giả.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  href={`/tra-cuu-gcn?q=${encodeURIComponent(
                    currentPersona.studentId !== '-' ? currentPersona.studentId : ''
                  )}`}
                  className="min-h-[44px] sm:min-h-[38px] px-4 py-2 border border-slate-300 hover:border-[#133F68] text-[#133F68] text-xs font-bold font-eiu-display inline-flex items-center gap-1.5"
                >
                  <span>Cổng tra cứu công khai</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>

                <button
                  type="button"
                  onClick={() => setTranscriptOpen(true)}
                  className="min-h-[44px] sm:min-h-[38px] px-5 py-2 bg-[#133F68] hover:bg-[#0054A6] text-white text-xs font-bold uppercase tracking-wider font-eiu-display inline-flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-[#FCB900]" />
                  <span>Xuất Bảng tổng hợp Hoạt động Ngoại khóa</span>
                </button>
              </div>
            </section>

            {personalCerts.length > 0 ? (
              <div className="grid grid-cols-1 gap-4">
                {personalCerts.map((cert) => (
                  <article
                    key={cert.id}
                    className="bg-white border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-2.5 py-0.5 bg-[#133F68] text-white font-eiu-serif font-bold">
                          {cert.certCode}
                        </span>
                        <span className="font-eiu-serif text-[#0054A6] font-bold">
                          {cert.decisionNumber} ({cert.decisionDate})
                        </span>
                        <span className="px-2 py-0.5 bg-[#EAE3D2] text-[#133F68] font-eiu-serif font-bold">
                          +{cert.volunteerDays.toFixed(1)} ngày TN
                        </span>
                      </div>

                      <h3 className="text-sm sm:text-base font-bold text-[#133F68] font-eiu-display">
                        {cert.eventTitle}
                      </h3>

                      <div className="text-xs text-slate-600">
                        Vai trò: <strong>{cert.roleTitle}</strong> • Đơn vị:{' '}
                        <span>{cert.unitName}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewCert(cert)}
                        className="min-h-[44px] sm:min-h-[38px] px-4 py-2 bg-[#0054A6] hover:bg-[#133F68] text-white text-xs font-bold uppercase tracking-wider font-eiu-display inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <FileText className="w-4 h-4" />
                        <span>Xem Giấy chứng nhận</span>
                      </button>

                      <Link
                        href={`/tra-cuu-gcn?q=${encodeURIComponent(cert.certCode)}`}
                        className="min-h-[44px] sm:min-h-[38px] px-3.5 py-2 border border-slate-300 hover:border-[#133F68] text-[#133F68] text-xs font-bold inline-flex items-center gap-1"
                      >
                        <span>Xác thực QR</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="bg-white border border-slate-200 p-8 text-center space-y-2 text-xs text-slate-600">
                <p>Chưa có Giấy chứng nhận nào được ban hành cho tài khoản này.</p>
                <p>
                  Sau khi hoàn tất sự kiện, Ban Thư ký sẽ ban hành Quyết định và kích hoạt Giấy chứng nhận trong vòng 07 ngày làm việc.
                </p>
              </div>
            )}
          </div>
        )}
    </>
  );
}
