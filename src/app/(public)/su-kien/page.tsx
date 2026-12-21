'use client';

import { SaveEvent } from '@/components/operations/save-event';

import { UploadNextImage } from '@/components/shared/operation-upload';
import React, {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { SubpageBanner } from '@/components/public/subpage-banner';
import { EVENT_ITEMS } from '@/data/mock-data';
import { publicCatalog, publicEvents } from '@/lib/operations/public-content';
import { saveMemberChange, useMember, useNotificationOpened, useOperations, usePreviewEntry } from '@/lib/operations/store';
import { PUBLIC_LINKS } from '@/lib/operations/public-links';
import { eventRegistration, withRegistrationCounts } from '@/lib/operations/member-data';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { usePublicDialogMotion } from '@/hooks/use-public-dialog-motion';
import {
  formatEventTimeRange,
  getEventCardMeta,
} from '@/lib/domain-utils';
import type { EventItem } from '@/types';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Search,
  Users,
  X,
} from 'lucide-react';

type CriteriaFilter = 'ALL' | EventItem['sv5tCriterion'];

const EVENT_CRITERIA_PILLS: { id: CriteriaFilter; label: string }[] = [
  { id: 'ALL', label: 'TẤT CẢ' },
  { id: 'Học tập tốt', label: 'HỌC TẬP TỐT' },
  { id: 'Đạo đức tốt', label: 'ĐẠO ĐỨC TỐT' },
  { id: 'Thể lực tốt', label: 'THỂ LỰC TỐT' },
  { id: 'Tình nguyện tốt', label: 'TÌNH NGUYỆN TỐT' },
  { id: 'Hội nhập tốt', label: 'HỘI NHẬP TỐT' },
];

const EVENTS_PER_PAGE = 12;
import { useEventClock } from '@/hooks/use-event-clock';

function matchesStatus(ev: EventItem, filter: string, nowMs: number | null): boolean {
  if (filter === 'ALL') return true;
  const meta = getEventCardMeta(ev, { nowMs });
  if (filter === 'OPEN_ALL') {
    return (
      meta.label === 'Đang mở đăng ký' ||
      meta.label === 'Còn 5 ngày' ||
      meta.label === 'Còn 2 ngày'
    );
  }
  return meta.label === filter;
}

function eventVolunteerDays(ev: EventItem) {
  return ev.preApprovalStatus === 'approved_3days_prior' ? ev.baseVolunteerDays : 0;
}

function matchesVolunteerDays(ev: EventItem, filter: string): boolean {
  if (filter === 'ALL') return true;
  const days = eventVolunteerDays(ev);
  if (filter === '0_1') return days >= 0 && days <= 1.0;
  if (filter === '1.5_2') return days >= 1.5 && days <= 2.0;
  if (filter === 'GT_2') return days > 2.0;
  return true;
}

function matchesTrainingPoints(ev: EventItem, filter: string): boolean {
  if (filter === 'ALL') return true;
  if (filter === 'YES') return Boolean(ev.hasTrainingPoints);
  if (filter === 'NO') return !ev.hasTrainingPoints;
  return true;
}

function matchesTimeSlot(ev: EventItem, filter: string): boolean {
  if (filter === 'ALL') return true;
  if (ev.timeSlot) return ev.timeSlot === filter;

  const s = new Date(ev.startTime);
  const e = new Date(ev.endTime);
  if (isNaN(s.getTime()) || isNaN(e.getTime())) return true;
  const isMultiDay = e.getTime() - s.getTime() > 24 * 60 * 60 * 1000;
  if (filter === 'MULTI_DAY') return isMultiDay;
  if (isMultiDay) return false;

  const [hours, minutes] = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(s).split(':').map(Number);
  const hour = hours + minutes / 60;
  if (filter === 'MORNING') return hour >= 6.0 && hour < 12.0;
  if (filter === 'AFTERNOON') return hour >= 12.0 && hour < 16.5;
  if (filter === 'EVENING') return hour >= 16.5 && hour < 22.0;
  return true;
}

function matchesLocationArea(ev: EventItem, filter: string): boolean {
  if (filter === 'ALL') return true;
  if (ev.locationArea === filter) return true;

  const loc = ev.location.toLowerCase();
  if (filter === 'EIU') {
    return loc.includes('eiu') || loc.includes('miền đông');
  }
  if (filter === 'HCM') {
    return (
      loc.includes('hồ chí minh') ||
      loc.includes('hcm') ||
      loc.includes('tp.hcm') ||
      loc.includes('sài gòn')
    );
  }
  if (filter === 'OTHER') {
    return (
      !loc.includes('eiu') &&
      !loc.includes('miền đông') &&
      !loc.includes('hồ chí minh') &&
      !loc.includes('hcm') &&
      !loc.includes('tp.hcm')
    );
  }
  return true;
}

