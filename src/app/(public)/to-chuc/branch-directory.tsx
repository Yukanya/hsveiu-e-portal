'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Search, SearchX, X } from 'lucide-react';
import { CHI_HOI_CLUSTERS } from '@/data/about-data';
import { branches, cohorts, cohortNumber, facultyCode, findBranches } from '@/lib/branch-directory';
import { BranchBoard, ClusterPortrait } from './branch-info';
import styles from './branches.module.css';

const faculties = CHI_HOI_CLUSTERS.map((cluster) => ({
  ...cluster,
  count: branches.filter((b) => b.facultyCluster === cluster.code).length,
}));

export function BranchDirectory() {
  const params = useSearchParams();
  const faculty = facultyCode(params.get('faculty'));
  const cohort = cohortNumber(params.get('cohort'));
  const boardOnly = params.get('board') === '1';
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string>();
  const search = useRef<HTMLInputElement>(null);
  const directory = useRef<HTMLElement>(null);

  const results = findBranches({ query, faculty, cohort, boardOnly });
  const filtered = Boolean(query || faculty || cohort || boardOnly);
  const totalMembers = results.reduce((total, b) => total + b.studentCount, 0);
  const withBoard = results.filter((b) => b.hasActiveBoard).length;

  function filter(changes: Partial<Record<'faculty' | 'cohort' | 'board', string>>) {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(changes)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(null, '', url);
    setOpen(undefined);
  }

  function reset() {
    filter({ faculty: '', cohort: '', board: '' });
    setQuery('');
    search.current?.focus();
  }

  function chooseFaculty(value: string) {
    filter({ faculty: value });
    const panel = directory.current;
    if (panel && panel.getBoundingClientRect().top < 123) panel.scrollIntoView();
  }

  return (
    <div className={styles.layout} id="danh-ba">
      <aside className={styles.faculties} aria-labelledby="faculty-title">
        <h2 id="faculty-title">Khoa và Cụm trưởng</h2>
        <button type="button" aria-pressed={!faculty} onClick={() => chooseFaculty('')}>
          <strong>Tất cả các khoa</strong>
          <span className="eiu-serif-number">{branches.length}</span>
        </button>
        {faculties.map((c) => (
          <button key={c.code} type="button" aria-pressed={faculty === c.code} onClick={() => chooseFaculty(c.code)}>
            <ClusterPortrait cluster={c} />
            <span>
              <strong>{c.name.replace('Cụm Khoa ', '')}</strong>
              <span>{c.supervisorName}</span>
            </span>
            <span className="eiu-serif-number">{c.count}</span>
          </button>
        ))}
        <Link href="/gioi-thieu?tab=tcxdh">Ban Tổ chức và Xây dựng Hội <ArrowRight size={16} aria-hidden /></Link>
      </aside>

      <section className={styles.directory} aria-labelledby="directory-title" ref={directory}>
        <header className={styles.controls}>
          <div className={styles.heading}>
            <h2 id="directory-title">Danh bạ Chi hội</h2>
            <span role="status">{results.length} Chi hội · {totalMembers.toLocaleString('vi-VN')} hội viên</span>
          </div>
          <div className={styles.filters}>
            <div className={styles.search}>
              <Search size={18} aria-hidden />
              <input type="search" ref={search} placeholder="Mã Chi hội, tên cán bộ"
                aria-label="Tìm theo mã Chi hội, khoa hoặc tên cán bộ" value={query}
                onChange={(event) => { setQuery(event.target.value); setOpen(undefined); }} />
              {query && <button type="button" aria-label="Xóa từ khóa" onClick={() => {
                setQuery(''); setOpen(undefined); search.current?.focus();
              }}><X size={17} aria-hidden /></button>}
            </div>
            <select className={styles.mobileFaculty} aria-label="Khoa" value={faculty ?? ''}
              onChange={(event) => filter({ faculty: event.target.value })}>
              <option value="">Tất cả các khoa</option>
              {faculties.map((c) => <option key={c.code} value={c.code}>{c.name.replace('Cụm Khoa ', '')}</option>)}
            </select>
            <select aria-label="Khóa tuyển sinh" value={cohort ?? ''} onChange={(event) => filter({ cohort: event.target.value })}>
              <option value="">Tất cả các khóa</option>
              {cohorts.map((year) => <option key={year} value={year}>Khóa {year}</option>)}
            </select>
          </div>
          <div className={styles.options}>
            <label>
              <input type="checkbox" checked={boardOnly} onChange={(event) => filter({ board: event.target.checked ? '1' : '' })} />
              Có Ban Chấp hành ({withBoard})
            </label>
            {filtered && <button type="button" onClick={reset}>Xóa bộ lọc</button>}
          </div>
        </header>

        {cohorts.map((year) => {
          const items = results.filter((b) => b.cohort === year);
          if (!items.length) return null;
          return (
            <section key={year} className={styles.cohort}>
              <h3>Khóa {year} <span>{items.length} Chi hội</span></h3>
              <ul>
                {items.map((b) => {
                  const expanded = open === b.code;
                  return (
                    <li key={b.code}>
                      <button type="button" className={styles.row} aria-expanded={expanded}
                        aria-controls={b.slug} onClick={(event) => {
                          const trigger = event.currentTarget;
                          setOpen(expanded ? undefined : b.code);
                          if (!expanded) requestAnimationFrame(() => {
                            if (trigger.getAttribute('aria-expanded') === 'true') {
                              trigger.closest('li')?.scrollIntoView({ block: 'nearest' });
                            }
                          });
                        }}>
                        <span>
                          <strong>{b.code}</strong>
                          <span>{b.cluster.name.replace('Cụm ', '')}</span>
                        </span>
                        <span>
                          <strong>{b.officer?.fullName ?? b.cluster.supervisorName}</strong>
                          <span>{b.officer?.position ?? 'Liên hệ Cụm trưởng'}</span>
                        </span>
                        <span className={styles.count}>
                          <strong className="eiu-serif-number">{b.studentCount}</strong>
                          <span>Hội viên</span>
                        </span>
                        <ChevronDown aria-hidden size={18} />
                      </button>
                      <div id={b.slug} hidden={!expanded} className={styles.inline}>
                        {expanded && <>
                          {b.hasActiveBoard && <h4>Ban Chấp hành Chi hội</h4>}
                          <BranchBoard branch={b} />
                          <Link href={`/to-chuc/${b.slug}`}>Xem trang Chi hội {b.code} <ArrowRight size={16} aria-hidden /></Link>
                        </>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        {!results.length && (
          <div className={styles.empty}>
            <SearchX size={30} aria-hidden />
            <h3>Không tìm thấy Chi hội phù hợp</h3>
            <p>Thử mã Chi hội khác hoặc chọn lại khoa và khóa.</p>
            <button type="button" onClick={reset}>Xem tất cả Chi hội</button>
          </div>
        )}
      </section>
    </div>
  );
}
