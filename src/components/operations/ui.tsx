'use client';

import type { ComponentProps, FormEvent, ReactNode, RefObject } from 'react';
import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ChevronRight,
  CircleHelp,
  LogOut,
  X,
} from 'lucide-react';
import { attachmentList, dayLabel, STATUS_LABELS } from '@/lib/operations/model';
import type { Attachment, HistoryEntry, OperationsState } from '@/lib/operations/model';
import { PREVIEW_PASSWORD } from '@/lib/operations/fixtures';
import {
  saveOperationsChange,
  previewEnabled,
  requestMemberPasswordReset,
  resetMemberPassword,
  signInMember,
  signInOffice,
  useOperations,
} from '@/lib/operations/store';
import { UploadLink } from '@/components/shared/operation-upload';
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB, releaseUploads, storeUploads } from '@/lib/operations/uploads';
import { FieldErrors } from '@/lib/operations/field-errors';
import { isFormControl, reportFieldErrors, RESPONSE_REQUIRED_MESSAGE, validateRequiredText, validationMessage } from './form-validation';
import styles from './operations.module.css';

export { styles };

export const textField = (data: FormData, key: string) => String(data.get(key) || '').trim();

const OfficePointer = createContext<RefObject<MouseEvent | null> | null>(null);

export function OfficeApp({ children }: { children: ReactNode }) {
  const click = useRef<MouseEvent | null>(null);
  return (
    <OfficePointer value={click}>
      <div className={styles.app}
        onKeyDownCapture={() => { click.current = null; }}
        onClickCapture={({ detail, nativeEvent, target }) => {
          click.current = detail > 0 && target instanceof Element && target.closest('button') ? nativeEvent : null;
          // Include native form submission in this click, but never carry it to a later action.
          if (click.current) window.setTimeout(() => {
            if (click.current === nativeEvent) click.current = null;
          }, 0);
        }}>
        {children}
      </div>
    </OfficePointer>
  );
}

export function useChange() {
  const click = useContext(OfficePointer);
  const status = useRef<HTMLParagraphElement>(null);
  const revision = useRef(0);
  const [message, setMessage] = useState<{ text: string; pointer: boolean; id: number }>();
  const [error, setError] = useState('');
  // Only the status present at completion gets motion. Remounting old feedback stays static.
  useLayoutEffect(() => {
    if (message?.pointer && status.current) status.current.dataset.motion = 'pointer';
  }, [message]);
  function clearFeedback() {
    revision.current++;
    setMessage(undefined);
    setError('');
  }
  function run(work: (uploaded: string[]) => unknown, success = 'Đã lưu thay đổi.', form?: HTMLFormElement) {
    clearFeedback();
    const id = revision.current;
    const pointer = Boolean(click?.current);
    const uploaded: string[] = [];
    return Promise.resolve()
      .then(() => work(uploaded))
      .finally(() => releaseUploads(uploaded))
      .then(() => {
        if (!click || id === revision.current) setMessage({ text: success, pointer, id });
        return true;
      })
      .catch((cause: unknown) => {
        if (click && id !== revision.current) return false;
        if (form && cause instanceof FieldErrors && reportFieldErrors(form, cause.fields)) return false;
        setError(cause instanceof Error ? cause.message : 'Thao tác chưa hoàn tất. Vui lòng thử lại.');
        return false;
      });
  }
  function edit(change: (state: OperationsState) => OperationsState, success?: string, form?: HTMLFormElement) {
    return run(() => saveOperationsChange(change), success, form);
  }
  const feedback = <Feedback key={click ? message?.id : undefined} status={status} message={message?.text} error={error} />;
  return { run, edit, feedback, clearFeedback };
}

export function Feedback({ message, error, status }: {
  message?: string;
  error?: string;
  status?: RefObject<HTMLParagraphElement | null>;
}) {
  return (
    <>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {message && (
        <p ref={status} role="status" className={styles.success}>
          {message}
        </p>
      )}
    </>
  );
}

export function OfficeForm({ onSubmit, check, ...props }: ComponentProps<'form'> & { check?: () => boolean }) {
  return <form {...props} noValidate data-office-form onSubmit={(event) => {
    const groupsValid = check?.() ?? true;
    const fieldsValid = validateRequiredText(event.currentTarget);
    if (!groupsValid || !fieldsValid) event.preventDefault();
    else onSubmit?.(event);
  }} />;
}

export function RequiredMark() {
  return <span aria-hidden="true" className={styles.requiredMark} />;
}

