// =============================================================================
// BỘ MÃ HÓA QR CODE CHUẨN ISO/IEC 18004 (PURE TYPESCRIPT — ZERO DEPENDENCIES)
// Hỗ trợ chế độ Byte UTF-8, sửa lỗi Reed-Solomon mức M (15%), tự động chọn
// Version 1–10 (tối đa 213 byte UTF-8) và chấm điểm chọn mặt nạ tối ưu.
// =============================================================================

interface VersionSpec {
  ecCodewordsPerBlock: number;
  group1Blocks: number;
  group1DataCodewords: number;
  group2Blocks: number;
  group2DataCodewords: number;
  alignmentCenters: number[];
}

// Bảng thông số chuẩn ISO/IEC 18004 cho mức sửa lỗi M (ecFormatBits = 0b00), Version 1 -> 10
const VERSION_M_SPECS: Record<number, VersionSpec> = {
  1: {
    ecCodewordsPerBlock: 10,
    group1Blocks: 1,
    group1DataCodewords: 16,
    group2Blocks: 0,
    group2DataCodewords: 0,
    alignmentCenters: [],
  },
  2: {
    ecCodewordsPerBlock: 16,
    group1Blocks: 1,
    group1DataCodewords: 28,
    group2Blocks: 0,
    group2DataCodewords: 0,
    alignmentCenters: [6, 18],
  },
  3: {
    ecCodewordsPerBlock: 26,
    group1Blocks: 1,
    group1DataCodewords: 44,
    group2Blocks: 0,
    group2DataCodewords: 0,
    alignmentCenters: [6, 22],
  },
  4: {
    ecCodewordsPerBlock: 18,
    group1Blocks: 2,
    group1DataCodewords: 32,
    group2Blocks: 0,
    group2DataCodewords: 0,
    alignmentCenters: [6, 26],
  },
  5: {
    ecCodewordsPerBlock: 24,
    group1Blocks: 2,
    group1DataCodewords: 43,
    group2Blocks: 0,
    group2DataCodewords: 0,
    alignmentCenters: [6, 30],
  },
  6: {
    ecCodewordsPerBlock: 16,
    group1Blocks: 4,
    group1DataCodewords: 27,
    group2Blocks: 0,
    group2DataCodewords: 0,
    alignmentCenters: [6, 34],
  },
  7: {
    ecCodewordsPerBlock: 18,
    group1Blocks: 4,
    group1DataCodewords: 31,
    group2Blocks: 0,
    group2DataCodewords: 0,
    alignmentCenters: [6, 22, 38],
  },
  8: {
    ecCodewordsPerBlock: 22,
    group1Blocks: 2,
    group1DataCodewords: 38,
    group2Blocks: 2,
    group2DataCodewords: 39,
    alignmentCenters: [6, 24, 42],
  },
  9: {
    ecCodewordsPerBlock: 22,
    group1Blocks: 3,
    group1DataCodewords: 36,
    group2Blocks: 2,
    group2DataCodewords: 37,
    alignmentCenters: [6, 26, 46],
  },
  10: {
    ecCodewordsPerBlock: 26,
    group1Blocks: 4,
    group1DataCodewords: 43,
    group2Blocks: 1,
    group2DataCodewords: 44,
    alignmentCenters: [6, 28, 50],
  },
};

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function buildGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    const next = new Uint8Array(poly.length + 1);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function computeReedSolomonRemainder(
  data: Uint8Array,
  ecDegree: number
): Uint8Array {
  const generator = buildGeneratorPoly(ecDegree);
  const remainder = new Uint8Array(ecDegree);
  for (let i = 0; i < data.length; i += 1) {
    const factor = data[i] ^ remainder[0];
    remainder.copyWithin(0, 1);
    remainder[ecDegree - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecDegree; j += 1) {
        remainder[j] ^= gfMul(generator[j + 1], factor);
      }
    }
  }
  return remainder;
}

function pushBits(bits: number[], value: number, length: number) {
  for (let i = length - 1; i >= 0; i -= 1) {
    bits.push((value >>> i) & 1);
  }
}

