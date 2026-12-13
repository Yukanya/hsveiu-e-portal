'use client';
import { useState } from 'react';
import { BellRing } from 'lucide-react';
import { FACULTY_METADATA } from '@/data/mock-data';
import { RichContent } from '@/components/shared/rich-content';
import {
  audienceMembers,
  priorities,
  reviewMessage,
  sendMemberMessage,
  type Audience,
} from '@/lib/operations/member-messages';
import { cohorts } from '@/lib/operations/membership';
import {
  dayLabel,
  MEMBER_FACULTIES,
  type Account,
  type EditorBlock,
  type MemberMessage,
  type OperationsState,
  type NotificationPriority,
} from '@/lib/operations/model';
import { saveOfficeChange } from '@/lib/operations/store';
import { compareUnits } from '@/lib/operations/unit-directory';
import { sanitizeRichHtml } from '@/lib/operations/workflows';
import { Empty, Field, Modal, OfficeForm, RequiredMark, Section, styles, textField, useChange } from './ui';
import { WysiwygModuleEditor, blocksToHtml } from './wysiwyg-editor';

type Props = { state: OperationsState; account: Account };
export function ComposeMessage({
  state,
  account,
  onClose,
  onSent,
}: { onClose: () => void; onSent?: (count: number) => void } & Props) {
  const review = account.id === 'tg_tgpt';
  const [filter, setFilter] = useState<Audience>('all');
  const [value, setValue] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const [keyword, setKeyword] = useState('');
  const [mode, setMode] = useState<'module' | 'advanced'>('module');
  const [blocks, setBlocks] = useState<EditorBlock[]>(() => [
    { id: crypto.randomUUID(), type: 'paragraph', text: '' },
  ]);
  const [html, setHtml] = useState('');
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const { run, feedback } = useChange();
  const targets = audienceMembers(state, account, filter, value);
  const ids = filter === 'custom' ? chosen : targets.map((m) => m.id);
  const approvers = state.grants.tg_tgpt;
  const reviewers = state.accounts.filter((a) =>
    approvers.length ? approvers.some((id) => id === a.id) : a.id === 'ct'
  );
  return (
    <Modal open wide={review} title={review ? 'Thông báo nhanh' : 'Gửi thông báo'} onClose={onClose}>
      <OfficeForm
        className={styles.form}
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || uploading) return;
          const data = new FormData(e.currentTarget);
          const contentHtml = review
            ? sanitizeRichHtml(mode === 'advanced' ? html : blocksToHtml(blocks))
            : undefined;
          const body = contentHtml
            ? new DOMParser().parseFromString(contentHtml, 'text/html').body.textContent
            : textField(data, 'body');
          setBusy(true);
          const ok = await run(() =>
            saveOfficeChange(account.id, (s, a) =>
              sendMemberMessage(s, a, {
                title: textField(data, 'title'),
                priority: textField(data, 'priority') as NotificationPriority,
                memberIds: ids,
                body,
                contentHtml,
              })
            )
          );
          setBusy(false);
          if (ok) {
            onSent?.(ids.length);
            onClose();
          }
        }}
      >
        <div className={styles.formGrid}>
          <Field label="Phạm vi người nhận">
            <select
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value as Audience);
                setValue('');
              }}
            >
              <option value="all">{review ? 'Tất cả tài khoản Hội viên' : 'Tất cả thành viên của đơn vị'}</option>
              {review && (
                <>
                  <option value="unit">Theo đơn vị</option>
                  <option value="faculty">Theo khoa</option>
                  <option value="cohort">Theo khóa</option>
                </>
              )}
              <option value="custom">Chọn từng người</option>
            </select>
          </Field>
          {filter !== 'all' && filter !== 'custom' && (
            <Field label={filter === 'unit' ? 'Đơn vị' : filter === 'faculty' ? 'Khoa' : 'Khóa'}>
              <select value={value} required onChange={(e) => setValue(e.target.value)}>
                <option value="" disabled>
                  Chọn phạm vi
                </option>
                {filter === 'unit'
                  ? state.units
                      .filter((u) => !u.archived)
                      .sort(compareUnits)
                      .map((u) => (
                        <option value={u.id} key={u.id}>
                          {u.name}
                        </option>
                      ))
                  : filter === 'cohort'
                    ? cohorts(state).map((c) => (
                        <option key={c} value={c}>
                          Khóa {c}
                        </option>
                      ))
                    : MEMBER_FACULTIES.map((f) => (
                        <option key={f} value={f}>
                          {FACULTY_METADATA[f].nameVi}
                        </option>
                      ))}
              </select>
            </Field>
          )}
        </div>
        {filter === 'custom' && (
          <fieldset className={styles.form}>
            <Field label="Tìm theo tên hoặc MSSV">
              <input type="search" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
            </Field>
            <div className="max-h-48 overflow-y-auto">
              {targets
                .filter((m) => (m.name + ' ' + m.studentId).toLowerCase().includes(keyword.trim().toLowerCase()))
                .map((m) => (
                  <label key={m.id} className={styles.checks}>
                    <input
                      type="checkbox"
                      checked={chosen.includes(m.id)}
                      onChange={(e) =>
                        setChosen(e.target.checked ? [...chosen, m.id] : chosen.filter((id) => id !== m.id))
                      }
                    />
                    {m.name} · {m.studentId}
                  </label>
                ))}
            </div>
          </fieldset>
        )}
        <p className={styles.hint}>
          {ids.length} người nhận{review ? ' · Chờ duyệt bởi ' + reviewers.map((a) => a.name).join(' hoặc ') : ''}
        </p>
        <div className={styles.formGrid}>
          <Field label="Tiêu đề thông báo">
            <input name="title" required maxLength={160} />
          </Field>
          <Field label="Mức độ ưu tiên">
            <select name="priority" defaultValue="info">
              {Object.entries(priorities).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {review ? (
          <div className={styles.field}>
            <span>
              Nội dung thông báo
              <RequiredMark />
            </span>
            <WysiwygModuleEditor
              blocks={blocks}
              onBlocksChange={setBlocks}
              html={html}
              onHtmlChange={setHtml}
              mode={mode}
              onModeChange={setMode}
              onUploadingChange={setUploading}
            />
          </div>
        ) : (
          <Field label="Nội dung thông báo">
            <textarea required rows={4} name="body" maxLength={4000} />
          </Field>
        )}
        {feedback}
        <div className={styles.dialogActions}>
          <button type="button" className={styles.secondary} data-dismiss-dialog>
            Hủy
          </button>
          <button className={styles.primary} disabled={busy || uploading || !ids.length}>
            {review ? 'Gửi Thường trực duyệt' : 'Gửi thông báo'}
          </button>
        </div>
      </OfficeForm>
    </Modal>
  );
}
export function MessageBody({ item }: { item: MemberMessage }) {
  return (
    <div className={styles.stack}>
      <p className={styles.hint}>
        {priorities[item.priority]} · {dayLabel(item.reviewedAt ?? item.createdAt)}
      </p>
      {item.contentHtml ? (
        <RichContent html={item.contentHtml} />
      ) : (
        <p className="whitespace-pre-wrap break-words">{item.body}</p>
      )}
    </div>
  );
}

