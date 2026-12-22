'use client';

import { Portrait } from '@/components/public/portrait';
import Link from 'next/link';
import { useCallback, useRef, useState } from 'react';
import { ArrowRight, ChevronRight, ChevronUp, Landmark, Mail, Phone, Search, X } from 'lucide-react';
import { CHI_HOI_SUMMARY_STATS, EIU_CLUBS_DIRECTORY, SCHOOL_ORG_DEPARTMENTS } from '@/data/about-data';
import { FACULTY_METADATA } from '@/data/mock-data';
import type { DirectoryMember } from '@/data/school-staff';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { usePublicDialogMotion } from '@/hooks/use-public-dialog-motion';
import styles from './school-organization.module.css';

type Department = (typeof SCHOOL_ORG_DEPARTMENTS)[number];
export type BranchId = 'bch' | 'btk' | 'bkt' | Department['id'];

type Officer = {
  name: string;
  role: string;
  member?: DirectoryMember;
};

type Group = { title: string; officers: Officer[] };

const committees = {
  bch: {
    name: 'Ban Chấp hành',
    summary: 'Lãnh đạo công tác Hội và phong trào sinh viên giữa hai kỳ Đại hội.',
  },
  btk: {
    name: 'Ban Thư ký',
    summary: 'Điều hành công việc thường xuyên của Hội và triển khai nghị quyết của Ban Chấp hành.',
  },
  bkt: {
    name: 'Ban Kiểm tra',
    summary: 'Kiểm tra việc thi hành Điều lệ, nghị quyết và công tác tài chính, bảo vệ quyền lợi hợp pháp của hội viên.',
  },
};

function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').trim();
}

function matches({ name, role, member }: Officer, query: string) {
  const faculty = member && FACULTY_METADATA[member.facultyCode];
  return normalize([name, role, member?.email, faculty?.nameVi,
    faculty?.shortCode, member?.facultyCode, member?.majorName].join(' ')).includes(query);
}

