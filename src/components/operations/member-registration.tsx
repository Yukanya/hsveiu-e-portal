'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FACULTY_METADATA } from '@/data/mock-data';
import { MEMBER_FACULTIES } from '@/lib/operations/model';
import { cohorts, registrationBranch } from '@/lib/operations/membership';
import { previewEnabled, registerMember, useOperations } from '@/lib/operations/store';
import { AuthFrame, Field, styles, textField, useChange } from './ui';

export function MemberRegistration() {
  const router = useRouter();
  const next = useSearchParams().get('next');
  const login = next ? '/dang-nhap?next=' + encodeURIComponent(next) : '/dang-nhap';
  const state = useOperations();
  const [cohort, setCohort] = useState(0);
  const [faculty, setFaculty] = useState('');
  const branch = cohort && faculty ? registrationBranch(state, {
    cohort, faculty: MEMBER_FACULTIES.find(code => code === faculty), email: '',
  }) : undefined;
  const [saving, setSaving] = useState(false);
  const { run, feedback } = useChange();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSaving(true);
    const saved = await run(() => registerMember({
      name: textField(data, 'name'),
      studentId: textField(data, 'studentId'),
      email: textField(data, 'email'),
      cohort: Number(textField(data, 'cohort')),
      faculty: textField(data, 'faculty'),
      contact: textField(data, 'contact'),
      password: String(data.get('password') ?? ''),
      confirmation: String(data.get('confirmation') ?? ''),
    }), '');
    setSaving(false);
    if (saved) {
      form.reset();
      router.replace(login + (next ? '&' : '?') + 'da-dang-ky=1');
    }
  }

  return (
    <AuthFrame title={<>Đăng ký<br />{' '}Hồ sơ Hội viên EIU</>}>
      {previewEnabled ? (
        <form className={`${styles.form} ${styles.registrationForm}`} onSubmit={submit}>
          <Field label="Email EIU">
            <input name="email" type="email" autoComplete="email" placeholder="Ví dụ: a.nguyen.bbs21@eiu.edu.vn"
              pattern={String.raw`[^@\s]+@[Ee][Ii][Uu]\.[Ee][Dd][Uu]\.[Vv][Nn]`}
              title="Sử dụng địa chỉ email @eiu.edu.vn" required />
          </Field>
          <div className={styles.formGrid}>
            <Field label="Họ và tên">
              <input name="name" autoComplete="name" required />
            </Field>
            <Field label="MSSV" support={<small className={styles.hint}>10 chữ số.</small>}>
              <input name="studentId" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} required />
            </Field>
          </div>
          <div className={styles.formGrid}>
            <Field label="Khóa">
              <select name="cohort" onChange={e => setCohort(Number(e.target.value))} aria-label="Khóa" defaultValue="" required>
                <option value="" disabled>Chọn khóa</option>
                {cohorts(state).map((cohort) => <option key={cohort} value={cohort}>Khóa {cohort}</option>)}
              </select>
            </Field>
            <Field label="Khoa">
              <select name="faculty" onChange={e => setFaculty(e.target.value)} aria-label="Khoa" defaultValue="" required>
                <option value="" disabled>Chọn khoa</option>
                {MEMBER_FACULTIES.map((code) => <option key={code} value={code}>{FACULTY_METADATA[code].nameVi}</option>)}
              </select>
            </Field>
          </div>
          {Boolean(cohort && faculty) && (
            <p role="status" className={styles.hint}>{branch
              ? 'Hồ sơ sẽ được gửi đến ' + branch.name + ' để tiếp nhận.'
              : 'Chưa có Chi hội số 01 đang tiếp nhận cho khoa và khóa này. Vui lòng liên hệ Ban Tổ chức và Xây dựng Hội.'}</p>
          )}
          <Field label="Số điện thoại">
            <input name="contact" type="tel" autoComplete="tel" maxLength={20} required />
          </Field>
          <div className={styles.formGrid}>
            <Field label="Mật khẩu" support={<small className={styles.hint}>Tối thiểu 8 ký tự.</small>}>
              <input name="password" type="password" autoComplete="new-password" minLength={8} required />
            </Field>
            <Field label="Nhập lại mật khẩu">
              <input name="confirmation" type="password" autoComplete="new-password" minLength={8} required />
            </Field>
          </div>
          {feedback}
          <button className={styles.primary} disabled={saving || Boolean(cohort && faculty && !branch)}>{saving ? 'Đang đăng ký…' : 'Đăng ký'}</button>
        </form>
      ) : <p>Bản mẫu hiện chưa được mở trên môi trường này.</p>}
      <p className={styles.authFootnote}>Đã có tài khoản? <Link href={login}>Đăng nhập</Link></p>
    </AuthFrame>
  );
}
