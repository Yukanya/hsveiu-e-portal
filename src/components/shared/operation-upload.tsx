'use client';

import Image, { type ImageProps } from 'next/image';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { isUploadReference, readUpload } from '@/lib/operations/uploads';

function useUploadSource(source: string) {
  const stored = isUploadReference(source);
  const [resolved, setResolved] = useState<{ source: string; url: string | null }>();
  useEffect(() => {
    if (!stored) return;
    let disposed = false;
    let url: string | undefined;

    void readUpload(source).then((file) => {
      if (disposed) return;
      if (file) url = URL.createObjectURL(file);
      setResolved({ source, url: url ?? null });
    }).catch(() => {
      if (!disposed) setResolved({ source, url: null });
    });

    return () => {
      disposed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [source, stored]);

  if (!stored) return source;
  return resolved?.source === source ? resolved.url : undefined;
}

export function UploadImage({ src, ...props }: Omit<ComponentProps<'img'>, 'src'> & { src: string }) {
  const url = useUploadSource(src);
  // Browser uploads use object URLs, which the image optimizer cannot resolve.
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img {...props} src={url} alt={props.alt ?? ''} /> : null;
}

export function UploadNextImage({ src, alt, ...props }: Omit<ImageProps, 'src'> & { src: string }) {
  const url = useUploadSource(src);
  return url ? <Image {...props} src={url} alt={alt} unoptimized={isUploadReference(src) || props.unoptimized} /> : null;
}

export function UploadLink({ src, fileName, children, className }: {
  src: string;
  fileName: string;
  children: ReactNode;
  className?: string;
}) {
  const url = useUploadSource(src);
  if (!url) {
    return <span role="status">{url === null ? `Không tìm thấy tệp “${fileName}” trong trình duyệt.` : `Đang mở “${fileName}”…`}</span>;
  }
  return <a href={url} download={fileName} className={className}>{children}</a>;
}
