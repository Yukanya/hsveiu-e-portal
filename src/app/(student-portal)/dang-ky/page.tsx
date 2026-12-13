import { Suspense } from 'react';
import { MemberRegistration } from '@/components/operations/member-registration';

export default function RegisterPage() {
  return <Suspense fallback={<main id="main-content">Đang mở đăng ký…</main>}><MemberRegistration /></Suspense>;
}
