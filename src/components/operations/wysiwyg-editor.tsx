'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bold,
  Heading2,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Pilcrow,
  Quote,
  Sparkles,
  Trash2,
  Underline,
} from 'lucide-react';
import type { EditorBlock, EditorBlockType } from '@/lib/operations/model';
import { sanitizeRichHtml } from '@/lib/operations/workflows';
import { isUploadReference, MAX_UPLOAD_MB, readUpload } from '@/lib/operations/uploads';
import { readImageAttachment, styles } from './ui';

const BLOCK_LABELS: Record<EditorBlockType, string> = {
  heading: 'Tiêu đề mục',
  paragraph: 'Đoạn văn',
  bullets: 'Danh sách',
  quote: 'Trích dẫn',
  image: 'Ảnh minh họa',
};

function escapeHtml(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function blocksToHtml(blocks: EditorBlock[]): string {
  return blocks
    .map((block) => {
      if (block.type === 'heading') return `<h3>${escapeHtml(block.text)}</h3>`;
      if (block.type === 'quote') return `<blockquote>${escapeHtml(block.text)}</blockquote>`;
      if (block.type === 'bullets') {
        const items = block.text
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .map((l) => `<li>${escapeHtml(l)}</li>`)
          .join('');
        return items ? `<ul>${items}</ul>` : '';
      }
      if (block.type === 'image') {
        if (!block.text.trim()) return '';
        const cap = block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : '';
        return `<figure><img src="${escapeHtml(block.text)}" alt="${escapeHtml(block.caption || 'Ảnh minh họa')}" />${cap}</figure>`;
      }
      return `<p>${escapeHtml(block.text)}</p>`;
    })
    .filter(Boolean)
    .join('\n');
}

export function blocksToPlainText(blocks: EditorBlock[]): string {
  return blocks
    .map((b) => (b.type === 'image' ? b.caption || '' : b.text))
    .map((t) => t.trim())
    .filter(Boolean)
    .join('\n');
}

export function htmlToBlocks(html: string): EditorBlock[] {
  if (!html.trim()) return [{ id: crypto.randomUUID(), type: 'paragraph', text: '' }];
  if (typeof DOMParser === 'undefined') {
    const plain = html.replace(/<[^>]+>/g, '\n').trim();
    return [{ id: crypto.randomUUID(), type: 'paragraph', text: plain }];
  }
  const doc = new DOMParser().parseFromString(sanitizeRichHtml(html), 'text/html');
  const next: EditorBlock[] = [];
  for (const node of Array.from(doc.body.children)) {
    const tag = node.tagName.toLowerCase();
    if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
      next.push({ id: crypto.randomUUID(), type: 'heading', text: (node.textContent || '').trim() });
    } else if (tag === 'blockquote') {
      next.push({ id: crypto.randomUUID(), type: 'quote', text: (node.textContent || '').trim() });
    } else if (tag === 'ul' || tag === 'ol') {
      const lines = Array.from(node.querySelectorAll('li'))
        .map((li) => (li.textContent || '').trim())
        .filter(Boolean)
        .join('\n');
      next.push({ id: crypto.randomUUID(), type: 'bullets', text: lines });
    } else if (tag === 'figure' || tag === 'img') {
      const img = tag === 'img' ? (node as HTMLImageElement) : node.querySelector('img');
      const cap = node.querySelector('figcaption')?.textContent?.trim();
      if (img?.src) {
        next.push({
          id: crypto.randomUUID(),
          type: 'image',
          text: img.getAttribute('src') || '',
          caption: cap || img.alt || '',
        });
      }
    } else {
      const text = (node.textContent || '').trim();
      if (text) next.push({ id: crypto.randomUUID(), type: 'paragraph', text });
    }
  }
  if (!next.length) {
    const fallbackText = (doc.body.textContent || '').trim();
    return [{ id: crypto.randomUUID(), type: 'paragraph', text: fallbackText }];
  }
  return next;
}

function prepareCanvasHtml(raw: string): string {
  const safe = sanitizeRichHtml(raw).trim();
  if (!safe || safe === '<p></p>' || safe === '<p><br></p>') {
    return '<p><br></p>';
  }
  return safe;
}