export function ResponseFields() {
  const errorId = useId();
  const [invalid, setInvalid] = useState(false);
  return (
    <fieldset data-response-required className={`${styles.field} ${invalid ? styles.fieldGroupError : ''}`}
      aria-describedby={errorId}
      onChange={() => setInvalid(false)}
      onInvalid={(event) => {
        if (!(event.target instanceof HTMLTextAreaElement) || event.target.validationMessage !== RESPONSE_REQUIRED_MESSAGE) return;
        event.preventDefault();
        setInvalid(true);
        if (!event.target.form?.querySelector('input:invalid, select:invalid')) event.target.focus();
      }}>
      <legend>Nội dung bổ sung hoặc tệp đính kèm<RequiredMark /></legend>
      {!invalid && <p id={errorId} className={styles.hint}>{RESPONSE_REQUIRED_MESSAGE}</p>}
      <Field label="Nội dung bổ sung"><textarea name="note" rows={5} data-response-note aria-invalid={invalid || undefined} aria-describedby={errorId} /></Field>
      <AttachmentField />
      {invalid && <p id={errorId} className={styles.fieldError} role="alert">{RESPONSE_REQUIRED_MESSAGE}</p>}
    </fieldset>
  );
}

export function Field({ label, children, support, instruction, required = false }: {
  label: string;
  children: ReactNode;
  support?: ReactNode;
  instruction?: ReactNode;
  required?: boolean;
}) {
  const errorId = useId();
  const [error, setError] = useState('');
  const invalidControl = useRef<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(null);

  function clearError() {
    const input = invalidControl.current;
    if (input) {
      const remaining = (input.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => id && id !== errorId);
      if (remaining.length) input.setAttribute('aria-describedby', remaining.join(' '));
      else input.removeAttribute('aria-describedby');
      if (input.dataset.officeInvalid === 'true') input.removeAttribute('aria-invalid');
      delete input.dataset.officeInvalid;
      invalidControl.current = null;
      setError('');
    }
  }

  return (
    <div className={styles.fieldDetails}>
      <label className={styles.field} data-required={required || undefined}
        onInvalid={(event) => {
          const field = event.target;
          if (!isFormControl(field) || !field.form?.hasAttribute('data-office-form')) return;
          if (field.hasAttribute('data-response-note') && field.validationMessage === RESPONSE_REQUIRED_MESSAGE) return;
          event.preventDefault();
          invalidControl.current = field;
          const refs = new Set((field.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean));
          refs.add(errorId);
          field.setAttribute('aria-describedby', [...refs].join(' '));
          if (!field.hasAttribute('aria-invalid')) field.dataset.officeInvalid = 'true';
          field.setAttribute('aria-invalid', 'true');
          setError(validationMessage(field));
          if (Array.from(field.form.elements).find((control) => isFormControl(control) && control.willValidate && !control.validity.valid) === field) {
            field.focus();
          }
        }}
        onChange={clearError}>
        <span>{label}<span className={styles.fieldRequired}><RequiredMark /></span></span>
        {instruction}
        {children}
      </label>
      {error && <small id={errorId} className={styles.fieldError} role="alert">{error}</small>}
      {support}
    </div>
  );
}

export function Section({
  title,
  side,
  children,
  id,
  className = '',
}: {
  title: string;
  side?: ReactNode;
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <section id={id} className={`${styles.panel} ${className}`}>
      <div className={styles.panelHead}>
        <h2>{title}</h2>
        {side}
      </div>
      {children}
    </section>
  );
}

export function MobileEmptyGroups({ groups }: { groups: { label: string; reason: string }[] }) {
  if (!groups.length) return null;
  return (
    <details className={styles.mobileEmptyGroups}>
      <summary>Nhóm chưa có mục cần xem ({groups.length})</summary>
      <ul>
        {groups.map(({ label, reason }) => <li key={label}><strong>{label}</strong> · {reason}</li>)}
      </ul>
    </details>
  );
}

export function WorkCard({ title, meta, note, badge, overdue, onOpen }: {
  title: string;
  meta: string;
  note?: string;
  badge?: string;
  overdue?: boolean;
  onOpen: () => void;
}) {
  return (
    <button type="button" className={`${styles.kanbanCard} ${styles.workCard}`} onClick={onOpen} aria-haspopup="dialog">
      <span className={styles.workCardHeading}>
        <strong className={styles.kanbanCardTitle}>{title}</strong>
        {badge && <span className={styles.tagChip} data-tone={overdue ? 'overdue' : undefined}>{badge}</span>}
      </span>
      <span className={styles.kanbanCardMeta}>{meta}</span>
      {note && <span className={`${styles.kanbanCardMeta} ${styles.workCardNote}`}>{note}</span>}
    </button>
  );
}

