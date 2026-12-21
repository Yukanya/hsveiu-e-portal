'use client';

import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  Account,
  OperationsState,
  ReportQuestion,
  ReportRequest,
  ReportVersion,
  SubmittedReport,
  Unit,
} from '@/lib/operations/model';
import { localDay } from '@/lib/operations/model';
import {
  categoryNames,
  compareUnits,
  facultyOrder,
  inferBranchCohort,
  inferBranchFaculty,
  unitTypes,
} from '@/lib/operations/unit-directory';
import { publishRequest, questionTypes, submitReport } from '@/lib/operations/reporting';
import { saveOperationsChange } from '@/lib/operations/store';
import {
  AttachmentField,
  Field,
  FileLinks,
  OfficeForm,
  readAttachments,
  styles,
  textField,
  useChange,
} from './ui';

interface Props {
  changes: ReturnType<typeof useChange>;
  account: Account;
  saved: (id: string) => void;
}
const groupOf = (unit: Unit) => unit.unitSubType ?? (unit.kind === 'branch' ? 'branch' : 'clb');
function groupsFor(unit: Unit) {
  if (unit.kind === 'branch')
    return ['all', 'branch', 'faculty-' + inferBranchFaculty(unit), 'cohort-' + inferBranchCohort(unit)];
  return ['all', 'clubs', groupOf(unit), 'category-' + unit.clubCategory];
}

