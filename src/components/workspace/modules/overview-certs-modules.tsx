'use client';

import React from 'react';
import Link from 'next/link';
import { BRANCH_UNITS, CLUB_UNITS } from '@/data/mock-data';
import type { WorkspaceModuleId } from '@/lib/workspace-config';
import type {
  BranchUnit,
  EventItem,
  IssuedCertificateRecord,
  PositionAssignment,
} from '@/types';
import { CheckCircle2, Clock, Download, Eye, Search } from 'lucide-react';

export type IssueDecisionConfirmPayload = {
  type: 'issue_decision';
  eventId: string;
  title: string;
  baseVolunteerDays: number;
  isUnionWorkMultiplierEligible: boolean;
};

interface OverviewAndCertsModulesProps {
  activeModule: WorkspaceModuleId;
  activePosition: PositionAssignment;
  qualifiedCollectiveBranches: BranchUnit[];
  pendingCertEvents: EventItem[];
  filteredCertEvents: EventItem[];
  sortedPhuLuc1Certs: IssuedCertificateRecord[];
  nextDecisionSeq: number;
  certSearch: string;
  setCertSearch: React.Dispatch<React.SetStateAction<string>>;
  showPhuLuc1Table: boolean;
  setShowPhuLuc1Table: React.Dispatch<React.SetStateAction<boolean>>;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  handleApprove3DaysPrior: (eventId: string, title: string) => void;
  handleExportPhuLuc1Csv: () => void;
  onRequestIssueDecision: (payload: IssueDecisionConfirmPayload) => void;
}

