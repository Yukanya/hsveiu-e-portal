'use client';

import { useEffect, useState, type FormEvent, type MouseEvent } from 'react';
import { Download, Eye, Hourglass, Pencil, Plus } from 'lucide-react';
import {
  activityTypes,
  activityScales,
  activityWorkbook,
  metricNames,
  saveActivity,
} from '@/lib/operations/activity-register';
import {
  dayLabel,
  localDay,
  type Account,
  type ActivityEntry,
  type OperationsState,
} from '@/lib/operations/model';
import {
  DetailAttributes,
  Empty,
  Field,
  Modal,
  OfficeForm,
  Section,
  styles,
  textField,
  useChange,
} from './ui';

const options = (values: Record<number, string>) => {
  const order = values === activityTypes ? [3, 2, 1] : [3, 1, 6, 2, 4, 7, 5];
  return order.map((id) => (
    <option key={id} value={id}>
      {values[id]}
    </option>
  ));
};
function ActivityForm({ account, row, saved, changes }: {
  account: Account;
  row?: ActivityEntry;
  saved: () => void;
  changes: ReturnType<typeof useChange>;
}) {
  const { edit, feedback } = changes;
  const [metrics, setMetrics] = useState([row?.metrics[0]?.name ?? '', row?.metrics[1]?.name ?? '']);
  const [id] = useState(() => row?.id ?? crypto.randomUUID());
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (key: string) => textField(data, key);
    const links = (key: string) =>
      value(key)
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
    const entry: ActivityEntry = {
      id,
      updatedAt: row?.updatedAt ?? '',
      type: Number(value('type')),
      scale: Number(value('scale')),
      title: value('title'),
      organizer: value('organizer'),
      partner: value('partner'),
      start: value('start'),
      end: value('end'),
      participants: value('participants') ? Number(value('participants')) : NaN,
      budget: value('budget') ? Number(value('budget')) : undefined,
      documents: links('documents'),
      evidence: links('evidence'),
      summary: value('summary'),
      evaluation: value('evaluation'),
      metrics: metrics.map((name, index) => (name ? { name, value: Number(value('value' + index)) } : null)),
    };
    if (await edit((current) => saveActivity(current, account, entry), 'Đã lưu hoạt động.', form)) saved();
  }
  return (
    <OfficeForm className={styles.form} onSubmit={submit}>
      <div className={styles.formGrid}>
        <Field label="Loại hoạt động">
          <select name="type" required defaultValue={row?.type ?? 3}>
            {options(activityTypes)}
          </select>
        </Field>
        <Field label="Quy mô hoạt động">
          <select name="scale" required defaultValue={row?.scale ?? 3}>
            {options(activityScales)}
          </select>
        </Field>
      </div>
      <Field label="Tên hoạt động">
        <input name="title" defaultValue={row?.title} required />
      </Field>
      <div className={styles.formGrid}>
        <Field label="Đơn vị tổ chức">
          <input name="organizer" defaultValue={row?.organizer} required />
        </Field>
        <Field label="Đơn vị phối hợp">
          <input name="partner" defaultValue={row?.partner} />
        </Field>
        <Field label="Ngày bắt đầu">
          <input type="date" name="start" defaultValue={row?.start} required />
        </Field>
        <Field label="Ngày kết thúc">
          <input type="date" name="end" defaultValue={row?.end} required />
        </Field>
        <Field label="Số lượng tham gia">
          <input
            type="number"
            name="participants"
            min="0"
            step="1"
            defaultValue={row?.participants}
            required
          />
        </Field>
        <Field label="Tổng kinh phí (VNĐ)">
          <input type="number" name="budget" min="0" step="1" defaultValue={row?.budget} />
        </Field>
        <Field label="Link văn bản">
          <textarea
            name="documents"
            placeholder="Mỗi dòng một đường dẫn"
            defaultValue={row?.documents.join('\n')}
            required
          />
        </Field>
        <Field label="Link minh chứng">
          <textarea
            name="evidence"
            placeholder="Mỗi dòng một đường dẫn"
            defaultValue={row?.evidence.join('\n')}
            required
          />
        </Field>
      </div>
      {metrics.map((metric, index) => (
        <div key={index} className={styles.formGrid}>
          <Field label={'Số liệu khác ' + (index + 1)}>
            <select
              name={'metric' + index}
              value={metric}
              onChange={(event) =>
                setMetrics(metrics.map((name, i) => (i === index ? event.target.value : name)))
              }
            >
              <option value="">Không có</option>
              {metricNames.map((name) => (
                <option key={name} disabled={metrics[1 - index] === name}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
          <Field label={'Giá trị chỉ tiêu ' + (index + 1)}>
            <input
              key={metric}
              type="number"
              name={'value' + index}
              min="0"
              step="1"
              disabled={!metric}
              required={!!metric}
              defaultValue={row?.metrics.find((m) => m?.name === metric)?.value}
            />
          </Field>
        </div>
      ))}
      <Field label="Tóm tắt hoạt động" support={<small className={styles.hint}>Tối đa 7.000 ký tự.</small>}>
        <textarea name="summary" maxLength={7000} defaultValue={row?.summary} required />
      </Field>
      <Field label="Đánh giá hiệu quả hoạt động">
        <textarea name="evaluation" defaultValue={row?.evaluation} required />
      </Field>
      {feedback}
      <div className={styles.actions}>
        <button className={styles.primary}>Lưu hoạt động</button>
      </div>
    </OfficeForm>
  );
}

export function ActivityRegister({ state, account }: { state: OperationsState; account: Account }) {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [scale, setScale] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [dialog, setDialog] = useState<{ mode: 'edit' | 'view'; row?: ActivityEntry }>();
  const changes = useChange();
  const { run, feedback, clearFeedback } = changes;
  const [phase, setPhase] = useState<'idle' | 'pending' | 'exporting'>('idle');
  const busy = phase !== 'idle';
  const exporting = phase === 'exporting';
  const [pointer, setPointer] = useState(false);
  useEffect(() => {
    if (phase !== 'pending') return;
    const timer = window.setTimeout(() => setPhase((current) => current === 'pending' ? 'exporting' : current), 160);
    return () => window.clearTimeout(timer);
  }, [phase]);
  const rows = state.activityRegister
    .filter(
      (r) =>
        r.title.toLocaleLowerCase('vi').includes(query.trim().toLocaleLowerCase('vi')) &&
        (!type || r.type === Number(type)) &&
        (!scale || r.scale === Number(scale)) &&
        (!start || r.end >= start) &&
        (!end || r.start <= end)
    )
    .sort((a, b) => b.start.localeCompare(a.start) || a.title.localeCompare(b.title, 'vi'));
  const row = dialog?.row;
  const dates = (r: ActivityEntry) =>
    r.start === r.end ? dayLabel(r.start) : dayLabel(r.start) + ' – ' + dayLabel(r.end);
  async function download(event: MouseEvent<HTMLButtonElement>) {
    setPointer(event.detail > 0);
    setPhase('pending');
    try {
      await run(
        async () => {
          const { default: writeExcel } = await import('write-excel-file/browser');
          await writeExcel(activityWorkbook(rows)).toFile('Hoat-dong-' + localDay() + '.xlsx');
        },
        'Đã xuất ' + rows.length + ' hoạt động.'
      );
    } finally {
      setPhase('idle');
    }
  }
  return (
    <Section
      title="Sổ hoạt động"
      side={
        <div className={styles.actions}>
          <button className={styles.secondary} disabled={busy || !rows.length} onClick={download}
            aria-busy={busy} aria-label={busy ? 'Đang xuất…' : 'Xuất Excel'}>
            <span className={styles.exportIcons} data-motion={pointer ? 'pointer' : undefined} aria-hidden="true">
              <Download size={16} data-visible={!exporting} />
              <Hourglass size={16} data-visible={exporting} />
            </span>
            <span className={styles.exportLabels} aria-hidden="true">
              <span data-visible={!exporting}>Xuất Excel</span>
              <span data-visible={exporting}>Đang xuất…</span>
            </span>
          </button>
          <button className={styles.primary} onClick={() => { clearFeedback(); setDialog({ mode: 'edit' }); }}>
            <Plus size={16} />
            Thêm hoạt động
          </button>
        </div>
      }
    >
      <div className={styles.padded}>
        <div className={styles.registerFilters}>
          <Field label="Tìm hoạt động">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tên hoạt động"
            />
          </Field>
          <Field label="Loại hoạt động">
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">Tất cả</option>
              {options(activityTypes)}
            </select>
          </Field>
          <Field label="Quy mô">
            <select value={scale} onChange={(e) => setScale(e.target.value)}>
              <option value="">Tất cả</option>
              {options(activityScales)}
            </select>
          </Field>
          <Field label="Từ ngày">
            <input
              type="date"
              max={end || undefined}
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </Field>
          <Field label="Đến ngày">
            <input
              type="date"
              min={start || undefined}
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </Field>
        </div>
        {dialog?.mode !== 'edit' && feedback}
      </div>
      {rows.length ? (
        <div className={styles.tableWrap}>
          <table className={styles.table + ' ' + styles.activityTable}>
            <thead>
              <tr>
                {[
                  'Tên hoạt động',
                  'Loại hoạt động',
                  'Quy mô',
                  'Đơn vị tổ chức',
                  'Thời gian',
                  'Số người',
                  'Chi tiết',
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <th scope="row">
                    <button
                      className={styles.activityName}
                      onClick={() => setDialog({ mode: 'view', row: r })}
                    >
                      {r.title}
                    </button>
                  </th>
                  <td>{activityTypes[r.type]}</td>
                  <td>{activityScales[r.scale]}</td>
                  <td>{r.organizer}</td>
                  <td>{dates(r)}</td>
                  <td>{r.participants}</td>
                  <td>
                    <button className={styles.secondary} onClick={() => setDialog({ mode: 'view', row: r })}>
                      <Eye size={15} />
                      Chi tiết
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>
          {state.activityRegister.length ? 'Không có hoạt động phù hợp bộ lọc.' : 'Chưa ghi nhận hoạt động.'}
        </Empty>
      )}
      <Modal
        open={!!dialog}
        wide
        title={dialog?.mode === 'view' ? row!.title : row ? 'Chỉnh sửa hoạt động' : 'Thêm hoạt động'}
        onClose={() => { clearFeedback(); setDialog(undefined); }}
      >
        {dialog?.mode === 'edit' ? (
          <ActivityForm changes={changes} account={account} row={row} saved={() => setDialog(undefined)} />
        ) : (
          row && (
            <div className={styles.stack}>
              <DetailAttributes>
                {Object.entries({
                  'Loại hoạt động': activityTypes[row.type],
                  'Quy mô': activityScales[row.scale],
                  'Đơn vị tổ chức': row.organizer,
                  'Đơn vị phối hợp': row.partner || '—',
                  'Thời gian': dates(row),
                  'Số lượng tham gia': row.participants,
                  'Tổng kinh phí (VNĐ)': row.budget?.toLocaleString('vi') ?? '—',
                  ...Object.fromEntries(row.metrics.flatMap((m) => (m ? [[m.name, m.value]] : []))),
                }).map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </DetailAttributes>
              {[
                ['Tóm tắt hoạt động', row.summary],
                ['Đánh giá hiệu quả hoạt động', row.evaluation],
              ].map(([label, value]) => (
                <div key={label}>
                  <strong>{label}</strong>
                  <p className={styles.preserveLines}>{value}</p>
                </div>
              ))}
              {[
                { label: 'Link văn bản', links: row.documents },
                { label: 'Link minh chứng', links: row.evidence },
              ].map((group) => (
                <div key={group.label}>
                  <strong>{group.label}</strong>
                  {group.links.map((url, i) => (
                    <div key={i}>
                      <a className={styles.inlineLink} href={url} target="_blank" rel="noreferrer">
                        {url}
                      </a>
                    </div>
                  ))}
                </div>
              ))}
              <button className={styles.primary} onClick={() => { clearFeedback(); setDialog({ mode: 'edit', row }); }}>
                <Pencil size={15} />
                Chỉnh sửa
              </button>
            </div>
          )
        )}
      </Modal>
    </Section>
  );
}