function Contacts({ member }: { member: DirectoryMember }) {
  const [mailbox, domain] = member.email.split('@');
  return (
    <div className={styles.contacts}>
      {member.phone && (
        <a href={`tel:${member.phone}`} aria-label={`Gọi ${member.fullName}, ${member.phone}`}>
          <Phone size={15} aria-hidden />
          <span className="eiu-serif-number">{member.phone.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3')}</span>
        </a>
      )}
      <a href={`mailto:${member.email}`} aria-label={`Gửi email đến ${member.fullName}, ${member.email}`}>
        <Mail size={15} aria-hidden />
        <span className="eiu-serif-code">{mailbox}<wbr />@{domain}</span>
      </a>
    </div>
  );
}

function ProfileDialog({ member, pointer, close }: {
  member: DirectoryMember;
  pointer: boolean;
  close: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dialog = usePublicDialogMotion(true, close);
  useFocusTrap(true, ref, dialog.closeImmediately);
  return (
    <div {...dialog.overlayProps} data-motion={pointer ? 'pointer' : undefined}
      className="hsv-public-overlay fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-3 sm:p-5">
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="staff-name" tabIndex={-1}
        className={`hsv-public-dialog ${styles.profile}`}>
        <header>
          <Portrait name={member.fullName} id={member.id} profile />
          <h2 id="staff-name">{member.fullName}</h2>
          <button type="button" aria-label="Đóng hồ sơ" onClick={dialog.requestClose}><X size={21} /></button>
          <Contacts member={member} />
        </header>
        <div className={styles.profileBody}>
          <dl>
            {member.birthYear && <div><dt>Năm sinh</dt><dd><span className="eiu-serif-number">{member.birthYear}</span></dd></div>}
            {member.cohortYear && <div><dt>Khóa</dt><dd><span className="eiu-serif-number">{member.cohortYear}</span></dd></div>}
            <div><dt>{member.facultyCode === 'OTHER' ? 'Đơn vị công tác' : 'Khoa'}</dt><dd>{FACULTY_METADATA[member.facultyCode].nameVi}</dd></div>
            <div><dt>Chuyên ngành</dt><dd>{member.facultyCode === 'OTHER'
              ? member.academicYearText
              : `${member.academicYearText} ngành ${member.majorName}`}</dd></div>
          </dl>
          {member.assignments.length > 0 && (
            <>
              <h3>Phân công và kiêm nhiệm</h3>
              <ul>
                {member.assignments.map(({ title, organization }) => (
                  <li key={organization}>
                    <strong>{title}</strong>
                    <small>{organization}</small>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function OfficerRow({ officer, open }: {
  officer: Officer;
  open: (member: DirectoryMember, pointer: boolean) => void;
}) {
  const { member, name, role } = officer;
  const identity = (
    <>
      <Portrait name={name} id={member?.id} />
      <span>
        <strong>{name}</strong>
        <span>{role}</span>
      </span>
    </>
  );
  return (
    <li className={styles.row}>
      {member ? (
        <>
          <button type="button" className={styles.identity} onClick={(event) => open(member, event.detail > 0)}
            aria-label={`Xem hồ sơ ${name}, ${role}`} aria-haspopup="dialog">
            {identity}
            <ChevronRight size={17} aria-hidden />
          </button>
          <Contacts member={member} />
        </>
      ) : <div className={styles.identity}>{identity}</div>}
    </li>
  );
}

export function SchoolOrganization({ members, branch, onSelect }: {
  members: DirectoryMember[];
  branch: BranchId;
  onSelect: (branch: BranchId) => void;
}) {
  const [search, setSearch] = useState('');
  const [profile, setProfile] = useState<{ member: DirectoryMember; pointer: boolean } | null>(null);
  const close = useCallback(() => setProfile(null), []);
  const roster = useRef<HTMLElement>(null);
  const tree = useRef<HTMLElement>(null);
  const bch = members.filter((m) => m.bchRole !== 'Không');
  const btk = bch.filter((m) => m.isBtkMember);
  const bkt = members.filter((m) => m.bktRole !== 'Không');
  const dept = SCHOOL_ORG_DEPARTMENTS.find((d) => d.id === branch);
  const unit = branch === 'bch' || branch === 'btk' || branch === 'bkt' ? committees[branch] : dept;
  const groups: Group[] = [];

  if (dept) {
    groups.push({
      title: 'Danh sách phân công',
      officers: dept.officers.map((officer) => ({
        name: officer.fullName,
        role: officer.assignedPosition,
        member: members.find((m) => m.id === officer.staffId),
      })),
    });
  } else if (branch === 'bkt') {
    groups.push({
      title: 'Thành viên Ban Kiểm tra',
      officers: bkt.map((member) => ({ name: member.fullName, role: member.bktRole, member })),
    });
  } else {
    const standing = btk.filter((m) => m.bchRole !== 'Ủy viên Ban Thư ký');
    const committee = branch === 'btk' ? btk : bch;
    const role = branch === 'btk' ? 'Ủy viên Ban Thư ký' : 'Ủy viên Ban Chấp hành';
    groups.push({
      title: 'Thường trực Hội',
      officers: standing.map((member) => ({ name: member.fullName, role: member.bchRole, member })),
    }, {
      title: role,
      officers: committee.filter((m) => !standing.includes(m))
        .map((member) => ({ name: member.fullName, role, member })),
    });
  }

  const query = normalize(search);
  const results = groups.map((group) => ({
    ...group,
    officers: group.officers.filter((officer) => matches(officer, query)),
  })).filter((group) => group.officers.length);
  const count = results.reduce((sum, group) => sum + group.officers.length, 0);

  function navigate(id: BranchId) {
    setSearch('');
    onSelect(id);
    const panel = roster.current;
    if (panel && (window.matchMedia('(max-width: 959px)').matches || panel.getBoundingClientRect().top < 123)) {
      panel.focus({ preventScroll: true });
      panel.scrollIntoView({ block: 'start' });
    }
  }

  function node(id: BranchId, name: string, size: number) {
    return (
      <button type="button" aria-pressed={branch === id} aria-controls="officer-list" onClick={() => navigate(id)}>
        <span>{name}</span>
        <span className={styles.count}><span className="eiu-serif-number">{size}</span></span>
      </button>
    );
  }

  return (
    <div className={styles.layout}>
      <aside className={styles.aside}>
        <nav className={styles.tree} ref={tree} aria-labelledby="tree-heading" tabIndex={-1}>
          <h2 id="tree-heading">Sơ đồ tổ chức</h2>
          <div className={styles.root}>
            <Landmark size={24} aria-hidden />
            <div><strong>Đại hội đại biểu</strong><span>Hội Sinh viên EIU lần thứ II</span></div>
          </div>
          <ul>
            <li>
              {node('bch', committees.bch.name, bch.length)}
              <ul>
                <li>
                  {node('btk', committees.btk.name, btk.length)}
                  <ul>
                    {SCHOOL_ORG_DEPARTMENTS.map((d) => (
                      <li key={d.id}>{node(d.id, d.name, d.officers.length)}</li>
                    ))}
                  </ul>
                </li>
              </ul>
            </li>
            <li>{node('bkt', committees.bkt.name, bkt.length)}</li>
          </ul>
        </nav>
        <div className={styles.links}>
          <Link href="/to-chuc?tab=chi-hoi">{CHI_HOI_SUMMARY_STATS.totalChiHoiAllCohorts} Chi hội <ArrowRight size={16} /></Link>
          <Link href="/to-chuc?tab=clb">{EIU_CLUBS_DIRECTORY.length} CLB, Đội, Nhóm <ArrowRight size={16} /></Link>
        </div>
      </aside>

      <section id="officer-list" aria-labelledby="officer-heading" ref={roster} tabIndex={-1} className={styles.roster}>
        <header className={styles.unit}>
          <button type="button" className={styles.back} onClick={() => {
            tree.current?.focus({ preventScroll: true });
            tree.current?.scrollIntoView({ block: 'start' });
          }}>
            <ChevronUp size={16} /> Sơ đồ tổ chức
          </button>
          <h2 id="officer-heading">{unit?.name}</h2>
          <p>{unit?.summary}</p>
          <div className={styles.filter}>
            <label>
              <Search size={17} aria-hidden />
              <input type="search" value={search} placeholder="Tên, chức vụ hoặc khoa"
                aria-label={`Tìm cán bộ trong ${unit?.name}`} onChange={(event) => setSearch(event.target.value)} />
            </label>
            <span role="status"><span className="eiu-serif-number">{count}</span> {query ? 'kết quả' : 'thành viên'}</span>
          </div>
        </header>
        {results.map((group) => (
          <section key={group.title}>
            <h3>{group.title}</h3>
            <ul>
              {group.officers.map((officer) => (
                <OfficerRow key={officer.name} officer={officer} open={(member, pointer) => setProfile({ member, pointer })} />
              ))}
            </ul>
          </section>
        ))}
        {!count && (
          <div className={styles.empty}>
            <p>Không tìm thấy cán bộ phù hợp trong {unit?.name}.</p>
            <button type="button" onClick={() => setSearch('')}>Xóa tìm kiếm</button>
          </div>
        )}
      </section>
      {profile && <ProfileDialog {...profile} close={close} />}
    </div>
  );
}