// Keep the persistent reference in saved HTML and use temporary object URLs only in the editable DOM.
function canvasHtml(canvas: HTMLElement) {
  if (!canvas.querySelector('img[data-upload-reference]')) return sanitizeRichHtml(canvas.innerHTML);
  const copy = canvas.cloneNode(true) as HTMLElement;
  for (const image of copy.querySelectorAll<HTMLImageElement>('img[data-upload-reference]')) {
    const reference = image.dataset.uploadReference;
    if (reference && isUploadReference(reference)) image.setAttribute('src', reference);
    delete image.dataset.uploadReference;
  }
  return sanitizeRichHtml(copy.innerHTML);
}

function showCanvasHtml(canvas: HTMLElement, html: string, uploads: Map<string, Promise<string | undefined>>) {
  const template = document.createElement('template');
  template.innerHTML = html;
  for (const image of template.content.querySelectorAll('img')) {
    const reference = image.getAttribute('src');
    if (!reference || !isUploadReference(reference)) continue;
    image.dataset.uploadReference = reference;
    image.removeAttribute('src');

    let pending = uploads.get(reference);
    if (!pending) {
      pending = readUpload(reference).then((file) => file && URL.createObjectURL(file)).catch(() => undefined);
      uploads.set(reference, pending);
    }
    void pending.then((url) => {
      if (url && canvas.contains(image)) image.src = url;
    });
  }
  canvas.replaceChildren(template.content);
}

