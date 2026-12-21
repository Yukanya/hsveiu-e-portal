'use client';

import { FieldErrors } from '@/lib/operations/field-errors';

import { useEffect, useLayoutEffect, useState, type FormEvent } from 'react';
import { BellRing, Building2, Pencil, Plus, Search, Trash2, UserPlus } from 'lucide-react';
import type {
  Account,
  BranchFacultyShort,
  EditorBlock,
  Membership,
  NotificationPriority,
  OperationsState,
  Unit,
} from '@/lib/operations/model';
import { saveOfficeChange, saveOperationsChange, previewPassword } from '@/lib/operations/store';
import { compareUnits, inferBranchCohort, inferBranchFaculty, boardMember } from '@/lib/operations/unit-directory';
import { localDay, unitMemberRole } from '@/lib/operations/model';
import {
  canOperate,
  isCalendarDate,
  nextBranchCode,
  resolveBroadcastUnitIds,
  sanitizeRichHtml,
  unitAccount,
} from '@/lib/operations/workflows';
import { validStudentId, activeBranches } from '@/lib/operations/model';
import { provisionUnitAccount, retireUnit, rosterIdentity, saveRosterMembership, unitDisposition } from '@/lib/operations/organization';
import type { BroadcastAudienceMode } from '@/lib/operations/workflows';
import type { ClubCategory } from '@/types';
import { addCohort, cohorts } from '@/lib/operations/membership';
import { UnitReviews } from './unit-roster';
import { UnitAttributes } from './unit-attributes';
import { OfficeForm, RequiredMark, Empty, Field, Modal, Section, styles, textField, useChange } from './ui';
import { WysiwygModuleEditor, blocksToHtml, blocksToPlainText } from './wysiwyg-editor';

const FACULTIES: Array<{ code: BranchFacultyShort; label: string }> = [
  { code: 'QTKD', label: 'QTKD – Quản trị kinh doanh' },
  { code: 'CNTT', label: 'CNTT – Công nghệ thông tin' },
  { code: 'KT', label: 'KT – Kỹ thuật' },
  { code: 'KHSK', label: 'KHSK – Khoa học sức khỏe' },
];

const CLUB_CATEGORIES: Array<{ code: ClubCategory; label: string }> = [
  { code: 'CONG_DONG', label: 'Cộng đồng' },
  { code: 'NGHE_THUAT', label: 'Nghệ thuật' },
  { code: 'HOC_THUAT', label: 'Học thuật' },
  { code: 'THE_THAO', label: 'Thể thao' },
];

const BRANCH_CLUSTERS = [
  { code: 'QTKD', label: 'Cụm Chi hội Khoa QTKD' },
  { code: 'KT', label: 'Cụm Chi hội Khoa KT' },
  { code: 'CNTT', label: 'Cụm Chi hội Khoa CNTT' },
  { code: 'KHSK', label: 'Cụm Chi hội Khoa KHSK' },
] as const;

const CLUB_CLUSTERS = [
  { code: 'HOC_THUAT', label: 'Cụm CLB Học thuật' },
  { code: 'NGHE_THUAT', label: 'Cụm CLB Nghệ thuật' },
  { code: 'THE_THAO', label: 'Cụm CLB Thể thao' },
  { code: 'CONG_DONG', label: 'Cụm CLB Cộng đồng' },
] as const;

const BOARD_TITLES = {
  branch: 'Ban Chấp hành Chi hội',
  clb: 'Ban Chủ nhiệm Câu lạc bộ',
  doi: 'Ban Điều hành Đội',
  nhom: 'Ban Điều hành Nhóm',
};

const BOARD_ROLES = {
  branch: ['Chi hội trưởng', 'Chi hội phó', 'Ủy viên Ban Chấp hành Chi hội'],
  clb: ['Chủ nhiệm', 'Phó Chủ nhiệm', 'Ủy viên Ban Chủ nhiệm Câu lạc bộ'],
  doi: ['Đội trưởng', 'Đội phó', 'Ủy viên Ban Điều hành Đội'],
  nhom: ['Trưởng nhóm', 'Phó nhóm', 'Ủy viên Ban Điều hành Nhóm'],
};

function normalizeSlugCode(raw: string) {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function RosterMemberForm({ account, state, unit, editingMemberId, changes, onClose }: {
  changes: ReturnType<typeof useChange>;
  account: Account;
  state: OperationsState;
  unit: Unit;
  editingMemberId: string | null;
  onClose: () => void;
}) {
  const { run, feedback } = changes;
  const [saving, setSaving] = useState(false);
  const editing = state.members.find((m) => m.id === editingMemberId);
  const link = state.memberships.find((row) => row.memberId === editingMemberId && row.unitId === unit.id);
  const onBoard = link && boardMember(link);
  const [group, setGroup] = useState<NonNullable<Membership['group']>>(
    onBoard ? 'board' : link?.group === 'core' && unit.kind === 'branch' ? 'core' : 'regular'
  );
  const unitType = unit.kind === 'branch' ? 'branch' : unit.unitSubType ?? 'clb';
  const boardRoles = BOARD_ROLES[unitType];
  const existingBoardRole = onBoard ? link.role : '';
  const defaultRole = unitMemberRole(unit);
  const [studentId, setStudentId] = useState(editing?.studentId ?? '');
  const locked = Boolean(editing && validStudentId(editing.studentId));
  const { member, error } = rosterIdentity(state, unit.id, studentId, editingMemberId);
  const showError = Boolean(error && (editingMemberId || studentId.length >= 10 || /\D/.test(studentId)));
  const hint = editing && !locked
    ? 'Nhập đúng 10 chữ số để sửa MSSV cũ của Hội viên này.'
    : member ? 'Thông tin cá nhân lấy từ hồ sơ Hội viên.' : 'Nhập đủ 10 chữ số để tìm tài khoản Hội viên.';

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!member || error || saving) return;
    const role = textField(new FormData(event.currentTarget), 'role');
    setSaving(true);
    const ok = await run(() => saveOfficeChange(account.id, (current, actor) => {
      if (!canOperate(actor, 'tcxdh')) throw new Error('Tài khoản không có quyền cập nhật nhân sự.');
      return saveRosterMembership(current, unit.id, { id: member.id, studentId }, { role, group }, editingMemberId);
    }), 'Đã cập nhật danh sách nhân sự và liên kết tài khoản Hội viên.', event.currentTarget);
    setSaving(false);
    if (ok) onClose();
  }

  return (
    <Modal
      open
      title={editingMemberId ? 'Cập nhật thông tin nhân sự' : 'Thêm nhân sự và liên kết Hội viên'}
      onClose={() => {
        changes.clearFeedback();
        onClose();
      }}
    >
      <OfficeForm className={`${styles.form} ${styles.rosterForm}`} onSubmit={save} autoComplete="off">
        <Field label="MSSV" support={
          <small id="roster-lookup" role="status" className={showError ? styles.fieldError : styles.hint}>
            {showError ? error : hint}
          </small>
        }>
          <input name="studentId" inputMode="numeric" pattern="[0-9]{10}" title="MSSV gồm 10 chữ số"
            value={studentId} onChange={(event) => setStudentId(event.target.value.trim())}
            readOnly={locked} required={!locked} aria-describedby="roster-lookup" aria-invalid={showError || undefined} />
        </Field>
        <div className={styles.formGrid}>
          <Field label="Họ và tên">
            <input name="name" value={member?.name ?? ''} readOnly />
          </Field>
          <Field label="Số điện thoại">
            <input name="contact" type="tel" value={member?.contact ?? ''} placeholder={member ? 'Chưa cập nhật' : undefined} readOnly />
          </Field>
        </div>
        <Field label="Email EIU">
          <input name="email" type="email" value={member?.email ?? ''} readOnly />
        </Field>
        <div className={styles.formGrid}>
          <Field label="Nhóm danh sách">
            <select name="group" value={group} onChange={(event) => setGroup(event.target.value as typeof group)}>
              <option value="board">{BOARD_TITLES[unitType]}</option>
              <option value="regular">{defaultRole}</option>
              {unitType === 'branch' && <option value="core">Hội viên nòng cốt</option>}
            </select>
          </Field>
          <Field label="Chức vụ">
            {group === 'board' ? (
              <select name="role" defaultValue={existingBoardRole} required>
                <option value="">Chọn chức vụ</option>
                {existingBoardRole && !boardRoles.includes(existingBoardRole) &&
                  <option value={existingBoardRole}>{existingBoardRole}</option>}
                {boardRoles.map((role) => <option key={role}>{role}</option>)}
              </select>
            ) : (
              <input name="role" defaultValue={(!existingBoardRole && link?.role) || defaultRole} required />
            )}
          </Field>
        </div>
        {feedback}
        <div className={styles.dialogActions}>
          <button className={styles.primary} disabled={saving || !member || Boolean(error)}>Lưu nhân sự</button>
          <button type="button" className={styles.secondary} data-tone="danger" data-dismiss-dialog>Hủy</button>
        </div>
      </OfficeForm>
    </Modal>
  );
}