export function RequestEditor({ state, account, saved, changes }: Props & { state: OperationsState }) {
  const { run, feedback } = changes;
  const [id] = useState(() => crypto.randomUUID());
  const [recipients, setRecipients] = useState<string[]>([]);
  const [questions, setQuestions] = useState<ReportQuestion[]>([]);
  const [addedQuestion, setAddedQuestion] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [group, setGroup] = useState('all');
  const [query, setQuery] = useState('');
  const [audienceError, setAudienceError] = useState(false);
  const units = state.units.filter((u) => !u.archived).sort(compareUnits);
  const visible = units.filter(
    (u) =>
      groupsFor(u).includes(group) &&
      (u.name + ' ' + (u.code ?? '')).toLocaleLowerCase('vi').includes(query.trim().toLocaleLowerCase('vi'))
  );
  const unprovisioned = recipients.filter((id) => !state.accounts.some((a) => a.unitId === id)).length;
  const cohorts = [
    ...new Set(
      units
        .filter((u) => u.kind === 'branch')
        .map(inferBranchCohort)
        .filter(Boolean)
    ),
  ].sort((a, b) => a - b);
  function select(ids: string[], add: boolean) {
    setRecipients((current) =>
      add ? [...new Set([...current, ...ids])] : current.filter((id) => !ids.includes(id))
    );
    setAudienceError(false);
  }
  function updateQuestion(id: string, patch: Partial<ReportQuestion>) {
    setQuestions((all) => all.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    const ok = await run(
      async (uploads) => {
        const attachments = await readAttachments(data, uploads);
        await saveOperationsChange((current) =>
          publishRequest(current, account, {
            id,
            title: textField(data, 'title'),
            description: textField(data, 'description'),
            deadline: textField(data, 'deadline'),
            questions,
            unitIds: recipients,
            attachments,
          })
        );
      },
      'Đã phát yêu cầu.',
      form
    );
    setBusy(false);
    if (ok) saved(id);
  }
  return (
    <OfficeForm
      className={styles.form}
      onSubmit={submit}
      check={() => {
        setAudienceError(!recipients.length);
        return !!recipients.length;
      }}
    >
      <Field label="Tiêu đề">
        <input name="title" required />
      </Field>
      <Field label="Nội dung yêu cầu">
        <textarea name="description" required />
      </Field>
      <Field label="Hạn báo cáo">
        <input type="date" name="deadline" min={localDay()} required />
      </Field>
      <fieldset className={styles.reportGroup} data-invalid={audienceError || undefined}>
        <legend>
          Cơ sở nhận <span className={styles.requiredMark} />
        </legend>
        <div className={styles.formGrid}>
          <Field label="Chọn nhóm">
            <select name="audience" value={group} onChange={(e) => setGroup(e.target.value)}>
              <option value="all">Tất cả cơ sở</option>
              <option value="clubs">Tất cả CLB, Đội, Nhóm</option>
              {Object.entries(unitTypes).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
              {facultyOrder.map((f) => (
                <option key={f} value={'faculty-' + f}>
                  Chi hội Khoa {f}
                </option>
              ))}
              {cohorts.map((c) => (
                <option key={c} value={'cohort-' + c}>
                  Chi hội khóa {c}
                </option>
              ))}
              {Object.entries(categoryNames).map(([key, label]) => (
                <option key={key} value={'category-' + key}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Tìm cơ sở">
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
          </Field>
        </div>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.secondary}
            onClick={() =>
              select(
                visible.map((u) => u.id),
                true
              )
            }
          >
            Chọn cả nhóm ({visible.length})
          </button>
          <button
            type="button"
            className={styles.secondary}
            onClick={() =>
              select(
                visible.map((u) => u.id),
                false
              )
            }
          >
            Bỏ chọn nhóm
          </button>
        </div>
        <div className={styles.recipientList}>
          {visible.map((u) => (
            <label key={u.id}>
              <input
                type="checkbox"
                checked={recipients.includes(u.id)}
                onChange={(e) => select([u.id], e.target.checked)}
              />
              {u.name}
            </label>
          ))}
        </div>
        <details>
          <summary>
            Đã chọn {recipients.length} cơ sở · {unprovisioned} chưa có tài khoản
          </summary>
          <ul>
            {units
              .filter((u) => recipients.includes(u.id))
              .map((u) => (
                <li key={u.id}>{u.name}</li>
              ))}
          </ul>
        </details>
        {audienceError && (
          <p role="alert" className={styles.fieldError}>
            Chọn ít nhất một cơ sở nhận.
          </p>
        )}
      </fieldset>
      <AttachmentField />
      <fieldset className={styles.reportGroup}>
        <legend>Mẫu trả lời</legend>
        {questions.map((q, index) => (
          <div key={q.id} className={styles.reportQuestion}
            data-question-motion={addedQuestion === q.id ? 'pointer' : undefined}>
            <div className={styles.formGrid}>
              <Field label={'Câu hỏi ' + (index + 1)}>
                <input
                  name={'label-' + q.id}
                  required
                  value={q.label}
                  onChange={(e) => updateQuestion(q.id, { label: e.target.value })}
                />
              </Field>
              <Field label="Kiểu trả lời">
                <select
                  name={'kind-' + q.id}
                  value={q.kind}
                  onChange={(e) => updateQuestion(q.id, { kind: e.target.value as ReportQuestion['kind'] })}
                >
                  {Object.entries(questionTypes).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            {q.kind === 'choice' && (
              <Field label="Lựa chọn, mỗi dòng một đáp án">
                <textarea
                  name={'choices-' + q.id}
                  required
                  value={q.choices.join('\n')}
                  onChange={(e) => updateQuestion(q.id, { choices: e.target.value.split('\n') })}
                />
              </Field>
            )}
            <div className={styles.actions}>
              <label>
                <input
                  type="checkbox"
                  checked={q.required}
                  onChange={(e) => updateQuestion(q.id, { required: e.target.checked })}
                />{' '}
                Bắt buộc trả lời
              </label>
              <button
                type="button"
                className={styles.secondary}
                aria-label={'Bỏ câu hỏi ' + (index + 1)}
                onClick={() => setQuestions(questions.filter((other) => other.id !== q.id))}
              >
                <Trash2 size={15} />
                Bỏ câu hỏi
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          className={styles.secondary}
          onClick={(event) => {
            const questionId = crypto.randomUUID();
            setAddedQuestion(event.detail > 0 ? questionId : undefined);
            setQuestions([
              ...questions,
              { id: questionId, label: '', kind: 'short', required: false, choices: [] },
            ]);
          }}
        >
          <Plus size={15} />
          Thêm câu hỏi
        </button>
      </fieldset>
      {feedback}
      <button className={styles.primary} disabled={busy}>
        {busy ? 'Đang phát…' : 'Phát yêu cầu'}
      </button>
    </OfficeForm>
  );
}

export function ReportEditor({
  changes,
  account,
  request,
  previous,
  saved,
}: Props & { request?: ReportRequest; previous?: SubmittedReport }) {
  const { run, feedback } = changes;
  const [id] = useState(() => previous?.id ?? crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const last = previous?.versions.at(-1);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    const ok = await run(
      async (uploads) => {
        const answers: ReportVersion['answers'] = {};
        for (const q of request?.questions ?? []) {
          const old = last?.answers[q.id];
          if (q.kind === 'files') {
            const files = await readAttachments(data, uploads, q.id);
            answers[q.id] = files.length ? files : Array.isArray(old) ? old : [];
          } else answers[q.id] = textField(data, q.id);
        }
        const files = await readAttachments(data, uploads);
        const attachments = files.length ? files : (last?.attachments ?? []);
        await saveOperationsChange((current) =>
          submitReport(
            current,
            account,
            id,
            request?.id,
            {
              answers,
              attachments,
              title: textField(data, 'title'),
              description: textField(data, 'description'),
              period: textField(data, 'period'),
              result: textField(data, 'result'),
              suggestions: textField(data, 'suggestions'),
            },
            previous?.history.length
          )
        );
      },
      'Đã gửi báo cáo.',
      form
    );
    setBusy(false);
    if (ok) saved(id);
  }
  return (
    <OfficeForm className={styles.form} onSubmit={submit}>
      {previous && (
        <div>
          <strong>Nội dung cần bổ sung</strong>
          <p>{previous.history.at(-1)?.note}</p>
          <small className={styles.hint}>Để thay minh chứng, chọn danh sách tệp mới tại ô tương ứng.</small>
        </div>
      )}
      {request ? (
        <div>
          <strong>{request.title}</strong>
          <p className={styles.preserveLines}>{request.description}</p>
          <FileLinks files={request.attachments} />
        </div>
      ) : (
        <Field label="Tiêu đề">
          <input name="title" required defaultValue={last?.title} />
        </Field>
      )}
      <Field label="Nội dung báo cáo">
        <textarea name="description" required={!request?.questions.length} defaultValue={last?.description} />
      </Field>
      {!request && (
        <>
          <Field label="Kỳ hoặc thời gian báo cáo">
            <input name="period" defaultValue={last?.period} />
          </Field>
          <Field label="Kết quả">
            <textarea name="result" defaultValue={last?.result} />
          </Field>
          <Field label="Kiến nghị">
            <textarea name="suggestions" defaultValue={last?.suggestions} />
          </Field>
        </>
      )}
      {request?.questions.map((q) => {
        const value = last?.answers[q.id];
        const initial = typeof value === 'string' ? value : '';
        if (q.kind === 'files')
          return (
            <div key={q.id}>
              <FileLinks files={Array.isArray(value) ? value : []} />
              <AttachmentField
                name={q.id}
                label={q.label}
                required={q.required && !(Array.isArray(value) && value.length)}
              />
            </div>
          );
        const props = { name: q.id, required: q.required, defaultValue: initial };
        return (
          <Field key={q.id} label={q.label}>
            {q.kind === 'long' ? (
              <textarea {...props} />
            ) : q.kind === 'choice' ? (
              <select {...props}>
                <option value="">Chọn đáp án</option>
                {q.choices.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            ) : (
              <input
                {...props}
                type={q.kind === 'short' ? 'text' : q.kind}
                step={q.kind === 'number' ? 'any' : undefined}
              />
            )}
          </Field>
        );
      })}
      <FileLinks files={last?.attachments} />
      <AttachmentField label="Tệp minh chứng" />
      {feedback}
      <button className={styles.primary} disabled={busy}>
        {busy ? 'Đang gửi…' : previous ? 'Nộp lại báo cáo' : 'Gửi báo cáo'}
      </button>
    </OfficeForm>
  );
}