function SuKienContent({
  urlEventId,
  initialCriteria,
}: {
  urlEventId: string | null;
  initialCriteria: CriteriaFilter;
}) {
  const member = useMember();
  const state = useOperations();
  const preview = usePreviewEntry();
  // Match the server's static status tags on first paint, then evaluate the event window in the browser.
  const nowMs = useEventClock();
  const router = useRouter();
  const dynamicEvents = preview ? publicEvents(state) : [];
  const liveEvents = [...dynamicEvents, ...withRegistrationCounts(state, publicCatalog(state, EVENT_ITEMS, preview))];
  const registered = state.registrations.filter((row) => row.memberId === member?.id);
  const registeredIds = registered.map((row) => row.eventId);
  const gridTopRef = useRef<HTMLDivElement>(null);

  // Bộ lọc tiêu chuẩn SV5T
  const [criteriaFilter, setCriteriaFilter] =
    useState<CriteriaFilter>(initialCriteria);

  // Bộ lọc chuyên sâu theo 07 Tag và các tiêu chí
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [volunteerDaysFilter, setVolunteerDaysFilter] = useState<string>('ALL');
  const [trainingPointsFilter, setTrainingPointsFilter] =
    useState<string>('ALL');
  const [timeSlotFilter, setTimeSlotFilter] = useState<string>('ALL');
  const [locationAreaFilter, setLocationAreaFilter] = useState<string>('ALL');

  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isFiltering, setIsFiltering] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [toast, setToast] = useState<{
    id: number;
    text: string;
    pointer: boolean;
    leaving: boolean;
  } | null>(null);
  const toastId = useRef(0);
  const toastRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);

  // Quản lý Modal Phiếu Đăng ký / Nhận GCN
  const [previousUrlEventId, setPreviousUrlEventId] = useState(urlEventId);
  const [selectedModalEventId, setSelectedModalEventId] = useState(urlEventId);
  const activeModalEvent = liveEvents.find((item) => item.id === selectedModalEventId);

  const [failedModalThumbIds, setFailedModalThumbIds] = useState<
    Record<string, boolean>
  >({});
  const eventModalRef = useRef<HTMLDivElement>(null);

  function showToast(text: string, pointer: boolean) {
    setToast({ id: ++toastId.current, text, pointer, leaving: false });
  }

  const dismissToast = useCallback((id: number, pointer: boolean) => {
    if (id !== toastId.current) return;
    if (toastRef.current?.contains(document.activeElement)) {
      const dialog = eventModalRef.current;
      (dialog?.querySelector<HTMLElement>('button:enabled') ?? dialog)?.focus({ preventScroll: true });
    }
    setToast((current) => {
      if (!current || current.id !== id) return current;
      return pointer ? { ...current, pointer, leaving: true } : null;
    });
  }, []);

  // Only one timer is live: reading time, then a fallback if transitionend is lost.
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(
      () => dismissToast(toast.id, toast.pointer && !toast.leaving),
      toast.leaving ? 220 : 3500
    );
    return () => window.clearTimeout(timer);
  }, [toast, dismissToast]);

  // A two-line notification must not cover the registration or cancel controls.
  useLayoutEffect(() => {
    const notice = toastRef.current;
    const footer = footerRef.current;
    if (!notice || !footer || !toast || toast.leaving) return;
    function position() {
      if (!notice || !footer) return;
      notice.style.bottom = '';
      const actions = footer.getBoundingClientRect();
      const top = notice.offsetTop;
      if (notice.offsetLeft < actions.right && top < actions.bottom && top + notice.offsetHeight > actions.top) {
        notice.style.bottom = window.innerHeight - actions.top + 8 + 'px';
      }
    }
    position();
    window.addEventListener('resize', position);
    return () => window.removeEventListener('resize', position);
  }, [toast, activeModalEvent?.id]);

  const closeEventModal = useCallback(() => {
    setSelectedModalEventId(null);
    if (typeof window !== 'undefined' && window.history) {
      const url = new URL(window.location.href);
      url.searchParams.delete('event');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  useNotificationOpened(preview && activeModalEvent ? PUBLIC_LINKS.event(activeModalEvent.id) : undefined);

  const dialog = usePublicDialogMotion(Boolean(activeModalEvent), closeEventModal);
  useFocusTrap(Boolean(activeModalEvent), eventModalRef, dialog.closeImmediately);

  // replaceState feeds back through Next's router after the local interaction.
  // Only an external URL change should replace the selection and cancel an exit.
  if (previousUrlEventId !== urlEventId) {
    setPreviousUrlEventId(urlEventId);
    if (selectedModalEventId !== urlEventId) {
      setSelectedModalEventId(urlEventId);
      dialog.openFromPointer(false);
    }
  }

  // Bộ lọc mượt mà có hiệu ứng transition êm dịu (Filter Continuity)
  const handleCriteriaChange = (newCrit: CriteriaFilter) => {
    if (newCrit === criteriaFilter) return;
    setIsFiltering(true);
    setCriteriaFilter(newCrit);
    setCurrentPage(1);
    setTimeout(() => setIsFiltering(false), 180);
  };

  const handleResetFilters = () => {
    setIsFiltering(true);
    setCriteriaFilter('ALL');
    setStatusFilter('ALL');
    setVolunteerDaysFilter('ALL');
    setTrainingPointsFilter('ALL');
    setTimeSlotFilter('ALL');
    setLocationAreaFilter('ALL');
    setSearchQuery('');
    setCurrentPage(1);
    setTimeout(() => setIsFiltering(false), 180);
  };

  const activeDropdownFilterCount = [
    statusFilter !== 'ALL',
    volunteerDaysFilter !== 'ALL',
    trainingPointsFilter !== 'ALL',
    timeSlotFilter !== 'ALL',
    locationAreaFilter !== 'ALL',
  ].filter(Boolean).length;

  const hasActiveFilter =
    criteriaFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    volunteerDaysFilter !== 'ALL' ||
    trainingPointsFilter !== 'ALL' ||
    timeSlotFilter !== 'ALL' ||
    locationAreaFilter !== 'ALL' ||
    Boolean(searchQuery.trim());

  const openEventModal = (ev: EventItem, pointer: boolean) => {
    dialog.openFromPointer(pointer);
    setSelectedModalEventId(ev.id);
    if (typeof window !== 'undefined' && window.history) {
      const url = new URL(window.location.href);
      url.searchParams.set('event', ev.id);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const handleRegister = async (id: string, pointer: boolean) => {
    if (!member) { dialog.closeImmediately(); router.push(`/portal?section=activities&event=${encodeURIComponent(id)}`); return; }
    try {
      const updated = await saveMemberChange(member.id, (current) => eventRegistration(current, member.id, id, false));
      const registration = updated.registrations.find((row) => row.memberId === member.id && row.eventId === id);
      showToast(registration?.status === 'waiting' ? 'Đã thêm vào danh sách chờ.' : 'Đã ghi nhận đăng ký. Xem lại trong Hồ sơ Hội viên.', pointer);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Chưa lưu được đăng ký. Vui lòng thử lại.', pointer);
    }
  };

  const handleCancelRegister = async (id: string, pointer: boolean) => {
    if (!member) return;
    try {
      await saveMemberChange(member.id, (current) => eventRegistration(current, member.id, id, true));
      showToast('Đã hủy đăng ký tham gia sự kiện.', pointer);
    } catch {
      showToast('Chưa hủy được đăng ký. Vui lòng thử lại.', pointer);
    }
  };

  // Lọc tập sự kiện theo toàn bộ các tiêu chí
  const filteredEvents = liveEvents.filter((ev) => {
    const matchCrit =
      criteriaFilter === 'ALL' || ev.sv5tCriterion === criteriaFilter;
    const matchStat = matchesStatus(ev, statusFilter, nowMs);
    const matchDays = matchesVolunteerDays(ev, volunteerDaysFilter);
    const matchPoints = matchesTrainingPoints(ev, trainingPointsFilter);
    const matchTime = matchesTimeSlot(ev, timeSlotFilter);
    const matchLoc = matchesLocationArea(ev, locationAreaFilter);

    const q = searchQuery.trim().toLowerCase();
    const matchQ =
      !q ||
      ev.title.toLowerCase().includes(q) ||
      ev.location.toLowerCase().includes(q) ||
      (ev.decisionNumber && ev.decisionNumber.toLowerCase().includes(q));

    return (
      matchCrit &&
      matchStat &&
      matchDays &&
      matchPoints &&
      matchTime &&
      matchLoc &&
      matchQ
    );
  });

  // Phân trang: tối đa 12 sự kiện / trang
  const totalPages = Math.ceil(filteredEvents.length / EVENTS_PER_PAGE);
  const safePage = Math.min(Math.max(1, currentPage), Math.max(1, totalPages));
  const paginatedEvents = filteredEvents.slice(
    (safePage - 1) * EVENTS_PER_PAGE,
    safePage * EVENTS_PER_PAGE
  );

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    gridTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const modalBenefits = (() => {
    if (!activeModalEvent) return [];
    if (activeModalEvent.benefits && activeModalEvent.benefits.length > 0) {
      return activeModalEvent.benefits;
    }
    const days = eventVolunteerDays(activeModalEvent);
    return [
      ...(days > 0 ? [`Ghi nhận +${days.toFixed(1)} ngày tình nguyện khi đủ điều kiện.`] : []),
      ...(activeModalEvent.hasTrainingPoints ? [`Ghi nhận +${activeModalEvent.trainingPoints ?? 1} điểm rèn luyện.`] : []),
      `Minh chứng xét chọn tiêu chuẩn "${activeModalEvent.sv5tCriterion}" Sinh viên 5 Tốt.`,
      'Cấp Giấy chứng nhận điện tử (E-Certificate) có mã QR sau khi hoàn thành điểm danh.',
    ];
  })();

  const isModalEventRegistered = activeModalEvent
    ? registeredIds.includes(activeModalEvent.id)
    : false;

  const modalMeta = activeModalEvent
    ? getEventCardMeta(activeModalEvent, {
        nowMs,
        isAlreadyRegistered: isModalEventRegistered,
      })
    : null;

  const canJoinWaitlist = activeModalEvent && modalMeta?.fullBeforeDeadline
    && dynamicEvents.some((item) => item.id === activeModalEvent.id);
  const canRegister = modalMeta?.isOpen || canJoinWaitlist;

  return (
    <div className="bg-[#F5F5F5] min-h-screen pb-16">
      {/* BANNER KIẾN TRÚC EIU ĐỒNG BỘ: TIÊU ĐỀ VÀ MÔ TẢ */}
      <SubpageBanner
        title="LỊCH SỰ KIỆN VÀ HOẠT ĐỘNG"
        subtitle="Tổng hợp tất cả các sự kiện sinh viên dành cho Sinh viên trường Đại học Quốc tế Miền Đông."
        breadcrumbs={[{ label: 'Sự kiện' }]}
      />

      <div
        ref={gridTopRef}
        className="max-w-[1140px] mx-auto px-4 sm:px-6 pt-9 space-y-8 scroll-mt-24"
      >
        {/* =====================================================================
            BỘ LỌC ĐA TIÊU CHÍ: PILLS TIÊU CHUẨN SV5T và BỘ SORT / FILTER TOÀN DIỆN
           ===================================================================== */}
        <div className="space-y-4">
          {/* Hàng 1: Tiêu đề section & Pills 06 Tiêu chuẩn Sinh viên 5 Tốt */}
          <div className="text-center space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold uppercase tracking-wide text-[#133F68] font-eiu-display">
              DANH MỤC SỰ KIỆN PHONG TRÀO
            </h2>

            <div
              role="group"
              aria-label="Lọc Sự kiện theo Tiêu chuẩn Sinh viên 5 Tốt"
              className="flex flex-wrap items-center justify-center gap-2 pt-1"
            >
              {EVENT_CRITERIA_PILLS.map((pill) => {
                const isSelected = criteriaFilter === pill.id;
                const count =
                  pill.id === 'ALL'
                    ? liveEvents.length
                    : liveEvents.filter((ev) => ev.sv5tCriterion === pill.id)
                        .length;

                return (
                  <button
                    key={pill.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleCriteriaChange(pill.id)}
                    className={`py-2 px-4 rounded-full text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer font-eiu-display focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C10230] focus-visible:ring-offset-2 min-h-[44px] sm:min-h-[38px] ${
                      isSelected
                        ? 'bg-[#C10230] text-white border border-[#C10230] shadow-xs scale-[1.02]'
                        : 'bg-white text-[#133F68] border border-slate-300 hover:border-[#133F68] hover:bg-[#EAE3D2]/40 hover:scale-[1.01]'
                    }`}
                  >
                    {pill.label} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hàng 2: Hộp Tìm kiếm & Thanh Bộ Lọc & Sắp Xếp Toàn Diện */}
          <div className="bg-white border border-slate-200 p-4 space-y-3.5 shadow-2xs">
            {/* Ô Tìm Kiếm + Nút Lọc Nhanh Đang Mở Đăng Ký */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="event-search-input"
                  name="eventSearchQuery"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Tìm sự kiện..."
                  aria-label="Tìm kiếm sự kiện"
                  className="w-full h-11 sm:h-10 pl-9 pr-10 bg-white border border-slate-300 rounded text-base sm:text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133F68] focus-visible:border-transparent placeholder:text-slate-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCurrentPage(1);
                    }}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-slate-500 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Nút lọc nhanh: Đang mở đăng ký */}
                <button
                  type="button"
                  aria-pressed={statusFilter === 'OPEN_ALL'}
                  onClick={() => {
                    setStatusFilter((prev) =>
                      prev === 'OPEN_ALL' ? 'ALL' : 'OPEN_ALL'
                    );
                    setCurrentPage(1);
                  }}
                  className={`px-4 h-11 sm:h-10 rounded text-xs font-bold uppercase tracking-wider font-eiu-display transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0 ${
                    statusFilter === 'OPEN_ALL'
                      ? 'bg-[#51803A] text-white shadow-xs'
                      : 'bg-slate-100 text-[#133F68] hover:bg-[#EAE3D2] border border-slate-300'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Đang mở đăng ký</span>
                </button>

                {/* Nút thu gọn / mở rộng bộ lọc trên màn hình di động (< sm) */}
                <button
                  type="button"
                  onClick={() => setShowMobileFilters((prev) => !prev)}
                  aria-expanded={showMobileFilters}
                  className="sm:hidden px-3.5 h-11 rounded text-xs font-bold uppercase tracking-wider font-eiu-display border border-slate-300 bg-white text-[#133F68] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>
                    Bộ lọc chi tiết
                    {activeDropdownFilterCount > 0
                      ? ` (${activeDropdownFilterCount})`
                      : ''}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      showMobileFilters ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-3 h-11 sm:h-10 text-xs font-bold text-[#C10230] hover:bg-red-50 rounded transition-colors font-eiu-display cursor-pointer shrink-0"
                  >
                    Đặt lại bộ lọc
                  </button>
                )}
              </div>
            </div>

            {/* Hàng Các Bộ Lọc Chuyên Sâu: Trạng thái (07 Tag), Ngày TN, ĐRL, Thời gian, Địa điểm */}
            <div
              className={`${
                showMobileFilters || activeDropdownFilterCount > 0
                  ? 'grid'
                  : 'hidden sm:grid'
              } grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-1 border-t border-slate-100`}
            >
              {/* 1. Trạng thái sự kiện theo đúng 07 Tag chuẩn */}
              <div className="space-y-1">
                <label
                  htmlFor="filter-status"
                  className="block text-[11px] font-bold text-slate-600 font-eiu-display uppercase"
                >
                  Trạng thái:
                </label>
                <div className="relative">
                  <select
                    id="filter-status"
                    name="statusFilter"
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full h-11 sm:h-9 pl-2.5 pr-8 py-0 bg-white border border-slate-300 rounded text-base sm:text-xs font-semibold text-[#133F68] appearance-none leading-normal cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133F68]"
                  >
                    <option value="ALL">Tất cả trạng thái</option>
                    <option value="OPEN_ALL">Tất cả đang mở</option>
                    <option value="Chưa mở đăng ký">Chưa mở đăng ký</option>
                    <option value="Đang mở đăng ký">Đang mở đăng ký</option>
                    <option value="Còn 5 ngày">Còn 5 ngày</option>
                    <option value="Còn 2 ngày">Còn 2 ngày</option>
                    <option value="Đã đóng đăng ký">Đã đóng đăng ký</option>
                    <option value="Đang diễn ra">Đang diễn ra</option>
                    <option value="Đã kết thúc">Đã kết thúc</option>
                  </select>
                  <ChevronDown
                    className="w-3.5 h-3.5 text-[#133F68] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* 2. Ngày tình nguyện: 0-1, 1.5-2, >2 */}
              <div className="space-y-1">
                <label
                  htmlFor="filter-volunteer-days"
                  className="block text-[11px] font-bold text-slate-600 font-eiu-display uppercase"
                >
                  Ngày tình nguyện:
                </label>
                <div className="relative">
                  <select
                    id="filter-volunteer-days"
                    name="volunteerDaysFilter"
                    value={volunteerDaysFilter}
                    onChange={(e) => {
                      setVolunteerDaysFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full h-11 sm:h-9 pl-2.5 pr-8 py-0 bg-white border border-slate-300 rounded text-base sm:text-xs font-semibold text-[#133F68] appearance-none leading-normal cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133F68]"
                  >
                    <option value="ALL">Tất cả số ngày</option>
                    <option value="0_1">0 – 1 ngày</option>
                    <option value="1.5_2">1.5 – 2 ngày</option>
                    <option value="GT_2">&gt; 2 ngày</option>
                  </select>
                  <ChevronDown
                    className="w-3.5 h-3.5 text-[#133F68] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* 3. Điểm rèn luyện: Có/Không */}
              <div className="space-y-1">
                <label
                  htmlFor="filter-training-points"
                  className="block text-[11px] font-bold text-slate-600 font-eiu-display uppercase"
                >
                  Điểm rèn luyện:
                </label>
                <div className="relative">
                  <select
                    id="filter-training-points"
                    name="trainingPointsFilter"
                    value={trainingPointsFilter}
                    onChange={(e) => {
                      setTrainingPointsFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full h-11 sm:h-9 pl-2.5 pr-8 py-0 bg-white border border-slate-300 rounded text-base sm:text-xs font-semibold text-[#133F68] appearance-none leading-normal cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133F68]"
                  >
                    <option value="ALL">Tất cả</option>
                    <option value="YES">Có điểm rèn luyện (+1 ĐRL)</option>
                    <option value="NO">Không có điểm rèn luyện</option>
                  </select>
                  <ChevronDown
                    className="w-3.5 h-3.5 text-[#133F68] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* 4. Thời gian tổ chức */}
              <div className="space-y-1">
                <label
                  htmlFor="filter-time-slot"
                  className="block text-[11px] font-bold text-slate-600 font-eiu-display uppercase"
                >
                  Thời gian tổ chức:
                </label>
                <div className="relative">
                  <select
                    id="filter-time-slot"
                    name="timeSlotFilter"
                    value={timeSlotFilter}
                    onChange={(e) => {
                      setTimeSlotFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full h-11 sm:h-9 pl-2.5 pr-8 py-0 bg-white border border-slate-300 rounded text-base sm:text-xs font-semibold text-[#133F68] appearance-none leading-normal cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133F68]"
                  >
                    <option value="ALL">Tất cả khung giờ</option>
                    <option value="MORNING">Sáng (7h30 – 11h30)</option>
                    <option value="AFTERNOON">Chiều (12h30 – 4h30)</option>
                    <option value="EVENING">Tối (4h30 – 8h30)</option>
                    <option value="MULTI_DAY">Nhiều ngày</option>
                  </select>
                  <ChevronDown
                    className="w-3.5 h-3.5 text-[#133F68] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* 5. Địa điểm tổ chức */}
              <div className="space-y-1">
                <label
                  htmlFor="filter-location-area"
                  className="block text-[11px] font-bold text-slate-600 font-eiu-display uppercase"
                >
                  Địa điểm tổ chức:
                </label>
                <div className="relative">
                  <select
                    id="filter-location-area"
                    name="locationAreaFilter"
                    value={locationAreaFilter}
                    onChange={(e) => {
                      setLocationAreaFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full h-11 sm:h-9 pl-2.5 pr-8 py-0 bg-white border border-slate-300 rounded text-base sm:text-xs font-semibold text-[#133F68] appearance-none leading-normal cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133F68]"
                  >
                    <option value="ALL">Tất cả địa điểm</option>
                    <option value="EIU">
                      Trường Đại học Quốc tế Miền Đông (EIU)
                    </option>
                    <option value="HCM">Thành phố Hồ Chí Minh</option>
                    <option value="OTHER">Địa điểm khác</option>
                  </select>
                  <ChevronDown
                    className="w-3.5 h-3.5 text-[#133F68] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* =====================================================================
            LƯỚI THẺ SỰ KIỆN 3 CỘT (TỐI ĐA 12 SỰ KIỆN / TRANG)
           ===================================================================== */}
        {filteredEvents.length === 0 ? (
          <div className="bg-white border border-slate-200/90 p-10 text-center space-y-3.5 shadow-2xs">
            <p className="text-base font-bold text-[#133F68] font-eiu-display">
              Không tìm thấy chương trình nào phù hợp
            </p>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto font-sans">
              Không có sự kiện nào khớp với các bộ lọc hiện tại hoặc từ khóa
              &quot;{searchQuery}&quot;. Vui lòng thử lại với tiêu chí khác.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-5 py-2.5 bg-[#133F68] hover:bg-[#0054A6] text-white text-xs font-bold uppercase tracking-wider rounded-full transition-colors cursor-pointer font-eiu-display min-h-[38px]"
            >
              Xem toàn bộ {liveEvents.length} sự kiện
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            <div
              className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 transition-all duration-200 ease-out motion-reduce:transition-none ${
                isFiltering
                  ? 'opacity-40 translate-y-1'
                  : 'opacity-100 translate-y-0'
              }`}
            >
              {paginatedEvents.map((ev) => {
                const maxParticipants = Number(ev.maxParticipants) || 1;
                const registeredCount = ev.registeredCount;
                const fillPct = Math.min(
                  100,
                  Math.max(
                    0,
                    Math.round((registeredCount / maxParticipants) * 100)
                  )
                );
                const meta = getEventCardMeta(ev, { nowMs });
                const isAlreadyRegistered = registeredIds.includes(ev.id);

                return (
                  <article
                    key={ev.id}
                    className="bg-white border border-slate-200/90 hover:border-[#133F68] focus-within:border-[#133F68] hover:-translate-y-1 hover:shadow-md transition-all duration-300 ease-out flex flex-col justify-between group motion-reduce:hover:translate-y-0"
                  >
                    {/* Header Thẻ Sự kiện: Chiều cao h-36 đồng bộ, các tag thu nhỏ còn 75%, click mở đăng ký sự kiện */}
                    <div
                      role="button"
                      aria-label={ev.title}
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          openEventModal(ev, false);
                        }
                      }}
                      onClick={(event) => openEventModal(ev, event.detail > 0)}
                      className="h-36 bg-[#02294E] eiu-arch-pattern text-white p-5 flex flex-col justify-between relative overflow-hidden cursor-pointer select-none transition-all duration-200 hover:brightness-110"
                    >
                      <div className="flex items-start justify-between gap-2 relative z-10 w-full pointer-events-none">
                        {/* Tag trạng thái sự kiện bên trái (07 Tag chuẩn, thu nhỏ còn 75% kích thước) */}
                        <div className="flex flex-col gap-1">
                          <span
                            className={`px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wider font-eiu-display shrink-0 shadow-2xs ${meta.bgClass}`}
                          >
                            {meta.label}
                          </span>
                        </div>

                        {/* Cột các box bên phải (thu nhỏ còn 75% kích thước) */}
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="text-[9px] font-bold px-2 py-0.5 bg-white text-[#133F68] text-right shadow-2xs">
                            <span className="eiu-serif-text">Tiêu chuẩn: {ev.sv5tCriterion}</span>
                          </span>
                          {eventVolunteerDays(ev) > 0 && <span className="text-[9px] font-bold px-2 py-0.5 bg-[#FCB900] text-[#02294E] text-right shadow-2xs">
                            <span className="eiu-serif-number">+{eventVolunteerDays(ev).toFixed(1)} Ngày TN</span>
                          </span>}
                          {ev.hasTrainingPoints && (
                            <span className="text-[9px] font-bold px-2 py-0.5 bg-[#EAE3D2] text-[#133F68] text-right shadow-2xs">
                              <span className="eiu-serif-number">+{ev.trainingPoints ?? 1} ĐRL</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Thân thẻ: Tiêu đề, Vị trí, Thời gian font sans-serif & Cây tiến độ */}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-[15.5px] font-bold text-[#133F68] leading-snug line-clamp-2 break-words font-eiu-display">
                            <button
                              type="button"
                              onClick={(event) => openEventModal(ev, event.detail > 0)}
                              aria-label={`${ev.title} — ${
                                isAlreadyRegistered ? 'Đã đăng ký' : meta.label
                              }`}
                              className="text-left font-bold text-[#133F68] hover:text-[#C10230] transition-colors cursor-pointer w-full leading-snug line-clamp-2 break-words font-eiu-display focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0054A6] rounded-xs"
                            >
                              {ev.title}
                            </button>
                          </h3>
                          <SaveEvent state={state} member={member} event={ev} />
                        </div>
                        {ev.hsvPoints ? <p className="text-xs font-semibold text-[#133F68]">+{ev.hsvPoints} HSVPoint</p> : null}

                        <p className="text-xs text-slate-600 flex items-center gap-1.5 min-w-0 font-sans">
                          <MapPin className="w-3.5 h-3.5 text-[#8E6D3E] shrink-0" />
                          <span className="line-clamp-1 truncate">
                            {ev.location}
                          </span>
                        </p>

                        <p className="text-xs text-slate-600 flex items-center gap-1.5 min-w-0 font-sans">
                          <Clock className="w-3.5 h-3.5 text-[#8E6D3E] shrink-0" />
                          <span className="line-clamp-1 truncate">
                            {formatEventTimeRange(ev.startTime, ev.endTime)}
                          </span>
                        </p>

                        {/* Cây số lượng đăng ký và Hạn đăng ký */}
                        <div className="space-y-1.5 pt-1">
                          <div className="flex justify-between text-[11px] text-slate-600 font-sans">
                            <span>
                              Đăng ký: {registeredCount}/{maxParticipants}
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
                            <span className="text-[11px] text-slate-500 font-sans">
                              Hạn đăng ký: {meta.deadline}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Chân thẻ: Nút bấm tương ứng 07 Tag (1 điểm dừng Tab tại tiêu đề thẻ) */}
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={(event) => openEventModal(ev, event.detail > 0)}
                          className={`inline-flex items-center gap-1 font-bold uppercase font-eiu-display focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0054A6] rounded-xs group/link min-h-[36px] cursor-pointer ${
                            isAlreadyRegistered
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
                            {isAlreadyRegistered
                              ? '✓ ĐÃ ĐĂNG KÝ'
                              : meta.isOpen
                              ? 'ĐĂNG KÝ NGAY'
                              : meta.label === 'Đã kết thúc'
                              ? 'NHẬN GCN'
                              : meta.ctaText}
                          </span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* =====================================================================
                THANH CHUYỂN TRANG CĂN GIỮA ĐỒNG BỘ TRANG TIN TỨC (TRƯỚC 1 2 SAU)
               ===================================================================== */}
            {totalPages > 1 && (
              <nav
                aria-label="Phân trang danh sách sự kiện"
                className="pt-6 flex items-center justify-center gap-1.5"
              >
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => handlePageChange(Math.max(1, safePage - 1))}
                  aria-label="Trang trước"
                  className="h-10 px-4 bg-white border border-slate-300 hover:border-[#133F68] hover:text-[#133F68] disabled:opacity-35 disabled:pointer-events-none text-[#133F68] text-xs font-bold uppercase tracking-wider font-eiu-display inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133F68]"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Trước</span>
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (pageNum) => {
                    const isCurrent = pageNum === safePage;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => handlePageChange(pageNum)}
                        aria-current={isCurrent ? 'page' : undefined}
                        aria-label={`Trang ${pageNum}`}
                        className={`w-10 h-10 text-xs font-bold font-eiu-display transition-colors cursor-pointer shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C10230] ${
                          isCurrent
                            ? 'bg-[#C10230] text-white border border-[#C10230] shadow-xs'
                            : 'bg-white text-[#133F68] border border-slate-300 hover:border-[#133F68] hover:bg-slate-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  }
                )}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    handlePageChange(Math.min(totalPages, safePage + 1))
                  }
                  aria-label="Trang tiếp theo"
                  className="h-10 px-4 bg-white border border-slate-300 hover:border-[#133F68] hover:text-[#133F68] disabled:opacity-35 disabled:pointer-events-none text-[#133F68] text-xs font-bold uppercase tracking-wider font-eiu-display inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133F68]"
                >
                  <span>Sau</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </nav>
            )}
          </div>
        )}

        {/* =====================================================================
            MODAL DIALOG: PHIẾU ĐĂNG KÝ HOẶC NHẬN GCN (CHÂN MODAL GHIM ĐÁY)
           ===================================================================== */}
        {activeModalEvent && modalMeta && (
          <div
            {...dialog.overlayProps}
            className="hsv-public-overlay fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          >
            <div
              ref={eventModalRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-event-title"
              tabIndex={-1}
              className="hsv-public-dialog bg-white border-2 border-[#133F68] w-full max-w-2xl max-h-[90vh] flex flex-col my-auto shadow-2xl relative overflow-hidden focus:outline-none"
            >
              {/* Header Modal cố định */}
              <div className="bg-[#133F68] text-white px-5 sm:px-6 py-4 flex items-center justify-between gap-3 border-b-3 border-[#A68556] shrink-0">
                <span className="text-xs font-bold uppercase tracking-wider font-eiu-display">
                  {canRegister
                    ? 'Phiếu Đăng ký Tham gia Sự kiện'
                    : modalMeta.label === 'Đã kết thúc'
                    ? 'Thông tin Sự kiện và Nhận GCN Điện tử'
                    : 'Thông tin Chi tiết Sự kiện'}
                </span>
                <button
                  type="button"
                  onClick={dialog.requestClose}
                  aria-label="Đóng phiếu đăng ký"
                  className="w-11 h-11 -mr-2 rounded-full hover:bg-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Thân Modal cuộn độc lập */}
              <div className="p-5 sm:p-6 space-y-5 text-xs flex-1 overflow-y-auto">
                {/* Ảnh thumbnail và thông tin cơ bản sự kiện */}
                <div className="space-y-3 pb-4 border-b border-slate-200">
                  <div className="relative w-full h-44 sm:h-48 bg-[#02294E] overflow-hidden border border-slate-200">
                    {activeModalEvent.imageUrl &&
                    !failedModalThumbIds[activeModalEvent.id] ? (
                      <UploadNextImage
                        src={activeModalEvent.imageUrl}
                        alt={activeModalEvent.title}
                        fill
                        sizes="(max-width: 672px) 100vw, 624px"
                        className="object-cover"
                        onError={() =>
                          setFailedModalThumbIds((prev) => ({
                            ...prev,
                            [activeModalEvent.id]: true,
                          }))
                        }
                      />
                    ) : (
                      <div className="w-full h-full eiu-arch-pattern bg-[#02294E] flex items-center justify-center">
                        <Image
                          src="/images/hsv-logo.png"
                          alt={activeModalEvent.title}
                          width={56}
                          height={56}
                          style={{ width: 'auto' }}
                          className="h-14 w-auto object-contain opacity-90"
                        />
                      </div>
                    )}
                  </div>

                  <h3
                    id="modal-event-title"
                    className="text-base sm:text-lg font-bold text-[#133F68] leading-snug font-eiu-display"
                  >
                    {activeModalEvent.title}
                  </h3>
                  <SaveEvent state={state} member={member} event={activeModalEvent} />
                  {activeModalEvent.hsvPoints ? <p className="font-semibold">+{activeModalEvent.hsvPoints} HSVPoint</p> : null}

                  <div className="text-slate-600 space-y-1.5 sm:text-[13px] font-sans">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#A68556] shrink-0" />
                      <span>
                        {formatEventTimeRange(
                          activeModalEvent.startTime,
                          activeModalEvent.endTime
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#8E6D3E] shrink-0" />
                      <span>{activeModalEvent.location}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#0054A6] shrink-0" />
                      <span>
                        Đơn vị tổ chức: {activeModalEvent.organizerUnit}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2.5 mt-1 border-t border-slate-100 space-y-1.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#133F68] font-eiu-display">
                      Quyền lợi tham gia
                    </div>
                    <ul className="space-y-1.5 text-slate-700 text-xs sm:text-[13px] font-sans">
                      {modalBenefits.map((benefit, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2
                            className="w-4 h-4 text-[#51803A] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Khối Mô tả chương trình */}
                <div className="bg-[#F8FAFC] border border-slate-200 p-4 space-y-2">
                  <div className="font-bold text-[#133F68] uppercase tracking-wider text-[11px] font-eiu-display">
                    Mô tả chương trình
                  </div>
                  <p className="text-slate-700 text-xs sm:text-[13px] leading-relaxed font-sans">
                    {activeModalEvent.description ||
                      `Chương trình "${activeModalEvent.title}" do ${activeModalEvent.organizerUnit} tổ chức tại ${activeModalEvent.location}, hướng tới rèn luyện tiêu chuẩn "${activeModalEvent.sv5tCriterion}" cho sinh viên EIU.`}
                  </p>
                </div>

                {member && <div className="border border-slate-200 p-3.5 bg-white">
                  <strong className="text-[#133F68]">{member.name}</strong>
                  <p className="text-xs text-slate-600">MSSV {member.studentId} · {member.email}</p>
                </div>}

                {isModalEventRegistered && <p className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900">
                  {registered.find((row) => row.eventId === activeModalEvent.id)?.status === 'waiting' ? 'Bạn đang trong danh sách chờ.' : 'Đã ghi nhận đăng ký.'}{' '}
                  <Link href={`/portal?section=activities&event=${encodeURIComponent(activeModalEvent.id)}`} className="font-bold underline text-[#0054A6]">Mở Hồ sơ Hội viên</Link>
                </p>}

                {!modalMeta.isOpen && modalMeta.label === 'Đã kết thúc' && (
                  activeModalEvent.certWorkflowStatus === 'list_submitted_sla' ? (
                    <div className="p-4 bg-[#FFF9F0] border border-[#FCB900]/45 border-t-3 border-t-[#FCB900] space-y-2">
                      <div className="font-bold text-[#8F5200] flex items-center gap-1.5 uppercase font-eiu-display">
                        <Clock className="w-4 h-4 text-[#8F5200]" />
                        <span>
                          Đang thẩm định danh sách và trình ký Quyết định (SLA{' '}
                          {String(activeModalEvent.slaDaysRemaining ?? 4).padStart(
                            2,
                            '0'
                          )}
                          /07 ngày làm việc)
                        </span>
                      </div>
                      <p className="text-slate-700 leading-relaxed font-sans">
                        Đơn vị tổ chức đã nộp Phụ lục 1 (xếp theo MSSV tăng dần).
                        Sau khi Thường trực Hội Sinh viên Trường ký ban hành Quyết
                        định trên E-Office, hệ thống sẽ tự động kích hoạt tra cứu
                        E-Certificate tại đây.
                      </p>
                    </div>
                  ) : activeModalEvent.certWorkflowStatus === 'decision_issued' ? (
                    <div className="p-4 bg-[#51803A]/10 border border-[#51803A]/30 border-t-3 border-t-[#51803A] space-y-2">
                      <div className="font-bold text-emerald-900 flex items-center gap-1.5 uppercase font-eiu-display">
                        <CheckCircle2 className="w-4 h-4 text-[#51803A]" />
                        <span>
                          Chương trình đã kết thúc và Ban hành Giấy chứng nhận
                        </span>
                      </div>
                      <p className="text-emerald-900/90 leading-relaxed font-sans">
                        {activeModalEvent.decisionNumber
                          ? `Đã ban hành Quyết định số ${activeModalEvent.decisionNumber} cấp Giấy chứng nhận điện tử có mã QR xác thực.`
                          : 'Sự kiện đã hoàn tất. Bạn có thể tra cứu và tải Giấy chứng nhận điện tử (E-Certificate) chính thức.'}
                      </p>
                    </div>
                  ) : <p className="p-4 bg-slate-100 border border-slate-300 text-slate-700">Chương trình đã kết thúc. Thông tin cấp Giấy chứng nhận đang được cập nhật.</p>
                )}

                {!modalMeta.isOpen && modalMeta.label === 'Chưa mở đăng ký' && (
                  <div className="p-4 bg-slate-100 border border-slate-300 border-t-3 border-t-slate-500 space-y-1.5 font-sans">
                    <div className="font-bold text-slate-800 uppercase font-eiu-display">
                      Chương trình chưa mở cổng đăng ký
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      Sự kiện đang trong giai đoạn chuẩn bị và thẩm duyệt kế
                      hoạch. Cổng đăng ký sẽ mở trước ngày diễn ra theo thông báo
                      từ Ban Tổ chức.
                    </p>
                  </div>
                )}

                {!canRegister && modalMeta.label === 'Đã đóng đăng ký' && (
                  <div className="p-4 bg-amber-50 border border-amber-300 border-t-3 border-t-[#EEB31D] space-y-1.5 font-sans">
                    <div className="font-bold text-amber-900 uppercase font-eiu-display">
                      Đã đóng cổng đăng ký tham gia
                    </div>
                    <p className="text-amber-800 leading-relaxed">
                      {modalMeta.fullBeforeDeadline ? 'Sự kiện đã đủ số lượng tham gia.' : 'Hạn đăng ký · ' + modalMeta.deadline}
                    </p>
                  </div>
                )}

                {!modalMeta.isOpen && modalMeta.label === 'Đang diễn ra' && (
                  <div className="p-4 bg-blue-50 border border-blue-300 border-t-3 border-t-[#0054A6] space-y-1.5 font-sans">
                    <div className="font-bold text-[#0054A6] uppercase font-eiu-display">
                      Sự kiện đang diễn ra
                    </div>
                    <p className="text-slate-700 leading-relaxed">
                      Chương trình hiện đang diễn ra tại địa điểm tổ chức. Hội
                      viên có suất đăng ký vui lòng quét mã QR do ban tổ chức cung cấp để điểm danh trong Hồ sơ Hội viên.
                    </p>
                  </div>
                )}
              </div>

              {/* Chân Modal ghim cố định ở đáy (giúp bấm ngay trên Mobile 390px) */}
              <div ref={footerRef} className="p-4 sm:px-6 border-t border-slate-200 bg-white shrink-0">
                {canRegister || (isModalEventRegistered && modalMeta.label === 'Đã đóng đăng ký') ? (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      disabled={isModalEventRegistered}
                      onClick={(event) => handleRegister(activeModalEvent.id, event.detail > 0)}
                      className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer font-eiu-display min-h-[44px] shadow-sm ${
                        isModalEventRegistered
                          ? 'bg-[#51803A] text-white hover:bg-[#436C2F]'
                          : 'bg-[#0054A6] hover:bg-[#133F68] text-white'
                      }`}
                    >
                      {isModalEventRegistered
                        ? 'Đã ghi nhận đăng ký'
                        : canJoinWaitlist ? 'Vào danh sách chờ' : 'Đăng ký ngay'}
                    </button>

                    {isModalEventRegistered && registered.find((row) => row.eventId === activeModalEvent.id)?.status !== 'present' && (
                      <button
                        type="button"
                        onClick={(event) => handleCancelRegister(activeModalEvent.id, event.detail > 0)}
                        className="px-4 py-3 border border-slate-300 hover:border-[#C10230] text-slate-700 hover:text-[#C10230] hover:bg-red-50/50 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer font-eiu-display min-h-[44px] shrink-0"
                      >
                        Hủy đăng ký
                      </button>
                    )}
                  </div>
                ) : modalMeta.label === 'Đã kết thúc' &&
                  activeModalEvent.certWorkflowStatus === 'decision_issued' ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/tra-cuu-gcn?q=${encodeURIComponent(
                        activeModalEvent.decisionNumber ||
                          activeModalEvent.title
                      )}`}
                      onClick={dialog.closeImmediately}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#133F68] hover:bg-[#0054A6] text-white text-xs font-bold uppercase tracking-wider font-eiu-display"
                    >
                      <span>Tra cứu và Tải GCN điện tử</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={dialog.requestClose}
                      className="min-h-[44px] px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold uppercase font-eiu-display cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>
                ) : (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={dialog.requestClose}
                      className="min-h-[44px] px-5 py-2 bg-[#133F68] hover:bg-[#0054A6] text-white text-xs font-bold uppercase tracking-wider font-eiu-display cursor-pointer"
                    >
                      Đóng cửa sổ
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Toast thông báo trạng thái đăng ký sự kiện bền vững */}
        {toast && (
          <div
            ref={toastRef}
            role="status"
            data-motion={toast.pointer ? 'pointer' : undefined}
            data-leaving={toast.leaving}
            inert={toast.leaving}
            onTransitionEnd={(event) => {
              if (toast.leaving && event.target === event.currentTarget && event.propertyName === 'opacity'
                && getComputedStyle(event.currentTarget).opacity === '0') dismissToast(toast.id, false);
            }}
            aria-live="polite"
            className="hsv-event-toast fixed bottom-5 right-5 z-50 bg-[#133F68] text-white border-2 border-[#A68556] px-4 py-3 shadow-xl text-xs font-semibold font-sans flex items-center gap-2.5 max-w-sm"
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={(event) => dismissToast(toast.id, event.detail > 0)}
              aria-label="Đóng thông báo"
              className="text-white/75 hover:text-white cursor-pointer ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function SuKienSearchBridge() {
  const searchParams = useSearchParams();
  const rawEvent = searchParams.get('event');
  const rawCrit = searchParams.get('criteria') as CriteriaFilter | null;

  const validCrit: CriteriaFilter =
    rawCrit && EVENT_CRITERIA_PILLS.some((p) => p.id === rawCrit)
      ? rawCrit
      : 'ALL';

  return (
    <SuKienContent
      key={validCrit}
      urlEventId={rawEvent}
      initialCriteria={validCrit}
    />
  );
}

export default function SuKienPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1140px] mx-auto px-4 py-16 text-center text-sm text-slate-500 font-eiu-display">
          Đang tải chuyên trang Sự kiện HSV EIU...
        </div>
      }
    >
      <SuKienSearchBridge />
    </Suspense>
  );
}
