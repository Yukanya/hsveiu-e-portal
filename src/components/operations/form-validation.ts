type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

export const RESPONSE_REQUIRED_MESSAGE = 'Nhập nội dung hoặc đính kèm ít nhất một tệp.';

export function isFormControl(element: unknown): element is Control {
  return element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement;
}

export function validationMessage(field: Control) {
  const validity = field.validity;
  if (validity.customError) return field.validationMessage;
  if (validity.valueMissing) {
    if (field instanceof HTMLSelectElement) return 'Chọn một giá trị.';
    if (field.type === 'file') return 'Chọn ít nhất một tệp.';
    if (field.type === 'date' || field.type === 'datetime-local') return 'Chọn ngày hoặc thời gian.';
    return 'Điền thông tin vào ô này.';
  }
  if (validity.typeMismatch) return field.type === 'email' ? 'Nhập địa chỉ email hợp lệ.' : 'Kiểm tra định dạng đã nhập.';
  if (validity.rangeUnderflow) return field.type.startsWith('date') ? 'Chọn ngày hoặc thời gian hợp lệ.' : `Giá trị tối thiểu là ${field.getAttribute('min')}.`;
  if (validity.rangeOverflow) return `Giá trị tối đa là ${field.getAttribute('max')}.`;
  if (validity.tooShort) return `Nhập ít nhất ${field.getAttribute('minlength')} ký tự.`;
  if (validity.tooLong) return `Nhập tối đa ${field.getAttribute('maxlength')} ký tự.`;
  if (validity.stepMismatch) return 'Nhập giá trị theo bước cho phép.';
  return field.title || 'Kiểm tra lại giá trị đã nhập.';
}

export function reportFieldErrors(form: HTMLFormElement, errors: Record<string, string>) {
  const fields: Control[] = [];
  let complete = true;
  for (const [name, message] of Object.entries(errors)) {
    const field = form.elements.namedItem(name);
    if (!isFormControl(field) || !field.willValidate) {
      complete = false;
      continue;
    }
    fields.push(field);
    field.setCustomValidity(message);
  }
  if (fields.length) {
    form.reportValidity();
    for (const field of fields) field.setCustomValidity('');
  }
  return complete;
}

export function validateRequiredText(form: HTMLFormElement, errors: Record<string, string> = {}) {
  const fields = Array.from(form.elements).filter((field): field is HTMLInputElement | HTMLTextAreaElement =>
    (field instanceof HTMLTextAreaElement || (field instanceof HTMLInputElement && ['text', 'search', 'tel'].includes(field.type)))
      && field.required && field.willValidate && !field.value.trim());
  for (const field of fields) field.setCustomValidity('Điền thông tin vào ô này.');
  const group = form.querySelector('[data-response-required]');
  const note = group?.querySelector('textarea');
  if (note && !note.value.trim() && !group?.querySelector<HTMLInputElement>('input[type="file"]')?.files?.length) {
    note.setCustomValidity(RESPONSE_REQUIRED_MESSAGE);
    fields.push(note);
  }
  const valid = Object.keys(errors).length
    ? (reportFieldErrors(form, errors), false)
    : form.reportValidity();
  for (const field of fields) field.setCustomValidity('');
  return valid;
}
