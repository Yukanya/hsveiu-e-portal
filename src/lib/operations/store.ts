'use client';

import { preserveIssuedCertificates } from '@/lib/operations/certificates';
import { FieldErrors } from '@/lib/operations/field-errors';
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { INITIAL_STATE, PREVIEW_PASSWORD } from './fixtures';
import { AREAS, MEMBER_COHORTS, MEMBER_FACULTIES } from './model';
import type { Account, Member, OperationsState } from './model';

const DATA_KEY = 'hsv-eiu-review-data-v1';
const OFFICE_SESSION = 'hsv-eiu-review-office';
const MEMBER_SESSION = 'hsv-eiu-review-member';
const MEMBER_RESET = 'hsv-eiu-review-member-reset';
const READ_NOTIFS_KEY = 'hsv-eiu-review-read-notifs';
const CHANGE = 'hsv-eiu-review-change';
const EIU_EMAIL = /^[^@\s]+@eiu\.edu\.vn$/;
const MEMBER_RESET_MINUTES = 15;
export const previewEnabled =
  process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_EIU_REVIEW === '1';

function subscribe(callback: () => void) {
  window.addEventListener(CHANGE, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(CHANGE, callback);
    window.removeEventListener('storage', callback);
  };
}

function dataSnapshot() {
  if (typeof window === 'undefined' || !previewEnabled) return '';
  try {
    return window.localStorage.getItem(DATA_KEY) || '';
  } catch {
    return '';
  }
}

const empty = () => '';

function parseState(raw: string): OperationsState {
  if (!raw) return INITIAL_STATE;
  try {
    const state: OperationsState = { ...INITIAL_STATE, ...JSON.parse(raw) };
    const units = state.units.map((unit) => {
      if (unit.id === 'doi-cong-tac-vien-xung-kich') {
        return { ...unit, unitSubType: 'doi' as const, name: unit.name.replace(/ \(Đội CTVXK\)$/, '') };
      }
      if (unit.id === 'clb-the-thao-firelions' && unit.name === 'CLB Thể thao FireLions (Basketball)') {
        return { ...unit, name: 'CLB Thể thao FireLions' };
      }
      return unit;
    });
    const teamIds = new Set(units.filter((unit) => unit.unitSubType === 'doi').map((unit) => unit.id));
    return preserveIssuedCertificates({
      ...state,
      units,
      memberships: state.memberships.map((row) => teamIds.has(row.unitId) && row.role === 'Thành viên'
        ? { ...row, role: 'Đội viên' }
        : row),
      accounts: state.accounts.map((account) => account.id === 'tg_tgpt' || account.id === 'pt_tgpt'
        ? { ...account, name: AREAS[account.id] }
        : account),
    });
  } catch {
    return INITIAL_STATE;
  }
}

export function useOperations() {
  const raw = useSyncExternalStore(subscribe, dataSnapshot, empty);
  return useMemo(() => parseState(raw), [raw]);
}

export function changeOperations(change: (state: OperationsState) => OperationsState) {
  if (!previewEnabled) throw new Error('Bản mẫu đang tắt.');
  const state = parseState(dataSnapshot());
  const updated = change(state);
  if (updated === state) return state;
  try {
    window.localStorage.setItem(DATA_KEY, JSON.stringify(updated));
  } catch (error) {
    if (error instanceof DOMException && error.name === 'QuotaExceededError') {
      throw new Error('Trình duyệt đã hết dung lượng lưu bản mẫu. Giảm dung lượng hoặc số tệp rồi thử lại.');
    }
    throw error;
  }
  window.dispatchEvent(new Event(CHANGE));
  return updated;
}