export function dialogActionTone(action: string) {
  if (/^(Từ chối|Hủy|Xóa)/.test(action)) return 'danger';
  if (/^(Yêu cầu (?:bổ sung|lại)|Trả bổ sung)/.test(action)) return 'supplement';
  if (/^(?:Phê duyệt|Duyệt|Chấp nhận|Tiếp nhận|Xác nhận|Hoàn thành|Ghi nhận|Công bố|Trình|Chuyển thẩm định|Gửi)/.test(action)) return 'primary';
  return undefined;
}

export function orderDialogActions(actions: string[]) {
  return [
    ...actions.filter((action) => dialogActionTone(action) !== 'danger'),
    ...actions.filter((action) => dialogActionTone(action) === 'danger'),
  ];
}

export function DetailAttributes({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-1 gap-x-5 gap-y-3 border border-slate-200 bg-[var(--background)] p-3 text-sm sm:grid-cols-2 [&_dt]:font-semibold [&_dd]:break-words">{children}</dl>;
}

export function DetailHeader({ title, status, label }: { title: string; status: keyof typeof STATUS_LABELS; label?: string }) {
  return (
    <div className={styles.detailHead}>
      <h3>{title}</h3>
      <Status value={status} label={label} />
    </div>
  );
}

export function Empty({ children = 'Chưa có dữ liệu.' }: { children?: ReactNode }) {
  return <p className={styles.empty}>{children}</p>;
}

export function Status({ value, label }: { value: keyof typeof STATUS_LABELS; label?: string }) {
  return (
    <span className={styles.status} data-status={value}>
      {label ?? STATUS_LABELS[value]}
    </span>
  );
}

export function Go({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className={styles.inlineLink} href={href}>
      {children}
      <ChevronRight size={16} aria-hidden="true" />
    </Link>
  );
}

const ATTACHMENT_TYPES = '.pdf,.docx,.png,.jpg,.jpeg,.webp';

export function AttachmentField({ name = 'attachments', label = 'Tệp đính kèm', required = false }: {
  name?: string;
  label?: string;
  required?: boolean;
}) {
  const office = useContext(OfficePointer);
  const picker = useRef(false);
  const [selection, setSelection] = useState({ names: '', pointer: false, id: 0 });
  return (
    <Field label={label} support={<small className={styles.hint}>PDF, DOCX, JPG, PNG hoặc WebP. Tối đa {MAX_UPLOAD_MB} MB mỗi tệp.</small>}>
      <span className={styles.uploadControl}>
        <input name={name} type="file" aria-label={label} accept={ATTACHMENT_TYPES} required={required} multiple
          ref={(input) => {
            if (!input || !office) return;
            const cancel = () => { picker.current = false; };
            input.addEventListener('cancel', cancel);
            return () => input.removeEventListener('cancel', cancel);
          }}
          onClick={(event) => { picker.current = Boolean(office) && event.detail > 0; }}
          onChange={(event) => {
            const selected = Array.from(event.currentTarget.files ?? []);
            const error = selected.map(attachmentError).find(Boolean) ?? '';
            const pointer = picker.current && selected.length > 0 && !error;
            picker.current = false;
            const names = selected.map((file) => file.name).join(', ');
            setSelection((previous) => ({ names, pointer, id: previous.id + 1 }));
            if (event.currentTarget.form?.hasAttribute('data-office-form')) event.currentTarget.setCustomValidity(error);
          }} />
        <span className={styles.uploadButton} aria-hidden="true">Chọn tệp</span>
        <span key={selection.id} className={styles.uploadNames} aria-hidden="true"
          data-motion={selection.pointer ? 'pointer' : undefined}>
          {selection.names || 'Chưa chọn tệp'}
        </span>
      </span>
    </Field>
  );
}

const ATTACHMENT_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

function attachmentError(file: File) {
  const extension = file.name.split('.').at(-1)?.toLowerCase() ?? '';
  if (!file.size) return `“${file.name}” trống.`;
  if (!file.name.includes('.') || !Object.hasOwn(ATTACHMENT_MIME, extension)) return `“${file.name}” cần ở định dạng PDF, DOCX, JPG, PNG hoặc WebP.`;
  if (file.size > MAX_UPLOAD_BYTES) return `“${file.name}” vượt quá ${MAX_UPLOAD_MB} MB.`;
}

async function saveAttachments(files: File[], uploaded?: string[]): Promise<{ name: string; url: string }[]> {
  const blobs = files.map((file) => {
    const extension = file.name.split('.').at(-1)?.toLowerCase() ?? '';
    const error = attachmentError(file);
    if (error) throw new Error(error);
    return file.slice(0, file.size, ATTACHMENT_MIME[extension]);
  });
  try {
    const urls = await storeUploads(blobs);
    uploaded?.push(...urls);
    return files.map((file, index) => ({ name: file.name, url: urls[index] }));
  } catch (error) {
    if (error instanceof DOMException && error.name === 'QuotaExceededError') {
      throw new Error('Trình duyệt đã hết dung lượng lưu tệp. Hãy chọn tệp nhỏ hơn hoặc giải phóng dung lượng.');
    }
    throw new Error('Trình duyệt chưa lưu được tệp. Vui lòng thử lại.');
  }
}

export function readAttachments(data: FormData, uploaded: string[], name = 'attachments') {
  return saveAttachments(data.getAll(name).filter((file): file is File => file instanceof File && Boolean(file.name)), uploaded);
}

export async function readImageAttachment(file: File, uploaded?: string[]) {
  if (!/\.(png|jpe?g|webp)$/i.test(file.name) || (file.type && !/^image\/(png|jpeg|webp)$/.test(file.type))) {
    throw new Error('Chọn ảnh JPG, PNG hoặc WebP.');
  }
  const [attachment] = await saveAttachments([file], uploaded);
  return attachment;
}

export function FileLink({ file }: { file?: Attachment }) {
  if (!file) return null;
  return file.url ? (
    <p>
      <UploadLink src={file.url} fileName={file.name} className={`${styles.inlineLink} ${styles.fileLink}`}>
        {file.name}
      </UploadLink>
    </p>
  ) : (
    <p>
      {file.name} <small>(tệp mẫu)</small>
    </p>
  );
}

export function FileLinks({ files, legacy }: { files?: Attachment[]; legacy?: Attachment }) {
  return attachmentList(files, legacy).map((file, index) => <FileLink key={`${file.name}-${index}`} file={file} />);
}

export function History({ entries, expanded }: { entries: HistoryEntry[]; expanded?: boolean }) {
  const state = useOperations();
  return (
    <details className={styles.history} open={expanded || undefined}>
      <summary>
        Lịch sử xử lý <span className="eiu-serif-number">{entries.length}</span>
      </summary>
      <ol>
        {[...entries].reverse().map((entry, index) => (
          <li key={`${entry.at}-${index}`}>
            <strong>{entry.action}</strong>
            <small>
              {state.accounts.find((item) => item.id === entry.actor)?.name ??
                state.members.find((item) => item.id === entry.actor)?.name ??
                entry.actor}{' '}
              · <span className="eiu-serif-date">
                {dayLabel(entry.at)}{' '}
                {new Date(entry.at).toLocaleTimeString('vi-VN', {
                  timeZone: 'Asia/Ho_Chi_Minh',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </small>
            {entry.note && <p className={styles.longNote}>{entry.note}</p>}
            <FileLinks files={entry.attachments} />
          </li>
        ))}
      </ol>
    </details>
  );
}

function Brand({ subtitle }: { subtitle: string }) {
  return (
    <Link href="/" className={styles.brand}>
      <Image src="/images/eiu-logo-shorten-white.png" width={110} height={36} alt="EIU" />
      <span className={styles.brandDivider} aria-hidden="true" />
      <Image src="/images/hsv-logo.png" width={37} height={37} alt="Hội Sinh viên Việt Nam" />
      <span className={styles.brandText}>
        <strong>Hội Sinh viên EIU</strong>
        <small>{subtitle}</small>
      </span>
    </Link>
  );
}

const FORM_FIELDS = 'form :is(input, select, textarea)';
type ModalField = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function modalFieldValue(field: ModalField) {
  if (field instanceof HTMLInputElement && (field.type === 'checkbox' || field.type === 'radio')) {
    return field.checked;
  }
  if (field instanceof HTMLSelectElement && field.multiple) {
    return JSON.stringify(Array.from(field.selectedOptions, (option) => option.value));
  }
  return field.value;
}

type ModalProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
  guardChanges?: boolean;
};

export function Modal({ open, ...props }: ModalProps) {
  return open ? <OpenModal {...props} /> : null;
}

function OpenModal({
  title,
  onClose,
  children,
  wide = false,
  guardChanges = true,
}: Omit<ModalProps, 'open'>) {
  const office = useContext(OfficePointer);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const initialValues = useRef(new WeakMap<Element, string | boolean>());
  const [confirmExit, setConfirmExit] = useState(false);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const initial = initialValues.current;
    function rememberFields() {
      dialog?.querySelectorAll<ModalField>(FORM_FIELDS).forEach((field) => {
        if (!initial.has(field)) initial.set(field, modalFieldValue(field));
      });
    }
    rememberFields();
    const observer = new MutationObserver(rememberFields);
    observer.observe(dialog, { childList: true, subtree: true });
    const opener = document.activeElement;
    // Keyboard, history, and direct links open at their final position.
    if (office && !office.current) dialog.dataset.motion = 'instant';
    dialog.showModal();
    return () => {
      observer.disconnect();
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected && opener !== document.body) {
        opener.focus();
      }
      if (document.activeElement === document.body) {
        document.querySelector<HTMLElement>('#main-content[tabindex]')?.focus();
      }
    };
  }, [office]);

  function requestClose() {
    const initial = initialValues.current;
    const fields = dialogRef.current?.querySelectorAll<ModalField>(FORM_FIELDS) ?? [];
    if (guardChanges && Array.from(fields).some((field) => initial.has(field) && initial.get(field) !== modalFieldValue(field))) {
      setConfirmExit(true);
    } else {
      onClose();
    }
  }

  return (<>
    <dialog
      ref={dialogRef}
      aria-label={title}
      className={`${styles.modalBackdrop} portal-modal-scrim`}
      onCancel={(event) => {
        // A native file picker also dispatches cancel on its input.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget ||
          (event.target instanceof Element && event.target.closest('[data-dismiss-dialog]'))) requestClose();
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return;
        const dialog = event.currentTarget;
        const controls = [...dialog.querySelectorAll<HTMLElement>(
          'button, a[href], input:not([type="hidden"]), select, textarea, summary, [tabindex], [contenteditable="true"]'
        )].filter((node) => !node.matches(':disabled, [tabindex="-1"]') &&
          node.getClientRects().length && getComputedStyle(node).visibility === 'visible');
        const edge = event.shiftKey ? controls[0] : controls.at(-1);
        if (document.activeElement !== edge) return;
        event.preventDefault();
        (event.shiftKey ? controls.at(-1) : controls[0])?.focus();
      }}
    >
      <div
        className={`${styles.modalDialog} ${wide ? styles.modalWide : ''} portal-modal-sheet`}
      >
        <div className={styles.modalHead}>
          <h2>{title}</h2>
          <button type="button" className={styles.modalClose} data-dismiss-dialog aria-label="Đóng hộp thoại">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className={styles.modalBody}>{children}</div>
      </div>
    </dialog>
    <Modal open={confirmExit} title="Bạn có chắc chắn muốn thoát?" onClose={() => setConfirmExit(false)}>
      <div className={styles.stack}>
        <p>Nội dung chưa lưu sẽ bị mất khi thoát.</p>
        <div className={styles.dialogActions}>
          <button type="button" className={styles.primary} data-dismiss-dialog>Tiếp tục điền</button>
          <button type="button" className={styles.secondary} data-tone="danger" onClick={onClose}>Thoát</button>
        </div>
      </div>
    </Modal>
  </>
  );
}

