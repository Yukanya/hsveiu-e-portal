'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Paperclip, Plus } from 'lucide-react';
import { CertificatePreviewPhuLuc2 } from '@/components/shared/certificate-preview';
import { parseDdMmYyyy, getEventCardMeta } from '@/lib/domain-utils';
import { saveMemberChange } from '@/lib/operations/store';
import {
  certificateProgress,
  certificatesForMember,
  criteria,
  eventsForMember,
  volunteerTotal,
} from '@/lib/operations/member-data';
import { saveEvidence } from '@/lib/operations/member-social';
import { isPublicationHidden, localDay, type Criterion, type PrivateEvidence } from '@/lib/operations/model';
import {
  AttachmentField,
  Empty,
  Field,
  FileLinks,
  Go,
  Modal,
  OfficeForm,
  readAttachments,
  Section,
  styles,
  textField,
  useChange,
} from './ui';
import type { MemberProps } from './member-profile';
import css from './member.module.css';

export function Certificates({ state, member, initialId }: MemberProps & { initialId: string }) {
  const certs = certificatesForMember(state, member).sort(
    (a, b) => parseDdMmYyyy(b.decisionDate) - parseDdMmYyyy(a.decisionDate)
  );
  const [query, setQuery] = useState('');
  const [year, setYear] = useState('');
  const [selected, setSelected] = useState(initialId);
  const active = certs.find((row) => row.id === selected);
  const matching = certs.filter(
    (row) =>
      (!year || row.decisionDate.endsWith(year)) &&
      [row.eventTitle, row.decisionNumber, row.certCode].some((text) =>
        text.toLowerCase().includes(query.trim().toLowerCase())
      )
  );
  const present = state.registrations.filter(
    (row) =>
      row.memberId === member.id && row.status === 'present' && !certs.some((cert) => cert.eventId === row.eventId)
  );
  const pending = eventsForMember(state, member.id).filter((item) =>
    present.some((row) => row.eventId === item.id)
  );
  return (
    <div className={styles.stack}>
      <Section title="Giấy chứng nhận" side={<Go href="/tra-cuu-gcn">Tra cứu GCN</Go>}>
        <div className={css.filterFields}>
          <Field label="Tìm giấy chứng nhận">
            <input
              type="search"
              placeholder="Tên hoạt động, mã GCN, số quyết định"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </Field>
          <Field label="Năm cấp">
            <select value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="">Tất cả các năm</option>
              {[...new Set(certs.map((row) => row.decisionDate.slice(-4)))].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </Field>
        </div>
        {!matching.length && (
          <Empty>
            {certs.length ? 'Không có kết quả phù hợp.' : 'GCN sẽ xuất hiện sau khi có quyết định công nhận.'}
          </Empty>
        )}
        <ul className={styles.list}>
          {matching.map((cert) => (
            <li className={css.event} key={cert.id}>
              <div>
                <h3>{cert.eventTitle}</h3>
                <p>
                  {cert.certCode} · {cert.decisionNumber} · {cert.decisionDate}
                </p>
                <p>
                  {cert.roleTitle} · {cert.volunteerDays} ngày tình nguyện
                </p>
              </div>
              <button className={css.action} type="button" onClick={() => setSelected(cert.id)}>
                Xem GCN
              </button>
            </li>
          ))}
        </ul>
      </Section>
      {pending.length > 0 && (
        <Section title="Hoạt động chưa có GCN">
          <ul className={styles.list}>
            {pending.map((item) => (
              <li className={css.event} key={item.id}>
                <strong>{item.title}</strong>
                <span>{certificateProgress(state, member.id, item.id)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Modal open={!!active} title="Giấy chứng nhận" onClose={() => setSelected('')} wide>
        {active && (
          <div className={styles.stack}>
            <Go href={`/tra-cuu-gcn?q=${encodeURIComponent(active.certCode)}`}>Tra cứu và xác thực</Go>
            <CertificatePreviewPhuLuc2 cert={active} />
          </div>
        )}
      </Modal>
    </div>
  );
}

const guidance: Record<Criterion, string> = {
  'Đạo đức tốt': 'Ghi lại quá trình rèn luyện, các hoạt động tìm hiểu pháp luật và công tác Hội.',
  'Học tập tốt': 'Lưu kết quả học tập, nghiên cứu khoa học hoặc cuộc thi học thuật.',
  'Thể lực tốt': 'Lưu kết quả kiểm tra thể lực, giải đấu và hoạt động thể thao.',
  'Tình nguyện tốt': 'Đối chiếu giấy chứng nhận và lưu thêm minh chứng tham gia tình nguyện.',
  'Hội nhập tốt': 'Ghi lại hoạt động giao lưu, chứng chỉ ngoại ngữ và kỹ năng.',
};

function EvidenceEditor({
  member,
  entry,
  close,
}: Pick<MemberProps, 'member'> & { entry: PrivateEvidence; close: () => void }) {
  const { run, feedback } = useChange();
  const [busy, setBusy] = useState(false);
  return (
    <Modal open title={entry.criterion} onClose={close}>
      <OfficeForm
        className={styles.form}
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          setBusy(true);
          const ok = await run(async (uploads) => {
            const added = await readAttachments(data, uploads);
            const files = [...entry.files.filter((_, i) => data.has('keep' + i)), ...added];
            await saveMemberChange(member.id, (current, actor) =>
              saveEvidence(current, actor, {
                ...entry,
                title: textField(data, 'title'),
                note: textField(data, 'note'),
                files,
              })
            );
          }, '');
          setBusy(false);
          if (ok) close();
        }}
      >
        <Field label="Tên minh chứng">
          <input name="title" required defaultValue={entry.title} maxLength={180} />
        </Field>
        <Field label="Ghi chú">
          <textarea name="note" defaultValue={entry.note} maxLength={3000} />
        </Field>
        {entry.files.map((file, i) => (
          <label key={i} className={css.check}>
            <input type="checkbox" defaultChecked name={'keep' + i} />
            Giữ {file.name}
          </label>
        ))}
        <AttachmentField />
        {feedback}
        <button className={styles.primary} disabled={busy}>
          Lưu minh chứng
        </button>
      </OfficeForm>
    </Modal>
  );
}

export function PersonalNotebook({ state, member }: MemberProps) {
  const today = localDay();
  const schoolYear = Number(today.slice(0, 4)) - Number(Number(today.slice(5, 7)) < 9);
  const [year, setYear] = useState(schoolYear);
  const [edit, setEdit] = useState<PrivateEvidence>();
  const [remove, setRemove] = useState<PrivateEvidence>();
  const [now] = useState(() => Date.now());
  const { run, feedback } = useChange();
  const entries = (state.evidence ?? []).filter((row) => row.memberId === member.id);
  const years = [
    ...new Set([...entries.map((entry) => entry.year), ...Array.from({ length: 9 }, (_, i) => schoolYear + 1 - i)]),
  ].sort((a, b) => b - a);
  const all = eventsForMember(state, member.id);
  const suggestions = all
    .filter(
      (item) =>
        !isPublicationHidden(state, item.id) &&
        getEventCardMeta(item, { nowMs: now }).isOpen &&
        !state.registrations.some((row) => row.memberId === member.id && row.eventId === item.id)
    )
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
  const certs = certificatesForMember(state, member);
  return (
    <Section title="Sổ tay phấn đấu Sinh viên 5 tốt">
      <div className={css.filterFields}>
        <Field label="Năm học">
          <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((value) => (
              <option key={value} value={value}>
                {value} – {value + 1}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {criteria.map((criterion) => {
        const items = entries.filter((row) => row.year === year && row.criterion === criterion);
        const recommended = suggestions.find((event) => event.sv5tCriterion === criterion);
        return (
          <details key={criterion} className={css.criterion}>
            <summary
              onClick={(event) => {
                const details = event.currentTarget.parentElement;
                if (details) details.dataset.motion = event.detail > 0 ? 'pointer' : 'keyboard';
              }}
              onKeyDown={(event) => event.currentTarget.parentElement?.removeAttribute('data-motion')}
            >
              <strong>{criterion}</strong>
              <span>
                <Paperclip size={15} />
                {items.length} minh chứng
              </span>
            </summary>
            <div className={styles.stack}>
              <p>{guidance[criterion]}</p>
              {criterion === 'Tình nguyện tốt' && (
                <Link href="/portal?section=certificates" className={styles.inlineLink}>
                  {volunteerTotal(certs)} ngày đã công nhận trên GCN · Tất cả các năm
                </Link>
              )}
              {items.map((entry) => (
                <div className={css.evidence} key={entry.id}>
                  <h3>{entry.title}</h3>
                  <p className={css.prose}>{entry.note}</p>
                  <FileLinks files={entry.files} />
                  <div className={css.tools}>
                    <button type="button" className={css.action} onClick={() => setEdit(entry)}>
                      Chỉnh sửa
                    </button>
                    <button type="button" className={css.action} data-danger onClick={() => setRemove(entry)}>
                      Xóa
                    </button>
                  </div>
                </div>
              ))}
              <div className={css.tools}>
                <button
                  type="button"
                  className={css.primary}
                  onClick={() =>
                    setEdit({
                      id: crypto.randomUUID(),
                      year,
                      memberId: member.id,
                      criterion,
                      title: '',
                      note: '',
                      files: [],
                    })
                  }
                >
                  <Plus size={17} />
                  Thêm minh chứng
                </button>
                <Go href={`/su-kien?criteria=${encodeURIComponent(criterion)}`}>Tìm sự kiện phù hợp</Go>
              </div>
              {recommended && (
                <Go href={`/su-kien?event=${encodeURIComponent(recommended.id)}`}>Gợi ý · {recommended.title}</Go>
              )}
            </div>
          </details>
        );
      })}
      {edit && <EvidenceEditor member={member} entry={edit} close={() => setEdit(undefined)} />}
      <Modal open={!!remove} title="Xóa minh chứng?" onClose={() => setRemove(undefined)}>
        {remove && (
          <div className={styles.stack}>
            <p>{remove.title}</p>
            <button
              className={css.action}
              data-danger
              onClick={async () => {
                if (
                  await run(
                    () =>
                      saveMemberChange(member.id, (current, actor) => saveEvidence(current, actor, remove, true)),
                    ''
                  )
                )
                  setRemove(undefined);
              }}
            >
              Xác nhận xóa
            </button>
            {feedback}
          </div>
        )}
      </Modal>
    </Section>
  );
}
