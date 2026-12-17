import { RichMotifKind, RichShapeKind } from '../types/ticket';

export function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function seededRand(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hexRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 200, g: 180, b: 140 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function colAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function drawRule(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 1.5
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

export function drawPerfLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  dash = [4, 5],
  width = 1.6
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

export function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  maxSize: number,
  minSize: number,
  fontBuilder: (size: number) => string,
  align: CanvasTextAlign = 'center'
) {
  let size = maxSize;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  while (size > minSize) {
    ctx.font = fontBuilder(size);
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  }
  ctx.font = fontBuilder(size);
  ctx.fillText(text, x, y, maxWidth);
}

export function drawWrappedFittedTitle(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  maxWidth: number,
  maxHeight: number,
  fontBuilder: (size: number) => string,
  maxSize: number,
  minSize: number,
  lineHeightRatio = 1.08
) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return;

  for (let size = maxSize; size >= minSize; size -= 2) {
    ctx.font = fontBuilder(size);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);

    const lineH = size * lineHeightRatio;
    const totalH = lines.length * lineH;
    const fitsWidth = lines.every((l) => ctx.measureText(l).width <= maxWidth * 1.02);
    if (fitsWidth && totalH <= maxHeight && lines.length <= 3) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const startY = cy - ((lines.length - 1) * lineH) / 2;
      lines.forEach((line, idx) => {
        ctx.fillText(line, cx, startY + idx * lineH, maxWidth);
      });
      return;
    }
  }

  ctx.font = fontBuilder(minSize);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy, maxWidth);
}

export function drawBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  seedStr: string,
  vertical = false
) {
  const rand = seededRand(hashStr(seedStr + 'barcode'));
  ctx.save();
  ctx.fillStyle = color;
  if (!vertical) {
    let cur = 0;
    while (cur < w) {
      const barW = 1.2 + Math.floor(rand() * 3.4);
      const gap = 1.4 + Math.floor(rand() * 2.5);
      if (cur + barW <= w) {
        ctx.fillRect(x + cur, y, barW, h);
      }
      cur += barW + gap;
    }
  } else {
    let cur = 0;
    while (cur < h) {
      const barH = 1.2 + Math.floor(rand() * 3.2);
      const gap = 1.4 + Math.floor(rand() * 2.5);
      if (cur + barH <= h) {
        ctx.fillRect(x, y + cur, w, barH);
      }
      cur += barH + gap;
    }
  }
  ctx.restore();
}

export function drawStampBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  label: string,
  color: string,
  angleDeg = -8
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.strokeStyle = colAlpha(color, 0.78);
  ctx.fillStyle = colAlpha(color, 0.78);
  ctx.lineWidth = 2;
  ctx.font = '700 12px "Courier Prime", monospace';
  const tw = Math.max(46, ctx.measureText(label.toUpperCase()).width + 18);
  const th = 24;
  ctx.strokeRect(-tw / 2, -th / 2, tw, th);
  ctx.lineWidth = 0.8;
  ctx.strokeRect(-tw / 2 + 3, -th / 2 + 3, tw - 6, th - 6);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.toUpperCase(), 0, 1, tw - 10);
  ctx.restore();
}

