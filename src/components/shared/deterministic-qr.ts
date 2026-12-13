import { createElement } from 'react';
import { QRCodeSVG } from 'qrcode.react';

interface DeterministicQrCodeProps {
  value: string;
  size?: number;
  label?: string;
  className?: string;
}

export function DeterministicQrCode({ value, size = 96, label, className }: DeterministicQrCodeProps) {
  // Maximum byte-mode payload at error correction M, version 40.
  if (!value || new TextEncoder().encode(value).length > 2331)
    return createElement('span', { role: 'alert' }, 'Không thể tạo mã QR. Kiểm tra hoặc rút ngắn liên kết.');
  return createElement(QRCodeSVG, {
    value,
    size,
    level: 'M',
    marginSize: 4,
    className,
    fgColor: '#02294E',
    role: 'img',
    'aria-label': label || 'Mã QR xác thực',
    title: label,
  });
}
