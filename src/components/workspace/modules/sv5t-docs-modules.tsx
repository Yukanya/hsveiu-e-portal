'use client';

import React from 'react';
import Link from 'next/link';
import { FACULTY_METADATA } from '@/data/mock-data';
import type { Sv5tCandidateRecord } from '@/lib/portal-storage';
import type { WorkspaceModuleId } from '@/lib/workspace-config';
import type {
  BranchUnit,
  FacultyCode,
  OfficialDocumentItem,
  PlanSubmissionItem,
  PositionAssignment,
} from '@/types';
import { FileCheck2, Search } from 'lucide-react';

export const PLAN_STAGE_LABELS: Record<
  PlanSubmissionItem['stage'],
  { label: string; badgeClass: string; nextAction?: string }
> = {
  unit_submitted: {
    label: 'Bước 1/4: Cơ sở nộp',
    badgeClass: 'bg-slate-100 text-slate-800 border border-slate-200',
    nextAction: 'Cụm trưởng duyệt →',
  },
  cluster_reviewed: {
    label: 'Bước 2/4: Cụm trưởng đã thẩm định',
    badgeClass: 'bg-[#0054A6]/10 text-[#0054A6] border border-[#0054A6]/30',
    nextAction: 'VP 206.B06 rà thể thức →',
  },
  office_format_checked: {
    label: 'Bước 3/4: VP 206.B06 đã duyệt thể thức',
    badgeClass: 'bg-[#FCB900]/15 text-[#8F5200] border border-[#FCB900]/40',
    nextAction: 'BTK ký ban hành →',
  },
  btk_approved: {
    label: 'Bước 4/4: BTK đã ký ban hành',
    badgeClass: 'bg-[#51803A]/10 text-[#2E521D] border border-[#51803A]/30',
  },
};

interface Sv5tAndDocumentsModulesProps {
  activeModule: WorkspaceModuleId;
  activePosition: PositionAssignment;
  candidatesState: Sv5tCandidateRecord[];
  displayedCandidates: Sv5tCandidateRecord[];
  sv5tSearch: string;
  setSv5tSearch: React.Dispatch<React.SetStateAction<string>>;
  onlyTop10Sv5t: boolean;
  setOnlyTop10Sv5t: React.Dispatch<React.SetStateAction<boolean>>;
  branchFacultyFilter: 'ALL' | FacultyCode;
  setBranchFacultyFilter: React.Dispatch<React.SetStateAction<'ALL' | FacultyCode>>;
  branchSearch: string;
  setBranchSearch: React.Dispatch<React.SetStateAction<string>>;
  filteredBranches: BranchUnit[];
  docSearch: string;
  setDocSearch: React.Dispatch<React.SetStateAction<string>>;
  filteredPlans: PlanSubmissionItem[];
  filteredDocs: OfficialDocumentItem[];
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  handleRequestSv5tAdvance: (cand: Sv5tCandidateRecord) => void;
  handleRequestPlanAdvance: (plan: PlanSubmissionItem) => void;
}

