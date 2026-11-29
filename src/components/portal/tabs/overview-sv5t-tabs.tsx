'use client';

import React from 'react';
import Link from 'next/link';
import type {
  PortalPersonaState,
  SubmittedAwardApplication,
  Sv5tCriterionKey,
} from '@/lib/portal-storage';
import type {
  AwardProgramItem,
  BranchUnit,
  ClubUnit,
  EventItem,
  IssuedCertificateRecord,
  OnlineContestItem,
  StaffMember,
} from '@/types';
import {
  ArrowRight,
  Award,
  Calculator,
  ChevronDown,
  ChevronRight,
  FileCheck2,
  GraduationCap,
  HeartHandshake,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';

export type PortalTabId =
  | 'overview'
  | 'sv5t'
  | 'applications'
  | 'activities'
  | 'certificates';

export interface Sv5tStandardViewItem {
  id: string;
  criterion: Sv5tCriterionKey;
  title: string;
  headlineMetric: string;
  hardRule: string;
  subRules: string[];
  passed: boolean;
  hasGpaCalculator?: boolean;
  suggestions: {
    openEvents: EventItem[];
    openQuizzes: OnlineContestItem[];
  };
}

function parseLocaleDecimal(raw: string): number {
  const cleaned = raw.trim().replace(',', '.');
  if (!cleaned || cleaned === '.') return 0;
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? Math.max(0, num) : 0;
}

interface OverviewAndSv5tTabsProps {
  activeTab: PortalTabId;
  setActiveTab: (tab: PortalTabId, scrollToContent?: boolean) => void;
  currentPersona: StaffMember;
  facultyMeta: { nameVi: string; nameEn: string; officeRoom: string };
  emailDecoded: {
    isValidDomain: boolean;
    accountType: string;
    cohortYear: number | null;
  };
  mssvDecoded: {
    isValid: boolean;
    enrollmentYear: string;
    degreeLevel: string;
    programType: string;
    majorName: string;
  };
  primaryBranch: BranchUnit;
  activeClubs: ClubUnit[];
  metCriteriaCount: number;
  effectiveGpa: number;
  weightedYearGpa: number;
  totalVolunteerDays: number;
  personalCerts: IssuedCertificateRecord[];
  openEventsCount: number;
  sv5tTruongProgram: AwardProgramItem;
  sv5tApplication?: SubmittedAwardApplication;
  setActiveAwardProgram: React.Dispatch<React.SetStateAction<AwardProgramItem | null>>;
  setActiveModalContest: React.Dispatch<React.SetStateAction<OnlineContestItem | null>>;
  portalState: PortalPersonaState;
  updatePortalState: (updater: (prev: PortalPersonaState) => PortalPersonaState) => void;
  displayPhone: string;
  displayBio: string;
  isEditingContact: boolean;
  setIsEditingContact: React.Dispatch<React.SetStateAction<boolean>>;
  contactPhoneInput: string;
  setContactPhoneInput: React.Dispatch<React.SetStateAction<string>>;
  contactBioInput: string;
  setContactBioInput: React.Dispatch<React.SetStateAction<string>>;
  contactSavedNotice: string;
  setContactSavedNotice: React.Dispatch<React.SetStateAction<string>>;
  handleSaveContactInfo: (e: React.FormEvent) => void;
  sv5tStandards: Sv5tStandardViewItem[];
  expandedPillarId: string | null;
  setExpandedPillarId: React.Dispatch<React.SetStateAction<string | null>>;
  handleQuarterInputChange: (
    index: number,
    field: 'creditsStr' | 'gpaStr',
    rawVal: string
  ) => void;
  handleQuarterBlur: (index: number, field: 'creditsStr' | 'gpaStr') => void;
  showAddEvidenceForm: boolean;
  setShowAddEvidenceForm: React.Dispatch<React.SetStateAction<boolean>>;
  evCriterion: Sv5tCriterionKey;
  setEvCriterion: React.Dispatch<React.SetStateAction<Sv5tCriterionKey>>;
  evCategoryLabel: string;
  setEvCategoryLabel: React.Dispatch<React.SetStateAction<string>>;
  evTitle: string;
  setEvTitle: React.Dispatch<React.SetStateAction<string>>;
  evIssuer: string;
  setEvIssuer: React.Dispatch<React.SetStateAction<string>>;
  evDate: string;
  setEvDate: React.Dispatch<React.SetStateAction<string>>;
  evCode: string;
  setEvCode: React.Dispatch<React.SetStateAction<string>>;
  evFormError: string;
  setEvFormError: React.Dispatch<React.SetStateAction<string>>;
  handleAddEvidence: (e: React.FormEvent) => void;
  handleDeleteEvidence: (evId: string) => void;
}

export function OverviewAndSv5tTabs({
  activeTab,
  setActiveTab,
  currentPersona,
  facultyMeta,
  emailDecoded,
  mssvDecoded,
  primaryBranch,
  activeClubs,
  metCriteriaCount,
  effectiveGpa,
  weightedYearGpa,
  totalVolunteerDays,
  personalCerts,
  openEventsCount,
  sv5tTruongProgram,
  sv5tApplication,
  setActiveAwardProgram,
  setActiveModalContest,
  portalState,
  updatePortalState,
  displayPhone,
  displayBio,
  isEditingContact,
  setIsEditingContact,
  contactPhoneInput,
  setContactPhoneInput,
  contactBioInput,
  setContactBioInput,
  contactSavedNotice,
  setContactSavedNotice,
  handleSaveContactInfo,
  sv5tStandards,
  expandedPillarId,
  setExpandedPillarId,
  handleQuarterInputChange,
  handleQuarterBlur,
  showAddEvidenceForm,
  setShowAddEvidenceForm,
  evCriterion,
  setEvCriterion,
  evCategoryLabel,
  setEvCategoryLabel,
  evTitle,
  setEvTitle,
  evIssuer,
  setEvIssuer,
  evDate,
  setEvDate,
  evCode,
  setEvCode,
  evFormError,
  setEvFormError,
  handleAddEvidence,
  handleDeleteEvidence,
}: OverviewAndSv5tTabsProps) {
  return (
    <>
        {/* ------------------------------------------------------------------
            TAB 1: THÔNG TIN CHUNG
           ------------------------------------------------------------------ */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Dải 4 Chỉ số Tóm tắt Cá nhân (chỉ xuất hiện ở Thông tin chung) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                type="button"
                onClick={() => setActiveTab('sv5t', true)}
                className="bg-white border border-slate-200 border-t-2 border-t-[#133F68] hover:border-[#0054A6] active:scale-[0.98] p-4 text-left flex items-center justify-between gap-3 cursor-pointer transition-all duration-150 ease-out motion-reduce:transition-none motion-reduce:transform-none"
              >
                <div>
                  <div className="text-xs text-slate-600 font-medium">
                    Tiêu chuẩn SV5T đạt
                  </div>
                  <div className="text-xl font-extrabold font-eiu-serif text-[#133F68] mt-0.5 tabular-nums">
                    {String(metCriteriaCount).padStart(2, '0')} / 05 tiêu chuẩn
                  </div>
                </div>
                <Award className="w-6 h-6 text-[#0054A6] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('activities', true)}
                className="bg-white border border-slate-200 border-t-2 border-t-[#51803A] hover:border-[#51803A] active:scale-[0.98] p-4 text-left flex items-center justify-between gap-3 cursor-pointer transition-all duration-150 ease-out motion-reduce:transition-none motion-reduce:transform-none"
              >
                <div>
                  <div className="text-xs text-slate-600 font-medium">
                    Ngày tình nguyện tích lũy
                  </div>
                  <div className="text-xl font-extrabold font-eiu-serif text-[#2E521D] mt-0.5 tabular-nums">
                    {totalVolunteerDays.toFixed(1)} ngày
                  </div>
                </div>
                <HeartHandshake className="w-6 h-6 text-[#51803A] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('certificates', true)}
                className="bg-white border border-slate-200 border-t-2 border-t-[#0054A6] hover:border-[#0054A6] active:scale-[0.98] p-4 text-left flex items-center justify-between gap-3 cursor-pointer transition-all duration-150 ease-out motion-reduce:transition-none motion-reduce:transform-none"
              >
                <div>
                  <div className="text-xs text-slate-600 font-medium">
                    Giấy chứng nhận điện tử
                  </div>
                  <div className="text-xl font-extrabold font-eiu-serif text-[#0054A6] mt-0.5 tabular-nums">
                    {personalCerts.length} chứng nhận
                  </div>
                </div>
                <FileCheck2 className="w-6 h-6 text-[#0054A6] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('applications', true)}
                className="bg-white border border-slate-200 border-t-2 border-t-[#C10230] hover:border-[#C10230] active:scale-[0.98] p-4 text-left flex items-center justify-between gap-3 cursor-pointer transition-all duration-150 ease-out motion-reduce:transition-none motion-reduce:transform-none"
              >
                <div>
                  <div className="text-xs text-slate-600 font-medium">
                    Đợt xét chọn đang mở
                  </div>
                  <div className="text-xl font-extrabold font-eiu-serif text-[#C10230] mt-0.5 tabular-nums">
                    {openEventsCount} đợt hồ sơ
                  </div>
                </div>
                <Sparkles className="w-6 h-6 text-[#C10230] shrink-0" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* CỘT TRÁI (7/12): Hồ sơ Học vụ và Thông tin Liên hệ */}
              <section className="lg:col-span-7 bg-white border border-slate-200 border-t-2 border-t-[#133F68]">
                <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-[#133F68]" />
                    <h2 className="text-base font-bold text-[#133F68] font-eiu-display">
                      Thông tin học vụ và liên hệ
                    </h2>
                  </div>

                  {!isEditingContact && (
                    <button
                      type="button"
                      onClick={() => {
                        setContactPhoneInput(portalState.phoneOverride || currentPersona.phone);
                        setContactBioInput(displayBio);
                        setIsEditingContact(true);
                        setContactSavedNotice('');
                      }}
                      className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 border border-slate-300 hover:border-[#133F68] text-[#133F68] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Cập nhật liên hệ</span>
                    </button>
                  )}
                </div>

                <div className="p-5 space-y-5 text-xs sm:text-[13px]">
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <dt className="text-slate-500">Họ và tên</dt>
                      <dd className="font-bold text-[#133F68] mt-0.5">
                        {currentPersona.fullName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Mã số sinh viên</dt>
                      <dd className="font-eiu-serif font-bold text-[#133F68] mt-0.5">
                        {currentPersona.studentId !== '-'
                          ? currentPersona.studentId
                          : 'Cán bộ Trường'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Khoa đào tạo</dt>
                      <dd className="font-semibold text-slate-900 mt-0.5">
                        {facultyMeta.nameVi}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Ngành học</dt>
                      <dd className="font-semibold text-slate-900 mt-0.5">
                        {currentPersona.majorName || mssvDecoded.majorName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Khóa tuyển sinh</dt>
                      <dd className="font-semibold text-slate-900 mt-0.5">
                        {emailDecoded.cohortYear
                          ? `Khóa ${emailDecoded.cohortYear} (${currentPersona.academicYearText})`
                          : currentPersona.academicYearText}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Ngày sinh / Giới tính</dt>
                      <dd className="font-semibold text-slate-900 mt-0.5">
                        {currentPersona.dateOfBirth} • {currentPersona.gender}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-slate-500">Email trường</dt>
                      <dd className="font-eiu-serif font-semibold text-[#0054A6] break-all mt-0.5">
                        {currentPersona.email}
                      </dd>
                    </div>
                  </dl>

                  {contactSavedNotice && (
                    <div
                      role="status"
                      className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium"
                    >
                      ✓ {contactSavedNotice}
                    </div>
                  )}

                  {isEditingContact ? (
                    <form
                      onSubmit={handleSaveContactInfo}
                      className="pt-4 border-t border-slate-200 space-y-3"
                    >
                      <div>
                        <label
                          htmlFor="edit-phone-input"
                          className="font-bold text-[#133F68] block mb-1"
                        >
                          Số điện thoại liên hệ
                        </label>
                        <input
                          id="edit-phone-input"
                          type="tel"
                          maxLength={20}
                          value={contactPhoneInput}
                          onChange={(e) => setContactPhoneInput(e.target.value)}
                          className="w-full sm:w-64 min-h-[44px] sm:min-h-[38px] px-3 border border-slate-300 rounded font-eiu-serif text-base sm:text-xs text-slate-900"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="edit-bio-input"
                          className="font-bold text-[#133F68] block mb-1"
                        >
                          Tóm tắt kỹ năng và định hướng cá nhân (dùng tự động điền hồ sơ)
                        </label>
                        <textarea
                          id="edit-bio-input"
                          rows={3}
                          maxLength={400}
                          value={contactBioInput}
                          onChange={(e) => setContactBioInput(e.target.value)}
                          className="w-full p-3 border border-slate-300 rounded text-base sm:text-xs text-slate-900"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="submit"
                          className="min-h-[44px] sm:min-h-[36px] px-4 py-1.5 bg-[#0054A6] hover:bg-[#133F68] text-white text-xs font-bold uppercase font-eiu-display rounded cursor-pointer"
                        >
                          Lưu thay đổi
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditingContact(false)}
                          className="min-h-[44px] sm:min-h-[36px] px-4 py-1.5 border border-slate-300 text-slate-700 text-xs font-bold uppercase font-eiu-display rounded cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="pt-4 border-t border-slate-200 space-y-2">
                      <div>
                        <span className="text-slate-500">Số điện thoại: </span>
                        <strong className="font-eiu-serif text-[#133F68]">
                          {displayPhone}
                        </strong>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{displayBio}</p>
                    </div>
                  )}
                </div>
              </section>

              {/* CỘT PHẢI (5/12): Chi hội và Câu lạc bộ đang sinh hoạt */}
              <section className="lg:col-span-5 bg-white border border-slate-200 border-t-2 border-t-[#133F68]">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#133F68]" />
                    <h2 className="text-base font-bold text-[#133F68] font-eiu-display">
                      Chi hội và CLB đang tham gia
                    </h2>
                  </div>
                </div>

                <div className="divide-y divide-slate-200 text-xs sm:text-[13px]">
                  {/* Chi hội trực thuộc */}
                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#133F68] text-sm font-eiu-display">
                        {primaryBranch.name}
                      </span>
                      <span className="px-2 py-0.5 bg-[#EAE3D2] text-[#133F68] text-[11px] font-bold">
                        Chi hội gốc
                      </span>
                    </div>
                    <p className="text-slate-600">{primaryBranch.facultyName}</p>
                    {primaryBranch.branchPresidentName && (
                      <p className="text-slate-700">
                        Chi hội trưởng:{' '}
                        <strong>{primaryBranch.branchPresidentName}</strong>
                      </p>
                    )}
                    <div className="pt-1">
                      <Link
                        href={`/to-chuc/${primaryBranch.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#0054A6] hover:text-[#C10230]"
                      >
                        <span>Xem thông tin Chi hội</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Các CLB – Đội – Nhóm đang sinh hoạt */}
                  <div className="p-5 space-y-3">
                    <div className="font-bold text-[#133F68]">
                      Câu lạc bộ – Đội – Nhóm ({activeClubs.length})
                    </div>
                    <div className="space-y-2.5">
                      {activeClubs.map((club) => (
                        <Link
                          key={club.id}
                          href={`/to-chuc/${club.slug}`}
                          className="block p-3 bg-[#F8FAFC] hover:bg-[#EAE3D2]/60 border border-slate-200 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#133F68]">
                              {club.name}
                            </span>
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </div>
                          <div className="text-[11.5px] text-slate-600 mt-0.5">
                            {club.categoryLabel} • {club.memberCount} thành viên
                          </div>
                        </Link>
                      ))}
                    </div>

                    <div className="pt-1">
                      <Link
                        href="/to-chuc?tab=clb"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0054A6] hover:text-[#C10230]"
                      >
                        <span>Khám phá danh sách 30 CLB – Đội – Nhóm EIU</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------
            TAB 2: SỔ TAY SINH VIÊN 5 TỐT (ACCORDION + GPA + GỢI Ý + MINH CHỨNG)
           ------------------------------------------------------------------ */}
        {activeTab === 'sv5t' && (
          <div className="space-y-6">
            {/* Tổng quan tiến độ & Lối tắt nộp hồ sơ SV5T */}
            <section className="bg-white border border-slate-200 border-t-2 border-t-[#133F68] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-base sm:text-lg font-bold text-[#133F68] font-eiu-display">
                    Lộ trình rèn luyện Sinh viên 5 tốt
                  </h2>
                  <span className="px-2.5 py-0.5 bg-[#0054A6]/10 text-[#0054A6] text-xs font-eiu-serif font-bold">
                    Đạt {String(metCriteriaCount).padStart(2, '0')} / 05 tiêu chuẩn
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] text-slate-600">
                  {sv5tApplication
                    ? `Hồ sơ mã ${sv5tApplication.id} đang ở bước: ${sv5tApplication.statusLabel}.`
                    : metCriteriaCount === 5
                    ? 'Bạn đã đủ điều kiện đăng ký xét chọn danh hiệu Sinh viên 5 tốt cấp Trường.'
                    : 'Mở từng tiêu chuẩn bên dưới để kiểm tra chỉ số còn thiếu và gợi ý hoạt động phù hợp.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddEvidenceForm(true);
                    setExpandedPillarId(null);
                  }}
                  className="min-h-[44px] sm:min-h-[38px] px-4 py-2 border border-[#133F68] text-[#133F68] hover:bg-[#EAE3D2] text-xs font-bold font-eiu-display inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm minh chứng ngoại khóa</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveAwardProgram(sv5tTruongProgram)}
                  className="min-h-[44px] sm:min-h-[38px] px-5 py-2 bg-[#0054A6] hover:bg-[#133F68] text-white text-xs font-bold uppercase tracking-wider font-eiu-display cursor-pointer"
                >
                  {sv5tApplication ? 'Xem hồ sơ đã nộp' : 'Nộp hồ sơ xét chọn'}
                </button>
              </div>
            </section>

            {/* 05 Thẻ Tiêu chuẩn Đóng/Mở (Progressive Disclosure) */}
            <div className="space-y-3">
              {sv5tStandards.map((item) => {
                const isOpen = expandedPillarId === item.id;
                const hasSuggestions =
                  item.suggestions.openEvents.length > 0 ||
                  item.suggestions.openQuizzes.length > 0;

                return (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 transition-colors"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setExpandedPillarId(isOpen ? null : item.id)
                      }
                      className="w-full p-4 sm:p-5 text-left flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/80 transition-colors"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <h3 className="text-sm sm:text-base font-bold text-[#133F68] font-eiu-display">
                          {item.title}
                        </h3>
                        <div className="text-xs text-slate-600">
                          {item.headlineMetric}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 ml-auto">
                        <span
                          className={`px-2.5 py-1 text-xs font-eiu-serif font-bold border whitespace-nowrap ${
                            item.passed
                              ? 'bg-[#51803A]/10 text-[#2E521D] border-[#51803A]/30'
                              : 'bg-[#C10230]/10 text-[#9E0024] border-[#C10230]/30'
                          }`}
                        >
                          {item.passed ? '✓ Đạt chuẩn' : 'Cần bổ sung'}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#133F68] transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-200 space-y-5 text-xs sm:text-[13px]">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#F8FAFC] border border-slate-200 p-4">
                          <div className="space-y-1">
                            <div className="font-bold text-[#133F68]">
                              Điều kiện bắt buộc
                            </div>
                            <p className="text-slate-700 leading-relaxed">
                              {item.hardRule}
                            </p>
                          </div>
                          <div className="space-y-1">
                            <div className="font-bold text-[#133F68]">
                              Tiêu chí phụ và minh chứng đã ghi nhận
                            </div>
                            <ul className="space-y-1 text-slate-700 list-disc pl-4">
                              {item.subRules.map((rule) => (
                                <li key={rule}>{rule}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {/* Máy tính GPA Học chế Quý EIU tích hợp gọn trong Tiêu chuẩn Học tập tốt */}
                        {item.hasGpaCalculator && (
                          <div className="border border-slate-200 divide-y divide-slate-200">
                            <div className="bg-[#133F68] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-xs font-eiu-display inline-flex items-center gap-2">
                                <Calculator className="w-4 h-4 text-[#00BCFF]" />
                                <span>Tính tự động GPA Học chế Quý EIU (Thu – Đông – Xuân)</span>
                              </span>
                              <span className="font-eiu-serif font-bold text-xs text-[#FCB900]">
                                Kết quả xét chọn: {effectiveGpa.toFixed(2)} / 4.00
                              </span>
                            </div>

                            <div className="divide-y divide-slate-200 text-xs">
                              {portalState.quarters.map((q, idx) => (
                                <div
                                  key={q.quarterName}
                                  className="grid grid-cols-1 sm:grid-cols-12 p-3.5 items-center gap-3"
                                >
                                  <div className="sm:col-span-6 font-semibold text-[#133F68]">
                                    {q.quarterName}
                                  </div>
                                  <div className="sm:col-span-3">
                                    <label
                                      htmlFor={`q-cred-${idx}`}
                                      className="block text-[11px] text-slate-600 mb-1"
                                    >
                                      Số tín chỉ
                                    </label>
                                    <input
                                      id={`q-cred-${idx}`}
                                      type="text"
                                      inputMode="numeric"
                                      value={q.creditsStr}
                                      onChange={(e) =>
                                        handleQuarterInputChange(
                                          idx,
                                          'creditsStr',
                                          e.target.value
                                        )
                                      }
                                      onBlur={() => handleQuarterBlur(idx, 'creditsStr')}
                                      className="w-full h-11 sm:h-9 px-3 border border-slate-300 rounded font-eiu-serif text-base sm:text-xs text-slate-900"
                                    />
                                  </div>
                                  <div className="sm:col-span-3">
                                    <label
                                      htmlFor={`q-gpa-${idx}`}
                                      className="block text-[11px] text-slate-600 mb-1"
                                    >
                                      GPA (Thang 4.00)
                                    </label>
                                    <input
                                      id={`q-gpa-${idx}`}
                                      type="text"
                                      inputMode="decimal"
                                      value={q.gpaStr}
                                      onChange={(e) =>
                                        handleQuarterInputChange(
                                          idx,
                                          'gpaStr',
                                          e.target.value
                                        )
                                      }
                                      onBlur={() => handleQuarterBlur(idx, 'gpaStr')}
                                      className="w-full h-11 sm:h-9 px-3 border border-slate-300 rounded font-eiu-serif text-base sm:text-xs font-bold text-[#0054A6]"
                                    />
                                  </div>
                                </div>
                              ))}

                              <div className="grid grid-cols-1 sm:grid-cols-12 p-3.5 items-center gap-3 bg-[#F8FAFC]">
                                <div className="sm:col-span-6">
                                  <label
                                    htmlFor="cum-gpa-input"
                                    className="font-bold text-[#133F68] block"
                                  >
                                    GPA Tích lũy toàn khóa
                                  </label>
                                  <span className="text-[11px] text-slate-600">
                                    Tự động chọn mức cao hơn giữa GPA năm học ({weightedYearGpa.toFixed(2)}) và GPA tích lũy
                                  </span>
                                </div>
                                <div className="sm:col-span-6">
                                  <input
                                    id="cum-gpa-input"
                                    type="text"
                                    inputMode="decimal"
                                    value={portalState.cumulativeGpaStr}
                                    onChange={(e) => {
                                      const cleaned = e.target.value
                                        .replace(/[^\d.,]/g, '')
                                        .slice(0, 5);
                                      updatePortalState((prev) => ({
                                        ...prev,
                                        cumulativeGpaStr: cleaned,
                                      }));
                                    }}
                                    onBlur={() => {
                                      const clamped = Math.min(
                                        4,
                                        Math.max(
                                          0,
                                          parseLocaleDecimal(portalState.cumulativeGpaStr)
                                        )
                                      );
                                      updatePortalState((prev) => ({
                                        ...prev,
                                        cumulativeGpaStr:
                                          prev.cumulativeGpaStr.trim() === ''
                                            ? '0.00'
                                            : clamped.toFixed(2),
                                      }));
                                    }}
                                    className="w-full sm:w-44 h-11 sm:h-9 px-3 border-2 border-[#0054A6] rounded font-eiu-serif text-base sm:text-xs font-bold text-[#133F68] bg-white"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Gợi ý Sự kiện và Cuộc thi đang mở phù hợp tiêu chuẩn */}
                        {hasSuggestions && (
                          <div className="space-y-2.5">
                            <div className="font-bold text-[#133F68] flex items-center gap-1.5">
                              <Sparkles className="w-4 h-4 text-[#FCB900]" />
                              <span>Hoạt động đang mở giúp hoàn thiện tiêu chuẩn này</span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {item.suggestions.openEvents.map((ev) => (
                                <Link
                                  key={ev.id}
                                  href={`/su-kien?event=${encodeURIComponent(ev.id)}`}
                                  className="p-3.5 border border-slate-200 hover:border-[#0054A6] bg-white flex flex-col justify-between gap-2 transition-colors"
                                >
                                  <div className="font-bold text-[#133F68] leading-snug">
                                    {ev.title}
                                  </div>
                                  <div className="flex items-center justify-between text-xs text-slate-600">
                                    <span className="font-eiu-serif text-[#0054A6] font-bold">
                                      +{ev.baseVolunteerDays.toFixed(1)} ngày TN
                                    </span>
                                    <span className="font-bold text-[#C10230]">
                                      Đăng ký ngay →
                                    </span>
                                  </div>
                                </Link>
                              ))}

                              {item.suggestions.openQuizzes.map((qz) => (
                                <button
                                  key={qz.id}
                                  type="button"
                                  onClick={() => setActiveModalContest(qz)}
                                  className="p-3.5 border border-slate-200 hover:border-[#0054A6] bg-white text-left flex flex-col justify-between gap-2 cursor-pointer transition-colors"
                                >
                                  <div className="font-bold text-[#133F68] leading-snug">
                                    Cuộc thi: {qz.title}
                                  </div>
                                  <div className="flex items-center justify-between text-xs text-slate-600">
                                    <span className="font-eiu-serif text-[#0054A6] font-bold">
                                      Đạt từ {qz.passScore}%
                                    </span>
                                    <span className="font-bold text-[#0054A6]">
                                      Làm bài ngay →
                                    </span>
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Khay Minh chứng Ngoại khóa Cá nhân */}
            <section className="bg-white border border-slate-200 border-t-2 border-t-[#133F68]">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-[#133F68] font-eiu-display">
                  Minh chứng ngoại khóa cá nhân ({portalState.externalEvidences.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddEvidenceForm((prev) => !prev)}
                  className="min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 bg-[#EAE3D2] hover:bg-[#dfd5be] text-[#133F68] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showAddEvidenceForm ? 'Ẩn biểu mẫu' : 'Bổ sung minh chứng'}</span>
                </button>
              </div>

              {showAddEvidenceForm && (
                <form
                  onSubmit={handleAddEvidence}
                  noValidate
                  className="p-5 bg-[#F8FAFC] border-b border-slate-200 space-y-4 text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="ev-criterion" className="font-bold text-[#133F68] block mb-1">
                        Tiêu chuẩn SV5T
                      </label>
                      <select
                        id="ev-criterion"
                        value={evCriterion}
                        onChange={(e) =>
                          setEvCriterion(e.target.value as Sv5tCriterionKey)
                        }
                        className="w-full min-h-[44px] sm:min-h-[38px] px-3 border border-slate-300 rounded bg-white text-base sm:text-xs"
                      >
                        <option value="Đạo đức tốt">Đạo đức tốt</option>
                        <option value="Học tập tốt">Học tập tốt</option>
                        <option value="Thể lực tốt">Thể lực tốt</option>
                        <option value="Tình nguyện tốt">Tình nguyện tốt</option>
                        <option value="Hội nhập tốt">Hội nhập tốt</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="ev-category" className="font-bold text-[#133F68] block mb-1">
                        Loại minh chứng
                      </label>
                      <select
                        id="ev-category"
                        value={evCategoryLabel}
                        onChange={(e) => setEvCategoryLabel(e.target.value)}
                        className="w-full min-h-[44px] sm:min-h-[38px] px-3 border border-slate-300 rounded bg-white text-base sm:text-xs"
                      >
                        <option value="Chứng chỉ ngoại ngữ">Chứng chỉ ngoại ngữ</option>
                        <option value="Giải thưởng / Học thuật">Giải thưởng / Học thuật</option>
                        <option value="Hoạt động ngoài trường">Hoạt động ngoài trường</option>
                        <option value="Giấy chứng nhận Thể thao">Giấy chứng nhận Thể thao</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="ev-date" className="font-bold text-[#133F68] block mb-1">
                        Ngày cấp
                      </label>
                      <input
                        id="ev-date"
                        type="text"
                        value={evDate}
                        onChange={(e) => setEvDate(e.target.value)}
                        placeholder="Ví dụ: 20/10/2026"
                        className="w-full min-h-[44px] sm:min-h-[38px] px-3 border border-slate-300 rounded bg-white text-base sm:text-xs"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="ev-title" className="font-bold text-[#133F68] block mb-1">
                        Tên chứng nhận / giải thưởng / hoạt động
                      </label>
                      <input
                        id="ev-title"
                        type="text"
                        required
                        maxLength={200}
                        value={evTitle}
                        onChange={(e) => {
                          setEvTitle(e.target.value);
                          if (evFormError) setEvFormError('');
                        }}
                        placeholder="Ví dụ: Giải Nhì Cuộc thi Hackathon Sinh viên Bình Dương 2026"
                        className="w-full min-h-[44px] sm:min-h-[38px] px-3 border border-slate-300 rounded bg-white text-base sm:text-xs"
                      />
                    </div>

                    <div>
                      <label htmlFor="ev-issuer" className="font-bold text-[#133F68] block mb-1">
                        Đơn vị cấp / Tổ chức
                      </label>
                      <input
                        id="ev-issuer"
                        type="text"
                        required
                        maxLength={120}
                        value={evIssuer}
                        onChange={(e) => {
                          setEvIssuer(e.target.value);
                          if (evFormError) setEvFormError('');
                        }}
                        placeholder="Ví dụ: Sở KH và CN"
                        className="w-full min-h-[44px] sm:min-h-[38px] px-3 border border-slate-300 rounded bg-white text-base sm:text-xs"
                      />
                    </div>

                    <div className="sm:col-span-2 lg:col-span-3">
                      <label htmlFor="ev-code" className="font-bold text-[#133F68] block mb-1">
                        Mã xác thực hoặc liên kết minh chứng (tùy chọn)
                      </label>
                      <input
                        id="ev-code"
                        type="text"
                        maxLength={200}
                        value={evCode}
                        onChange={(e) => setEvCode(e.target.value)}
                        placeholder="Số hiệu chứng chỉ hoặc đường dẫn Google Drive..."
                        className="w-full min-h-[44px] sm:min-h-[38px] px-3 border border-slate-300 rounded bg-white text-base sm:text-xs"
                      />
                    </div>
                  </div>

                  {evFormError && (
                    <p role="alert" className="text-[#C10230] font-semibold">
                      {evFormError}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      className="min-h-[44px] sm:min-h-[38px] px-5 py-2 bg-[#0054A6] hover:bg-[#133F68] text-white font-bold uppercase font-eiu-display rounded cursor-pointer"
                    >
                      Lưu minh chứng vào Hồ sơ
                    </button>
                  </div>
                </form>
              )}

              {portalState.externalEvidences.length > 0 ? (
                <div className="divide-y divide-slate-200 text-xs sm:text-[13px]">
                  {portalState.externalEvidences.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 bg-[#133F68] text-white text-[11px] font-bold">
                            {ev.criterion}
                          </span>
                          <span className="px-2 py-0.5 bg-[#EAE3D2] text-[#133F68] text-[11px] font-semibold">
                            {ev.categoryLabel}
                          </span>
                          {ev.referenceCode && (
                            <span className="font-eiu-serif text-slate-600 text-xs">
                              Mã: {ev.referenceCode}
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-[#133F68]">{ev.title}</div>
                        <div className="text-slate-600">
                          Đơn vị cấp: <strong>{ev.issuer}</strong> • Ngày cấp:{' '}
                          <span className="font-eiu-serif">{ev.issuedDate}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteEvidence(ev.id)}
                        aria-label={`Xóa minh chứng ${ev.title}`}
                        className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 border border-slate-300 hover:border-[#C10230] text-slate-600 hover:text-[#C10230] text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 text-xs text-slate-600">
                  Chưa có minh chứng ngoại khóa nào được lưu.
                </div>
              )}
            </section>
          </div>
        )}
    </>
  );
}