function sessionValue(key: string) {
  if (typeof window === 'undefined' || !previewEnabled) return '';
  try {
    return window.sessionStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

const getOffice = () => sessionValue(OFFICE_SESSION);
const getMember = () => sessionValue(MEMBER_SESSION);

export function useOfficeAccount(): Account | undefined {
  const id = useSyncExternalStore(subscribe, getOffice, empty);
  const { accounts, units } = useOperations();
  return accounts.find((account) => account.id === id
    && (!account.unitId || units.some((unit) => unit.id === account.unitId && !unit.archived)));
}

export function useMember(): Member | undefined {
  const id = useSyncExternalStore(subscribe, getMember, empty);
  const { members } = useOperations();
  return members.find((member) => member.id === id);
}

function setSession(key: string, value?: string) {
  if (!previewEnabled) throw new Error('Bản mẫu đang tắt.');
  if (value) window.sessionStorage.setItem(key, value);
  else window.sessionStorage.removeItem(key);
  window.dispatchEvent(new Event(CHANGE));
}

export async function previewPassword(password: string, salt = crypto.randomUUID()) {
  const raw = new TextEncoder().encode(`${salt}:${password}`);
  const hash = await crypto.subtle.digest('SHA-256', raw);
  const digest = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
  return { salt, digest };
}

export async function signInOffice(username: string, password: string) {
  const error = 'Email hoặc Password không đúng';
  if (!username.trim() || !password) throw new FieldErrors({
    ...(!username.trim() && { username: error }),
    ...(!password && { password: error }),
  });
  const state = parseState(dataSnapshot());
  const account = state.accounts.find((entry) => entry.id === username.trim().toLowerCase()
    && (!entry.unitId || state.units.some((unit) => unit.id === entry.unitId && !unit.archived)));
  const valid = account?.password
    ? (await previewPassword(password, account.password.salt)).digest === account.password.digest
    : password === PREVIEW_PASSWORD;
  if (!account || !valid) throw new FieldErrors({ username: error, password: error });
  setSession(OFFICE_SESSION, account.id);
}

async function memberPassword(password: string, salt = crypto.randomUUID()) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: encoder.encode(salt), iterations: 600_000, hash: 'SHA-256' }, key, 256,
  );
  const digest = Array.from(new Uint8Array(bits), (byte) => byte.toString(16).padStart(2, '0')).join('');
  return { salt, digest };
}

type MemberRegistration = {
  name: string;
  studentId: string;
  email: string;
  contact: string;
  cohort: number;
  faculty: string;
  password: string;
  confirmation: string;
};

function validateMemberPassword(password: string, confirmation: string) {
  if (password.length < 8) throw new Error('Mật khẩu phải có ít nhất 8 ký tự.');
  if (password !== confirmation) throw new Error('Mật khẩu nhập lại chưa khớp.');
}

export async function registerMember(input: MemberRegistration) {
  if (!previewEnabled) throw new Error('Bản mẫu đang tắt.');
  const email = input.email.trim().toLowerCase();
  const { name, studentId, contact, cohort } = input;
  const faculty = MEMBER_FACULTIES.find((code) => code === input.faculty);
  if (!EIU_EMAIL.test(email)) throw new Error('Sử dụng địa chỉ email @eiu.edu.vn.');
  if (!name.trim() || !contact.trim()) throw new Error('Nhập họ và tên và số điện thoại.');
  if (!/^\d{10}$/.test(studentId)) throw new Error('MSSV phải gồm 10 chữ số.');
  if (!MEMBER_COHORTS.includes(cohort) || !faculty) throw new Error('Chọn khóa và khoa.');
  validateMemberPassword(input.password, input.confirmation);
  const password = await memberPassword(input.password);
  changeOperations((state) => {
    if (state.members.some((member) => member.email.toLowerCase() === email)) {
      throw new Error('Email EIU đã có hồ sơ Hội viên.');
    }
    if (state.members.some((member) => member.studentId === studentId)) {
      throw new Error('MSSV đã có hồ sơ Hội viên.');
    }
    const member: Member = { id: crypto.randomUUID(), name: name.trim(), studentId, email, contact: contact.trim(), faculty, cohort, password };
    return { ...state, members: [...state.members, member] };
  });
}

type MemberReset = { token: string; email: string; memberId: string | null; expiresAt: number };