export function drawAirmailStripes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
  band: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const step = 22;
  for (let px = x - h; px < x + w + h; px += step) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(px, y + h);
    ctx.lineTo(px + 8, y + h);
    ctx.lineTo(px + 8 + h * 0.75, y);
    ctx.lineTo(px + h * 0.75, y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = band;
    ctx.beginPath();
    ctx.moveTo(px + 11, y + h);
    ctx.lineTo(px + 19, y + h);
    ctx.lineTo(px + 19 + h * 0.75, y);
    ctx.lineTo(px + 11 + h * 0.75, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawDecoCorners(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  size = 18
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  const corners = [
    { cx: x, cy: y, dx: 1, dy: 1 },
    { cx: x + w, cy: y, dx: -1, dy: 1 },
    { cx: x + w, cy: y + h, dx: -1, dy: -1 },
    { cx: x, cy: y + h, dx: 1, dy: -1 },
  ];
  corners.forEach(({ cx, cy, dx, dy }) => {
    ctx.beginPath();
    ctx.moveTo(cx + dx * size, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * size);
    ctx.moveTo(cx + dx * (size * 0.65), cy + dy * 5);
    ctx.lineTo(cx + dx * 5, cy + dy * 5);
    ctx.lineTo(cx + dx * 5, cy + dy * (size * 0.65));
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx + dx * 5, cy + dy * 5, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  });
  ctx.restore();
}

export function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.4;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawStarDivider(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  color: string,
  starRadius = 6,
  lineWidth = 1.4
) {
  const cx = (x1 + x2) / 2;
  const gap = starRadius * 2.2;
  drawRule(ctx, x1, y, cx - gap, y, color, lineWidth);
  drawRule(ctx, cx + gap, y, x2, y, color, lineWidth);
  drawFivePointStar(ctx, cx, y, starRadius, color);
}

export function drawFlankedHeading(
  ctx: CanvasRenderingContext2D,
  text: string,
  x1: number,
  x2: number,
  y: number,
  color: string,
  fontBuilder: (size: number) => string,
  maxSize = 15,
  minSize = 9,
  lineWidth = 1.3
) {
  const clean = text.trim().toUpperCase();
  const maxW = Math.max(40, x2 - x1 - 48);
  let size = maxSize;
  while (size > minSize) {
    ctx.font = fontBuilder(size);
    if (ctx.measureText(clean).width <= maxW) break;
    size -= 1;
  }
  ctx.font = fontBuilder(size);
  const tw = Math.min(maxW, ctx.measureText(clean).width);
  const cx = (x1 + x2) / 2;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clean, cx, y, maxW);

  const lineGap = tw / 2 + 12;
  if (cx - lineGap > x1 + 8) {
    drawRule(ctx, x1, y, cx - lineGap, y, colAlpha(color, 0.72), lineWidth);
    drawRule(ctx, cx + lineGap, y, x2, y, colAlpha(color, 0.72), lineWidth);
  }
}

export function drawHeavyDottedPerf(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  dotRadius = 2.1,
  spacing = 11
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(2, Math.floor(dist / spacing));
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ctx.beginPath();
    ctx.arc(x1 + dx * t, y1 + dy * t, dotRadius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawDistressedBannerBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bgColor: string,
  speckleColor: string,
  seedStr: string
) {
  const rand = seededRand(hashStr(seedStr + 'banner-distress'));
  ctx.save();
  ctx.fillStyle = bgColor;
  ctx.fillRect(x, y, w, h);

  // Authentic letterpress ink starvation / texture speckles inside dark ink block
  const count = Math.floor((w * h) / 42);
  for (let i = 0; i < count; i++) {
    const sx = x + rand() * w;
    const sy = y + rand() * h;
    const sw = 0.7 + rand() * 2.4;
    const sh = 0.6 + rand() * 1.4;
    ctx.fillStyle = colAlpha(speckleColor, 0.08 + rand() * 0.16);
    ctx.fillRect(sx, sy, sw, sh);
  }
  ctx.restore();
}

export function drawGuillocheBorder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  ink: string,
  accent: string
) {
  ctx.save();
  // Outer hairline frame + inner frame
  ctx.strokeStyle = colAlpha(ink, 0.78);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x, y, w, h);
  ctx.strokeRect(x + 12, y + 12, w - 24, h - 24);

  // Braided wave ribbon between outer & inner border
  ctx.strokeStyle = colAlpha(accent, 0.65);
  ctx.lineWidth = 1.1;
  const amp = 4.2;
  const midOff = 6;

  // Top & Bottom wave
  for (let phase = 0; phase < 2; phase++) {
    ctx.beginPath();
    for (let px = x + 12; px <= x + w - 12; px += 4) {
      const wy = y + midOff + Math.sin(px * 0.28 + phase * Math.PI) * amp;
      if (px === x + 12) ctx.moveTo(px, wy);
      else ctx.lineTo(px, wy);
    }
    ctx.stroke();

    ctx.beginPath();
    for (let px = x + 12; px <= x + w - 12; px += 4) {
      const wy = y + h - midOff + Math.sin(px * 0.28 + phase * Math.PI) * amp;
      if (px === x + 12) ctx.moveTo(px, wy);
      else ctx.lineTo(px, wy);
    }
    ctx.stroke();
  }

  // Left & Right wave
  for (let phase = 0; phase < 2; phase++) {
    ctx.beginPath();
    for (let py = y + 12; py <= y + h - 12; py += 4) {
      const wx = x + midOff + Math.sin(py * 0.28 + phase * Math.PI) * amp;
      if (py === y + 12) ctx.moveTo(wx, py);
      else ctx.lineTo(wx, py);
    }
    ctx.stroke();

    ctx.beginPath();
    for (let py = y + 12; py <= y + h - 12; py += 4) {
      const wx = x + w - midOff + Math.sin(py * 0.28 + phase * Math.PI) * amp;
      if (py === y + 12) ctx.moveTo(wx, py);
      else ctx.lineTo(wx, py);
    }
    ctx.stroke();
  }

  // Corner rosette flourishes
  const corners = [
    [x + 19, y + 19],
    [x + w - 19, y + 19],
    [x + w - 19, y + h - 19],
    [x + 19, y + h - 19],
  ];
  corners.forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.strokeStyle = colAlpha(ink, 0.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = colAlpha(accent, 0.85);
    ctx.fill();
  });
  ctx.restore();
}

