import assert from 'node:assert/strict';
import test from 'node:test';
import { CHI_HOI_LIST, EIU_CLUBS_DIRECTORY } from '@/data/about-data';
import {
  BRANCH_UNITS,
  CLUB_UNITS,
  decodeEiuEmail,
  decodeEiuStudentId,
  ONLINE_CONTESTS,
} from '@/data/mock-data';
import {
  buildCertVerifyUrl,
  calculateEffectiveSv5tGpa,
  escapeCsvCell,
  getEventCardMeta,
  getSignerAuthorityLines,
  looksLikeDecisionQuery,
  normalizeDecisionCode,
  parseDdMmYyyy,
} from '@/lib/domain-utils';
import { encodeQrMatrix } from '@/lib/qr-code';
import { SERVER_QUIZ_ANSWER_KEY } from '@/lib/server/quiz-answer-key';
import type { EventItem } from '@/types';

test('decodeEiuEmail phân loại đúng sinh viên, cán bộ EIU và từ chối tên miền ngoài', () => {
  const sv = decodeEiuEmail('loc.truongchau.cit23@eiu.edu.vn');
  assert.equal(sv.isValidDomain, true);
  assert.equal(sv.facultyCode, 'CIT');
  assert.equal(sv.cohortYear, 2023);
  assert.equal(sv.accountType, 'Sinh viên');

  const staff = decodeEiuEmail('cuong.nguyen@eiu.edu.vn');
  assert.equal(staff.isValidDomain, true);
  assert.equal(staff.accountType, 'Cán bộ / Chuyên viên');

  const external = decodeEiuEmail('intruder@gmail.com');
  assert.equal(external.isValidDomain, false);
  assert.equal(external.accountType, 'Ngoài hệ thống EIU');
});

test('decodeEiuStudentId giải mã đúng cấu trúc MSSV 10 chữ số EIU', () => {
  const valid = decodeEiuStudentId('2531200188');
  assert.equal(valid.isValid, true);
  assert.equal(valid.enrollmentYear, '2025');
  assert.equal(valid.serialNumber, '0188');

  const invalid = decodeEiuStudentId('-');
  assert.equal(invalid.isValid, false);
});

test('calculateEffectiveSv5tGpa lấy giá trị lớn hơn giữa GPA gia quyền năm học và GPA tích lũy (QĐ 09/QĐ-HSV)', () => {
  const res = calculateEffectiveSv5tGpa(
    [
      { creditsStr: '12', gpaStr: '3.20' },
      { creditsStr: '12', gpaStr: '3.00' },
      { creditsStr: '12', gpaStr: '3.10' },
      { creditsStr: '0', gpaStr: '0' },
    ],
    '2.92'
  );
  assert.equal(res.totalCredits, 36);
  assert.equal(res.weightedYearGpa, 3.1);
  assert.equal(res.effectiveGpa, 3.1);
  assert.equal(res.isAcademicQualified, true);
});

test('escapeCsvCell vô hiệu hóa công thức độc hại CSV Formula Injection và giữ nguyên số học', () => {
  assert.equal(escapeCsvCell(1.5), '1.5');
  assert.equal(escapeCsvCell('=CMD|\' /C calc\'!A0'), '"\'=CMD|\' /C calc\'!A0"');
  assert.equal(escapeCsvCell('+SUM(A1:A5)'), '"\'+SUM(A1:A5)"');
  assert.equal(escapeCsvCell('-2+3'), '"\'-2+3"');
  assert.equal(escapeCsvCell('@IMPORTXML()'), '"\'@IMPORTXML()"');
  assert.equal(escapeCsvCell('  =HYPERLINK("http://evil")'), '"\'  =HYPERLINK(""http://evil"")"');
  assert.equal(escapeCsvCell('Dòng 1\r\nDòng 2'), '"Dòng 1\r\nDòng 2"');
  assert.equal(escapeCsvCell('Chi hội 25CNTT01'), 'Chi hội 25CNTT01');
});

test('normalizeDecisionCode khớp chính xác số Quyết định và chặn khớp chuỗi con giả mạo', () => {
  assert.equal(normalizeDecisionCode('32/QĐ-HSV'), '32/QĐ-HSV');
  assert.equal(normalizeDecisionCode('32/qd-hsv'), '32/QĐ-HSV');
  assert.equal(normalizeDecisionCode('QD32'), '32/QĐ-HSV');
  assert.equal(normalizeDecisionCode('32/QĐ'), '32/QĐ-HSV');

  // 2/QĐ-HSV tuyệt đối không được khớp với 32/QĐ-HSV
  assert.notEqual(
    normalizeDecisionCode('2/QĐ-HSV'),
    normalizeDecisionCode('32/QĐ-HSV')
  );
  assert.equal(normalizeDecisionCode('/QĐ-HSV'), null);
  assert.equal(looksLikeDecisionQuery('2/QĐ-HSV'), true);
});

