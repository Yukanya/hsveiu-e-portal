import React, { useMemo } from 'react';
import { encodeQrMatrix } from '@/lib/qr-code';

interface DeterministicQrCodeProps {
  value: string;
  size?: number;
  label?: string;
  className?: string;
}

const QUIET_ZONE = 3;

export function DeterministicQrCode({
  value,
  size = 96,
  label,
  className = '',
}: DeterministicQrCodeProps) {
  const { gridSize, pathData } = useMemo(() => {
    const matrix = encodeQrMatrix(value || 'HSV-EIU');
    const n = matrix.length;
    const segments: string[] = [];

    for (let r = 0; r < n; r += 1) {
      let c = 0;
      while (c < n) {
        if (!matrix[r][c]) {
          c += 1;
          continue;
        }
        let run = 1;
        while (c + run < n && matrix[r][c + run]) {
          run += 1;
        }
        segments.push(`M${c} ${r}h${run}v1h-${run}z`);
        c += run;
      }
    }

    return {
      gridSize: n,
      pathData: segments.join(''),
    };
  }, [value]);

  const totalSpan = gridSize + QUIET_ZONE * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`${-QUIET_ZONE} ${-QUIET_ZONE} ${totalSpan} ${totalSpan}`}
      role="img"
      aria-label={label || `Mã QR xác thực ${value}`}
      className={className}
      shapeRendering="crispEdges"
    >
      <rect
        x={-QUIET_ZONE}
        y={-QUIET_ZONE}
        width={totalSpan}
        height={totalSpan}
        fill="#FFFFFF"
      />
      <path d={pathData} fill="#02294E" />
    </svg>
  );
}