type ClusterPanel = { id: 'branch' | 'club'; phase: 'pointer' | 'keyboard' | 'leaving' };

function canHoverCluster(pointerType: string) {
  return pointerType === 'mouse' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

function useClusterPanel() {
  const [panel, setPanel] = useState<ClusterPanel>();
  const open = panel?.phase === 'leaving' ? undefined : panel?.id;
  const leaving = panel?.phase === 'leaving' ? panel.id : undefined;

  useLayoutEffect(() => {
    if (!open || panel?.phase !== 'pointer') return;
    const trigger = document.getElementById('org-filter-' + open);
    const menu = document.getElementById('org-clusters-' + open);
    const parent = menu?.offsetParent;
    if (!trigger || !menu || !parent) return;
    const anchor = () => {
      const rect = trigger.getBoundingClientRect();
      // Use the unscaled panel edge even if a previous exit is still reversing.
      const left = parent.getBoundingClientRect().left + parent.clientLeft + menu.offsetLeft - parent.scrollLeft;
      const origin = Math.max(0, Math.min(menu.offsetWidth, rect.left + rect.width / 2 - left));
      menu.style.transformOrigin = `${origin}px 0px`;
    };
    anchor();
    window.addEventListener('resize', anchor);
    return () => window.removeEventListener('resize', anchor);
  }, [open, panel?.phase]);

  useEffect(() => {
    if (!leaving) return;
    const timeout = window.setTimeout(() => {
      setPanel((current) => current === panel ? undefined : current);
    }, 180);
    return () => window.clearTimeout(timeout);
  }, [leaving, panel]);

  return { panel, setPanel, open, leaving };
}

export function OrganizationPanel({
  initialId,
  account,
  state,
}: {
  account: Account;
  state: OperationsState;
  initialId?: string;
}) {
  const changes = useChange();
  const { run, edit, feedback } = changes;
  const cohortOptions = cohorts(state);
  const [addingCohort, setAddingCohort] = useState(false);
  const branchClusters = [...BRANCH_CLUSTERS, ...cohortOptions.map(code => ({code, label: 'Cụm Chi hội ' + code}))];
  const [kindFilter, setKindFilter] = useState<'all' | 'branch' | 'club'>('all');
  const [clusterFilter, setClusterFilter] = useState<(typeof branchClusters | typeof CLUB_CLUSTERS)[number]['code']>();
  const { panel, setPanel, open: openCluster, leaving: leavingCluster } = useClusterPanel();
  const [keyword, setKeyword] = useState('');
  const reviews = account.id === 'tcxdh' ? (state.unitRequests ?? []).filter(row => row.status === 'review') : [];
  const [selectedUnitId, setSelectedUnitId] = useState(initialId ?? reviews[0]?.unitId ?? '');

  // CRUD unit + account modal
  const [unitModalMode, setUnitModalMode] = useState<'create' | 'edit' | null>(null);
  const [formType, setFormType] = useState<'branch' | 'clb' | 'doi' | 'nhom'>('branch');
  const [cohort, setCohort] = useState<number>(24);
  const [facultyCode, setFacultyCode] = useState<BranchFacultyShort>('QTKD');
  const [clubName, setClubName] = useState('');
  const [clubCode, setClubCode] = useState('');
  const [clubCategory, setClubCategory] = useState<ClubCategory>('HOC_THUAT');
  const [unitPassword, setUnitPassword] = useState('');
  const [handover, setHandover] = useState<{ unitName: string; username: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [provisionUnit, setProvisionUnit] = useState<Unit | null>(null);
  const [retirement, setRetirement] = useState<{ unit: Unit; mode: 'archive' } | null>(null);

  const [rosterEditor, setRosterEditor] = useState<{ unit: Unit; memberId: string | null }>();

  // Broadcast modal
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [bcMode, setBcMode] = useState<BroadcastAudienceMode>('all_branches');
  const [bcCohorts, setBcCohorts] = useState<number[]>([25]);
  const [bcFaculties, setBcFaculties] = useState<BranchFacultyShort[]>(['CNTT']);
  const [bcClubCats, setBcClubCats] = useState<ClubCategory[]>(['CONG_DONG']);
  const [bcCustomIds, setBcCustomIds] = useState<string[]>([]);
  const [bcPriority, setBcPriority] = useState<NotificationPriority>('important');
  const [bcTitle, setBcTitle] = useState('');
  const [broadcastChecked, setBroadcastChecked] = useState(false);
  const [bcUploading, setBcUploading] = useState(false);
  const [bcBlocks, setBcBlocks] = useState<EditorBlock[]>([
    { id: crypto.randomUUID(), type: 'paragraph', text: '' },
  ]);
  const [bcHtml, setBcHtml] = useState('');
  const [bcEditorMode, setBcEditorMode] = useState<'module' | 'advanced'>('module');

  const q = keyword.trim().toLowerCase();
  const filteredUnits = state.units.filter((u) => {
    if (kindFilter !== 'all' && u.kind !== kindFilter) return false;
    if (clusterFilter !== undefined && clusterFilter !== inferBranchCohort(u) && clusterFilter !== inferBranchFaculty(u) && clusterFilter !== u.clubCategory) return false;
    if (q && !u.name.toLowerCase().includes(q) && !(u.code || '').toLowerCase().includes(q)) return false;
    return true;
  }).sort(compareUnits);

  const selectedUnit =
    filteredUnits.find((u) => u.id === selectedUnitId) ?? filteredUnits[0];
  const activeCluster = [...branchClusters, ...CLUB_CLUSTERS].find(({ code }) => code === clusterFilter);
  const selectedAccount = selectedUnit
    ? state.accounts.find((a) => a.unitId === selectedUnit.id)
    : undefined;
  const roster = selectedUnit ? state.memberships.filter((m) => m.unitId === selectedUnit.id) : [];
  const disposition = selectedUnit ? unitDisposition(state, selectedUnit.id) : null;
  const boardRoster = roster.filter(boardMember);
  const nonBoard = roster.filter(row => !boardMember(row));
  const coreRoster = nonBoard.filter(row => row.group === 'core' && selectedUnit?.kind === 'branch');
  const regularRoster = nonBoard.filter(row => row.group !== 'core' || selectedUnit?.kind !== 'branch');

  function openRosterMember(member?: Membership) {
    changes.clearFeedback();
    if (selectedUnit) setRosterEditor({ unit: selectedUnit, memberId: member?.memberId ?? null });
  }

  const generatedBranch = nextBranchCode(state.units, cohort, facultyCode);
  const generatedClubSlug = normalizeSlugCode(clubCode) || 'donvi';
  const previewUsername =
    formType === 'branch'
      ? generatedBranch.username
      : `${formType}_${generatedClubSlug}`;

  function openCreateUnit() {
    setFormType('branch');
    setCohort(cohortOptions.at(-1) ?? 26);
    setFacultyCode('QTKD');
    setClubName('');
    setClubCode('');
    setClubCategory('HOC_THUAT');
    setUnitPassword('');
    setHandover(null);
    setUnitModalMode('create');
  }

  function openEditUnit(unit: Unit) {
    setFormType(unit.kind === 'branch' ? 'branch' : unit.unitSubType || 'clb');
    setCohort(inferBranchCohort(unit) || 25);
    setFacultyCode(inferBranchFaculty(unit) || 'CNTT');
    setClubName(unit.name);
    setClubCode(unit.code || '');
    setClubCategory(unit.clubCategory || 'HOC_THUAT');
    setUnitPassword('');
    setHandover(null);
    setUnitModalMode('edit');
  }

  async function saveUnit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canOperate(account, 'tcxdh')) return;
    const data = new FormData(event.currentTarget);
    const totalText = textField(data, 'memberTotal');
    const memberTotal = totalText ? Number(totalText) : undefined;
    const foundedOn = textField(data, 'foundedOn') || undefined;
    setBusy(true);
    let createdUnitId =
      unitModalMode === 'edit' && selectedUnit
        ? selectedUnit.id
        : formType === 'branch'
          ? `chi-hoi-${generatedBranch.code.toLowerCase()}`
          : `${formType}-${generatedClubSlug}-${crypto.randomUUID().slice(0, 4)}`;

    let resolvedUnitName = '';
    let resolvedUsername = previewUsername;

    const ok = await run(async () => {
      if (memberTotal !== undefined && (!Number.isSafeInteger(memberTotal) || memberTotal < 0)) {
        throw new FieldErrors({ memberTotal: 'Nhập số nguyên không âm.' });
      }
      if (foundedOn && (!isCalendarDate(foundedOn) || foundedOn > localDay())) {
        throw new FieldErrors({ foundedOn: 'Ngày thành lập phải là ngày hợp lệ đến hôm nay.' });
      }
      if (unitModalMode === 'create' && unitPassword.trim().length < 8) {
        throw new FieldErrors({ password: 'Mật khẩu ban đầu cần ít nhất 8 ký tự.' });
      }
      if (unitModalMode === 'edit' && unitPassword.trim() && unitPassword.trim().length < 8) {
        throw new FieldErrors({ password: 'Mật khẩu mới cần ít nhất 8 ký tự.' });
      }
      const hashed = unitPassword.trim() ? await previewPassword(unitPassword.trim()) : undefined;

      await saveOperationsChange((current) => {
        if (unitModalMode === 'create') {
          const isBranch = formType === 'branch';
          if (!isBranch && (!clubName.trim() || !clubCode.trim())) {
            throw new Error('Nhập đầy đủ tên và mã đơn vị.');
          }
          const branchInfo = nextBranchCode(current.units, cohort, facultyCode);
          if (isBranch) createdUnitId = `chi-hoi-${branchInfo.code.toLowerCase()}`;
          resolvedUnitName = isBranch ? `Chi hội ${branchInfo.code}` : clubName.trim();
          resolvedUsername = isBranch
            ? branchInfo.username
            : `${formType}_${normalizeSlugCode(clubCode)}`;

          if (!/^[a-z][a-z0-9_]{2,31}$/.test(resolvedUsername)) {
            throw new FieldErrors({ clubCode: 'Kiểm tra mã viết tắt. Tên đăng nhập tự sinh cần dài 3–32 ký tự.' });
          }
          if (current.accounts.some((a) => a.id === resolvedUsername)) {
            throw new FieldErrors({ [isBranch ? 'faculty' : 'clubCode']: `Tên đăng nhập ${resolvedUsername} đã tồn tại.` });
          }

          const newUnit: Unit = isBranch
            ? {
                id: createdUnitId,
                name: resolvedUnitName,
                kind: 'branch',
                code: branchInfo.code,
                unitSubType: 'branch',
                cohort,
                facultyCode,
              }
            : {
                id: createdUnitId,
                name: resolvedUnitName,
                kind: 'club',
                code: clubCode.trim().toUpperCase(),
                unitSubType: formType,
                clubCategory,
              };

          const newAccount: Account = {
            id: resolvedUsername,
            name: resolvedUnitName,
            unitId: createdUnitId,
            password: hashed,
          };

          return {
            ...current,
            units: [...current.units, { ...newUnit, memberTotal, foundedOn }],
            accounts: [...current.accounts, newAccount],
          };
        }

        const savedUnit = current.units.find((unit) => unit.id === selectedUnit?.id && !unit.archived);
        if (!savedUnit) throw new Error('Cơ sở Hội không còn hoạt động.');
        const isBranch = formType === 'branch';
        resolvedUnitName = isBranch ? savedUnit.name : clubName.trim() || savedUnit.name;
        const updatedUnit: Unit = isBranch
          ? { ...savedUnit, kind: 'branch', cohort, facultyCode }
          : {
              ...savedUnit,
              kind: 'club',
              name: resolvedUnitName,
              code: clubCode.trim().toUpperCase() || savedUnit.code,
              unitSubType: formType,
              clubCategory,
            };

        return {
          ...current,
          units: current.units.map((u) => (u.id === savedUnit.id ? { ...updatedUnit, memberTotal, foundedOn } : u)),
          accounts: current.accounts.map((a) =>
            a.unitId === savedUnit.id
              ? { ...a, name: updatedUnit.name, ...(hashed ? { password: hashed } : {}) }
              : a
          ),
        };
      });
    }, unitModalMode === 'create' ? 'Đã tạo cơ sở Hội và tài khoản.' : 'Đã cập nhật thông tin đơn vị.', event.currentTarget);

    setBusy(false);
    if (ok) {
      setSelectedUnitId(createdUnitId);
      if (unitModalMode === 'create') {
        setKindFilter('all');
        setClusterFilter(undefined);
        setKeyword('');
        setHandover({ unitName: resolvedUnitName, username: resolvedUsername });
      } else {
        setUnitModalMode(null);
      }
    }
  }

  async function saveExistingAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!provisionUnit || !canOperate(account, 'tcxdh')) return;
    const data = new FormData(event.currentTarget);
    const username = textField(data, 'username').toLowerCase();
    const password = String(data.get('password') || '');
    setBusy(true);
    const saved = await run(async () => {
      if (password.trim().length < 8) throw new FieldErrors({ password: 'Mật khẩu khởi tạo cần ít nhất 8 ký tự.' });
      const hashed = await previewPassword(password);
      await saveOperationsChange((current) => provisionUnitAccount(current, provisionUnit.id, username, hashed));
    }, `Đã cấp tài khoản ${username} cho ${provisionUnit.name}.`, event.currentTarget);
    setBusy(false);
    if (saved) setProvisionUnit(null);
  }

  function confirmRetirement() {
    if (!retirement || !canOperate(account, 'tcxdh')) return;
    void edit(
      (current) => retireUnit(current, retirement.unit.id, retirement.mode),
      'Đã lưu trữ cơ sở Hội.'
    ).then((ok) => {
      if (ok) {
        setSelectedUnitId('');
        setRetirement(null);
      }
    });
  }

  const broadcastTargets = resolveBroadcastUnitIds(state.units, {
    mode: bcMode,
    cohorts: bcCohorts,
    faculties: bcFaculties,
    clubCategories: bcClubCats,
    customUnitIds: bcCustomIds,
  });

  const broadcastText = bcEditorMode === 'advanced' ? bcHtml.replace(/<[^>]+>/g, ' ').trim() : blocksToPlainText(bcBlocks);
  const invalidBroadcastContent = broadcastChecked && !broadcastText;
  const invalidBroadcastTargets = broadcastChecked && !broadcastTargets.length;

  function closeBroadcast() {
    setBroadcastChecked(false);
    setBroadcastOpen(false);
    setBcTitle('');
    setBcBlocks([{ id: crypto.randomUUID(), type: 'paragraph', text: '' }]);
    setBcHtml('');
  }

  function sendBroadcast(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (bcUploading) return;
    const contentHtml = sanitizeRichHtml(bcEditorMode === 'advanced' ? bcHtml : blocksToHtml(bcBlocks));
    void edit((current) => {
      if (!bcTitle.trim()) throw new Error('Nhập tiêu đề thông báo.');
      if (!broadcastText) throw new Error('Nhập nội dung thông báo.');
      if (!broadcastTargets.length) throw new Error('Chưa có cơ sở Hội nào khớp nhóm nhận thông báo.');
      return {
        ...current,
        broadcasts: [
          {
            id: `bc-${crypto.randomUUID().slice(0, 8)}`,
            senderId: account.id,
            title: bcTitle.trim(),
            body: broadcastText,
            contentHtml,
            priority: bcPriority,
            targetUnitIds: broadcastTargets,
            createdAt: new Date().toISOString(),
          },
          ...(current.broadcasts || []),
        ],
      };
    }, `Đã phát thông báo tới ${broadcastTargets.length} cơ sở Hội.`).then((ok) => {
      if (ok) closeBroadcast();
    });
  }

  const unitType = selectedUnit?.kind === 'branch' ? 'branch' : selectedUnit?.unitSubType ?? 'clb';
  const boardTitle = BOARD_TITLES[unitType];
  const defaultRole = unitMemberRole(selectedUnit);
  const coreTitle = unitType === 'branch' ? 'Hội viên nòng cốt' : defaultRole;

  return (
    <div className={styles.stack}>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 px-4 py-3">
        <div className={styles.orgFilters}>
          <button type="button" className={styles.filterPill} aria-pressed={kindFilter === 'all'}
            onClick={() => { setKindFilter('all'); setClusterFilter(undefined); setPanel(undefined); }}>
            Tất cả cơ sở
          </button>
          {([['branch', 'Chi hội', branchClusters], ['club', 'CLB – Đội – Nhóm', CLUB_CLUSTERS]] as const).map(([id, label, clusters]) => (
            <div key={id} className={styles.orgFilterCluster}
              onPointerEnter={(event) => {
                if (canHoverCluster(event.pointerType)) setPanel({ id, phase: 'pointer' });
              }}
              onPointerLeave={(event) => {
                if (!canHoverCluster(event.pointerType) || openCluster !== id) return;
                if (event.currentTarget.querySelector('[role="group"]')?.contains(document.activeElement)) return;
                setPanel({ id, phase: 'leaving' });
              }}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                  setPanel((current) => current?.id === id ? undefined : current);
                }
              }}
              onKeyDown={(event) => {
                if (event.key !== 'Escape' || panel?.id !== id) return;
                event.currentTarget.querySelector('button')?.focus();
                setPanel(undefined);
              }}>
              <button type="button" id={`org-filter-${id}`} className={styles.filterPill}
                aria-pressed={kindFilter === id} aria-expanded={openCluster === id} aria-controls={`org-clusters-${id}`}
                onClick={(event) => {
                  setKindFilter(id);
                  setClusterFilter(undefined);
                  setPanel({ id, phase: event.detail > 0 ? 'pointer' : 'keyboard' });
                }}>
                {label}
              </button>
              <div id={`org-clusters-${id}`} aria-labelledby={`org-filter-${id}`} role="group"
                className={styles.orgClusterPanel} hidden={panel?.id !== id} inert={leavingCluster === id}
                data-motion={panel?.id === id && panel.phase !== 'keyboard' ? 'pointer' : undefined}
                data-leaving={leavingCluster === id || undefined}
                onTransitionEnd={(event) => {
                  if (leavingCluster === id && event.target === event.currentTarget && event.propertyName === 'opacity') {
                    setPanel((current) => current === panel ? undefined : current);
                  }
                }}>
                {clusters.map(({ code, label: clusterLabel }) => (
                  <button key={code} type="button" className={styles.filterPill}
                    aria-pressed={kindFilter === id && clusterFilter === code}
                    onClick={() => {
                      setKindFilter(id);
                      setClusterFilter(code);
                      document.getElementById(`org-filter-${id}`)?.focus();
                      setPanel(undefined);
                    }}>
                    {clusterLabel}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} onClick={() => setBroadcastOpen(true)}>
            <BellRing size={15} aria-hidden="true" />
            Gửi thông báo cơ sở Hội
          </button>
          {account.id === 'tcxdh' && <button type="button" className={styles.secondary} onClick={() => setAddingCohort(true)}>
            <Plus size={15} aria-hidden="true" />Thêm khóa
          </button>}
          <button type="button" className={styles.primary} onClick={openCreateUnit}>
            <Plus size={15} aria-hidden="true" />
            Tạo cơ sở và tài khoản
          </button>
        </div>
      </div>

      <Modal open={addingCohort} title="Thêm khóa" onClose={() => setAddingCohort(false)}>
        <OfficeForm className={styles.form} onSubmit={async event => {
          event.preventDefault();
          const code = Number(textField(new FormData(event.currentTarget), 'cohort'));
          const saved = await run(() => saveOfficeChange(account.id, (s, a) => addCohort(s, a, code)),
            'Đã thêm khóa ' + code + ' và cấp tài khoản Chi hội cho 4 khoa.');
          if (saved) {
            setKeyword(''); setSelectedUnitId(''); setKindFilter('branch'); setClusterFilter(code);
            setAddingCohort(false);
          }
        }}>
          <Field label="Mã khóa">
            <input name="cohort" inputMode="numeric" required pattern="[0-9]{2}" maxLength={2} placeholder="Ví dụ 27" />
          </Field>
          <p className={styles.hint}>Tạo Chi hội số 01 và tài khoản cho QTKD, CNTT, KT và KHSK. Sinh viên có thể đăng ký ngay.</p>
          {feedback}
          <div className={styles.dialogActions}>
            <button type="button" className={styles.secondary} data-dismiss-dialog>Hủy</button>
            <button className={styles.primary}>Xác nhận thêm khóa</button>
          </div>
        </OfficeForm>
      </Modal>
      {!addingCohort && !rosterEditor && feedback}
      {reviews.length > 0 && <Section title={'Hồ sơ chờ duyệt (' + reviews.length + ')'}>
        <div className={styles.padded}><div className={styles.actions}>
          {[...new Set(reviews.map(row => row.unitId))].map(id => {
            const rows = reviews.filter(row => row.unitId === id);
            return <button type="button" key={id} className={styles.secondary} onClick={() => {
              setKeyword(''); setKindFilter('all'); setClusterFilter(undefined); setSelectedUnitId(id);
              requestAnimationFrame(() => document.getElementById('unit-reviews')?.focus());
            }}>
              {state.units.find(unit => unit.id === id)?.name} · {rows.some(r => r.kind === 'core') ? 'Chờ duyệt Hội viên nòng cốt' : 'Chờ duyệt'} ({rows.length})
            </button>
          })}
        </div></div>
      </Section>}

      <div className={styles.orgSplit}>
        {/* CỘT TRÁI: DANH SÁCH CƠ SỞ HỘI */}
        <Section
          title="Danh mục cơ sở Hội"
          side={<span className={styles.hint}><span className="eiu-serif-number">{filteredUnits.length} đơn vị</span></span>}
        >
          {activeCluster && <p className={`px-3 pt-2 ${styles.hint}`}>{activeCluster.label}</p>}
          <div className="p-3 border-b border-slate-200 bg-white relative">
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm tên hoặc mã Chi hội, CLB…"
              aria-label="Tìm cơ sở Hội"
              className="w-full border border-slate-300 rounded px-3 py-2 text-sm pr-8 placeholder:text-slate-600"
            />
            <Search
              size={15}
              className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              aria-hidden="true"
            />
          </div>
          {filteredUnits.length ? (
            <ul className={`${styles.list} max-h-[540px] overflow-y-auto`}>
              {filteredUnits.map((u) => {
                const hasAccount = Boolean(unitAccount(state, u.id));
                const acc = state.accounts.find((a) => a.unitId === u.id);
                return (
                  <li key={u.id}>
                    <button
                      type="button"
                      className={styles.rowLink}
                      data-selected={selectedUnit?.id === u.id ? 'true' : undefined}
                      onClick={() => setSelectedUnitId(u.id)}
                    >
                      <span>
                        <strong>{u.name}</strong>
                        {reviews.some(row => row.unitId === u.id) && <small className="font-semibold text-[#0054A6]">Chờ duyệt ({reviews.filter(row => row.unitId === u.id).length})</small>}
                        <small>
                          {u.kind === 'branch'
                            ? `Chi hội · Khóa ${inferBranchCohort(u) || '—'} · ${inferBranchFaculty(u) || ''}`
                            : u.unitSubType === 'doi' ? 'Đội' : u.unitSubType === 'nhom' ? 'Nhóm' : 'CLB'}
                          {acc ? ` · TK: ${acc.id}` : ''}
                        </small>
                      </span>
                      <span className={styles.status} data-status={hasAccount ? 'published' : 'draft'}>
                        {u.archived ? 'Đã lưu trữ' : hasAccount ? 'Đã cấp TK' : 'Chưa cấp'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>Không tìm thấy cơ sở Hội phù hợp.</Empty>
          )}
        </Section>

        {/* CỘT PHẢI: CHI TIẾT ĐƠN VỊ & NHÂN SỰ */}
        <Section
          title={selectedUnit ? selectedUnit.name : 'Chi tiết đơn vị'}
          side={
            selectedUnit && !selectedUnit.archived && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  className={styles.kanbanMiniBtn}
                  onClick={() => openEditUnit(selectedUnit)}
                >
                  <Pencil size={12} className="inline mr-1" aria-hidden="true" />
                  Sửa
                </button>
                {!selectedAccount && <button type="button" className={styles.kanbanMiniBtn} onClick={() => setProvisionUnit(selectedUnit)}>Cấp tài khoản</button>}
                <button
                  type="button"
                  className={styles.kanbanMiniDanger}
                  disabled={disposition === 'blocked'}
                  onClick={() => {
                    if (disposition === 'archive') setRetirement({ unit: selectedUnit, mode: disposition });
                  }}
                >
                  <Trash2 size={12} className="inline mr-1" aria-hidden="true" />
                  Lưu trữ
                </button>
              </div>
            )
          }
        >
          {selectedUnit ? (
            <div className={`${styles.padded} ${styles.stack}`}>
              <div className="bg-[var(--background)] border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="inline-flex items-center gap-1.5 font-bold text-[var(--eiu-navy-primary)]">
                    <Building2 size={14} aria-hidden="true" />
                    <span>Mã đơn vị: <span className="eiu-serif-code">{selectedUnit.code || selectedUnit.id}</span></span>
                  </span>
                  {disposition === 'blocked' && <p className={styles.hint}>Còn hồ sơ, chức vụ, yêu cầu đang xử lý hoặc lịch phòng chưa kết thúc.</p>}
                  <div className="text-slate-600 mt-1">
                    Tài khoản E-Office:{' '}
                    {selectedAccount ? <code className="eiu-serif-code">{selectedAccount.id}</code> : 'Chưa cấp tài khoản'}
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.primary}
                  disabled={selectedUnit.archived}
                  onClick={() => openRosterMember()}
                >
                  <UserPlus size={14} aria-hidden="true" />
                  Thêm nhân sự
                </button>
              </div>

              {account.id === 'tcxdh' && <div id="unit-reviews" tabIndex={-1} className={styles.stack}>
                <UnitReviews key={selectedUnit.id} state={state} account={account} requests={reviews.filter(row => row.unitId === selectedUnit.id)} />
              </div>}
              <UnitAttributes unit={selectedUnit} coreCount={coreRoster.length} />

              {/* Bảng 1: BCH / BCN / BĐH */}
              <div className="min-w-0">
                <h3 className="font-eiu-display font-bold text-xs uppercase text-[var(--eiu-navy-primary)] mb-2">
                  {boardTitle} ({boardRoster.length})
                </h3>
                <div className={styles.tableWrap}>
                  {boardRoster.length ? (
                    <table className={`${styles.table} ${styles.compactTable}`}>
                      <thead>
                        <tr>
                          <th>Họ và tên</th>
                          <th>MSSV</th>
                          <th>Email</th>
                          <th>SĐT</th>
                          <th>Chức vụ</th>
                          <th>Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {boardRoster.map((row) => {
                          const m = state.members.find((x) => x.id === row.memberId);
                          return (
                            <tr key={row.memberId}>
                              <td><strong>{m?.name || '—'}</strong></td>
                              <td>
                                <span className="eiu-serif-number">{m?.studentId || '—'}</span>
                                {m && !validStudentId(m.studentId) && <p className={styles.fieldError}>Cần sửa MSSV</p>}
                                {m && activeBranches(state, m.id).length > 1 && <p className={styles.fieldError}>Trùng Chi hội</p>}
                              </td>
                              <td className="text-xs">{m?.email || '—'}</td>
                              <td>{m?.contact ? <span className="eiu-serif-number">{m.contact}</span> : 'Chưa cập nhật'}</td>
                              <td>{row.role}</td>
                              <td>
                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    className={styles.kanbanMiniBtn}
                                    disabled={selectedUnit.archived}
                                    onClick={() => openRosterMember(row)}
                                  >
                                    Sửa
                                  </button>
                                  <button
                                    type="button"
                                    className={styles.kanbanMiniDanger}
                                    disabled={selectedUnit.archived}
                                    onClick={() => {
                                      if (activeBranches(state, row.memberId).length > 1 && selectedUnit.kind === 'branch'
                                        && !window.confirm('Xác nhận gỡ liên kết trùng của ' + m?.name + ' với ' + selectedUnit.name + '?')) return;
                                      void edit((current) => {
                                        if (!current.units.some((unit) => unit.id === selectedUnit.id && !unit.archived)) {
                                          throw new Error('Cơ sở Hội không còn hoạt động.');
                                        }
                                        if (current.unitRequests?.some(r => r.memberId === row.memberId && r.unitId === selectedUnit.id && r.status === 'review'))
                                          throw new Error('Xử lý hồ sơ chờ duyệt của thành viên trước khi gỡ.');
                                        return {
                                          ...current,
                                          memberships: current.memberships.filter(
                                            (x) => !(x.unitId === selectedUnit.id && x.memberId === row.memberId)
                                          ),
                                        };
                                      });
                                    }}
                                  >
                                    Xóa
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  ) : (
                    <Empty>Chưa cập nhật danh sách {boardTitle.toLowerCase()}.</Empty>
                  )}
                </div>
              </div>

              {(unitType === 'branch'
                ? [{title: coreTitle, rows: coreRoster}, {title: 'Hội viên', rows: regularRoster}]
                : [{title: defaultRole, rows: regularRoster}]).map(({title, rows}) => (
              <div key={title} className="min-w-0">
                <h3 className="font-eiu-display font-bold text-xs uppercase text-[var(--eiu-navy-primary)] mb-2">
                  {title} ({rows.length})
                </h3>
                <div className={styles.tableWrap}>
                  {rows.length ? (
                    <table className={`${styles.table} ${styles.compactTable}`}>
                      <thead>
                        <tr>
                          <th>Họ và tên</th>
                          <th>MSSV</th>
                          <th>Email</th>
                          <th>SĐT</th>
                          <th>Vai trò</th>
                          <th>Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => {
                          const m = state.members.find((x) => x.id === row.memberId);
                          return (
                            <tr key={row.memberId}>
                              <td><strong>{m?.name || '—'}</strong></td>
                              <td>
                                <span className="eiu-serif-number">{m?.studentId || '—'}</span>
                                {m && !validStudentId(m.studentId) && <p className={styles.fieldError}>Cần sửa MSSV</p>}
                                {m && activeBranches(state, m.id).length > 1 && <p className={styles.fieldError}>Trùng Chi hội</p>}
                              </td>
                              <td className="text-xs">{m?.email || '—'}</td>
                              <td>{m?.contact ? <span className="eiu-serif-number">{m.contact}</span> : 'Chưa cập nhật'}</td>
                              <td>{row.role}</td>
                              <td>
                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    className={styles.kanbanMiniBtn}
                                    disabled={selectedUnit.archived}
                                    onClick={() => openRosterMember(row)}
                                  >
                                    Sửa
                                  </button>
                                  <button
                                    type="button"
                                    className={styles.kanbanMiniDanger}
                                    disabled={selectedUnit.archived}
                                    onClick={() => {
                                      if (activeBranches(state, row.memberId).length > 1 && selectedUnit.kind === 'branch'
                                        && !window.confirm('Xác nhận gỡ liên kết trùng của ' + m?.name + ' với ' + selectedUnit.name + '?')) return;
                                      void edit((current) => {
                                        if (!current.units.some((unit) => unit.id === selectedUnit.id && !unit.archived)) {
                                          throw new Error('Cơ sở Hội không còn hoạt động.');
                                        }
                                        if (current.unitRequests?.some(r => r.memberId === row.memberId && r.unitId === selectedUnit.id && r.status === 'review'))
                                          throw new Error('Xử lý hồ sơ chờ duyệt của thành viên trước khi gỡ.');
                                        return {
                                          ...current,
                                          memberships: current.memberships.filter(
                                            (x) => !(x.unitId === selectedUnit.id && x.memberId === row.memberId)
                                          ),
                                        };
                                      });
                                    }}
                                  >
                                    Xóa
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  ) : (
                    <Empty>Chưa có danh sách {title.toLowerCase()}.</Empty>
                  )}
                </div>
              </div>))}
            </div>
          ) : (
            <Empty>Chọn một đơn vị bên trái để xem chi tiết.</Empty>
          )}
        </Section>
      </div>

      <Modal open={Boolean(provisionUnit)} title="Cấp tài khoản cơ sở Hội" onClose={() => setProvisionUnit(null)}>
        {provisionUnit && <OfficeForm className={styles.form} onSubmit={saveExistingAccount}>
          <p>{provisionUnit.name}</p>
          <Field label="Tên đăng nhập"><input name="username" required maxLength={32} autoComplete="off" /></Field>
          <Field label="Mật khẩu ban đầu" instruction={<small id="initial-password-hint" className={styles.hint} aria-hidden="true">Tối thiểu 8 ký tự.</small>}>
            <input aria-describedby="initial-password-hint" name="password" type="password" autoComplete="new-password" required minLength={8} />
          </Field>
          <button className={styles.primary} disabled={busy}>Cấp tài khoản</button>
          {feedback}
        </OfficeForm>}
      </Modal>
      <Modal open={Boolean(retirement)} title="Lưu trữ cơ sở Hội" onClose={() => setRetirement(null)}>
        {retirement && <div className={styles.stack}>
          <p>{retirement.unit.name}</p>
          <p>Tài khoản của cơ sở sẽ ngừng truy cập. Hồ sơ và lịch sử vẫn được giữ.</p>
          <div className={styles.dialogActions}>
            <button type="button" className={styles.secondary} data-tone="danger" onClick={confirmRetirement}>Xác nhận lưu trữ</button>
          </div>
          {feedback}
        </div>}
      </Modal>

      {/* Modal Tạo / Sửa Cơ sở Hội & Tài khoản */}
      <Modal
        open={Boolean(unitModalMode)}
        guardChanges={!handover}
        title={unitModalMode === 'edit' ? 'Cập nhật Cơ sở Hội' : 'Tạo Cơ sở Hội và tài khoản'}
        onClose={() => setUnitModalMode(null)}
      >
        <OfficeForm className={styles.form} onSubmit={saveUnit}>
          {unitModalMode === 'create' && (
            <Field label="Loại cơ sở Hội">
              <select
                name="unitType" required value={formType}
                onChange={(e) => setFormType(e.target.value as 'branch' | 'clb' | 'doi' | 'nhom')}
              >
                <option value="branch">Chi hội</option>
                <option value="clb">Câu lạc bộ (clb_)</option>
                <option value="doi">Đội (doi_)</option>
                <option value="nhom">Nhóm (nhom_)</option>
              </select>
            </Field>
          )}

          {formType === 'branch' ? (
            <div className={styles.formGrid}>
              <Field label="Khóa Chi hội (2 chữ số)">
                <select name="cohort" required value={cohort} onChange={(e) => setCohort(Number(e.target.value))}>
                  {cohortOptions.map((c) => (
                    <option key={c} value={c}>
                      Khóa {c}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Khoa">
                <select
                  name="faculty" required value={facultyCode}
                  onChange={(e) => setFacultyCode(e.target.value as BranchFacultyShort)}
                >
                  {FACULTIES.map((f) => (
                    <option key={f.code} value={f.code}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          ) : (
            <>
              <Field label="Tên CLB / Đội / Nhóm">
                <input
                  name="clubName" value={clubName}
                  onChange={(e) => setClubName(e.target.value)}
                  placeholder="Ví dụ: Câu lạc bộ Truyền thông EIU"
                  required
                />
              </Field>
              <div className={styles.formGrid}>
                <Field label="Mã viết tắt">
                  <input
                    name="clubCode" value={clubCode}
                    onChange={(e) => setClubCode(e.target.value)}
                    placeholder="Ví dụ: MEDIA"
                    required
                  />
                </Field>
                <Field label="Lĩnh vực hoạt động">
                  <select name="category" required
                    value={clubCategory}
                    onChange={(e) => setClubCategory(e.target.value as ClubCategory)}
                  >
                    {CLUB_CATEGORIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </>
          )}

          <Field label={formType === 'branch' ? 'Tổng số hội viên quản lý' : formType === 'doi' ? 'Số đội viên' : 'Số thành viên'}>
            <input type="number" name="memberTotal" min="0" step="1" defaultValue={unitModalMode === 'edit' ? selectedUnit?.memberTotal : undefined} />
          </Field>
          {formType !== 'branch' && <Field label="Ngày thành lập">
            <input type="date" name="foundedOn" max={localDay()} defaultValue={unitModalMode === 'edit' ? selectedUnit?.foundedOn : undefined} />
          </Field>}
          {unitModalMode === 'create' && (
            <div className="bg-[var(--background)] border border-slate-200 p-3 text-xs space-y-1">
              <div>
                <strong>Tên đơn vị dự kiến:</strong>{' '}
                {formType === 'branch' ? `Chi hội ${generatedBranch.code}` : clubName || '—'}
              </div>
              <div>
                <strong>Mã cơ sở tự sinh:</strong>{' '}
                <code className="eiu-serif-code">{formType === 'branch' ? generatedBranch.code : clubCode || '—'}</code>
              </div>
              <div><strong>Tên đăng nhập tự động:</strong>{' '}<code className="eiu-serif-code">{previewUsername}</code>
              </div>
            </div>
          )}

          <Field label={unitModalMode === 'create' ? 'Mật khẩu khởi tạo (tối thiểu 8 ký tự)' : 'Đặt mật khẩu mới (để trống nếu giữ nguyên)'}>
            <input
              type="password" name="password"
              value={unitPassword}
              onChange={(e) => setUnitPassword(e.target.value)}
              minLength={8}
              required={unitModalMode === 'create'}
              placeholder="••••••••"
            />
          </Field>

          {handover && (
            <div className={styles.handoverBox} role="status">
              <strong>Bàn giao tài khoản cơ sở tại chỗ</strong>
              <span>Đơn vị: {handover.unitName}</span>
              <span>
                Tên đăng nhập: <code className="eiu-serif-code">{handover.username}</code>
              </span>
              <span className={styles.hint}>
                Bàn giao trực tiếp tên đăng nhập và mật khẩu cho đại diện đơn vị để đăng nhập tại /workspace.
              </span>
            </div>
          )}

          <div className={styles.actions}>
            <button type="submit" className={styles.primary} disabled={busy}>
              {busy ? 'Đang xử lý…' : unitModalMode === 'create' ? 'Khởi tạo đơn vị và tài khoản' : 'Lưu cập nhật'}
            </button>
            <button type="button" className={styles.secondary} data-dismiss-dialog>
              Đóng
            </button>
          </div>
        </OfficeForm>
      </Modal>

      {rosterEditor && (
        <RosterMemberForm
          state={state}
          account={account}
          unit={rosterEditor.unit}
          changes={changes}
          editingMemberId={rosterEditor.memberId}
          onClose={() => setRosterEditor(undefined)}
        />
      )}

      {/* Modal Gửi thông báo Broadcast WYSIWYG */}
      <Modal
        open={broadcastOpen}
        wide
        title="Gửi thông báo tới Cơ sở Hội"
        onClose={closeBroadcast}
      >
        <OfficeForm className={styles.form} onSubmit={sendBroadcast} check={() => {
          setBroadcastChecked(true);
          return Boolean(broadcastText && broadcastTargets.length);
        }}>
          <input type="hidden" value={bcEditorMode === 'advanced' ? bcHtml : blocksToHtml(bcBlocks)} />
          <Field label="Phạm vi đơn vị nhận" support={invalidBroadcastTargets && <small className={styles.fieldError} role="alert" id="broadcast-target-error">Điều chỉnh phạm vi để có ít nhất một cơ sở Hội nhận thông báo.</small>}>
            <select
              required aria-invalid={invalidBroadcastTargets || undefined} aria-describedby={invalidBroadcastTargets ? 'broadcast-target-error' : undefined} value={bcMode}
              onChange={(e) => setBcMode(e.target.value as BroadcastAudienceMode)}
            >
              <option value="all_branches">Tất cả Chi hội</option>
              <option value="branch_cohorts">Chi hội theo Khóa</option>
              <option value="branch_faculties">Chi hội theo Khoa</option>
              <option value="all_clubs">Tất cả CLB – Đội – Nhóm</option>
              <option value="club_categories">CLB theo dạng hoạt động</option>
              <option value="custom">Chọn các cơ sở tùy chọn</option>
            </select>
          </Field>

          {bcMode === 'branch_cohorts' && (
            <div className="flex flex-wrap gap-3">
              {cohortOptions.map((c) => (
                <label key={c} className={styles.checks}>
                  <input
                    type="checkbox"
                    checked={bcCohorts.includes(c)}
                    onChange={(e) =>
                      setBcCohorts((prev) =>
                        e.target.checked ? [...prev, c] : prev.filter((x) => x !== c)
                      )
                    }
                  />
                  <span>Khóa {c}</span>
                </label>
              ))}
            </div>
          )}

          {bcMode === 'branch_faculties' && (
            <div className="flex flex-wrap gap-3">
              {FACULTIES.map((f) => (
                <label key={f.code} className={styles.checks}>
                  <input
                    type="checkbox"
                    checked={bcFaculties.includes(f.code)}
                    onChange={(e) =>
                      setBcFaculties((prev) =>
                        e.target.checked ? [...prev, f.code] : prev.filter((x) => x !== f.code)
                      )
                    }
                  />
                  <span>{f.label}</span>
                </label>
              ))}
            </div>
          )}

          {bcMode === 'club_categories' && (
            <div className="flex flex-wrap gap-3">
              {CLUB_CATEGORIES.map((c) => (
                <label key={c.code} className={styles.checks}>
                  <input
                    type="checkbox"
                    checked={bcClubCats.includes(c.code)}
                    onChange={(e) =>
                      setBcClubCats((prev) =>
                        e.target.checked ? [...prev, c.code] : prev.filter((x) => x !== c.code)
                      )
                    }
                  />
                  <span>{c.label}</span>
                </label>
              ))}
            </div>
          )}

          {bcMode === 'custom' && (
            <div className="max-h-40 overflow-y-auto border border-slate-200 p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {state.units.filter((unit) => !unit.archived).map((u) => (
                <label key={u.id} className={styles.checks}>
                  <input
                    type="checkbox"
                    checked={bcCustomIds.includes(u.id)}
                    onChange={(e) =>
                      setBcCustomIds((prev) =>
                        e.target.checked ? [...prev, u.id] : prev.filter((x) => x !== u.id)
                      )
                    }
                  />
                  <span className="text-xs">{u.name}</span>
                </label>
              ))}
            </div>
          )}

          <p className={styles.hint}>
            Số cơ sở Hội sẽ nhận thông báo: <strong className="eiu-serif-number">{broadcastTargets.length}</strong> đơn vị
          </p>

          <div className={styles.formGrid}>
            <Field label="Tiêu đề thông báo">
              <input
                value={bcTitle}
                onChange={(e) => setBcTitle(e.target.value)}
                placeholder="Nhập tiêu đề thông báo…"
                required
              />
            </Field>
            <Field label="Mức độ ưu tiên">
              <select
                value={bcPriority}
                onChange={(e) => setBcPriority(e.target.value as NotificationPriority)}
              >
                <option value="critical">Đặc biệt Quan trọng</option>
                <option value="important">Quan trọng</option>
                <option value="attention">Cần chú ý</option>
                <option value="info">Thông báo</option>
              </select>
            </Field>
          </div>

          <div className={`${styles.field} ${invalidBroadcastContent ? styles.fieldGroupError : ''}`} role="group"
            aria-labelledby="broadcast-content-label" aria-describedby={invalidBroadcastContent ? 'broadcast-content-error' : undefined}>
            <span id="broadcast-content-label">Nội dung thông báo<RequiredMark /></span>
            <WysiwygModuleEditor
              blocks={bcBlocks}
              onBlocksChange={setBcBlocks}
              html={bcHtml}
              onHtmlChange={setBcHtml}
              mode={bcEditorMode}
              onModeChange={setBcEditorMode}
              onUploadingChange={setBcUploading}
            />
            {invalidBroadcastContent && <small className={styles.fieldError} role="alert" id="broadcast-content-error">Nhập nội dung thông báo.</small>}
          </div>

          <div className={styles.dialogActions}>
            <button type="submit" className={styles.primary} disabled={bcUploading}>
              Phát thông báo
            </button>
            <button type="button" className={styles.secondary} data-tone="danger" data-dismiss-dialog>
              Hủy
            </button>
          </div>
        </OfficeForm>
      </Modal>
    </div>
  );
}