export function Sv5tAndDocumentsModules({
  activeModule,
  activePosition,
  candidatesState,
  displayedCandidates,
  sv5tSearch,
  setSv5tSearch,
  onlyTop10Sv5t,
  setOnlyTop10Sv5t,
  branchFacultyFilter,
  setBranchFacultyFilter,
  branchSearch,
  setBranchSearch,
  filteredBranches,
  docSearch,
  setDocSearch,
  filteredPlans,
  filteredDocs,
  searchInputRef,
  handleRequestSv5tAdvance,
  handleRequestPlanAdvance,
}: Sv5tAndDocumentsModulesProps) {
  return (
    <>
            {/* ============================================================
                3. HỘI ĐỒNG XÉT CHỌN SV5T 3 CẤP VÀ TOP 10% (QĐ 09/2026)
               ============================================================ */}
            {activeModule === 'sv5t' && (
              <div className="space-y-5">
                <div className="bg-white border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setOnlyTop10Sv5t(false)}
                        className={`min-h-11 sm:min-h-9 px-4 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer font-eiu-display ${
                          !onlyTop10Sv5t
                            ? 'bg-[#C10230] text-white border-[#C10230]'
                            : 'bg-[#F5F5F5] text-[#133F68] border-slate-300'
                        }`}
                      >
                        Tất cả Hồ sơ Đạt chuẩn GPA ≥ 3.00 ({candidatesState.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setOnlyTop10Sv5t(true)}
                        className={`min-h-11 sm:min-h-9 px-4 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer font-eiu-display ${
                          onlyTop10Sv5t
                            ? 'bg-[#C10230] text-white border-[#C10230]'
                            : 'bg-[#F5F5F5] text-[#133F68] border-slate-300'
                        }`}
                      >
                        ★ Lọc Ứng viên Top 10% Tiêu biểu Toàn trường
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ws-sv5t-search" className="sr-only">
                      Tìm ứng viên SV5T
                    </label>
                    <div className="relative">
                      <Search
                        className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        id="ws-sv5t-search"
                        name="sv5tSearch"
                        ref={searchInputRef}
                        type="text"
                        value={sv5tSearch}
                        onChange={(e) => setSv5tSearch(e.target.value)}
                        placeholder="Tìm ứng viên, MSSV, Chi hội..."
                        className="w-full min-h-11 sm:min-h-9 pl-9 pr-3 bg-[#F8FAFC] border border-slate-300 text-base sm:text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0054A6]"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-300 overflow-x-auto">
                  <table className="eiu-table min-w-[760px]">
                    <thead>
                      <tr>
                        <th>Ứng viên • Chi hội</th>
                        <th>Chỉ số 05 Tiêu chuẩn</th>
                        <th className="w-52">Cấp xét duyệt hiện tại</th>
                        <th className="w-40 text-right">Phê duyệt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayedCandidates.map((c) => {
                        const requiredLevel = c.reviewStage === 2 ? 6 : 4;
                        const isDisabled =
                          activePosition.roleLevel < requiredLevel;
                        return (
                          <tr key={c.id}>
                            <td className="space-y-0.5">
                              <div className="font-bold text-[#133F68]">
                                {c.fullName}
                              </div>
                              <div className="text-xs font-eiu-serif text-slate-500">
                                {c.studentId} • {c.branchCode}
                              </div>
                              {c.isTop10Eligible && (
                                <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 bg-[#C10230] text-white text-[11px] font-bold uppercase font-eiu-display">
                                  ★ Ứng viên Top 10% Tiêu biểu
                                </span>
                              )}
                            </td>
                            <td className="text-xs text-slate-700 space-y-1">
                              <div>
                                ĐRL: <strong>{c.ethicsScore}</strong> • GPA MAX:{' '}
                                <strong className="font-eiu-serif text-[#0054A6]">
                                  {c.gpaMax.toFixed(2)}/4.00
                                </strong>{' '}
                                • TN:{' '}
                                <strong className="font-eiu-serif text-[#C10230]">
                                  {c.volunteerDays.toFixed(1)} ngày
                                </strong>
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {c.englishLevel} • Tích lũy:{' '}
                                <strong>{c.subCriteriaCount} tiêu chí phụ</strong>
                              </div>
                            </td>
                            <td className="text-xs">
                              {c.reviewStage === 3 ? (
                                <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 bg-[#51803A]/10 border border-[#51803A]/30 text-[#2E521D] text-[11px] font-bold">
                                  ✓ Cấp 3: Thường trực đã chốt
                                </span>
                              ) : c.reviewStage === 2 ? (
                                <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 bg-[#0054A6]/10 border border-[#0054A6]/30 text-[#0054A6] text-[11px] font-bold">
                                  Cấp 2: Ban TG-PT/TC-XDH duyệt
                                </span>
                              ) : (
                                <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 bg-[#EAE3D2] border border-[#A68556]/30 text-[#133F68] text-[11px] font-bold">
                                  Cấp 1: Cơ sở Hội sơ duyệt
                                </span>
                              )}
                            </td>
                            <td className="text-right">
                              {c.reviewStage < 3 ? (
                                <button
                                  type="button"
                                  disabled={isDisabled}
                                  title={
                                    isDisabled
                                      ? `Yêu cầu phân quyền từ Cấp ${requiredLevel}/6 trở lên để duyệt Cấp ${c.reviewStage + 1}`
                                      : `Phê duyệt hồ sơ lên Cấp ${c.reviewStage + 1}`
                                  }
                                  onClick={() => handleRequestSv5tAdvance(c)}
                                  className="min-h-11 sm:min-h-9 px-3 py-1.5 bg-[#0054A6] hover:bg-[#133F68] disabled:bg-slate-400 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                                >
                                  Duyệt Cấp {c.reviewStage + 1} →
                                </button>
                              ) : (
                                <span className="text-xs font-bold text-emerald-700 whitespace-nowrap">
                                  Đủ điều kiện QĐ
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ============================================================
                4. TẬP THỂ SV5T — 25 CHI HỘI THUỘC 04 CỤM KHOA
               ============================================================ */}
            {activeModule === 'collective' && (
              <div className="space-y-5">
                <div className="bg-white border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        { code: 'ALL', label: 'Tất cả 25 Chi hội' },
                        { code: 'BBS', label: 'Cụm QTKD (06)' },
                        { code: 'SET', label: 'Cụm Kỹ thuật (06)' },
                        { code: 'CIT', label: 'Cụm CNTT (07)' },
                        { code: 'SNS', label: 'Cụm KH Sức khỏe (06)' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.code}
                        type="button"
                        onClick={() => setBranchFacultyFilter(tab.code)}
                        className={`min-h-11 sm:min-h-9 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer font-eiu-display ${
                          branchFacultyFilter === tab.code
                            ? 'bg-[#C10230] text-white border-[#C10230]'
                            : 'bg-[#F5F5F5] text-[#133F68] border-slate-300'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div>
                    <label htmlFor="ws-branch-search" className="sr-only">
                      Tìm Chi hội theo mã lớp hoặc tên Cụm trưởng
                    </label>
                    <div className="relative">
                      <Search
                        className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        id="ws-branch-search"
                        name="branchSearch"
                        ref={searchInputRef}
                        type="text"
                        value={branchSearch}
                        onChange={(e) => setBranchSearch(e.target.value)}
                        placeholder="Tìm mã Chi hội hoặc Cụm trưởng..."
                        className="w-full min-h-11 sm:min-h-9 pl-9 pr-3 bg-[#F8FAFC] border border-slate-300 text-base sm:text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0054A6]"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-300 overflow-x-auto">
                  <table className="eiu-table min-w-[720px]">
                    <thead>
                      <tr>
                        <th className="w-28">Mã Chi hội</th>
                        <th>Cụm Khoa và Cụm trưởng</th>
                        <th className="w-24 text-center">ĐK SV5T</th>
                        <th className="w-52">Tỷ lệ Đạt SV5T</th>
                        <th className="w-32 text-right">Xếp loại</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBranches.map((branch) => {
                        const isQualified =
                          branch.sv5tRegisteredRate === 100 &&
                          branch.sv5tAchievedRate >= 30 &&
                          !branch.hasDisciplineViolation;
                        return (
                          <tr key={branch.id}>
                            <td className="font-eiu-serif font-bold text-[#133F68]">
                              <Link
                                href={`/to-chuc/${branch.slug}`}
                                className="hover:text-[#C10230] hover:underline"
                              >
                                {branch.code}
                              </Link>
                              <div className="text-[11px] font-normal text-slate-500">
                                {branch.totalMembers} HV
                              </div>
                            </td>
                            <td className="text-xs">
                              <div className="font-bold text-[#133F68]">
                                {FACULTY_METADATA[branch.facultyCode].nameVi}
                              </div>
                              <div className="text-slate-600">
                                {branch.clusterLeaderName}
                              </div>
                            </td>
                            <td className="text-center font-eiu-serif text-xs font-bold text-[#0054A6]">
                              {branch.sv5tRegisteredRate}%
                            </td>
                            <td>
                              <div className="space-y-1">
                                <div className="flex justify-between font-eiu-serif text-xs font-bold">
                                  <span
                                    className={
                                      isQualified
                                        ? 'text-emerald-700'
                                        : 'text-[#C10230]'
                                    }
                                  >
                                    {branch.sv5tAchievedRate}% / 30%
                                  </span>
                                  <span className="text-[11px] text-slate-500">
                                    0% KL
                                  </span>
                                </div>
                                <div className="w-full h-2 bg-slate-200">
                                  <div
                                    className={`h-full ${
                                      isQualified
                                        ? 'bg-[#51803A]'
                                        : 'bg-[#A68556]'
                                    }`}
                                    style={{
                                      width: `${Math.min(
                                        100,
                                        Math.round(
                                          (branch.sv5tAchievedRate / 45) * 100
                                        )
                                      )}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="text-right text-xs font-bold whitespace-nowrap">
                              {isQualified ? (
                                <span className="text-emerald-700">
                                  ✓ ĐẠT CHUẨN
                                </span>
                              ) : (
                                <span className="text-[#C10230]">
                                  ĐÔN ĐỐC CƠ SỞ
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ============================================================
                5. VĂN THƯ LƯU TRỮ VÀ TRÌNH DUYỆT KẾ HOẠCH 04 BƯỚC (DOCUMENTS)
               ============================================================ */}
            {activeModule === 'documents' && (
              <div className="space-y-6">
                <div className="bg-white border border-slate-200 p-4">
                  <label htmlFor="ws-doc-search" className="sr-only">
                    Tìm kế hoạch trình duyệt hoặc văn bản pháp lý
                  </label>
                  <div className="relative">
                    <Search
                      className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="ws-doc-search"
                      name="docSearch"
                      ref={searchInputRef}
                      type="text"
                      value={docSearch}
                      onChange={(e) => setDocSearch(e.target.value)}
                      placeholder="Tìm số kế hoạch, tên văn bản, đơn vị..."
                      className="w-full min-h-11 sm:min-h-9 pl-9 pr-3 bg-[#F8FAFC] border border-slate-300 text-base sm:text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0054A6]"
                    />
                  </div>
                </div>

                {/* Quy trình trình duyệt kế hoạch trực tuyến */}
                <div className="bg-white border border-slate-300 overflow-x-auto">
                  <div className="bg-[#133F68] text-white px-5 py-3 text-xs font-bold uppercase tracking-wider flex items-center justify-between font-eiu-display">
                    <span className="inline-flex items-center gap-2">
                      <FileCheck2 className="w-4 h-4 text-[#FCB900]" />
                      <span>Trình duyệt Kế hoạch Trực tuyến</span>
                    </span>
                  </div>
                  <table className="eiu-table min-w-[760px]">
                    <thead>
                      <tr>
                        <th className="w-32">Số KH</th>
                        <th>Tên Kế hoạch và Đơn vị trình</th>
                        <th className="w-56">Bước xử lý hiện tại</th>
                        <th className="w-44 text-right">Luân chuyển</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPlans.map((plan) => {
                        const stageMeta = PLAN_STAGE_LABELS[plan.stage];
                        const requiredLevel =
                          plan.stage === 'office_format_checked' ? 6 : 4;
                        const isDisabled =
                          activePosition.roleLevel < requiredLevel;
                        return (
                          <tr key={plan.id}>
                            <td className="font-eiu-serif text-xs font-bold text-[#133F68]">
                              {plan.planCode}
                              <div className="text-[11px] font-normal text-slate-500">
                                Tổ chức: {plan.eventDate}
                              </div>
                            </td>
                            <td className="space-y-1">
                              <div className="font-bold text-[#133F68]">
                                {plan.title}
                              </div>
                              <div className="text-xs text-slate-600">
                                {plan.submittingUnit} • {plan.clusterName}
                              </div>
                            </td>
                            <td>
                              <span
                                className={`inline-flex items-center whitespace-nowrap px-2 py-1 text-[11px] font-bold ${stageMeta.badgeClass}`}
                              >
                                {stageMeta.label}
                              </span>
                            </td>
                            <td className="text-right">
                              {stageMeta.nextAction ? (
                                <button
                                  type="button"
                                  disabled={isDisabled}
                                  title={
                                    isDisabled
                                      ? `Yêu cầu phân quyền từ Cấp ${requiredLevel}/6 trở lên để chuyển bước này`
                                      : stageMeta.nextAction
                                  }
                                  onClick={() => handleRequestPlanAdvance(plan)}
                                  className="min-h-11 sm:min-h-9 px-3 py-1.5 bg-[#0054A6] hover:bg-[#133F68] disabled:bg-slate-400 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                                >
                                  {stageMeta.nextAction}
                                </button>
                              ) : (
                                <span className="text-xs font-bold text-emerald-700 whitespace-nowrap">
                                  ✓ Đã ban hành
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Sổ Đăng ký Văn bản Đi / Quyết định Khóa II */}
                <div className="bg-white border border-slate-200">
                  <div className="bg-[#133F68] text-white px-5 py-3 text-xs font-bold uppercase tracking-wider flex flex-wrap items-center justify-between gap-2 font-eiu-display">
                    <span>
                      Sổ Đăng ký Văn bản Pháp lý Đã Ban hành (
                      {filteredDocs.length})
                    </span>
                    <Link
                      href="/van-ban"
                      className="text-[#00BCFF] hover:underline"
                    >
                      Mở Kho Văn bản Công khai →
                    </Link>
                  </div>
                  <div className="divide-y divide-slate-200 text-xs">
                    {filteredDocs.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-eiu-serif font-bold text-[#0054A6] mr-2">
                            {doc.documentNumber}
                          </span>
                          <span className="font-semibold text-[#133F68]">
                            {doc.title}
                          </span>
                        </div>
                        <span className="font-eiu-serif text-slate-500 shrink-0">
                          {doc.signedDate}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
    </>
  );
}