export function AppHeader({
  type,
  account,
  onLogout,
  tools,
}: {
  tools?: ReactNode;
  type: 'office' | 'member';
  account?: string;
  accountCode?: string;
  onLogout?: () => void;
}) {
  const office = type === 'office';
  return (
    <header data-profile={!!tools} className={`${styles.topbar} eiu-arch-pattern`}>
      <div className={styles.topInner}>
        <Brand subtitle={office ? 'E-Office' : 'Hồ sơ Hội viên'} />
        <div className={styles.topActions}>
          {tools}
          {account && (
            <div className={styles.identity}>
              <div className={styles.accountBadge} title={account}>
                <span className={styles.accountName}>{account}</span>
              </div>
              <button type="button" className={styles.logoutBtn} onClick={onLogout} aria-label="Đăng xuất">
                <LogOut size={16} aria-hidden="true" />
                <span>Đăng xuất</span>
              </button>
            </div>
          )}
        </div>
      </div>
      {account && (
        <div className={styles.mobileIdentityBar}>
          <strong>{account}</strong>
        </div>
      )}
    </header>
  );
}

export function AppFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <span>
          © 2026 - Phát triển bởi nhóm sinh viên Trương Châu Phước Lộc, Bùi Nhật Linh, Vũ Đức Tùng dưới sự
          hướng dẫn của Thầy Nguyễn Xuân Cường
        </span>
      </div>
    </footer>
  );
}