export function requestMemberPasswordReset(address: string) {
  if (!previewEnabled) throw new Error('Bản mẫu đang tắt.');
  const email = address.trim().toLowerCase();
  if (!EIU_EMAIL.test(email)) throw new Error('Sử dụng địa chỉ email @eiu.edu.vn.');
  const member = parseState(dataSnapshot()).members.find((entry) => entry.email === email);
  const reset: MemberReset = {
    token: crypto.randomUUID(),
    email,
    memberId: member?.id ?? null,
    expiresAt: Date.now() + MEMBER_RESET_MINUTES * 60_000,
  };
  window.sessionStorage.setItem(MEMBER_RESET, JSON.stringify(reset));
  return { token: reset.token, email, validMinutes: MEMBER_RESET_MINUTES };
}

export async function resetMemberPassword(token: string, password: string, confirmation: string) {
  if (!previewEnabled) throw new Error('Bản mẫu đang tắt.');
  validateMemberPassword(password, confirmation);
  const invalid = 'Liên kết đặt lại mật khẩu không còn hiệu lực. Hãy yêu cầu lại bằng email EIU đã đăng ký.';
  function activeReset(): MemberReset {
    const reset = JSON.parse(window.sessionStorage.getItem(MEMBER_RESET) ?? 'null') as MemberReset | null;
    if (!reset || reset.token !== token || !reset.memberId || Date.now() >= reset.expiresAt) throw new Error(invalid);
    return reset;
  }
  activeReset();
  const credentials = await memberPassword(password);
  changeOperations((state) => {
    const reset = activeReset();
    const member = state.members.find((entry) => entry.id === reset.memberId && entry.email === reset.email);
    if (!member) throw new Error(invalid);
    return {
      ...state,
      members: state.members.map((entry) => entry.id === member.id ? { ...entry, password: credentials } : entry),
    };
  });
  window.sessionStorage.removeItem(MEMBER_RESET);
}

export async function signInMember(email: string, password: string) {
  const normalized = email.trim().toLowerCase();
  if (!EIU_EMAIL.test(normalized)) throw new Error('Sử dụng địa chỉ email @eiu.edu.vn.');
  const member = parseState(dataSnapshot()).members.find((entry) => entry.email === normalized);
  if (!member) throw new Error('Email EIU hoặc mật khẩu chưa đúng.');
  const valid = member.password
    ? (await memberPassword(password, member.password.salt)).digest === member.password.digest
    : password === PREVIEW_PASSWORD;
  if (!valid) throw new Error('Email EIU hoặc mật khẩu chưa đúng.');
  setSession(MEMBER_SESSION, member.id);
}

export const signOutOffice = () => setSession(OFFICE_SESSION);
export const signOutMember = () => setSession(MEMBER_SESSION);

export function usePreviewEntry() {
  return useSyncExternalStore(
    subscribe,
    () => previewEnabled,
    () => false
  );
}

const getReadNotifsRaw = () => sessionValue(READ_NOTIFS_KEY);

function parseReadNotifs(raw: string): Record<string, string[]> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string[]>) : {};
  } catch {
    return {};
  }
}

export function useReadNotificationIds(accountId: string): Set<string> {
  const raw = useSyncExternalStore(subscribe, getReadNotifsRaw, empty);
  return useMemo(() => {
    const map = parseReadNotifs(raw);
    return new Set(map[accountId] || []);
  }, [raw, accountId]);
}

export function markNotificationsRead(accountId: string, ids: string[]) {
  if (!previewEnabled || !accountId || !ids.length) return;
  const map = parseReadNotifs(getReadNotifsRaw());
  const next = Array.from(new Set([...(map[accountId] || []), ...ids]));
  setSession(READ_NOTIFS_KEY, JSON.stringify({ ...map, [accountId]: next }));
}


let pendingNotification: { accountId: string; id: string; href: string } | undefined;

export function readNotificationOnNavigation(accountId: string, id: string, href: string) {
  pendingNotification = { accountId, id, href };
}

export function useNotificationOpened(href?: string) {
  useEffect(() => {
    const notice = pendingNotification;
    if (!href || notice?.href !== href) return;
    pendingNotification = undefined;
    if (getOffice() === notice.accountId) markNotificationsRead(notice.accountId, [notice.id]);
  }, [href]);
}
