'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FACULTY_METADATA } from '@/data/mock-data';
import { MEMBER_COHORTS, MEMBER_FACULTIES } from '@/lib/operations/model';
import { previewEnabled, registerMember } from '@/lib/operations/store';
import { AuthFrame, Field, styles, textField, useChange } from './ui';

export function MemberRegistration() {
  const router = useRouter();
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
      router.replace('/dang-nhap?da-dang-ky=1');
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
              <select name="cohort" aria-label="Khóa" defaultValue="" required>
                <option value="" disabled>Chọn khóa</option>
                {MEMBER_COHORTS.map((cohort) => <option key={cohort} value={cohort}>Khóa {cohort}</option>)}
              </select>
            </Field>
            <Field label="Khoa">
              <select name="faculty" aria-label="Khoa" defaultValue="" required>
                <option value="" disabled>Chọn khoa</option>
                {MEMBER_FACULTIES.map((code) => <option key={code} value={code}>{FACULTY_METADATA[code].nameVi}</option>)}
              </select>
            </Field>
          </div>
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
          <button className={styles.primary} disabled={saving}>{saving ? 'Đang đăng ký…' : 'Đăng ký'}</button>
        </form>
      ) : <p>Bản mẫu hiện chưa được mở trên môi trường này.</p>}
      <p className={styles.authFootnote}>Đã có tài khoản? <Link href="/dang-nhap">Đăng nhập</Link></p>
    </AuthFrame>
  );
}
