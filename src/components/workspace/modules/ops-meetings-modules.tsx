'use client';

import React from 'react';
import Link from 'next/link';
import { STAFF_MEMBERS } from '@/data/mock-data';
import type { VoiceTicketRecord } from '@/lib/portal-storage';
import type { WorkspaceModuleId } from '@/lib/workspace-config';
import type {
  NewsPost,
  OfficeAssetItem,
  PositionAssignment,
  StaffMember,
} from '@/types';
import {
  ArrowRight,
  Building2,
  GitBranch,
  Layers,
  Lock,
  Package,
  Search,
  ShieldCheck,
  Vote,
} from 'lucide-react';

export const VOTE_OPTION_LABELS: Record<'APPROVE' | 'REJECT' | 'ABSTAIN', string> = {
  APPROVE: 'Tán thành Nghị quyết',
  REJECT: 'Không tán thành Nghị quyết',
  ABSTAIN: 'Ý kiến khác',
};

const OFFICE_SHIFTS = [
  {
    day: 'Thứ Hai',
    morning: 'Phạm Thị Hồng Ngọc (Phó CVP)',
    afternoon: 'Lương Gia Hân (Cán bộ VP – Tài chính)',
    roomStatus: 'Trực hành chính 08:00 – 16:30',
  },
  {
    day: 'Thứ Ba',
    morning: 'Lê Thị Hải Yến (Phó CVP – Văn thư)',
    afternoon: 'Đào Văn Thanh (Cán bộ VP – Quản trị)',
    roomStatus: 'Tiếp nhận Phụ lục 1 GCN',
  },
  {
    day: 'Thứ Tư',
    morning: 'Nguyễn Như Quỳnh (Tổng Thư ký – Nội bộ)',
    afternoon: 'Nguyễn Mỹ Hạnh (Chánh VP – Đối ngoại)',
    roomStatus: 'Giao ban Đồng điều hành VP',
  },
  {
    day: 'Thứ Năm',
    morning: 'Phạm Thị Hồng Ngọc (Phó CVP)',
    afternoon: 'Lê Thị Hải Yến (Phó CVP – Văn thư)',
    roomStatus: 'Rà thể thức và Đóng dấu Mộc',
  },
  {
    day: 'Thứ Sáu',
    morning: 'Lương Gia Hân (Cán bộ VP)',
    afternoon: 'Đào Văn Thanh (Cán bộ VP)',
    roomStatus: 'Kiểm kê tài sản Phòng 206.B06',
  },
];

const SEAL_LOGS = [
  {
    id: 'seal-01',
    docNumber: '32/QĐ-HSV',
    docTitle: 'Quyết định công nhận GCN Tập huấn Cán bộ Đoàn – Hội 2026 (11 SV)',
    approvedBy: 'Trương Châu Phước Lộc (Chủ tịch HSV)',
    stampedBy: 'Lê Thị Hải Yến (Phó CVP)',
    date: '19/10/2026',
  },
  {
    id: 'seal-02',
    docNumber: '15/KH-HSV',
    docTitle: 'Kế hoạch Ngày hội Sinh viên Khỏe và Kiểm tra Thể lực cấp Trường',
    approvedBy: 'Nguyễn Như Quỳnh (PCT Thường trực)',
    stampedBy: 'Nguyễn Mỹ Hạnh (Chánh VP)',
    date: '21/10/2026',
  },
];

