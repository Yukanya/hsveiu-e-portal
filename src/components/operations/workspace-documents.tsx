'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Eye, Plus, Search } from 'lucide-react';
import { OFFICIAL_DOCUMENTS } from '@/data/mock-data';
import { AREAS, STATUS_LABELS, attachmentList, contentHistory, contentStatusLabel, dayLabel, isPublicationHidden, localDay } from '@/lib/operations/model';
import type { Account, Attachment, Content, OperationsState } from '@/lib/operations/model';
import { documentAuthorities, isSchoolDocumentIssuer, SCHOOL_DOCUMENT_ISSUERS } from '@/lib/operations/document-authorities';
import { saveOperationsChange } from '@/lib/operations/store';
import {
  canOperate,
  canSeeContent,
  contentActions,
  createHistory,
  transitionContent,
} from '@/lib/operations/workflows';
import type { DocFieldCategory, DocIssuingUnitCategory, DocTypeCategory } from '@/types';
import { OfficeForm,
  DetailAttributes,
  DetailHeader,
  Empty,
  Field,
  AttachmentField,
  FileLinks,
  History,
  Modal,
  Status,
  readAttachments,
  styles,
  textField,
  useChange,
} from './ui';
import { ReviewActions } from './workspace-review';

const DOC_TYPES: Array<{ id: 'ALL' | DocTypeCategory; label: string }> = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'KẾ HOẠCH', label: 'Kế hoạch' },
  { id: 'QUYẾT ĐỊNH', label: 'Quyết định' },
  { id: 'THÔNG BÁO', label: 'Thông báo' },
  { id: 'CÔNG VĂN', label: 'Công văn' },
  { id: 'TỜ TRÌNH', label: 'Tờ trình' },
  { id: 'BÁO CÁO', label: 'Báo cáo' },
  { id: 'BIÊN BẢN', label: 'Biên bản' },
  { id: 'HƯỚNG DẪN', label: 'Hướng dẫn' },
  { id: 'KHÁC', label: 'Khác' },
];

function documentTypeLabel(value: DocTypeCategory) {
  return DOC_TYPES.find((type) => type.id === value)?.label ?? value;
}

const DOC_FIELDS: DocFieldCategory[] = [
  'Tổ chức và Xây dựng Hội',
  'Tuyên giáo và Phong trào',
  'Sinh viên 5 Tốt',
  'Ngày tình nguyện và Giấy chứng nhận',
  'Khác',
];

const ISSUING_CATEGORIES: DocIssuingUnitCategory[] = [
  'Ban Thư ký HSV trường',
  'Ban Chấp hành HSV trường',
  'Ban Kiểm tra HSV trường',
  'Chi hội',
  'Câu lạc bộ/Đội/Nhóm',
  'HSV TP.HCM',
  'Trung ương HSV',
  'Khác',
];

interface UnifiedDocRow {
  id: string;
  documentNumber: string;
  signedDate: string;
  effectiveDate: string;
  title: string;
  docType: DocTypeCategory;
  field: DocFieldCategory;
  issuingBody: string;
  advisingBody?: string;
  signerName: string;
  signerTitle: string;
  summary: string;
  scope: 'internal' | 'public';
  statusKey?: keyof typeof STATUS_LABELS;
  sourceContent?: Content;
  files?: Attachment[];
}

