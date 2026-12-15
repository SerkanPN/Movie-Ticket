import { TicketDocument, TicketTemplateId } from '../types/ticket';

export function isTravelTemplate(id: TicketTemplateId): boolean {
  return id.startsWith('travel-');
}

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
  if (Number.isNaN(num)) return { r: 180, g: 170, b: 150 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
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

function drawDottedRule(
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
  ctx.setLineDash([2.5, 3.5]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawFitted(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  maxSize: number,
  minSize: number,
  fontBuilder: (size: number) => string,
  align: CanvasTextAlign = 'center',
  baseline: CanvasTextBaseline = 'middle'
) {
  const clean = text.trim() || ' ';
  let size = maxSize;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  while (size > minSize) {
    ctx.font = fontBuilder(size);
    if (ctx.measureText(clean).width <= maxWidth) break;
    size -= 1.5;
  }
  ctx.font = fontBuilder(size);
  ctx.fillText(clean, x, y, maxWidth);
}

function drawGlobe(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  lineWidth = 1.2
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  // Meridians
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.48, r, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx, cy + r);
  ctx.stroke();

  // Parallels
  ctx.beginPath();
  ctx.moveTo(cx - r, cy);
  ctx.lineTo(cx + r, cy);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.42, r * 0.9, r * 0.2, 0, 0, Math.PI, false);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.42, r * 0.9, r * 0.2, 0, Math.PI, Math.PI * 2, false);
  ctx.stroke();
  ctx.restore();
}

