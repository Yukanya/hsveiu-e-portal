import { CHI_HOI_CLUSTERS, CHI_HOI_LIST, type ChiHoiItem } from '@/data/about-data';
import { BRANCH_UNITS } from '@/data/mock-data';

export const cohorts = [...new Set(CHI_HOI_LIST.map(({ cohort }) => cohort))].sort((a, b) => b - a);

export function facultyCode(value: string | null) {
  const key = value?.trim().toUpperCase();
  return CHI_HOI_CLUSTERS.find((c) => c.code === key || c.shortFacultyCode === key)?.code;
}

export function cohortNumber(value: string | null) {
  const key = value?.trim().replace(/^(?:K|20)/i, '');
  return cohorts.find((year) => String(year) === key);
}

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').replace(/[^a-z0-9]/g, '');
}

export const branches = CHI_HOI_LIST.map((item) => {
  const cluster = CHI_HOI_CLUSTERS.find((c) => c.code === item.facultyCluster)!;
  const unit = BRANCH_UNITS.find((u) => u.slug === item.slug)!;
  const leader = item.boardMembers.find((m) => m.position === 'Chi hội trưởng');
  const terms = [
    unit.name, cluster.name, cluster.shortFacultyCode,
    `Khóa 20${item.cohort}`, `Khóa ${item.cohort}`, `K${item.cohort}`,
    ...(!item.hasActiveBoard ? [cluster.supervisorName] : []),
  ].map(normalize);
  return { ...item, cluster, unit, leader, terms };
});

export type DirectoryBranch = (typeof branches)[number];

export function findBranches(filters: {
  faculty?: ChiHoiItem['facultyCluster'];
  cohort?: number;
  query?: string;
  boardOnly?: boolean;
}) {
  const text = filters.query?.trim() ?? '';
  const query = normalize(text);
  return branches.flatMap((entry) => {
    if ((filters.faculty && entry.facultyCluster !== filters.faculty)
      || (filters.cohort && entry.cohort !== filters.cohort)
      || (filters.boardOnly && !entry.hasActiveBoard)) return [];

    const matchesUnit = query && entry.terms.some((term) => term.includes(query));
    const match = query && !matchesUnit
      ? entry.boardMembers.find((m) => normalize(m.fullName).includes(query))
      : undefined;
    if (text && !matchesUnit && !match) return [];
    return [{ ...entry, officer: match ?? entry.leader }];
  });
}