export function drawPaperFoldPatina(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  ink: string,
  wearIntensity: number
) {
  if (wearIntensity < 12) return;
  const alpha = (wearIntensity / 100) * 0.14;
  ctx.save();
  ctx.strokeStyle = colAlpha(ink, alpha);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 0);
  ctx.lineTo(w * 0.494, h);
  ctx.moveTo(0, h * 0.51);
  ctx.lineTo(w, h * 0.498);
  ctx.stroke();
  ctx.restore();
}

// Build die-cut path for any of the 12 RichShapeKind values in both horizontal and vertical orientations
export function buildRichTicketPath(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  shape: RichShapeKind,
  wearIntensity: number,
  seed: number
) {
  const rand = seededRand(seed);
  const wear = wearIntensity / 100;
  const jit = () => (rand() - 0.5) * 1.8 * wear;
  const isVertical = h > w;

  ctx.beginPath();

  const addEyeletSubpath = () => {
    if (isVertical) {
      ctx.moveTo(w / 2 + 16, 42);
      ctx.arc(w / 2, 42, 16, 0, Math.PI * 2, true);
    } else {
      ctx.moveTo(42 + 16, h / 2);
      ctx.arc(42, h / 2, 16, 0, Math.PI * 2, true);
    }
  };

  if (shape === 'luggage-tag') {
    const ch = 44;
    const r = 12;
    if (!isVertical) {
      ctx.moveTo(ch, 0);
      ctx.lineTo(w - r, 0);
      ctx.quadraticCurveTo(w, 0, w, r);
      ctx.lineTo(w, h - r);
      ctx.quadraticCurveTo(w, h, w - r, h);
      ctx.lineTo(ch, h);
      ctx.lineTo(0, h - ch);
      ctx.lineTo(0, ch);
      ctx.closePath();
    } else {
      ctx.moveTo(ch, 0);
      ctx.lineTo(w - ch, 0);
      ctx.lineTo(w, ch);
      ctx.lineTo(w, h - r);
      ctx.quadraticCurveTo(w, h, w - r, h);
      ctx.lineTo(r, h);
      ctx.quadraticCurveTo(0, h, 0, h - r);
      ctx.lineTo(0, ch);
      ctx.closePath();
    }
    addEyeletSubpath();
    return;
  }

  if (shape === 'arch-top') {
    const ar = Math.min(w, h) * 0.16;
    const r = 10;
    ctx.moveTo(ar, 0);
    ctx.lineTo(w - ar, 0);
    ctx.quadraticCurveTo(w, 0, w, ar);
    ctx.lineTo(w, h - r);
    ctx.quadraticCurveTo(w, h, w - r, h);
    ctx.lineTo(r, h);
    ctx.quadraticCurveTo(0, h, 0, h - r);
    ctx.lineTo(0, ar);
    ctx.quadraticCurveTo(0, 0, ar, 0);
    ctx.closePath();
    return;
  }

  if (shape === 'chamfer') {
    const ch = 28;
    ctx.moveTo(ch, 0);
    ctx.lineTo(w - ch, 0);
    ctx.lineTo(w, ch);
    ctx.lineTo(w, h - ch);
    ctx.lineTo(w - ch, h);
    ctx.lineTo(ch, h);
    ctx.lineTo(0, h - ch);
    ctx.lineTo(0, ch);
    ctx.closePath();
    return;
  }

  if (shape === 'stepped-deco') {
    const s1 = 16;
    const s2 = 14;
    ctx.moveTo(s1 + s2, 0);
    ctx.lineTo(w - s1 - s2, 0);
    ctx.lineTo(w - s1 - s2, s2);
    ctx.lineTo(w - s1, s2);
    ctx.lineTo(w - s1, s1 + s2);
    ctx.lineTo(w, s1 + s2);
    ctx.lineTo(w, h - s1 - s2);
    ctx.lineTo(w - s1, h - s1 - s2);
    ctx.lineTo(w - s1, h - s2);
    ctx.lineTo(w - s1 - s2, h - s2);
    ctx.lineTo(w - s1 - s2, h);
    ctx.lineTo(s1 + s2, h);
    ctx.lineTo(s1 + s2, h - s2);
    ctx.lineTo(s1, h - s2);
    ctx.lineTo(s1, h - s1 - s2);
    ctx.lineTo(0, h - s1 - s2);
    ctx.lineTo(0, s1 + s2);
    ctx.lineTo(s1, s1 + s2);
    ctx.lineTo(s1, s2);
    ctx.lineTo(s1 + s2, s2);
    ctx.closePath();
    return;
  }

  if (shape === 'corner-notch' || shape === 'scallop-corner') {
    const cr = 24;
    const count = shape === 'scallop-corner' ? Math.max(8, Math.round(w / 34)) : 0;
    ctx.moveTo(cr, 0);
    if (count > 0) {
      const span = w - cr * 2;
      const step = span / count;
      for (let i = 0; i < count; i++) {
        ctx.quadraticCurveTo(cr + (i + 0.5) * step, -4 + jit(), cr + (i + 1) * step, 0);
      }
    } else {
      ctx.lineTo(w - cr, 0);
    }
    ctx.arc(w, 0, cr, Math.PI, Math.PI * 0.5, true);
    ctx.lineTo(w, h - cr);
    ctx.arc(w, h, cr, Math.PI * 1.5, Math.PI, true);
    if (count > 0) {
      const span = w - cr * 2;
      const step = span / count;
      for (let i = count - 1; i >= 0; i--) {
        ctx.quadraticCurveTo(cr + (i + 0.5) * step, h + 4 + jit(), cr + i * step, h);
      }
    } else {
      ctx.lineTo(cr, h);
    }
    ctx.arc(0, h, cr, 0, Math.PI * 1.5, true);
    ctx.lineTo(0, cr);
    ctx.arc(0, 0, cr, Math.PI * 0.5, 0, true);
    ctx.closePath();
    return;
  }

  if (shape === 'four-notch') {
    const nr = 24;
    ctx.moveTo(0, 0);
    ctx.lineTo(w / 2 - nr, 0);
    ctx.arc(w / 2, 0, nr, Math.PI, 0, true);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h / 2 - nr);
    ctx.arc(w, h / 2, nr, Math.PI * 1.5, Math.PI * 0.5, true);
    ctx.lineTo(w, h);
    ctx.lineTo(w / 2 + nr, h);
    ctx.arc(w / 2, h, nr, 0, Math.PI, true);
    ctx.lineTo(0, h);
    ctx.lineTo(0, h / 2 + nr);
    ctx.arc(0, h / 2, nr, Math.PI * 0.5, Math.PI * 1.5, true);
    ctx.closePath();
    return;
  }

  if (shape === 'stub-cut' || shape === 'boarding-stub') {
    const notch = 16;
    const cutPos = shape === 'boarding-stub' ? (isVertical ? h * 0.72 : w * 0.72) : (isVertical ? h * 0.24 : w * 0.24);
    ctx.moveTo(10, 0);
    if (!isVertical) {
      ctx.lineTo(cutPos - notch, 0);
      ctx.arc(cutPos, 0, notch, Math.PI, 0, true);
      ctx.lineTo(w - 10, 0);
      ctx.quadraticCurveTo(w, 0, w, 10);
      ctx.lineTo(w, h - 10);
      ctx.quadraticCurveTo(w, h, w - 10, h);
      ctx.lineTo(cutPos + notch, h);
      ctx.arc(cutPos, h, notch, 0, Math.PI, true);
      ctx.lineTo(10, h);
      ctx.quadraticCurveTo(0, h, 0, h - 10);
      ctx.lineTo(0, 10);
      ctx.quadraticCurveTo(0, 0, 10, 0);
    } else {
      ctx.lineTo(w - 10, 0);
      ctx.quadraticCurveTo(w, 0, w, 10);
      ctx.lineTo(w, cutPos - notch);
      ctx.arc(w, cutPos, notch, Math.PI * 1.5, Math.PI * 0.5, true);
      ctx.lineTo(w, h - 10);
      ctx.quadraticCurveTo(w, h, w - 10, h);
      ctx.lineTo(10, h);
      ctx.quadraticCurveTo(0, h, 0, h - 10);
      ctx.lineTo(0, cutPos + notch);
      ctx.arc(0, cutPos, notch, Math.PI * 0.5, Math.PI * 1.5, true);
      ctx.lineTo(0, 10);
      ctx.quadraticCurveTo(0, 0, 10, 0);
    }
    ctx.closePath();
    return;
  }

  if (shape === 'ribbon-notch') {
    const cr = 18;
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w - cr, h / 2);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.lineTo(cr, h / 2);
    ctx.closePath();
    return;
  }

  if (shape === 'serrated-corner-notch') {
    const cr = 24;
    const tooth = 11;
    const depth = 5;
    if (!isVertical) {
      const teeth = Math.max(10, Math.floor((h - cr * 2) / tooth));
      const span = (h - cr * 2) / teeth;
      ctx.moveTo(cr, 0);
      ctx.lineTo(w - cr, 0);
      ctx.arc(w, 0, cr, Math.PI, Math.PI * 0.5, true);
      for (let i = 0; i < teeth; i++) {
        const y0 = cr + i * span;
        ctx.lineTo(w - depth, y0 + span * 0.5);
        ctx.lineTo(w, y0 + span);
      }
      ctx.arc(w, h, cr, Math.PI * 1.5, Math.PI, true);
      ctx.lineTo(cr, h);
      ctx.arc(0, h, cr, 0, Math.PI * 1.5, true);
      for (let i = teeth - 1; i >= 0; i--) {
        const y0 = cr + i * span;
        ctx.lineTo(depth, y0 + span * 0.5);
        ctx.lineTo(0, y0);
      }
      ctx.arc(0, 0, cr, Math.PI * 0.5, 0, true);
    } else {
      const teeth = Math.max(10, Math.floor((w - cr * 2) / tooth));
      const span = (w - cr * 2) / teeth;
      ctx.moveTo(cr, 0);
      for (let i = 0; i < teeth; i++) {
        const x0 = cr + i * span;
        ctx.lineTo(x0 + span * 0.5, depth);
        ctx.lineTo(x0 + span, 0);
      }
      ctx.arc(w, 0, cr, Math.PI, Math.PI * 0.5, true);
      ctx.lineTo(w, h - cr);
      ctx.arc(w, h, cr, Math.PI * 1.5, Math.PI, true);
      for (let i = teeth - 1; i >= 0; i--) {
        const x0 = cr + i * span;
        ctx.lineTo(x0 + span * 0.5, h - depth);
        ctx.lineTo(x0, h);
      }
      ctx.arc(0, h, cr, 0, Math.PI * 1.5, true);
      ctx.lineTo(0, cr);
      ctx.arc(0, 0, cr, Math.PI * 0.5, 0, true);
    }
    ctx.closePath();
    return;
  }

  if (shape === 'serrated-four-notch') {
    const nr = 18;
    const tooth = 11;
    const depth = 5;
    if (!isVertical) {
      const topLimit = h / 2 - nr;
      const botStart = h / 2 + nr;
      const halfTeeth = Math.max(4, Math.floor(topLimit / tooth));
      const span = topLimit / halfTeeth;

      ctx.moveTo(0, 0);
      ctx.lineTo(w / 2 - nr, 0);
      ctx.arc(w / 2, 0, nr, Math.PI, 0, true);
      ctx.lineTo(w, 0);
      for (let i = 0; i < halfTeeth; i++) {
        const y0 = i * span;
        ctx.lineTo(w - depth, y0 + span * 0.5);
        ctx.lineTo(w, y0 + span);
      }
      ctx.arc(w, h / 2, nr, -Math.PI / 2, Math.PI / 2, true);
      for (let i = 0; i < halfTeeth; i++) {
        const y0 = botStart + i * span;
        ctx.lineTo(w - depth, y0 + span * 0.5);
        ctx.lineTo(w, y0 + span);
      }
      ctx.lineTo(w / 2 + nr, h);
      ctx.arc(w / 2, h, nr, 0, Math.PI, true);
      ctx.lineTo(0, h);
      for (let i = halfTeeth - 1; i >= 0; i--) {
        const y0 = botStart + i * span;
        ctx.lineTo(depth, y0 + span * 0.5);
        ctx.lineTo(0, y0);
      }
      ctx.arc(0, h / 2, nr, Math.PI / 2, -Math.PI / 2, true);
      for (let i = halfTeeth - 1; i >= 0; i--) {
        const y0 = i * span;
        ctx.lineTo(depth, y0 + span * 0.5);
        ctx.lineTo(0, y0);
      }
    } else {
      const leftLimit = w / 2 - nr;
      const rightStart = w / 2 + nr;
      const halfTeeth = Math.max(4, Math.floor(leftLimit / tooth));
      const span = leftLimit / halfTeeth;

      ctx.moveTo(0, 0);
      for (let i = 0; i < halfTeeth; i++) {
        const x0 = i * span;
        ctx.lineTo(x0 + span * 0.5, depth);
        ctx.lineTo(x0 + span, 0);
      }
      ctx.arc(w / 2, 0, nr, Math.PI, 0, true);
      for (let i = 0; i < halfTeeth; i++) {
        const x0 = rightStart + i * span;
        ctx.lineTo(x0 + span * 0.5, depth);
        ctx.lineTo(x0 + span, 0);
      }
      ctx.lineTo(w, h / 2 - nr);
      ctx.arc(w, h / 2, nr, -Math.PI / 2, Math.PI / 2, true);
      ctx.lineTo(w, h);
      for (let i = halfTeeth - 1; i >= 0; i--) {
        const x0 = rightStart + i * span;
        ctx.lineTo(x0 + span * 0.5, h - depth);
        ctx.lineTo(x0, h);
      }
      ctx.arc(w / 2, h, nr, 0, Math.PI, true);
      for (let i = halfTeeth - 1; i >= 0; i--) {
        const x0 = i * span;
        ctx.lineTo(x0 + span * 0.5, h - depth);
        ctx.lineTo(x0, h);
      }
      ctx.lineTo(0, h / 2 + nr);
      ctx.arc(0, h / 2, nr, Math.PI / 2, -Math.PI / 2, true);
    }
    ctx.closePath();
    return;
  }

  if (shape === 'serrated-side') {
    const tooth = 13;
    if (!isVertical) {
      const teeth = Math.max(10, Math.floor((h - 32) / tooth));
      const span = (h - 32) / teeth;
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, 16);
      for (let i = 0; i < teeth; i++) {
        const y0 = 16 + i * span;
        ctx.lineTo(w - 5, y0 + span * 0.5);
        ctx.lineTo(w, y0 + span);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.lineTo(0, h - 16);
      for (let i = teeth - 1; i >= 0; i--) {
        const y0 = 16 + i * span;
        ctx.lineTo(5, y0 + span * 0.5);
        ctx.lineTo(0, y0);
      }
      ctx.closePath();
    } else {
      const teeth = Math.max(10, Math.floor((w - 32) / tooth));
      const span = (w - 32) / teeth;
      ctx.moveTo(0, 0);
      ctx.lineTo(16, 0);
      for (let i = 0; i < teeth; i++) {
        const x0 = 16 + i * span;
        ctx.lineTo(x0 + span * 0.5, 5);
        ctx.lineTo(x0 + span, 0);
      }
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h);
      ctx.lineTo(w - 16, h);
      for (let i = teeth - 1; i >= 0; i--) {
        const x0 = 16 + i * span;
        ctx.lineTo(x0 + span * 0.5, h - 5);
        ctx.lineTo(x0, h);
      }
      ctx.lineTo(0, h);
      ctx.closePath();
    }
    return;
  }

  // 'clean-card'
  const r = 14;
  ctx.moveTo(r, 0);
  ctx.lineTo(w - r, 0);
  ctx.quadraticCurveTo(w, 0, w, r);
  ctx.lineTo(w, h - r);
  ctx.quadraticCurveTo(w, h, w - r, h);
  ctx.lineTo(r, h);
  ctx.quadraticCurveTo(0, h, 0, h - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();
}