function pickVersionForPayload(byteLength: number): number {
  for (let version = 1; version <= 10; version += 1) {
    const spec = VERSION_M_SPECS[version];
    const totalDataCodewords =
      spec.group1Blocks * spec.group1DataCodewords +
      spec.group2Blocks * spec.group2DataCodewords;
    const countIndicatorBits = version <= 9 ? 8 : 16;
    const neededBits = 4 + countIndicatorBits + byteLength * 8;
    if (neededBits <= totalDataCodewords * 8) {
      return version;
    }
  }
  return 10;
}

function encodeCodewords(bytes: Uint8Array, version: number): Uint8Array {
  const spec = VERSION_M_SPECS[version];
  const totalDataCodewords =
    spec.group1Blocks * spec.group1DataCodewords +
    spec.group2Blocks * spec.group2DataCodewords;
  const countIndicatorBits = version <= 9 ? 8 : 16;
  const maxPayloadBytes = Math.floor(
    (totalDataCodewords * 8 - 4 - countIndicatorBits) / 8
  );
  const safeBytes =
    bytes.length > maxPayloadBytes ? bytes.subarray(0, maxPayloadBytes) : bytes;

  const bits: number[] = [];
  // Byte mode indicator = 0100
  pushBits(bits, 0b0100, 4);
  pushBits(bits, safeBytes.length, countIndicatorBits);
  for (let i = 0; i < safeBytes.length; i += 1) {
    pushBits(bits, safeBytes[i], 8);
  }

  const capacityBits = totalDataCodewords * 8;
  const terminatorLen = Math.min(4, capacityBits - bits.length);
  pushBits(bits, 0, terminatorLen);
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const dataCodewords = new Uint8Array(totalDataCodewords);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let b = 0; b < 8; b += 1) {
      val = (val << 1) | bits[i + b];
    }
    dataCodewords[byteIdx] = val;
    byteIdx += 1;
  }

  const padBytes = [0xec, 0x11];
  let padToggle = 0;
  while (byteIdx < totalDataCodewords) {
    dataCodewords[byteIdx] = padBytes[padToggle & 1];
    padToggle += 1;
    byteIdx += 1;
  }

  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;

  for (let i = 0; i < spec.group1Blocks; i += 1) {
    const block = dataCodewords.subarray(
      offset,
      offset + spec.group1DataCodewords
    );
    offset += spec.group1DataCodewords;
    dataBlocks.push(block);
    ecBlocks.push(computeReedSolomonRemainder(block, spec.ecCodewordsPerBlock));
  }
  for (let i = 0; i < spec.group2Blocks; i += 1) {
    const block = dataCodewords.subarray(
      offset,
      offset + spec.group2DataCodewords
    );
    offset += spec.group2DataCodewords;
    dataBlocks.push(block);
    ecBlocks.push(computeReedSolomonRemainder(block, spec.ecCodewordsPerBlock));
  }

  const totalBlocks = spec.group1Blocks + spec.group2Blocks;
  const totalCodewords =
    totalDataCodewords + totalBlocks * spec.ecCodewordsPerBlock;
  const interleaved = new Uint8Array(totalCodewords);
  let outIdx = 0;
  const maxDataLen = Math.max(
    spec.group1DataCodewords,
    spec.group2DataCodewords
  );

  for (let col = 0; col < maxDataLen; col += 1) {
    for (let b = 0; b < dataBlocks.length; b += 1) {
      if (col < dataBlocks[b].length) {
        interleaved[outIdx] = dataBlocks[b][col];
        outIdx += 1;
      }
    }
  }
  for (let col = 0; col < spec.ecCodewordsPerBlock; col += 1) {
    for (let b = 0; b < ecBlocks.length; b += 1) {
      interleaved[outIdx] = ecBlocks[b][col];
      outIdx += 1;
    }
  }

  return interleaved;
}

function setFunctionModule(
  modules: boolean[][],
  isFunction: boolean[][],
  row: number,
  col: number,
  dark: boolean
) {
  const size = modules.length;
  if (row < 0 || row >= size || col < 0 || col >= size) return;
  modules[row][col] = dark;
  isFunction[row][col] = true;
}

