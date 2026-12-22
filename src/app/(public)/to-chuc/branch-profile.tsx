import Link from 'next/link';
import { ArrowLeft, ChevronDown, ChevronRight, Mail, MapPin } from 'lucide-react';
import { SubpageBanner } from '@/components/public/subpage-banner';
import { FACULTY_METADATA } from '@/data/mock-data';
import { branches, type DirectoryBranch } from '@/lib/branch-directory';
import { BranchBoard, ClusterContact } from './branch-info';
import styles from './branches.module.css';

function CollectiveProgress({ unit }: { unit: DirectoryBranch['unit'] }) {
  const { sv5tRegisteredRate, sv5tAchievedRate, hasDisciplineViolation } = unit;
  const qualified = sv5tRegisteredRate === 100 && sv5tAchievedRate >= 30 && !hasDisciplineViolation;
  return (
    <details className={styles.progress}>
      <summary>
        <span>Tập thể Sinh viên 5 tốt</span>
        <ChevronDown size={18} aria-hidden />
      </summary>
      <div>
        <p><strong>{qualified ? 'Đủ điều kiện xét' : 'Chưa đủ điều kiện xét'}</strong> theo Điều 9, Quyết định 41/QĐ-HSV.</p>
        <dl>
          <div><dt>Đăng ký phấn đấu (yêu cầu 100%)</dt><dd>{sv5tRegisteredRate}%</dd></div>
          <div><dt>Đạt danh hiệu cấp trường (tối thiểu 30%)</dt><dd>{sv5tAchievedRate}%</dd></div>
          <div><dt>Kỷ luật</dt><dd>{hasDisciplineViolation ? 'Có vi phạm' : 'Không có vi phạm'}</dd></div>
        </dl>
      </div>
    </details>
  );
}

export function BranchProfile({ branch }: { branch: DirectoryBranch }) {
  const { unit, cluster, cohort, code } = branch;
  const faculty = FACULTY_METADATA[unit.facultyCode];
  const directory = '/to-chuc?tab=chi-hoi';
  const siblings = branches.filter((b) => b.facultyCluster === cluster.code && b.code !== code)
    .sort((a, b) => b.cohort - a.cohort);
  return (
    <div className="bg-[#F5F5F5] min-h-screen pb-16">
      <SubpageBanner title={unit.name} subtitle={`${faculty.nameVi} · Khóa ${cohort} (20${cohort})`}
        breadcrumbs={[
          { label: 'Chi hội', href: directory },
          { label: faculty.nameVi, href: `${directory}&faculty=${cluster.code}#danh-ba` },
          { label: code },
        ]} />
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 pt-6">
        <div className={styles.profile}>
          <div className={styles.main}>
            <section className={styles.panel}>
              <h2>{branch.hasActiveBoard ? 'Ban Chấp hành Chi hội' : 'Liên hệ Chi hội'}</h2>
              <p className={styles.members}>
                <strong className="eiu-serif-number">{branch.studentCount}</strong> hội viên
                {branch.eliteMemberCount !== null && <> · <strong className="eiu-serif-number">{branch.eliteMemberCount}</strong> hội viên ưu tú</>}
              </p>
              <BranchBoard branch={branch} />
              {branch.latestDecisionFile && (
                <p className={styles.decision}>{branch.latestDecisionFile.includes('QĐ-HSV') ? `Quyết định ${branch.latestDecisionFile.split(' — ')[0]}` : branch.latestDecisionFile}</p>
              )}
            </section>
            <CollectiveProgress unit={unit} />
          </div>
          <aside className={styles.sidebar}>
            <section className={styles.panel}>
              <h2>{cluster.name}</h2>
              {branch.hasActiveBoard && <ClusterContact branch={branch} />}
              <div className={styles.office}>
                <h3>Văn phòng khoa</h3>
                <p><MapPin size={16} aria-hidden />{faculty.officeRoom}</p>
                <a href={`mailto:${faculty.email}`}><Mail size={16} aria-hidden /><span className="eiu-serif-code">{faculty.email}</span></a>
              </div>
            </section>
            <nav className={styles.related} aria-label="Chi hội cùng khoa">
              <h2>Chi hội cùng khoa</h2>
              {siblings.map((other) => (
                <Link key={other.code} href={`/to-chuc/${other.slug}`}>
                  <strong>{other.code}</strong><span>Khóa {other.cohort}</span><ChevronRight size={16} aria-hidden />
                </Link>
              ))}
              <Link href={`${directory}#danh-ba`}><ArrowLeft size={16} aria-hidden />Danh bạ Chi hội</Link>
            </nav>
          </aside>
        </div>
      </div>
    </div>
  );
}