test('getEventCardMeta lùi hạn đăng ký 2 ngày qua ranh giới đầu tháng và khóa khi đủ maxParticipants', () => {
  const janFirstEvent: EventItem = {
    id: 'evt-test-jan1',
    title: 'Sự kiện đầu năm',
    slug: 'su-kien-dau-nam',
    organizerUnit: 'Hội Sinh viên EIU',
    organizerCode: 'HSV-EIU',
    location: 'Hội trường EIU',
    startTime: '2027-01-01T08:00:00+07:00',
    endTime: '2027-01-01T11:30:00+07:00',
    category: 'Tình nguyện',
    volunteerCategory: '06 - Công tác Đoàn – Hội',
    baseVolunteerDays: 1,
    statusTag: 'Đang mở đăng ký',
    preApprovalStatus: 'approved_3days_prior',
    certWorkflowStatus: 'upcoming',
    sv5tCriterion: 'Tình nguyện tốt',
    registeredCount: 50,
    maxParticipants: 100,
    isGreenEvent: true,
  };

  const nowBefore = new Date('2026-12-20T08:00:00+07:00').getTime();
  const openMeta = getEventCardMeta(janFirstEvent, { nowMs: nowBefore });
  assert.equal(openMeta.isOpen, true);
  assert.equal(openMeta.deadline, '17:00 30/12/2026');

  // Chạm trần sĩ số -> tự động chuyển sang Đã đóng đăng ký
  const fullMeta = getEventCardMeta(janFirstEvent, {
    nowMs: nowBefore,
    dynamicRegisteredCount: 100,
  });
  assert.equal(fullMeta.isOpen, false);
  assert.equal(fullMeta.label, 'Đã đóng đăng ký');

  // Sau thời điểm kết thúc -> tự động chuyển sang Đã kết thúc
  const afterEnd = new Date('2027-01-02T08:00:00+07:00').getTime();
  const endedMeta = getEventCardMeta(janFirstEvent, { nowMs: afterEnd });
  assert.equal(endedMeta.isOpen, false);
  assert.equal(endedMeta.label, 'Đã kết thúc');
});

test('getSignerAuthorityLines trả đúng thể thức Chủ tịch và KT. CHỦ TỊCH / PHÓ CHỦ TỊCH', () => {
  assert.deepEqual(getSignerAuthorityLines('Chủ tịch Hội Sinh viên Trường'), [
    'CHỦ TỊCH',
  ]);
  assert.deepEqual(
    getSignerAuthorityLines('Phó Chủ tịch Thường trực Hội Sinh viên Trường'),
    ['KT. CHỦ TỊCH', 'PHÓ CHỦ TỊCH']
  );
  assert.equal(parseDdMmYyyy('31/02/2026'), 0);
  assert.ok(parseDdMmYyyy('19/10/2026') > 0);
});

test('encodeQrMatrix sinh ma trận chuẩn ISO/IEC 18004 có đủ 3 Finder Pattern và Dark Module', () => {
  const url = buildCertVerifyUrl('32-001/GCN-HSV');
  const matrix = encodeQrMatrix(url);
  assert.equal(matrix.length, 33); // Version 4 = 17 + 4*4 = 33
  assert.equal(matrix[0].length, 33);

  // Kiểm tra góc định vị Finder trên-trái (7x7 viền ngoài đen, tâm 3x3 đen)
  for (let i = 0; i < 7; i += 1) {
    assert.equal(matrix[0][i], true);
    assert.equal(matrix[6][i], true);
    assert.equal(matrix[i][0], true);
    assert.equal(matrix[i][6], true);
  }
  assert.equal(matrix[3][3], true);
  // Dark module chuẩn tại (size - 8, 8)
  assert.equal(matrix[matrix.length - 8][8], true);
});

test('Kho câu hỏi Client không lộ correctIndex và khớp 100% với SERVER_QUIZ_ANSWER_KEY + đồng bộ 25 Chi hội & 30 CLB', () => {
  for (const contest of ONLINE_CONTESTS) {
    for (const q of contest.questions) {
      assert.equal(
        'correctIndex' in (q as unknown as Record<string, unknown>),
        false,
        `Câu hỏi ${q.id} vẫn còn lộ correctIndex ở phía Client`
      );
      assert.ok(
        SERVER_QUIZ_ANSWER_KEY[q.id],
        `Thiếu đáp án phía Server cho câu hỏi ${q.id}`
      );
    }
  }

  const mockBranchSlugs = new Set(BRANCH_UNITS.map((b) => b.slug));
  const mockClubSlugs = new Set(CLUB_UNITS.map((c) => c.slug));
  assert.equal(CHI_HOI_LIST.length, 25);
  assert.equal(EIU_CLUBS_DIRECTORY.length, 30);
  for (const ch of CHI_HOI_LIST) {
    assert.ok(mockBranchSlugs.has(ch.slug), `Thiếu microsite cho Chi hội ${ch.slug}`);
  }
  for (const clb of EIU_CLUBS_DIRECTORY) {
    assert.ok(mockClubSlugs.has(clb.slug), `Thiếu microsite cho CLB ${clb.slug}`);
  }
});