// Draw domain-authentic vector emblems/motifs inside a square centered at (cx, cy) of radius r
export function drawMotifIcon(
  ctx: CanvasRenderingContext2D,
  motif: RichMotifKind,
  cx: number,
  cy: number,
  r: number,
  ink: string,
  accent: string
) {
  if (motif === 'none') return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = ink;
  ctx.fillStyle = accent;
  ctx.lineWidth = Math.max(1.3, r * 0.09);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (motif) {
    case 'film-reel': {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.16, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case 'clapper': {
      ctx.strokeRect(-r * 0.85, -r * 0.3, r * 1.7, r * 1.05);
      ctx.save();
      ctx.translate(-r * 0.85, -r * 0.3);
      ctx.rotate(-0.22);
      ctx.fillRect(0, -r * 0.36, r * 1.7, r * 0.34);
      ctx.strokeRect(0, -r * 0.36, r * 1.7, r * 0.34);
      ctx.restore();
      break;
    }
    case 'projector': {
      ctx.strokeRect(-r * 0.65, -r * 0.15, r * 1.05, r * 0.72);
      ctx.beginPath();
      ctx.arc(-r * 0.35, -r * 0.52, r * 0.32, 0, Math.PI * 2);
      ctx.arc(r * 0.32, -r * 0.52, r * 0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.4, 0.05 * r);
      ctx.lineTo(r * 0.9, -r * 0.18);
      ctx.lineTo(r * 0.9, r * 0.45);
      ctx.lineTo(r * 0.4, r * 0.3);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'curtain-arch': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, Math.PI, 0);
      ctx.lineTo(r * 0.88, r * 0.8);
      ctx.lineTo(-r * 0.88, r * 0.8);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, r * 0.15, r * 0.42, Math.PI, 0);
      ctx.fill();
      break;
    }
    case 'vinyl-disc': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = ink;
      ctx.fill();
      break;
    }
    case 'soundwave': {
      const bars = [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75];
      const hs = [0.35, 0.72, 0.98, 0.58, 0.85, 0.42];
      bars.forEach((bx, idx) => {
        const bh = r * hs[idx];
        ctx.beginPath();
        ctx.moveTo(bx * r, -bh);
        ctx.lineTo(bx * r, bh);
        ctx.strokeStyle = idx % 2 === 0 ? accent : ink;
        ctx.lineWidth = Math.max(2, r * 0.15);
        ctx.stroke();
      });
      break;
    }
    case 'mic-stand': {
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.42, r * 0.28, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, r * 0.85);
      ctx.moveTo(-r * 0.45, r * 0.85);
      ctx.lineTo(r * 0.45, r * 0.85);
      ctx.stroke();
      break;
    }
    case 'guitar-pick': {
      ctx.beginPath();
      ctx.moveTo(0, r * 0.92);
      ctx.bezierCurveTo(r * 0.95, 0, r * 0.85, -r * 0.85, 0, -r * 0.85);
      ctx.bezierCurveTo(-r * 0.85, -r * 0.85, -r * 0.95, 0, 0, r * 0.92);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'spotlight': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.85);
      ctx.lineTo(r * 0.85, r * 0.8);
      ctx.lineTo(-r * 0.85, r * 0.8);
      ctx.closePath();
      ctx.fillStyle = colAlpha(accent, 0.35);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * 0.65, r * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      break;
    }
    case 'jet-plane': {
      ctx.beginPath();
      ctx.moveTo(r * 0.95, 0);
      ctx.lineTo(r * 0.2, -r * 0.16);
      ctx.lineTo(-r * 0.28, -r * 0.88);
      ctx.lineTo(-r * 0.48, -r * 0.88);
      ctx.lineTo(-r * 0.18, -r * 0.16);
      ctx.lineTo(-r * 0.72, -r * 0.14);
      ctx.lineTo(-r * 0.92, -r * 0.45);
      ctx.lineTo(-r * 1.0, -r * 0.45);
      ctx.lineTo(-r * 0.86, 0);
      ctx.lineTo(-r * 1.0, r * 0.45);
      ctx.lineTo(-r * 0.92, r * 0.45);
      ctx.lineTo(-r * 0.72, r * 0.14);
      ctx.lineTo(-r * 0.18, r * 0.16);
      ctx.lineTo(-r * 0.48, r * 0.88);
      ctx.lineTo(-r * 0.28, r * 0.88);
      ctx.lineTo(r * 0.2, r * 0.16);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'wings-crest': {
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * r * 0.2, -r * 0.25);
        ctx.lineTo(s * r * 1.0, -r * 0.45);
        ctx.lineTo(s * r * 0.85, 0);
        ctx.lineTo(s * r * 0.7, r * 0.32);
        ctx.lineTo(s * r * 0.2, r * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = ink;
      ctx.fill();
      break;
    }
    case 'compass-rose': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2);
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.82);
        ctx.lineTo(r * 0.18, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'globe-grid':
    case 'airmail-stripes': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.44, r * 0.88, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.88, 0);
      ctx.lineTo(r * 0.88, 0);
      ctx.moveTo(0, -r * 0.88);
      ctx.lineTo(0, r * 0.88);
      ctx.stroke();
      break;
    }
    case 'baby-carriage': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.65, 0, Math.PI);
      ctx.lineTo(-r * 0.65, -r * 0.55);
      ctx.arc(0, 0, r * 0.65, Math.PI, Math.PI * 1.55);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.25);
      ctx.lineTo(-r * 0.98, -r * 0.55);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-r * 0.35, r * 0.72, r * 0.2, 0, Math.PI * 2);
      ctx.arc(r * 0.35, r * 0.72, r * 0.2, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'confetti-stars': {
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const a2 = a + Math.PI / 5;
        if (i === 0) ctx.beginPath();
        ctx.lineTo(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88);
        ctx.lineTo(Math.cos(a2) * r * 0.38, Math.sin(a2) * r * 0.38);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'diamond-ring': {
      ctx.beginPath();
      ctx.arc(0, r * 0.2, r * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.34);
      ctx.lineTo(-r * 0.36, -r * 0.68);
      ctx.lineTo(-r * 0.18, -r * 0.92);
      ctx.lineTo(r * 0.18, -r * 0.92);
      ctx.lineTo(r * 0.36, -r * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'champagne-coupes': {
      for (const s of [-0.42, 0.42]) {
        ctx.save();
        ctx.translate(s * r, 0);
        ctx.rotate(s * 0.22);
        ctx.beginPath();
        ctx.moveTo(-r * 0.35, -r * 0.6);
        ctx.lineTo(r * 0.35, -r * 0.6);
        ctx.lineTo(r * 0.24, r * 0.05);
        ctx.lineTo(-r * 0.24, r * 0.05);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, r * 0.05);
        ctx.lineTo(0, r * 0.68);
        ctx.moveTo(-r * 0.24, r * 0.68);
        ctx.lineTo(r * 0.24, r * 0.68);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'floral-wreath': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0.35, Math.PI * 2 - 0.35);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75, r * 0.22, r * 0.11, a + 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'disco-ball': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, 0);
      ctx.lineTo(r * 0.8, 0);
      ctx.moveTo(0, -r * 0.8);
      ctx.lineTo(0, r * 0.8);
      ctx.stroke();
      break;
    }
    case 'playing-cards': {
      ctx.save();
      ctx.rotate(-0.18);
      ctx.fillRect(-r * 0.65, -r * 0.75, r * 0.85, r * 1.25);
      ctx.strokeRect(-r * 0.65, -r * 0.75, r * 0.85, r * 1.25);
      ctx.restore();
      ctx.save();
      ctx.rotate(0.16);
      ctx.fillStyle = ink;
      ctx.fillRect(-r * 0.15, -r * 0.65, r * 0.85, r * 1.25);
      ctx.strokeRect(-r * 0.15, -r * 0.65, r * 0.85, r * 1.25);
      ctx.restore();
      break;
    }
    case 'grad-cap': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.65);
      ctx.lineTo(r * 0.92, -r * 0.15);
      ctx.lineTo(0, r * 0.32);
      ctx.lineTo(-r * 0.92, -r * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, r * 0.12);
      ctx.lineTo(-r * 0.45, r * 0.62);
      ctx.lineTo(r * 0.45, r * 0.62);
      ctx.lineTo(r * 0.45, r * 0.12);
      ctx.stroke();
      break;
    }
    case 'key-crest': {
      ctx.beginPath();
      ctx.arc(-r * 0.45, 0, r * 0.36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.09, 0);
      ctx.lineTo(r * 0.88, 0);
      ctx.lineTo(r * 0.88, r * 0.36);
      ctx.moveTo(r * 0.56, 0);
      ctx.lineTo(r * 0.56, r * 0.28);
      ctx.stroke();
      break;
    }
    case 'wax-seal':
    case 'luggage-eyelet':
    case 'barcode-badge': {
      const teeth = 12;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i * Math.PI) / teeth;
        const rad = i % 2 === 0 ? r * 0.92 : r * 0.74;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}
