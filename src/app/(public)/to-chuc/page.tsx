'use client';

import React, { Suspense, useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { BranchDirectory } from './branch-directory';
import { SubpageBanner } from '@/components/public/subpage-banner';
import {
  CHI_HOI_LIST,
  CLUB_GROUP_META,
  ClubDirectoryGroup,
  EIU_CLUBS_DIRECTORY,
  EIU_CLUBS_INTRO,
  EiuClubProfile,
} from '@/data/about-data';
import {
  ArrowDown,
  Award,
  ExternalLink,
  Globe,
  Mail,
  Search,
  Sparkles,
  X,
} from 'lucide-react';

type MainOrgTab = 'chi-hoi' | 'clb';
type ClubFilter = 'ALL' | 'HSV' | ClubDirectoryGroup;

function ClubCard({
  club,
  failedPhotos,
  failedLogos,
  onPhotoError,
  onLogoError,
}: {
  club: EiuClubProfile;
  failedPhotos: Record<string, boolean>;
  failedLogos: Record<string, boolean>;
  onPhotoError: (id: string) => void;
  onLogoError: (id: string) => void;
}) {
  const groupMeta = CLUB_GROUP_META.find((g) => g.id === club.group);
  const showPhoto = Boolean(club.photoUrl) && !failedPhotos[club.id];
  const showLogo = Boolean(club.logoUrl) && !failedLogos[club.id];

  return (
    <article
      className={`bg-white border flex flex-col justify-between overflow-hidden transition-colors ${
        club.isHsvAffiliated
          ? 'border-[#133F68]/45 border-t-3 border-t-[#C10230] shadow-2xs'
          : 'border-slate-200 hover:border-[#133F68]'
      }`}
    >
      <div>
        {/* Ảnh đại diện CLB + Logo vuông góc 0px */}
        <div className="relative h-40 w-full bg-[#02294E] eiu-arch-pattern overflow-hidden border-b border-slate-200">
          {showPhoto ? (
            <>
              <Image
                src={club.photoUrl as string}
                alt={club.name}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 360px"
                className="object-cover"
                onError={() => onPhotoError(club.id)}
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#02294E]/80 via-[#02294E]/20 to-transparent"
                aria-hidden="true"
              />
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center p-4">
              {showLogo ? (
                <div className="bg-white/95 p-3 border border-white/20 shadow-xs">
                  <Image
                    src={club.logoUrl as string}
                    alt={`Logo ${club.name}`}
                    width={84}
                    height={84}
                    style={{ width: 'auto' }}
                    className="h-20 w-auto object-contain"
                    onError={() => onLogoError(club.id)}
                  />
                </div>
              ) : (
                <div className="text-center space-y-1">
                  <div className="text-xl font-extrabold font-eiu-display tracking-wider text-white">
                    {club.code}
                  </div>
                  <div className="text-[11px] text-[#FCB900]">
                    <span className="eiu-serif-text">{groupMeta?.englishLabel}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Góc trên trái: Nhãn trực thuộc / nhóm */}
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
            {club.isHsvAffiliated ? (
              <span className="px-2 py-0.5 bg-[#C10230] text-white text-[10.5px] font-bold uppercase tracking-wider font-eiu-display">
                Trực thuộc HSV
              </span>
            ) : (
              <span
                className="px-2 py-0.5 text-white text-[10.5px] font-bold uppercase tracking-wider font-eiu-display"
                style={{ backgroundColor: groupMeta?.accent || '#133F68' }}
              >
                {groupMeta?.label}
              </span>
            )}
            {club.memberCountLabel && (
              <span className="px-2 py-0.5 bg-[#02294E]/90 text-[#FCB900] text-[10.5px] font-bold">
                <span className="eiu-serif-number">{club.memberCountLabel}</span>
              </span>
            )}
          </div>

          {/* Nếu có ảnh bìa và có logo riêng, ghim logo gọn góc dưới phải */}
          {showPhoto && showLogo && (
            <div className="absolute bottom-2.5 right-3 bg-white p-1.5 border border-slate-200 shadow-xs">
              <Image
                src={club.logoUrl as string}
                alt={`Logo ${club.name}`}
                width={38}
                height={38}
                style={{ width: 'auto' }}
                className="h-9 w-auto object-contain"
                onError={() => onLogoError(club.id)}
              />
            </div>
          )}
        </div>

        {/* Nội dung thông tin chung và mô tả */}
        <div className="p-5 space-y-3">
          <div className="space-y-0.5">
            <h3 className="text-[15px] font-bold text-[#133F68] leading-snug font-eiu-display">
              <Link
                href={`/to-chuc/${club.slug}`}
                className="hover:text-[#C10230] transition-colors"
              >
                {club.name}
              </Link>
            </h3>
            {club.englishName && (
              <div className="text-xs text-slate-500 italic">
                <span className="eiu-serif-text">{club.englishName}</span>
              </div>
            )}
          </div>

          {club.slogan && (
            <div className="px-3 py-1.5 bg-[#FAF8F4] border border-[#EAE3D2] text-xs italic text-[#8E6D3E] font-semibold">
              <span className="eiu-serif-text">“{club.slogan}”</span>
            </div>
          )}

          <p className="text-[13px] text-slate-700 leading-relaxed font-sans">
            {club.description}
          </p>

          {/* Ban Chủ nhiệm / Ban Điều hành */}
          <div className="pt-2.5 border-t border-slate-100 space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#133F68] font-eiu-display">
              Ban Chủ nhiệm / Ban Điều hành
            </div>
            {club.boardMembers.length > 0 ? (
              <ul className="space-y-1 text-xs text-slate-700 font-sans">
                {club.boardMembers.map((bm, idx) => (
                  <li
                    key={`${club.id}-bm-${idx}`}
                    className="flex items-baseline justify-between gap-2"
                  >
                    <span className="text-slate-500 shrink-0">{bm.role}:</span>
                    <span className="font-semibold text-[#133F68] text-right">
                      {bm.fullName}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs italic text-slate-500 font-sans">
                Thông tin Ban Chủ nhiệm đang được cập nhật.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Chân thẻ: Liên hệ công khai và liên kết vào trang đơn vị */}
      <div className="px-5 py-3 bg-[#F8FAFC] border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs font-sans">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          {club.email && (
            <a
              href={`mailto:${club.email}`}
              className="inline-flex items-center gap-1.5 text-slate-700 hover:text-[#0054A6] truncate max-w-[200px]"
            >
              <Mail className="w-3.5 h-3.5 text-[#8E6D3E] shrink-0" />
              <span className="truncate">{club.email}</span>
            </a>
          )}
          {club.facebookUrl && (
            <a
              href={club.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-[#0054A6] hover:text-[#C10230] shrink-0 font-eiu-display uppercase text-[11px]"
            >
              <span>Fanpage</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        <Link
          href={`/to-chuc/${club.slug}`}
          className="inline-flex items-center gap-1 font-bold text-[#133F68] hover:text-[#C10230] shrink-0 font-eiu-display uppercase text-[11px] ml-auto"
        >
          <span>Trang đơn vị →</span>
        </Link>
      </div>
    </article>
  );
}

function ToChucContent({
  mainTab,
  initialClubFilter,
}: {
  mainTab: MainOrgTab;
  initialClubFilter: ClubFilter;
}) {
  const [clubFilter, setClubFilter] = useState<ClubFilter>(initialClubFilter);
  const [clubSearch, setClubSearch] = useState('');
  const [failedPhotos, setFailedPhotos] = useState<Record<string, boolean>>({});
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});

  function setMainTab(nextTab: MainOrgTab) {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', nextTab);
    if (nextTab === 'clb' && url.hash === '#danh-ba') url.hash = '';
    window.history.replaceState(null, '', url);
  }

  const hsvClubs = useMemo(
    () => EIU_CLUBS_DIRECTORY.filter((c) => c.isHsvAffiliated),
    []
  );

  const filteredClubs = useMemo(() => {
    const q = clubSearch.trim().toLowerCase();
    return EIU_CLUBS_DIRECTORY.filter((club) => {
      const matchGroup =
        clubFilter === 'ALL'
          ? true
          : clubFilter === 'HSV'
          ? club.isHsvAffiliated
          : club.group === clubFilter;

      const matchQuery =
        !q ||
        club.name.toLowerCase().includes(q) ||
        (club.englishName && club.englishName.toLowerCase().includes(q)) ||
        club.code.toLowerCase().includes(q) ||
        club.description.toLowerCase().includes(q) ||
        club.boardMembers.some((bm) => bm.fullName.toLowerCase().includes(q));

      return matchGroup && matchQuery;
    });
  }, [clubFilter, clubSearch]);

  const filteredHsvClubs = useMemo(
    () => filteredClubs.filter((c) => c.isHsvAffiliated),
    [filteredClubs]
  );

  const filteredCampusClubs = useMemo(
    () => filteredClubs.filter((c) => !c.isHsvAffiliated),
    [filteredClubs]
  );

  const handlePhotoError = useCallback((id: string) => {
    setFailedPhotos((prev) => ({ ...prev, [id]: true }));
  }, []);

  const handleLogoError = useCallback((id: string) => {
    setFailedLogos((prev) => ({ ...prev, [id]: true }));
  }, []);

  return (
    <div className="bg-[#F5F5F5] min-h-screen pb-16">
      <SubpageBanner
        title={
          mainTab === 'chi-hoi'
            ? 'HỆ THỐNG CHI HỘI SINH VIÊN EIU'
            : 'CÂU LẠC BỘ – ĐỘI – NHÓM SINH VIÊN EIU'
        }
        subtitle={
          mainTab === 'chi-hoi'
            ? <a href="#danh-ba" className="inline-flex items-center gap-2 min-h-11 underline underline-offset-4 font-semibold">
                Tra cứu theo khoa và khóa <ArrowDown size={16} aria-hidden />
              </a>
            : 'Danh bạ 06 Câu lạc bộ – Đội trực thuộc Hội Sinh viên Trường và hệ thống Câu lạc bộ Học thuật, Nghệ thuật, Thể thao, Cộng đồng tại EIU.'
        }
        breadcrumbs={[
          { label: 'Giới thiệu', href: '/gioi-thieu' },
          {
            label: mainTab === 'chi-hoi' ? 'Chi hội' : 'CLB – Đội – Nhóm',
          },
        ]}
      />

      {/* Thanh chuyển 02 tab Chi hội & CLB – Đội – Nhóm ngay trên cùng 01 trang */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Chuyển đổi giữa Chi hội và CLB - Đội - Nhóm"
            className="flex items-center gap-2"
          >
            <button
              type="button"
              aria-pressed={mainTab === 'chi-hoi'}
              onClick={() => setMainTab('chi-hoi')}
              className={`min-h-[44px] sm:min-h-[40px] px-2.5 sm:px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wide font-eiu-display transition-colors cursor-pointer ${
                mainTab === 'chi-hoi'
                  ? 'bg-[#C10230] text-white border border-[#C10230]'
                  : 'bg-white text-[#133F68] border border-slate-300 hover:border-[#133F68] hover:bg-[#EAE3D2]/40'
              }`}
            >
              Chi hội ({CHI_HOI_LIST.length})
            </button>

            <button
              type="button"
              aria-pressed={mainTab === 'clb'}
              onClick={() => setMainTab('clb')}
              className={`min-h-[44px] sm:min-h-[40px] px-2.5 sm:px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wide font-eiu-display transition-colors cursor-pointer ${
                mainTab === 'clb'
                  ? 'bg-[#C10230] text-white border border-[#C10230]'
                  : 'bg-white text-[#133F68] border border-slate-300 hover:border-[#133F68] hover:bg-[#EAE3D2]/40'
              }`}
            >
              CLB – Đội – Nhóm ({EIU_CLUBS_DIRECTORY.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-eiu-display max-sm:hidden">
            <Link
              href="/hoi-sinh-vien-viet-nam"
              className="px-3 py-1.5 text-[#0054A6] hover:text-[#C10230] font-bold hover:underline underline-offset-4"
            >
              Hội Sinh viên Việt Nam
            </Link>
            <span className="text-slate-300" aria-hidden="true">
              |
            </span>
            <Link
              href="/gioi-thieu?tab=co-cau"
              className="px-3 py-1.5 text-[#0054A6] hover:text-[#C10230] font-bold hover:underline underline-offset-4"
            >
              Cơ cấu cấp trường
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 pt-8 space-y-8">
        {mainTab === 'chi-hoi' && <BranchDirectory />}

        {/* =====================================================================
            TAB 2: CLB – ĐỘI – NHÓM (06 ĐƠN VỊ TRỰC THUỘC HSV + CÁC CLB EIU)
           ===================================================================== */}
        {mainTab === 'clb' && (
          <div className="space-y-8">
            {/* Giới thiệu chung hệ thống CLB sinh viên EIU */}
            <section className="bg-white border border-slate-200 border-t-3 border-t-[#133F68] p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2 max-w-3xl">
                  <h2 className="text-lg sm:text-xl font-bold uppercase tracking-wide text-[#133F68] font-eiu-display">
                    Hệ thống Câu lạc bộ – Đội – Nhóm Sinh viên EIU
                  </h2>
                  <p className="text-[13.5px] text-slate-700 leading-relaxed font-sans">
                    {EIU_CLUBS_INTRO.lead}
                  </p>
                  <p className="text-[13px] text-slate-600 leading-relaxed font-sans">
                    {EIU_CLUBS_INTRO.hsvNote}
                  </p>
                </div>

                <a
                  href={EIU_CLUBS_INTRO.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-4 py-2 bg-[#F8FAFC] hover:bg-[#EAE3D2]/60 border border-slate-300 text-[#133F68] text-xs font-bold uppercase tracking-wider font-eiu-display inline-flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  <Globe className="w-4 h-4 text-[#0054A6]" />
                  <span>Cổng CLB EIU.edu.vn</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Thanh lọc nhóm CLB & Tìm kiếm */}
              <div className="pt-4 border-t border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div
                  role="group"
                  aria-label="Lọc Câu lạc bộ theo nhóm lĩnh vực"
                  className="flex flex-wrap items-center gap-2"
                >
                  {(
                    [
                      {
                        id: 'ALL',
                        label: `Tất cả (${EIU_CLUBS_DIRECTORY.length})`,
                      },
                      {
                        id: 'HSV',
                        label: `Trực thuộc HSV (${hsvClubs.length})`,
                      },
                      ...CLUB_GROUP_META.map((g) => ({
                        id: g.id as ClubFilter,
                        label: `${g.label} (${
                          EIU_CLUBS_DIRECTORY.filter((c) => c.group === g.id)
                            .length
                        })`,
                      })),
                    ] as { id: ClubFilter; label: string }[]
                  ).map((pill) => {
                    const active = clubFilter === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setClubFilter(pill.id)}
                        className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider font-eiu-display transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#C10230] text-white border border-[#C10230]'
                            : 'bg-white text-[#133F68] border border-slate-300 hover:border-[#133F68] hover:bg-[#EAE3D2]/40'
                        }`}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full lg:w-72 shrink-0">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="club-search-input"
                    name="clubSearch"
                    type="text"
                    value={clubSearch}
                    onChange={(e) => setClubSearch(e.target.value)}
                    placeholder="Tìm tên CLB hoặc Ban Chủ nhiệm..."
                    aria-label="Tìm kiếm câu lạc bộ sinh viên"
                    className="w-full h-11 sm:h-9.5 pl-9 pr-9 bg-white border border-slate-300 rounded text-base sm:text-xs text-slate-900 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133F68]"
                  />
                  {clubSearch && (
                    <button
                      type="button"
                      onClick={() => setClubSearch('')}
                      aria-label="Xóa từ khóa tìm kiếm"
                      className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Trạng thái không có kết quả */}
            {filteredClubs.length === 0 ? (
              <div className="bg-white border border-slate-200 p-10 text-center space-y-3">
                <p className="text-base font-bold text-[#133F68] font-eiu-display">
                  Không tìm thấy Câu lạc bộ – Đội – Nhóm phù hợp
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setClubFilter('ALL');
                    setClubSearch('');
                  }}
                  className="min-h-[40px] px-5 py-2 bg-[#133F68] hover:bg-[#0054A6] text-white text-xs font-bold uppercase tracking-wider rounded-full font-eiu-display cursor-pointer"
                >
                  Xem toàn bộ {EIU_CLUBS_DIRECTORY.length} đơn vị
                </button>
              </div>
            ) : (
              <div className="space-y-10">
                {/* PHÂN KHU 1: 06 CLB – ĐỘI – NHÓM TRỰC THUỘC HỘI SINH VIÊN TRƯỜNG */}
                {filteredHsvClubs.length > 0 && (
                  <section className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-1">
                        <h2 className="text-lg font-bold uppercase tracking-wide text-[#133F68] font-eiu-display flex items-center gap-2">
                          <Award className="w-5 h-5 text-[#C10230]" />
                          <span>
                            CLB – Đội – Nhóm Trực thuộc Hội Sinh viên Trường (
                            {filteredHsvClubs.length})
                          </span>
                        </h2>
                        <div
                          className="w-12 h-1 bg-[#C10230]"
                          aria-hidden="true"
                        />
                      </div>
                      <span className="text-xs text-slate-600 font-sans">
                        Phụ trách cụm: Đ/c Nguyễn Mỹ Hạnh (Phó Ban TC-XDH)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {filteredHsvClubs.map((club) => (
                        <ClubCard
                          key={club.id}
                          club={club}
                          failedPhotos={failedPhotos}
                          failedLogos={failedLogos}
                          onPhotoError={handlePhotoError}
                          onLogoError={handleLogoError}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {/* PHÂN KHU 2: CÁC CÂU LẠC BỘ SINH VIÊN EIU THEO 04 NHÓM */}
                {filteredCampusClubs.length > 0 && (
                  <section className="space-y-6">
                    <div className="space-y-1">
                      <h2 className="text-lg font-bold uppercase tracking-wide text-[#133F68] font-eiu-display flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-[#0054A6]" />
                        <span>
                          Các Câu lạc bộ Sinh viên Trường Đại học Quốc tế Miền
                          Đông ({filteredCampusClubs.length})
                        </span>
                      </h2>
                      <div
                        className="w-12 h-1 bg-[#0054A6]"
                        aria-hidden="true"
                      />
                    </div>

                    {CLUB_GROUP_META.map((group) => {
                      const groupItems = filteredCampusClubs.filter(
                        (c) => c.group === group.id
                      );
                      if (groupItems.length === 0) return null;

                      return (
                        <div key={group.id} className="space-y-3.5">
                          <div className="bg-white border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                            <div className="space-y-0.5">
                              <h3 className="text-sm sm:text-base font-bold uppercase text-[#133F68] font-eiu-display">
                                Nhóm Câu lạc bộ {group.label} ({groupItems.length}
                                )
                              </h3>
                              <p className="text-xs text-slate-600 font-sans">
                                {group.summary}
                              </p>
                            </div>
                            <span
                              className="px-2.5 py-0.5 text-white text-[11px] font-bold shrink-0"
                              style={{ backgroundColor: group.accent }}
                            >
                              <span className="eiu-serif-text">{group.englishLabel}</span>
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {groupItems.map((club) => (
                              <ClubCard
                                key={club.id}
                                club={club}
                                failedPhotos={failedPhotos}
                                failedLogos={failedLogos}
                                onPhotoError={handlePhotoError}
                                onLogoError={handleLogoError}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </section>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ToChucSearchBridge() {
  const searchParams = useSearchParams();
  const rawTab = (searchParams.get('tab') || '').trim().toLowerCase();
  const rawCategory = (searchParams.get('category') || '').trim().toUpperCase();

  const mainTab: MainOrgTab =
    rawTab === 'clb' || rawTab === 'clubs' ? 'clb' : 'chi-hoi';

  const validClubFilters: ClubFilter[] = [
    'ALL',
    'HSV',
    'CONG_DONG',
    'HOC_THUAT',
    'NGHE_THUAT',
    'THE_THAO',
  ];
  const initialClubFilter: ClubFilter = validClubFilters.includes(
    rawCategory as ClubFilter
  )
    ? (rawCategory as ClubFilter)
    : 'ALL';

  return (
    <ToChucContent
      key={initialClubFilter}
      mainTab={mainTab}
      initialClubFilter={initialClubFilter}
    />
  );
}

export default function ToChucPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1140px] mx-auto px-4 py-16 text-center text-sm text-slate-500">
          Đang tải danh bạ Chi hội và Câu lạc bộ – Đội – Nhóm...
        </div>
      }
    >
      <ToChucSearchBridge />
    </Suspense>
  );
}