function drawFinderPattern(
  modules: boolean[][],
  isFunction: boolean[][],
  centerRow: number,
  centerCol: number
) {
  for (let dy = -4; dy <= 4; dy += 1) {
    for (let dx = -4; dx <= 4; dx += 1) {
      const r = centerRow + dy;
      const c = centerCol + dx;
      const dist = Math.max(Math.abs(dx), Math.abs(dy));
      const dark = dist !== 2 && dist !== 4;
      setFunctionModule(modules, isFunction, r, c, dark);
    }
  }
}

function drawAlignmentPattern(
  modules: boolean[][],
  isFunction: boolean[][],
  centerRow: number,
  centerCol: number
) {
  for (let dy = -2; dy <= 2; dy += 1) {
    for (let dx = -2; dx <= 2; dx += 1) {
      const dist = Math.max(Math.abs(dx), Math.abs(dy));
      setFunctionModule(
        modules,
        isFunction,
        centerRow + dy,
        centerCol + dx,
        dist !== 1
      );
    }
  }
}

function drawFormatBits(
  modules: boolean[][],
  isFunction: boolean[][],
  mask: number
) {
  const size = modules.length;
  // Mức sửa lỗi M = 0b00
  const data = (0b00 << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i += 1) {
    rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  }
  const bits = ((data << 10) | rem) ^ 0x5412;
  const getBit = (idx: number) => ((bits >>> idx) & 1) === 1;

  // Bản sao 1 quanh góc trên-trái
  const row8Cols = [0, 1, 2, 3, 4, 5, 7, 8];
  for (let i = 0; i < row8Cols.length; i += 1) {
    setFunctionModule(modules, isFunction, 8, row8Cols[i], getBit(14 - i));
  }
  const col8Rows = [7, 5, 4, 3, 2, 1, 0];
  for (let i = 0; i < col8Rows.length; i += 1) {
    setFunctionModule(modules, isFunction, col8Rows[i], 8, getBit(6 - i));
  }

  // Bản sao 2 chia góc dưới-trái và trên-phải
  for (let i = 0; i < 7; i += 1) {
    setFunctionModule(modules, isFunction, size - 1 - i, 8, getBit(14 - i));
  }
  for (let i = 0; i < 8; i += 1) {
    setFunctionModule(modules, isFunction, 8, size - 8 + i, getBit(7 - i));
  }
  // Dark module cố định
  setFunctionModule(modules, isFunction, size - 8, 8, true);
}

function drawVersionBits(
  modules: boolean[][],
  isFunction: boolean[][],
  version: number
) {
  if (version < 7) return;
  const size = modules.length;
  let rem = version;
  for (let i = 0; i < 12; i += 1) {
    rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  }
  const bits = (version << 12) | rem;
  for (let i = 0; i < 18; i += 1) {
    const dark = ((bits >>> i) & 1) === 1;
    const a = size - 11 + (i % 3);
    const b = Math.floor(i / 3);
    setFunctionModule(modules, isFunction, a, b, dark);
    setFunctionModule(modules, isFunction, b, a, dark);
  }
}

function shouldFlipByMask(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return false;
  }
}

function computePenaltyScore(modules: boolean[][]): number {
  const size = modules.length;
  let penalty = 0;

  // Quy tắc 1: >= 5 ô liên tiếp cùng màu theo hàng/cột
  for (let r = 0; r < size; r += 1) {
    let runColor = modules[r][0];
    let runLen = 1;
    for (let c = 1; c < size; c += 1) {
      if (modules[r][c] === runColor) {
        runLen += 1;
        if (runLen === 5) penalty += 3;
        else if (runLen > 5) penalty += 1;
      } else {
        runColor = modules[r][c];
        runLen = 1;
      }
    }
  }
  for (let c = 0; c < size; c += 1) {
    let runColor = modules[0][c];
    let runLen = 1;
    for (let r = 1; r < size; r += 1) {
      if (modules[r][c] === runColor) {
        runLen += 1;
        if (runLen === 5) penalty += 3;
        else if (runLen > 5) penalty += 1;
      } else {
        runColor = modules[r][c];
        runLen = 1;
      }
    }
  }

  // Quy tắc 2: khối 2x2 cùng màu
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const color = modules[r][c];
      if (
        modules[r][c + 1] === color &&
        modules[r + 1][c] === color &&
        modules[r + 1][c + 1] === color
      ) {
        penalty += 3;
      }
    }
  }

  // Quy tắc 4: cân bằng tỷ lệ sáng/tối
  let darkCount = 0;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (modules[r][c]) darkCount += 1;
    }
  }
  const total = size * size;
  const k = Math.ceil(Math.abs(darkCount * 20 - total * 10) / total) - 1;
  if (k > 0) penalty += k * 10;

  return penalty;
}

