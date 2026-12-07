import { createElement, Fragment, type ReactNode } from 'react';
import { UploadImage } from '@/components/shared/operation-upload';
import { isUploadReference } from '@/lib/operations/uploads';
import type { EditorBlock } from '@/lib/operations/model';

const tagStyles: Record<string, string> = {
  h3: 'pt-1 text-lg font-bold text-[#133F68] font-eiu-display',
  p: 'max-w-prose whitespace-pre-line',
  blockquote: 'border border-slate-200 bg-[#FFFBF5] px-4 py-3 text-[#133F68] italic',
  ul: 'list-disc space-y-1 pl-6',
  ol: 'list-decimal space-y-1 pl-6',
  figure: 'space-y-2',
  figcaption: 'text-sm text-slate-600',
  a: 'font-medium text-[#0054A6] underline underline-offset-2',
  div: '', li: '', span: '', strong: '', b: '', em: '', i: '', u: '', br: '',
};

function safeUrl(value: string, image = false) {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (image && (isUploadReference(trimmed) || /^data:image\/(?:jpeg|png|webp|gif);base64,/i.test(trimmed))) return trimmed;
  try {
    const { protocol } = new URL(trimmed, 'https://eiu.edu.vn');
    if (protocol === 'https:' || protocol === 'http:') return trimmed;
  } catch {
    return undefined;
  }
}

function articleImage(key: string, source: string, alt: string) {
  const src = safeUrl(source, true);
  if (!src) return null;
  return <UploadImage key={key} src={src} alt={alt} loading="lazy" className="h-auto max-w-full" />;
}

function renderBlock(block: EditorBlock) {
  if (!block.text.trim()) return null;
  if (block.type === 'image') {
    const image = articleImage(block.id, block.text, block.caption || 'Ảnh minh họa');
    if (!image) return null;
    return <figure key={block.id} className={tagStyles.figure}>
      {image}
      {block.caption && <figcaption className={tagStyles.figcaption}>{block.caption}</figcaption>}
    </figure>;
  }
  if (block.type === 'bullets') {
    const lines = block.text.split('\n').map((line) => line.trim()).filter(Boolean);
    return <ul key={block.id} className={tagStyles.ul}>{lines.map((line, index) => <li key={index}>{line}</li>)}</ul>;
  }
  const tag = block.type === 'heading' ? 'h3' : block.type === 'quote' ? 'blockquote' : 'p';
  return createElement(tag, { key: block.id, className: tagStyles[tag] }, block.text);
}

function renderRichNode(node: ChildNode, key: string): ReactNode {
  if (node.nodeType === 3) return node.textContent;
  if (!(node instanceof HTMLElement)) return null;
  const tag = node.localName;
  if (['script', 'style', 'template', 'iframe'].includes(tag)) return null;
  if (tag === 'img') return articleImage(key, node.getAttribute('src') || '', node.getAttribute('alt') || 'Ảnh minh họa');

  const children = Array.from(node.childNodes, (child, index) => renderRichNode(child, `${key}-${index}`));
  const element = /^h[1-6]$/.test(tag) ? 'h3' : tag;
  if (!Object.hasOwn(tagStyles, element)) return <Fragment key={key}>{children}</Fragment>;
  if (element === 'br') return <br key={key} />;
  if (element === 'a') {
    const href = safeUrl(node.getAttribute('href') || '');
    return href ? <a key={key} href={href} className={tagStyles.a}>{children}</a> : <span key={key}>{children}</span>;
  }
  return createElement(element, { key, className: tagStyles[element] }, children);
}

export function RichContent({ blocks = [], html }: { blocks?: EditorBlock[]; html?: string }) {
  if (html && typeof document !== 'undefined') {
    // Parse in an inert template. Only the React elements constructed above reach the page.
    const template = document.createElement('template');
    template.innerHTML = html;
    return <div className="space-y-4 break-words text-slate-800">{
      Array.from(template.content.childNodes, (node, index) => renderRichNode(node, String(index)))
    }</div>;
  }
  const body = blocks.map(renderBlock).filter((node) => node !== null);
  return body.length > 0 ? <div className="space-y-4 break-words text-slate-800">{body}</div> : null;
}
