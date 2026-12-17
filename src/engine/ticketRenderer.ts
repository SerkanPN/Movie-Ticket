import { getTemplateById, getTemplateDimensions } from '../data/templates';
import { PosterAspectRatio, TicketDocument, TicketFilterId, TicketTemplateId } from '../types/ticket';
import { buildRichDesignPath, isRichTemplate, renderRichTemplateDetails } from './richTemplateRenderer';
import { buildTravelTagPath, isTravelTemplate, renderTravelTagDetails } from './travelTagRenderer';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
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
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Cache offscreen paper texture canvases for instant typing response
const textureCache = new Map<string, HTMLCanvasElement>();

export function getPaperTextureCanvas(
  w: number,
  h: number,
  paperColor: string,
  grainIntensity: number,
  wearIntensity: number,
  seedKey: string
): HTMLCanvasElement {
  const key = `${w}x${h}|${paperColor}|${Math.round(grainIntensity)}|${Math.round(wearIntensity)}|${seedKey}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  if (textureCache.size > 24) {
    const firstKey = textureCache.keys().next().value;
    if (firstKey) textureCache.delete(firstKey);
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Base fill
  ctx.fillStyle = paperColor;
  ctx.fillRect(0, 0, w, h);

  const rand = mulberry32(hashString(seedKey + paperColor));
  const { r, g, b } = hexToRgb(paperColor);
  const isDark = r * 0.299 + g * 0.587 + b * 0.114 < 128;

  // Subtle organic mottling blotches
  const blotches = 14;
  for (let i = 0; i < blotches; i++) {
    const bx = rand() * w;
    const by = rand() * h;
    const br = (0.18 + rand() * 0.35) * Math.max(w, h);
    const grad = ctx.createRadialGradient(bx, by, 0, bx, by, br);
    const light = rand() > 0.5;
    const alpha = (0.03 + rand() * 0.05) * (0.4 + grainIntensity / 140);
    grad.addColorStop(0, light ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Fine paper fibers & pulp flecks
  const grainFactor = grainIntensity / 100;
  const fiberCount = Math.floor((w * h) / 70 * (0.35 + grainFactor * 1.1));
  for (let i = 0; i < fiberCount; i++) {
    const fx = rand() * w;
    const fy = rand() * h;
    const len = 1.5 + rand() * 5.5;
    const angle = rand() * Math.PI * 2;
    const darkFleck = rand() > (isDark ? 0.38 : 0.45);
    const alpha = (0.025 + rand() * 0.055) * (0.4 + grainFactor * 0.9);
    ctx.strokeStyle = darkFleck
      ? `rgba(20, 14, 8, ${alpha})`
      : `rgba(255, 250, 240, ${alpha * 0.85})`;
    ctx.lineWidth = 0.6 + rand() * 0.7;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + Math.cos(angle) * len, fy + Math.sin(angle) * len);
    ctx.stroke();
  }

  // Subtle vintage creases / folds
  if (wearIntensity > 10) {
    const wearFactor = wearIntensity / 100;
    const foldCount = Math.ceil(wearFactor * 3);
    for (let i = 0; i < foldCount; i++) {
      const horiz = rand() > 0.45;
      ctx.save();
      ctx.strokeStyle = `rgba(0,0,0,${0.035 * wearFactor})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (horiz) {
        const y = h * (0.2 + rand() * 0.6);
        ctx.moveTo(0, y);
        ctx.lineTo(w, y + (rand() - 0.5) * 14);
      } else {
        const x = w * (0.2 + rand() * 0.6);
        ctx.moveTo(x, 0);
        ctx.lineTo(x + (rand() - 0.5) * 14, h);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Subtle edge vignette / aged handling
    const edgeGrad = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.3,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.72
    );
    edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
    edgeGrad.addColorStop(1, `rgba(25, 18, 10, ${0.12 * wearFactor})`);
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, w, h);
  }

  textureCache.set(key, canvas);
  return canvas;
}

type ShapeKind =
  | 'corner-scallop'
  | 'serrated-side-notch'
  | 'serrated-corner-notch'
  | 'serrated-four-notch'
  | 'serrated-stub-cut'
  | 'chamfer'
  | 'corner-notch-clean';

function getShapeForTemplate(id: TicketTemplateId): ShapeKind {
  switch (id) {
    case 'golden-classic-77':
    case 'kraft-manila-08':
      return 'corner-scallop';
    case 'crimson-premiere-24':
      return 'serrated-side-notch';
    case 'ochre-stub-14':
    case 'rose-voucher-24':
      return 'serrated-corner-notch';
    case 'rust-tape-93':
    case 'kraft-notch-99':
      return 'serrated-four-notch';
    case 'magenta-cut-08':
      return 'serrated-stub-cut';
    case 'olive-chamfer-79':
      return 'chamfer';
    case 'cobalt-frame-80':
      return 'corner-notch-clean';
    default:
      return 'corner-notch-clean';
  }
}

function buildTicketPath(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  shape: ShapeKind,
  wearIntensity: number,
  seed: number
) {
  const rand = mulberry32(seed);
  const wear = wearIntensity / 100;
  const jitter = () => (rand() - 0.5) * 2.2 * wear;

  ctx.beginPath();

  if (shape === 'corner-scallop') {
    const cr = 28;
    const scallopCount = Math.max(8, Math.round(w / 32));
    const topSpan = w - cr * 2;
    const scallopStep = topSpan / scallopCount;

    ctx.moveTo(cr, 0);
    // Top scalloped edge
    for (let i = 0; i < scallopCount; i++) {
      const sx = cr + i * scallopStep;
      const mx = sx + scallopStep * 0.5;
      const ex = sx + scallopStep;
      const depth = 4.2 + jitter() * 0.8;
      ctx.quadraticCurveTo(mx, -depth, ex, 0);
    }
    // Top-right inward corner notch
    ctx.arc(w, 0, cr, Math.PI, Math.PI * 0.5, true);
    // Right edge with subtle organic deckle wear
    const stepsY = 26;
    for (let i = 1; i <= stepsY; i++) {
      const py = cr + ((h - cr * 2) * i) / stepsY;
      const nick = wear > 0.3 && rand() > 0.88 ? -2.8 * wear : jitter() * 0.6;
      ctx.lineTo(w + nick, py);
    }
    // Bottom-right inward corner notch
    ctx.arc(w, h, cr, Math.PI * 1.5, Math.PI, true);
    // Bottom scalloped edge (right to left)
    for (let i = scallopCount - 1; i >= 0; i--) {
      const ex = cr + i * scallopStep;
      const mx = ex + scallopStep * 0.5;
      const depth = 4.2 + jitter() * 0.8;
      ctx.quadraticCurveTo(mx, h + depth, ex, h);
    }
    // Bottom-left inward corner notch
    ctx.arc(0, h, cr, 0, Math.PI * 1.5, true);
    // Left edge
    for (let i = stepsY - 1; i >= 0; i--) {
      const py = cr + ((h - cr * 2) * i) / stepsY;
      const nick = wear > 0.3 && rand() > 0.88 ? 2.8 * wear : jitter() * 0.6;
      ctx.lineTo(nick, py);
    }
    // Top-left inward corner notch
    ctx.arc(0, 0, cr, Math.PI * 0.5, 0, true);
    ctx.closePath();
    return;
  }

  if (shape === 'chamfer') {
    const ch = 36;
    ctx.moveTo(ch, 0);
    ctx.lineTo(w - ch, 0);
    ctx.lineTo(w, ch);
    const stepsY = 24;
    for (let i = 1; i <= stepsY; i++) {
      const py = ch + ((h - ch * 2) * i) / stepsY;
      const nick = wear > 0.3 && rand() > 0.88 ? -2.4 * wear : jitter() * 0.45;
      ctx.lineTo(w + nick, py);
    }
    ctx.lineTo(w - ch, h);
    ctx.lineTo(ch, h);
    ctx.lineTo(0, h - ch);
    for (let i = stepsY - 1; i >= 0; i--) {
      const py = ch + ((h - ch * 2) * i) / stepsY;
      const nick = wear > 0.3 && rand() > 0.88 ? 2.4 * wear : jitter() * 0.45;
      ctx.lineTo(nick, py);
    }
    ctx.closePath();
    return;
  }

  if (shape === 'corner-notch-clean') {
    const cr = 26;
    ctx.moveTo(cr, 0);
    ctx.lineTo(w - cr, 0);
    ctx.arc(w, 0, cr, Math.PI, Math.PI * 0.5, true);
    const stepsY = 24;
    for (let i = 1; i <= stepsY; i++) {
      const py = cr + ((h - cr * 2) * i) / stepsY;
      const nick = wear > 0.3 && rand() > 0.88 ? -2.6 * wear : jitter() * 0.5;
      ctx.lineTo(w + nick, py);
    }
    ctx.arc(w, h, cr, Math.PI * 1.5, Math.PI, true);
    ctx.lineTo(cr, h);
    ctx.arc(0, h, cr, 0, Math.PI * 1.5, true);
    for (let i = stepsY - 1; i >= 0; i--) {
      const py = cr + ((h - cr * 2) * i) / stepsY;
      const nick = wear > 0.3 && rand() > 0.88 ? 2.6 * wear : jitter() * 0.5;
      ctx.lineTo(nick, py);
    }
    ctx.arc(0, 0, cr, Math.PI * 0.5, 0, true);
    ctx.closePath();
    return;
  }

  // Horizontal serrated shapes
  const toothSize = 11;
  const toothDepth = 5.5;

  const drawSerratedRight = (startY: number, endY: number, notchRadius = 0) => {
    const midY = (startY + endY) / 2;
    if (notchRadius > 0) {
      // Top half serrated
      const topLimit = midY - notchRadius;
      let y = startY;
      while (y + toothSize <= topLimit) {
        ctx.lineTo(w - toothDepth, y + toothSize * 0.5);
        ctx.lineTo(w, y + toothSize);
        y += toothSize;
      }
      ctx.lineTo(w, topLimit);
      // Semicircular side notch
      ctx.arc(w, midY, notchRadius, -Math.PI / 2, Math.PI / 2, true);
      // Bottom half serrated
      y = midY + notchRadius;
      while (y + toothSize <= endY) {
        ctx.lineTo(w - toothDepth, y + toothSize * 0.5);
        ctx.lineTo(w, y + toothSize);
        y += toothSize;
      }
      ctx.lineTo(w, endY);
    } else {
      let y = startY;
      while (y + toothSize <= endY) {
        ctx.lineTo(w - toothDepth, y + toothSize * 0.5);
        ctx.lineTo(w, y + toothSize);
        y += toothSize;
      }
      ctx.lineTo(w, endY);
    }
  };

  const drawSerratedLeft = (startY: number, endY: number, notchRadius = 0) => {
    // Draws bottom to top
    const midY = (startY + endY) / 2;
    if (notchRadius > 0) {
      const botLimit = midY + notchRadius;
      let y = endY;
      while (y - toothSize >= botLimit) {
        ctx.lineTo(toothDepth, y - toothSize * 0.5);
        ctx.lineTo(0, y - toothSize);
        y -= toothSize;
      }
      ctx.lineTo(0, botLimit);
      ctx.arc(0, midY, notchRadius, Math.PI / 2, -Math.PI / 2, true);
      y = midY - notchRadius;
      while (y - toothSize >= startY) {
        ctx.lineTo(toothDepth, y - toothSize * 0.5);
        ctx.lineTo(0, y - toothSize);
        y -= toothSize;
      }
      ctx.lineTo(0, startY);
    } else {
      let y = endY;
      while (y - toothSize >= startY) {
        ctx.lineTo(toothDepth, y - toothSize * 0.5);
        ctx.lineTo(0, y - toothSize);
        y -= toothSize;
      }
      ctx.lineTo(0, startY);
    }
  };

  const drawSerratedTop = (startX: number, endX: number, notchRadius = 0) => {
    const midX = (startX + endX) / 2;
    if (notchRadius > 0) {
      const leftLimit = midX - notchRadius;
      let x = startX;
      while (x + toothSize <= leftLimit) {
        ctx.lineTo(x + toothSize * 0.5, toothDepth);
        ctx.lineTo(x + toothSize, 0);
        x += toothSize;
      }
      ctx.lineTo(leftLimit, 0);
      ctx.arc(midX, 0, notchRadius, Math.PI, 0, true);
      x = midX + notchRadius;
      while (x + toothSize <= endX) {
        ctx.lineTo(x + toothSize * 0.5, toothDepth);
        ctx.lineTo(x + toothSize, 0);
        x += toothSize;
      }
      ctx.lineTo(endX, 0);
    } else {
      let x = startX;
      while (x + toothSize <= endX) {
        ctx.lineTo(x + toothSize * 0.5, toothDepth);
        ctx.lineTo(x + toothSize, 0);
        x += toothSize;
      }
      ctx.lineTo(endX, 0);
    }
  };

  const drawSerratedBottom = (startX: number, endX: number, notchRadius = 0) => {
    // Draws right to left
    const midX = (startX + endX) / 2;
    if (notchRadius > 0) {
      const rightLimit = midX + notchRadius;
      let x = endX;
      while (x - toothSize >= rightLimit) {
        ctx.lineTo(x - toothSize * 0.5, h - toothDepth);
        ctx.lineTo(x - toothSize, h);
        x -= toothSize;
      }
      ctx.lineTo(rightLimit, h);
      ctx.arc(midX, h, notchRadius, 0, Math.PI, true);
      x = midX - notchRadius;
      while (x - toothSize >= startX) {
        ctx.lineTo(x - toothSize * 0.5, h - toothDepth);
        ctx.lineTo(x - toothSize, h);
        x -= toothSize;
      }
      ctx.lineTo(startX, h);
    } else {
      let x = endX;
      while (x - toothSize >= startX) {
        ctx.lineTo(x - toothSize * 0.5, h - toothDepth);
        ctx.lineTo(x - toothSize, h);
        x -= toothSize;
      }
      ctx.lineTo(startX, h);
    }
  };

  if (shape === 'serrated-side-notch') {
    const sideR = 36;
    if (h > w) {
      ctx.moveTo(0, 0);
      drawSerratedTop(0, w, sideR);
      ctx.lineTo(w, h);
      drawSerratedBottom(0, w, sideR);
      ctx.lineTo(0, 0);
    } else {
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      drawSerratedRight(0, h, sideR);
      ctx.lineTo(0, h);
      drawSerratedLeft(0, h, sideR);
    }
    ctx.closePath();
    return;
  }

  if (shape === 'serrated-corner-notch') {
    const cr = 26;
    if (h > w) {
      ctx.moveTo(cr, 0);
      drawSerratedTop(cr, w - cr, 0);
      ctx.arc(w, 0, cr, Math.PI, Math.PI * 0.5, true);
      ctx.lineTo(w, h - cr);
      ctx.arc(w, h, cr, Math.PI * 1.5, Math.PI, true);
      drawSerratedBottom(cr, w - cr, 0);
      ctx.arc(0, h, cr, 0, Math.PI * 1.5, true);
      ctx.lineTo(0, cr);
      ctx.arc(0, 0, cr, Math.PI * 0.5, 0, true);
    } else {
      ctx.moveTo(cr, 0);
      ctx.lineTo(w - cr, 0);
      ctx.arc(w, 0, cr, Math.PI, Math.PI * 0.5, true);
      drawSerratedRight(cr, h - cr, 0);
      ctx.arc(w, h, cr, Math.PI * 1.5, Math.PI, true);
      ctx.lineTo(cr, h);
      ctx.arc(0, h, cr, 0, Math.PI * 1.5, true);
      drawSerratedLeft(cr, h - cr, 0);
      ctx.arc(0, 0, cr, Math.PI * 0.5, 0, true);
    }
    ctx.closePath();
    return;
  }

  if (shape === 'serrated-four-notch') {
    const nr = 24;
    if (h > w) {
      ctx.moveTo(0, 0);
      drawSerratedTop(0, w, nr);
      ctx.lineTo(w, h / 2 - nr);
      ctx.arc(w, h / 2, nr, -Math.PI / 2, Math.PI / 2, true);
      ctx.lineTo(w, h);
      drawSerratedBottom(0, w, nr);
      ctx.lineTo(0, h / 2 + nr);
      ctx.arc(0, h / 2, nr, Math.PI / 2, -Math.PI / 2, true);
    } else {
      ctx.moveTo(0, 0);
      ctx.lineTo(w / 2 - nr, 0);
      ctx.arc(w / 2, 0, nr, Math.PI, 0, true);
      ctx.lineTo(w, 0);
      drawSerratedRight(0, h, nr);
      ctx.lineTo(w / 2 + nr, h);
      ctx.arc(w / 2, h, nr, 0, Math.PI, true);
      ctx.lineTo(0, h);
      drawSerratedLeft(0, h, nr);
    }
    ctx.closePath();
    return;
  }

  if (shape === 'serrated-stub-cut') {
    if (h > w) {
      // Vertical orientation: horizontal stub seam at ~70% height with side cut notches
      const seamY = h * 0.7;
      const cutR = 16;
      ctx.moveTo(0, 0);
      drawSerratedTop(0, w, 0);
      ctx.lineTo(w, seamY - cutR);
      ctx.arc(w, seamY, cutR, -Math.PI / 2, Math.PI / 2, true);
      ctx.lineTo(w, h);
      drawSerratedBottom(0, w, 0);
      ctx.lineTo(0, seamY + cutR);
      ctx.arc(0, seamY, cutR, Math.PI / 2, -Math.PI / 2, true);
      ctx.closePath();
    } else {
      const seamX = w * 0.285;
      const cutR = 16;
      ctx.moveTo(0, 0);
      ctx.lineTo(seamX - cutR, 0);
      ctx.arc(seamX, 0, cutR, Math.PI, 0, true);
      ctx.lineTo(w, 0);
      drawSerratedRight(0, h, 0);
      ctx.lineTo(seamX + cutR, h);
      ctx.arc(seamX, h, cutR, 0, Math.PI, true);
      ctx.lineTo(0, h);
      drawSerratedLeft(0, h, 0);
      ctx.closePath();
    }
  }
}

function drawFittedSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  maxSize: number,
  minSize: number,
  fontTemplate: (size: number) => string,
  align: CanvasTextAlign = 'center',
  baseline: CanvasTextBaseline = 'middle'
) {
  const clean = text.trim() || ' ';
  let size = maxSize;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  while (size > minSize) {
    ctx.font = fontTemplate(size);
    if (ctx.measureText(clean).width <= maxWidth) break;
    size -= 1.5;
  }
  ctx.font = fontTemplate(size);
  ctx.fillText(clean, x, y, maxWidth);
}

function drawWrappedTitle(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  maxWidth: number,
  maxHeight: number,
  fontTemplate: (size: number) => string,
  startSize: number,
  minSize: number,
  lineSpacing = 1.06
) {
  const words = (text.trim() || 'EVENT TITLE').split(/\s+/);
  let chosenSize = startSize;
  let chosenLines: string[] = [text.trim() || 'EVENT TITLE'];

  for (let size = startSize; size >= minSize; size -= 2) {
    ctx.font = fontTemplate(size);
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) lines.push(currentLine);

    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const totalH = lines.length * size * lineSpacing;

    if (widest <= maxWidth && totalH <= maxHeight) {
      chosenSize = size;
      chosenLines = lines;
      break;
    }
    chosenSize = size;
    chosenLines = lines;
  }

  ctx.font = fontTemplate(chosenSize);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const stepY = chosenSize * lineSpacing;
  const startY = centerY - ((chosenLines.length - 1) * stepY) / 2;
  chosenLines.forEach((line, idx) => {
    ctx.fillText(line, centerX, startY + idx * stepY, maxWidth);
  });
}

function drawRule(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 1.6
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

function drawPerforation(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawMaskingTape(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Left horizontal tape strip & bottom-right vertical tape strip like Template #4
  ctx.save();
  ctx.fillStyle = 'rgba(245, 238, 224, 0.34)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 0.8;

  // Tape 1: left-upper horizontal translucent tape
  ctx.save();
  ctx.translate(w * 0.22, h * 0.33);
  ctx.rotate(-0.02);
  ctx.fillRect(-105, -16, 210, 32);
  ctx.strokeRect(-105, -16, 210, 32);
  ctx.restore();

  // Tape 2: bottom-right vertical translucent tape
  ctx.save();
  ctx.translate(w * 0.785, h * 0.84);
  ctx.rotate(0.015);
  ctx.fillRect(-15, -70, 30, 140);
  ctx.strokeRect(-15, -70, 30, 140);
  ctx.restore();

  ctx.restore();
}

function drawInkDistressOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  paperColor: string,
  wearIntensity: number,
  seed: number
) {
  if (wearIntensity <= 5) return;
  const rand = mulberry32(seed + 999);
  const count = Math.floor((w * h) / 280 * (wearIntensity / 100));
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 0.4 + rand() * 1.1;
    ctx.fillStyle = rgba(paperColor, 0.28 + rand() * 0.35);
    ctx.fillRect(x, y, r, r);
  }
  ctx.restore();
}

export function renderTicketToCanvas(
  canvas: HTMLCanvasElement,
  doc: TicketDocument,
  scale = 1,
  applyFilter = true
) {
  const dims = getTemplateDimensions(doc.templateId, doc.orientation);
  const w = dims.w;
  const h = dims.h;
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(scale, scale);

  const shape = getShapeForTemplate(doc.templateId);
  const seed = hashString(doc.templateId);
  const isRich = isRichTemplate(doc.templateId);
  const isTravel = !isRich && isTravelTemplate(doc.templateId);

  // Clip to die-cut ticket or punched luggage tag silhouette
  if (isRich) {
    buildRichDesignPath(ctx, w, h, doc.templateId, doc.style.wearIntensity, seed);
    ctx.clip('evenodd');
  } else if (isTravel) {
    buildTravelTagPath(ctx, w, h, doc.templateId, doc.style.wearIntensity, seed);
    ctx.clip('evenodd');
  } else {
    buildTicketPath(ctx, w, h, shape, doc.style.wearIntensity, seed);
    ctx.clip();
  }

  // Draw cached paper fiber & grain texture
  const paperCanvas = getPaperTextureCanvas(
    w,
    h,
    doc.style.paperColor,
    doc.style.grainIntensity,
    doc.style.wearIntensity,
    doc.templateId
  );
  ctx.drawImage(paperCanvas, 0, 0);

  // Render template typography & geometric rules
  if (isRich) {
    renderRichTemplateDetails(ctx, doc, w, h);
  } else if (isTravel) {
    renderTravelTagDetails(ctx, doc, w, h);
  } else {
    renderTemplateDetails(ctx, doc, w, h);
  }

  // Subtle distressing speckles over ink
  drawInkDistressOverlay(
    ctx,
    w,
    h,
    doc.style.paperColor,
    doc.style.wearIntensity,
    seed
  );

  ctx.restore();

  // Optional archival masking tape on top (can extend slightly inside/over edge)
  if (doc.style.showTape) {
    ctx.save();
    ctx.scale(scale, scale);
    if (isRich) {
      buildRichDesignPath(ctx, w, h, doc.templateId, doc.style.wearIntensity, seed);
      ctx.clip('evenodd');
    } else if (isTravel) {
      buildTravelTagPath(ctx, w, h, doc.templateId, doc.style.wearIntensity, seed);
      ctx.clip('evenodd');
    } else {
      buildTicketPath(ctx, w, h, shape, doc.style.wearIntensity, seed);
      ctx.clip();
    }
    drawMaskingTape(ctx, w, h);
    ctx.restore();
  }

  // Analog ink softness / letterpress bleed so edges don't look overly sharp
  const softness = doc.style.softness ?? 0;
  if (softness > 0) {
    const copyCanvas = document.createElement('canvas');
    copyCanvas.width = canvas.width;
    copyCanvas.height = canvas.height;
    const copyCtx = copyCanvas.getContext('2d');
    if (copyCtx) {
      copyCtx.drawImage(canvas, 0, 0);
      const blurPx = (softness / 100) * 1.15 * Math.max(1, scale * 0.75);
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = 0.28 + (softness / 100) * 0.52;
      ctx.filter = `blur(${blurPx.toFixed(2)}px)`;
      ctx.drawImage(copyCanvas, 0, 0);
      ctx.restore();
    }
  }

  // Apply Retro / Vintage / Noir B&W / Warm Sepia / Atmospheric / Analog Fade directly on the ticket itself
  const filterId = doc.style.filter ?? 'none';
  const filterIntensity = doc.style.filterIntensity ?? 75;
  if (applyFilter && filterId !== 'none' && filterIntensity > 0) {
    applyAnalogFilterToCanvas(canvas, filterId, filterIntensity, true);
  }
}

