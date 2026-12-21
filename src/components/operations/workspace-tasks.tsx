'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { FilePlus2 } from 'lucide-react';
import {
  CONTENT_AREA,
  CONTENT_LABELS,
  TICKET_LABELS,
  dayLabel,
  isFacilityTicket,
  localDay,
  ticketStatusLabel,
} from '@/lib/operations/model';
import type { Account, OperationsState, Task } from '@/lib/operations/model';
import { saveOperationsChange } from '@/lib/operations/store';
import { canApprove, createHistory, handlesTicket } from '@/lib/operations/workflows';
import { OfficeForm, ResponseFields,
  AttachmentField,
  DetailHeader,
  Empty,
  Field,
  FileLinks,
  History,
  Modal,
  WorkCard,
  readAttachments,
  styles,
  textField,
  useChange,
} from './ui';
import { TicketDetail } from './workspace-requests';
import { ContentDetail } from './workspace-review';

export function TasksPanel({ account, state, initialId }: { account: Account; state: OperationsState; initialId?: string }) {
  const { run, feedback, clearFeedback } = useChange();
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [detailId, setDetailId] = useState(initialId ?? null);
  const today = localDay();

  const tickets = state.tickets.filter((item) => !item.confirmedAt && item.kind !== 'consultation'
    && !isFacilityTicket(item.kind) && handlesTicket(account, item));
  const ownTasks = state.tasks.filter((task) => task.owner === account.id).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  const incomingContent = state.content.filter(
    (item) => item.status === 'review' && canApprove(account, CONTENT_AREA[item.kind], state)
  );
  const revisionContent = state.content.filter((item) => item.status === 'returned'
    && (account.area === CONTENT_AREA[item.kind] || (account.id === 'ct' && item.history[0]?.actor === 'ct')));

  const detailTicket = tickets.find((item) => item.id === detailId);
  const detailTask = ownTasks.find((task) => task.id === detailId);
  const detailContent = [...incomingContent, ...revisionContent].find((item) => item.id === detailId);
  const columns: { title: string; cards: ReactNode[] }[] = [
    { title: 'Được gửi đến', cards: [] },
    { title: 'Đang xử lý', cards: [] },
    { title: 'Đã hoàn thành', cards: [] },
  ];

  for (const item of [...incomingContent, ...revisionContent]) {
    const needsRevision = item.status === 'returned';
    columns[needsRevision ? 1 : 0].cards.push(
      <WorkCard key={item.id} title={item.title} onOpen={() => setDetailId(item.id)}
        meta={`${needsRevision ? 'Chỉnh sửa' : 'Duyệt'} ${CONTENT_LABELS[item.kind].toLowerCase()} · ${dayLabel(item.date)}`} />
    );
  }

  for (const item of tickets) {
    const column = item.status === 'new' ? 0 : item.status === 'done' || item.status === 'rejected' ? 2 : 1;
    const sender = state.accounts.find((row) => row.id === item.owner)?.name ?? item.owner;
    const due = item.dueDate;
    const overdue = Boolean(due && due < today && column !== 2);
    columns[column].cards.push(
      <WorkCard key={item.id} title={item.title} onOpen={() => setDetailId(item.id)}
        meta={`Từ ${sender} · ${TICKET_LABELS[item.kind]}`}
        note={due ? `Hạn xử lý · ${dayLabel(due)}` : undefined}
        badge={overdue ? 'Quá hạn' : item.status === 'done' ? 'Chờ xác nhận' : ticketStatusLabel(item)}
        overdue={overdue} />
    );
  }

  for (const task of ownTasks) {
    const overdue = Boolean(!task.done && task.due && task.due < today);
    columns[task.done ? 2 : 1].cards.push(
      <WorkCard key={task.id} title={task.title} onOpen={() => setDetailId(task.id)}
        meta={task.due ? `Việc cá nhân · Hạn ${dayLabel(task.due)}` : 'Việc cá nhân · Chưa đặt hạn'} note={task.description}
        badge={overdue ? 'Quá hạn' : undefined} overdue={overdue} />
    );
  }

  function closeDetail() {
    clearFeedback();
    setDetailId(null);
  }

  async function submitSelfTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSaving(true);
    const ok = await run(async (uploads) => {
      const title = textField(data, 'title');
      const due = textField(data, 'due') || undefined;
      if (!title) throw new Error('Nhập tên đầu việc.');
      const attachments = await readAttachments(data, uploads);
      const next: Task = {
        id: crypto.randomUUID(),
        owner: account.id,
        title,
        description: textField(data, 'description') || undefined,
        due,
        attachments,
        done: false,
        status: 'working',
      };
      await saveOperationsChange((current) => ({ ...current, tasks: [next, ...current.tasks] }));
      setDetailId(next.id);
    }, 'Đã thêm đầu việc vào cột Đang xử lý.');
    setSaving(false);
    if (ok) setFormOpen(false);
  }

  return (
    <div className={styles.stack}>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={() => setFormOpen(true)}>
          <FilePlus2 size={16} aria-hidden="true" />
          Thêm đầu việc cho bản thân
        </button>
      </div>

      <div className={styles.kanban3}>
        {columns.map(({ title, cards }) => (
          <section key={title} className={styles.kanbanCol} aria-label={title}>
            <div className={styles.kanbanColHead}>
              <h2>{title}</h2><span className={styles.tagChip}>{cards.length}</span>
            </div>
            <div className={styles.kanbanList}>{cards.length ? cards : <Empty>Chưa có đầu việc.</Empty>}</div>
          </section>
        ))}
      </div>

      <Modal open={formOpen} title="Thêm đầu việc cho bản thân" onClose={() => { clearFeedback(); setFormOpen(false); }}>
        <OfficeForm className={styles.form} onSubmit={submitSelfTask}>
          <Field label="Tên đầu việc"><input name="title" required maxLength={160} /></Field>
          <Field label="Mô tả chi tiết"><textarea name="description" rows={5} /></Field>
          <Field label="Hạn xử lý"><input name="due" type="date" /></Field>
          <AttachmentField />
          <div className={styles.dialogActions}>
            <button className={styles.primary} disabled={saving}>Lưu đầu việc</button>
            <button type="button" className={styles.secondary} data-tone="danger" data-dismiss-dialog>Hủy</button>
          </div>
          {feedback}
        </OfficeForm>
      </Modal>

      <Modal open={Boolean(detailTask || detailTicket || detailContent)} wide
        title={detailContent ? 'Chi tiết nội dung' : 'Chi tiết đầu việc'} onClose={closeDetail}>
        {detailTask && !formOpen && feedback}
        {detailTask && <PersonalTaskDetail key={detailTask.id} account={account} task={detailTask} close={closeDetail} />}
        {detailTicket && <TicketDetail key={detailTicket.id} account={account} state={state} item={detailTicket} view="receiver" />}
        {detailContent && <ContentDetail key={detailContent.id} account={account} state={state} item={detailContent} workActions />}
      </Modal>
    </div>
  );
}