export function WysiwygModuleEditor({
  blocks,
  onBlocksChange,
  html,
  onHtmlChange,
  mode,
  onModeChange,
  onUploadingChange,
}: {
  blocks: EditorBlock[];
  onBlocksChange: (next: EditorBlock[]) => void;
  html: string;
  onHtmlChange: (next: string) => void;
  mode: 'module' | 'advanced';
  onModeChange: (next: 'module' | 'advanced') => void;
  onUploadingChange?: (pending: boolean) => void;
}) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const prevModeRef = useRef(mode);
  const uploadsRef = useRef(new Map<string, Promise<string | undefined>>());

  useEffect(() => {
    const uploads = uploadsRef.current;
    return () => {
      for (const pending of uploads.values()) {
        void pending.then((url) => { if (url) URL.revokeObjectURL(url); });
      }
      uploads.clear();
    };
  }, []);
  const [uploading, setUploading] = useState(false);
  const [moved, setMoved] = useState<{ id: string; target: number; direction: 'up' | 'down' }>();
  const [imageErrors, setImageErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const enteringAdvanced = prevModeRef.current !== 'advanced' && mode === 'advanced';
    prevModeRef.current = mode;
    if (mode !== 'advanced' || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const prepared = prepareCanvasHtml(html);
    if (enteringAdvanced || (document.activeElement !== canvas && canvasHtml(canvas) !== prepared)) {
      showCanvasHtml(canvas, prepared, uploadsRef.current);
    }

    if (enteringAdvanced) {
      const raf = requestAnimationFrame(() => {
        if (!canvasRef.current) return;
        canvasRef.current.focus();
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(canvasRef.current);
          range.collapse(false);
          selection.removeAllRanges();
          selection.addRange(range);
        }
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [mode, html]);

  function addBlock(type: EditorBlockType) {
    const next = [...blocks, { id: crypto.randomUUID(), type, text: '' }];
    onBlocksChange(next);
    onHtmlChange(blocksToHtml(next));
  }

  function updateBlock(id: string, patch: Partial<EditorBlock>) {
    const next = blocks.map((b) => (b.id === id ? { ...b, ...patch } : b));
    onBlocksChange(next);
    onHtmlChange(blocksToHtml(next));
  }

  function moveBlock(index: number, delta: -1 | 1, pointer: boolean) {
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return;
    setMoved(pointer ? { id: blocks[index].id, target, direction: delta < 0 ? 'up' : 'down' } : undefined);
    const copy = [...blocks];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onBlocksChange(copy);
    onHtmlChange(blocksToHtml(copy));
  }

  function removeBlock(id: string) {
    const next = blocks.filter((b) => b.id !== id);
    const ensured: EditorBlock[] = next.length
      ? next
      : [{ id: crypto.randomUUID(), type: 'paragraph', text: '' }];
    onBlocksChange(ensured);
    onHtmlChange(blocksToHtml(ensured));
  }

  function toggleMode() {
    setMoved(undefined);
    if (mode === 'module') {
      const hasBlockContent = blocks.some((b) => b.text.trim() || b.caption?.trim());
      const converted = hasBlockContent ? blocksToHtml(blocks) : html;
      onHtmlChange(prepareCanvasHtml(converted));
      onModeChange('advanced');
    } else {
      const safe = canvasRef.current ? canvasHtml(canvasRef.current) : sanitizeRichHtml(html);
      onHtmlChange(safe);
      onBlocksChange(htmlToBlocks(safe));
      onModeChange('module');
    }
  }

  function execCmd(command: string, value?: string) {
    if (!canvasRef.current) return;
    canvasRef.current.focus();
    document.execCommand(command, false, value);
    onHtmlChange(canvasHtml(canvasRef.current));
  }

  return (
    <fieldset className={styles.wysiwygShell} disabled={uploading}>
      {uploading && <p role="status" className={styles.hint}>Đang lưu ảnh vào trình duyệt…</p>}
      <div className={styles.wysiwygTopbar}>
        <span className="font-eiu-display text-xs font-extrabold uppercase text-[var(--eiu-navy-primary)]">
          {mode === 'module' ? 'Soạn theo khối' : 'Soạn thảo nâng cao'}
        </span>
        <button
          type="button"
          className={styles.filterPill}
          onClick={toggleMode}
        >
          <Sparkles size={14} aria-hidden="true" />
          {mode === 'module' ? 'Soạn thảo nâng cao' : 'Soạn theo khối'}
        </button>
      </div>

      {mode === 'module' ? (
        <div className={styles.wysiwygBlockList}>
          <div className={styles.wysiwygPalette}>
            <button type="button" className={styles.kanbanMiniBtn} onClick={() => addBlock('heading')}>
              <Heading2 size={13} className="inline mr-1" aria-hidden="true" />
              Tiêu đề mục
            </button>
            <button type="button" className={styles.kanbanMiniBtn} onClick={() => addBlock('paragraph')}>
              <Pilcrow size={13} className="inline mr-1" aria-hidden="true" />
              Đoạn văn
            </button>
            <button type="button" className={styles.kanbanMiniBtn} onClick={() => addBlock('bullets')}>
              <List size={13} className="inline mr-1" aria-hidden="true" />
              Danh sách
            </button>
            <button type="button" className={styles.kanbanMiniBtn} onClick={() => addBlock('quote')}>
              <Quote size={13} className="inline mr-1" aria-hidden="true" />
              Trích dẫn
            </button>
            <button type="button" className={styles.kanbanMiniBtn} onClick={() => addBlock('image')}>
              <ImageIcon size={13} className="inline mr-1" aria-hidden="true" />
              Ảnh minh họa
            </button>
          </div>

          {blocks.map((block, index) => (
            <div key={block.id} className={styles.wysiwygBlockCard}>
              <div className={styles.wysiwygBlockHead}>
                <span
                  key={index}
                  className={styles.wysiwygBlockLabel}
                  data-move={moved?.id === block.id && moved.target === index ? moved.direction : undefined}
                >
                  Khối {index + 1} · {BLOCK_LABELS[block.type]}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    className={styles.kanbanMiniBtn}
                    disabled={index === 0}
                    aria-label="Chuyển khối lên"
                    onClick={(event) => moveBlock(index, -1, event.detail > 0)}
                  >
                    <ArrowUp size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={styles.kanbanMiniBtn}
                    disabled={index === blocks.length - 1}
                    aria-label="Chuyển khối xuống"
                    onClick={(event) => moveBlock(index, 1, event.detail > 0)}
                  >
                    <ArrowDown size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={styles.kanbanMiniDanger}
                    aria-label="Xóa khối"
                    onClick={() => removeBlock(block.id)}
                  >
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {block.type === 'heading' && (
                <input
                  value={block.text}
                  onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                  placeholder="Nhập tiêu đề mục lớn…"
                  className="w-full border border-slate-300 rounded px-3 py-2 text-sm font-bold text-[var(--eiu-navy-primary)]"
                />
              )}

              {block.type === 'paragraph' && (
                <textarea
                  rows={3}
                  value={block.text}
                  onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                  placeholder="Nhập nội dung đoạn văn…"
                  className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
                />
              )}

              {block.type === 'bullets' && (
                <textarea
                  rows={3}
                  value={block.text}
                  onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                  placeholder="Mỗi dòng là một gạch đầu dòng…"
                  className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
                />
              )}

              {block.type === 'quote' && (
                <textarea
                  rows={2}
                  value={block.text}
                  onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                  placeholder="Nhập câu trích dẫn nhấn mạnh…"
                  className="w-full border border-slate-300 rounded px-3 py-2 text-sm italic font-eiu-serif"
                />
              )}

              {block.type === 'image' && (
                <div className="grid gap-2">
                  <div className={styles.formGrid}>
                    <input
                      value={isUploadReference(block.text) ? '' : block.text}
                      onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                      aria-label="Đường dẫn ảnh"
                      placeholder={isUploadReference(block.text) ? 'Đã chọn ảnh từ máy' : 'Dán URL ảnh hoặc chọn tệp bên cạnh…'}
                      className="border border-slate-300 rounded px-3 py-2 text-sm"
                    />
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp"
                      aria-label="Tải ảnh từ máy"
                      aria-invalid={Boolean(imageErrors[block.id]) || undefined}
                      aria-describedby={`image-hint-${block.id}${imageErrors[block.id] ? ` image-error-${block.id}` : ''}`}
                      onChange={async (event) => {
                        const input = event.currentTarget;
                        const file = input.files?.[0];
                        if (!file) return;
                        setImageErrors((errors) => ({ ...errors, [block.id]: '' }));
                        setUploading(true);
                        onUploadingChange?.(true);
                        try {
                          const image = await readImageAttachment(file);
                          if (input.isConnected && input.files?.[0] === file) updateBlock(block.id, { text: image.url });
                        } catch (error) {
                          if (!input.isConnected || input.files?.[0] !== file) return;
                          input.value = '';
                          const message = error instanceof Error ? error.message : 'Chưa tải được ảnh.';
                          setImageErrors((errors) => ({ ...errors, [block.id]: message }));
                        } finally {
                          setUploading(false);
                          onUploadingChange?.(false);
                        }
                      }}
                      className="border border-slate-300 rounded px-2 py-1.5 text-xs bg-white"
                    />
                  </div>
                  <p className={styles.hint} id={`image-hint-${block.id}`}>JPG, PNG hoặc WebP, tối đa {MAX_UPLOAD_MB} MB.</p>
                  {imageErrors[block.id] && <p className={styles.fieldError} id={`image-error-${block.id}`} role="alert">{imageErrors[block.id]}</p>}
                  <input
                    aria-label="Chú thích ảnh"
                    value={block.caption || ''}
                    onChange={(e) => updateBlock(block.id, { caption: e.target.value })}
                    placeholder="Chú thích ảnh (tùy chọn)"
                    className="border border-slate-300 rounded px-3 py-1.5 text-xs"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div>
          <div className={styles.wysiwygRichToolbar} role="toolbar" aria-label="Định dạng văn bản">
            {[
              { cmd: 'bold', title: 'In đậm', icon: <Bold size={14} aria-hidden="true" /> },
              { cmd: 'italic', title: 'In nghiêng', icon: <Italic size={14} aria-hidden="true" /> },
              { cmd: 'underline', title: 'Gạch chân', icon: <Underline size={14} aria-hidden="true" /> },
              { cmd: 'formatBlock', val: 'h3', title: 'Tiêu đề mục', icon: <Heading2 size={14} aria-hidden="true" /> },
              { cmd: 'insertUnorderedList', title: 'Danh sách chấm', icon: <List size={14} aria-hidden="true" /> },
              { cmd: 'insertOrderedList', title: 'Danh sách số', icon: <ListOrdered size={14} aria-hidden="true" /> },
              { cmd: 'formatBlock', val: 'blockquote', title: 'Trích dẫn', icon: <Quote size={14} aria-hidden="true" /> },
            ].map((tool) => (
              <button
                key={tool.title}
                type="button"
                className={styles.kanbanMiniBtn}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => execCmd(tool.cmd, tool.val)}
                title={tool.title}
                aria-label={tool.title}
              >
                {tool.icon}
              </button>
            ))}
            <button
              type="button"
              className={styles.kanbanMiniBtn}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                const url = window.prompt('Nhập đường dẫn liên kết (https://...)');
                if (url && /^https?:\/\//i.test(url.trim())) {
                  execCmd('createLink', url.trim());
                }
              }}
              title="Chèn liên kết"
              aria-label="Chèn liên kết"
            >
              <LinkIcon size={14} aria-hidden="true" />
            </button>
          </div>
          <div
            ref={canvasRef}
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-multiline="true"
            className={styles.wysiwygCanvas}
            aria-label="Vùng soạn thảo nâng cao"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              if (document.activeElement !== e.currentTarget) {
                e.currentTarget.focus();
              }
            }}
            onInput={(e) => onHtmlChange(canvasHtml(e.currentTarget))}
          />
        </div>
      )}
    </fieldset>
  );
}
