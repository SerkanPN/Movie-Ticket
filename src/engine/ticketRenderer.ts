import { getTemplateById } from '../data/templates';
import { PosterAspectRatio, TicketDocument, TicketFilterId, TicketTemplateId } from '../types/ticket';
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

function hexToRgb(hex: string): { r: number; g: number; b: number } {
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

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Cache offscreen paper texture canvases for instant typing response
const textureCache = new Map<string, HTMLCanvasElement>();

function getPaperTextureCanvas(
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
    const scallopCount = 12;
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

  if (shape === 'serrated-side-notch') {
    const sideR = 36;
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    drawSerratedRight(0, h, sideR);
    ctx.lineTo(0, h);
    drawSerratedLeft(0, h, sideR);
    ctx.closePath();
    return;
  }

  if (shape === 'serrated-corner-notch') {
    const cr = 26;
    ctx.moveTo(cr, 0);
    ctx.lineTo(w - cr, 0);
    ctx.arc(w, 0, cr, Math.PI, Math.PI * 0.5, true);
    drawSerratedRight(cr, h - cr, 0);
    ctx.arc(w, h, cr, Math.PI * 1.5, Math.PI, true);
    ctx.lineTo(cr, h);
    ctx.arc(0, h, cr, 0, Math.PI * 1.5, true);
    drawSerratedLeft(cr, h - cr, 0);
    ctx.arc(0, 0, cr, Math.PI * 0.5, 0, true);
    ctx.closePath();
    return;
  }

  if (shape === 'serrated-four-notch') {
    const nr = 24;
    ctx.moveTo(0, 0);
    ctx.lineTo(w / 2 - nr, 0);
    ctx.arc(w / 2, 0, nr, Math.PI, 0, true);
    ctx.lineTo(w, 0);
    drawSerratedRight(0, h, nr);
    ctx.lineTo(w / 2 + nr, h);
    ctx.arc(w / 2, h, nr, 0, Math.PI, true);
    ctx.lineTo(0, h);
    drawSerratedLeft(0, h, nr);
    ctx.closePath();
    return;
  }

  if (shape === 'serrated-stub-cut') {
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
  scale = 1
) {
  const tpl = getTemplateById(doc.templateId);
  const w = tpl.width;
  const h = tpl.height;
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(scale, scale);

  const shape = getShapeForTemplate(doc.templateId);
  const seed = hashString(doc.templateId);
  const isTravel = isTravelTemplate(doc.templateId);

  // Clip to die-cut ticket or punched luggage tag silhouette
  if (isTravel) {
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
  if (isTravel) {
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
    if (isTravel) {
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

  // 1. GOLDEN CLASSIC 1977
  if (id === 'golden-classic-77') {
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

  // 2. CRIMSON PREMIERE 2024
  if (id === 'crimson-premiere-24') {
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

  // 3. OCHRE STUB 2014
  if (id === 'ochre-stub-14') {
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

  // 4. RUST TERRACOTTA TAPE 1993
  if (id === 'rust-tape-93') {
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

  // 5. KRAFT MANILA 2008
  if (id === 'kraft-manila-08') {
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

  // 6. MAGENTA STUB CUT 2008
  if (id === 'magenta-cut-08') {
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
  const tpl = getTemplateById(doc.templateId);
  if (aspectRatio === 'ticket-only') {
    // Small padding for drop shadow
    return { w: tpl.width + 64, h: tpl.height + 64 };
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
  const tpl = getTemplateById(doc.templateId);
  const { w, h } = getPosterDimensions(doc.poster.aspectRatio, doc);

  canvas.width = Math.round(w * exportScale);
  canvas.height = Math.round(h * exportScale);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Render ticket onto an offscreen canvas at crisp high resolution
  const ticketOffscreen = document.createElement('canvas');
  const ticketScaleFactor = Math.max(exportScale, 1.5);
  renderTicketToCanvas(ticketOffscreen, doc, ticketScaleFactor);

  ctx.save();
  ctx.scale(exportScale, exportScale);

  const isTicketOnly = doc.poster.aspectRatio === 'ticket-only';

  if (!isTicketOnly) {
    // Museum archival mat backdrop with subtle paper texture
    const bgCanvas = getPaperTextureCanvas(
      w,
      h,
      doc.poster.backdropColor,
      Math.max(20, doc.style.grainIntensity * 0.45),
      0,
      'poster-backdrop'
    );
    ctx.drawImage(bgCanvas, 0, 0);

    const { r, g, b } = hexToRgb(doc.poster.backdropColor);
    const isDarkMat = r * 0.299 + g * 0.587 + b * 0.114 < 128;
    const matInk = isDarkMat ? '#EAE8E2' : '#1E1C19';

    if (doc.poster.showFrameBorder) {
      ctx.strokeStyle = rgba(matInk, 0.24);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(36, 36, w - 72, h - 72);
    }

    // Reserve space for caption if enabled
    const captionSpace = doc.poster.showCaption ? 104 : 0;
    const availW = w - 120;
    const availH = h - 120 - captionSpace;
    const scaleRatio = (doc.poster.ticketScale / 100) * Math.min(availW / tpl.width, availH / tpl.height);

    const drawW = tpl.width * scaleRatio;
    const drawH = tpl.height * scaleRatio;
    const drawX = (w - drawW) / 2;
    const drawY = (h - captionSpace - drawH) / 2;

    if (doc.style.showShadow) {
      ctx.save();
      ctx.shadowColor = isDarkMat ? 'rgba(0, 0, 0, 0.55)' : 'rgba(25, 18, 10, 0.28)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetX = -6;
      ctx.shadowOffsetY = 12;
      ctx.drawImage(ticketOffscreen, drawX, drawY, drawW, drawH);
      ctx.restore();
    } else {
      ctx.drawImage(ticketOffscreen, drawX, drawY, drawW, drawH);
    }

    if (doc.poster.showCaption) {
      const capY = h - 78;
      ctx.fillStyle = matInk;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 22px "Fraunces", Georgia, serif';
      ctx.fillText(
        doc.poster.captionTitle || doc.fields.title.toUpperCase(),
        w / 2,
        capY - 12,
        w - 140
      );
      ctx.fillStyle = rgba(matInk, 0.65);
      ctx.font = '500 12px "IBM Plex Mono", monospace';
      ctx.fillText(
        doc.poster.captionMeta ||
          `${doc.fields.day} ${doc.fields.month.toUpperCase()} ${doc.fields.year} · ${doc.fields.time}`,
        w / 2,
        capY + 18,
        w - 140
      );
    }
  } else {
    // Ticket only on transparent background
    const drawX = 32;
    const drawY = 32;
    if (doc.style.showShadow) {
      ctx.save();
      ctx.shadowColor = 'rgba(25, 18, 10, 0.30)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetX = -5;
      ctx.shadowOffsetY = 10;
      ctx.drawImage(ticketOffscreen, drawX, drawY, tpl.width, tpl.height);
      ctx.restore();
    } else {
      ctx.drawImage(ticketOffscreen, drawX, drawY, tpl.width, tpl.height);
    }
  }

  ctx.restore();

  // Apply Retro / Vintage / B&W / Sepia / Atmospheric / Analog Fade grading
  const filterId = doc.style.filter ?? 'none';
  const filterIntensity = doc.style.filterIntensity ?? 75;
  if (filterId !== 'none' && filterIntensity > 0) {
    applyAnalogFilterToCanvas(canvas, filterId, filterIntensity, isTicketOnly);
  }
}

function applyAnalogFilterToCanvas(
  canvas: HTMLCanvasElement,
  filter: TicketFilterId,
  intensity: number,
  isTransparentCutout: boolean
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const t = Math.max(0, Math.min(1, intensity / 100));

  // Snapshot original render for smooth intensity blending
  const source = document.createElement('canvas');
  source.width = w;
  source.height = h;
  const sCtx = source.getContext('2d');
  if (!sCtx) return;
  sCtx.drawImage(canvas, 0, 0);

  // 1. Base CSS-style color matrix pass blended onto canvas
  let cssFilter = 'none';
  if (filter === 'retro') {
    cssFilter = 'sepia(34%) saturate(118%) contrast(95%) brightness(102%)';
  } else if (filter === 'vintage') {
    cssFilter = 'sepia(56%) saturate(76%) contrast(90%) brightness(97%)';
  } else if (filter === 'bw') {
    cssFilter = 'grayscale(100%) contrast(116%) brightness(99%)';
  } else if (filter === 'sepia') {
    cssFilter = 'sepia(94%) contrast(105%) brightness(96%) saturate(108%)';
  } else if (filter === 'atmospheric') {
    cssFilter = 'saturate(68%) contrast(88%) brightness(95%) blur(0.4px)';
  } else if (filter === 'lomo') {
    cssFilter = 'contrast(112%) saturate(90%) sepia(20%)';
  }

  if (cssFilter !== 'none') {
    ctx.save();
    ctx.globalAlpha = t;
    ctx.filter = cssFilter;
    ctx.drawImage(source, 0, 0);
    ctx.restore();
  }

  // 2. Color toning, matte black-point lift & atmospheric light bloom
  ctx.save();
  if (isTransparentCutout) {
    ctx.globalCompositeOperation = 'source-atop';
  }

  if (filter === 'retro') {
    // Warm sunlit ochre glaze + lifted warm blacks
    ctx.globalCompositeOperation = isTransparentCutout ? 'source-atop' : 'multiply';
    ctx.fillStyle = `rgba(246, 224, 186, ${0.26 * t})`;
    ctx.fillRect(0, 0, w, h);

    if (!isTransparentCutout) {
      ctx.globalCompositeOperation = 'lighten';
      ctx.fillStyle = `rgba(38, 28, 16, ${0.42 * t})`;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (filter === 'vintage') {
    // Aged amber wash + matte patina lift
    ctx.globalCompositeOperation = isTransparentCutout ? 'source-atop' : 'multiply';
    ctx.fillStyle = `rgba(222, 200, 165, ${0.32 * t})`;
    ctx.fillRect(0, 0, w, h);

    if (!isTransparentCutout) {
      ctx.globalCompositeOperation = 'lighten';
      ctx.fillStyle = `rgba(44, 35, 24, ${0.48 * t})`;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (filter === 'bw') {
    // Subtle silver-gelatin shadow lift
    if (!isTransparentCutout) {
      ctx.globalCompositeOperation = 'lighten';
      ctx.fillStyle = `rgba(20, 22, 26, ${0.32 * t})`;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (filter === 'sepia') {
    ctx.globalCompositeOperation = isTransparentCutout ? 'source-atop' : 'multiply';
    ctx.fillStyle = `rgba(232, 198, 152, ${0.28 * t})`;
    ctx.fillRect(0, 0, w, h);

    if (!isTransparentCutout) {
      ctx.globalCompositeOperation = 'lighten';
      ctx.fillStyle = `rgba(36, 23, 14, ${0.38 * t})`;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (filter === 'atmospheric') {
    // Cool slate matte shadows + warm upper mist bloom
    if (!isTransparentCutout) {
      ctx.globalCompositeOperation = 'lighten';
      ctx.fillStyle = `rgba(28, 36, 48, ${0.65 * t})`;
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = 'screen';
      const mist = ctx.createRadialGradient(
        w * 0.5,
        h * 0.25,
        w * 0.05,
        w * 0.5,
        h * 0.35,
        Math.max(w, h) * 0.72
      );
      mist.addColorStop(0, `rgba(242, 225, 202, ${0.18 * t})`);
      mist.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.fillStyle = `rgba(26, 34, 46, ${0.22 * t})`;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (filter === 'lomo') {
    if (!isTransparentCutout) {
      ctx.globalCompositeOperation = 'lighten';
      ctx.fillStyle = `rgba(34, 20, 30, ${0.52 * t})`;
      ctx.fillRect(0, 0, w, h);

      // Subtle warm corner light leak
      ctx.globalCompositeOperation = 'screen';
      const leak = ctx.createRadialGradient(w * 0.08, h * 0.1, 0, w * 0.08, h * 0.1, w * 0.65);
      leak.addColorStop(0, `rgba(235, 130, 68, ${0.22 * t})`);
      leak.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = leak;
      ctx.fillRect(0, 0, w, h);
    }
  }

  // 3. Analog Film Grain & Dust Speckles
  const rand = mulberry32(hashString(filter + 'film-grain'));
  const dustCount = Math.floor(((w * h) / 950) * t);
  ctx.globalCompositeOperation = isTransparentCutout ? 'source-atop' : 'source-over';
  for (let i = 0; i < dustCount; i++) {
    const gx = rand() * w;
    const gy = rand() * h;
    const gs = 0.8 + rand() * 1.4;
    const bright = rand() > 0.55;
    ctx.fillStyle = bright
      ? `rgba(255, 248, 236, ${0.06 * t})`
      : `rgba(12, 10, 8, ${0.08 * t})`;
    ctx.fillRect(gx, gy, gs, gs);
  }

  // 4. Radial Vignette (strongest on atmospheric, vintage, lomo, bw)
  if (!isTransparentCutout) {
    const vigStrength =
      filter === 'atmospheric'
        ? 0.42
        : filter === 'lomo'
        ? 0.44
        : filter === 'vintage' || filter === 'bw'
        ? 0.3
        : 0.22;
    const vig = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.28,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.78
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(8, 8, 10, ${vigStrength * t})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.restore();
}
