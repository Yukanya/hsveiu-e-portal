'use client';

import React, {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { STAFF_MEMBERS } from '@/data/mock-data';
import {
  emitStorageSync,
  ROLE_SESSION_KEY,
  RoleSessionRecord,
  subscribeStorageSync,
} from '@/lib/portal-storage';
import type { PositionAssignment, StaffMember } from '@/types';

// Bật chế độ chuyển đổi nhanh 10 tài khoản mẫu khi chạy phát triển hoặc bật cờ môi trường rõ ràng
export const IS_DEMO_PERSONA_ENABLED =
  process.env.NODE_ENV !== 'production' ||
  process.env.NEXT_PUBLIC_ENABLE_DEMO_PERSONA === 'true';

// Tài khoản Sinh viên mẫu (Cấp 1) phục vụ kiểm thử đóng vai đủ 6 cấp độ
export const DEMO_STUDENT_PROFILE: StaffMember = {
  id: 'student-demo',
  orderNumber: 99,
  fullName: 'Nguyễn Minh Khôi',
  studentId: '2531200188',
  email: 'khoi.nguyenminh.cit25@eiu.edu.vn',
  phone: '0901234567',
  gender: 'Nam',
  dateOfBirth: '12/05/2007',
  hometown: 'Bình Dương / TP. Hồ Chí Minh',
  academicYearText: 'Sinh viên năm 2',
  majorName: 'Kỹ thuật phần mềm',
  facultyCode: 'CIT',
  cohortYear: 25,
  youthUnionTitle: 'Đoàn viên',
  bchRole: 'Không',
  isBtkMember: false,
  bktRole: 'Không',
  internalDeptRole: 'Hội viên Sinh viên',
  internalDeptCode: 'NONE',
  grassrootsRole: 'Hội viên Chi hội 25CNTT01',
  grassrootsUnitCode: '25CNTT01',
  positions: [
    {
      id: 'pos-student-1',
      unitCode: '25CNTT01',
      unitName: 'Chi hội 25CNTT01 (Khoa CNTT)',
      unitType: 'branch',
      positionTitle: 'Hội viên / Sinh viên EIU',
      divisionName: 'Khóa 2025 - Khoa Công nghệ Thông tin',
      roleInUnit: 'student',
      roleLevel: 1,
      isPrimary: true,
    },
  ],
};

// Danh sách các tài khoản tiêu biểu đại diện cho các cấp độ và mảng kiêm nhiệm
export const DEMO_PERSONAS: StaffMember[] = [
  STAFF_MEMBERS[0],
  STAFF_MEMBERS[1],
  STAFF_MEMBERS[2],
  STAFF_MEMBERS[3],
  STAFF_MEMBERS[5],
  STAFF_MEMBERS[7],
  STAFF_MEMBERS[4],
  STAFF_MEMBERS[16],
  STAFF_MEMBERS[19],
  DEMO_STUDENT_PROFILE,
];

function getRoleSessionSnapshot(): string {
  try {
    return window.localStorage.getItem(ROLE_SESSION_KEY) || '';
  } catch {
    return '';
  }
}

function getServerRoleSessionSnapshot(): string {
  return '';
}

function getDefaultFallbackPersona(): StaffMember {
  return IS_DEMO_PERSONA_ENABLED ? DEMO_PERSONAS[0] : DEMO_STUDENT_PROFILE;
}

function resolveSessionPersona(sessionRaw: string): {
  currentPersona: StaffMember;
  activePosition: PositionAssignment;
} {
  const fallback = getDefaultFallbackPersona();
  if (!IS_DEMO_PERSONA_ENABLED || !sessionRaw) {
    return {
      currentPersona: fallback,
      activePosition: fallback.positions[0],
    };
  }
  try {
    const parsed = JSON.parse(sessionRaw) as Partial<RoleSessionRecord>;
    const foundPersona =
      DEMO_PERSONAS.find((p) => p.id === parsed.personaId) ||
      STAFF_MEMBERS.find((p) => p.id === parsed.personaId) ||
      fallback;
    const foundPos =
      foundPersona.positions.find((pos) => pos.id === parsed.positionId) ||
      foundPersona.positions[0];
    return { currentPersona: foundPersona, activePosition: foundPos };
  } catch {
    return {
      currentPersona: fallback,
      activePosition: fallback.positions[0],
    };
  }
}

interface RoleActionsContextValue {
  setPersonaById: (personaId: string) => void;
  setActivePositionById: (positionId: string) => void;
  allPersonas: StaffMember[];
  isDemoPersonaEnabled: boolean;
}

interface RoleContextValue extends RoleActionsContextValue {
  currentPersona: StaffMember;
  activePosition: PositionAssignment;
}

const RoleContext = createContext<RoleActionsContextValue | undefined>(undefined);

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const value = useMemo<RoleActionsContextValue>(() => {
    const setPersonaById = (personaId: string) => {
      if (!IS_DEMO_PERSONA_ENABLED) return;
      const found =
        DEMO_PERSONAS.find((p) => p.id === personaId) ||
        STAFF_MEMBERS.find((p) => p.id === personaId) ||
        DEMO_PERSONAS[0];
      const nextSession: RoleSessionRecord = {
        personaId: found.id,
        positionId: found.positions[0].id,
      };
      try {
        window.localStorage.setItem(ROLE_SESSION_KEY, JSON.stringify(nextSession));
        emitStorageSync();
      } catch {
        // Bỏ qua lỗi quota storage
      }
    };

    const setActivePositionById = (positionId: string) => {
      const { currentPersona } = resolveSessionPersona(getRoleSessionSnapshot());
      const pos = currentPersona.positions.find((p) => p.id === positionId);
      if (!pos) return;
      const nextSession: RoleSessionRecord = {
        personaId: currentPersona.id,
        positionId: pos.id,
      };
      try {
        window.localStorage.setItem(ROLE_SESSION_KEY, JSON.stringify(nextSession));
        emitStorageSync();
      } catch {
        // Bỏ qua lỗi quota storage
      }
    };

    return {
      setPersonaById,
      setActivePositionById,
      allPersonas: DEMO_PERSONAS,
      isDemoPersonaEnabled: IS_DEMO_PERSONA_ENABLED,
    };
  }, []);

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole(): RoleContextValue {
  const context = useContext(RoleContext);
  if (!context) {
    throw new Error('useRole must be used within a RoleProvider');
  }

  const sessionRaw = useSyncExternalStore(
    subscribeStorageSync,
    getRoleSessionSnapshot,
    getServerRoleSessionSnapshot
  );

  const { currentPersona, activePosition } = useMemo(
    () => resolveSessionPersona(sessionRaw),
    [sessionRaw]
  );

  return {
    currentPersona,
    activePosition,
    setPersonaById: context.setPersonaById,
    setActivePositionById: context.setActivePositionById,
    allPersonas: context.allPersonas,
    isDemoPersonaEnabled: context.isDemoPersonaEnabled,
  };
}