export function OverviewAndCertsModules({
  activeModule,
  activePosition,
  qualifiedCollectiveBranches,
  pendingCertEvents,
  filteredCertEvents,
  sortedPhuLuc1Certs,
  nextDecisionSeq,
  certSearch,
  setCertSearch,
  showPhuLuc1Table,
  setShowPhuLuc1Table,
  searchInputRef,
  handleApprove3DaysPrior,
  handleExportPhuLuc1Csv,
  onRequestIssueDecision: setConfirmState,
}: OverviewAndCertsModulesProps) {
  return (
    <>
            {/* ============================================================
                1. TỔNG QUAN ĐIỀU HÀNH (OVERVIEW)
               ============================================================ */}
            {activeModule === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white border border-slate-200 p-5 space-y-2">
                    <div className="text-xs font-bold uppercase text-[#0054A6] font-eiu-display">
                      Cơ cấu Cấp Trường (Khóa II, 2026 – 2028)
                    </div>
                    <div className="text-lg font-bold text-[#133F68] font-eiu-display">
                      15 Ủy viên BCH • 05 Ban Thư ký • 05 Ban Kiểm tra
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      03 đơn vị chuyên môn trực thuộc: Văn phòng 206.B06 (Đồng
                      điều hành), Ban Tổ chức và Xây dựng Hội (05 Cụm), Ban
                      Tuyên giáo – Phong trào (02 Mảng + Đội CTVXK).
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 p-5 space-y-2">
                    <div className="text-xs font-bold uppercase text-[#C10230] font-eiu-display">
                      Mạng lưới 55 Cơ sở Hội Trực thuộc
                    </div>
                    <div className="text-lg font-bold text-[#133F68] font-eiu-display">
                      {BRANCH_UNITS.length} Chi hội (04 Khoa) •{' '}
                      {CLUB_UNITS.length} CLB – Đội – Nhóm
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Hiện có{' '}
                      <strong className="text-emerald-700">
                        {qualifiedCollectiveBranches.length}/
                        {BRANCH_UNITS.length} Chi hội
                      </strong>{' '}
                      đạt đủ 03 điều kiện Tập thể Sinh viên 5 Tốt cấp Trường
                      theo Quyết định 09/QĐ-HSV sửa đổi 2026.
                    </p>
                  </div>
                </div>

                {/* Hàng đợi phê duyệt ưu tiên */}
                <div className="bg-white border border-slate-200">
                  <div className="bg-[#133F68] text-white px-5 py-3 text-xs font-bold uppercase tracking-wider flex flex-wrap items-center justify-between gap-2 font-eiu-display">
                    <span>Hàng đợi Phê duyệt Ưu tiên</span>
                  </div>
                  <div className="divide-y divide-slate-200 text-xs">
                    {pendingCertEvents.length === 0 ? (
                      <div className="p-6 text-center text-emerald-700 font-semibold">
                        ✓ Toàn bộ hồ sơ ưu tiên trong hàng đợi đã được xử lý
                        hoàn tất.
                      </div>
                    ) : (
                      pendingCertEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="font-bold text-[#133F68] text-sm">
                              {ev.title}
                            </div>
                            <div className="text-slate-600">
                              Đơn vị: <strong>{ev.organizerUnit}</strong> • Quy
                              đổi gốc:{' '}
                              <strong className="font-eiu-serif text-[#C10230]">
                                +{ev.baseVolunteerDays.toFixed(1)} ngày
                              </strong>
                            </div>
                          </div>
                          {ev.preApprovalStatus === 'pending_tcxdh' ? (
                            <button
                              type="button"
                              disabled={activePosition.roleLevel < 4}
                              title={
                                activePosition.roleLevel < 4
                                  ? 'Yêu cầu phân quyền từ Cấp 4/6 trở lên để duyệt trước 03 ngày'
                                  : 'Duyệt chủ trương trước 03 ngày'
                              }
                              onClick={() =>
                                handleApprove3DaysPrior(ev.id, ev.title)
                              }
                              className="min-h-11 sm:min-h-9 px-4 py-2 bg-[#0054A6] hover:bg-[#133F68] disabled:bg-slate-400 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold uppercase tracking-wider shrink-0 cursor-pointer font-eiu-display"
                            >
                              Duyệt trước 03 ngày
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={activePosition.roleLevel < 6}
                              title={
                                activePosition.roleLevel < 6
                                  ? 'Yêu cầu phân quyền Cấp 6/6 (Thường trực / Chủ tịch HSV) để ký Quyết định'
                                  : `Ký Quyết định ${nextDecisionSeq}/QĐ-HSV`
                              }
                              onClick={() =>
                                setConfirmState({
                                  type: 'issue_decision',
                                  eventId: ev.id,
                                  title: ev.title,
                                  baseVolunteerDays: ev.baseVolunteerDays,
                                  isUnionWorkMultiplierEligible: Boolean(
                                    ev.isUnionWorkMultiplierEligible
                                  ),
                                })
                              }
                              className="min-h-11 sm:min-h-9 px-4 py-2 bg-[#C10230] hover:bg-[#a10228] disabled:bg-slate-400 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold uppercase tracking-wider shrink-0 cursor-pointer font-eiu-display"
                            >
                              Ký QĐ và Cấp E-Cert (SLA{' '}
                              {String(ev.slaDaysRemaining).padStart(2, '0')}N)
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================
                2. DUYỆT NGÀY TÌNH NGUYỆN VÀ CẤP GCN (CERTIFICATES)
               ============================================================ */}
            {activeModule === 'certificates' && (
              <div className="space-y-6">
                <div className="bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="relative flex-1 min-w-[220px]">
                    <label htmlFor="ws-cert-search" className="sr-only">
                      Tìm chương trình hoặc số quyết định
                    </label>
                    <Search
                      className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="ws-cert-search"
                      name="certEventSearch"
                      ref={searchInputRef}
                      type="text"
                      value={certSearch}
                      onChange={(e) => setCertSearch(e.target.value)}
                      placeholder="Tìm chương trình, đơn vị, số quyết định..."
                      className="w-full min-h-11 sm:min-h-9 pl-9 pr-3 bg-[#F8FAFC] border border-slate-300 text-base sm:text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0054A6]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleExportPhuLuc1Csv}
                      className="min-h-11 sm:min-h-9 px-3.5 py-1.5 bg-[#51803A] hover:bg-emerald-800 text-white font-bold uppercase tracking-wider cursor-pointer inline-flex items-center gap-1.5 font-eiu-display"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Xuất danh sách (CSV)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPhuLuc1Table(!showPhuLuc1Table)}
                      className="min-h-11 sm:min-h-9 px-3.5 py-1.5 bg-[#133F68] hover:bg-[#0054A6] text-white font-bold uppercase tracking-wider cursor-pointer font-eiu-display"
                    >
                      {showPhuLuc1Table
                        ? 'Ẩn danh sách đã cấp'
                        : `Xem danh sách đã cấp (${sortedPhuLuc1Certs.length})`}
                    </button>
                  </div>
                </div>

                {showPhuLuc1Table && (
                  <div className="bg-white border-2 border-[#133F68] overflow-x-auto">
                    <div className="bg-[#133F68] text-white px-5 py-3 text-xs font-bold uppercase tracking-wider flex flex-wrap items-center justify-between gap-2 font-eiu-display">
                      <span>
                        Danh sách Giấy chứng nhận đã cấp (
                        {sortedPhuLuc1Certs.length})
                      </span>
                      <Link
                        href={`/tra-cuu-gcn?q=${encodeURIComponent(
                          sortedPhuLuc1Certs[0]?.decisionNumber || '32/QĐ-HSV'
                        )}`}
                        className="text-[#00BCFF] hover:underline"
                      >
                        Mở trang Xác thực Công khai →
                      </Link>
                    </div>
                    <table className="eiu-table min-w-[760px]">
                      <thead>
                        <tr>
                          <th className="w-12 text-center">STT</th>
                          <th className="w-28">MSSV</th>
                          <th>Họ và tên • Đơn vị</th>
                          <th>Số QĐ • Vai trò</th>
                          <th className="w-28 text-right">Ngày TN</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sortedPhuLuc1Certs.map((cert, index) => (
                          <tr key={cert.id}>
                            <td className="text-center font-eiu-serif text-xs font-bold">
                              {String(index + 1).padStart(2, '0')}
                            </td>
                            <td className="font-eiu-serif text-xs font-bold text-[#133F68]">
                              {cert.studentId}
                            </td>
                            <td className="text-xs">
                              <div className="font-bold text-[#133F68]">
                                {cert.fullName}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {cert.unitName}
                              </div>
                            </td>
                            <td className="text-xs text-slate-700">
                              <span className="font-eiu-serif font-bold text-[#0054A6]">
                                {cert.decisionNumber}
                              </span>{' '}
                              • {cert.roleTitle}
                            </td>
                            <td className="text-right font-eiu-serif text-xs font-bold text-[#C10230]">
                              +{cert.volunteerDays.toFixed(1)} (×
                              {cert.multiplierApplied})
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="bg-white border border-slate-300 overflow-x-auto">
                  <table className="eiu-table min-w-[760px]">
                    <thead>
                      <tr>
                        <th>Chương trình và Đơn vị tổ chức</th>
                        <th className="w-48">Cơ chế Quy đổi Ngày TN</th>
                        <th className="w-48">Tiến độ và SLA</th>
                        <th className="w-44 text-right">Thao tác duyệt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCertEvents.map((ev) => (
                        <tr key={ev.id}>
                          <td className="space-y-1">
                            <div className="font-bold text-[#133F68]">
                              {ev.title}
                            </div>
                            <div className="text-xs text-slate-600">
                              {ev.organizerUnit} • SV5T:{' '}
                              <strong>{ev.sv5tCriterion}</strong>
                            </div>
                          </td>
                          <td className="text-xs">
                            <div className="font-eiu-serif font-bold text-[#C10230]">
                              Gốc: +{ev.baseVolunteerDays.toFixed(1)} ngày
                            </div>
                            <div className="text-[11px] text-slate-600 mt-0.5">
                              {ev.isUnionWorkMultiplierEligible
                                ? `${ev.volunteerCategory} (Nhân ×1, ×2, ×3)`
                                : `${ev.volunteerCategory} (Cố định ×1)`}
                            </div>
                          </td>
                          <td className="text-xs">
                            {ev.certWorkflowStatus === 'decision_issued' ? (
                              <span className="inline-flex items-center whitespace-nowrap gap-1 px-2 py-0.5 bg-[#51803A]/10 border border-[#51803A]/30 text-[#2E521D] text-[11px] font-bold">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#51803A] shrink-0" />
                                <span>Đã cấp {ev.decisionNumber}</span>
                              </span>
                            ) : ev.certWorkflowStatus ===
                              'list_submitted_sla' ? (
                              <span className="inline-flex items-center whitespace-nowrap gap-1 px-2 py-0.5 bg-[#FCB900]/15 border border-[#FCB900]/40 text-[#8F5200] text-[11px] font-bold">
                                <Clock className="w-3.5 h-3.5 text-[#8F5200] shrink-0" />
                                <span>
                                  SLA còn{' '}
                                  {String(ev.slaDaysRemaining).padStart(2, '0')}
                                  /07N
                                </span>
                              </span>
                            ) : ev.preApprovalStatus === 'pending_tcxdh' ? (
                              <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 bg-[#C10230]/10 border border-[#C10230]/30 text-[#9E0024] text-[11px] font-bold">
                                Chờ duyệt trước 03 ngày
                              </span>
                            ) : (
                              <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 bg-[#EAE3D2] border border-[#A68556]/30 text-[#133F68] text-[11px] font-semibold">
                                ✓ Đã duyệt chủ trương 3N
                              </span>
                            )}
                          </td>
                          <td className="text-right">
                            {ev.preApprovalStatus === 'pending_tcxdh' ? (
                              <button
                                type="button"
                                disabled={activePosition.roleLevel < 4}
                                title={
                                  activePosition.roleLevel < 4
                                    ? 'Yêu cầu phân quyền từ Cấp 4/6 trở lên để duyệt trước 03 ngày'
                                    : 'Duyệt chủ trương trước 03 ngày'
                                }
                                onClick={() =>
                                  handleApprove3DaysPrior(ev.id, ev.title)
                                }
                                className="min-h-11 sm:min-h-9 px-3 py-1.5 bg-[#0054A6] hover:bg-[#133F68] disabled:bg-slate-400 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                              >
                                Duyệt trước 3N
                              </button>
                            ) : ev.certWorkflowStatus ===
                              'list_submitted_sla' ? (
                              <button
                                type="button"
                                disabled={activePosition.roleLevel < 6}
                                title={
                                  activePosition.roleLevel < 6
                                    ? 'Yêu cầu phân quyền Cấp 6/6 (Thường trực / Chủ tịch HSV) để ký QĐ 28'
                                    : `Ký ${nextDecisionSeq}/QĐ-HSV và cấp E-Certificate`
                                }
                                onClick={() =>
                                  setConfirmState({
                                    type: 'issue_decision',
                                    eventId: ev.id,
                                    title: ev.title,
                                    baseVolunteerDays: ev.baseVolunteerDays,
                                    isUnionWorkMultiplierEligible: Boolean(
                                      ev.isUnionWorkMultiplierEligible
                                    ),
                                  })
                                }
                                className="min-h-11 sm:min-h-9 px-3 py-1.5 bg-[#C10230] hover:bg-[#a10228] disabled:bg-slate-400 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                              >
                                Ký QĐ và E-Cert
                              </button>
                            ) : ev.certWorkflowStatus === 'decision_issued' ? (
                              <Link
                                href={`/tra-cuu-gcn?q=${encodeURIComponent(
                                  ev.decisionNumber || '32/QĐ-HSV'
                                )}`}
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#0054A6] hover:text-[#C10230] whitespace-nowrap"
                              >
                                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Xem GCN</span>
                              </Link>
                            ) : (
                              <span className="text-[11px] text-slate-600">
                                Chờ kết thúc SK
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
    </>
  );
}