function renderTemplateDetails(
  ctx: CanvasRenderingContext2D,
  doc: TicketDocument,
  w: number,
  h: number
) {
  const { fields, style } = doc;
  const ink = style.inkColor;
  const accent = style.accentColor;
  const band = style.bandColor;
  const paper = style.paperColor;
  const id = doc.templateId;
  const titleUpper = (fields.title || 'EVENT TITLE').toUpperCase();
  const isVertical = h > w;

  // 1. GOLDEN CLASSIC 1977
  if (id === 'golden-classic-77') {
    if (isVertical) {
      const pad = 28;
      ctx.fillStyle = accent;
      ctx.font = '700 22px "Courier Prime", monospace';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(fields.stampCode || 'C', pad + 18, 42);
      ctx.textAlign = 'center';
      ctx.fillText(fields.serial || '26', w * 0.62, 42);
      ctx.textAlign = 'right';
      ctx.fillText(fields.seatValue || '11', w - pad - 12, 42);

      drawRule(ctx, pad, 64, w - pad, 64, ink, 2.2);

      ctx.fillStyle = ink;
      drawWrappedTitle(
        ctx,
        titleUpper,
        w / 2,
        172,
        w - pad * 2 - 8,
        155,
        (s) => `700 ${s}px "Archivo Black", "Oswald", sans-serif`,
        56,
        26,
        1.06
      );

      ctx.fillStyle = ink;
      ctx.font = '600 16px "Archivo", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(fields.time, pad + 6, 286, 95);
      ctx.textAlign = 'center';
      ctx.font = '700 13px "Archivo", sans-serif';
      ctx.fillText(fields.subTag || 'NO REFUNDS', w / 2, 286, 130);
      ctx.textAlign = 'right';
      ctx.font = '600 16px "Archivo", sans-serif';
      ctx.fillText(fields.doorsNote || fields.time, w - pad - 6, 286, 95);

      drawRule(ctx, pad, 314, w - pad, 314, ink, 2.2);

      ctx.fillStyle = ink;
      drawFittedSingleLine(
        ctx,
        (fields.headerTag || 'NOW SCREENING').toUpperCase(),
        w / 2,
        352,
        w - pad * 2,
        31,
        16,
        (s) => `700 ${s}px "Oswald", sans-serif`
      );
      drawFittedSingleLine(
        ctx,
        (fields.ticketType || 'SINGLE TICKET').toUpperCase(),
        w / 2,
        392,
        w - pad * 2,
        22,
        13,
        (s) => `700 ${s}px "Archivo", sans-serif`
      );

      drawRule(ctx, pad, 424, w - pad, 424, ink, 2.2);

      ctx.fillStyle = band;
      ctx.fillRect(0, 586, w, 54);

      const splitX = w * 0.65;
      drawRule(ctx, splitX, 424, splitX, 640, ink, 2.2);

      ctx.fillStyle = ink;
      drawFittedSingleLine(
        ctx,
        fields.dayOfWeek,
        (pad + splitX) / 2,
        454,
        splitX - pad - 16,
        17,
        11,
        (s) => `600 ${s}px "Playfair Display", Georgia, serif`
      );
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.font = '800 58px "Archivo Black", sans-serif';
      ctx.fillText(fields.day, splitX - 102, 514, 96);

      ctx.textAlign = 'left';
      ctx.font = '700 26px "Archivo", sans-serif';
      ctx.fillText(fields.month.toUpperCase(), splitX - 92, 496, 86);
      ctx.fillText(fields.year, splitX - 92, 528, 86);

      ctx.textAlign = 'left';
      ctx.font = '800 32px "Archivo Black", sans-serif';
      ctx.fillText(fields.price, pad + 18, 574, 150);

      drawFittedSingleLine(
        ctx,
        fields.footerNote,
        (pad + splitX) / 2,
        613,
        splitX - pad - 12,
        14,
        9,
        (s) => `600 ${s}px "Archivo", sans-serif`
      );

      const rightCenter = (splitX + w - pad) / 2;
      const rows = [
        { label: fields.venueLabel || 'SCR', val: fields.venueValue, y: 454 },
        { label: fields.rowLabel || 'ROW', val: fields.rowValue, y: 522 },
        { label: fields.seatLabel || 'SEAT', val: fields.seatValue, y: 590 },
      ];
      rows.forEach((item) => {
        ctx.fillStyle = ink;
        ctx.font = '700 17px "Archivo", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(item.label.toUpperCase(), rightCenter, item.y);
        ctx.fillStyle = accent;
        ctx.font = '700 25px "Courier Prime", monospace';
        ctx.fillText(item.val.toUpperCase(), rightCenter, item.y + 26, 95);
      });
      return;
    }

    // HORIZONTAL GOLDEN CLASSIC 1977
    const pad = 32;
    const splitX = w * 0.72;
    const mainR = splitX - 16;
    const mainC = (pad + mainR) / 2;

    // Top metadata row
    ctx.fillStyle = accent;
    ctx.font = '700 20px "Courier Prime", monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(fields.stampCode || 'C', pad + 6, 40, 80);
    ctx.textAlign = 'center';
    ctx.fillText(fields.serial || '26', mainC, 40, 120);
    ctx.fillStyle = ink;
    ctx.textAlign = 'right';
    ctx.font = '600 14px "Archivo", sans-serif';
    ctx.fillText(`${fields.time}  ·  ${fields.subTag || 'NO REFUNDS'}`, mainR, 40, 210);

    drawRule(ctx, pad, 62, mainR, 62, ink, 2);

    // Hero title
    ctx.fillStyle = ink;
    drawFittedSingleLine(
      ctx,
      titleUpper,
      mainC,
      118,
      mainR - pad - 12,
      54,
      24,
      (s) => `700 ${s}px "Archivo Black", "Oswald", sans-serif`
    );

    drawRule(ctx, pad, 168, mainR, 168, ink, 2);

    // Screening banner row
    drawFittedSingleLine(
      ctx,
      `${(fields.headerTag || 'NOW SCREENING').toUpperCase()}   ·   ${(fields.ticketType || 'SINGLE TICKET').toUpperCase()}`,
      mainC,
      194,
      mainR - pad - 12,
      21,
      13,
      (s) => `700 ${s}px "Oswald", sans-serif`
    );

    drawRule(ctx, pad, 220, mainR, 220, ink, 2);

    // Bottom highlight band inside left section
    ctx.fillStyle = band;
    ctx.fillRect(0, h - 72, splitX, 46);

    // Date & Price row
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.font = '600 15px "Playfair Display", Georgia, serif';
    ctx.fillText(fields.dayOfWeek, pad + 6, 250, 160);

    ctx.font = '800 54px "Archivo Black", sans-serif';
    ctx.fillText(fields.day, pad + 6, 294, 86);
    ctx.font = '700 22px "Archivo", sans-serif';
    ctx.fillText(fields.month.toUpperCase(), pad + 96, 282, 120);
    ctx.fillText(fields.year, pad + 96, 308, 120);

    ctx.textAlign = 'right';
    ctx.font = '800 34px "Archivo Black", sans-serif';
    ctx.fillText(fields.price, mainR - 8, 288, 160);

    drawFittedSingleLine(
      ctx,
      fields.footerNote,
      mainC,
      h - 49,
      mainR - pad - 12,
      13,
      9,
      (s) => `600 ${s}px "Archivo", sans-serif`
    );

    // Right vertical divider & 3 stacked stub cells
    drawRule(ctx, splitX, 24, splitX, h - 24, ink, 2.2);
    const rightC = (splitX + w - 18) / 2;
    const hRows = [
      { label: fields.venueLabel || 'SCR', val: fields.venueValue, y: 78 },
      { label: fields.rowLabel || 'ROW', val: fields.rowValue, y: 186 },
      { label: fields.seatLabel || 'SEAT', val: fields.seatValue, y: 294 },
    ];
    hRows.forEach((item, idx) => {
      if (idx > 0) {
        drawRule(ctx, splitX + 16, item.y - 42, w - 26, item.y - 42, rgba(ink, 0.3), 1.2);
      }
      ctx.fillStyle = ink;
      ctx.font = '700 15px "Archivo", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.label.toUpperCase(), rightC, item.y);
      ctx.fillStyle = accent;
      ctx.font = '700 26px "Courier Prime", monospace';
      ctx.fillText(item.val.toUpperCase(), rightC, item.y + 28, w - splitX - 36);
    });
    return;
  }

  // 2. CRIMSON PREMIERE 2024
  if (id === 'crimson-premiere-24') {
    if (!isVertical) {
      ctx.fillStyle = band;
      ctx.fillRect(38, 0, 18, h);

      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(72, 26, w - 102, h - 52);

      const innerL = 94;
      const innerR = w - 50;
      const centerX = (innerL + innerR) / 2;

      // Top-left block
      ctx.fillStyle = ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const headerWords = (fields.headerTag || 'A MOTION PICTURE PRESENTATION').toUpperCase().split(/\s+/);
      const mid = Math.ceil(headerWords.length / 2);
      const line1 = headerWords.slice(0, mid).join(' ');
      const line2 = headerWords.slice(mid).join(' ');
      ctx.font = '800 20px "Archivo", sans-serif';
      ctx.fillText(line1, innerL, 42, 260);
      if (line2) ctx.fillText(line2, innerL, 66, 260);
      ctx.font = '500 14px "Archivo", sans-serif';
      ctx.fillText(fields.doorsNote || `Starts ${fields.time}`, innerL, line2 ? 96 : 74, 260);

      // Top-right date block
      const rightX = w - 210;
      ctx.font = '500 17px "Archivo", sans-serif';
      ctx.fillText(fields.dayOfWeek, rightX, 42, 160);
      ctx.fillText(`${fields.day} ${fields.month} ${fields.year}`, rightX, 66, 170);
      ctx.fillText(`at ${fields.time}`, rightX, 92, 160);

      // Presenter line
      ctx.textAlign = 'center';
      ctx.font = '500 11.5px "Archivo", sans-serif';
      ctx.fillText(fields.presenter, centerX, 134, innerR - innerL - 20);

      // Hero Title
      ctx.fillStyle = accent;
      drawFittedSingleLine(
        ctx,
        titleUpper,
        centerX,
        204,
        innerR - innerL - 12,
        54,
        24,
        (s) => `800 ${s}px "Archivo", sans-serif`
      );

      // Stamped code left
      ctx.fillStyle = rgba(ink, 0.72);
      ctx.font = '700 22px "Courier Prime", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(fields.stampCode || 'C 23', innerL + 4, 268, 120);

      // Center subTag + General Seating + Price
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.font = '700 15px "Archivo", sans-serif';
      ctx.fillText((fields.subTag || 'SCREENING').toUpperCase(), centerX, 256, 200);

      ctx.textAlign = 'right';
      ctx.font = '800 18px "Archivo", sans-serif';
      const typeParts = (fields.ticketType || 'GENERAL SEATING').toUpperCase().split(/\s+/);
      const tMid = Math.ceil(typeParts.length / 2);
      ctx.fillText(typeParts.slice(0, tMid).join(' '), centerX - 10, 286, 130);
      if (typeParts.length > 1) {
        ctx.fillText(typeParts.slice(tMid).join(' '), centerX - 10, 308, 130);
      }

      ctx.textAlign = 'left';
      ctx.font = '800 38px "Archivo", sans-serif';
      ctx.fillText(fields.price, centerX + 6, 294, 130);
      ctx.font = '600 9px "Archivo", sans-serif';
      ctx.fillText(fields.serial || 'INC. V.A.T.', centerX + 106, 298, 60);

      // Bottom legal notes
      ctx.textAlign = 'left';
      ctx.font = '600 9.5px "Archivo", sans-serif';
      ctx.fillText((fields.footerNote || '').toUpperCase(), innerL, h - 42, 300);
      ctx.textAlign = 'right';
      ctx.fillText((fields.issuer || 'RETAIN THIS PORTION').toUpperCase(), innerR, h - 42, 180);
      return;
    }

    // VERTICAL CRIMSON PREMIERE 2024
    ctx.fillStyle = band;
    ctx.fillRect(0, 36, w, 18);

    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 72, w - 48, h - 98);

    const innerL = 42;
    const innerR = w - 42;
    const centerX = w / 2;

    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawWrappedTitle(
      ctx,
      (fields.headerTag || 'A MOTION PICTURE PRESENTATION').toUpperCase(),
      centerX,
      114,
      innerR - innerL - 16,
      54,
      (s) => `800 ${s}px "Archivo", sans-serif`,
      19,
      13,
      1.15
    );
    ctx.font = '500 13px "Archivo", sans-serif';
    ctx.fillText(fields.doorsNote || `Starts ${fields.time}`, centerX, 158, innerR - innerL);

    drawRule(ctx, innerL, 180, innerR, 180, rgba(ink, 0.5), 1.5);

    ctx.font = '600 17px "Archivo", sans-serif';
    ctx.fillText(fields.dayOfWeek, centerX, 206, innerR - innerL);
    ctx.font = '700 18px "Archivo", sans-serif';
    ctx.fillText(`${fields.day} ${fields.month} ${fields.year}`, centerX, 232, innerR - innerL);
    ctx.font = '500 15px "Archivo", sans-serif';
    ctx.fillText(`at ${fields.time}`, centerX, 256, innerR - innerL);

    drawRule(ctx, innerL, 280, innerR, 280, rgba(ink, 0.5), 1.5);

    ctx.font = '600 12px "Archivo", sans-serif';
    ctx.fillText(fields.presenter, centerX, 304, innerR - innerL);

    ctx.fillStyle = accent;
    drawWrappedTitle(
      ctx,
      titleUpper,
      centerX,
      380,
      innerR - innerL - 8,
      112,
      (s) => `800 ${s}px "Archivo", sans-serif`,
      44,
      22,
      1.08
    );

    ctx.fillStyle = rgba(ink, 0.72);
    ctx.font = '700 20px "Courier Prime", monospace';
    ctx.fillText(fields.stampCode || 'C 23', centerX, 456, innerR - innerL);

    ctx.fillStyle = ink;
    ctx.font = '700 14px "Archivo", sans-serif';
    ctx.fillText((fields.subTag || 'SCREENING').toUpperCase(), centerX, 486, innerR - innerL);

    drawRule(ctx, innerL, 510, innerR, 510, rgba(ink, 0.5), 1.5);

    ctx.font = '800 17px "Archivo", sans-serif';
    ctx.fillText((fields.ticketType || 'GENERAL SEATING').toUpperCase(), centerX, 538, innerR - innerL);
    ctx.font = '800 40px "Archivo", sans-serif';
    ctx.fillText(fields.price, centerX, 582, innerR - innerL);
    ctx.font = '600 10px "Archivo", sans-serif';
    ctx.fillText(fields.serial || 'INC. V.A.T.', centerX, 614, innerR - innerL);

    ctx.font = '600 9.5px "Archivo", sans-serif';
    ctx.fillText((fields.footerNote || '').toUpperCase(), centerX, h - 54, innerR - innerL);
    ctx.fillText((fields.issuer || 'RETAIN THIS PORTION').toUpperCase(), centerX, h - 38, innerR - innerL);
    return;
  }

  // 3. OCHRE STUB 2014
  if (id === 'ochre-stub-14') {
    if (!isVertical) {
      const stubX = w * 0.725;
      const leftPad = 36;
      const mainR = stubX - 24;
      const mainCenter = (leftPad + mainR) / 2;

      // Perforation tear divider
      drawPerforation(ctx, stubX, 18, stubX, h - 18, rgba(ink, 0.55));

      // Red top banner
      ctx.fillStyle = accent;
      ctx.fillRect(leftPad, 30, mainR - leftPad, 34);
      ctx.fillStyle = paper;
      drawFittedSingleLine(
        ctx,
        (fields.headerTag || 'A FEATURE SCREENING').toUpperCase(),
        mainCenter,
        47,
        mainR - leftPad - 16,
        20,
        12,
        (s) => `700 ${s}px "Archivo", sans-serif`
      );

      ctx.fillStyle = ink;
      drawFittedSingleLine(
        ctx,
        (fields.subTag || 'FOR TODAY ONLY').toUpperCase(),
        mainCenter,
        82,
        mainR - leftPad,
        14,
        10,
        (s) => `600 ${s}px "Archivo", sans-serif`
      );
      drawRule(ctx, leftPad, 98, mainR, 98, ink, 1.8);

      ctx.font = '600 12px "Archivo", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fields.presenter, mainCenter, 118, mainR - leftPad);

      // Main title
      drawFittedSingleLine(
        ctx,
        titleUpper,
        mainCenter,
        166,
        mainR - leftPad,
        46,
        22,
        (s) => `800 ${s}px "Archivo Black", sans-serif`
      );

      drawRule(ctx, leftPad, 200, mainR, 200, ink, 2);

      // Bottom split grid
      const dateColR = leftPad + 130;
      drawRule(ctx, dateColR, 200, dateColR, h - 22, ink, 1.8);

      // Date column
      const dateCenter = (leftPad + dateColR) / 2;
      ctx.fillStyle = accent;
      ctx.font = '800 18px "Archivo", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(fields.month.toUpperCase(), dateCenter, 222, 110);
      ctx.font = '800 44px "Archivo Black", sans-serif';
      ctx.fillText(fields.day, dateCenter, 262, 110);
      ctx.font = '700 15px "Archivo", sans-serif';
      ctx.fillText(fields.year, dateCenter, 300, 110);

      // Right rows in main area
      ctx.fillStyle = ink;
      drawFittedSingleLine(
        ctx,
        fields.doorsNote || `${fields.dayOfWeek} at ${fields.time}`,
        (dateColR + mainR) / 2,
        222,
        mainR - dateColR - 12,
        18,
        12,
        (s) => `700 ${s}px "Archivo", sans-serif`
      );
      drawRule(ctx, dateColR, 240, mainR, 240, ink, 1.8);

      ctx.textAlign = 'left';
      ctx.font = '700 19px "Archivo", sans-serif';
      ctx.fillText((fields.ticketType || 'ADMIT ONE').toUpperCase(), dateColR + 18, 266, 160);
      ctx.textAlign = 'right';
      ctx.font = '800 32px "Archivo Black", sans-serif';
      ctx.fillText(fields.price, mainR - 12, 266, 130);

      drawRule(ctx, dateColR, 290, mainR, 290, ink, 1.8);
      drawFittedSingleLine(
        ctx,
        (fields.footerNote || 'NO REFUND · NO EXCHANGE').toUpperCase(),
        (dateColR + mainR) / 2,
        308,
        mainR - dateColR - 12,
        12,
        8.5,
        (s) => `700 ${s}px "Archivo", sans-serif`
      );

      // Right vertical rotated stub
      ctx.save();
      ctx.translate(stubX + (w - stubX) / 2, h / 2);
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.font = '600 8px "Archivo", sans-serif';
      ctx.fillText((fields.issuer || 'BOX OFFICE ASSOCIATION TICKET CO.').toUpperCase(), 0, -56, h - 50);

      drawRule(ctx, -(h - 56) / 2, -46, (h - 56) / 2, -46, ink, 1.4);

      ctx.font = '700 15px "Archivo", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(fields.dayOfWeek.toUpperCase(), -(h - 60) / 2, -24, 150);
      ctx.fillText(fields.month.toUpperCase(), -(h - 60) / 2, -6, 150);

      ctx.textAlign = 'center';
      ctx.font = '800 38px "Archivo Black", sans-serif';
      ctx.fillText(fields.day, 34, -14, 70);

      ctx.textAlign = 'right';
      ctx.font = '700 16px "Archivo", sans-serif';
      ctx.fillText(fields.year, (h - 60) / 2, -12, 65);

      drawRule(ctx, -(h - 56) / 2, 16, (h - 56) / 2, 16, ink, 1.4);

      ctx.textAlign = 'center';
      ctx.font = '700 13px "Archivo", sans-serif';
      ctx.fillText((fields.stampCode || 'SINGLE TICKET').toUpperCase(), 0, 30, h - 60);

      drawRule(ctx, -(h - 56) / 2, 44, (h - 56) / 2, 44, ink, 1.4);

      ctx.font = '800 19px "Archivo", sans-serif';
      ctx.fillText(`TICKET  ${fields.serial || fields.price}`, 0, 62, h - 60);

      ctx.restore();
      return;
    }

    // VERTICAL OCHRE STUB 2014
    const pad = 28;
    const stubY = h * 0.71;
    const mainC = w / 2;

    // Top accent bar
    ctx.fillStyle = accent;
    ctx.fillRect(pad, 28, w - pad * 2, 36);
    ctx.fillStyle = paper;
    drawFittedSingleLine(
      ctx,
      (fields.headerTag || 'A FEATURE SCREENING').toUpperCase(),
      mainC,
      46,
      w - pad * 2 - 16,
      19,
      11,
      (s) => `700 ${s}px "Archivo", sans-serif`
    );

    ctx.fillStyle = ink;
    drawFittedSingleLine(
      ctx,
      (fields.subTag || 'FOR TODAY ONLY').toUpperCase(),
      mainC,
      82,
      w - pad * 2,
      13,
      9,
      (s) => `600 ${s}px "Archivo", sans-serif`
    );
    drawRule(ctx, pad, 100, w - pad, 100, ink, 1.8);

    ctx.font = '600 12px "Archivo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fields.presenter, mainC, 122, w - pad * 2);

    drawWrappedTitle(
      ctx,
      titleUpper,
      mainC,
      204,
      w - pad * 2,
      116,
      (s) => `800 ${s}px "Archivo Black", sans-serif`,
      44,
      22,
      1.08
    );

    drawRule(ctx, pad, 278, w - pad, 278, ink, 2);

    // Date & admission split grid
    const dateColR = pad + 116;
    drawRule(ctx, dateColR, 278, dateColR, stubY - 18, ink, 1.8);
    const dateC = (pad + dateColR) / 2;
    ctx.fillStyle = accent;
    ctx.font = '800 17px "Archivo", sans-serif';
    ctx.fillText(fields.month.toUpperCase(), dateC, 310, 96);
    ctx.font = '800 44px "Archivo Black", sans-serif';
    ctx.fillText(fields.day, dateC, 360, 96);
    ctx.font = '700 15px "Archivo", sans-serif';
    ctx.fillText(fields.year, dateC, 408, 96);

    const rightC = (dateColR + w - pad) / 2;
    ctx.fillStyle = ink;
    drawFittedSingleLine(
      ctx,
      fields.doorsNote || `${fields.dayOfWeek} at ${fields.time}`,
      rightC,
      306,
      w - pad - dateColR - 12,
      15,
      10,
      (s) => `700 ${s}px "Archivo", sans-serif`
    );
    drawRule(ctx, dateColR, 330, w - pad, 330, ink, 1.6);

    ctx.font = '700 16px "Archivo", sans-serif';
    ctx.fillText((fields.ticketType || 'ADMIT ONE').toUpperCase(), rightC, 362, w - pad - dateColR - 12);
    ctx.font = '800 32px "Archivo Black", sans-serif';
    ctx.fillText(fields.price, rightC, 402, w - pad - dateColR - 12);
    drawRule(ctx, dateColR, 434, w - pad, 434, ink, 1.6);
    drawFittedSingleLine(
      ctx,
      (fields.footerNote || 'NO REFUND · NO EXCHANGE').toUpperCase(),
      rightC,
      458,
      w - pad - dateColR - 12,
      11,
      8,
      (s) => `700 ${s}px "Archivo", sans-serif`
    );

    // Horizontal perforation divider
    drawPerforation(ctx, 18, stubY, w - 18, stubY, rgba(ink, 0.55));

    // Bottom upright stub
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.font = '600 9px "Archivo", sans-serif';
    ctx.fillText((fields.issuer || 'BOX OFFICE ASSOCIATION TICKET CO.').toUpperCase(), mainC, stubY + 24, w - pad * 2);
    drawRule(ctx, pad, stubY + 40, w - pad, stubY + 40, ink, 1.4);

    ctx.textAlign = 'left';
    ctx.font = '700 14px "Archivo", sans-serif';
    ctx.fillText(fields.dayOfWeek.toUpperCase(), pad + 6, stubY + 68, 120);
    ctx.fillText(fields.month.toUpperCase(), pad + 6, stubY + 88, 120);

    ctx.textAlign = 'center';
    ctx.font = '800 40px "Archivo Black", sans-serif';
    ctx.fillText(fields.day, mainC + 16, stubY + 78, 80);

    ctx.textAlign = 'right';
    ctx.font = '700 16px "Archivo", sans-serif';
    ctx.fillText(fields.year, w - pad - 6, stubY + 78, 70);

    drawRule(ctx, pad, stubY + 114, w - pad, stubY + 114, ink, 1.4);

    ctx.textAlign = 'left';
    ctx.font = '700 13px "Archivo", sans-serif';
    ctx.fillText((fields.stampCode || 'SINGLE TICKET').toUpperCase(), pad + 6, stubY + 146, 150);
    ctx.textAlign = 'right';
    ctx.font = '800 19px "Archivo", sans-serif';
    ctx.fillText(`TICKET  ${fields.serial || fields.price}`, w - pad - 6, stubY + 146, 160);
    return;
  }

  // 4. RUST TERRACOTTA TAPE 1993
  if (id === 'rust-tape-93') {
    if (!isVertical) {
      const leftRailX = 112;
      const rightRailX = w - 116;

      // Left vertical rail (rotated -90deg)
      drawRule(ctx, leftRailX, 24, leftRailX, h - 24, ink, 1.8);
      ctx.save();
      ctx.translate(64, h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Screen | Row | Seat from left to right when rotated
      ctx.fillStyle = ink;
      ctx.font = '800 32px "Archivo Black", sans-serif';
      ctx.fillText(fields.venueValue, -120, -10, 65);
      ctx.font = '600 14px "Archivo", sans-serif';
      ctx.fillText(fields.venueLabel || 'Screen.', -120, 22, 70);

      ctx.fillStyle = accent;
      ctx.font = '800 32px "Archivo Black", sans-serif';
      ctx.fillText(fields.rowValue.toUpperCase(), 0, -10, 65);
      ctx.fillStyle = ink;
      ctx.font = '600 14px "Archivo", sans-serif';
      ctx.fillText(fields.rowLabel || 'Row.', 0, 22, 70);

      ctx.fillStyle = ink;
      ctx.font = '800 32px "Archivo Black", sans-serif';
      ctx.fillText(fields.seatValue, 120, -10, 65);
      ctx.font = '600 14px "Archivo", sans-serif';
      ctx.fillText(fields.seatLabel || 'Seat.', 120, 22, 70);
      ctx.restore();

      // Center area
      const mainL = leftRailX + 18;
      const mainR = rightRailX - 18;
      const mainC = (mainL + mainR) / 2;

      ctx.fillStyle = ink;
      drawFittedSingleLine(
        ctx,
        titleUpper,
        mainC,
        78,
        mainR - mainL,
        46,
        22,
        (s) => `800 ${s}px "Archivo Black", sans-serif`
      );
      drawRule(ctx, mainL, 114, mainR, 114, ink, 1.8);

      const midSplit = mainL + (mainR - mainL) * 0.37;
      drawRule(ctx, midSplit, 126, midSplit, h - 30, ink, 1.8);

      // Left sub-column: SCREEN NUMBER 03 / TICKET PRICE 5.00
      const leftSubC = (mainL + midSplit) / 2;
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.font = '700 15px "Archivo", sans-serif';
      ctx.fillText('SCREEN', leftSubC, 146, 130);
      ctx.fillText('NUMBER', leftSubC, 166, 130);
      ctx.font = '800 58px "Archivo Black", sans-serif';
      ctx.fillText(fields.venueValue.padStart(2, '0'), leftSubC, 222, 130);

      ctx.font = '700 14px "Archivo", sans-serif';
      ctx.fillText((fields.ticketType || 'TICKET PRICE').toUpperCase(), leftSubC, 282, 140);
      ctx.font = '800 40px "Archivo", sans-serif';
      ctx.fillText(fields.price, leftSubC, 326, 140);

      // Right sub-column: Date, Time, Presentation, Legal
      const rightSubC = (midSplit + mainR) / 2;
      ctx.fillStyle = accent;
      drawFittedSingleLine(
        ctx,
        `${fields.dayOfWeek} ${fields.month} ${fields.day}. ${fields.year}`.toUpperCase(),
        rightSubC,
        148,
        mainR - midSplit - 18,
        20,
        12,
        (s) => `700 ${s}px "Archivo", sans-serif`
      );
      drawFittedSingleLine(
        ctx,
        fields.time.toUpperCase(),
        rightSubC,
        178,
        mainR - midSplit - 18,
        18,
        12,
        (s) => `700 ${s}px "Archivo", sans-serif`
      );
      drawRule(ctx, midSplit + 12, 200, mainR, 200, ink, 1.8);

      ctx.fillStyle = accent;
      drawWrappedTitle(
        ctx,
        (fields.presenter || 'A MOTION PICTURE PRESENTATION').toUpperCase(),
        rightSubC,
        236,
        mainR - midSplit - 20,
        48,
        (s) => `700 ${s}px "Archivo", sans-serif`,
        17,
        11,
        1.2
      );
      ctx.fillStyle = accent;
      ctx.font = '700 16px "Archivo", sans-serif';
      ctx.fillText((fields.subTag || 'SINGLE TICKET').toUpperCase(), rightSubC, 280, mainR - midSplit - 20);
      drawRule(ctx, midSplit + 12, 300, mainR, 300, ink, 1.8);

      ctx.fillStyle = ink;
      drawWrappedTitle(
        ctx,
        fields.footerNote,
        rightSubC,
        336,
        mainR - midSplit - 18,
        54,
        (s) => `500 ${s}px "Archivo", sans-serif`,
        10.5,
        8,
        1.3
      );

      // Right rotated stub
      drawRule(ctx, rightRailX, 24, rightRailX, h - 24, ink, 1.8);
      ctx.save();
      ctx.translate(rightRailX + (w - rightRailX) / 2 - 4, h / 2);
      ctx.rotate(Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = accent;
      ctx.font = '800 32px "Archivo Black", sans-serif';
      ctx.fillText(fields.serial || fields.venueValue.padStart(2, '0'), -115, 0, 75);

      drawRule(ctx, -70, -28, -70, 28, ink, 1.5);
      ctx.fillStyle = ink;
      ctx.font = '700 13px "Archivo", sans-serif';
      ctx.fillText((fields.stampCode || 'RETAIN THIS TICKET').toUpperCase(), 38, -8, 175);
      ctx.fillText((fields.issuer || 'GOOD FOR ONE USE').toUpperCase(), 38, 10, 175);

      drawRule(ctx, -155, -28, 155, -28, ink, 1.5);
      ctx.font = '700 12px "Archivo", sans-serif';
      ctx.fillText((fields.headerTag || 'FOR TODAY ONLY').toUpperCase(), 0, -40, 220);
      ctx.restore();
      return;
    }

    // VERTICAL RUST TERRACOTTA TAPE 1993
    const pad = 28;
    const topRailY = 104;
    const botRailY = h - 108;

    // Top horizontal rail: Screen | Row | Seat
    const topCols = [
      { val: fields.venueValue, lbl: fields.venueLabel || 'Screen.', x: w * 0.22, col: ink },
      { val: fields.rowValue.toUpperCase(), lbl: fields.rowLabel || 'Row.', x: w * 0.5, col: accent },
      { val: fields.seatValue, lbl: fields.seatLabel || 'Seat.', x: w * 0.78, col: ink },
    ];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    topCols.forEach((c) => {
      ctx.fillStyle = c.col;
      ctx.font = '800 30px "Archivo Black", sans-serif';
      ctx.fillText(c.val, c.x, 48, 85);
      ctx.fillStyle = ink;
      ctx.font = '600 13px "Archivo", sans-serif';
      ctx.fillText(c.lbl, c.x, 78, 85);
    });
    drawRule(ctx, pad, topRailY, w - pad, topRailY, ink, 1.8);

    // Hero Title
    ctx.fillStyle = ink;
    drawWrappedTitle(
      ctx,
      titleUpper,
      w / 2,
      168,
      w - pad * 2,
      98,
      (s) => `800 ${s}px "Archivo Black", sans-serif`,
      44,
      22,
      1.06
    );
    drawRule(ctx, pad, 232, w - pad, 232, ink, 1.8);

    // Middle split: SCREEN NUMBER + TICKET PRICE
    const midSplitX = w * 0.5;
    drawRule(ctx, midSplitX, 242, midSplitX, 376, ink, 1.6);

    ctx.fillStyle = ink;
    ctx.font = '700 13px "Archivo", sans-serif';
    ctx.fillText('SCREEN NUMBER', (pad + midSplitX) / 2, 260, 140);
    ctx.font = '800 54px "Archivo Black", sans-serif';
    ctx.fillText(fields.venueValue.padStart(2, '0'), (pad + midSplitX) / 2, 320, 140);

    ctx.font = '700 13px "Archivo", sans-serif';
    ctx.fillText((fields.ticketType || 'TICKET PRICE').toUpperCase(), (midSplitX + w - pad) / 2, 260, 140);
    ctx.font = '800 40px "Archivo", sans-serif';
    ctx.fillText(fields.price, (midSplitX + w - pad) / 2, 320, 140);

    drawRule(ctx, pad, 386, w - pad, 386, ink, 1.8);

    // Date, Time, Presentation, Legal
    ctx.fillStyle = accent;
    drawFittedSingleLine(
      ctx,
      `${fields.dayOfWeek} ${fields.month} ${fields.day}. ${fields.year}`.toUpperCase(),
      w / 2,
      416,
      w - pad * 2,
      19,
      12,
      (s) => `700 ${s}px "Archivo", sans-serif`
    );
    ctx.font = '700 17px "Archivo", sans-serif';
    ctx.fillText(fields.time.toUpperCase(), w / 2, 444, w - pad * 2);

    drawRule(ctx, pad, 466, w - pad, 466, ink, 1.6);

    drawWrappedTitle(
      ctx,
      (fields.presenter || 'A MOTION PICTURE PRESENTATION').toUpperCase(),
      w / 2,
      498,
      w - pad * 2,
      42,
      (s) => `700 ${s}px "Archivo", sans-serif`,
      15,
      11,
      1.18
    );
    ctx.fillStyle = accent;
    ctx.font = '700 15px "Archivo", sans-serif';
    ctx.fillText((fields.subTag || 'SINGLE TICKET').toUpperCase(), w / 2, 534, w - pad * 2);

    ctx.fillStyle = ink;
    drawWrappedTitle(
      ctx,
      fields.footerNote,
      w / 2,
      572,
      w - pad * 2,
      42,
      (s) => `500 ${s}px "Archivo", sans-serif`,
      10,
      8,
      1.25
    );

    // Bottom rail stub
    drawRule(ctx, pad, botRailY, w - pad, botRailY, ink, 1.8);
    ctx.font = '700 12px "Archivo", sans-serif';
    ctx.fillText((fields.headerTag || 'FOR TODAY ONLY').toUpperCase(), w / 2, botRailY + 20, w - pad * 2);
    drawRule(ctx, pad, botRailY + 36, w - pad, botRailY + 36, ink, 1.5);

    ctx.fillStyle = accent;
    ctx.textAlign = 'left';
    ctx.font = '800 28px "Archivo Black", sans-serif';
    ctx.fillText(fields.serial || fields.venueValue.padStart(2, '0'), pad + 10, botRailY + 66, 120);

    ctx.fillStyle = ink;
    ctx.textAlign = 'right';
    ctx.font = '700 12px "Archivo", sans-serif';
    ctx.fillText((fields.stampCode || 'RETAIN THIS TICKET').toUpperCase(), w - pad - 10, botRailY + 56, 190);
    ctx.fillText((fields.issuer || 'GOOD FOR ONE USE').toUpperCase(), w - pad - 10, botRailY + 74, 190);
    return;
  }

  // 5. KRAFT MANILA 2008
  if (id === 'kraft-manila-08') {
    if (isVertical) {
      const pad = 28;
      // Top stencil stamp M   10
      ctx.fillStyle = rgba(ink, 0.85);
      ctx.font = '700 34px "Courier Prime", monospace';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillText(fields.rowValue.toUpperCase(), w * 0.34, 58, 70);
      ctx.fillText(fields.seatValue, w * 0.68, 58, 90);

      ctx.fillStyle = ink;
      drawFittedSingleLine(
        ctx,
        `${fields.dayOfWeek} | ${fields.month.slice(0, 3)}. ${fields.day}. ${fields.year}`.toUpperCase(),
        w / 2,
        104,
        w - pad * 2,
        17,
        11,
        (s) => `700 ${s}px "Archivo", sans-serif`
      );
      drawRule(ctx, pad, 124, w - pad, 124, ink, 1.8);

      ctx.font = '700 28px "Courier Prime", monospace';
      ctx.fillText(fields.price, w / 2, 150, 180);
      drawRule(ctx, pad, 174, w - pad, 174, ink, 1.8);

      ctx.font = '700 15px "Archivo", sans-serif';
      ctx.fillText((fields.ticketType || 'SINGLE TICKET').toUpperCase(), w / 2, 194, w - pad * 2);
      drawRule(ctx, pad, 212, w - pad, 212, ink, 1.8);

      // Date split
      ctx.textAlign = 'center';
      ctx.font = '700 13px "Archivo", sans-serif';
      ctx.fillText((fields.doorsNote || 'GOOD ONLY').toUpperCase(), w * 0.33, 236, 150);
      ctx.font = '700 15px "Archivo", sans-serif';
      ctx.fillText(fields.dayOfWeek.toUpperCase(), w * 0.33, 258, 150);
      ctx.font = '700 24px "Archivo", sans-serif';
      ctx.fillText(fields.month.toUpperCase(), w * 0.33, 288, 150);

      // Big day + vertical year
      ctx.font = '700 66px "Oswald", sans-serif';
      ctx.fillText(fields.day, w * 0.72, 266, 100);
      ctx.save();
      ctx.translate(w - pad - 18, 266);
      ctx.rotate(-Math.PI / 2);
      ctx.font = '700 20px "Courier Prime", monospace';
      ctx.fillText(fields.year, 0, 0);
      ctx.restore();

      drawRule(ctx, pad, 316, w - pad, 316, ink, 1.8);

      ctx.font = '700 19px "Archivo", sans-serif';
      ctx.fillText((fields.presenter || 'BOX OFFICE CO.').toUpperCase(), w / 2, 352, w - pad * 2);

      // Hero stacked title
      drawWrappedTitle(
        ctx,
        titleUpper,
        w / 2,
        432,
        w - pad * 2,
        128,
        (s) => `800 ${s}px "Archivo Black", sans-serif`,
        48,
        24,
        1.06
      );

      ctx.font = '600 14px "Archivo", sans-serif';
      ctx.fillText((fields.subTag || 'GLOBAL TICKET COMPANY').toUpperCase(), w / 2, 514, w - pad * 2);
      drawRule(ctx, pad, 538, w - pad, 538, ink, 1.8);

      drawWrappedTitle(
        ctx,
        (fields.headerTag || 'A FILM FEATURE PRESENTATION').toUpperCase(),
        w / 2,
        580,
        w - pad * 2,
        64,
        (s) => `800 ${s}px "Archivo Black", sans-serif`,
        22,
        13,
        1.15
      );
      drawRule(ctx, pad, 624, w - pad, 624, ink, 1.8);

      ctx.fillStyle = rgba(ink, 0.85);
      ctx.font = '700 24px "Courier Prime", monospace';
      ctx.fillText(fields.serial || '6030280', w / 2, 654, w - pad * 2);
      return;
    }

    // HORIZONTAL KRAFT MANILA 2008
    const pad = 28;
    const splitX = w * 0.38;
    const leftC = (pad + splitX - 12) / 2;
    const rightL = splitX + 18;
    const rightR = w - pad;
    const rightC = (rightL + rightR) / 2;

    drawRule(ctx, splitX, 24, splitX, h - 24, ink, 1.8);

    // Left metadata column
    ctx.fillStyle = rgba(ink, 0.85);
    ctx.font = '700 30px "Courier Prime", monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(fields.rowValue.toUpperCase(), pad + 60, 52, 65);
    ctx.fillText(fields.seatValue, splitX - 64, 52, 85);

    ctx.fillStyle = ink;
    drawFittedSingleLine(
      ctx,
      `${fields.dayOfWeek} | ${fields.month.slice(0, 3)}. ${fields.day}. ${fields.year}`.toUpperCase(),
      leftC,
      92,
      splitX - pad - 16,
      14,
      10,
      (s) => `700 ${s}px "Archivo", sans-serif`
    );
    drawRule(ctx, pad, 112, splitX - 14, 112, ink, 1.8);

    ctx.font = '700 26px "Courier Prime", monospace';
    ctx.fillText(fields.price, leftC, 138, 160);
    drawRule(ctx, pad, 162, splitX - 14, 162, ink, 1.8);

    ctx.font = '700 14px "Archivo", sans-serif';
    ctx.fillText((fields.ticketType || 'SINGLE TICKET').toUpperCase(), leftC, 182, splitX - pad - 16);
    drawRule(ctx, pad, 200, splitX - 14, 200, ink, 1.8);

    // Date split inside left column
    ctx.font = '700 11px "Archivo", sans-serif';
    ctx.fillText((fields.doorsNote || 'GOOD ONLY').toUpperCase(), pad + 56, 224, 96);
    ctx.font = '700 13px "Archivo", sans-serif';
    ctx.fillText(fields.dayOfWeek.toUpperCase(), pad + 56, 244, 96);
    ctx.font = '700 20px "Archivo", sans-serif';
    ctx.fillText(fields.month.toUpperCase(), pad + 56, 272, 96);

    ctx.font = '700 58px "Oswald", sans-serif';
    ctx.fillText(fields.day, splitX - 66, 250, 84);
    ctx.save();
    ctx.translate(splitX - 24, 250);
    ctx.rotate(-Math.PI / 2);
    ctx.font = '700 16px "Courier Prime", monospace';
    ctx.fillText(fields.year, 0, 0);
    ctx.restore();

    drawRule(ctx, pad, 304, splitX - 14, 304, ink, 1.8);
    ctx.fillStyle = rgba(ink, 0.85);
    ctx.font = '700 20px "Courier Prime", monospace';
    ctx.fillText(fields.serial || '6030280', leftC, 336, splitX - pad - 16);

    // Right Hero Column
    ctx.fillStyle = ink;
    ctx.font = '700 18px "Archivo", sans-serif';
    ctx.fillText((fields.presenter || 'BOX OFFICE CO.').toUpperCase(), rightC, 54, rightR - rightL);

    drawWrappedTitle(
      ctx,
      titleUpper,
      rightC,
      152,
      rightR - rightL - 8,
      126,
      (s) => `800 ${s}px "Archivo Black", sans-serif`,
      48,
      24,
      1.06
    );

    ctx.font = '600 13px "Archivo", sans-serif';
    ctx.fillText((fields.subTag || 'GLOBAL TICKET COMPANY').toUpperCase(), rightC, 242, rightR - rightL);
    drawRule(ctx, rightL, 266, rightR, 266, ink, 1.8);

    drawWrappedTitle(
      ctx,
      (fields.headerTag || 'A FILM FEATURE PRESENTATION').toUpperCase(),
      rightC,
      320,
      rightR - rightL - 8,
      68,
      (s) => `800 ${s}px "Archivo Black", sans-serif`,
      21,
      13,
      1.15
    );
    return;
  }

  // 6. MAGENTA STUB CUT 2008
  if (id === 'magenta-cut-08') {
    if (isVertical) {
      const pad = 28;
      const seamY = h * 0.7;

      // Top main section (0 .. seamY)
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 12px "Archivo", sans-serif';
      ctx.fillText(
        (fields.presenter || 'MOVIE ENTERTAINMENT PRESENTS').toUpperCase(),
        w / 2,
        44,
        w - pad * 2
      );

      drawWrappedTitle(
        ctx,
        titleUpper,
        w / 2,
        142,
        w - pad * 2,
        136,
        (s) => `800 ${s}px "Archivo Black", sans-serif`,
        48,
        22,
        1.06
      );

      ctx.font = '600 13px "Archivo", sans-serif';
      ctx.fillText((fields.headerTag || 'A FEATURE SCREENING').toUpperCase(), w / 2, 234, w - pad * 2);
      drawRule(ctx, pad, 258, w - pad, 258, ink, 1.8);

      // Middle split: Date left | Day/Time right
      const midSplit = w * 0.48;
      drawRule(ctx, midSplit, 258, midSplit, 412, ink, 1.8);

      ctx.font = '700 16px "Archivo", sans-serif';
      ctx.fillText(fields.month.slice(0, 3).toUpperCase(), (pad + midSplit) / 2, 290, 90);
      ctx.font = '800 62px "Archivo Black", sans-serif';
      ctx.fillText(fields.day, (pad + midSplit) / 2, 344, 110);
      ctx.font = '700 15px "Courier Prime", monospace';
      ctx.fillText(fields.year, (pad + midSplit) / 2, 392, 90);

      const rC = (midSplit + w - pad) / 2;
      ctx.font = '600 13px "Archivo", sans-serif';
      ctx.fillText((fields.ticketType || 'SINGLE TICKET').toUpperCase(), rC, 286, w - pad - midSplit - 16);
      drawRule(ctx, midSplit, 312, w - pad, 312, ink, 1.8);
      ctx.font = '700 19px "Archivo", sans-serif';
      ctx.fillText(fields.dayOfWeek.toUpperCase(), rC, 348, w - pad - midSplit - 16);
      ctx.font = '600 18px "Archivo", sans-serif';
      ctx.fillText(fields.time.toUpperCase(), rC, 384, w - pad - midSplit - 16);

      ctx.font = '600 10px "Archivo", sans-serif';
      ctx.fillText((fields.footerNote || '').toUpperCase(), w / 2, seamY - 22, w - pad * 2);

      // Tear perforation across seamY
      drawPerforation(ctx, 20, seamY, w - 20, seamY, rgba(ink, 0.35));

      // Bottom 3 horizontal colored strips
      // Strip 3 (closest to tear line): SCR | ROW | SEAT
      const s3Y = seamY + 14;
      ctx.fillStyle = accent;
      ctx.fillRect(30, s3Y, w - 60, 56);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.font = '700 10px "Archivo", sans-serif';
      ctx.fillText((fields.venueLabel || 'SCR').toUpperCase(), w * 0.25, s3Y + 16, 70);
      ctx.fillText((fields.rowLabel || 'ROW').toUpperCase(), w * 0.5, s3Y + 16, 70);
      ctx.fillText((fields.seatLabel || 'SEAT').toUpperCase(), w * 0.75, s3Y + 16, 70);
      ctx.font = '700 22px "Courier Prime", monospace';
      ctx.fillText(fields.venueValue, w * 0.25, s3Y + 40, 70);
      ctx.fillText(fields.rowValue.toUpperCase(), w * 0.5, s3Y + 40, 70);
      ctx.fillText(fields.seatValue, w * 0.75, s3Y + 40, 70);

      // Strip 2: dark plum bar
      const s2Y = s3Y + 64;
      ctx.fillStyle = band;
      ctx.fillRect(18, s2Y, w - 36, 26);
      ctx.fillStyle = accent;
      ctx.font = '700 9.5px "Archivo", sans-serif';
      ctx.fillText('NO REFUND   ·   PRICE   ·   NO EXCHANGE', w / 2, s2Y + 13, w - 56);

      // Strip 1: pale pink price bar
      const s1Y = s2Y + 34;
      const s1H = Math.max(44, h - s1Y - 28);
      ctx.fillStyle = accent;
      ctx.fillRect(30, s1Y, w - 60, s1H);
      ctx.fillStyle = ink;
      ctx.font = '700 28px "Courier Prime", monospace';
      ctx.fillText(fields.price, w / 2, s1Y + s1H / 2, w - 80);
      return;
    }

    const seamX = w * 0.285;

    // Left 3 vertical colored strips
    // Strip 1: pale pink price bar
    ctx.fillStyle = accent;
    ctx.fillRect(36, 36, 40, h - 72);
    ctx.save();
    ctx.translate(56, h / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = ink;
    ctx.font = '700 26px "Courier Prime", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fields.price, 0, 0, h - 90);
    ctx.restore();

    // Strip 2: dark plum bar
    ctx.fillStyle = band;
    ctx.fillRect(76, 20, 26, h - 40);
    ctx.save();
    ctx.translate(89, h / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = accent;
    ctx.font = '700 9px "Archivo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NO REFUND          PRICE          NO EXCHANGE', 0, 0, h - 60);
    ctx.restore();

    // Strip 3: pale pink seat strip
    ctx.fillStyle = accent;
    ctx.fillRect(114, 36, 56, h - 72);
    ctx.save();
    ctx.translate(142, h / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 10px "Archivo", sans-serif';
    ctx.fillText((fields.venueLabel || 'SCR').toUpperCase(), -94, -12, 60);
    ctx.fillText((fields.rowLabel || 'ROW').toUpperCase(), 0, -12, 60);
    ctx.fillText((fields.seatLabel || 'SEAT').toUpperCase(), 94, -12, 60);
    ctx.font = '700 22px "Courier Prime", monospace';
    ctx.fillText(fields.venueValue, -94, 10, 60);
    ctx.fillText(fields.rowValue.toUpperCase(), 0, 10, 60);
    ctx.fillText(fields.seatValue, 94, 10, 60);
    ctx.restore();

    // Subtle tear perforation at seamX
    drawPerforation(ctx, seamX, 22, seamX, h - 22, rgba(ink, 0.35));

    // Right main content
    const mainL = seamX + 26;
    const mainR = w - 34;
    const mainC = (mainL + mainR) / 2;

    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 13px "Archivo", sans-serif';
    ctx.fillText((fields.presenter || 'MOVIE ENTERTAINMENT PRESENTS').toUpperCase(), mainC, 46, mainR - mainL);

    drawFittedSingleLine(
      ctx,
      titleUpper,
      mainC,
      106,
      mainR - mainL,
      46,
      22,
      (s) => `800 ${s}px "Archivo Black", sans-serif`
    );

    ctx.font = '600 13px "Archivo", sans-serif';
    ctx.fillText((fields.headerTag || 'A FEATURE SCREENING').toUpperCase(), mainC, 148, mainR - mainL);
    drawRule(ctx, mainL + 16, 170, mainR - 16, 170, ink, 1.8);

    const midSplit = mainC + 10;
    drawRule(ctx, midSplit, 170, midSplit, 286, ink, 1.8);

    // Date side: vertical letters of Month + big Day + vertical Year
    const mChars = fields.month.slice(0, 3).toUpperCase().split('');
    ctx.font = '700 14px "Archivo", sans-serif';
    mChars.forEach((ch, idx) => {
      ctx.fillText(ch, mainL + 42, 198 + idx * 24);
    });

    ctx.font = '800 64px "Archivo Black", sans-serif';
    ctx.fillText(fields.day, (mainL + midSplit) / 2 + 4, 228, 100);

    const yChars = fields.year.split('');
    ctx.font = '700 13px "Archivo", sans-serif';
    yChars.forEach((ch, idx) => {
      ctx.fillText(ch, midSplit - 26, 194 + idx * 19);
    });

    // Right side of split: SINGLE TICKET / FRIDAY / TIME
    const rC = (midSplit + mainR - 16) / 2;
    ctx.font = '600 14px "Archivo", sans-serif';
    ctx.fillText((fields.ticketType || 'SINGLE TICKET').toUpperCase(), rC, 194, mainR - midSplit - 24);
    drawRule(ctx, midSplit, 216, mainR - 16, 216, ink, 1.8);
    ctx.font = '700 20px "Archivo", sans-serif';
    ctx.fillText(fields.dayOfWeek.toUpperCase(), rC, 242, mainR - midSplit - 24);
    ctx.font = '600 19px "Archivo", sans-serif';
    ctx.fillText(fields.time.toUpperCase(), rC, 270, mainR - midSplit - 24);

    // Bottom legal
    ctx.font = '600 9.5px "Archivo", sans-serif';
    ctx.fillText((fields.footerNote || '').toUpperCase(), mainC, h - 34, mainR - mainL);
    return;
  }

  // 7. OLIVE CHAMFER 1979
  if (id === 'olive-chamfer-79') {
    if (!isVertical) {
      const pad = 34;
      const stubX = w * 0.66;
      const mainW = stubX - pad - 18;
      const mainC = pad + mainW / 2;

      ctx.fillStyle = ink;
      ctx.textBaseline = 'middle';

      // Left header bar
      ctx.textAlign = 'left';
      ctx.font = '600 22px "Oswald", sans-serif';
      ctx.fillText((fields.headerTag || 'NOW SCREENING').toUpperCase(), pad, 48, mainW * 0.62);
      ctx.textAlign = 'right';
      ctx.font = '500 16px "Oswald", sans-serif';
      ctx.fillText((fields.ticketType || 'SINGLE TICKET').toUpperCase(), stubX - 18, 48, mainW * 0.36);

      drawRule(ctx, pad, 74, stubX - 18, 74, ink, 2.2);

      // Hero stacked title
      drawWrappedTitle(
        ctx,
        titleUpper,
        mainC,
        170,
        mainW,
        142,
        (s) => `800 ${s}px "Archivo Black", sans-serif`,
        52,
        24,
        1.06
      );

      drawRule(ctx, pad, 262, stubX - 18, 262, ink, 2.2);

      ctx.textAlign = 'center';
      drawFittedSingleLine(
        ctx,
        `${(fields.subTag || 'STANDARD SEAT').toUpperCase()}  ${fields.price}`,
        mainC,
        292,
        mainW,
        24,
        14,
        (s) => `600 ${s}px "Oswald", sans-serif`
      );
      ctx.font = '600 12px "Archivo", sans-serif';
      ctx.fillText(fields.footerNote, mainC, 326, mainW);
      ctx.font = '600 10.5px "Archivo", sans-serif';
      ctx.fillText((fields.issuer || 'NATIONAL TICKET CO.').toUpperCase(), mainC, 350, mainW);

      // Vertical divider rule
      drawRule(ctx, stubX, 26, stubX, h - 26, ink, 2.2);

      // Right stub: 3 columns SCREEN | ROW | SEAT on top + date below
      const stubL = stubX + 18;
      const stubW = w - pad - stubL;
      const cols = [
        { val: fields.venueValue, label: fields.venueLabel || 'SCREEN', x: stubL + stubW * 0.18 },
        { val: fields.rowValue.toUpperCase(), label: fields.rowLabel || 'ROW', x: stubL + stubW * 0.5 },
        { val: fields.seatValue, label: fields.seatLabel || 'SEAT', x: stubL + stubW * 0.82 },
      ];
      ctx.textAlign = 'center';
      cols.forEach((c) => {
        ctx.font = '700 32px "Oswald", sans-serif';
        ctx.fillText(c.val, c.x, 56, 56);
        ctx.font = '600 11px "Archivo", sans-serif';
        ctx.fillText(c.label.toUpperCase(), c.x, 86, 56);
      });

      drawRule(ctx, stubL, 110, w - pad, 110, ink, 2.2);

      const stubC = stubL + stubW / 2;
      ctx.font = '700 13px "Archivo", sans-serif';
      ctx.fillText((fields.doorsNote || 'GOOD ONLY').toUpperCase(), stubC, 142, stubW);
      ctx.font = '700 28px "Oswald", sans-serif';
      ctx.fillText(
        `${fields.dayOfWeek.slice(0, 3)}. ${fields.month.slice(0, 3)}.`.toUpperCase(),
        stubC,
        180,
        stubW
      );
      ctx.font = '700 66px "Oswald", sans-serif';
      ctx.fillText(fields.day, stubC, 248, stubW);
      drawRule(ctx, stubL, 300, w - pad, 300, ink, 2.2);
      ctx.font = '700 22px "Courier Prime", monospace';
      ctx.fillText(fields.year, stubC, 336, stubW);
      return;
    }

    const pad = 26;
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Top 3 columns: 4 SCREEN | J ROW | 13 SEAT
    const cols = [
      { val: fields.venueValue, label: fields.venueLabel || 'SCREEN', x: w * 0.22 },
      { val: fields.rowValue.toUpperCase(), label: fields.rowLabel || 'ROW', x: w * 0.5 },
      { val: fields.seatValue, label: fields.seatLabel || 'SEAT', x: w * 0.78 },
    ];
    cols.forEach((c) => {
      ctx.font = '700 44px "Oswald", sans-serif';
      ctx.fillText(c.val, c.x, 56, 90);
      ctx.font = '600 14px "Archivo", sans-serif';
      ctx.fillText(c.label.toUpperCase(), c.x, 96, 90);
    });

    drawRule(ctx, pad, 120, w - pad, 120, ink, 2.2);

    drawFittedSingleLine(
      ctx,
      `${(fields.subTag || 'STANDARD SEAT').toUpperCase()}  ${fields.price}`,
      w / 2,
      152,
      w - pad * 2,
      30,
      16,
      (s) => `600 ${s}px "Oswald", sans-serif`
    );

    drawRule(ctx, pad, 184, w - pad, 184, ink, 2.2);

    drawFittedSingleLine(
      ctx,
      (fields.headerTag || 'NOW SCREENING').toUpperCase(),
      w / 2,
      226,
      w - pad * 2,
      36,
      18,
      (s) => `600 ${s}px "Oswald", sans-serif`
    );
    drawFittedSingleLine(
      ctx,
      (fields.ticketType || 'SINGLE TICKET').toUpperCase(),
      w / 2,
      268,
      w - pad * 2,
      24,
      14,
      (s) => `500 ${s}px "Oswald", sans-serif`
    );

    drawRule(ctx, pad, 300, w - pad, 300, ink, 2.2);

    // Huge stacked title
    drawWrappedTitle(
      ctx,
      titleUpper,
      w / 2,
      392,
      w - pad * 2,
      145,
      (s) => `800 ${s}px "Archivo Black", sans-serif`,
      52,
      26,
      1.06
    );

    drawRule(ctx, pad, 484, w - pad, 484, ink, 2.2);

    // Date row: GOOD ONLY / FRI. MAY. | 25 + vertical 1979
    ctx.textAlign = 'center';
    ctx.font = '700 16px "Archivo", sans-serif';
    ctx.fillText((fields.doorsNote || 'GOOD ONLY').toUpperCase(), w * 0.34, 514, 175);
    ctx.font = '700 34px "Oswald", sans-serif';
    ctx.fillText(
      `${fields.dayOfWeek.slice(0, 3)}. ${fields.month.slice(0, 3)}.`.toUpperCase(),
      w * 0.34,
      556,
      185
    );

    ctx.font = '700 68px "Oswald", sans-serif';
    ctx.fillText(fields.day, w * 0.74, 540, 100);
    ctx.save();
    ctx.translate(w - pad - 16, 540);
    ctx.rotate(-Math.PI / 2);
    ctx.font = '700 20px "Courier Prime", monospace';
    ctx.fillText(fields.year, 0, 0);
    ctx.restore();

    drawRule(ctx, pad, 594, w - pad, 594, ink, 2.2);

    ctx.font = '600 13px "Archivo", sans-serif';
    ctx.fillText(fields.footerNote, w / 2, 622, w - pad * 2);
    ctx.font = '600 11px "Archivo", sans-serif';
    ctx.fillText((fields.issuer || 'NATIONAL TICKET CO.').toUpperCase(), w / 2, 646, w - pad * 2);
    return;
  }

  // 8. ROSE VOUCHER 2024
  if (id === 'rose-voucher-24') {
    if (isVertical) {
      const pad = 28;
      ctx.fillStyle = ink;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.font = '700 17px "Archivo", sans-serif';
      ctx.fillText((fields.headerTag || 'MOVIE ENTERTAINMENT').toUpperCase(), pad, 44, w - pad * 2 - 92);
      ctx.font = '600 10.5px "Archivo", sans-serif';
      ctx.fillText((fields.subTag || 'A MOTION PICTURE PRESENTATION').toUpperCase(), pad, 64, w - pad * 2 - 92);

      ctx.textAlign = 'right';
      ctx.font = '700 20px "Courier Prime", monospace';
      ctx.fillText(fields.serial || '00967', w - pad, 54, 88);

      // Crimson accent bar
      ctx.fillStyle = accent;
      ctx.fillRect(pad, 84, w - pad * 2, 20);
      drawRule(ctx, pad + 6, 94, w - pad - 6, 94, ink, 1.8);

      // Main upper section
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.font = '600 11px "Archivo", sans-serif';
      ctx.fillText(fields.presenter, w / 2, 128, w - pad * 2);

      drawWrappedTitle(
        ctx,
        titleUpper,
        w / 2,
        208,
        w - pad * 2,
        118,
        (s) => `700 ${s}px "Oswald", sans-serif`,
        48,
        22,
        1.06
      );

      ctx.font = '700 18px "Archivo", sans-serif';
      ctx.fillText(`${fields.dayOfWeek}, ${fields.month} ${fields.day} ${fields.year}`, w / 2, 294, w - pad * 2);
      ctx.font = '600 13px "Archivo", sans-serif';
      ctx.fillText(`at ${fields.time}  ${fields.doorsNote}`, w / 2, 322, w - pad * 2);

      ctx.font = '700 17px "Archivo", sans-serif';
      ctx.fillText(`${(fields.ticketType || 'GENERAL SEATS').toUpperCase()}  ${fields.price}`, w / 2, 358, w - pad * 2);

      ctx.font = '600 9.5px "Archivo", sans-serif';
      ctx.fillText((fields.footerNote || 'FOR CONDITIONS OF SALE SEE OVER').toUpperCase(), w / 2, 394, w - pad * 2);

      // Horizontal stub divider
      drawRule(ctx, pad, 420, w - pad, 420, ink, 1.8);

      // Lower stub
      ctx.fillStyle = band;
      ctx.fillRect(pad + 24, 440, w - (pad + 24) * 2, 36);
      ctx.fillStyle = rgba(ink, 0.88);
      ctx.font = '700 20px "Courier Prime", monospace';
      ctx.fillText((fields.stampCode || 'GEN. ADM.').toUpperCase(), w / 2, 458, w - (pad + 32) * 2);

      ctx.font = '700 14px "Courier Prime", monospace';
      ctx.fillText(
        `${fields.month.slice(0, 3).toUpperCase()}. ${fields.day}. ${fields.year}`,
        w / 2,
        498,
        w - pad * 2
      );

      ctx.fillStyle = ink;
      ctx.font = '700 15px "Archivo", sans-serif';
      ctx.fillText((fields.venueLabel || 'SCREEN').toUpperCase(), w * 0.25, 540, 110);
      ctx.font = '800 32px "Archivo", sans-serif';
      ctx.fillText(fields.venueValue.padStart(2, '0'), w * 0.25, 574, 110);

      drawRule(ctx, w * 0.44, 524, w * 0.44, 594, ink, 1.6);

      ctx.font = '700 13px "Archivo", sans-serif';
      ctx.fillText((fields.rowLabel || 'ROW').toUpperCase(), w * 0.58, 540, 70);
      ctx.fillText((fields.seatLabel || 'SEAT').toUpperCase(), w * 0.80, 540, 70);
      ctx.font = '800 26px "Archivo", sans-serif';
      ctx.fillText(fields.rowValue.toUpperCase(), w * 0.58, 574, 70);
      ctx.fillText(fields.seatValue, w * 0.80, 574, 70);

      drawRule(ctx, pad, 610, w - pad, 610, ink, 1.6);
      ctx.font = '600 10px "Archivo", sans-serif';
      ctx.fillText((fields.issuer || 'TO BE RETAINED').toUpperCase(), w / 2, h - 32, w - pad * 2);
      return;
    }

    const pad = 34;
    // Top header & serial
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 22px "Archivo", sans-serif';
    ctx.fillText((fields.headerTag || 'MOVIE ENTERTAINMENT').toUpperCase(), pad, 44, 420);
    ctx.font = '600 12px "Archivo", sans-serif';
    ctx.fillText((fields.subTag || 'A MOTION PICTURE PRESENTATION').toUpperCase(), pad, 68, 420);

    ctx.textAlign = 'right';
    ctx.font = '700 24px "Courier Prime", monospace';
    ctx.fillText(fields.serial || '00967', w - pad, 56, 160);

    // Crimson accent bar with thin inner line
    ctx.fillStyle = accent;
    ctx.fillRect(pad, 86, w - pad * 2, 22);
    drawRule(ctx, pad + 8, 97, w - pad - 8, 97, ink, 1.8);

    const stubX = w * 0.64;
    drawRule(ctx, stubX, 120, stubX, h - 26, ink, 1.8);

    // Left main section
    const mainC = (pad + stubX - 18) / 2;
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.font = '600 11px "Archivo", sans-serif';
    ctx.fillText(fields.presenter, mainC, 134, stubX - pad - 24);

    drawFittedSingleLine(
      ctx,
      titleUpper,
      mainC,
      188,
      stubX - pad - 24,
      46,
      20,
      (s) => `700 ${s}px "Oswald", sans-serif`
    );

    ctx.font = '700 18px "Archivo", sans-serif';
    ctx.fillText(`${fields.dayOfWeek}, ${fields.month} ${fields.day} ${fields.year}`, mainC, 240, stubX - pad - 24);
    ctx.font = '600 13px "Archivo", sans-serif';
    ctx.fillText(`at ${fields.time}  ${fields.doorsNote}`, mainC, 266, stubX - pad - 24);

    ctx.font = '700 17px "Archivo", sans-serif';
    ctx.fillText(`${(fields.ticketType || 'GENERAL SEATS').toUpperCase()}  ${fields.price}`, mainC, 304, stubX - pad - 24);

    ctx.font = '600 9.5px "Archivo", sans-serif';
    ctx.fillText((fields.footerNote || 'FOR CONDITIONS OF SALE SEE OVER').toUpperCase(), mainC, h - 32, stubX - pad - 24);

    // Right stub
    const stubC = (stubX + w - pad) / 2;
    ctx.fillStyle = band;
    ctx.fillRect(stubX + 18, 128, w - pad - stubX - 30, 36);
    ctx.fillStyle = rgba(ink, 0.85);
    ctx.font = '700 20px "Courier Prime", monospace';
    ctx.fillText((fields.stampCode || 'GEN. ADM.').toUpperCase(), stubC, 147, w - pad - stubX - 36);

    ctx.font = '700 14px "Courier Prime", monospace';
    ctx.fillText(
      `${fields.month.slice(0, 3).toUpperCase()}. ${fields.day}. ${fields.year}`,
      stubC,
      180,
      w - pad - stubX - 24
    );

    ctx.fillStyle = ink;
    ctx.font = '700 16px "Archivo", sans-serif';
    ctx.fillText((fields.venueLabel || 'SCREEN').toUpperCase(), stubC, 214, 150);
    ctx.font = '800 30px "Archivo", sans-serif';
    ctx.fillText(fields.venueValue.padStart(2, '0'), stubC, 246, 150);

    drawRule(ctx, stubX + 18, 274, w - pad - 12, 274, ink, 1.8);

    const col1 = stubX + (w - pad - stubX) * 0.3;
    const col2 = stubX + (w - pad - stubX) * 0.72;
    ctx.font = '700 13px "Archivo", sans-serif';
    ctx.fillText((fields.rowLabel || 'ROW').toUpperCase(), col1, 294, 70);
    ctx.fillText((fields.seatLabel || 'SEAT').toUpperCase(), col2, 294, 70);
    ctx.font = '800 22px "Archivo", sans-serif';
    ctx.fillText(fields.rowValue.toUpperCase(), col1, 320, 70);
    ctx.fillText(fields.seatValue, col2, 320, 70);

    ctx.font = '600 9.5px "Archivo", sans-serif';
    ctx.fillText((fields.issuer || 'TO BE RETAINED').toUpperCase(), stubC, h - 32, 160);
    return;
  }

  // 9. COBALT FRAME 1980
  if (id === 'cobalt-frame-80') {
    if (!isVertical) {
      // Horizontal rectangular hairline frame
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 24, w - 48, h - 48);

      const pad = 42;
      ctx.fillStyle = ink;
      ctx.textBaseline = 'middle';

      // Top header & date bar
      ctx.textAlign = 'left';
      ctx.font = '700 14px "Archivo", sans-serif';
      ctx.fillText(
        (fields.headerTag || 'A FILM FEATURE PRESENTATION').toUpperCase(),
        pad,
        52,
        w * 0.44
      );
      ctx.textAlign = 'right';
      ctx.font = '700 14px "Archivo", sans-serif';
      ctx.fillText(
        `${fields.dayOfWeek.toUpperCase()} ${fields.day} ${fields.month.toUpperCase()} ${fields.year}`,
        w - pad,
        52,
        w * 0.46
      );
      drawRule(ctx, pad, 76, w - pad, 76, ink, 1.8);

      // Left main content + right SCR/ROW/SEAT band box
      const boxX = w - pad - 188;
      const mainW = boxX - pad - 24;
      const mainC = pad + mainW / 2;

      ctx.textAlign = 'center';
      ctx.font = '600 14px "Archivo", sans-serif';
      ctx.fillText(fields.presenter, mainC, 102, mainW);

      drawWrappedTitle(
        ctx,
        titleUpper,
        mainC,
        186,
        mainW,
        120,
        (s) => `800 ${s}px "Archivo", sans-serif`,
        48,
        22,
        1.06
      );

      ctx.font = 'italic 12px "Playfair Display", Georgia, serif';
      ctx.fillText(
        fields.subTag || `Official Ticket Licensing ${fields.serial}`,
        mainC,
        266,
        mainW
      );

      // Right highlight strip for SCR | ROW | SEAT (3 stacked rows)
      ctx.fillStyle = band;
      ctx.fillRect(boxX, 94, 188, 188);

      const rows = [
        { label: fields.venueLabel || 'SCR', val: fields.venueValue, y: 126 },
        { label: fields.rowLabel || 'ROW', val: fields.rowValue.toUpperCase(), y: 188 },
        { label: fields.seatLabel || 'SEAT', val: fields.seatValue, y: 250 },
      ];
      rows.forEach((r) => {
        ctx.fillStyle = accent;
        ctx.textAlign = 'left';
        ctx.font = '700 13px "Archivo", sans-serif';
        ctx.fillText(r.label.toUpperCase(), boxX + 18, r.y, 70);
        ctx.textAlign = 'right';
        ctx.font = '700 24px "Courier Prime", monospace';
        ctx.fillText(r.val, boxX + 170, r.y, 90);
      });

      drawRule(ctx, pad, 298, w - pad, 298, ink, 1.8);

      ctx.fillStyle = ink;
      ctx.textAlign = 'left';
      ctx.font = '700 20px "Archivo", sans-serif';
      ctx.fillText((fields.ticketType || 'SINGLE TICKET').toUpperCase(), pad, 330, 210);
      ctx.font = '700 21px "Archivo", sans-serif';
      ctx.fillText(fields.price, pad + 216, 330, 90);

      ctx.textAlign = 'right';
      ctx.font = '500 11.5px "Archivo", sans-serif';
      ctx.fillText(fields.doorsNote || `at ${fields.time}`, w - pad, 322, 180);
      ctx.fillText(fields.footerNote, w - pad, 342, w - pad * 2 - 310);
      return;
    }

    // Double rectangular hairline frame
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 44, w - 40, h - 88);

    const pad = 34;
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    drawFittedSingleLine(
      ctx,
      (fields.headerTag || 'A FILM FEATURE PRESENTATION').toUpperCase(),
      w / 2,
      82,
      w - pad * 2,
      20,
      12,
      (s) => `700 ${s}px "Archivo", sans-serif`
    );
    drawRule(ctx, pad, 106, w - pad, 106, ink, 1.8);

    drawFittedSingleLine(
      ctx,
      `${fields.dayOfWeek.toUpperCase()} ${fields.day} ${fields.month.toUpperCase()} ${fields.year}`,
      w / 2,
      138,
      w - pad * 2,
      20,
      12,
      (s) => `700 ${s}px "Archivo", sans-serif`
    );
    ctx.font = '600 16px "Archivo", sans-serif';
    ctx.fillText(fields.doorsNote || `at ${fields.time}`, w / 2, 168, w - pad * 2);

    ctx.font = '600 16px "Archivo", sans-serif';
    ctx.fillText(fields.presenter, w / 2, 224, w - pad * 2);

    // Big stacked title
    drawWrappedTitle(
      ctx,
      titleUpper,
      w / 2,
      324,
      w - pad * 2,
      140,
      (s) => `800 ${s}px "Archivo", sans-serif`,
      52,
      24,
      1.08
    );

    ctx.font = 'italic 12px "Playfair Display", Georgia, serif';
    ctx.fillText(fields.subTag || `Official Ticket Licensing ${fields.serial}`, w / 2, 434, w - pad * 2);

    // Pale highlight strip for SCR | ROW | SEAT
    ctx.fillStyle = band;
    ctx.fillRect(pad, 456, w - pad * 2, 68);

    const cols = [
      { label: fields.venueLabel || 'SCR', val: fields.venueValue, x: w * 0.24 },
      { label: fields.rowLabel || 'ROW', val: fields.rowValue.toUpperCase(), x: w * 0.5 },
      { label: fields.seatLabel || 'SEAT', val: fields.seatValue, x: w * 0.76 },
    ];
    cols.forEach((c) => {
      ctx.fillStyle = accent;
      ctx.font = '700 13px "Archivo", sans-serif';
      ctx.fillText(c.label.toUpperCase(), c.x, 474, 80);
      ctx.font = '700 22px "Courier Prime", monospace';
      ctx.fillText(c.val, c.x, 502, 80);
    });

    drawRule(ctx, pad, 540, w - pad, 540, ink, 1.8);

    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.font = '700 21px "Archivo", sans-serif';
    ctx.fillText((fields.ticketType || 'SINGLE TICKET').toUpperCase(), pad + 8, 566, w - pad * 2);
    ctx.font = '700 22px "Archivo", sans-serif';
    ctx.fillText(fields.price, pad + 8, 598, 95);
    ctx.font = '500 11px "Archivo", sans-serif';
    ctx.fillText(fields.footerNote, pad + 88, 598, w - pad * 2 - 96);
    return;
  }

  // 10. KRAFT NOTCH 1999
  if (id === 'kraft-notch-99') {
    if (isVertical) {
      const pad = 34;
      ctx.fillStyle = ink;
      ctx.textBaseline = 'middle';

      ctx.textAlign = 'left';
      ctx.font = '700 13px "Archivo", sans-serif';
      ctx.fillText((fields.headerTag || 'A FEATURE SCREENING').toUpperCase(), pad, 46, w - pad * 2 - 96);
      ctx.textAlign = 'right';
      ctx.font = '700 15px "Courier Prime", monospace';
      ctx.fillText(fields.serial || '604031', w - pad, 46, 90);

      drawRule(ctx, pad, 70, w - pad, 70, ink, 1.8);

      ctx.textAlign = 'center';
      ctx.font = '600 14px "Archivo", sans-serif';
      ctx.fillText(fields.presenter, w / 2, 102, w - pad * 2);

      drawWrappedTitle(
        ctx,
        titleUpper,
        w / 2,
        228,
        w - pad * 2,
        180,
        (s) => `800 ${s}px "Archivo Black", sans-serif`,
        54,
        24,
        1.06
      );

      drawFittedSingleLine(
        ctx,
        `${fields.dayOfWeek},  ${fields.day}  ${fields.month}  ${fields.year}`.toUpperCase(),
        w / 2,
        366,
        w - pad * 2,
        21,
        13,
        (s) => `600 ${s}px "Archivo", sans-serif`
      );
      ctx.font = '600 16px "Archivo", sans-serif';
      ctx.fillText(fields.doorsNote || `at ${fields.time}`, w / 2, 404, w - pad * 2);

      ctx.font = '500 11px "Archivo", sans-serif';
      ctx.fillText(fields.footerNote, w / 2, 462, w - pad * 2);

      drawRule(ctx, pad, 504, w - pad, 504, ink, 1.8);

      ctx.textAlign = 'left';
      ctx.font = '700 17px "Archivo", sans-serif';
      ctx.fillText((fields.seatLabel || 'SEAT').toUpperCase(), pad, 548, 120);
      ctx.font = '700 22px "Courier Prime", monospace';
      ctx.fillText(`${fields.rowValue.toUpperCase()}   ${fields.seatValue}`, pad, 586, 170);

      ctx.textAlign = 'right';
      ctx.font = '700 22px "Courier Prime", monospace';
      ctx.fillText(fields.price, w - pad, 548, 150);
      ctx.font = '700 16px "Archivo", sans-serif';
      ctx.fillText((fields.ticketType || 'ADMIT ONE').toUpperCase(), w - pad, 586, 170);
      return;
    }

    const pad = 42;
    ctx.fillStyle = ink;
    ctx.textBaseline = 'middle';

    ctx.textAlign = 'left';
    ctx.font = '700 15px "Archivo", sans-serif';
    ctx.fillText((fields.headerTag || 'A FEATURE SCREENING').toUpperCase(), pad, 46, 380);
    ctx.textAlign = 'right';
    ctx.font = '700 16px "Courier Prime", monospace';
    ctx.fillText(fields.serial || '604031', w - pad, 46, 180);

    drawRule(ctx, pad, 66, w - pad, 66, ink, 1.8);

    ctx.textAlign = 'left';
    ctx.font = '600 14px "Archivo", sans-serif';
    ctx.fillText(fields.presenter, pad, 94, w - pad * 2);

    ctx.textAlign = 'center';
    drawFittedSingleLine(
      ctx,
      titleUpper,
      w / 2,
      166,
      w - pad * 2,
      58,
      24,
      (s) => `800 ${s}px "Archivo Black", sans-serif`
    );

    drawFittedSingleLine(
      ctx,
      `${fields.dayOfWeek},  ${fields.day}  ${fields.month}  ${fields.year}`.toUpperCase(),
      w / 2,
      224,
      w - pad * 2,
      23,
      14,
      (s) => `600 ${s}px "Archivo", sans-serif`
    );
    ctx.font = '600 16px "Archivo", sans-serif';
    ctx.fillText(fields.doorsNote || `at ${fields.time}`, w / 2, 256, w - pad * 2);

    ctx.font = '500 11px "Archivo", sans-serif';
    ctx.fillText(fields.footerNote, w / 2, 290, w - pad * 2);

    drawRule(ctx, pad, 308, w - pad, 308, ink, 1.8);

    ctx.textAlign = 'left';
    ctx.font = '700 17px "Archivo", sans-serif';
    ctx.fillText((fields.seatLabel || 'SEAT').toUpperCase(), pad, 336, 120);
    ctx.font = '700 20px "Courier Prime", monospace';
    ctx.fillText(`${fields.rowValue.toUpperCase()}      ${fields.seatValue}`, pad, 366, 200);

    ctx.textAlign = 'right';
    ctx.font = '700 20px "Courier Prime", monospace';
    ctx.fillText(fields.price, w - pad, 336, 160);
    ctx.font = '700 16px "Archivo", sans-serif';
    ctx.fillText((fields.ticketType || 'ADMIT ONE').toUpperCase(), w - pad, 366, 200);
  }
}

export function getPosterDimensions(aspectRatio: PosterAspectRatio, doc: TicketDocument): { w: number; h: number } {
  const dims = getTemplateDimensions(doc.templateId, doc.orientation);
  if (aspectRatio === 'ticket-only') {
    // Small padding for drop shadow
    return { w: dims.w + 64, h: dims.h + 64 };
  }
  if (aspectRatio === '3:4') return { w: 900, h: 1200 };
  if (aspectRatio === '4:5') return { w: 960, h: 1200 };
  if (aspectRatio === '1:1') return { w: 1080, h: 1080 };
  return { w: 1280, h: 800 }; // 16:10
}

export function renderPosterToCanvas(
  canvas: HTMLCanvasElement,
  doc: TicketDocument,
  exportScale = 1
) {
  const dims = getTemplateDimensions(doc.templateId, doc.orientation);
  const { w, h } = getPosterDimensions(doc.poster.aspectRatio, doc);

  canvas.width = Math.round(w * exportScale);
  canvas.height = Math.round(h * exportScale);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const filterId = doc.style.filter ?? 'none';
  const filterIntensity = doc.style.filterIntensity ?? 75;

  // Render ticket onto an offscreen canvas with the filter already grading its paper & inks directly
  const ticketOffscreen = document.createElement('canvas');
  const ticketScaleFactor = Math.max(exportScale, 1.5);
  renderTicketToCanvas(ticketOffscreen, doc, ticketScaleFactor, true);

  const isTicketOnly = doc.poster.aspectRatio === 'ticket-only';

  if (!isTicketOnly) {
    // 1. Render and grade the archival mat backdrop first (so ticket & backdrop never double-grade)
    const matCanvas = document.createElement('canvas');
    matCanvas.width = canvas.width;
    matCanvas.height = canvas.height;
    const matCtx = matCanvas.getContext('2d');

    if (matCtx) {
      matCtx.save();
      matCtx.scale(exportScale, exportScale);
      const bgCanvas = getPaperTextureCanvas(
        w,
        h,
        doc.poster.backdropColor,
        Math.max(20, doc.style.grainIntensity * 0.45),
        0,
        'poster-backdrop'
      );
      matCtx.drawImage(bgCanvas, 0, 0);

      const { r, g, b } = hexToRgb(doc.poster.backdropColor);
      const isDarkMat = r * 0.299 + g * 0.587 + b * 0.114 < 128;
      const matInk = isDarkMat ? '#EAE8E2' : '#1E1C19';

      if (doc.poster.showFrameBorder) {
        matCtx.strokeStyle = rgba(matInk, 0.24);
        matCtx.lineWidth = 1.5;
        matCtx.strokeRect(36, 36, w - 72, h - 72);
      }

      if (doc.poster.showCaption) {
        const capY = h - 78;
        matCtx.fillStyle = matInk;
        matCtx.textAlign = 'center';
        matCtx.textBaseline = 'middle';
        matCtx.font = '700 22px "Fraunces", Georgia, serif';
        matCtx.fillText(
          doc.poster.captionTitle || doc.fields.title.toUpperCase(),
          w / 2,
          capY - 12,
          w - 140
        );
        matCtx.fillStyle = rgba(matInk, 0.65);
        matCtx.font = '500 12px "IBM Plex Mono", monospace';
        matCtx.fillText(
          doc.poster.captionMeta ||
            `${doc.fields.day} ${doc.fields.month.toUpperCase()} ${doc.fields.year} · ${doc.fields.time}`,
          w / 2,
          capY + 18,
          w - 140
        );
      }
      matCtx.restore();

      if (filterId !== 'none' && filterIntensity > 0) {
        applyAnalogFilterToCanvas(matCanvas, filterId, filterIntensity, false);
      }
      ctx.drawImage(matCanvas, 0, 0);
    }

    const { r, g, b } = hexToRgb(doc.poster.backdropColor);
    const isDarkMat = r * 0.299 + g * 0.587 + b * 0.114 < 128;

    ctx.save();
    ctx.scale(exportScale, exportScale);

    // Reserve space for caption if enabled
    const captionSpace = doc.poster.showCaption ? 104 : 0;
    const availW = w - 120;
    const availH = h - 120 - captionSpace;
    const scaleRatio = (doc.poster.ticketScale / 100) * Math.min(availW / dims.w, availH / dims.h);

    const drawW = dims.w * scaleRatio;
    const drawH = dims.h * scaleRatio;
    const drawX = (w - drawW) / 2;
    const drawY = (h - captionSpace - drawH) / 2;

    if (doc.style.showShadow) {
      ctx.save();
      ctx.shadowColor = isDarkMat ? 'rgba(0, 0, 0, 0.58)' : 'rgba(25, 18, 10, 0.30)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetX = -6;
      ctx.shadowOffsetY = 12;
      ctx.drawImage(ticketOffscreen, drawX, drawY, drawW, drawH);
      ctx.restore();
    } else {
      ctx.drawImage(ticketOffscreen, drawX, drawY, drawW, drawH);
    }

    ctx.restore();
  } else {
    // Ticket only on transparent background (ticketOffscreen already carries full pixel analog filter)
    ctx.save();
    ctx.scale(exportScale, exportScale);
    const drawX = 32;
    const drawY = 32;
    if (doc.style.showShadow) {
      ctx.save();
      ctx.shadowColor = 'rgba(25, 18, 10, 0.30)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetX = -5;
      ctx.shadowOffsetY = 10;
      ctx.drawImage(ticketOffscreen, drawX, drawY, dims.w, dims.h);
      ctx.restore();
    } else {
      ctx.drawImage(ticketOffscreen, drawX, drawY, dims.w, dims.h);
    }
    ctx.restore();
  }
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

export function applyAnalogFilterToCanvas(
  canvas: HTMLCanvasElement,
  filter: TicketFilterId,
  intensity: number,
  isTransparentCutout: boolean
) {
  if (filter === 'none' || intensity <= 0) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  if (w === 0 || h === 0) return;
  const t = Math.max(0, Math.min(1, intensity / 100));

  // 1. Browser-independent pixel-level analog color grading (directly transforms paper & ink colors!)
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Deterministic LCG grain seed for tactile analog texture
  let seed = hashString(filter + 'pixel-grain') || 1337;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 0) continue;

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    let tr = r;
    let tg = g;
    let tb = b;

    if (filter === 'bw') {
      // Noir Silver-Gelatin B&W with crisp S-curve and lifted darkroom blacks
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const norm = lum / 255;
      const curved = norm < 0.5 ? 2 * norm * norm : 1 - Math.pow(-2 * norm + 2, 2) / 2;
      const silver = 14 + (lum * 0.56 + curved * 255 * 0.44) * 0.91;
      tr = silver + (lum > 180 ? 3 : 0);
      tg = silver;
      tb = silver + (lum < 90 ? 5 : -2);
    } else if (filter === 'sepia') {
      // Authentic silver-sulfide archival sepia toning from deep espresso to ivory highlight
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const tone = lum < 0.5 ? Math.pow(lum * 2, 0.94) * 0.5 : 0.5 + (lum - 0.5);
      tr = 36 + tone * (244 - 36);
      tg = 22 + tone * (221 - 22);
      tb = 13 + tone * (186 - 13);
    } else if (filter === 'retro') {
      // 1970s Kodachrome warmth: golden amber highlights, lifted espresso shadows, muted blues
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const satR = lum + (r - lum) * 1.15;
      const satG = lum + (g - lum) * 1.08;
      const satB = lum + (b - lum) * 0.88;
      tr = 24 + satR * 0.92 + 16;
      tg = 18 + satG * 0.89 + 8;
      tb = 12 + satB * 0.72;
    } else if (filter === 'vintage') {
      // Aged 1940s letterpress paper patina: sun-faded desaturated inks, dusty lifted blacks, yellowed fiber
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const mr = r * 0.48 + lum * 0.52;
      const mg = g * 0.48 + lum * 0.52;
      const mb = b * 0.48 + lum * 0.52;
      tr = 44 + mr * 0.77 + 16;
      tg = 36 + mg * 0.74 + 8;
      tb = 26 + mb * 0.59;
    } else if (filter === 'atmospheric') {
      // Moody cool-slate darkroom haze: raised slate shadow floor, muted midtones, soft contrast
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const mr = r * 0.56 + lum * 0.44;
      const mg = g * 0.58 + lum * 0.42;
      const mb = b * 0.62 + lum * 0.38;
      tr = 32 + mr * 0.78;
      tg = 38 + mg * 0.80;
      tb = 49 + mb * 0.84;
    } else if (filter === 'lomo') {
      // Cross-processed Analog Fade: deep punchy contrast with cyan-plum shadows & amber highlights
      const cr = 128 + (r - 128) * 1.18;
      const cg = 128 + (g - 128) * 1.14;
      const cb = 128 + (b - 128) * 1.18;
      tr = 22 + cr * 0.91 + (r > 135 ? 14 : 0);
      tg = 16 + cg * 0.86;
      tb = 28 + cb * 0.85 + (b < 95 ? 16 : -12);
    }

    // Fast deterministic analog grain per pixel
    seed = (seed * 1664525 + 1013904223) | 0;
    const noise = (((seed >>> 16) & 255) / 255 - 0.5) * 16 * t;

    data[i] = clamp255(r + (tr - r) * t + noise);
    data[i + 1] = clamp255(g + (tg - g) * t + noise);
    data[i + 2] = clamp255(b + (tb - b) * t + noise);
  }

  ctx.putImageData(imgData, 0, 0);

  // 2. Tactile analog finishing overlays (edge patina, warm light leak, vignette)
  ctx.save();
  ctx.globalCompositeOperation = isTransparentCutout ? 'source-atop' : 'source-over';

  if (isTransparentCutout) {
    // Aged handling & edge burn right on the ticket silhouette itself
    const edgeAlpha =
      filter === 'vintage' || filter === 'lomo'
        ? 0.24
        : filter === 'atmospheric' || filter === 'sepia'
        ? 0.20
        : 0.14;
    const edgeVig = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.25,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.72
    );
    edgeVig.addColorStop(0, 'rgba(0,0,0,0)');
    edgeVig.addColorStop(1, `rgba(22, 16, 10, ${edgeAlpha * t})`);
    ctx.fillStyle = edgeVig;
    ctx.fillRect(0, 0, w, h);

    // Subtle vintage paper fold lines for Retro / Vintage / Sepia tickets
    if (filter === 'vintage' || filter === 'sepia' || filter === 'retro') {
      ctx.strokeStyle = `rgba(38, 26, 14, ${0.09 * t})`;
      ctx.lineWidth = Math.max(1, w * 0.0022);
      ctx.beginPath();
      ctx.moveTo(w * 0.5, 0);
      ctx.lineTo(w * 0.495, h);
      ctx.moveTo(0, h * 0.52);
      ctx.lineTo(w, h * 0.505);
      ctx.stroke();
    }

    if (filter === 'lomo') {
      ctx.globalCompositeOperation = 'source-atop';
      const leak = ctx.createRadialGradient(w * 0.1, h * 0.12, 0, w * 0.1, h * 0.12, Math.max(w, h) * 0.65);
      leak.addColorStop(0, `rgba(236, 132, 66, ${0.20 * t})`);
      leak.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = leak;
      ctx.fillRect(0, 0, w, h);
    }
  } else {
    // Poster mat atmosphere & vignette
    if (filter === 'atmospheric') {
      const mist = ctx.createRadialGradient(
        w * 0.5,
        h * 0.24,
        w * 0.05,
        w * 0.5,
        h * 0.35,
        Math.max(w, h) * 0.72
      );
      mist.addColorStop(0, `rgba(240, 224, 200, ${0.15 * t})`);
      mist.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, 0, w, h);
    } else if (filter === 'lomo') {
      const leak = ctx.createRadialGradient(w * 0.08, h * 0.1, 0, w * 0.08, h * 0.1, w * 0.65);
      leak.addColorStop(0, `rgba(235, 130, 68, ${0.18 * t})`);
      leak.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = leak;
      ctx.fillRect(0, 0, w, h);
    }

    const vigStrength =
      filter === 'atmospheric'
        ? 0.34
        : filter === 'lomo'
        ? 0.38
        : filter === 'vintage' || filter === 'bw'
        ? 0.26
        : 0.18;
    const vig = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.30,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.78
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(10, 8, 6, ${vigStrength * t})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.restore();
}