export function AppLoading({ type }: { type: 'office' | 'member' }) {
  return (
    <div className={styles.app}>
      <AppHeader type={type} />
      <main id="main-content" className={styles.memberMain}>
        <p role="status">Đang tải không gian làm việc…</p>
      </main>
      <AppFooter />
    </div>
  );
}

type LoginType = 'office' | 'member';

function loginHref(type: LoginType, next?: string | null) {
  const params = new URLSearchParams();
  if (type === 'office') params.set('loai', 'e-office');
  if (next) params.set('next', next);
  return params.size ? `/dang-nhap?${params}` : '/dang-nhap';
}

export function LoginRedirect({ type }: { type: LoginType }) {
  const router = useRouter();
  useEffect(() => {
    const { pathname, search, hash } = window.location;
    const next = (search || hash || pathname === '/workspace/editor') ? pathname + search + hash : undefined;
    router.replace(loginHref(type, next));
  }, [router, type]);
  return <AppLoading type={type} />;
}

export function AuthFrame({ type = 'member', title, description, children }: {
  type?: LoginType;
  title: ReactNode;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.app}>
      <AppHeader type={type} />
      <main id="main-content" className={styles.loginPage}>
        <div className={`${styles.loginFrame} ${type === 'office' ? styles.officeLogin : ''}`}>
          <div className={`${styles.loginBrand} eiu-arch-pattern`}>
            <div>
              <div className={styles.loginLogos}>
                <Image src="/images/eiu-logo-shorten-white.png" width={114} height={38} alt="EIU" />
                <span className={styles.brandDivider} aria-hidden="true" />
                <Image src="/images/hsv-logo.png" width={40} height={40} alt="Hội Sinh viên Việt Nam" />
              </div>
              <h1 className={`${styles.loginBrandTitle} ${styles.memberLoginTitle} mt-6`}>{title}</h1>
              <div className={styles.crimsonRule} />
              {description && <p className="mt-4 text-sm leading-relaxed text-white">{description}</p>}
            </div>
            <p className={styles.loginSlogan}>“Trí sáng - Đồng tâm - Vươn tầm - Cất cánh”</p>
          </div>
          <div className={styles.loginCard}>{children}</div>
        </div>
      </main>
      <AppFooter />
    </div>
  );
}

