import { Mail } from 'lucide-react';
import { Portrait } from '@/components/public/portrait';
import { SCHOOL_ORG_DEPARTMENTS, type ChiHoiClusterMeta } from '@/data/about-data';
import type { DirectoryBranch } from '@/lib/branch-directory';
import styles from './branches.module.css';

const officers = SCHOOL_ORG_DEPARTMENTS.find((dept) => dept.id === 'tcxdh')?.officers;

export function ClusterPortrait({ cluster }: { cluster: ChiHoiClusterMeta }) {
  const person = officers?.find((officer) => officer.fullName === cluster.supervisorName);
  return <Portrait id={person?.staffId} name={cluster.supervisorName} />;
}

function ContactEmail({ name, email }: { name: string; email: string }) {
  return (
    <a href={`mailto:${email}`} aria-label={`Gửi email cho ${name}, ${email}`}>
      <Mail size={16} aria-hidden /><span className="eiu-serif-code">{email}</span>
    </a>
  );
}

export function ClusterContact({ branch }: { branch: DirectoryBranch }) {
  const { cluster, unit } = branch;
  return (
    <div className={styles.contact}>
      <ClusterPortrait cluster={cluster} />
      <div>
        <p>Cụm trưởng <strong>{cluster.supervisorName}</strong></p>
        <ContactEmail name={cluster.supervisorName} email={unit.clusterLeaderEmail} />
      </div>
    </div>
  );
}

export function BranchBoard({ branch }: { branch: DirectoryBranch }) {
  if (!branch.hasActiveBoard) {
    return (
      <>
        <p>Chưa có danh sách Ban Chấp hành trên cổng. Bạn có thể liên hệ Cụm trưởng để được hỗ trợ.</p>
        <ClusterContact branch={branch} />
      </>
    );
  }
  return (
    <dl className={styles.board}>
      {branch.boardMembers.map(({ fullName, position }) => (
        <div key={fullName}>
          <dt>{position === 'Ủy viên BCH' ? 'Ủy viên' : position}</dt>
          <dd>{fullName}</dd>
          {fullName === branch.representativeName && branch.representativeEmail && (
            <dd><ContactEmail name={fullName} email={branch.representativeEmail} /></dd>
          )}
        </div>
      ))}
    </dl>
  );
}