function PersonalTaskDetail({ account, task, close }: { account: Account; task: Task; close: () => void }) {
  const { run, edit, feedback } = useChange();
  const [adding, setAdding] = useState<'pointer' | 'keyboard'>();
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function updateTask(state: OperationsState, update: (row: Task) => Task) {
    const current = state.tasks.find((row) => row.id === task.id && row.owner === account.id);
    if (!current) throw new Error('Đầu việc không còn khả dụng.');
    return { ...state, tasks: state.tasks.map((row) => row === current ? update(row) : row) };
  }

  async function addInformation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSaving(true);
    const ok = await run(async (uploads) => {
      const note = textField(data, 'note');
      const attachments = await readAttachments(data, uploads);
      if (!note && !attachments.length) throw new Error('Nhập nội dung hoặc chọn ít nhất một tệp.');
      await saveOperationsChange((state) => updateTask(state, (current) => ({
        ...current,
        history: [...(current.history ?? []), {
          ...createHistory(account.id, 'Bổ sung thông tin')[0], note, attachments,
        }],
      })));
    }, 'Đã lưu thông tin bổ sung.');
    setSaving(false);
    if (ok) setAdding(undefined);
  }

  return (
    <div className={`${styles.detail} ${styles.stack}`}>
      <DetailHeader title={task.title} status={task.done ? 'done' : 'working'} />
      {task.description && <p className={styles.longNote}>{task.description}</p>}
      <p className={styles.hint}>Hạn xử lý · {task.due ? dayLabel(task.due) : 'Chưa đặt hạn'}</p>
      <FileLinks files={task.attachments} />
      <div className={styles.dialogActions}>
        <button type="button" className={styles.primary} onClick={() => {
          void edit((state) => updateTask(state, (current) => ({
            ...current, done: !task.done, status: task.done ? 'working' : 'done',
          })), task.done ? 'Đã mở lại đầu việc.' : 'Đã hoàn thành đầu việc.');
        }}>{task.done ? 'Mở lại' : 'Hoàn thành'}</button>
        <button type="button" className={styles.secondary} aria-expanded={Boolean(adding)}
          onClick={(event) => setAdding(adding ? undefined : event.detail > 0 ? 'pointer' : 'keyboard')}>
          Bổ sung thông tin
        </button>
        {task.done && <button type="button" className={styles.secondary} data-tone="danger" onClick={() => setConfirmDelete(true)}>Xóa</button>}
      </div>
      {adding && <OfficeForm className={styles.form} data-motion={adding} onSubmit={addInformation}>
        <ResponseFields />
        <div className={styles.dialogActions}>
          <button className={styles.primary} disabled={saving}>Lưu thông tin</button>
          <button className={styles.secondary} data-tone="danger" type="button" onClick={() => setAdding(undefined)}>Hủy</button>
        </div>
      </OfficeForm>}
      {confirmDelete && <div className={styles.form}>
        <p>Xóa đầu việc “{task.title}” cùng nội dung và tệp bổ sung?</p>
        <div className={styles.dialogActions}>
          <button type="button" className={styles.secondary} data-tone="danger" onClick={() => setConfirmDelete(false)}>Hủy</button>
          <button type="button" className={styles.secondary} data-tone="danger" onClick={async () => {
            if (await edit((state) => ({
              ...state, tasks: state.tasks.filter((row) => row.id !== task.id || row.owner !== account.id || !row.done),
            }))) close();
          }}>Xác nhận xóa</button>
        </div>
      </div>}
      {feedback}
      {Boolean(task.history?.length) && <History entries={task.history ?? []} />}
    </div>
  );
}