export function UnifiedLogin() {
  const query = useSearchParams();
  const type = query.get('loai') === 'e-office' ? 'office' : 'member';
  return <LoginForm key={type} type={type} next={query.get('next')} registered={query.get('da-dang-ky') === '1'} />;
}

function LoginForm({ type, next, registered }: { type: LoginType; next: string | null; registered: boolean }) {
  const router = useRouter();
  const state = useOperations();
  const office = type === 'office';
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [googlePreviewOpen, setGooglePreviewOpen] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const { run, feedback } = useChange();

  function finishLogin() {
    setLogin('');
    setPassword('');
    router.replace(destination);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const form = event.currentTarget;
    const ok = await run(async () => {
      if (!office) return signInMember(login, password);
      await signInOffice(login, password);
    }, '', form);
    setBusy(false);
    if (ok) finishLogin();
  }

  const demoAccounts = state.accounts.filter((row) => !row.password);
  const leadershipAccounts = demoAccounts.filter((row) => ['ct', 'pcttt', 'pct_tbkt'].includes(row.id));
  const areaAccounts = demoAccounts.filter((row) => Boolean(row.area));
  const unitAccounts = demoAccounts.filter((row) => state.units.some((unit) => unit.id === row.unitId && !unit.archived));
  const allowedDestination = office ? /^\/workspace(?:\/editor)?(?:[?#]|$)/ : /^\/portal(?:[?#]|$)/;
  const sharedProfile = !office && next && /^\/hoi-vien\/[a-f0-9-]{36}$/.test(next);
  const destination = next && (allowedDestination.test(next) || sharedProfile) ? next : office ? '/workspace' : '/portal';
  const memberChoices = (select: (email: string) => void) => (
    <div className={styles.sampleRows}>
      {state.members.filter((row) => !row.password).map((row) => (
        <button key={row.id} type="button" onClick={() => select(row.email)}>
          <strong>{row.name}</strong>
          <small><span className="eiu-serif-code">{row.email}</span></small>
        </button>
      ))}
    </div>
  );

  return (
    <AuthFrame
      type={type}
      title={<>Đăng nhập<br />{' '}{office ? 'E-Office' : 'Hồ sơ Hội viên EIU'}</>}
      description={office
        ? 'Đăng nhập tài khoản đơn vị được Hội Sinh viên trường cấp, dành cho các Ban Chuyên môn Hội Sinh viên trường và các Cơ sở Hội là Chi hội, Câu lạc bộ, Đội, Nhóm trực thuộc.'
        : 'Đăng nhập tài khoản cá nhân dành cho toàn thể Hội viên, Sinh viên EIU'}
    >
      <nav className={styles.loginModes} aria-label="Loại tài khoản">
        <Link href={loginHref('member', next)} aria-current={!office ? 'page' : undefined}>Hồ sơ Hội viên</Link>
        <Link href={loginHref('office', next)} aria-current={office ? 'page' : undefined}>E-Office</Link>
      </nav>
      {previewEnabled ? (
        <>
          {registered && !office && <Feedback message="Đã đăng ký. Đăng nhập bằng email và mật khẩu vừa tạo." />}
          <form data-office-form={office || undefined} className={styles.form} onSubmit={submit}>
            <Field label={office ? 'Tên đăng nhập' : 'Email EIU'}>
              <input
                name="username"
                value={login}
                onChange={(event) => setLogin(event.target.value)}
                type={office ? 'text' : 'email'}
                placeholder={office ? 'Nhập tên đăng nhập được cung cấp' : 'Ví dụ: a.nguyen.bbs21@eiu.edu.vn'}
                autoComplete={office ? 'username' : 'email'}
                required={!office}
              />
            </Field>
            <Field label={office ? 'Mật khẩu' : 'Password'}>
              <input
                name="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type="password"
                placeholder={office ? 'Nhập mật khẩu tài khoản' : 'Nhập mật khẩu'}
                autoComplete="current-password"
                required={!office}
              />
            </Field>
            {!office && (
              <button type="button" className={`${styles.inlineLink} min-h-11 justify-self-start`} aria-haspopup="dialog" disabled={busy}
                onClick={() => setForgotOpen(true)}>Quên mật khẩu?</button>
            )}
            <div className={styles.actions}>
              <button className={styles.primary} disabled={busy}>
                {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
              </button>
              {!office && <button type="button" className={`${styles.secondary} ${styles.googleLogin}`} aria-haspopup="dialog" disabled={busy}
                onClick={() => setGooglePreviewOpen(true)}>
                <Image src="/images/google-g.png" width={18} height={18} alt="" className="shrink-0 object-contain" />
                Tiếp tục với Google
              </button>}
            </div>
            {feedback}
          </form>

          <details className={styles.samples}>
            <summary>
              <CircleHelp size={16} aria-hidden="true" /> Chọn nhanh tài khoản mẫu để bấm thử
            </summary>
            {office ? <p>
              Bấm một tài khoản để điền sẵn biểu mẫu. Các tài khoản cơ sở mới do Ban Tổ chức và Xây dựng Hội tạo
              được đăng nhập trực tiếp bằng tên và mật khẩu vừa cấp.
            </p> : <p>Chọn tài khoản mẫu để điền Email EIU và mật khẩu dùng thử.</p>}
            {office ? (
              <div className={styles.sampleGroups}>
                {[
                  { label: 'Thường trực Hội', rows: leadershipAccounts },
                  { label: 'Các ban chuyên môn', rows: areaAccounts },
                  { label: 'Cơ sở Hội', rows: unitAccounts },
                ].map((group) => (
                  <div key={group.label}>
                    <div className={styles.sampleGroupTitle}>{group.label}</div>
                    <div className={styles.sampleRows}>
                      {group.rows.map((row) => (
                        <button
                          key={row.id}
                          type="button"
                          onClick={() => {
                            setLogin(row.id);
                            setPassword(PREVIEW_PASSWORD);
                          }}
                        >
                          <strong>{row.name}</strong>
                          <small><span className="eiu-serif-code">{row.id}</span></small>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : memberChoices((email) => {
              setLogin(email);
              setPassword(PREVIEW_PASSWORD);
            })}
          </details>
          {!office && <Modal open={googlePreviewOpen} title="Đăng nhập Google · Bản mẫu" onClose={() => setGooglePreviewOpen(false)}>
            <div className={styles.stack}>
              <p>Chọn một tài khoản EIU mẫu để thử luồng đăng nhập Google.</p>
              {memberChoices((email) => {
                setGooglePreviewOpen(false);
                void run(() => signInMember(email, PREVIEW_PASSWORD), '').then((ok) => {
                  if (ok) finishLogin();
                });
              })}
            </div>
          </Modal>}
          {!office && forgotOpen && (
            <ForgotMemberPassword email={login} onClose={() => setForgotOpen(false)} onReset={(email) => {
              setLogin(email);
              setPassword('');
            }} />
          )}
        </>
      ) : <p>Bản mẫu hiện chưa được mở trên môi trường này.</p>}
      {(office || previewEnabled) && <p className={styles.authFootnote}>
        {office
          ? 'Chưa có tài khoản hoặc quên mật khẩu? Liên hệ Cụm trưởng hoặc Ban Tổ chức và Xây dựng Hội để giải quyết.'
          : <>Chưa có tài khoản? <Link href={destination === '/portal' ? '/dang-ky' : '/dang-ky?next=' + encodeURIComponent(destination)}>Đăng ký</Link></>}
      </p>}
    </AuthFrame>
  );
}

function ForgotMemberPassword({ email, onClose, onReset }: {
  email: string;
  onClose: () => void;
  onReset: (email: string) => void;
}) {
  const [step, setStep] = useState<'request' | 'mail' | 'reset' | 'done'>('request');
  const [mail, setMail] = useState<ReturnType<typeof requestMemberPasswordReset>>();
  const [saving, setSaving] = useState(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const { run, feedback } = useChange();

  useEffect(() => {
    if (step !== 'request') stepHeading.current?.focus();
  }, [step]);

  async function request(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = textField(new FormData(event.currentTarget), 'email');
    const ok = await run(() => setMail(requestMemberPasswordReset(address)), '');
    if (ok) setStep('mail');
  }

  async function reset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mail) return;
    const data = new FormData(event.currentTarget);
    setSaving(true);
    const ok = await run(() => resetMemberPassword(
      mail.token, String(data.get('password') ?? ''), String(data.get('confirmation') ?? ''),
    ), '');
    setSaving(false);
    if (ok) {
      onReset(mail.email);
      setStep('done');
    }
  }

  return (
    <Modal open title="Quên mật khẩu Hội viên" onClose={onClose}>
      <div className={styles.stack}>
        {step !== 'done' && <p className={styles.hint}>Bản mẫu hiển thị email trên màn hình. Không gửi thư thật.</p>}
        {step === 'request' && (
          <form className={styles.form} onSubmit={request}>
            <Field label="Email EIU">
              <input name="email" type="email" autoComplete="email" defaultValue={mail?.email ?? email} required />
            </Field>
            {feedback}
            <button className={styles.primary}>Gửi yêu cầu đặt lại</button>
          </form>
        )}
        {step === 'mail' && (
          <>
            <h3 ref={stepHeading} tabIndex={-1}>Email đặt lại mật khẩu mẫu</h3>
            <DetailAttributes>
              <div><dt>Người nhận</dt><dd>{mail?.email}</dd></div>
              <div><dt>Hiệu lực</dt><dd>{mail?.validMinutes} phút</dd></div>
            </DetailAttributes>
            <p>Liên kết dùng một lần cho email đã có hồ sơ Hội viên.</p>
            <button type="button" className={styles.primary} onClick={() => setStep('reset')}>Mở liên kết đặt lại mật khẩu</button>
          </>
        )}
        {step === 'reset' && (
          <>
            <h3 ref={stepHeading} tabIndex={-1}>Đặt mật khẩu mới</h3>
            <form className={styles.form} onSubmit={reset}>
              <Field label="Mật khẩu mới" support={<small className={styles.hint}>Tối thiểu 8 ký tự.</small>}>
                <input name="password" type="password" autoComplete="new-password" minLength={8} required />
              </Field>
              <Field label="Nhập lại mật khẩu mới">
                <input name="confirmation" type="password" autoComplete="new-password" minLength={8} required />
              </Field>
              {feedback}
              <div className={styles.actions}>
                <button className={styles.primary} disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu mật khẩu mới'}</button>
                <button type="button" className={styles.secondary} disabled={saving}
                  onClick={() => void run(() => setStep('request'), '')}>Yêu cầu lại</button>
              </div>
            </form>
          </>
        )}
        {step === 'done' && (
          <>
            <h3 ref={stepHeading} tabIndex={-1}>Đã đổi mật khẩu</h3>
            <p>Đăng nhập bằng email EIU và mật khẩu mới.</p>
            <button type="button" className={styles.primary} data-dismiss-dialog>Về đăng nhập</button>
          </>
        )}
      </div>
    </Modal>
  );
}