export function encodeQrMatrix(input: string): boolean[][] {
  const normalized = input && input.trim().length > 0 ? input.trim() : 'HSV-EIU';
  const utf8Bytes = new TextEncoder().encode(normalized);
  const version = pickVersionForPayload(utf8Bytes.length);
  const size = 17 + version * 4;
  const spec = VERSION_M_SPECS[version];

  const baseModules: boolean[][] = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false)
  );
  const isFunction: boolean[][] = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false)
  );

  // 1. Vẽ 3 cụm định vị Finder + Timing
  drawFinderPattern(baseModules, isFunction, 3, 3);
  drawFinderPattern(baseModules, isFunction, 3, size - 4);
  drawFinderPattern(baseModules, isFunction, size - 4, 3);

  for (let i = 0; i < size; i += 1) {
    if (!isFunction[6][i]) {
      setFunctionModule(baseModules, isFunction, 6, i, i % 2 === 0);
    }
    if (!isFunction[i][6]) {
      setFunctionModule(baseModules, isFunction, i, 6, i % 2 === 0);
    }
  }

  // 2. Vẽ các cụm căn chỉnh Alignment (bỏ qua 3 góc trùng Finder)
  const centers = spec.alignmentCenters;
  for (let i = 0; i < centers.length; i += 1) {
    for (let j = 0; j < centers.length; j += 1) {
      const isCorner =
        (i === 0 && j === 0) ||
        (i === 0 && j === centers.length - 1) ||
        (i === centers.length - 1 && j === 0);
      if (!isCorner) {
        drawAlignmentPattern(baseModules, isFunction, centers[i], centers[j]);
      }
    }
  }

  // 3. Đặt sẵn vùng Format & Version để đánh dấu isFunction trước khi điền dữ liệu
  drawFormatBits(baseModules, isFunction, 0);
  drawVersionBits(baseModules, isFunction, version);

  // 4. Nén dữ liệu + Reed-Solomon và điền Zigzag từ phải sang trái
  const codewords = encodeCodewords(utf8Bytes, version);
  let bitIndex = 0;
  const totalBits = codewords.length * 8;
  let upward = true;

  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) {
      rightCol = 5;
    }
    for (let step = 0; step < size; step += 1) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx += 1) {
        const c = rightCol - dx;
        if (!isFunction[r][c]) {
          let dark = false;
          if (bitIndex < totalBits) {
            const cw = codewords[bitIndex >>> 3];
            dark = ((cw >>> (7 - (bitIndex & 7))) & 1) === 1;
            bitIndex += 1;
          }
          baseModules[r][c] = dark;
        }
      }
    }
    upward = !upward;
  }

  // 5. Thử cả 8 mặt nạ và chọn mặt nạ có điểm phạt thấp nhất
  let bestMask = 0;
  let bestPenalty = Number.POSITIVE_INFINITY;
  let bestMatrix = baseModules;

  for (let mask = 0; mask < 8; mask += 1) {
    const candidate = baseModules.map((row) => [...row]);
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (!isFunction[r][c] && shouldFlipByMask(mask, r, c)) {
          candidate[r][c] = !candidate[r][c];
        }
      }
    }
    drawFormatBits(candidate, isFunction, mask);
    const penalty = computePenaltyScore(candidate);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
      bestMatrix = candidate;
    }
  }

  drawFormatBits(bestMatrix, isFunction, bestMask);
  return bestMatrix;
}