function drawAirplane(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
  angleRad = 0
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.fillStyle = color;
  const s = size / 60;
  ctx.scale(s, s);
  ctx.beginPath();
  // Nose pointing right (+x)
  ctx.moveTo(34, 0);
  ctx.quadraticCurveTo(32, -4.5, 20, -4.5);
  ctx.lineTo(6, -4.5);
  ctx.lineTo(-10, -32);
  ctx.lineTo(-16, -32);
  ctx.lineTo(-8, -4.5);
  ctx.lineTo(-24, -4.5);
  ctx.lineTo(-31, -14);
  ctx.lineTo(-35, -14);
  ctx.lineTo(-31, -2);
  ctx.lineTo(-34, 0);
  ctx.lineTo(-31, 2);
  ctx.lineTo(-35, 14);
  ctx.lineTo(-31, 14);
  ctx.lineTo(-24, 4.5);
  ctx.lineTo(-8, 4.5);
  ctx.lineTo(-16, 32);
  ctx.lineTo(-10, 32);
  ctx.lineTo(6, 4.5);
  ctx.lineTo(20, 4.5);
  ctx.quadraticCurveTo(32, 4.5, 34, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawEyeletRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawReinforcePatch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  chamfer: number,
  color: string
) {
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  const x1 = cx + w / 2;
  const y1 = cy + h / 2;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x0 + chamfer, y0);
  ctx.lineTo(x1 - chamfer, y0);
  ctx.lineTo(x1, y0 + chamfer);
  ctx.lineTo(x1, y1 - chamfer);
  ctx.lineTo(x1 - chamfer, y1);
  ctx.lineTo(x0 + chamfer, y1);
  ctx.lineTo(x0, y1 - chamfer);
  ctx.lineTo(x0, y0 + chamfer);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function buildTravelTagPath(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  id: TicketTemplateId,
  wearIntensity: number,
  seed: number
) {
  const rand = mulberry32(seed);
  const wear = wearIntensity / 100;
  const nick = () => (wear > 0.25 && rand() > 0.88 ? (rand() - 0.5) * 3.2 * wear : 0);
  const isVertical = h > w;

  ctx.beginPath();

  const punchHole = (cx: number, cy: number, r: number) => {
    ctx.moveTo(cx + r, cy);
    ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
  };

  if (id === 'travel-lisbon-11' || id === 'travel-mexico-07') {
    if (isVertical) {
      const ch = 60;
      const cr = 18;
      ctx.moveTo(ch, 0);
      ctx.lineTo(w - ch, 0);
      ctx.lineTo(w, ch);
      ctx.lineTo(w, h - cr);
      ctx.arc(w, h, cr, Math.PI * 1.5, Math.PI, true);
      ctx.lineTo(cr, h);
      ctx.arc(0, h, cr, 0, Math.PI * 1.5, true);
      ctx.lineTo(0, ch);
      ctx.closePath();
      punchHole(w / 2, 52, 20);
      return;
    }
    const ch = 68;
    const cr = 18;
    ctx.moveTo(ch, 0);
    ctx.lineTo(w - cr, 0);
    ctx.arc(w, 0, cr, Math.PI, Math.PI * 0.5, true);
    ctx.lineTo(w, h - cr);
    ctx.arc(w, h, cr, Math.PI * 1.5, Math.PI, true);
    ctx.lineTo(ch, h);
    ctx.lineTo(0, h - ch);
    ctx.lineTo(0, ch);
    ctx.closePath();
    punchHole(56, h / 2, 20);
    return;
  }

  if (id === 'travel-lax-24') {
    if (isVertical) {
      const ch = 58;
      const nr = 14;
      const ny = h * 0.77;
      ctx.moveTo(ch, 0);
      ctx.lineTo(w - ch, 0);
      ctx.lineTo(w, ch);
      ctx.lineTo(w, ny - nr);
      ctx.arc(w, ny, nr, -Math.PI / 2, Math.PI / 2, true);
      ctx.lineTo(w, h);
      ctx.lineTo(w * 0.5, h + nick());
      ctx.lineTo(0, h);
      ctx.lineTo(0, ny + nr);
      ctx.arc(0, ny, nr, Math.PI / 2, -Math.PI / 2, true);
      ctx.lineTo(0, ch);
      ctx.closePath();
      punchHole(w / 2, 48, 16);
      return;
    }
    const ch = 66;
    const nr = 14;
    const nx = w * 0.77;
    ctx.moveTo(ch, 0);
    ctx.lineTo(nx - nr, 0);
    ctx.arc(nx, 0, nr, Math.PI, 0, true);
    ctx.lineTo(w, 0);
    ctx.lineTo(w + nick(), h * 0.5);
    ctx.lineTo(w, h);
    ctx.lineTo(nx + nr, h);
    ctx.arc(nx, h, nr, 0, Math.PI, true);
    ctx.lineTo(ch, h);
    ctx.lineTo(0, h - ch);
    ctx.lineTo(0, ch);
    ctx.closePath();
    punchHole(54, h / 2, 16);
    return;
  }

  if (id === 'travel-bangkok-21') {
    if (isVertical) {
      const ch = 54;
      const rr = 16;
      ctx.moveTo(ch, 0);
      ctx.lineTo(w - ch, 0);
      ctx.lineTo(w, ch);
      ctx.lineTo(w, h - rr);
      ctx.arcTo(w, h, w - rr, h, rr);
      ctx.lineTo(rr, h);
      ctx.arcTo(0, h, 0, h - rr, rr);
      ctx.lineTo(0, ch);
      ctx.closePath();
      punchHole(w / 2, 46, 16);
      return;
    }
    const ch = 58;
    const rr = 16;
    ctx.moveTo(ch, 0);
    ctx.lineTo(w - rr, 0);
    ctx.arcTo(w, 0, w, rr, rr);
    ctx.lineTo(w, h - rr);
    ctx.arcTo(w, h, w - rr, h, rr);
    ctx.lineTo(ch, h);
    ctx.lineTo(0, h - ch);
    ctx.lineTo(0, ch);
    ctx.closePath();
    punchHole(48, h / 2, 16);
    return;
  }

  if (id === 'travel-hawaii-23') {
    if (isVertical) {
      const ch = 56;
      ctx.moveTo(ch, 0);
      ctx.lineTo(w - ch, 0);
      ctx.lineTo(w, ch);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.lineTo(0, ch);
      ctx.closePath();
      punchHole(w / 2, 44, 15);
      return;
    }
    const ch = 62;
    ctx.moveTo(ch, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h);
    ctx.lineTo(ch, h);
    ctx.lineTo(0, h - ch);
    ctx.lineTo(0, ch);
    ctx.closePath();
    punchHole(44, h / 2, 15);
    return;
  }

  if (id === 'travel-melbourne-16') {
    if (isVertical) {
      const ch = 42;
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h - ch);
      ctx.lineTo(w - ch, h);
      ctx.lineTo(ch, h);
      ctx.lineTo(0, h - ch);
      ctx.closePath();
      punchHole(w / 2, 48, 18);
      return;
    }
    const ch = 42;
    ctx.moveTo(0, 0);
    ctx.lineTo(w - ch, 0);
    ctx.lineTo(w, ch);
    ctx.lineTo(w, h - ch);
    ctx.lineTo(w - ch, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    punchHole(58, h / 2, 19);
    return;
  }

  if (id === 'travel-amsterdam-23') {
    if (!isVertical) {
      const ch = 56;
      const cr = 18;
      ctx.moveTo(ch, 0);
      ctx.lineTo(w - cr, 0);
      ctx.arc(w, 0, cr, Math.PI, Math.PI * 0.5, true);
      ctx.lineTo(w, h - cr);
      ctx.arc(w, h, cr, Math.PI * 1.5, Math.PI, true);
      ctx.lineTo(ch, h);
      ctx.lineTo(0, h - ch);
      ctx.lineTo(0, ch);
      ctx.closePath();
      punchHole(46, h / 2, 15);
      return;
    }
    const ch = 58;
    const cr = 18;
    ctx.moveTo(ch, 0);
    ctx.lineTo(w - ch, 0);
    ctx.lineTo(w, ch);
    ctx.lineTo(w, h - cr);
    ctx.arc(w, h, cr, Math.PI * 1.5, Math.PI, true);
    ctx.lineTo(cr, h);
    ctx.arc(0, h, cr, 0, Math.PI * 1.5, true);
    ctx.lineTo(0, ch);
    ctx.closePath();
    punchHole(w / 2, 46, 15);
    return;
  }

  if (id === 'travel-stockholm-24') {
    if (!isVertical) {
      const ch = 60;
      const nr = 16;
      const nx = w * 0.67;
      ctx.moveTo(ch, 0);
      ctx.lineTo(nx - nr, 0);
      ctx.arc(nx, 0, nr, Math.PI, 0, true);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h);
      ctx.lineTo(nx + nr, h);
      ctx.arc(nx, h, nr, 0, Math.PI, true);
      ctx.lineTo(ch, h);
      ctx.lineTo(0, h - ch);
      ctx.lineTo(0, ch);
      ctx.closePath();
      punchHole(46, h / 2, 15);
      punchHole(w - 34, h / 2, 14);
      return;
    }
    const ch = 66;
    const nr = 16;
    const ny = h * 0.67;
    ctx.moveTo(ch, 0);
    ctx.lineTo(w - ch, 0);
    ctx.lineTo(w, ch);
    ctx.lineTo(w, ny - nr);
    ctx.arc(w, ny, nr, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.lineTo(0, ny + nr);
    ctx.arc(0, ny, nr, Math.PI / 2, -Math.PI / 2, true);
    ctx.lineTo(0, ch);
    ctx.closePath();
    punchHole(w / 2, 46, 15);
    punchHole(w / 2, h - 34, 14);
    return;
  }

  if (id === 'travel-tokyo-08') {
    if (!isVertical) {
      const r = 46;
      const waistX = w * 0.65;
      const pinch = 18;
      ctx.moveTo(r, 0);
      ctx.lineTo(waistX - 22, 0);
      ctx.lineTo(waistX, pinch);
      ctx.lineTo(waistX + 22, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h);
      ctx.lineTo(waistX + 22, h);
      ctx.lineTo(waistX, h - pinch);
      ctx.lineTo(waistX - 22, h);
      ctx.lineTo(r, h);
      ctx.arcTo(0, h, 0, h - r, r);
      ctx.lineTo(0, r);
      ctx.arcTo(0, 0, r, 0, r);
      ctx.closePath();
      punchHole(46, h / 2, 13);
      return;
    }
    const r = 46;
    const waistY = h * 0.65;
    const pinch = 18;
    ctx.moveTo(r, 0);
    ctx.lineTo(w - r, 0);
    ctx.arcTo(w, 0, w, r, r);
    ctx.lineTo(w, waistY - 22);
    ctx.lineTo(w - pinch, waistY);
    ctx.lineTo(w, waistY + 22);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.lineTo(0, waistY + 22);
    ctx.lineTo(pinch, waistY);
    ctx.lineTo(0, waistY - 22);
    ctx.lineTo(0, r);
    ctx.arcTo(0, 0, r, 0, r);
    ctx.closePath();
    punchHole(w / 2, 46, 13);
    return;
  }

  if (id === 'travel-jfk-16') {
    if (!isVertical) {
      const archR = 96;
      ctx.moveTo(archR, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, 46);
      ctx.lineTo(w - 5, 52);
      ctx.lineTo(w - 5, h - 52);
      ctx.lineTo(w, h - 46);
      ctx.lineTo(w, h);
      ctx.lineTo(archR, h);
      ctx.arc(archR, h - archR, archR, Math.PI * 0.5, Math.PI);
      ctx.lineTo(0, archR);
      ctx.arc(archR, archR, archR, Math.PI, Math.PI * 1.5);
      ctx.closePath();
      punchHole(52, h / 2, 17);
      return;
    }
    const archR = 110;
    ctx.moveTo(0, archR);
    ctx.arc(archR, archR, archR, Math.PI, Math.PI * 1.5);
    ctx.lineTo(w - archR, 0);
    ctx.arc(w - archR, archR, archR, Math.PI * 1.5, 0);
    ctx.lineTo(w, h);
    ctx.lineTo(w - 50, h);
    ctx.lineTo(w - 56, h - 5);
    ctx.lineTo(56, h - 5);
    ctx.lineTo(50, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    punchHole(w / 2, 54, 17);
    return;
  }

  if (id === 'travel-london-04') {
    if (!isVertical) {
      const ch = 58;
      ctx.moveTo(ch, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h);
      ctx.lineTo(ch, h);
      ctx.lineTo(0, h - ch);
      ctx.lineTo(0, ch);
      ctx.closePath();
      return;
    }
    const ch = 64;
    ctx.moveTo(ch, 0);
    ctx.lineTo(w - ch, 0);
    ctx.lineTo(w, ch);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.lineTo(0, ch);
    ctx.closePath();
    return;
  }

  if (id === 'travel-singapore-24') {
    if (!isVertical) {
      const archR = h / 2;
      ctx.moveTo(archR * 0.72, 0);
      ctx.lineTo(w, 0);
      const steps = 16;
      for (let i = 1; i <= steps; i++) {
        const py = (h * i) / steps;
        const px = w - rand() * 4.5 * (0.4 + wear);
        ctx.lineTo(px, py);
      }
      ctx.lineTo(archR * 0.72, h);
      ctx.quadraticCurveTo(0, h, 0, archR);
      ctx.quadraticCurveTo(0, 0, archR * 0.72, 0);
      ctx.closePath();
      punchHole(52, h / 2, 15);
      return;
    }
    const archR = w / 2;
    ctx.moveTo(0, archR * 0.72);
    ctx.quadraticCurveTo(0, 0, archR, 0);
    ctx.quadraticCurveTo(w, 0, w, archR * 0.72);
    ctx.lineTo(w, h);
    // Subtle torn paper bottom
    const steps = 18;
    for (let i = steps - 1; i >= 0; i--) {
      const px = (w * i) / steps;
      const py = h - rand() * 4.5 * (0.4 + wear);
      ctx.lineTo(px, py);
    }
    ctx.closePath();
    punchHole(w / 2, 54, 15);
  }
}

export function renderTravelTagDetails(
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
  const isVertical = h > w;

  const titleUpper = (fields.title || 'LIS').toUpperCase();
  const fullDate = `${fields.day} ${fields.month} ${fields.year}`.toUpperCase();

  // 1. LISBON AIR TAG 2011
  if (id === 'travel-lisbon-11') {
    if (isVertical) {
      const pad = 28;
      ctx.textBaseline = 'middle';
      const carrierParts = (fields.presenter || 'Global Airlines').split(/\s+/);
      const firstWord = carrierParts[0] || 'Global';
      const restWords = carrierParts.slice(1).join(' ');

      ctx.font = '800 28px "Archivo", sans-serif';
      const fw = Math.min(ctx.measureText(firstWord).width, 160);
      const rwText = restWords ? Math.min(ctx.measureText(restWords).width, 170) : 0;
      const totalCarrierW = fw + (restWords ? 8 + rwText : 0);
      const startX = (w - totalCarrierW) / 2;

      ctx.textAlign = 'left';
      ctx.fillStyle = ink;
      ctx.fillText(firstWord, startX, 108, 160);
      if (restWords) {
        ctx.fillStyle = accent;
        ctx.fillText(restWords, startX + fw + 8, 108, 170);
      }

      ctx.fillStyle = ink;
      ctx.font = 'italic 20px "Playfair Display", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(fields.subTag || 'Unlock the world', w / 2, 144, w - pad * 2);

      ctx.fillStyle = accent;
      drawFitted(
        ctx,
        titleUpper,
        w / 2,
        226,
        w - pad * 2,
        106,
        36,
        (s) => `800 ${s}px "Oswald", sans-serif`
      );

      drawRule(ctx, pad, 294, w - pad, 294, ink, 5);

      // Two airplanes
      drawAirplane(ctx, w * 0.36, 360, 108, ink, 0);
      drawAirplane(ctx, w * 0.64, 404, 108, ink, 0);

      drawRule(ctx, pad, 466, w - pad, 466, ink, 2);

      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.font = '700 21px "Archivo", sans-serif';
      ctx.fillText((fields.headerTag || 'LISBON, PORTUGAL').toUpperCase(), w / 2, 502, w - pad * 2);

      ctx.font = '700 18px "Archivo", sans-serif';
      ctx.fillText(fullDate, w / 2, 538, w - pad * 2);

      ctx.font = '600 15px "Archivo", sans-serif';
      ctx.fillText(`${(fields.seatLabel || 'FLIGHT').toUpperCase()}: ${fields.seatValue}`, w / 2, 578, w - pad * 2);
      ctx.fillText(`${(fields.rowLabel || 'WEIGHT').toUpperCase()}: ${fields.rowValue}`, w / 2, 604, w - pad * 2);
      ctx.fillText(`${(fields.venueLabel || 'TERMINAL').toUpperCase()}: ${fields.venueValue}`, w / 2, 630, w - pad * 2);

      ctx.fillStyle = rgba(ink, 0.85);
      ctx.font = '700 22px "Courier Prime", monospace';
      ctx.fillText(fields.serial || '79307042', w / 2, h - 34, w - pad * 2);
      return;
    }

    // Horizontal (native)
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const carrierParts = (fields.presenter || 'Global Airlines').split(/\s+/);
    const firstWord = carrierParts[0] || 'Global';
    const restWords = carrierParts.slice(1).join(' ');

    ctx.font = '800 34px "Archivo", sans-serif';
    ctx.fillStyle = ink;
    const fw = ctx.measureText(firstWord).width;
    ctx.fillText(firstWord, 124, 52, 200);
    if (restWords) {
      ctx.fillStyle = accent;
      ctx.fillText(restWords, 124 + Math.min(fw, 200) + 10, 52, 230);
    }

    ctx.fillStyle = ink;
    ctx.font = 'italic 22px "Playfair Display", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(fields.subTag || 'Unlock the world', 292, 92, 260);

    // Vertical date next to hole
    ctx.save();
    ctx.translate(106, h / 2 + 12);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = ink;
    ctx.font = '700 17px "Archivo", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(fullDate, 0, 0, 200);
    ctx.restore();

    // Two airplanes
    drawAirplane(ctx, 234, 198, 128, ink, 0);
    drawAirplane(ctx, 386, 218, 128, ink, 0);

    // Bottom left city
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.font = '700 20px "Archivo", sans-serif';
    ctx.fillText((fields.headerTag || 'LISBON, PORTUGAL').toUpperCase(), 150, h - 38, 320);

    // Right column
    const rx = 492;
    const rw = w - rx - 34;
    ctx.fillStyle = accent;
    drawFitted(
      ctx,
      titleUpper,
      rx + rw / 2,
      86,
      rw,
      96,
      36,
      (s) => `800 ${s}px "Oswald", sans-serif`
    );

    drawRule(ctx, rx, 146, rx + rw, 146, ink, 6);

    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.font = '700 20px "Archivo", sans-serif';
    ctx.fillText(fullDate, rx, 174, rw);

    ctx.font = '600 16px "Archivo", sans-serif';
    ctx.fillText(`${(fields.seatLabel || 'FLIGHT').toUpperCase()}: ${fields.seatValue}`, rx, 214, rw);
    ctx.fillText(`${(fields.rowLabel || 'WEIGHT').toUpperCase()}: ${fields.rowValue}`, rx, 240, rw);
    ctx.fillText(`${(fields.venueLabel || 'TERMINAL').toUpperCase()}: ${fields.venueValue}`, rx, 266, rw);

    ctx.fillStyle = rgba(ink, 0.85);
    ctx.font = '700 22px "Courier Prime", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(fields.serial || '79307042', rx + rw / 2, h - 40, rw);
    return;
  }

  // 2. MEXICO CITY TAG 2007
  if (id === 'travel-mexico-07') {
    if (isVertical) {
      const pad = 28;
      ctx.textBaseline = 'middle';

      // Top serial above hole / flanking HOLD BAGGAGE
      ctx.fillStyle = ink;
      ctx.font = '700 16px "Courier Prime", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(fields.serial || 'AZ 50794', w / 2, 92, 160);

      ctx.font = '700 13px "Archivo", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText((fields.ticketType || 'HOLD').toUpperCase(), pad, 48, 95);
      ctx.textAlign = 'right';
      ctx.fillText('BAGGAGE', w - pad, 48, 110);

      // Globes & INT. AIR.
      drawGlobe(ctx, 74, 152, 26, rgba(ink, 0.45), 1.3);
      drawGlobe(ctx, 134, 132, 14, rgba(ink, 0.45), 1.1);
      ctx.fillStyle = ink;
      ctx.font = '800 17px "Archivo", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText((fields.presenter || 'INT. AIR.').toUpperCase(), 156, 134, 110);

      // Weight box
      ctx.strokeStyle = rgba(ink, 0.7);
      ctx.lineWidth = 1.4;
      ctx.strokeRect(w - pad - 142, 114, 142, 82);
      ctx.font = '600 11px "Archivo", sans-serif';
      ctx.fillText('Weight this piece:', w - pad - 134, 132, 126);
      ctx.font = 'italic 26px "Caveat", cursive';
      ctx.fillStyle = rgba(ink, 0.85);
      ctx.fillText(fields.rowValue || '17.50', w - pad - 116, 168, 106);

      drawRule(ctx, pad, 212, w - pad, 212, ink, 1.4);

      drawGlobe(ctx, 110, 236, 14, rgba(ink, 0.45), 1.1);
      ctx.fillStyle = ink;
      ctx.font = '800 17px "Archivo", sans-serif';
      ctx.fillText((fields.presenter || 'INT. AIR.').toUpperCase(), 134, 238, 170);

      drawRule(ctx, pad, 262, w - pad, 262, ink, 1.4);

      ctx.fillStyle = accent;
      ctx.font = '700 18px "Archivo", sans-serif';
      ctx.fillText(fields.doorsNote || 'PER', pad, 286, 90);
      ctx.fillStyle = rgba(ink, 0.65);
      ctx.font = 'italic 16px "Archivo", sans-serif';
      ctx.fillText('To:', pad, 312, 60);

      ctx.fillStyle = accent;
      drawFitted(
        ctx,
        titleUpper,
        w / 2,
        396,
        w - pad * 2,
        134,
        44,
        (s) => `800 ${s}px "Archivo Black", sans-serif`
      );

      ctx.font = '700 20px "Archivo", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(fields.headerTag || 'Mexico City (Mexico)', w / 2, 474, w - pad * 2);

      drawRule(ctx, pad, 504, w - pad, 504, ink, 1.4);

      ctx.fillStyle = rgba(ink, 0.7);
      ctx.textAlign = 'left';
      ctx.font = 'italic 15px "Archivo", sans-serif';
      ctx.fillText(fields.seatLabel || 'Flight No.', pad, 534, 100);
      ctx.fillStyle = ink;
      ctx.font = '600 28px "Caveat", cursive';
      ctx.fillText(fields.seatValue || '607940-20294', 128, 534, w - 160);

      drawRule(ctx, pad, 562, w - pad, 562, ink, 1.4);

      ctx.fillStyle = accent;
      ctx.font = '700 17px "Archivo", sans-serif';
      ctx.fillText('DATE', pad, 598, 80);

      ctx.fillStyle = band;
      ctx.font = '700 30px "Courier Prime", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        fields.stampCode || `${fields.day}.${fields.month}.${fields.year}`,
        w * 0.6,
        598,
        w * 0.62
      );

      drawRule(ctx, pad, 632, w - pad, 632, ink, 1.4);

      ctx.fillStyle = ink;
      ctx.font = '700 20px "Archivo", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText((fields.subTag || 'BAGGAGE CLAIM TAG').toUpperCase(), w / 2, 668, w - pad * 2);
      return;
    }

    // Horizontal (upright, clean 2-column airline luggage tag)
    ctx.textBaseline = 'middle';
    const leftColX = 104;
    const splitX = 296;
    const rightColX = splitX + 22;
    const rightColR = w - 30;
    const rightColW = rightColR - rightColX;

    // Left column (next to punch hole)
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.font = '700 12px "Archivo", sans-serif';
    ctx.fillText(`${(fields.ticketType || 'HOLD').toUpperCase()} BAGGAGE`, leftColX, 42, 175);

    ctx.font = '700 16px "Courier Prime", monospace';
    ctx.fillText(fields.serial || 'AZ 50794', leftColX, 70, 175);

    drawGlobe(ctx, leftColX + 30, 128, 25, rgba(ink, 0.45), 1.3);
    drawGlobe(ctx, leftColX + 82, 108, 14, rgba(ink, 0.45), 1.1);
    ctx.fillStyle = ink;
    ctx.font = '800 17px "Archivo", sans-serif';
    ctx.fillText((fields.presenter || 'INT. AIR.').toUpperCase(), leftColX + 104, 126, 80);

    // Weight box
    ctx.strokeStyle = rgba(ink, 0.7);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(leftColX, 178, 168, 92);
    ctx.font = '600 11px "Archivo", sans-serif';
    ctx.fillText('Weight this piece:', leftColX + 10, 198, 148);
    ctx.font = 'italic 30px "Caveat", cursive';
    ctx.fillStyle = rgba(ink, 0.85);
    ctx.fillText(fields.rowValue || '17.50', leftColX + 22, 240, 130);

    drawRule(ctx, leftColX, 294, splitX - 18, 294, ink, 1.4);
    ctx.fillStyle = accent;
    ctx.font = '700 14px "Archivo", sans-serif';
    ctx.fillText('DATE', leftColX, 322, 70);
    ctx.fillStyle = band;
    ctx.font = '700 22px "Courier Prime", monospace';
    ctx.fillText(
      fields.stampCode || `${fields.day}.${fields.month}.${fields.year}`,
      leftColX,
      354,
      178
    );

    // Vertical divider
    drawRule(ctx, splitX, 26, splitX, h - 26, ink, 1.5);

    // Right main destination column
    drawGlobe(ctx, rightColX + 14, 46, 13, rgba(ink, 0.45), 1.1);
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.font = '800 16px "Archivo", sans-serif';
    ctx.fillText((fields.presenter || 'INT. AIR.').toUpperCase(), rightColX + 34, 47, 150);

    ctx.fillStyle = accent;
    ctx.textAlign = 'right';
    ctx.font = '700 16px "Archivo", sans-serif';
    ctx.fillText(`${fields.doorsNote || 'PER'}  ·  To:`, rightColR, 47, 150);

    drawRule(ctx, rightColX, 74, rightColR, 74, ink, 1.4);

    // Giant MEX
    ctx.fillStyle = accent;
    drawFitted(
      ctx,
      titleUpper,
      rightColX + rightColW / 2,
      166,
      rightColW,
      128,
      44,
      (s) => `800 ${s}px "Archivo Black", sans-serif`
    );

    ctx.textAlign = 'center';
    ctx.font = '700 22px "Archivo", sans-serif';
    ctx.fillText(fields.headerTag || 'Mexico City (Mexico)', rightColX + rightColW / 2, 248, rightColW);

    drawRule(ctx, rightColX, 282, rightColR, 282, ink, 1.4);

    ctx.fillStyle = rgba(ink, 0.7);
    ctx.textAlign = 'left';
    ctx.font = 'italic 15px "Archivo", sans-serif';
    ctx.fillText(fields.seatLabel || 'Flight No.', rightColX, 314, 100);
    ctx.fillStyle = ink;
    ctx.font = '600 28px "Caveat", cursive';
    ctx.fillText(fields.seatValue || '607940-20294', rightColX + 94, 314, rightColW - 98);

    drawRule(ctx, rightColX, 342, rightColR, 342, ink, 1.4);

    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.font = '700 17px "Archivo", sans-serif';
    ctx.fillText((fields.subTag || 'BAGGAGE CLAIM TAG').toUpperCase(), rightColX + rightColW / 2, 370, rightColW);
    return;
  }

  // 3. LAX SAGE TAG 2024
  if (id === 'travel-lax-24') {
    if (isVertical) {
      // Handwritten corner #72
      ctx.fillStyle = band;
      ctx.save();
      ctx.translate(48, 86);
      ctx.rotate(-0.35);
      ctx.font = '700 26px "Caveat", cursive';
      ctx.textAlign = 'center';
      ctx.fillText(fields.doorsNote || '#72', 0, 0, 80);
      ctx.restore();

      // 3 sage triangles pointing down
      ctx.fillStyle = accent;
      [w * 0.35, w * 0.5, w * 0.65].forEach((tx) => {
        ctx.beginPath();
        ctx.moveTo(tx - 12, 84);
        ctx.lineTo(tx + 12, 84);
        ctx.lineTo(tx, 108);
        ctx.closePath();
        ctx.fill();
      });

      // AIRLINES across
      ctx.fillStyle = rgba(ink, 0.85);
      ctx.font = '800 36px "Oswald", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((fields.presenter || 'AIRLINES').toUpperCase(), w / 2, 138, w - 56);

      // Main sage green block
      const bx = 22;
      const by = 170;
      const bw = w - 44;
      const bh = h - by - 22;
      ctx.fillStyle = accent;
      ctx.fillRect(bx, by, bw, bh);

      // LOS ANGELES + LAX upright inside sage block
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.font = '700 24px "Oswald", sans-serif';
      ctx.fillText((fields.headerTag || 'LOS ANGELES').toUpperCase(), w / 2, by + 34, bw - 28);

      drawFitted(
        ctx,
        titleUpper,
        w / 2,
        by + 106,
        bw - 24,
        104,
        36,
        (s) => `800 ${s}px "Archivo Black", sans-serif`
      );

      // 3 columns: WEIGHT | NO. PCS | FLIGHT
      const gridY = by + 174;
      const colW = bw / 3;
      const cells = [
        { label: fields.rowLabel || 'WEIGHT', val: fields.rowValue, x: bx + colW * 0.5 },
        { label: fields.venueLabel || 'NO. PCS', val: fields.venueValue, x: bx + colW * 1.5 },
        { label: fields.seatLabel || 'FLIGHT', val: fields.seatValue, x: bx + colW * 2.5 },
      ];
      cells.forEach((c, idx) => {
        if (idx > 0) drawRule(ctx, bx + colW * idx, gridY - 12, bx + colW * idx, gridY + 62, rgba(paper, 0.6), 1.4);
        ctx.fillStyle = ink;
        ctx.font = '700 11px "Archivo", sans-serif';
        ctx.fillText(c.label.toUpperCase(), c.x, gridY, colW - 12);

        ctx.fillStyle = rgba(paper, 0.85);
        ctx.fillRect(c.x - (colW - 18) / 2, gridY + 14, colW - 18, 38);
        ctx.fillStyle = band;
        ctx.font = '700 22px "Caveat", cursive';
        ctx.fillText(c.val, c.x, gridY + 34, colW - 24);
      });

      // Two horizontal cream bars: FLIGHT TIME & BAGGAGE CODE
      const bar1Y = by + 266;
      const bar2Y = by + 340;
      [
        { y: bar1Y, lbl: 'FLIGHT TIME:', val: fullDate },
        { y: bar2Y, lbl: 'BAGGAGE CODE:', val: fields.serial || '#60FO502' },
      ].forEach((b) => {
        ctx.fillStyle = ink;
        ctx.textAlign = 'left';
        ctx.font = '700 11px "Archivo", sans-serif';
        ctx.fillText(b.lbl, bx + 16, b.y, bw - 32);

        ctx.fillStyle = rgba(paper, 0.88);
        ctx.fillRect(bx + 16, b.y + 14, bw - 32, 42);
        ctx.fillStyle = ink;
        ctx.textAlign = 'center';
        ctx.font = '800 22px "Archivo", sans-serif';
        ctx.fillText(b.val.toUpperCase(), w / 2, b.y + 35, bw - 48);
      });

      // Bottom TO: LOS ANGELES
      drawRule(ctx, bx + 16, by + bh - 68, bx + bw - 16, by + bh - 68, rgba(paper, 0.55), 1.4);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.font = '700 12px "Archivo", sans-serif';
      ctx.fillText('TO:', w / 2, by + bh - 48, 60);
      ctx.font = '800 25px "Oswald", sans-serif';
      ctx.fillText((fields.headerTag || 'LOS ANGELES').toUpperCase(), w / 2, by + bh - 22, bw - 32);
      return;
    }

    // Horizontal (native)
    ctx.fillStyle = band;
    ctx.save();
    ctx.translate(46, h - 54);
    ctx.rotate(-0.65);
    ctx.font = '700 28px "Caveat", cursive';
    ctx.textAlign = 'center';
    ctx.fillText(fields.doorsNote || '#72', 0, 0, 80);
    ctx.restore();

    ctx.fillStyle = accent;
    [136, 194, 252].forEach((ty) => {
      ctx.beginPath();
      ctx.moveTo(128, ty - 14);
      ctx.lineTo(156, ty);
      ctx.lineTo(128, ty + 14);
      ctx.closePath();
      ctx.fill();
    });

    ctx.save();
    ctx.translate(194, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = rgba(ink, 0.8);
    ctx.font = '800 40px "Oswald", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((fields.presenter || 'AIRLINES').toUpperCase(), 0, 0, h - 70);
    ctx.restore();

    const bx = 232;
    const by = 22;
    const bw = w - bx - 22;
    const bh = h - 44;
    ctx.fillStyle = accent;
    ctx.fillRect(bx, by, bw, bh);

    ctx.save();
    ctx.translate(bx + 92, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 28px "Oswald", sans-serif';
    ctx.fillText((fields.headerTag || 'LOS ANGELES').toUpperCase(), 0, -56, bh - 24);
    drawFitted(
      ctx,
      titleUpper,
      0,
      14,
      bh - 20,
      96,
      36,
      (s) => `800 ${s}px "Archivo Black", sans-serif`
    );
    ctx.restore();

    const colX = bx + 162;
    const rowStep = bh / 3;
    const cells = [
      { label: fields.rowLabel || 'WEIGHT', val: fields.rowValue, y: by + rowStep * 0.5 },
      { label: fields.venueLabel || 'NO. PCS', val: fields.venueValue, y: by + rowStep * 1.5 },
      { label: fields.seatLabel || 'FLIGHT', val: fields.seatValue, y: by + rowStep * 2.5 },
    ];
    cells.forEach((c, idx) => {
      if (idx > 0) drawRule(ctx, colX - 10, by + rowStep * idx, colX + 66, by + rowStep * idx, rgba(paper, 0.6), 1.4);
      ctx.save();
      ctx.translate(colX + 26, c.y);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 12px "Archivo", sans-serif';
      ctx.fillText(c.label.toUpperCase(), 0, -24, rowStep - 12);

      ctx.fillStyle = rgba(paper, 0.85);
      ctx.fillRect(-(rowStep - 18) / 2, -10, rowStep - 18, 36);
      ctx.fillStyle = band;
      ctx.font = '700 24px "Caveat", cursive';
      ctx.fillText(c.val, 0, 8, rowStep - 24);
      ctx.restore();
    });

    const bar1X = bx + 244;
    const bar2X = bx + 324;
    [
      { x: bar1X, lbl1: 'FLIGHT', lbl2: 'TIME:', val: fullDate },
      { x: bar2X, lbl1: 'BAGGAGE', lbl2: 'CODE:', val: fields.serial || '#60FO502' },
    ].forEach((b) => {
      ctx.save();
      ctx.translate(b.x + 26, h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 11px "Archivo", sans-serif';
      ctx.fillText(b.lbl1, -bh / 2 + 54, -8, 90);
      ctx.fillText(b.lbl2, -bh / 2 + 54, 6, 90);

      ctx.fillStyle = rgba(paper, 0.88);
      ctx.fillRect(-bh / 2 + 106, -24, bh - 122, 48);
      ctx.fillStyle = ink;
      ctx.font = '800 23px "Archivo", sans-serif';
      ctx.fillText(b.val.toUpperCase(), 45, 0, bh - 140);
      ctx.restore();
    });

    ctx.save();
    ctx.translate(w - 52, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 13px "Archivo", sans-serif';
    ctx.fillText('TO:', -bh / 2 + 40, 10, 50);
    ctx.font = '800 27px "Oswald", sans-serif';
    ctx.fillText((fields.headerTag || 'LOS ANGELES').toUpperCase(), 24, 0, bh - 75);
    ctx.restore();
    return;
  }

  // 4. BANGKOK EYELET 2021
  if (id === 'travel-bangkok-21') {
    if (isVertical) {
      drawEyeletRing(ctx, w / 2, 46, 29, band);
      const pad = 26;
      ctx.textBaseline = 'middle';

      ctx.fillStyle = accent;
      ctx.textAlign = 'left';
      ctx.font = '800 24px "Archivo", sans-serif';
      ctx.fillText((fields.presenter || 'GLOBAL AIRLINES').toUpperCase(), pad, 106, w - pad * 2 - 80);

      ctx.fillStyle = rgba(ink, 0.8);
      ctx.textAlign = 'right';
      ctx.font = '600 24px "Caveat", cursive';
      ctx.fillText(fields.subTag || '#002', w - pad, 106, 80);

      // Top & bottom terracotta bars
      ctx.fillStyle = accent;
      ctx.fillRect(pad, 134, w - pad * 2, 24);
      ctx.fillRect(pad, h - 134, w - pad * 2, 24);

      // Destination & Date rows with dotted rules
      ctx.textAlign = 'left';
      const rows = [
        { lbl: 'DESTINATION:', val: (fields.headerTag || 'BANGKOK INTERNATIONAL').toUpperCase(), y: 196 },
        { lbl: 'DATE:', val: fullDate, y: 266 },
      ];
      rows.forEach((r) => {
        ctx.fillStyle = accent;
        ctx.font = '700 13px "Archivo", sans-serif';
        ctx.fillText(r.lbl, pad, r.y, 130);
        ctx.fillStyle = ink;
        ctx.font = '600 17px "Archivo", sans-serif';
        ctx.fillText(r.val, pad, r.y + 24, w - pad * 2);
        drawDottedRule(ctx, pad, r.y + 38, w - pad, r.y + 38, accent);
      });

      // Pieces & Weight
      ctx.fillStyle = accent;
      ctx.font = '700 13px "Archivo", sans-serif';
      ctx.fillText(`${(fields.venueLabel || 'PIECES').toUpperCase()}:`, pad, 344, 100);
      ctx.fillText(`${(fields.rowLabel || 'WEIGHT').toUpperCase()}:`, w * 0.5, 344, 100);

      ctx.fillStyle = ink;
      ctx.font = '600 16px "Archivo", sans-serif';
      ctx.fillText(fields.venueValue || '2 (HOLD)', pad, 368, w * 0.44);
      ctx.fillText(fields.rowValue || '19KG / 20KG', w * 0.5, 368, w * 0.44);
      drawDottedRule(ctx, pad, 382, w * 0.46, 382, accent);
      drawDottedRule(ctx, w * 0.5, 382, w - pad, 382, accent);

      drawRule(ctx, pad, 412, w - pad, 412, accent, 1.8);

      // F. NO. box
      ctx.fillStyle = accent;
      ctx.textAlign = 'center';
      ctx.font = '700 15px "Archivo", sans-serif';
      ctx.fillText((fields.seatLabel || 'F. NO.').toUpperCase(), w / 2, 438, 120);
      ctx.fillStyle = rgba(ink, 0.85);
      ctx.font = '600 32px "Caveat", cursive';
      ctx.fillText(fields.seatValue || '#607940', w / 2, 476, w - pad * 2);
      ctx.font = '500 46px "Caveat", cursive';
      ctx.fillText(fields.stampCode || 'A', w / 2, 526, 100);

      // Giant bottom destination
      ctx.fillStyle = accent;
      drawFitted(
        ctx,
        titleUpper,
        w / 2,
        h - 66,
        w - pad * 2,
        46,
        20,
        (s) => `800 ${s}px "Archivo", sans-serif`
      );
      return;
    }

    drawEyeletRing(ctx, 48, h / 2, 31, band);

    ctx.save();
    ctx.translate(74, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = ink;
    ctx.font = '700 13px "Archivo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((fields.presenter || 'GLOBAL AIRLINES').toUpperCase(), -84, 0, 120);
    ctx.fillText((fields.presenter || 'GLOBAL AIRLINES').toUpperCase(), 84, 0, 120);
    ctx.restore();

    const ml = 114;
    const mr = w - 40;

    ctx.fillStyle = accent;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '800 32px "Archivo", sans-serif';
    ctx.fillText((fields.presenter || 'GLOBAL AIRLINES').toUpperCase(), ml, 46, 390);

    ctx.fillStyle = rgba(ink, 0.8);
    ctx.textAlign = 'right';
    ctx.font = '600 26px "Caveat", cursive';
    ctx.fillText(fields.subTag || '#002', mr - 6, 44, 120);

    ctx.fillStyle = accent;
    ctx.fillRect(ml, 70, mr - ml, 26);
    ctx.fillRect(ml, h - 98, mr - ml, 26);

    const splitX = ml + (mr - ml) * 0.72;
    drawRule(ctx, splitX, 106, splitX, h - 108, accent, 1.6);

    const rows = [
      { lbl: 'DESTINATION:', val: (fields.headerTag || 'BANGKOK INTERNATIONAL').toUpperCase(), y: 136 },
      { lbl: 'DATE:', val: fullDate, y: 182 },
    ];
    rows.forEach((r) => {
      ctx.fillStyle = accent;
      ctx.textAlign = 'left';
      ctx.font = '700 14px "Archivo", sans-serif';
      ctx.fillText(r.lbl, ml, r.y, 130);
      const lw = ctx.measureText(r.lbl).width;
      ctx.fillStyle = ink;
      ctx.font = '600 16px "Archivo", sans-serif';
      ctx.fillText(r.val, ml + lw + 14, r.y - 2, splitX - ml - lw - 24);
      drawDottedRule(ctx, ml + lw + 8, r.y + 8, splitX - 12, r.y + 8, accent);
    });

    ctx.fillStyle = accent;
    ctx.font = '700 14px "Archivo", sans-serif';
    ctx.fillText(`${(fields.venueLabel || 'PIECES').toUpperCase()}:`, ml, 224, 90);
    ctx.fillStyle = ink;
    ctx.font = '600 15px "Archivo", sans-serif';
    ctx.fillText(fields.venueValue || '2 (HOLD)', ml + 72, 222, 110);
    drawDottedRule(ctx, ml + 64, 232, ml + 185, 232, accent);

    ctx.fillStyle = accent;
    ctx.font = '700 14px "Archivo", sans-serif';
    ctx.fillText(`${(fields.rowLabel || 'WEIGHT').toUpperCase()}:`, ml + 196, 224, 90);
    ctx.fillStyle = ink;
    ctx.font = '600 15px "Archivo", sans-serif';
    ctx.fillText(fields.rowValue || '19KG / 20KG', ml + 272, 222, 130);
    drawDottedRule(ctx, ml + 264, 232, splitX - 12, 232, accent);

    const rc = (splitX + mr) / 2;
    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.font = '700 15px "Archivo", sans-serif';
    ctx.fillText((fields.seatLabel || 'F. NO.').toUpperCase(), rc, 124, 120);
    ctx.fillStyle = rgba(ink, 0.85);
    ctx.font = '600 28px "Caveat", cursive';
    ctx.fillText(fields.seatValue || '#607940', rc, 162, mr - splitX - 12);
    ctx.font = '500 42px "Caveat", cursive';
    ctx.fillText(fields.stampCode || 'A', rc, 214, 100);

    ctx.fillStyle = accent;
    drawFitted(
      ctx,
      titleUpper,
      (ml + mr) / 2,
      h - 42,
      mr - ml,
      40,
      18,
      (s) => `800 ${s}px "Archivo", sans-serif`
    );
    return;
  }

  // 5. AMSTERDAM GEOMETRIC 2023
  if (id === 'travel-amsterdam-23') {
    if (!isVertical) {
      drawEyeletRing(ctx, 46, h / 2, 29, accent);

      // Hourglass blue triangles oriented horizontally on right side
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(154, 0);
      ctx.lineTo(w * 0.78, h * 0.48);
      ctx.lineTo(w, h * 0.30);
      ctx.lineTo(w, 0);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(154, h);
      ctx.lineTo(w * 0.78, h * 0.52);
      ctx.lineTo(w, h * 0.70);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Left-edge INT. / AIR.
      ctx.fillStyle = ink;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.font = 'italic 800 20px "Playfair Display", Georgia, serif';
      const parts = (fields.presenter || 'INT. AIR.').split(/\s+/);
      ctx.fillText(parts[0] || 'INT.', 56, 94, 80);
      ctx.fillText(parts.slice(1).join(' ') || 'AIR.', 56, h - 94, 80);

      // Top bar: FLIGHT + cursive number
      const ml = 122;
      const mr = w - 36;
      const mc = (ml + mr) / 2;

      ctx.textAlign = 'left';
      ctx.font = '700 13px "Archivo", sans-serif';
      ctx.fillText(`${(fields.seatLabel || 'FLIGHT').toUpperCase()}:`, ml, 46, 100);
      ctx.font = '600 34px "Caveat", cursive';
      ctx.fillText(fields.seatValue || '304692-145', ml + 78, 44, mr - ml - 90);
      drawRule(ctx, ml, 76, mr, 76, ink, 2);

      // Giant AMS + AMSTERDAM
      ctx.fillStyle = rgba(ink, 0.92);
      drawFitted(
        ctx,
        titleUpper,
        mc,
        162,
        mr - ml,
        132,
        46,
        (s) => `800 ${s}px "Oswald", sans-serif`
      );
      drawFitted(
        ctx,
        (fields.headerTag || 'AMSTERDAM').toUpperCase(),
        mc,
        252,
        mr - ml,
        38,
        20,
        (s) => `800 ${s}px "Archivo Black", sans-serif`
      );

      drawRule(ctx, ml, 290, mr, 290, ink, 2);

      ctx.textAlign = 'left';
      ctx.font = '800 32px "Archivo Black", sans-serif';
      ctx.fillText(
        `${fields.day}-${fields.month}-${fields.year}`.toUpperCase(),
        ml,
        336,
        mr - ml - 210
      );
      ctx.textAlign = 'right';
      ctx.font = 'italic 800 19px "Playfair Display", Georgia, serif';
      ctx.fillText('INTERNATIONAL AIRLINES', mr, 336, 200);
      return;
    }

    // Blue eyelet ring
    drawEyeletRing(ctx, w / 2, 46, 31, accent);

    // Hourglass blue triangles
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, 126);
    ctx.lineTo(w * 0.52, h * 0.82);
    ctx.lineTo(w * 0.34, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w, 126);
    ctx.lineTo(w * 0.48, h * 0.82);
    ctx.lineTo(w * 0.66, h);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = ink;
    ctx.font = 'italic 800 22px "Playfair Display", Georgia, serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    const parts = (fields.presenter || 'INT. AIR.').split(/\s+/);
    ctx.fillText(parts[0] || 'INT.', 96, 56, 100);
    ctx.fillText(parts.slice(1).join(' ') || 'AIR.', w - 96, 56, 100);

    ctx.textAlign = 'left';
    ctx.font = '700 13px "Archivo", sans-serif';
    ctx.fillText(`${(fields.seatLabel || 'FLIGHT').toUpperCase()}:`, 28, 120, 110);

    ctx.textAlign = 'center';
    ctx.font = '600 38px "Caveat", cursive';
    ctx.fillText(fields.seatValue || '304692-145', w / 2 + 12, 160, w - 70);
    drawRule(ctx, 28, 196, w - 28, 196, ink, 2);

    ctx.fillStyle = rgba(ink, 0.92);
    drawFitted(
      ctx,
      titleUpper,
      w / 2,
      308,
      w - 36,
      148,
      46,
      (s) => `800 ${s}px "Oswald", sans-serif`
    );

    drawFitted(
      ctx,
      (fields.headerTag || 'AMSTERDAM').toUpperCase(),
      w / 2,
      422,
      w - 40,
      42,
      20,
      (s) => `800 ${s}px "Archivo Black", sans-serif`
    );

    ctx.font = '800 40px "Archivo Black", sans-serif';
    ctx.fillText(
      `${fields.day}-${fields.month}-${fields.year}`.toUpperCase(),
      w / 2,
      492,
      w - 48
    );

    ctx.font = 'italic 800 22px "Playfair Display", Georgia, serif';
    ctx.fillText('INTERNATIONAL', w / 2, 560, w - 60);
    ctx.fillText('AIRLINES', w / 2, 588, w - 60);
    return;
  }

  // 6. MELBOURNE GATE B 2016
  if (id === 'travel-melbourne-16') {
    if (isVertical) {
      const stripH = 144;
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, w, stripH);

      ctx.textBaseline = 'middle';
      ctx.fillStyle = paper;
      ctx.font = '700 20px "Archivo", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(titleUpper, 26, 48, 110);
      ctx.textAlign = 'right';
      ctx.fillText(titleUpper, w - 26, 48, 110);

      ctx.fillStyle = band;
      ctx.textAlign = 'center';
      ctx.font = '800 28px "Archivo", sans-serif';
      ctx.fillText(fields.serial || '#306980', w / 2, 108, w - 120);

      ctx.textAlign = 'left';
      ctx.font = '700 11px "Courier Prime", monospace';
      ctx.fillText(fields.stampCode || '5964-069', 24, 128, 100);

      drawRule(ctx, 0, stripH + 14, w, stripH + 14, accent, 3);

      // Date box + globe
      ctx.fillStyle = ink;
      ctx.fillRect(26, 178, 224, 72);
      ctx.fillStyle = paper;
      ctx.textAlign = 'left';
      ctx.font = '800 46px "Archivo Black", sans-serif';
      ctx.fillText(fields.day, 38, 214, 72);
      ctx.font = '700 16px "Archivo", sans-serif';
      ctx.fillText(fields.month.toUpperCase(), 116, 202, 124);
      ctx.fillText(fields.year, 116, 226, 124);

      drawGlobe(ctx, w - 66, 214, 29, rgba(ink, 0.8), 1.4);

      // Giant upright MEL + MELBOURNE
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      drawFitted(
        ctx,
        titleUpper,
        w / 2,
        344,
        w - 44,
        136,
        46,
        (s) => `800 ${s}px "Archivo Black", sans-serif`
      );
      ctx.font = '700 26px "Archivo", sans-serif';
      ctx.fillText((fields.headerTag || 'MELBOURNE').toUpperCase(), w / 2, 428, w - 44);

      // Horizontal right-pointing arrow to B
      const ay = 558;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(34, ay - 26);
      ctx.lineTo(w - 190, ay - 26);
      ctx.lineTo(w - 190, ay - 52);
      ctx.lineTo(w - 126, ay);
      ctx.lineTo(w - 190, ay + 52);
      ctx.lineTo(w - 190, ay + 26);
      ctx.lineTo(34, ay + 26);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = ink;
      ctx.font = '800 84px "Archivo Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText((fields.venueValue || 'B').toUpperCase(), w - 72, ay + 4, 84);
      return;
    }

    const stripW = 160;
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, stripW, h);

    ctx.save();
    ctx.translate(64, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = paper;
    ctx.font = '700 22px "Archivo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(titleUpper, -108, 0, 90);
    ctx.fillText(titleUpper, 108, 0, 90);
    ctx.restore();

    ctx.save();
    ctx.translate(120, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = band;
    ctx.font = '800 32px "Archivo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fields.serial || '#306980', 0, 0, h - 40);
    ctx.restore();

    ctx.save();
    ctx.translate(22, h - 54);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = band;
    ctx.font = '700 11px "Courier Prime", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(fields.stampCode || '5964-069', 0, 0, 90);
    ctx.restore();

    drawRule(ctx, stripW + 14, 0, stripW + 14, h, accent, 3);

    ctx.fillStyle = ink;
    ctx.fillRect(198, 28, 76, 232);
    ctx.save();
    ctx.translate(236, 144);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = paper;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 54px "Archivo Black", sans-serif';
    ctx.fillText(fields.day, -64, 0, 80);
    ctx.font = '700 18px "Archivo", sans-serif';
    ctx.fillText(fields.month.toUpperCase(), 38, -12, 130);
    ctx.fillText(fields.year, 38, 12, 130);
    ctx.restore();

    drawGlobe(ctx, 236, h - 68, 30, rgba(ink, 0.8), 1.4);

    ctx.save();
    ctx.translate(376, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawFitted(
      ctx,
      titleUpper,
      0,
      0,
      h - 48,
      146,
      46,
      (s) => `800 ${s}px "Archivo Black", sans-serif`
    );
    ctx.restore();

    ctx.save();
    ctx.translate(500, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 28px "Archivo", sans-serif';
    ctx.fillText((fields.headerTag || 'MELBOURNE').toUpperCase(), 0, 0, h - 48);
    ctx.restore();

    const ax = 610;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ax, 152);
    ctx.lineTo(ax + 64, 218);
    ctx.lineTo(ax + 34, 218);
    ctx.lineTo(ax + 34, h - 36);
    ctx.lineTo(ax - 34, h - 36);
    ctx.lineTo(ax - 34, 218);
    ctx.lineTo(ax - 64, 218);
    ctx.closePath();
    ctx.stroke();

    ctx.save();
    ctx.translate(ax + 6, 86);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = ink;
    ctx.font = '800 92px "Archivo Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((fields.venueValue || 'B').toUpperCase(), 0, 0, 100);
    ctx.restore();
    return;
  }

  // 7. STOCKHOLM ARN 2024
  if (id === 'travel-stockholm-24') {
    if (!isVertical) {
      const splitX = w * 0.67;
      ctx.textBaseline = 'middle';

      // Left boxes (FLIGHT & WEIGHT) above/below hole
      ctx.strokeStyle = rgba(ink, 0.7);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(24, 48, 94, 58);
      ctx.strokeRect(24, h - 106, 94, 58);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.font = '600 10px "Archivo", sans-serif';
      ctx.fillText((fields.seatLabel || 'FLIGHT').toUpperCase(), 71, 61, 86);
      ctx.fillText((fields.rowLabel || 'WEIGHT').toUpperCase(), 71, h - 93, 86);
      ctx.font = '600 21px "Caveat", cursive';
      ctx.fillStyle = rgba(ink, 0.78);
      ctx.fillText(fields.seatValue || '408-00', 71, 86, 86);
      ctx.fillText(fields.rowValue || '21 kg', 71, h - 68, 86);

      drawRule(ctx, 134, 22, 134, h - 22, ink, 1.8);

      // Center panel (148 .. splitX - 18)
      const ml = 148;
      const mr = splitX - 18;
      const mc = (ml + mr) / 2;

      ctx.fillStyle = ink;
      ctx.font = 'italic 800 17px "Playfair Display", Georgia, serif';
      ctx.fillText((fields.presenter || 'INTERNATIONAL AIRLINES').toUpperCase(), mc, 42, mr - ml);

      ctx.textAlign = 'left';
      ctx.font = '700 12px "Archivo", sans-serif';
      ctx.fillText((fields.subTag || 'TO').toUpperCase(), ml, 70, 50);

      // Giant pink ARN watermark + overlapping STOCKHOLM
      ctx.fillStyle = rgba(accent, 0.85);
      drawFitted(
        ctx,
        titleUpper,
        mc,
        154,
        mr - ml,
        136,
        48,
        (s) => `800 ${s}px "Oswald", sans-serif`
      );
      ctx.fillStyle = ink;
      drawFitted(
        ctx,
        (fields.headerTag || 'STOCKHOLM').toUpperCase(),
        mc,
        136,
        mr - ml,
        40,
        18,
        (s) => `800 ${s}px "Archivo Black", sans-serif`
      );

      // Grid box & NAME
      ctx.strokeStyle = rgba(ink, 0.75);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(ml, 214, mr - ml, 92);
      drawRule(ctx, ml, 242, mr, 242, rgba(ink, 0.7), 1.2);
      drawRule(ctx, ml, 270, mr, 270, rgba(ink, 0.7), 1.2);
      drawRule(ctx, ml + (mr - ml) * 0.56, 214, ml + (mr - ml) * 0.56, 270, rgba(ink, 0.7), 1.2);
      ctx.font = '600 11px "Archivo", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('NAME', ml + 10, 288, 80);

      // Bottom stamp row inside center panel
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.font = '800 36px "Archivo", sans-serif';
      ctx.fillText((fields.stampCode || 'A').toUpperCase(), ml + 26, 344, 46);
      ctx.fillStyle = rgba(band, 0.85);
      ctx.font = '700 28px "Courier Prime", monospace';
      ctx.fillText(fields.serial || `${fields.day}.${fields.month}.${fields.year}`, mc + 26, 344, mr - ml - 64);

      // Vertical tear perforation at splitX
      drawDottedRule(ctx, splitX, 18, splitX, h - 18, rgba(ink, 0.45));

      // Right stub (splitX + 16 .. w - 60)
      const sl = splitX + 16;
      const sr = w - 62;
      const sc = (sl + sr) / 2;

      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(sl, 28, sr - sl, 44);
      ctx.fillStyle = ink;
      drawFitted(
        ctx,
        (fields.headerTag || 'STOCKHOLM').toUpperCase(),
        sc,
        50,
        sr - sl - 12,
        24,
        14,
        (s) => `800 ${s}px "Archivo Black", sans-serif`
      );

      ctx.fillStyle = ink;
      ctx.font = '800 32px "Archivo", sans-serif';
      ctx.fillText((fields.stampCode || 'A').toUpperCase(), sl + 22, 108, 40);
      ctx.fillStyle = rgba(band, 0.85);
      ctx.font = '700 22px "Courier Prime", monospace';
      ctx.fillText(fields.serial || `${fields.day}.${fields.month}.${fields.year}`, sc + 18, 108, sr - sl - 46);

      // DATE & TERMINAL boxes
      ctx.strokeRect(sl, 144, sr - sl, 52);
      ctx.fillStyle = ink;
      ctx.font = '600 10px "Archivo", sans-serif';
      ctx.fillText('DATE', sc, 158, sr - sl);
      ctx.font = '700 17px "Archivo", sans-serif';
      ctx.fillText(fullDate, sc, 180, sr - sl - 12);

      ctx.strokeRect(sl, 212, sr - sl, 52);
      ctx.font = '600 10px "Archivo", sans-serif';
      ctx.fillText((fields.venueLabel || 'TERMINAL').toUpperCase(), sc, 226, sr - sl);
      ctx.font = '800 24px "Archivo", sans-serif';
      ctx.fillText((fields.venueValue || 'A').toUpperCase(), sc, 248, sr - sl - 12);

      drawGlobe(ctx, sc, 304, 24, rgba(ink, 0.7), 1.3);

      ctx.font = '600 8.5px "Archivo", sans-serif';
      ctx.fillText(fields.footerNote, sc, 354, sr - sl);
      return;
    }

    const pad = 22;
    ctx.strokeStyle = rgba(ink, 0.7);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(54, 24, 98, 56);
    ctx.strokeRect(w - 152, 24, 98, 56);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 10px "Archivo", sans-serif';
    ctx.fillText((fields.seatLabel || 'FLIGHT').toUpperCase(), 103, 36, 90);
    ctx.fillText((fields.rowLabel || 'WEIGHT').toUpperCase(), w - 103, 36, 90);
    ctx.font = '600 22px "Caveat", cursive';
    ctx.fillStyle = rgba(ink, 0.75);
    ctx.fillText(fields.seatValue || '408-00', 103, 60, 90);
    ctx.fillText(fields.rowValue || '21 kg', w - 103, 60, 90);

    drawRule(ctx, pad, 102, w - pad, 102, ink, 1.8);

    ctx.fillStyle = ink;
    ctx.font = 'italic 800 19px "Playfair Display", Georgia, serif';
    ctx.fillText((fields.presenter || 'INTERNATIONAL AIRLINES').toUpperCase(), w / 2, 126, w - pad * 2);
    ctx.textAlign = 'left';
    ctx.font = '700 13px "Archivo", sans-serif';
    ctx.fillText((fields.subTag || 'TO').toUpperCase(), pad + 8, 152, 60);

    ctx.fillStyle = rgba(accent, 0.85);
    drawFitted(
      ctx,
      titleUpper,
      w / 2,
      268,
      w - pad * 2,
      154,
      54,
      (s) => `800 ${s}px "Oswald", sans-serif`
    );

    ctx.fillStyle = ink;
    drawFitted(
      ctx,
      (fields.headerTag || 'STOCKHOLM').toUpperCase(),
      w / 2,
      228,
      w - pad * 2,
      44,
      20,
      (s) => `800 ${s}px "Archivo Black", sans-serif`
    );

    ctx.strokeStyle = rgba(ink, 0.75);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(pad + 8, 270, w - (pad + 8) * 2, 134);
    drawRule(ctx, pad + 8, 300, w - pad - 8, 300, rgba(ink, 0.7), 1.2);
    drawRule(ctx, pad + 8, 330, w - pad - 8, 330, rgba(ink, 0.7), 1.2);
    drawRule(ctx, pad + 8, 360, w - pad - 8, 360, rgba(ink, 0.7), 1.2);
    drawRule(ctx, w * 0.56, 270, w * 0.56, 360, rgba(ink, 0.7), 1.2);
    ctx.font = '600 12px "Archivo", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('NAME', pad + 16, 376, 80);

    const drawStampRow = (ry: number) => {
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.font = '800 44px "Archivo", sans-serif';
      ctx.fillText((fields.stampCode || 'A').toUpperCase(), 66, ry, 54);
      ctx.fillStyle = rgba(band, 0.85);
      ctx.font = '700 32px "Courier Prime", monospace';
      ctx.fillText(
        fields.serial || `${fields.day}.${fields.month}.${fields.year}`,
        w * 0.6,
        ry,
        w * 0.62
      );
    };
    drawStampRow(448);
    drawStampRow(516);

    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(pad + 8, 560, w - (pad + 8) * 2, 46);
    ctx.fillStyle = ink;
    drawFitted(
      ctx,
      (fields.headerTag || 'STOCKHOLM').toUpperCase(),
      w / 2,
      584,
      w - (pad + 16) * 2,
      30,
      16,
      (s) => `800 ${s}px "Archivo Black", sans-serif`
    );

    ctx.strokeRect(pad + 8, 622, 118, 52);
    ctx.strokeRect(w - pad - 126, 622, 118, 52);
    ctx.textAlign = 'center';
    ctx.font = '600 10px "Archivo", sans-serif';
    ctx.fillText('DATE', pad + 67, 634, 100);
    ctx.fillText((fields.venueLabel || 'TERMINAL').toUpperCase(), w - pad - 67, 634, 100);
    ctx.font = '700 18px "Archivo", sans-serif';
    ctx.fillText(fullDate, pad + 67, 656, 108);
    ctx.font = '800 28px "Archivo", sans-serif';
    ctx.fillText((fields.venueValue || 'A').toUpperCase(), w - pad - 67, 656, 100);

    drawGlobe(ctx, w / 2, 648, 25, rgba(ink, 0.7), 1.3);

    ctx.font = '600 9.5px "Archivo", sans-serif';
    ctx.fillText(fields.footerNote, w / 2, 696, w - pad * 2);
    return;
  }

  // 8. TOKYO TEAR-OFF 2008
  if (id === 'travel-tokyo-08') {
    if (!isVertical) {
      const waistX = w * 0.65;
      drawReinforcePatch(ctx, 54, h / 2, 104, 110, 12, band);

      ctx.fillStyle = accent;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.font = 'italic 800 22px "Playfair Display", Georgia, serif';
      const pWords = (fields.presenter || 'INT. AIR.').split(/\s+/);
      ctx.fillText(pWords[0] || 'INT.', 54, 72, 92);
      ctx.fillText(pWords.slice(1).join(' ') || 'AIR.', 54, h - 72, 92);

      ctx.fillStyle = rgba(accent, 0.9);
      ctx.font = '700 16px "Courier Prime", monospace';
      ctx.fillText(fields.stampCode || '2394', 76, h / 2 + 28, 70);

      // Left main body (122 .. waistX - 18)
      const ml = 122;
      const mr = waistX - 18;
      const mc = (ml + mr) / 2;

      ctx.fillStyle = ink;
      ctx.textAlign = 'left';
      ctx.font = '600 13px "Archivo", sans-serif';
      ctx.fillText(fields.doorsNote || 'DESTINATION:', ml, 46, 140);

      ctx.textAlign = 'center';
      drawFitted(
        ctx,
        titleUpper,
        mc,
        134,
        mr - ml,
        92,
        34,
        (s) => `800 ${s}px "Archivo", sans-serif`
      );
      ctx.font = '700 28px "Archivo", sans-serif';
      ctx.fillText((fields.headerTag || 'JAPAN').toUpperCase(), mc, 204, mr - ml);

      drawRule(ctx, ml, 240, mr, 240, ink, 2);

      ctx.textAlign = 'left';
      ctx.font = '600 12px "Archivo", sans-serif';
      ctx.fillText('DATE:', ml, 266, 70);
      ctx.fillStyle = accent;
      ctx.font = '800 38px "Archivo", sans-serif';
      ctx.fillText(fields.day, ml, 304, 70);
      ctx.fillStyle = ink;
      ctx.fillText(`${fields.month} ${fields.year}`.toUpperCase(), ml + 64, 304, mr - ml - 64);

      drawRule(ctx, ml, 336, mr, 336, ink, 2);
      ctx.textAlign = 'center';
      ctx.font = '600 14px "Archivo", sans-serif';
      ctx.fillText(fields.serial || '6973502 - 2394', mc, 362, mr - ml);

      // Waist perforation
      drawDottedRule(ctx, waistX, 20, waistX, h - 20, rgba(ink, 0.45));

      // Right stub (waistX + 18 .. w - 26)
      const sl = waistX + 18;
      const sr = w - 24;
      const sc = (sl + sr) / 2;

      ctx.textAlign = 'center';
      ctx.font = '600 12px "Archivo", sans-serif';
      ctx.fillText((fields.subTag || 'BAGGAGE CLAIM TAG').toUpperCase(), sc, 52, sr - sl);
      ctx.textAlign = 'left';
      ctx.fillText('TO', sl, 86, 50);

      ctx.textAlign = 'center';
      drawFitted(
        ctx,
        titleUpper,
        sc,
        142,
        sr - sl,
        66,
        28,
        (s) => `800 ${s}px "Archivo", sans-serif`
      );
      drawRule(ctx, sl, 194, sr, 194, ink, 2);

      ctx.font = 'italic 800 16px "Playfair Display", Georgia, serif';
      ctx.fillText(
        (fields.footerNote || 'INTERNATIONAL AIRLINES').toUpperCase(),
        sc,
        226,
        sr - sl
      );

      ctx.textAlign = 'left';
      ctx.font = '600 12px "Archivo", sans-serif';
      ctx.fillText((fields.seatLabel || 'FLIGHT NO.').toUpperCase(), sl, 272, 100);

      ctx.font = '700 36px "Oswald", sans-serif';
      ctx.fillText('B-', sl, 326, 46);
      ctx.fillStyle = rgba(accent, 0.88);
      ctx.font = '700 34px "Courier Prime", monospace';
      ctx.fillText(fields.seatValue.replace(/^B-/, '') || '1A6940', sl + 42, 326, sr - sl - 42);
      return;
    }

    const pad = 28;
    drawReinforcePatch(ctx, w / 2, 54, 110, 108, 12, band);

    ctx.fillStyle = accent;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.font = 'italic 800 26px "Playfair Display", Georgia, serif';
    const pWords = (fields.presenter || 'INT. AIR.').split(/\s+/);
    ctx.fillText(pWords[0] || 'INT.', 74, 58, 100);
    ctx.fillText(pWords.slice(1).join(' ') || 'AIR.', w - 74, 58, 100);

    ctx.fillStyle = rgba(accent, 0.85);
    ctx.font = '700 18px "Courier Prime", monospace';
    ctx.fillText(fields.stampCode || '2394', w / 2, 84, 90);

    drawRule(ctx, pad, 94, 134, 94, ink, 2);
    drawRule(ctx, w - 134, 94, w - pad, 94, ink, 2);

    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.font = '600 14px "Archivo", sans-serif';
    ctx.fillText(fields.doorsNote || 'DESTINATION:', pad, 124, 150);

    ctx.textAlign = 'center';
    drawFitted(
      ctx,
      titleUpper,
      w / 2,
      198,
      w - pad * 2,
      82,
      30,
      (s) => `800 ${s}px "Archivo", sans-serif`
    );

    ctx.font = '700 28px "Archivo", sans-serif';
    ctx.fillText((fields.headerTag || 'JAPAN').toUpperCase(), w / 2, 266, w - pad * 2);

    drawRule(ctx, pad, 298, w - pad, 298, ink, 2);

    ctx.textAlign = 'left';
    ctx.font = '600 13px "Archivo", sans-serif';
    ctx.fillText('DATE:', pad, 322, 90);

    ctx.fillStyle = accent;
    ctx.font = '800 38px "Archivo", sans-serif';
    ctx.fillText(fields.day, pad + 56, 356, 70);
    ctx.fillStyle = ink;
    ctx.fillText(`${fields.month} ${fields.year}`.toUpperCase(), pad + 114, 356, w - pad * 2 - 114);

    drawRule(ctx, pad, 384, w - pad, 384, ink, 2);
    ctx.textAlign = 'center';
    ctx.font = '600 15px "Archivo", sans-serif';
    ctx.fillText(fields.serial || '6973502 - 2394', w / 2, 404, w - pad * 2);

    drawDottedRule(ctx, 18, h * 0.65, w - 18, h * 0.65, rgba(ink, 0.45));

    ctx.font = '600 13px "Archivo", sans-serif';
    ctx.fillText((fields.subTag || 'BAGGAGE CLAIM TAG').toUpperCase(), w / 2, 464, w - pad * 2);
    ctx.textAlign = 'left';
    ctx.fillText('TO', pad, 488, 60);

    ctx.textAlign = 'center';
    drawFitted(
      ctx,
      titleUpper,
      w / 2,
      516,
      w - pad * 2,
      58,
      26,
      (s) => `800 ${s}px "Archivo", sans-serif`
    );
    drawRule(ctx, pad, 554, w - pad, 554, ink, 2);

    ctx.font = 'italic 800 19px "Playfair Display", Georgia, serif';
    ctx.fillText(
      (fields.footerNote || 'INTERNATIONAL AIRLINES').toUpperCase(),
      w / 2,
      576,
      w - pad * 2
    );

    ctx.textAlign = 'left';
    ctx.font = '600 12px "Archivo", sans-serif';
    ctx.fillText((fields.seatLabel || 'FLIGHT NO.').toUpperCase(), pad, 604, 90);

    ctx.font = '700 44px "Oswald", sans-serif';
    ctx.fillText('B-', 128, 626, 60);
    ctx.fillStyle = rgba(accent, 0.85);
    ctx.font = '700 44px "Courier Prime", monospace';
    ctx.fillText(fields.seatValue.replace(/^B-/, '') || '1A6940', 174, 626, w - 194);
    return;
  }

  // 9. JFK NEW YORK 2016
  if (id === 'travel-jfk-16') {
    if (!isVertical) {
      drawReinforcePatch(ctx, 52, h / 2, 92, 96, 12, band);
      ctx.fillStyle = ink;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.font = '700 13px "Courier Prime", monospace';
      ctx.fillText(fields.doorsNote || '7031', 36, 54, 80);
      ctx.fillText('FINAL', 26, 94, 110);
      ctx.fillText('DESTINATION', 26, 110, 120);

      ctx.fillText((fields.ticketType || 'GLOBAL').toUpperCase(), 32, h - 78, 100);
      ctx.fillText(fields.serial || '5964-069', 26, h - 42, 115);

      const ml = 148;
      const mr = w - 34;
      const mc = (ml + mr) / 2;

      // Giant brick red JFK + NEW YORK
      ctx.fillStyle = accent;
      ctx.textAlign = 'center';
      drawFitted(
        ctx,
        titleUpper,
        mc,
        118,
        mr - ml,
        140,
        46,
        (s) => `800 ${s}px "Oswald", sans-serif`
      );
      drawFitted(
        ctx,
        (fields.headerTag || 'NEW YORK').toUpperCase(),
        mc,
        208,
        mr - ml,
        38,
        20,
        (s) => `800 ${s}px "Archivo Black", sans-serif`
      );

      // P-3 + tilted serial + Globe + INT. AIR.
      ctx.fillStyle = accent;
      ctx.textAlign = 'left';
      ctx.font = '800 26px "Archivo", sans-serif';
      ctx.fillText(fields.rowValue || 'P-3', ml, 258, 80);

      ctx.save();
      ctx.translate(ml + 170, 258);
      ctx.rotate(0.03);
      ctx.fillStyle = rgba(ink, 0.85);
      ctx.textAlign = 'center';
      ctx.font = '700 26px "Courier Prime", monospace';
      ctx.fillText(fields.seatValue || '5964-069', 0, 0, 165);
      ctx.restore();

      drawGlobe(ctx, mr - 146, 258, 16, accent, 1.3);
      ctx.fillStyle = accent;
      ctx.font = 'italic 800 22px "Playfair Display", Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText((fields.presenter || 'INT. AIR.').toUpperCase(), mr - 122, 260, 122);

      drawRule(ctx, ml, 290, mr, 290, ink, 2.5);

      // Bottom Date + Giant A
      ctx.fillStyle = accent;
      ctx.font = '800 54px "Archivo Black", sans-serif';
      ctx.fillText(fields.day, ml, 342, 95);
      ctx.font = '800 23px "Archivo", sans-serif';
      ctx.fillText(fields.month.toUpperCase(), ml + 94, 326, 130);
      ctx.fillText(fields.year, ml + 94, 356, 130);

      ctx.fillStyle = ink;
      ctx.textAlign = 'right';
      ctx.font = '800 62px "Archivo Black", sans-serif';
      ctx.fillText((fields.stampCode || 'A').toUpperCase(), mr, 342, 90);
      return;
    }

    const pad = 26;
    drawReinforcePatch(ctx, w / 2, 56, 98, 96, 12, band);

    ctx.fillStyle = ink;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = '700 14px "Courier Prime", monospace';
    ctx.fillText(fields.doorsNote || '7031', 74, 52, 80);
    ctx.font = '700 13px "Courier Prime", monospace';
    ctx.fillText('FINAL', 26, 98, 120);
    ctx.fillText('DESTINATION', 26, 114, 130);

    ctx.textAlign = 'right';
    ctx.fillText((fields.ticketType || 'GLOBAL').toUpperCase(), w - 34, 54, 100);
    ctx.fillText(fields.serial || '5964-069', w - 26, 104, 120);

    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    drawFitted(
      ctx,
      titleUpper,
      w / 2,
      238,
      w - pad * 2,
      152,
      48,
      (s) => `800 ${s}px "Oswald", sans-serif`
    );

    drawFitted(
      ctx,
      (fields.headerTag || 'NEW YORK').toUpperCase(),
      w / 2,
      344,
      w - pad * 2,
      44,
      20,
      (s) => `800 ${s}px "Archivo Black", sans-serif`
    );

    ctx.fillStyle = accent;
    ctx.textAlign = 'left';
    ctx.font = '800 28px "Archivo", sans-serif';
    ctx.fillText(fields.rowValue || 'P-3', pad + 16, 404, 90);

    ctx.save();
    ctx.translate(w * 0.62, 412);
    ctx.rotate(0.05);
    ctx.fillStyle = rgba(ink, 0.85);
    ctx.textAlign = 'center';
    ctx.font = '700 32px "Courier Prime", monospace';
    ctx.fillText(fields.seatValue || '5964-069', 0, 0, 220);
    ctx.restore();

    drawGlobe(ctx, 116, 466, 18, accent, 1.3);
    ctx.fillStyle = accent;
    ctx.font = 'italic 800 24px "Playfair Display", Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText((fields.presenter || 'INT. AIR.').toUpperCase(), 144, 468, 190);

    drawRule(ctx, pad, 504, w - pad, 504, ink, 2.5);

    ctx.fillStyle = accent;
    ctx.font = '800 58px "Archivo Black", sans-serif';
    ctx.fillText(fields.day, pad + 6, 566, 95);
    ctx.font = '800 25px "Archivo", sans-serif';
    ctx.fillText(fields.month.toUpperCase(), pad + 104, 548, 120);
    ctx.fillText(fields.year, pad + 104, 580, 120);

    ctx.fillStyle = ink;
    ctx.textAlign = 'right';
    ctx.font = '800 66px "Archivo Black", sans-serif';
    ctx.fillText((fields.stampCode || 'A').toUpperCase(), w - pad - 8, 566, 90);
    return;
  }

  // 10. LONDON OLIVE 2004
  if (id === 'travel-london-04') {
    if (!isVertical) {
      const col1R = 224;
      const col2R = 456;
      const pad = 26;
      ctx.fillStyle = ink;
      ctx.textBaseline = 'middle';

      // Left column: TX-41, airplane, Global Airlines, fullDate
      ctx.save();
      ctx.translate(82, 54);
      ctx.rotate(-0.15);
      ctx.font = '600 20px "Caveat", cursive';
      ctx.textAlign = 'center';
      ctx.fillText(fields.subTag || 'TX-41', 0, 0, 80);
      ctx.restore();

      drawAirplane(ctx, 152, 86, 48, ink, -Math.PI / 2);

      ctx.textAlign = 'center';
      ctx.font = '800 23px "Archivo", sans-serif';
      ctx.fillText(fields.presenter || 'Global Airlines', 130, 168, 180);

      drawRule(ctx, 44, 210, col1R - 14, 210, ink, 1.8);

      drawFitted(
        ctx,
        `${fields.day} ${fields.month} ${fields.year}`.toUpperCase(),
        130,
        248,
        180,
        24,
        13,
        (s) => `700 ${s}px "Archivo", sans-serif`
      );

      ctx.font = '600 8.5px "Archivo", sans-serif';
      ctx.fillText('BAGGAGE & PROPERTY LIABILITY', 130, 316, 184);
      ctx.fillText('SUBJECT TO TARIFF LIMITATIONS', 130, 332, 184);

      drawRule(ctx, col1R, 24, col1R, h - 24, ink, 1.8);

      // Center column: giant LHR + LONDON
      const midC = (col1R + col2R) / 2;
      drawFitted(
        ctx,
        titleUpper,
        midC,
        158,
        col2R - col1R - 24,
        118,
        42,
        (s) => `700 ${s}px "Archivo", sans-serif`
      );
      drawFitted(
        ctx,
        (fields.headerTag || 'LONDON').toUpperCase(),
        midC,
        252,
        col2R - col1R - 24,
        34,
        18,
        (s) => `600 ${s}px "Archivo", sans-serif`
      );

      drawRule(ctx, col2R, 24, col2R, h - 24, ink, 1.8);

      // Right table column
      const rl = col2R + 18;
      const rr = w - pad;
      const rm = (rl + rr) / 2;

      drawRule(ctx, rl, 118, rr, 118, ink, 1.8);
      drawRule(ctx, rl, 212, rr, 212, ink, 1.8);
      drawRule(ctx, rm, 36, rm, 118, ink, 1.8);

      ctx.textAlign = 'left';
      ctx.font = '600 10px "Archivo", sans-serif';
      ctx.fillText((fields.venueLabel || 'FLIGHT NO.').toUpperCase(), rl, 50, rm - rl - 8);
      ctx.fillText((fields.rowLabel || 'WEIGHT.').toUpperCase(), rm + 10, 50, rr - rm - 10);

      ctx.font = '500 26px "Caveat", cursive';
      ctx.fillText(fields.venueValue || '36906', rl + 8, 88, rm - rl - 12);
      ctx.fillText(fields.rowValue || '21kg', rm + 14, 88, rr - rm - 16);

      ctx.font = '600 10px "Archivo", sans-serif';
      ctx.fillText('DATE.', rl, 138, 100);
      ctx.font = '500 28px "Caveat", cursive';
      ctx.fillText(fields.doorsNote || '27.03.2004', rl + 16, 178, rr - rl - 20);

      ctx.font = '800 40px "Oswald", sans-serif';
      ctx.fillText(fields.stampCode || 'B-', rl, 286, 62);
      ctx.fillStyle = rgba(accent, 0.9);
      ctx.font = '700 30px "Courier Prime", monospace';
      ctx.fillText(fields.serial || '1A694060', rl + 56, 286, rr - rl - 56);
      return;
    }

    const pad = 22;
    ctx.fillStyle = ink;
    ctx.textBaseline = 'middle';

    ctx.save();
    ctx.translate(72, 48);
    ctx.rotate(-0.18);
    ctx.font = '600 22px "Caveat", cursive';
    ctx.textAlign = 'center';
    ctx.fillText(fields.subTag || 'TX-41', 0, 0, 80);
    ctx.restore();

    drawAirplane(ctx, w / 2, 62, 54, ink, -Math.PI / 2);

    ctx.textAlign = 'center';
    ctx.font = '800 26px "Archivo", sans-serif';
    ctx.fillText(fields.presenter || 'Global Airlines', w / 2, 114, w - pad * 2);

    drawFitted(
      ctx,
      `${fields.day} ${fields.month} ${fields.year}`.toUpperCase(),
      w / 2,
      188,
      w - pad * 2,
      32,
      16,
      (s) => `700 ${s}px "Archivo", sans-serif`
    );

    drawRule(ctx, pad, 224, w - pad, 224, ink, 2);

    drawFitted(
      ctx,
      titleUpper,
      w / 2,
      304,
      w - pad * 2,
      118,
      42,
      (s) => `700 ${s}px "Archivo", sans-serif`
    );

    drawFitted(
      ctx,
      (fields.headerTag || 'LONDON').toUpperCase(),
      w / 2,
      380,
      w - pad * 2,
      34,
      18,
      (s) => `600 ${s}px "Archivo", sans-serif`
    );

    drawRule(ctx, pad, 418, w - pad, 418, ink, 1.8);
    drawRule(ctx, pad, 486, w - pad, 486, ink, 1.8);
    drawRule(ctx, w * 0.52, 418, w * 0.52, 486, ink, 1.8);

    ctx.textAlign = 'left';
    ctx.font = '600 10px "Archivo", sans-serif';
    ctx.fillText((fields.venueLabel || 'FLIGHT NO.').toUpperCase(), pad + 6, 434, 120);
    ctx.fillText((fields.rowLabel || 'WEIGHT.').toUpperCase(), w * 0.52 + 10, 434, 120);

    ctx.font = '500 28px "Caveat", cursive';
    ctx.fillText(fields.venueValue || '36906', pad + 32, 464, 130);
    ctx.fillText(fields.rowValue || '21kg', w * 0.52 + 34, 464, 120);

    ctx.font = '600 10px "Archivo", sans-serif';
    ctx.fillText('DATE.', pad + 6, 502, 100);
    ctx.font = '500 30px "Caveat", cursive';
    ctx.fillText(fields.doorsNote || '27.03.2004', pad + 38, 536, w - pad * 2 - 40);

    drawRule(ctx, pad, 566, w - pad, 566, ink, 1.8);

    ctx.textAlign = 'center';
    ctx.font = '600 9.5px "Archivo", sans-serif';
    ctx.fillText('BAGGAGE AND PERSONAL PROPERTY LIABILITY', w / 2, 588, w - pad * 2);
    ctx.fillText('SUBJECT TO TARIFF LIMITATIONS', w / 2, 602, w - pad * 2);

    drawRule(ctx, pad, 620, w - pad, 620, ink, 1.8);

    ctx.textAlign = 'left';
    ctx.font = '800 44px "Oswald", sans-serif';
    ctx.fillText(fields.stampCode || 'B-', pad + 14, 658, 70);
    ctx.fillStyle = rgba(accent, 0.88);
    ctx.font = '700 38px "Courier Prime", monospace';
    ctx.fillText(fields.serial || '1A694060', pad + 88, 658, w - pad * 2 - 92);
    return;
  }

  // 11. SINGAPORE MAUVE 2024
  if (id === 'travel-singapore-24') {
    if (!isVertical) {
      const panelW = 204;
      const panelX = w - panelW;

      ctx.fillStyle = accent;
      ctx.fillRect(panelX, 0, panelW, h);

      drawGlobe(ctx, (100 + panelX) / 2, h / 2, 118, rgba(ink, 0.08), 3);

      // Left kraft patch around hole
      drawReinforcePatch(ctx, 52, h / 2, 92, 98, 12, band);

      ctx.fillStyle = ink;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.font = '700 13px "Courier Prime", monospace';
      ctx.fillText(fields.doorsNote || '6970H', 54, 60, 90);
      ctx.font = 'italic 800 18px "Playfair Display", Georgia, serif';
      ctx.fillText((fields.presenter || 'AIR.').toUpperCase(), 54, h / 2 + 32, 80);
      ctx.font = '700 13px "Courier Prime", monospace';
      ctx.fillText((fields.subTag || 'GLOBAL').toUpperCase(), 54, h - 60, 90);

      // Center main area (118 .. panelX - 20)
      const ml = 122;
      const mr = panelX - 22;
      const mc = (ml + mr) / 2;

      drawFitted(
        ctx,
        titleUpper,
        mc,
        104,
        mr - ml,
        126,
        44,
        (s) => `800 ${s}px "Archivo Black", sans-serif`
      );

      // Bordered table box
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(ml, 198, mr - ml, 146);
      drawRule(ctx, ml, 244, mr, 244, ink, 2);

      ctx.textAlign = 'left';
      ctx.font = '700 13px "Archivo", sans-serif';
      ctx.fillText((fields.seatLabel || 'FLIGHT.').toUpperCase(), ml + 12, 221, 90);
      ctx.font = '700 19px "Courier Prime", monospace';
      ctx.fillText(fields.seatValue || '60795930-4020', ml + 86, 221, mr - ml - 96);

      ctx.font = '800 54px "Archivo Black", sans-serif';
      ctx.fillText(fields.day, ml + 14, 296, 100);
      ctx.font = '700 21px "Archivo", sans-serif';
      ctx.fillText(fields.month.toUpperCase(), ml + 114, 282, mr - ml - 124);
      ctx.fillText(fields.year, ml + 114, 312, mr - ml - 124);

      // Right light stone panel
      const pc = panelX + panelW / 2;
      ctx.fillStyle = ink;
      drawFitted(
        ctx,
        (fields.headerTag || 'SINGAPORE').toUpperCase(),
        pc,
        74,
        panelW - 28,
        34,
        18,
        (s) => `800 ${s}px "Archivo", sans-serif`
      );
      drawRule(ctx, panelX + 18, 112, w - 18, 112, ink, 2);

      ctx.textAlign = 'left';
      ctx.font = '700 14px "Archivo", sans-serif';
      ctx.fillText(`${(fields.rowLabel || 'WEIGHT').toUpperCase()}:`, panelX + 20, 146, panelW - 40);
      ctx.font = '800 20px "Archivo", sans-serif';
      ctx.fillText(fields.rowValue, panelX + 20, 172, panelW - 40);

      ctx.font = '700 14px "Archivo", sans-serif';
      ctx.fillText(`${(fields.venueLabel || 'TERMINAL').toUpperCase()}:`, panelX + 20, 214, panelW - 40);
      ctx.font = '800 20px "Archivo", sans-serif';
      ctx.fillText(fields.venueValue, panelX + 20, 240, panelW - 40);

      drawRule(ctx, panelX + 18, 266, w - 18, 266, ink, 2);
      ctx.textAlign = 'center';
      ctx.font = '800 72px "Archivo Black", sans-serif';
      ctx.fillText((fields.stampCode || 'B').toUpperCase(), pc, 324, panelW - 40);
      return;
    }

    const pad = 24;
    ctx.fillStyle = accent;
    ctx.fillRect(0, h - 188, w, 188);

    drawGlobe(ctx, w / 2, 310, 128, rgba(ink, 0.08), 3);

    drawReinforcePatch(ctx, w / 2, 56, 98, 96, 12, band);

    ctx.fillStyle = ink;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = '700 13px "Courier Prime", monospace';
    ctx.fillText(fields.doorsNote || '6970H', pad + 4, 86, 100);
    ctx.textAlign = 'right';
    ctx.fillText((fields.subTag || 'GLOBAL').toUpperCase(), w - pad - 4, 92, 100);

    ctx.textAlign = 'center';
    ctx.font = 'italic 800 20px "Playfair Display", Georgia, serif';
    ctx.fillText((fields.presenter || 'AIR.').toUpperCase(), w / 2, 86, 80);

    drawRule(ctx, pad, 126, w - pad, 126, ink, 2);

    drawFitted(
      ctx,
      titleUpper,
      w / 2,
      230,
      w - pad * 2,
      142,
      46,
      (s) => `800 ${s}px "Archivo Black", sans-serif`
    );

    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, 316, w - pad * 2, 146);
    drawRule(ctx, pad, 360, w - pad, 360, ink, 2);

    ctx.textAlign = 'left';
    ctx.font = '700 14px "Archivo", sans-serif';
    ctx.fillText((fields.seatLabel || 'FLIGHT.').toUpperCase(), pad + 10, 338, 90);
    ctx.font = '700 20px "Courier Prime", monospace';
    ctx.fillText(fields.seatValue || '60795930-4020', pad + 88, 338, w - pad * 2 - 96);

    ctx.font = '800 54px "Archivo Black", sans-serif';
    ctx.fillText(fields.day, pad + 12, 414, 110);
    ctx.font = '700 22px "Archivo", sans-serif';
    ctx.fillText(fields.month.toUpperCase(), pad + 122, 398, w - pad * 2 - 130);
    ctx.fillText(fields.year, pad + 122, 428, w - pad * 2 - 130);

    ctx.fillStyle = ink;
    drawFitted(
      ctx,
      (fields.headerTag || 'SINGAPORE').toUpperCase(),
      w / 2,
      h - 146,
      w - pad * 2,
      42,
      20,
      (s) => `800 ${s}px "Archivo", sans-serif`
    );
    drawRule(ctx, pad, h - 110, w - pad, h - 110, ink, 2);

    ctx.textAlign = 'left';
    ctx.font = '700 16px "Archivo", sans-serif';
    ctx.fillText(`${(fields.rowLabel || 'WEIGHT').toUpperCase()}: ${fields.rowValue}`, pad, h - 72, 190);
    ctx.fillText(`${(fields.venueLabel || 'TERMINAL').toUpperCase()}: ${fields.venueValue}`, pad, h - 42, 190);

    ctx.textAlign = 'right';
    ctx.font = '800 72px "Archivo Black", sans-serif';
    ctx.fillText((fields.stampCode || 'B').toUpperCase(), w - pad, h - 54, 100);
    return;
  }

  // 12. HAWAII CRIMSON 2023
  if (id === 'travel-hawaii-23') {
    if (isVertical) {
      drawEyeletRing(ctx, w / 2, 44, 24, band);

      const pad = 22;
      // Top & bottom crimson ribbons
      ctx.fillStyle = accent;
      ctx.fillRect(pad, 82, w - pad * 2, 54);
      ctx.fillRect(pad, h - 78, w - pad * 2, 54);

      ctx.fillStyle = paper;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.font = '800 22px "Archivo", sans-serif';
      ctx.fillText(fields.presenter || 'Global Airlines', pad + 14, 109, w * 0.52);

      ctx.textAlign = 'right';
      ctx.font = 'italic 17px "Playfair Display", Georgia, serif';
      ctx.fillText(fields.subTag || 'Unlock the world', w - pad - 14, 109, w * 0.36);

      // Serial & FLIGHT DESTINATION
      ctx.fillStyle = ink;
      ctx.textAlign = 'right';
      ctx.font = '700 15px "Courier Prime", monospace';
      ctx.fillText(fields.serial || '593-708', w - pad, 162, 120);

      ctx.fillStyle = accent;
      ctx.textAlign = 'left';
      ctx.font = '700 13px "Archivo", sans-serif';
      ctx.fillText('FLIGHT DESTINATION', pad, 162, 200);

      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(pad, 182, w - pad * 2, 48);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      drawFitted(
        ctx,
        titleUpper,
        w / 2,
        206,
        w - pad * 2 - 20,
        28,
        14,
        (s) => `800 ${s}px "Archivo", sans-serif`
      );

      // 4 stacked boxes (FLIGHT NUMBER, DATE, TERMINAL, GATE NUMBER)
      const stacked = [
        {
          lbl: (fields.seatLabel || 'FLIGHT NUMBER').toUpperCase(),
          val: fields.seatValue || '#6079-21',
          y: 266,
          hand: true,
        },
        {
          lbl: 'DATE',
          val: fullDate,
          y: 350,
          hand: false,
        },
        {
          lbl: (fields.venueLabel || 'TERMINAL').toUpperCase(),
          val: fields.venueValue || 'Terminal 1',
          y: 434,
          hand: true,
        },
        {
          lbl: (fields.rowLabel || 'GATE NUMBER').toUpperCase(),
          val: fields.rowValue || 'A 16',
          y: 518,
          hand: true,
        },
      ];

      stacked.forEach((box) => {
        ctx.fillStyle = accent;
        ctx.textAlign = 'center';
        ctx.font = '700 13px "Archivo", sans-serif';
        ctx.fillText(box.lbl, w / 2, box.y - 10, w - pad * 2);

        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(pad + 12, box.y + 4, w - (pad + 12) * 2, 38);

        ctx.fillStyle = box.hand ? rgba(ink, 0.8) : ink;
        ctx.font = box.hand ? '500 28px "Caveat", cursive' : '700 21px "Archivo", sans-serif';
        ctx.fillText(box.val, w / 2, box.y + 23, w - (pad + 16) * 2);
      });

      // Bottom crimson ribbon title
      ctx.fillStyle = paper;
      drawFitted(
        ctx,
        (fields.headerTag || titleUpper).toUpperCase(),
        w / 2,
        h - 51,
        w - pad * 2 - 24,
        34,
        18,
        (s) => `800 ${s}px "Archivo", sans-serif`
      );
      return;
    }

    drawEyeletRing(ctx, 44, h / 2, 26, band);

    ctx.fillStyle = accent;
    ctx.fillRect(26, 20, w - 70, 56);
    ctx.fillRect(26, h - 76, w - 70, 56);

    ctx.fillStyle = paper;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = '800 32px "Archivo", sans-serif';
    ctx.fillText(fields.presenter || 'Global Airlines', 80, 48, 320);

    ctx.textAlign = 'right';
    ctx.font = 'italic 23px "Playfair Display", Georgia, serif';
    ctx.fillText(fields.subTag || 'Unlock the world', w - 60, 48, 240);

    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.font = '700 15px "Courier Prime", monospace';
    ctx.fillText(fields.serial || '593-708', 22, 114, 95);

    ctx.fillStyle = accent;
    ctx.font = '700 13px "Archivo", sans-serif';
    ctx.fillText('FLIGHT', 120, 106, 130);
    ctx.fillText('DESTINATION', 120, 122, 130);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(260, 94, w - 314, 38);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    drawFitted(
      ctx,
      titleUpper,
      260 + (w - 314) / 2,
      113,
      w - 334,
      21,
      12,
      (s) => `700 ${s}px "Archivo", sans-serif`
    );

    const grid = [
      {
        lbl: (fields.seatLabel || 'FLIGHT NUMBER').toUpperCase(),
        val: fields.seatValue || '#6079-21',
        x: 128,
        y: 162,
        w: 244,
        hand: true,
      },
      {
        lbl: 'DATE',
        val: fullDate,
        x: 416,
        y: 162,
        w: 260,
        hand: false,
      },
      {
        lbl: (fields.venueLabel || 'TERMINAL').toUpperCase(),
        val: fields.venueValue || 'Terminal 1',
        x: 128,
        y: 234,
        w: 244,
        hand: true,
      },
      {
        lbl: (fields.rowLabel || 'GATE NUMBER').toUpperCase(),
        val: fields.rowValue || 'A 16',
        x: 416,
        y: 234,
        w: 260,
        hand: true,
      },
    ];

    grid.forEach((box) => {
      ctx.fillStyle = accent;
      ctx.textAlign = 'center';
      ctx.font = '700 13px "Archivo", sans-serif';
      ctx.fillText(box.lbl, box.x + box.w / 2, box.y - 10, box.w);

      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(box.x, box.y + 4, box.w, 34);

      ctx.fillStyle = box.hand ? rgba(ink, 0.78) : ink;
      ctx.font = box.hand ? '500 26px "Caveat", cursive' : '700 20px "Archivo", sans-serif';
      ctx.fillText(box.val, box.x + box.w / 2, box.y + 21, box.w - 16);
    });

    ctx.fillStyle = paper;
    drawFitted(
      ctx,
      (fields.headerTag || titleUpper).toUpperCase(),
      (80 + w - 50) / 2,
      h - 47,
      w - 140,
      36,
      18,
      (s) => `800 ${s}px "Archivo", sans-serif`
    );
  }
}