export function QuickMessages({ state, account, id }: Props & { id?: string }) {
  const [open, setOpen] = useState(false);
  const rows = (state.memberMessages ?? []).filter((m) => m.senderId === account.id);
  return (
    <Section
      title="Thông báo nhanh"
      side={
        <button className={styles.primary} onClick={() => setOpen(true)}>
          <BellRing size={16} />
          Soạn thông báo
        </button>
      }
    >
      {open && <ComposeMessage state={state} account={account} onClose={() => setOpen(false)} />}
      {!rows.length && (
        <Empty>
          Thông báo sẽ đến trực tiếp tài khoản Hội viên sau khi Thường trực phụ trách Tuyên giáo duyệt.
        </Empty>
      )}
      {rows.map((m) => (
        <details className={styles.padded} key={m.id} open={id === m.id}>
          <summary className="cursor-pointer">
            <strong>{m.title}</strong> · {m.memberIds.length} người nhận ·{' '}
            {m.status === 'sent' ? 'Đã gửi' : m.status === 'rejected' ? 'Từ chối' : 'Chờ duyệt'}
          </summary>
          <MessageBody item={m} />
          {m.reviewedBy && (
            <p>
              {state.accounts.find((a) => a.id === m.reviewedBy)?.name} · {m.reason || 'Đã duyệt'}
            </p>
          )}
        </details>
      ))}
    </Section>
  );
}
export function MessageReview({
  state,
  account,
  item,
  onDone,
}: Props & { item: MemberMessage; onDone: () => void }) {
  const { run, feedback } = useChange();
  const ids = new Set(item.memberIds);
  return (
    <OfficeForm
      className={styles.form}
      onSubmit={async (e) => {
        e.preventDefault();
        const approve = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'approve';
        const note = textField(new FormData(e.currentTarget), 'note');
        if (await run(() => saveOfficeChange(account.id, (s, a) => reviewMessage(s, a, item.id, approve, note))))
          onDone();
      }}
    >
      <h3>{item.title}</h3>
      <details>
        <summary className="cursor-pointer">{ids.size} người nhận</summary>
        <ul className="max-h-48 overflow-y-auto">
          {state.members
            .filter((m) => ids.has(m.id))
            .map((m) => (
              <li key={m.id}>
                {m.name} · {m.studentId}
              </li>
            ))}
        </ul>
      </details>
      <MessageBody item={item} />
      <Field label="Phản hồi cho Tuyên giáo" support="Cần nêu lý do khi từ chối.">
        <input name="note" maxLength={500} />
      </Field>
      {feedback}
      <div className={styles.dialogActions}>
        <button className={styles.secondary} value="reject">
          Từ chối
        </button>
        <button className={styles.primary} value="approve">
          Duyệt và gửi
        </button>
      </div>
    </OfficeForm>
  );
}