export function DocumentsPanel({
  account,
  state,
  initialId,
}: {
  account: Account;
  state: OperationsState;
  initialId?: string;
}) {
  const isOperator = canOperate(account, 'vphsv');
  const { run, edit, feedback } = useChange();
  const [typeFilter, setTypeFilter] = useState<'ALL' | DocTypeCategory>('ALL');
  const [fieldFilter, setFieldFilter] = useState<'ALL' | DocFieldCategory>('ALL');
  const [scopeFilter, setScopeFilter] = useState<'all' | UnifiedDocRow['scope']>('all');
  const [keyword, setKeyword] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [direction, setDirection] = useState<'out' | 'in'>('out');
  const [visibilityDraft, setVisibilityDraft] = useState<'public' | 'internal'>('public');
  const [saving, setSaving] = useState(false);
  const [viewedId, setViewedId] = useState<string | null>(initialId || null);

  const eofficeDocs: UnifiedDocRow[] = state.content
    .filter((item) => item.kind === 'document' && canSeeContent(state, account, item))
    .map((item) => ({
      id: item.id,
      documentNumber: item.number || 'Chưa cấp số',
      signedDate: dayLabel(item.date),
      effectiveDate: item.effectiveDate ? dayLabel(item.effectiveDate) : 'Chưa xác định',
      title: item.title,
      docType: item.docType || 'KHÁC',
      field: item.docField || 'Khác',
      ...documentAuthorities(item),
      signerName: item.signerName || '',
      signerTitle: item.signerTitle || '',
      summary: item.description,
      scope: item.visibility === 'public' && item.status === 'published' && !isPublicationHidden(state, item.id) ? 'public' : 'internal',
      statusKey: item.status,
      sourceContent: item,
      files: attachmentList(item.attachments, item.attachment),
    }));

  const portalDocs: UnifiedDocRow[] = OFFICIAL_DOCUMENTS.map((doc) => ({
    id: doc.id,
    documentNumber: doc.documentNumber,
    signedDate: doc.signedDate,
    effectiveDate: doc.effectiveDate,
    title: doc.title,
    docType: doc.docType,
    field: doc.field,
    ...documentAuthorities(doc),
    signerName: doc.signerName,
    signerTitle: doc.signerTitle,
    summary: doc.summary,
    scope: 'public',
    files: attachmentList(doc.attachments, doc.attachmentName ? { name: doc.attachmentName, url: doc.fileUrl } : undefined),
  }));

  const combined = [...eofficeDocs, ...portalDocs];

  const q = keyword.trim().toLowerCase();
  const filtered = combined.filter((row) => {
    if (scopeFilter !== 'all' && row.scope !== scopeFilter) return false;
    if (typeFilter !== 'ALL' && row.docType !== typeFilter) return false;
    if (fieldFilter !== 'ALL' && row.field !== fieldFilter) return false;
    if (
      q &&
      !row.title.toLowerCase().includes(q) &&
      !row.documentNumber.toLowerCase().includes(q) &&
      !row.issuingBody.toLowerCase().includes(q) &&
      !row.advisingBody?.toLowerCase().includes(q)
    )
      return false;
    return true;
  });

  const activeDoc = viewedId ? combined.find((d) => d.id === viewedId) || null : null;

  async function createDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const id = `vb-${crypto.randomUUID().slice(0, 8)}`;
    setSaving(true);
    const ok = await run(async (uploads) => {
      const title = textField(data, 'title');
      const number = textField(data, 'number');
      if (!title || !number) throw new Error('Nhập đầy đủ số ký hiệu và trích yếu văn bản.');
      const category = textField(data, 'issuingUnitCategory') as DocIssuingUnitCategory;
      const incomingIssuer = textField(data, 'issuingBody');
      if (direction === 'out' && !isSchoolDocumentIssuer(category)) throw new Error('Chọn cơ quan ban hành.');
      if (direction === 'in' && !incomingIssuer) throw new Error('Nhập cơ quan ban hành ghi trên văn bản đến.');
      const issuingBody = direction === 'out' && isSchoolDocumentIssuer(category)
        ? SCHOOL_DOCUMENT_ISSUERS[category] : incomingIssuer;
      const attachments = await readAttachments(data, uploads);
      const content: Content = {
        id,
        kind: 'document',
        title,
        number,
        docType: (data.get('docType') as DocTypeCategory) || 'KHÁC',
        docField: (data.get('docField') as DocFieldCategory) || 'Khác',
        date: textField(data, 'date') || localDay(),
        effectiveDate: textField(data, 'effectiveDate') || undefined,
        issuingBody,
        issuingUnitCategory: category,
        advisingBody: textField(data, 'advisingBody') || undefined,
        signerName: textField(data, 'signerName'),
        signerTitle: textField(data, 'signerTitle'),
        direction,
        visibility: visibilityDraft,
        status: visibilityDraft === 'internal' ? 'internal' : 'draft',
        description: textField(data, 'description'),
        attachments,
        history: createHistory(
          account.id,
          visibilityDraft === 'internal' ? 'Lưu văn bản nội bộ' : 'Tạo bản nháp văn bản công khai'
        ),
      };
      await saveOperationsChange((current) => {
        if (!canOperate(account, 'vphsv')) throw new Error('Tài khoản chưa có quyền tạo văn bản.');
        return { ...current, content: [content, ...current.content] };
      });
    }, 'Đã lưu văn bản mới.');
    setSaving(false);
    if (ok) {
      form.reset();
      setCreateOpen(false);
      setViewedId(id);
    }
  }

  return (
    <div className={styles.stack}>
      <div className={styles.panel}>
        <div className={styles.panelHead}>
          <h2>Sổ văn bản và kho lưu trữ</h2>
          {isOperator && (
            <button type="button" className={styles.primary} onClick={() => { setDirection('out'); setCreateOpen(true); }}>
              <Plus size={16} aria-hidden="true" />
              Tạo mới văn bản
            </button>
          )}
        </div>

        {/* Bộ lọc loại văn bản đồng bộ với /van-ban */}
        <div className={styles.filterRow} role="group" aria-label="Lọc theo loại văn bản">
          {DOC_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              className={styles.filterPill}
              aria-pressed={typeFilter === t.id}
              onClick={() => setTypeFilter(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className={`${styles.padded} border-b border-slate-200 bg-white`}>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <label className={`${styles.field} md:col-span-2`}>
              <span>Tìm kiếm văn bản</span>
              <div className="relative">
                <input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Nhập số ký hiệu, trích yếu hoặc tên cơ quan…"
                />
                <Search
                  size={15}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            </label>
            <label className={styles.field}>
              <span>Lĩnh vực</span>
              <select
                value={fieldFilter}
                onChange={(e) => setFieldFilter(e.target.value as 'ALL' | DocFieldCategory)}
              >
                <option value="ALL">Tất cả lĩnh vực</option>
                {DOC_FIELDS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.field}>
              <span>Phạm vi kho</span>
              <select
                value={scopeFilter}
                onChange={(e) => setScopeFilter(e.target.value as 'all' | UnifiedDocRow['scope'])}
              >
                <option value="all">Tất cả văn bản</option>
                <option value="internal">Nội bộ</option>
                <option value="public">Công khai</option>
              </select>
            </label>
          </div>
        </div>

        {feedback && <div className={styles.padded}>{feedback}</div>}

        <div className={styles.tableWrap} role="region" aria-label="Bảng sổ văn bản" tabIndex={0}>
          {filtered.length ? (
            <table className={`${styles.table} min-w-[52rem]`}>
              <thead>
                <tr>
                  <th className="text-center w-14" scope="col">STT</th>
                  <th className="text-center w-32" scope="col">Số ký hiệu</th>
                  <th className="text-center w-28" scope="col">Loại văn bản</th>
                  <th className="text-center w-32 leading-tight" scope="col">
                    Ngày
                    <br />
                    ban hành
                  </th>
                  <th className="text-center" scope="col">Trích yếu</th>
                  <th className="text-center w-28" scope="col">Trạng thái</th>
                  <th className="text-center w-28" scope="col">Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((doc, idx) => (
                  <tr key={`${doc.id}-${idx}`}>
                    <td className="text-center"><span className="eiu-serif-number">{idx + 1}</span></td>
                    <td className="text-center min-w-32 font-bold text-[var(--eiu-navy-primary)]"><span className="eiu-serif-code">{doc.documentNumber}</span></td>
                    <td className="text-center whitespace-nowrap">{documentTypeLabel(doc.docType)}</td>
                    <td className="text-center"><span className="eiu-serif-date">{doc.signedDate}</span></td>
                    <td>
                      <div className="font-semibold text-[var(--eiu-navy-deep)]">{doc.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {doc.field}{doc.issuingBody && ` · ${doc.issuingBody}`}
                      </div>
                    </td>
                    <td className="text-center">
                      <Status value={doc.scope === 'public' ? 'published' : 'internal'} label={doc.scope === 'public' ? 'Công khai' : 'Nội bộ'} />
                    </td>
                    <td className="text-center">
                      <button
                        type="button"
                        className={`${styles.secondary} whitespace-nowrap`}
                        aria-label={`Chi tiết ${doc.documentNumber}`}
                        aria-haspopup="dialog"
                        onClick={() => setViewedId(doc.id)}
                      >
                        <Eye size={16} aria-hidden="true" />
                        Chi tiết
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty>Không tìm thấy văn bản phù hợp với bộ lọc.</Empty>
          )}
        </div>
      </div>

      {/* Modal tạo mới văn bản đầy đủ trường /van-ban */}
      <Modal
        open={createOpen}
        wide
        title="Tạo mới văn bản"
        onClose={() => setCreateOpen(false)}
      >
        <OfficeForm className={styles.form} onSubmit={createDocument}>
          <div className={styles.formGrid}>
            <Field label="Số ký hiệu">
              <input name="number" placeholder="Ví dụ: 18/KH-HSV" required />
            </Field>
            <Field label="Loại văn bản">
              <select name="docType" defaultValue="THÔNG BÁO">
                {DOC_TYPES.filter((t) => t.id !== 'ALL').map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Trích yếu văn bản">
            <input name="title" placeholder="Nhập trích yếu nội dung chính xác theo thể thức" required />
          </Field>
          <div className={styles.formGrid}>
            <Field label="Lĩnh vực">
              <select name="docField" defaultValue="Tổ chức và Xây dựng Hội">
                {DOC_FIELDS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Loại sổ">
              <select name="direction" value={direction} onChange={(event) => setDirection(event.target.value === 'in' ? 'in' : 'out')}>
                <option value="out">Văn bản đi</option>
                <option value="in">Văn bản đến</option>
              </select>
            </Field>
          </div>
          <div className={styles.formGrid}>
            <Field label="Ngày ban hành">
              <input type="date" name="date" defaultValue={localDay()} required />
            </Field>
            <Field label="Ngày hiệu lực">
              <input type="date" name="effectiveDate" />
            </Field>
          </div>
          {direction === 'in' && (
            <Field label="Cơ quan ban hành">
              <input name="issuingBody" placeholder="Nhập tên cơ quan ghi trên văn bản đến" required />
            </Field>
          )}
          <div className={styles.formGrid}>
            {direction === 'out' ? (
              <Field label="Cơ quan ban hành">
                <select key="outgoing-issuer" name="issuingUnitCategory" defaultValue="Ban Thư ký HSV trường" required>
                  {Object.entries(SCHOOL_DOCUMENT_ISSUERS).map(([category, name]) => (
                    <option key={category} value={category}>{name}</option>
                  ))}
                </select>
              </Field>
            ) : (
              <Field label="Nhóm cơ quan ban hành">
                <select key="incoming-issuer" name="issuingUnitCategory" defaultValue="Khác">
                  {ISSUING_CATEGORIES.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Cơ quan tham mưu">
              <select name="advisingBody" defaultValue="">
                <option value="">Chọn cơ quan tham mưu nếu có</option>
                {Object.values(AREAS).map((name) => <option key={name}>{name}</option>)}
              </select>
            </Field>
          </div>
          <div className={styles.formGrid}>
            <Field label="Người ký">
              <input name="signerName" placeholder="Ví dụ: Trương Châu Phước Lộc" />
            </Field>
            <Field label="Chức vụ người ký">
              <input name="signerTitle" placeholder="Ví dụ: Chủ tịch HSV trường" />
            </Field>
          </div>
          <Field label="Phạm vi hiển thị">
            <select
              name="visibility"
              value={visibilityDraft}
              onChange={(e) => setVisibilityDraft(e.target.value === 'internal' ? 'internal' : 'public')}
            >
              <option value="public">Văn bản công khai (qua duyệt để đăng lên Cổng thông tin)</option>
              <option value="internal">Văn bản nội bộ E-Office</option>
            </select>
          </Field>
          <Field label="Tóm tắt nội dung văn bản">
            <textarea name="description" rows={3} placeholder="Nêu khái quát nội dung, đối tượng áp dụng…" required />
          </Field>
          <AttachmentField />
          <div className={styles.dialogActions}>
            <button type="submit" className={styles.primary} disabled={saving}>
              {saving ? 'Đang lưu…' : visibilityDraft === 'internal' ? 'Lưu văn bản nội bộ' : 'Lưu bản nháp công khai'}
            </button>
            <button type="button" className={styles.secondary} data-tone="danger" data-dismiss-dialog>
              Hủy
            </button>
          </div>
        </OfficeForm>
      </Modal>

      {/* Modal xem văn bản & tác nghiệp */}
      <Modal
        open={Boolean(activeDoc)}
        wide
        title="Thông tin chi tiết văn bản"
        onClose={() => setViewedId(null)}
      >
        {activeDoc && (
          <div className={`${styles.stack} ${styles.detail}`}>
            <DetailHeader
              title={activeDoc.title}
              status={activeDoc.statusKey || 'published'}
              label={activeDoc.sourceContent ? contentStatusLabel(state, activeDoc.sourceContent) : 'Công khai'}
            />
            <DetailAttributes>
              <div>
                <dt>Số ký hiệu</dt>
                <dd><span className="eiu-serif-code">{activeDoc.documentNumber}</span></dd>
              </div>
              <div>
                <dt>Loại văn bản</dt>
                <dd>{documentTypeLabel(activeDoc.docType)}</dd>
              </div>
              <div>
                <dt>Ngày ban hành</dt>
                <dd><span className="eiu-serif-date">{activeDoc.signedDate}</span></dd>
              </div>
              <div>
                <dt>Ngày hiệu lực</dt>
                <dd><span className="eiu-serif-date">{activeDoc.effectiveDate}</span></dd>
              </div>
              <div>
                <dt>Cơ quan ban hành</dt>
                <dd>{activeDoc.issuingBody || 'Chưa xác định'}</dd>
              </div>
              <div>
                <dt>Cơ quan tham mưu</dt>
                <dd>{activeDoc.advisingBody || 'Chưa ghi nhận'}</dd>
              </div>
              <div>
                <dt>Lĩnh vực</dt>
                <dd>{activeDoc.field}</dd>
              </div>
              <div>
                <dt>Phạm vi</dt>
                <dd>{activeDoc.scope === 'public' ? 'Công khai' : 'Nội bộ'}</dd>
              </div>
              {activeDoc.signerName && (
                <div className="sm:col-span-2">
                  <dt>Người ký</dt>
                  <dd>{activeDoc.signerName}{activeDoc.signerTitle && ` (${activeDoc.signerTitle})`}</dd>
                </div>
              )}
            </DetailAttributes>

            <p>{activeDoc.summary}</p>
            <FileLinks files={activeDoc.files} />

            {activeDoc.sourceContent && (
              <>
                <ReviewActions
                  actions={contentActions(state, account, activeDoc.sourceContent)}
                  change={(action, note) =>
                    edit(
                      (current) => transitionContent(current, account, activeDoc.sourceContent!.id, action, note),
                      'Đã cập nhật trạng thái văn bản.'
                    )
                  }
                />
                {activeDoc.scope === 'public' && (
                  <Link className={styles.inlineLink} href={`/van-ban?document=${activeDoc.id}`}>
                    Xem trên trang Văn bản công khai <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                )}
                <History entries={contentHistory(activeDoc.sourceContent)} />
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
