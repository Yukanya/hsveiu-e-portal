'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Calendar, CheckCircle2, FileCheck2, Flag, MapPin, Sparkles, Target, Users } from 'lucide-react';
import { SubpageBanner } from '@/components/public/subpage-banner';
import { HSV_EIU_OVERVIEW } from '@/data/about-data';
import type { DirectoryMember } from '@/data/school-staff';
import { SchoolOrganization, type BranchId } from './school-organization';

type MainTabId = 'hsv-eiu' | 'co-cau';

const orgAliases: Record<string, BranchId> = {
  'co-cau': 'bch',
  chart: 'bch',
  bch: 'bch',
  staff: 'bch',
  btk: 'btk',
  bkt: 'bkt',
  tgpt: 'tgpt',
  vp: 'vp',
  tcxdh: 'tcxdh',
};

export function Introduction({ members }: { members: DirectoryMember[] }) {
  const params = useSearchParams();
  const tab = params.get('tab')?.trim().toLowerCase() ?? '';
  const branch = Object.hasOwn(orgAliases, tab) ? orgAliases[tab] : undefined;
  const mainTab: MainTabId = branch ? 'co-cau' : 'hsv-eiu';
  const [posterFailed, setPosterFailed] = useState(false);

  function setMainTab(next: MainTabId | BranchId) {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', next);
    window.history.replaceState(null, '', url);
  }

  return (
    <div className="bg-[#F5F5F5] min-h-screen pb-16">
      <SubpageBanner
        title={
          mainTab === 'hsv-eiu'
            ? 'HỘI SINH VIÊN TRƯỜNG ĐẠI HỌC QUỐC TẾ MIỀN ĐÔNG'
            : 'Cơ cấu tổ chức cấp trường'
        }
        subtitle={
          mainTab === 'hsv-eiu'
            ? 'Sứ mệnh, vai trò, hành trình hình thành, dấu ấn Đại hội II và các chương trình tiêu biểu đồng hành cùng sinh viên EIU.'
            : 'Hội Sinh viên EIU khóa II, nhiệm kỳ 2026 – 2028'
        }
        breadcrumbs={[
          { label: 'Giới thiệu', href: '/gioi-thieu' },
          {
            label:
              mainTab === 'hsv-eiu'
                ? 'Hội Sinh viên EIU'
                : 'Cơ cấu tổ chức cấp trường',
          },
        ]}
      />

      {/* Thanh chuyển 02 tab chính ngay trên cùng 01 trang + lối tắt sang 02 trang còn lại */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Chuyển đổi nội dung Giới thiệu Hội Sinh viên EIU"
            className="flex items-stretch gap-2"
          >
            <button
              type="button"
              aria-pressed={mainTab === 'hsv-eiu'}
              onClick={() => setMainTab('hsv-eiu')}
              className={`min-h-[44px] sm:min-h-[40px] px-2.5 sm:px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider font-eiu-display transition-colors cursor-pointer ${
                mainTab === 'hsv-eiu'
                  ? 'bg-[#C10230] text-white border border-[#C10230]'
                  : 'bg-white text-[#133F68] border border-slate-300 hover:border-[#133F68] hover:bg-[#EAE3D2]/40'
              }`}
            >
              Hội Sinh viên EIU
            </button>

            <button
              type="button"
              aria-pressed={mainTab === 'co-cau'}
              onClick={() => setMainTab('co-cau')}
              className={`min-h-[44px] sm:min-h-[40px] px-2.5 sm:px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider font-eiu-display transition-colors cursor-pointer ${
                mainTab === 'co-cau'
                  ? 'bg-[#C10230] text-white border border-[#C10230]'
                  : 'bg-white text-[#133F68] border border-slate-300 hover:border-[#133F68] hover:bg-[#EAE3D2]/40'
              }`}
            >
              Cơ cấu tổ chức cấp trường
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs font-eiu-display">
            <Link
              href="/hoi-sinh-vien-viet-nam"
              className="py-1.5 text-[#0054A6] hover:text-[#C10230] font-bold hover:underline underline-offset-4"
            >
              Hội Sinh viên Việt Nam
            </Link>
            <span className="text-slate-300" aria-hidden="true">
              |
            </span>
            <Link
              href="/to-chuc?tab=chi-hoi"
              className="py-1.5 text-[#0054A6] hover:text-[#C10230] font-bold hover:underline underline-offset-4"
            >
              Chi hội và CLB – Đội – Nhóm
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 pt-5 sm:pt-8 space-y-10">
        {/* =====================================================================
            TAB 1 (MẶC ĐỊNH): HỘI SINH VIÊN EIU
           ===================================================================== */}
        {mainTab === 'hsv-eiu' && (
          <div className="space-y-10">
            {/* 1. Khối Giới thiệu Đại hội II & Biểu trưng chính thức */}
            <section className="bg-white border border-slate-200 overflow-hidden shadow-2xs">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-5 bg-[#02294E] relative min-h-72 flex items-center justify-center p-5">
                  {!posterFailed ? (
                    <Image
                      src="/images/hsv-dai-hoi-2-poster.jpg"
                      alt="Biểu trưng Đại hội Đại biểu Hội Sinh viên Việt Nam Trường Đại học Quốc tế Miền Đông lần thứ II, nhiệm kỳ 2026 – 2028"
                      width={460}
                      height={460}
                      className="w-full max-w-[340px] h-auto object-contain border border-white/20 shadow-md"
                      onError={() => setPosterFailed(true)}
                    />
                  ) : (
                    <Image
                      src="/images/hsv-bch-dh2.png"
                      alt="Biểu trưng Đại hội II Hội Sinh viên EIU"
                      width={240}
                      height={290}
                      style={{ width: 'auto' }}
                      className="h-64 w-auto object-contain"
                    />
                  )}
                </div>

                <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#133F68] font-eiu-display leading-snug text-balance">
                      {HSV_EIU_OVERVIEW.fullName}
                    </h2>

                    <div className="bg-[#F8FAFC] border border-slate-200 p-4 space-y-1.5">
                      <div className="text-xs font-bold uppercase tracking-wider text-[#8E6D3E] font-eiu-display">
                        Khẩu hiệu hành động Đại hội II (2026 – 2028)
                      </div>
                      <p className="text-lg sm:text-xl font-eiu-serif italic font-bold text-[#C10230]">
                        “{HSV_EIU_OVERVIEW.actionSlogan}”
                      </p>
                      <p className="text-xs text-slate-600 font-sans pt-1">
                        Hình mẫu sinh viên EIU:{' '}
                        <strong className="text-[#133F68]">
                          {HSV_EIU_OVERVIEW.studentIdentitySlogan}
                        </strong>
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-sans">
                      <div className="border border-slate-200 p-3 space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-[#133F68] font-eiu-display uppercase">
                          <Calendar className="w-3.5 h-3.5 text-[#0054A6]" />
                          <span>Đại hội I (Thành lập)</span>
                        </div>
                        <div className="font-bold text-base text-[#133F68]">
                          <span className="eiu-serif-date">Ngày {HSV_EIU_OVERVIEW.foundingCongressDate}</span>
                        </div>
                        <div className="text-slate-600">
                          {HSV_EIU_OVERVIEW.foundingTerm}
                        </div>
                      </div>

                      <div className="border border-slate-200 p-3 space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-[#133F68] font-eiu-display uppercase">
                          <Flag className="w-3.5 h-3.5 text-[#C10230]" />
                          <span>Đại hội đại biểu lần thứ II</span>
                        </div>
                        <div className="font-bold text-base text-[#C10230]">
                          <span className="eiu-serif-date">Ngày {HSV_EIU_OVERVIEW.secondCongressDate}</span>
                        </div>
                        <div className="text-slate-600">
                          {HSV_EIU_OVERVIEW.secondCongressVenue}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 text-xs text-slate-600 font-sans">
                      <MapPin className="w-4 h-4 text-[#A68556] shrink-0 mt-0.5" />
                      <span>
                        Trực thuộc <strong>{HSV_EIU_OVERVIEW.parentOrg}</strong>{' '}
                        • {HSV_EIU_OVERVIEW.officeLocation}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setMainTab('co-cau')}
                      className="min-h-[44px] px-5 py-2.5 bg-[#133F68] hover:bg-[#0054A6] text-white text-xs font-bold uppercase tracking-wider font-eiu-display inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <span>Xem Cơ cấu tổ chức cấp trường</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <Link
                      href="/to-chuc?tab=chi-hoi"
                      className="min-h-[44px] px-4 py-2.5 border border-[#133F68] text-[#133F68] hover:bg-[#133F68] hover:text-white text-xs font-bold uppercase tracking-wider font-eiu-display inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>Chi hội và CLB – Đội – Nhóm</span>
                    </Link>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Sứ mệnh và Vai trò của Hội Sinh viên EIU */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <article className="bg-white border border-slate-200 border-t-3 border-t-[#133F68] p-6 space-y-3">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-[#0054A6]" />
                  <h3 className="text-base font-bold uppercase text-[#133F68] font-eiu-display">
                    Sứ mệnh Đồng hành Sinh viên EIU
                  </h3>
                </div>
                <p className="text-[13.5px] text-slate-700 leading-relaxed font-sans">
                  {HSV_EIU_OVERVIEW.mission}
                </p>
              </article>

              <article className="bg-white border border-slate-200 border-t-3 border-t-[#C10230] p-6 space-y-3">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#C10230]" />
                  <h3 className="text-base font-bold uppercase text-[#133F68] font-eiu-display">
                    Vai trò Tổ chức và Kết nối
                  </h3>
                </div>
                <p className="text-[13.5px] text-slate-700 leading-relaxed font-sans">
                  {HSV_EIU_OVERVIEW.role}
                </p>
              </article>
            </section>

            {/* 3. Các Dấu ấn nổi bật Nhiệm kỳ I (2024 – 2026) */}
            <section className="space-y-5">
              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-bold uppercase tracking-wide text-[#133F68] font-eiu-display">
                  Các Dấu ấn nổi bật Nhiệm kỳ I (2024 – 2026)
                </h2>
                <div className="w-12 h-1 bg-[#C10230]" aria-hidden="true" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {HSV_EIU_OVERVIEW.term1Highlights.map((item) => (
                  <div
                    key={item.label}
                    className="bg-white border border-slate-200 p-5 space-y-2"
                  >
                    <div className="text-2xl sm:text-[26px] font-extrabold font-eiu-serif text-[#0054A6] tabular-nums leading-none">
                      {item.figure}
                    </div>
                    <h3 className="text-xs font-bold uppercase text-[#133F68] font-eiu-display leading-snug">
                      {item.label}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed font-sans">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* 4. Những Chương trình tiêu biểu của Hội Sinh viên EIU */}
            <section className="space-y-5">
              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-bold uppercase tracking-wide text-[#133F68] font-eiu-display">
                  Những Chương trình tiêu biểu
                </h2>
                <div className="w-12 h-1 bg-[#C10230]" aria-hidden="true" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {HSV_EIU_OVERVIEW.signaturePrograms.map((prog) => (
                  <article
                    key={prog.title}
                    className="bg-white border border-slate-200 p-5 sm:p-6 space-y-2.5"
                  >
                    <span className="inline-block px-2.5 py-0.5 bg-[#EAE3D2] text-[#133F68] text-[11px] font-bold uppercase font-eiu-display">
                      {prog.category}
                    </span>
                    <h3 className="text-base font-bold text-[#133F68] font-eiu-display leading-snug">
                      {prog.title}
                    </h3>
                    <p className="text-[13.5px] text-slate-700 leading-relaxed font-sans">
                      {prog.description}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            {/* 5. Đại hội II (2026 – 2028): Công trình, Đề án và Hệ thống Chỉ tiêu */}
            <section className="bg-[#02294E] text-white eiu-arch-pattern border-t-4 border-t-[#A68556] p-6 sm:p-8 space-y-6">
              <div className="space-y-1.5">
                <h2 className="text-lg sm:text-xl font-bold uppercase tracking-wide text-white font-eiu-display">
                  Định hướng Nhiệm kỳ Đại hội II (2026 – 2028)
                </h2>
                <p className="text-[13.5px] text-[#DED1BE] font-sans">
                  Trọng tâm Đề án, Chương trình, Công trình thanh niên và Hệ
                  thống chỉ tiêu theo Văn kiện Đại hội đại biểu Hội Sinh viên
                  EIU lần thứ II.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {HSV_EIU_OVERVIEW.term2Flagships.map((flagship) => (
                  <div
                    key={flagship.type}
                    className="bg-[#133F68] border border-white/15 p-5 space-y-2"
                  >
                    <div className="text-xs font-bold uppercase tracking-wider text-[#FCB900] font-eiu-display">
                      {flagship.type}
                    </div>
                    <p className="text-[13.5px] text-white leading-relaxed font-sans font-medium">
                      “{flagship.title}”
                    </p>
                  </div>
                ))}
              </div>

              <div className="bg-white text-slate-800 p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <h3 className="text-sm font-bold uppercase text-[#133F68] font-eiu-display flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#C10230]" />
                    <span>Chỉ tiêu trọng tâm Nhiệm kỳ 2026 – 2028</span>
                  </h3>
                  <Link
                    href="/van-ban"
                    className="text-xs font-bold text-[#0054A6] hover:text-[#C10230] inline-flex items-center gap-1 font-eiu-display uppercase"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>Tra cứu văn bản quy chế</span>
                  </Link>
                </div>

                <ul className="space-y-2.5 text-[13.5px] text-slate-700 font-sans">
                  {HSV_EIU_OVERVIEW.term2KeyTargets.map((target) => (
                    <li key={target} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#51803A] shrink-0 mt-0.5" />
                      <span>{target}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        )}

        {branch && <SchoolOrganization members={members} branch={branch} onSelect={setMainTab} />}
      </div>
    </div>
  );
}
