import type { DocIssuingUnitCategory } from '@/types';

export const SCHOOL_DOCUMENT_ISSUERS = {
  'Ban Thư ký HSV trường': 'Ban Thư ký Hội Sinh viên trường',
  'Ban Chấp hành HSV trường': 'Ban Chấp hành Hội Sinh viên trường',
} as const;

type SchoolIssuer = keyof typeof SCHOOL_DOCUMENT_ISSUERS;

export function isSchoolDocumentIssuer(category?: string): category is SchoolIssuer {
  return Boolean(category && Object.hasOwn(SCHOOL_DOCUMENT_ISSUERS, category));
}

export function documentAuthorities({
  issuingBody,
  issuingUnitCategory,
  advisingBody,
}: {
  issuingBody?: string;
  issuingUnitCategory?: DocIssuingUnitCategory;
  advisingBody?: string;
}) {
  const original = issuingBody?.trim() || '';
  const knownIssuer = isSchoolDocumentIssuer(issuingUnitCategory) ? issuingUnitCategory : undefined;
  const name = original.toLowerCase();
  const isAdvisingDepartment = /^(?:(?:tổ )?văn phòng (?:hội sinh viên|hsv)|tổ văn phòng|ban tổ chức và xây dựng hội|ban tuyên giáo|mảng (?:tuyên giáo|phong trào))(?:\s|$)/i.test(original);
  const legacyAdvisor = (!issuingUnitCategory || issuingUnitCategory === 'Khác' || knownIssuer)
    && (isAdvisingDepartment || Boolean(knownIssuer && name === 'văn phòng'));
  const namedIssuer = Object.entries(SCHOOL_DOCUMENT_ISSUERS).find(([alias, fullName]) =>
    name === alias.toLowerCase() || name === fullName.toLowerCase()
    || name.startsWith(`${fullName.toLowerCase()} `)
  )?.[0];
  const legacyIssuer = legacyAdvisor || !original ? knownIssuer : undefined;
  const normalizedIssuer = isSchoolDocumentIssuer(namedIssuer) ? namedIssuer : legacyIssuer;

  return {
    issuingBody: normalizedIssuer ? SCHOOL_DOCUMENT_ISSUERS[normalizedIssuer] : legacyAdvisor ? '' : original,
    issuingUnitCategory: normalizedIssuer || issuingUnitCategory || 'Khác',
    advisingBody: advisingBody?.trim() || (legacyAdvisor ? original : undefined),
  };
}