interface OperationsAndMeetingsModulesProps {
  activeModule: WorkspaceModuleId;
  activePosition: PositionAssignment;
  currentPersona: StaffMember;
  cmsSearch: string;
  setCmsSearch: React.Dispatch<React.SetStateAction<string>>;
  filteredNewsPosts: NewsPost[];
  assetsState: OfficeAssetItem[];
  handleToggleAssetReturn: (assetId: string, name: string) => void;
  isBchVoter: boolean;
  myVote: 'APPROVE' | 'REJECT' | 'ABSTAIN' | null;
  bchVoteTally: { total: number; approve: number; reject: number; abstain: number };
  handleCastVote: (choice: 'APPROVE' | 'REJECT' | 'ABSTAIN') => void;
  onRequestUnlockVote: () => void;
  canViewFeedbackBox: boolean;
  submittedVoiceTickets: (VoiceTicketRecord & { personaKey: string })[];
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

export function OperationsAndMeetingsModules({
  activeModule,
  activePosition,
  currentPersona,
  cmsSearch,
  setCmsSearch,
  filteredNewsPosts,
  assetsState,
  handleToggleAssetReturn,
  isBchVoter,
  myVote,
  bchVoteTally,
  handleCastVote,
  onRequestUnlockVote,
  canViewFeedbackBox,
  submittedVoiceTickets,
  searchInputRef,
}: OperationsAndMeetingsModulesProps) {
  return (
    <>
            {/* ============================================================
                6. BAN TUYÊN GIÁO - PHONG TRÀO VÀ ĐỘI CTV XUNG KÍCH (TGPT)
               ============================================================ */}
            {activeModule === 'tgpt' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="bg-white border border-slate-200">
                    <div className="bg-[#133F68] text-white px-4 py-3 text-xs font-bold uppercase tracking-wider flex items-center gap-2 font-eiu-display">
                      <Layers className="w-4 h-4 text-[#00BCFF]" />
                      <span>Mảng Tuyên giáo (03 Tiểu ban)</span>
                    </div>
                    <div className="p-4 space-y-2.5 text-xs">
                      <div>
                        Trưởng mảng:{' '}
                        <strong className="text-[#133F68]">
                          Đ/c Đặng Trí Toàn
                        </strong>{' '}
                        (UV BCH, Phó Trưởng BKT)
                      </div>
                      <div>
                        02 Phó Trưởng ban: <strong>Đ/c Võ Chí Kiên</strong> •{' '}
                        <strong>Đ/c Liêu Gia Kỳ</strong>
                      </div>
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5 font-eiu-serif text-[11px]">
                        <span className="px-2 py-1 bg-[#F0F6FC] border border-slate-200 text-[#133F68] font-bold">
                          Tiểu ban Design
                        </span>
                        <span className="px-2 py-1 bg-[#F0F6FC] border border-slate-200 text-[#133F68] font-bold">
                          Tiểu ban Video
                        </span>
                        <span className="px-2 py-1 bg-[#F0F6FC] border border-slate-200 text-[#133F68] font-bold">
                          Tiểu ban Photo
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200">
                    <div className="bg-[#C10230] text-white px-4 py-3 text-xs font-bold uppercase tracking-wider flex items-center gap-2 font-eiu-display">
                      <GitBranch className="w-4 h-4 text-[#FCB900]" />
                      <span>Mảng Phong trào và Đội CTV Xung kích</span>
                    </div>
                    <div className="p-4 space-y-2.5 text-xs">
                      <div>
                        Trưởng mảng:{' '}
                        <strong className="text-[#133F68]">
                          Đ/c Nguyễn Mai Gia Tường
                        </strong>{' '}
                        (UV BTK, CN CLB SV5T)
                      </div>
                      <div>
                        02 Phó Trưởng ban:{' '}
                        <strong>Đ/c Nguyễn Thị Thùy Nhi</strong> •{' '}
                        <strong>Đ/c Nguyễn Thanh Đạt</strong> (Đội trưởng Đội
                        CTVXK)
                      </div>
                      <div className="pt-2 border-t border-slate-100 space-y-1.5">
                        <div className="text-[11px] text-slate-600">
                          • 03 Tiểu ban Phong trào:{' '}
                          <strong>Tài chính • Nội dung – Kịch bản • MC</strong>
                        </div>
                        <div className="text-[11px] text-[#C10230] font-semibold">
                          • Đội CTV Xung kích quản lý 02 Tiểu ban:{' '}
                          <strong>Hậu cần – Sân khấu</strong> và{' '}
                          <strong>Lễ tân – Khánh tiết – Văn thể mỹ</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tìm kiếm & Quản trị CMS Tin tức đã xuất bản */}
                <div className="bg-white border border-slate-200 p-4">
                  <label htmlFor="ws-cms-search" className="sr-only">
                    Tìm bài viết CMS trong mục Tuyên giáo
                  </label>
                  <div className="relative">
                    <Search
                      className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="ws-cms-search"
                      name="cmsSearch"
                      ref={searchInputRef}
                      type="text"
                      value={cmsSearch}
                      onChange={(e) => setCmsSearch(e.target.value)}
                      placeholder="Tìm tiêu đề hoặc chuyên mục bài viết..."
                      className="w-full min-h-11 sm:min-h-9 pl-9 pr-3 bg-[#F8FAFC] border border-slate-300 text-base sm:text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0054A6]"
                    />
                  </div>
                </div>

                <div className="bg-white border border-slate-300 overflow-x-auto">
                  <div className="bg-[#133F68] text-white px-5 py-3 text-xs font-bold uppercase tracking-wider flex flex-wrap items-center justify-between gap-2 font-eiu-display">
                    <span>
                      Quản trị Bản tin CMS Cổng thông tin (
                      {filteredNewsPosts.length} bài đã xuất bản)
                    </span>
                    <Link
                      href="/tin-tuc"
                      className="text-[#00BCFF] hover:underline"
                    >
                      Mở Chuyên trang Tin tức →
                    </Link>
                  </div>
                  <table className="eiu-table min-w-[680px]">
                    <thead>
                      <tr>
                        <th>Tiêu đề bài viết</th>
                        <th className="w-44">Chuyên mục</th>
                        <th className="w-28 text-center">Lượt đọc</th>
                        <th className="w-24 text-right">Xem bài</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredNewsPosts.map((post) => (
                        <tr key={post.id}>
                          <td className="text-xs font-bold text-[#133F68]">
                            {post.title}
                          </td>
                          <td className="text-xs text-slate-700">
                            {post.categoryLabel}
                          </td>
                          <td className="text-center font-eiu-serif text-xs text-slate-600">
                            {post.viewCount.toLocaleString('vi-VN')}
                          </td>
                          <td className="text-right whitespace-nowrap">
                            <Link
                              href={`/tin-tuc/${post.slug}`}
                              className="inline-flex items-center gap-1 text-xs font-bold text-[#0054A6] hover:text-[#C10230]"
                            >
                              <span>Mở</span>
                              <ArrowRight
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ============================================================
                7. VĂN PHÒNG 206.B06, TÀI SẢN VÀ CON DẤU MỘC (OFFICE — QĐ 24)
               ============================================================ */}
            {activeModule === 'office' && (
              <div className="space-y-6">
                {/* Lịch trực Phòng 206.B06 */}
                <div className="bg-white border border-slate-300 overflow-x-auto">
                  <div className="bg-[#133F68] text-white px-5 py-3 text-xs font-bold uppercase tracking-wider flex items-center gap-2 font-eiu-display">
                    <Building2 className="w-4 h-4 text-[#FCB900] shrink-0" />
                    <span>Lịch trực Hành chính Văn phòng 206.B06</span>
                  </div>
                  <table className="eiu-table min-w-[720px]">
                    <thead>
                      <tr>
                        <th className="w-28">Ngày trực</th>
                        <th>Ca Sáng (08:00 – 11:30)</th>
                        <th>Ca Chiều (13:00 – 16:30)</th>
                        <th className="w-48">Trọng tâm nghiệp vụ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {OFFICE_SHIFTS.map((s) => (
                        <tr key={s.day}>
                          <td className="font-bold text-[#133F68] text-xs">
                            {s.day}
                          </td>
                          <td className="text-xs text-slate-700">
                            {s.morning}
                          </td>
                          <td className="text-xs text-slate-700">
                            {s.afternoon}
                          </td>
                          <td className="text-xs font-semibold text-emerald-700">
                            {s.roomStatus}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Sổ Mượn - Trả Tài sản và Thiết bị Dùng chung Phòng 206.B06 */}
                <div className="bg-white border border-slate-300 overflow-x-auto">
                  <div className="bg-[#133F68] text-white px-5 py-3 text-xs font-bold uppercase tracking-wider flex items-center gap-2 font-eiu-display">
                    <Package className="w-4 h-4 text-[#00BCFF] shrink-0" />
                    <span>
                      Sổ Quản lý Tài sản và Thiết bị Dùng chung Phòng 206.B06
                    </span>
                  </div>
                  <table className="eiu-table min-w-[720px]">
                    <thead>
                      <tr>
                        <th className="w-32">Mã tài sản</th>
                        <th>Tên thiết bị và Đơn vị đang mượn</th>
                        <th className="w-28 text-center">Tồn kho</th>
                        <th className="w-36 text-right">Cập nhật</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assetsState.map((ast) => (
                        <tr key={ast.id}>
                          <td className="font-eiu-serif text-xs font-bold text-[#133F68]">
                            {ast.assetCode}
                          </td>
                          <td className="space-y-0.5 text-xs">
                            <div className="font-bold text-[#133F68]">
                              {ast.name}
                            </div>
                            {ast.status === 'borrowed' ? (
                              <div className="text-[#C10230]">
                                Đang mượn: <strong>{ast.borrowerUnit}</strong> (
                                {ast.borrowerName} • Hạn trả: {ast.dueDate})
                              </div>
                            ) : (
                              <div className="text-emerald-700 font-medium">
                                ✓ Sẵn sàng tại kho Phòng 206.B06
                              </div>
                            )}
                          </td>
                          <td className="text-center font-eiu-serif text-xs font-bold">
                            {ast.availableQty} / {ast.totalQty}
                          </td>
                          <td className="text-right">
                            <button
                              type="button"
                              disabled={activePosition.roleLevel < 3}
                              title={
                                activePosition.roleLevel < 3
                                  ? 'Yêu cầu phân quyền từ Cấp 3/6 (BCH Cơ sở / Chủ nhiệm CLB trở lên) để mượn – trả thiết bị'
                                  : ast.status === 'borrowed'
                                  ? 'Xác nhận đã trả về kho 206.B06'
                                  : 'Đăng ký mượn thiết bị'
                              }
                              onClick={() =>
                                handleToggleAssetReturn(ast.id, ast.name)
                              }
                              className={`min-h-11 sm:min-h-9 px-3 py-1.5 text-xs font-bold cursor-pointer disabled:bg-slate-400 disabled:opacity-50 disabled:cursor-not-allowed text-white whitespace-nowrap ${
                                ast.status === 'borrowed'
                                  ? 'bg-[#51803A] hover:bg-emerald-800'
                                  : 'bg-[#0054A6] hover:bg-[#133F68]'
                              }`}
                            >
                              {ast.status === 'borrowed'
                                ? 'Xác nhận trả'
                                : 'Đăng ký mượn'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Nhật ký đóng dấu Mộc pháp lý */}
                <div className="bg-white border border-slate-200">
                  <div className="bg-[#133F68] text-white px-5 py-3 text-xs font-bold uppercase tracking-wider font-eiu-display">
                    Nhật ký Đóng dấu Pháp lý (Mộc Hội Sinh viên Trường)
                  </div>
                  <div className="divide-y divide-slate-200 text-xs">
                    {SEAL_LOGS.map((log) => (
                      <div key={log.id} className="p-4 space-y-1">
                        <div className="flex flex-wrap justify-between gap-2 font-bold text-[#133F68]">
                          <span>
                            {log.docNumber} — {log.docTitle}
                          </span>
                          <span className="font-eiu-serif text-slate-500">
                            {log.date}
                          </span>
                        </div>
                        <div className="text-slate-600">
                          Thẩm quyền ký: <strong>{log.approvedBy}</strong> • Văn
                          thư đóng dấu: <strong>{log.stampedBy}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================
                8. HỌP KHÔNG GIẤY VÀ BAN KIỂM TRA (MEETINGS — QĐ 23)
               ============================================================ */}
            {activeModule === 'meetings' && (
              <div className="space-y-6">
                {/* Phòng họp không giấy & Biểu quyết điện tử */}
                <div className="bg-white border-2 border-[#133F68]">
                  <div className="bg-[#133F68] text-white px-5 py-3 text-xs font-bold uppercase tracking-wider flex flex-wrap items-center justify-between gap-2 font-eiu-display">
                    <span className="inline-flex items-center gap-2">
                      <Vote className="w-4 h-4 text-[#FCB900] shrink-0" />
                      <span>Biểu quyết Nghị quyết Hội nghị</span>
                    </span>
                    <span className="font-eiu-serif text-[#00BCFF]">
                      PHÒNG 206.B06
                    </span>
                  </div>

                  <div className="p-5 space-y-4 text-xs">
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-[#133F68] font-eiu-display">
                        Dự thảo Nghị quyết Hội nghị Ban Chấp hành Mở rộng Quý
                        IV/2026 (15 đ/c BCH và 05 đ/c BKT)
                      </div>
                      <p className="text-slate-600 leading-relaxed max-w-prose">
                        Nội dung biểu quyết: Thông qua chỉ tiêu hỗ trợ 04 Chi
                        hội Tân sinh viên Khóa K26 đạt chuẩn Tập thể SV5T và áp
                        dụng 100% tiêu chí Sự kiện Xanh UN SDGs cho Chiến dịch
                        Xuân Tình nguyện 2027.
                      </p>
                    </div>

                    {!isBchVoter && (
                      <div className="p-3 bg-[#FFF9F0] border border-[#A68556]/40 text-xs text-slate-700">
                        Quyền biểu quyết Nghị quyết Ban Chấp hành dành cho{' '}
                        <strong>{bchVoteTally.total} Ủy viên BCH đương nhiệm</strong>.
                        Ban Kiểm tra và các bộ phận chuyên môn dự họp với tư cách
                        giám sát và tham mưu.
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        disabled={!isBchVoter || myVote !== null}
                        title={
                          !isBchVoter
                            ? 'Chỉ Ủy viên Ban Chấp hành (15 đ/c) có quyền biểu quyết Nghị quyết BCH'
                            : myVote !== null
                            ? 'Phiếu đã được ghi nhận; bấm "Đổi phiếu biểu quyết" nếu muốn thay đổi'
                            : 'Bỏ phiếu Tán thành'
                        }
                        onClick={() => handleCastVote('APPROVE')}
                        className={`p-3 border text-left cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed ${
                          myVote === 'APPROVE'
                            ? 'border-2 border-[#51803A] bg-[#51803A]/10'
                            : 'border-slate-200 bg-[#F8FAFC] hover:border-[#133F68]'
                        }`}
                      >
                        <div className="font-bold text-[#2E521D] uppercase font-eiu-display">
                          Tán thành
                        </div>
                        <div className="text-xl font-extrabold font-eiu-serif text-[#133F68] mt-1">
                          {bchVoteTally.approve} / {bchVoteTally.total} phiếu
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={!isBchVoter || myVote !== null}
                        title={
                          !isBchVoter
                            ? 'Chỉ Ủy viên Ban Chấp hành (15 đ/c) có quyền biểu quyết Nghị quyết BCH'
                            : myVote !== null
                            ? 'Phiếu đã được ghi nhận; bấm "Đổi phiếu biểu quyết" nếu muốn thay đổi'
                            : 'Bỏ phiếu Không tán thành'
                        }
                        onClick={() => handleCastVote('REJECT')}
                        className={`p-3 border text-left cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed ${
                          myVote === 'REJECT'
                            ? 'border-2 border-[#C10230] bg-rose-50'
                            : 'border-slate-200 bg-[#F8FAFC] hover:border-[#133F68]'
                        }`}
                      >
                        <div className="font-bold text-[#C10230] uppercase font-eiu-display">
                          Không tán thành
                        </div>
                        <div className="text-xl font-extrabold font-eiu-serif text-[#133F68] mt-1">
                          {bchVoteTally.reject} / {bchVoteTally.total} phiếu
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={!isBchVoter || myVote !== null}
                        title={
                          !isBchVoter
                            ? 'Chỉ Ủy viên Ban Chấp hành (15 đ/c) có quyền biểu quyết Nghị quyết BCH'
                            : myVote !== null
                            ? 'Phiếu đã được ghi nhận; bấm "Đổi phiếu biểu quyết" nếu muốn thay đổi'
                            : 'Bỏ phiếu Ý kiến khác'
                        }
                        onClick={() => handleCastVote('ABSTAIN')}
                        className={`p-3 border text-left cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed ${
                          myVote === 'ABSTAIN'
                            ? 'border-2 border-[#A68556] bg-[#FFF9F0]'
                            : 'border-slate-200 bg-[#F8FAFC] hover:border-[#133F68]'
                        }`}
                      >
                        <div className="font-bold text-[#7A5928] uppercase font-eiu-display">
                          Ý kiến khác
                        </div>
                        <div className="text-xl font-extrabold font-eiu-serif text-[#133F68] mt-1">
                          {bchVoteTally.abstain} / {bchVoteTally.total} phiếu
                        </div>
                      </button>
                    </div>

                    {myVote !== null && (
                      <div className="bg-[#F0F6FC] border border-[#0054A6]/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs text-[#133F68]">
                          ✓ Đã chốt phiếu biểu quyết của{' '}
                          <strong>{currentPersona.fullName}</strong>:{' '}
                          <strong className="text-[#0054A6]">
                            {VOTE_OPTION_LABELS[myVote]}
                          </strong>
                        </div>
                        <button
                          type="button"
                          disabled={!isBchVoter}
                          onClick={onRequestUnlockVote}
                          className="min-h-11 sm:min-h-9 px-3.5 py-1.5 border border-[#133F68] bg-white hover:bg-[#133F68] hover:text-white text-[#133F68] text-xs font-bold uppercase cursor-pointer transition-colors font-eiu-display disabled:opacity-50"
                        >
                          Đổi phiếu biểu quyết
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Giám sát Ban Kiểm tra & Hộp thư Lắng nghe (khóa theo đúng thẩm quyền) */}
                <div className="bg-white border border-slate-200">
                  <div className="bg-[#133F68] text-white px-5 py-3 text-xs font-bold uppercase tracking-wider flex items-center gap-2 font-eiu-display">
                    <ShieldCheck className="w-4 h-4 text-[#00BCFF] shrink-0" />
                    <span>
                      Ban Kiểm tra HSV Trường (
                      {
                        STAFF_MEMBERS.filter((s) => s.bktRole !== 'Không')
                          .length
                      }{' '}
                      đ/c) — Trưởng ban: Đ/c Trần Thị Thu Huyền
                    </span>
                  </div>
                  {canViewFeedbackBox ? (
                    <div className="divide-y divide-slate-200 text-xs">
                      {submittedVoiceTickets.map((ticket) => {
                        const displayCode = ticket.id.startsWith('#')
                          ? ticket.id
                          : `#${ticket.id}`;
                        const senderDisplay = ticket.isAnonymous
                          ? 'Ẩn danh từ Cổng Hội viên'
                          : ticket.senderFullName
                          ? `Gửi từ ${ticket.senderFullName}${
                              ticket.senderStudentId &&
                              ticket.senderStudentId !== '-'
                                ? ` (${ticket.senderStudentId})`
                                : ''
                            }`
                          : 'Gửi định danh từ Cổng Hội viên';
                        return (
                          <div
                            key={`${ticket.personaKey}:${ticket.id}`}
                            className="p-4 space-y-1 bg-[#FFF9F0]"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-[#133F68]">
                                Hồ sơ {displayCode} — {ticket.category} (
                                {senderDisplay})
                              </span>
                              <span className="font-eiu-serif text-[11px] text-slate-600">
                                {ticket.createdAt}
                              </span>
                            </div>
                            <p className="text-slate-700 leading-relaxed">
                              {ticket.content}
                            </p>
                            <div className="text-[#0054A6] font-semibold">
                              • Trạng thái tiếp nhận: {ticket.status} (Đơn vị thụ
                              lý:{' '}
                              {ticket.recipient === 'BKT'
                                ? 'Ban Kiểm tra HSV'
                                : 'Ban Tuyên giáo – Phong trào'}
                              )
                            </div>
                          </div>
                        );
                      })}
                      <div className="p-4 space-y-1">
                        <div className="font-bold text-[#133F68]">
                          Hồ sơ #BKT-2601 — Kiến nghị mở thêm đợt Kiểm tra Thể
                          lực Sinh viên Khỏe cho sinh viên thực tập lâm sàng
                          Khoa KHSK
                        </div>
                        <div className="text-emerald-700 font-semibold">
                          ✓ Đã chuyển Ban TG-PT (Mảng Phong trào) bố trí lịch
                          kiểm tra bổ sung vào Chủ nhật.
                        </div>
                      </div>
                      <div className="p-4 space-y-1">
                        <div className="font-bold text-[#133F68]">
                          Hồ sơ #BKT-2602 — Rà soát định kỳ quy trình xuất Phụ
                          lục 1 sắp xếp tăng dần MSSV tại các Câu lạc bộ
                        </div>
                        <div className="text-emerald-700 font-semibold">
                          ✓ 100% Quyết định ban hành trên E-Office tuân thủ đúng
                          SLA 07 ngày làm việc (Quyết định 28/QĐ-HSV).
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-5 text-xs text-slate-600 flex items-center gap-2.5 bg-[#F8FAFC]">
                      <Lock className="w-4 h-4 text-[#C10230] shrink-0" />
                      <span>
                        Nội dung Hộp thư Lắng nghe và hồ sơ giám sát chỉ mở cho
                        nhân sự <strong>Ban Kiểm tra</strong>,{' '}
                        <strong>Ban Tuyên giáo – Phong trào</strong> và{' '}
                        <strong>Thường trực Hội Sinh viên Trường</strong> theo
                        quy chế bảo mật thông tin người phản ánh.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
    </>
  );
}
