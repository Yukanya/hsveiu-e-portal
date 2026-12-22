import assert from 'node:assert/strict';
import test from 'node:test';
import { branches, cohortNumber, facultyCode, findBranches } from '@/lib/branch-directory';

test('Danh bạ liên kết đúng hồ sơ và cụm của 25 Chi hội', () => {
  assert.equal(new Set(branches.map(b => b.code)).size, 25);
  assert.equal(findBranches({ boardOnly: true }).length, 12);
  for (const b of branches) {
    assert.equal(b.unit.code, b.code);
    assert.equal(b.cluster.shortFacultyCode, b.unit.facultyCode);
    assert.equal(b.cohort, b.unit.cohortYear);
    assert.equal(b.unit.clusterLeaderName, `Đ/c ${b.cluster.supervisorName}`);
    assert.equal(b.boardMembers.length, b.hasActiveBoard ? 5 : 0);
    if (b.hasActiveBoard) {
      assert.ok(b.leader);
      assert.ok(b.boardMembers.some(m => m.fullName === b.representativeName && m.position === b.representativeRole));
    }
  }
  const delegate = branches.find(b => b.code === '23QTKD01')!;
  assert.notEqual(delegate.leader?.fullName, delegate.representativeName);
});

test('Sĩ số là số hội viên, phân bổ đúng 291 hội viên khóa 25 CNTT', () => {
  assert.equal(branches.reduce((sum, b) => sum + b.studentCount, 0), 5158);
  assert.equal(branches.find(b => b.code === '25QTKD01')?.studentCount, 585);
  const cntt = findBranches({ faculty: 'CNTT', cohort: 25 });
  assert.deepEqual(cntt.map(b => [b.code, b.studentCount]), [['25CNTT01', 146], ['25CNTT02', 145]]);
});

test('Tra cứu theo mã và tên cán bộ có hoặc không dấu, kể cả Chi hội phó', () => {
  const codes = (query: string) => findBranches({ query }).map(b => b.code);
  assert.deepEqual(codes(' 25 cntt 02 '), ['25CNTT02']);
  assert.deepEqual(codes('Đặng Trí Toàn'), codes('dang tri toan'));
  assert.deepEqual(codes('dang tri toan'), ['25CNTT02']);
  assert.deepEqual(codes('nguyen mai gia tuong'), ['23QTKD01']);
  assert.equal(findBranches({ query: 'nguyen mai gia tuong' })[0].officer?.position, 'Chi hội phó');
  assert.equal(codes('khóa 25').length, 5);
  assert.deepEqual(codes('!!!'), []);
  assert.deepEqual(codes('chi hoi 21KT01'), ['21KT01']);
  assert.deepEqual(codes('27XYZ99'), []);
});

test('Lọc kết hợp theo khoa, khóa và trạng thái BCH, giữ các mã khoa cũ', () => {
  for (const [alias, code] of [['bbs', 'QTKD'], ['SET', 'KT'], ['CIT', 'CNTT'], ['sns', 'KHSK']]) {
    assert.equal(facultyCode(alias), code);
    assert.equal(facultyCode(code), code);
  }
  assert.equal(facultyCode('???'), undefined);
  assert.equal(cohortNumber('K25'), 25);
  assert.equal(cohortNumber('2025'), 25);
  assert.equal(cohortNumber('99'), undefined);
  const filters = { faculty: facultyCode('CIT'), cohort: 25 };
  assert.deepEqual(findBranches(filters).map(b => b.code), ['25CNTT01', '25CNTT02']);
  assert.equal(findBranches({ ...filters, query: '25kt01' }).length, 0);
  assert.equal(findBranches({ cohort: 21 }).length, 4);
  assert.equal(findBranches({ cohort: 21, boardOnly: true }).length, 0);
});
