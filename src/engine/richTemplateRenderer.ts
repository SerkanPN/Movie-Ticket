import { getTemplateById } from '../data/templates';
import { RichDesignSpec, RichFontMood, TicketDocument, TicketTemplateId } from '../types/ticket';
import {
  buildRichTicketPath,
  colAlpha,
  drawAirmailStripes,
  drawBarcode,
  drawDecoCorners,
  drawFittedText,
  drawMotifIcon,
  drawPerfLine,
  drawRule,
  drawStampBadge,
  drawWrappedFittedTitle,
  hexRgb,
} from './designPrimitives';

export function isRichTemplate(id: TicketTemplateId): boolean {
  return Boolean(getTemplateById(id).designSpec);
}

export function buildRichDesignPath(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  id: TicketTemplateId,
  wearIntensity: number,
  seed: number
) {
  const spec = getTemplateById(id).designSpec;
  if (!spec) return;
  buildRichTicketPath(ctx, w, h, spec.shape, wearIntensity, seed);
}

function getLuminance(hex: string): number {
  const { r, g, b } = hexRgb(hex);
  return r * 0.299 + g * 0.587 + b * 0.114;
}

function getContrastOn(bgHex: string, lightHex: string, darkHex: string): string {
  const bgLum = getLuminance(bgHex);
  const lightLum = getLuminance(lightHex);
  const darkLum = getLuminance(darkHex);
  if (bgLum < 135) {
    return lightLum > 140 ? lightHex : '#F5F1E6';
  }
  return darkLum < 120 ? darkHex : '#1D1B18';
}

function getFontBuilders(mood: RichFontMood) {
  switch (mood) {
    case 'serif':
      return {
        display: (s: number) => `700 ${s}px "Playfair Display", Georgia, serif`,
        sub: (s: number) => `600 ${s}px "Fraunces", Georgia, serif`,
        meta: (s: number) => `600 ${s}px "Plus Jakarta Sans", sans-serif`,
      };
    case 'oswald':
      return {
        display: (s: number) => `700 ${s}px "Oswald", sans-serif`,
        sub: (s: number) => `600 ${s}px "Archivo", sans-serif`,
        meta: (s: number) => `600 ${s}px "IBM Plex Mono", monospace`,
      };
    case 'typewriter':
      return {
        display: (s: number) => `700 ${s}px "Courier Prime", monospace`,
        sub: (s: number) => `700 ${s}px "IBM Plex Mono", monospace`,
        meta: (s: number) => `600 ${s}px "Courier Prime", monospace`,
      };
    case 'script':
      return {
        display: (s: number) => `700 ${s}px "Fraunces", Georgia, serif`,
        sub: (s: number) => `700 ${s}px "Caveat", cursive`,
        meta: (s: number) => `600 ${s}px "Plus Jakarta Sans", sans-serif`,
      };
    case 'archivo':
    default:
      return {
        display: (s: number) => `800 ${s}px "Archivo Black", "Archivo", sans-serif`,
        sub: (s: number) => `700 ${s}px "Archivo", sans-serif`,
        meta: (s: number) => `600 ${s}px "IBM Plex Mono", monospace`,
      };
  }
}

function drawBorderDecoration(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  spec: RichDesignSpec,
  ink: string,
  accent: string,
  band: string
) {
  const pad = 18;
  if (spec.borderStyle === 'stripes') {
    drawAirmailStripes(ctx, 0, 0, w, 14, accent, band);
    drawAirmailStripes(ctx, 0, h - 14, w, 14, accent, band);
    ctx.strokeStyle = colAlpha(ink, 0.72);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(pad, pad + 6, w - pad * 2, h - (pad + 6) * 2);
    return;
  }

  if (spec.borderStyle === 'double') {
    ctx.strokeStyle = colAlpha(ink, 0.8);
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    ctx.strokeStyle = colAlpha(accent, 0.75);
    ctx.lineWidth = 1;
    ctx.strokeRect(pad + 5, pad + 5, w - (pad + 5) * 2, h - (pad + 5) * 2);
    return;
  }

  if (spec.borderStyle === 'deco-corners') {
    ctx.strokeStyle = colAlpha(ink, 0.72);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(pad + 4, pad + 4, w - (pad + 4) * 2, h - (pad + 4) * 2);
    drawDecoCorners(ctx, pad, pad, w - pad * 2, h - pad * 2, accent, 20);
    return;
  }

  if (spec.borderStyle === 'dashed') {
    ctx.save();
    ctx.strokeStyle = colAlpha(ink, 0.72);
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    ctx.restore();
    return;
  }

  if (spec.borderStyle === 'hairline') {
    ctx.strokeStyle = colAlpha(ink, 0.65);
    ctx.lineWidth = 1.3;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  }
}

export function renderRichTemplateDetails(
  ctx: CanvasRenderingContext2D,
  doc: TicketDocument,
  w: number,
  h: number
) {
  const tpl = getTemplateById(doc.templateId);
  const spec = tpl.designSpec;
  if (!spec) return;

  const { fields, style } = doc;
  const ink = style.inkColor;
  const accent = style.accentColor;
  const band = style.bandColor;
  const paper = style.paperColor;
  const isVertical = h > w;
  const fonts = getFontBuilders(spec.fontMood);
  const titleUpper = (fields.title || 'EVENT TITLE').toUpperCase();

  // Travel Luggage Tags (new 8 tags)
  if (spec.layout === 'travel-baggage-classic') {
    renderTravelRichTag(ctx, doc, spec, w, h, isVertical, fonts);
    return;
  }

  // Draw outer frame decoration
  drawBorderDecoration(ctx, w, h, spec, ink, accent, band);

  // Flight / Boarding Passes
  if (
    spec.layout === 'flight-boarding-main' ||
    spec.layout === 'flight-airmail-retro' ||
    spec.layout === 'flight-jet-manifest'
  ) {
    renderFlightRichLayout(ctx, doc, spec, w, h, isVertical, fonts);
    return;
  }

  // Special Events (Baby Shower, Bridal Shower, Bachelorette, Bachelor, Wedding, etc.)
  if (
    spec.layout === 'special-invitation-frame' ||
    spec.layout === 'special-party-pass' ||
    spec.layout === 'special-minimal-foil'
  ) {
    renderSpecialRichLayout(ctx, doc, spec, w, h, isVertical, fonts);
    return;
  }

  // Movie & Concert Tickets
  const pad = spec.borderStyle === 'stripes' ? 28 : 26;

  if (!isVertical) {
    // HORIZONTAL TICKET LAYOUT (with optional perforated stub)
    const hasStub = Boolean(spec.hasPerfStub);
    const stubW = hasStub ? Math.round(w * 0.25) : 0;
    const mainRight = hasStub ? w - stubW : w - pad;
    const mainCenter = (pad + mainRight) / 2;

    if (hasStub) {
      drawPerfLine(ctx, mainRight, 14, mainRight, h - 14, colAlpha(ink, 0.72));
    }

    // Header band or rule
    const topBandH = spec.borderStyle === 'band-header' ? 54 : 44;
    if (spec.borderStyle === 'band-header') {
      ctx.fillStyle = band;
      ctx.fillRect(pad, pad, mainRight - pad - 4, topBandH);
      const bandTextCol = getContrastOn(band, paper, ink);
      ctx.fillStyle = bandTextCol;
      drawFittedText(
        ctx,
        (fields.headerTag || 'SPECIAL PRESENTATION').toUpperCase(),
        mainCenter,
        pad + topBandH * 0.48,
        mainRight - pad - 56,
        17,
        10,
        fonts.sub
      );
    } else {
      ctx.fillStyle = accent;
      drawFittedText(
        ctx,
        (fields.headerTag || 'ADMIT ONE').toUpperCase(),
        mainCenter - 16,
        pad + 18,
        mainRight - pad - 60,
        14,
        10,
        fonts.meta
      );
      drawRule(ctx, pad + 6, pad + 34, mainRight - 8, pad + 34, colAlpha(ink, 0.7), 1.4);
    }

    // Motif badge top-left or top-right inside main area
    drawMotifIcon(
      ctx,
      spec.motif,
      mainRight - 30,
      pad + 22,
      15,
      spec.borderStyle === 'band-header' ? getContrastOn(band, paper, ink) : ink,
      accent
    );

    // Presenter line
    ctx.fillStyle = colAlpha(ink, 0.85);
    drawFittedText(
      ctx,
      fields.presenter || '',
      mainCenter,
      pad + topBandH + 18,
      mainRight - pad - 20,
      13,
      9,
      fonts.sub
    );

    // Main Headline
    ctx.fillStyle = ink;
    drawWrappedFittedTitle(
      ctx,
      titleUpper,
      mainCenter,
      h * 0.48,
      mainRight - pad - 24,
      h * 0.28,
      fonts.display,
      44,
      20,
      1.06
    );

    // Date & Time row
    const infoY = h * 0.72;
    drawRule(ctx, pad + 8, infoY - 22, mainRight - 8, infoY - 22, colAlpha(ink, 0.55), 1.2);
    ctx.fillStyle = ink;
    drawFittedText(
      ctx,
      `${fields.dayOfWeek.toUpperCase()} · ${fields.day} ${fields.month.toUpperCase()} ${fields.year} · ${fields.time}`,
      mainCenter,
      infoY,
      mainRight - pad - 20,
      15,
      10,
      fonts.sub
    );

    // Bottom seat/venue strip
    const botY = h - pad - 24;
    drawRule(ctx, pad + 8, botY - 18, mainRight - 8, botY - 18, colAlpha(ink, 0.45), 1);
    ctx.fillStyle = accent;
    drawFittedText(
      ctx,
      `${fields.venueLabel}: ${fields.venueValue}   |   ${fields.rowLabel}: ${fields.rowValue}   |   ${fields.seatLabel}: ${fields.seatValue}`,
      mainCenter - 40,
      botY,
      mainRight - pad - 110,
      13,
      9,
      fonts.meta
    );

    ctx.fillStyle = ink;
    drawFittedText(ctx, fields.price || '', mainRight - 14, botY, 78, 17, 11, fonts.display, 'right');

    // Footer micro-note
    ctx.fillStyle = colAlpha(ink, 0.7);
    drawFittedText(ctx, fields.footerNote || '', mainCenter, h - pad - 4, mainRight - pad - 24, 10, 8, fonts.meta);

    // Right Perforated Stub
    if (hasStub) {
      const stubCx = mainRight + (w - pad - mainRight) / 2;
      ctx.fillStyle = accent;
      drawFittedText(ctx, (fields.ticketType || 'ADMIT ONE').toUpperCase(), stubCx, pad + 24, stubW - 30, 12, 9, fonts.meta);
      drawRule(ctx, mainRight + 10, pad + 40, w - pad - 6, pad + 40, colAlpha(ink, 0.5), 1);

      ctx.fillStyle = ink;
      drawFittedText(ctx, `${fields.day} ${fields.month.slice(0, 3).toUpperCase()}`, stubCx, h * 0.34, stubW - 28, 19, 12, fonts.display);
      drawFittedText(ctx, fields.time, stubCx, h * 0.44, stubW - 28, 13, 9, fonts.meta);

      if (spec.hasBarcode) {
        drawBarcode(ctx, mainRight + 18, h * 0.52, stubW - pad - 24, 48, ink, doc.templateId + fields.serial);
      } else {
        drawStampBadge(ctx, stubCx, h * 0.6, fields.stampCode || 'VIP', accent, -6);
      }

      ctx.fillStyle = colAlpha(ink, 0.85);
      drawFittedText(ctx, fields.serial || '', stubCx, h - pad - 26, stubW - 28, 11, 8, fonts.meta);
      ctx.fillStyle = accent;
      drawFittedText(ctx, fields.price || '', stubCx, h - pad - 8, stubW - 28, 15, 10, fonts.display);
    } else if (spec.hasStamp) {
      drawStampBadge(ctx, mainRight - 58, h * 0.72, fields.stampCode || 'VIP', accent, -7);
    }
  } else {
    // VERTICAL TICKET LAYOUT (upright!)
    const hasBottomStub = Boolean(spec.hasPerfStub || spec.hasBarcode);
    const stubTop = hasBottomStub ? h * 0.75 : h - pad;
    const bodyBot = stubTop - 10;

    if (spec.hasEyelet) {
      ctx.save();
      ctx.fillStyle = band;
      ctx.beginPath();
      ctx.arc(w / 2, 34, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111114';
      ctx.beginPath();
      ctx.arc(w / 2, 34, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const topOffset = spec.hasEyelet ? 56 : pad;
    if (spec.borderStyle === 'band-header') {
      ctx.fillStyle = band;
      ctx.fillRect(pad, topOffset, w - pad * 2, 54);
      ctx.fillStyle = getContrastOn(band, paper, ink);
      drawFittedText(
        ctx,
        (fields.headerTag || 'ADMIT ONE').toUpperCase(),
        w / 2,
        topOffset + 27,
        w - pad * 2 - 20,
        16,
        10,
        fonts.sub
      );
    } else {
      ctx.fillStyle = accent;
      drawFittedText(
        ctx,
        (fields.headerTag || 'ADMIT ONE').toUpperCase(),
        w / 2,
        topOffset + 16,
        w - pad * 2 - 16,
        14,
        10,
        fonts.meta
      );
      drawRule(ctx, pad + 10, topOffset + 34, w - pad - 10, topOffset + 34, colAlpha(ink, 0.7), 1.4);
    }

    // Motif emblem
    drawMotifIcon(ctx, spec.motif, w / 2, topOffset + 84, 22, ink, accent);

    // Presenter
    ctx.fillStyle = colAlpha(ink, 0.85);
    drawFittedText(ctx, fields.presenter || '', w / 2, topOffset + 124, w - pad * 2 - 18, 12, 9, fonts.sub);

    // Title
    const titleAreaTop = topOffset + 140;
    const titleAreaH = Math.max(120, bodyBot - titleAreaTop - 135);
    ctx.fillStyle = ink;
    drawWrappedFittedTitle(
      ctx,
      titleUpper,
      w / 2,
      titleAreaTop + titleAreaH / 2,
      w - pad * 2 - 20,
      titleAreaH,
      fonts.display,
      40,
      20,
      1.08
    );

    // Date & Time
    const midY = bodyBot - 110;
    drawRule(ctx, pad + 10, midY - 18, w - pad - 10, midY - 18, colAlpha(ink, 0.6), 1.2);
    ctx.fillStyle = ink;
    drawFittedText(
      ctx,
      `${fields.dayOfWeek.toUpperCase()} · ${fields.day} ${fields.month.toUpperCase()} ${fields.year}`,
      w / 2,
      midY,
      w - pad * 2 - 20,
      14,
      10,
      fonts.sub
    );
    ctx.fillStyle = accent;
    drawFittedText(ctx, fields.doorsNote || fields.time, w / 2, midY + 22, w - pad * 2 - 20, 13, 9, fonts.meta);

    // 3-column Seat/Venue Grid
    const gridY = bodyBot - 52;
    drawRule(ctx, pad + 10, gridY - 18, w - pad - 10, gridY - 18, colAlpha(ink, 0.45), 1);
    const cols = [
      { l: fields.venueLabel, v: fields.venueValue, x: pad + (w - pad * 2) * 0.18 },
      { l: fields.rowLabel, v: fields.rowValue, x: w / 2 },
      { l: fields.seatLabel, v: fields.seatValue, x: pad + (w - pad * 2) * 0.82 },
    ];
    cols.forEach((c) => {
      ctx.fillStyle = colAlpha(ink, 0.72);
      drawFittedText(ctx, (c.l || '').toUpperCase(), c.x, gridY, 85, 10, 8, fonts.meta);
      ctx.fillStyle = ink;
      drawFittedText(ctx, (c.v || '').toUpperCase(), c.x, gridY + 20, 85, 18, 11, fonts.display);
    });

    if (hasBottomStub) {
      drawPerfLine(ctx, 14, stubTop, w - 14, stubTop, colAlpha(ink, 0.72));
      const stubMidY = stubTop + (h - pad - stubTop) / 2;
      if (spec.hasBarcode) {
        drawBarcode(ctx, pad + 18, stubTop + 18, w - pad * 2 - 36, 44, ink, doc.templateId + fields.serial);
        ctx.fillStyle = colAlpha(ink, 0.82);
        drawFittedText(ctx, fields.serial || '', w / 2, h - pad - 24, w - pad * 2 - 20, 11, 8, fonts.meta);
        ctx.fillStyle = accent;
        drawFittedText(ctx, `${fields.ticketType} · ${fields.price}`, w / 2, h - pad - 6, w - pad * 2 - 20, 13, 9, fonts.sub);
      } else {
        drawStampBadge(ctx, w * 0.3, stubMidY, fields.stampCode || 'VIP', accent, -6);
        ctx.fillStyle = ink;
        drawFittedText(ctx, fields.price || '', w * 0.72, stubMidY - 10, 120, 22, 13, fonts.display);
        ctx.fillStyle = colAlpha(ink, 0.75);
        drawFittedText(ctx, fields.serial || '', w * 0.72, stubMidY + 14, 120, 11, 8, fonts.meta);
      }
    } else if (spec.hasStamp) {
      drawStampBadge(ctx, w - pad - 48, midY - 40, fields.stampCode || 'VIP', accent, -9);
    }
  }
}

function renderFlightRichLayout(
  ctx: CanvasRenderingContext2D,
  doc: TicketDocument,
  spec: RichDesignSpec,
  w: number,
  h: number,
  isVertical: boolean,
  fonts: ReturnType<typeof getFontBuilders>
) {
  const { fields, style } = doc;
  const ink = style.inkColor;
  const accent = style.accentColor;
  const band = style.bandColor;
  const paper = style.paperColor;
  const pad = spec.borderStyle === 'stripes' ? 26 : 24;

  if (!isVertical) {
    // HORIZONTAL BOARDING PASS WITH TEAR-OFF RIGHT COUPON
    const stubX = w * 0.71;
    drawPerfLine(ctx, stubX, 14, stubX, h - 14, colAlpha(ink, 0.72));

    // Top airline header bar
    const barH = 48;
    ctx.fillStyle = accent;
    ctx.fillRect(pad, pad, w - pad * 2, barH);
    const barCol = getContrastOn(accent, paper, ink);

    ctx.fillStyle = barCol;
    drawFittedText(
      ctx,
      (fields.presenter || 'AIRLINE BOARDING PASS').toUpperCase(),
      pad + 14,
      pad + barH / 2,
      stubX - pad - 54,
      14,
      9,
      fonts.sub,
      'left'
    );
    drawMotifIcon(ctx, spec.motif, stubX - 24, pad + barH / 2, 13, barCol, barCol);
    drawFittedText(
      ctx,
      (fields.subTag || 'BOARDING').toUpperCase(),
      stubX + (w - pad - stubX) / 2,
      pad + barH / 2,
      w - pad - stubX - 16,
      13,
      9,
      fonts.meta
    );

    // Main route display (e.g. JFK -> LHR)
    const mainCx = (pad + stubX) / 2;
    ctx.fillStyle = colAlpha(ink, 0.72);
    drawFittedText(ctx, (fields.headerTag || 'BOARDING PASS').toUpperCase(), mainCx, pad + barH + 22, stubX - pad - 24, 12, 9, fonts.meta);

    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.title || 'JFK → LHR').toUpperCase(), mainCx, h * 0.44, stubX - pad - 30, 48, 22, fonts.display);

    // Flight / Gate / Seat tabular boxes
    const rowY = h * 0.67;
    drawRule(ctx, pad + 8, rowY - 24, stubX - 12, rowY - 24, colAlpha(ink, 0.45), 1.2);
    const cells = [
      { l: fields.rowLabel || 'FLIGHT', v: fields.rowValue || 'PA-102', x: pad + 14 },
      { l: fields.venueLabel || 'GATE', v: fields.venueValue || '14', x: pad + (stubX - pad) * 0.34 },
      { l: 'DATE', v: `${fields.day} ${fields.month.slice(0, 3).toUpperCase()}`, x: pad + (stubX - pad) * 0.6 },
      { l: fields.seatLabel || 'SEAT', v: fields.seatValue || '04A', x: pad + (stubX - pad) * 0.84 },
    ];
    cells.forEach((c) => {
      ctx.fillStyle = colAlpha(ink, 0.68);
      drawFittedText(ctx, c.l.toUpperCase(), c.x, rowY - 6, 95, 10, 8, fonts.meta, 'left');
      ctx.fillStyle = ink;
      drawFittedText(ctx, c.v.toUpperCase(), c.x, rowY + 14, 95, 19, 11, fonts.display, 'left');
    });

    // Bottom footer & boarding time
    const botY = h - pad - 18;
    drawRule(ctx, pad + 8, botY - 18, stubX - 12, botY - 18, colAlpha(ink, 0.35), 1);
    ctx.fillStyle = accent;
    drawFittedText(ctx, `${fields.time} · ${fields.doorsNote}`, pad + 14, botY, stubX - pad - 24, 12, 9, fonts.meta, 'left');
    ctx.fillStyle = colAlpha(ink, 0.65);
    drawFittedText(ctx, fields.footerNote, stubX - 14, botY, 220, 10, 8, fonts.meta, 'right');

    // Right Boarding Stub
    const rightCx = stubX + (w - pad - stubX) / 2;
    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.title || 'JFK → LHR').toUpperCase(), rightCx, pad + barH + 28, w - pad - stubX - 20, 20, 12, fonts.display);
    ctx.fillStyle = accent;
    drawFittedText(ctx, `${fields.rowLabel}: ${fields.rowValue}`, rightCx, h * 0.41, w - pad - stubX - 20, 13, 9, fonts.meta);
    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.seatLabel} ${fields.seatValue}`, rightCx, h * 0.51, w - pad - stubX - 20, 22, 13, fonts.display);
    drawFittedText(ctx, `${fields.venueLabel} ${fields.venueValue} · ${fields.time}`, rightCx, h * 0.61, w - pad - stubX - 20, 11, 8, fonts.meta);

    if (spec.hasBarcode) {
      drawBarcode(ctx, stubX + 16, h * 0.68, w - pad - stubX - 28, 42, ink, doc.templateId + fields.serial);
    } else {
      drawStampBadge(ctx, rightCx, h * 0.75, fields.stampCode || 'OK', accent, -6);
    }
    ctx.fillStyle = colAlpha(ink, 0.72);
    drawFittedText(ctx, fields.serial, rightCx, h - pad - 10, w - pad - stubX - 20, 10, 8, fonts.meta);
  } else {
    // VERTICAL BOARDING PASS WITH BOTTOM TEAR-OFF COUPON
    const stubY = h * 0.72;
    drawPerfLine(ctx, 14, stubY, w - 14, stubY, colAlpha(ink, 0.72));

    const barH = 54;
    ctx.fillStyle = accent;
    ctx.fillRect(pad, pad, w - pad * 2, barH);
    const barCol = getContrastOn(accent, paper, ink);
    ctx.fillStyle = barCol;
    drawFittedText(ctx, (fields.presenter || 'AIRLINES').toUpperCase(), w / 2 - 16, pad + barH / 2, w - pad * 2 - 58, 13, 9, fonts.sub);
    drawMotifIcon(ctx, spec.motif, w - pad - 24, pad + barH / 2, 13, barCol, barCol);

    ctx.fillStyle = accent;
    drawFittedText(ctx, (fields.headerTag || 'BOARDING PASS').toUpperCase(), w / 2, pad + barH + 26, w - pad * 2 - 20, 12, 9, fonts.meta);

    ctx.fillStyle = ink;
    drawWrappedFittedTitle(ctx, (fields.title || 'JFK → LHR').toUpperCase(), w / 2, h * 0.31, w - pad * 2 - 24, 95, fonts.display, 42, 20);

    // 2x2 Grid for Flight, Gate, Date, Seat
    const gTop = h * 0.44;
    drawRule(ctx, pad + 10, gTop - 16, w - pad - 10, gTop - 16, colAlpha(ink, 0.5), 1.2);
    const grid = [
      { l: fields.rowLabel || 'FLIGHT', v: fields.rowValue, x: pad + (w - pad * 2) * 0.25, y: gTop + 14 },
      { l: fields.venueLabel || 'GATE', v: fields.venueValue, x: pad + (w - pad * 2) * 0.75, y: gTop + 14 },
      { l: 'DATE', v: `${fields.day} ${fields.month.slice(0, 3).toUpperCase()} ${fields.year}`, x: pad + (w - pad * 2) * 0.25, y: gTop + 74 },
      { l: fields.seatLabel || 'SEAT', v: fields.seatValue, x: pad + (w - pad * 2) * 0.75, y: gTop + 74 },
    ];
    grid.forEach((cell) => {
      ctx.fillStyle = colAlpha(ink, 0.68);
      drawFittedText(ctx, cell.l.toUpperCase(), cell.x, cell.y - 12, 130, 10, 8, fonts.meta);
      ctx.fillStyle = ink;
      drawFittedText(ctx, cell.v.toUpperCase(), cell.x, cell.y + 12, 130, 20, 12, fonts.display);
    });

    ctx.fillStyle = accent;
    drawFittedText(ctx, `${fields.time} · ${fields.doorsNote}`, w / 2, stubY - 40, w - pad * 2 - 20, 13, 9, fonts.meta);
    ctx.fillStyle = colAlpha(ink, 0.7);
    drawFittedText(ctx, fields.footerNote, w / 2, stubY - 18, w - pad * 2 - 20, 10, 8, fonts.meta);

    // Bottom Coupon
    drawBarcode(ctx, pad + 20, stubY + 20, w - pad * 2 - 40, 48, ink, doc.templateId + fields.serial);
    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.title} · ${fields.seatLabel} ${fields.seatValue}`, w / 2, stubY + 90, w - pad * 2 - 20, 15, 10, fonts.display);
    ctx.fillStyle = colAlpha(ink, 0.75);
    drawFittedText(ctx, fields.serial, w / 2, h - pad - 10, w - pad * 2 - 20, 11, 8, fonts.meta);
  }
}

function renderSpecialRichLayout(
  ctx: CanvasRenderingContext2D,
  doc: TicketDocument,
  spec: RichDesignSpec,
  w: number,
  h: number,
  isVertical: boolean,
  fonts: ReturnType<typeof getFontBuilders>
) {
  const { fields, style } = doc;
  const ink = style.inkColor;
  const accent = style.accentColor;
  const band = style.bandColor;
  const pad = 28;

  if (!isVertical) {
    const hasStub = Boolean(spec.hasPerfStub);
    const stubX = hasStub ? w * 0.74 : w - pad;
    const cx = (pad + stubX) / 2;

    if (hasStub) {
      drawPerfLine(ctx, stubX, 16, stubX, h - 16, colAlpha(ink, 0.65));
    }

    // Celebratory header & icon
    drawMotifIcon(ctx, spec.motif, pad + 34, h * 0.24, 18, ink, accent);
    ctx.fillStyle = accent;
    drawFittedText(ctx, (fields.headerTag || 'CELEBRATION').toUpperCase(), cx + 10, pad + 26, stubX - pad - 80, 15, 10, fonts.meta);
    drawRule(ctx, pad + 68, pad + 44, stubX - 24, pad + 44, colAlpha(accent, 0.6), 1.2);

    ctx.fillStyle = colAlpha(ink, 0.82);
    drawFittedText(ctx, fields.presenter, cx, pad + 66, stubX - pad - 30, 13, 9, fonts.sub);

    ctx.fillStyle = ink;
    drawWrappedFittedTitle(ctx, (fields.title || 'SPECIAL EVENT').toUpperCase(), cx, h * 0.49, stubX - pad - 30, h * 0.28, fonts.display, 40, 20);

    const metaY = h * 0.74;
    drawRule(ctx, pad + 18, metaY - 22, stubX - 18, metaY - 22, colAlpha(ink, 0.45), 1.1);
    ctx.fillStyle = ink;
    drawFittedText(
      ctx,
      `${fields.dayOfWeek.toUpperCase()} · ${fields.day} ${fields.month.toUpperCase()} ${fields.year} · ${fields.time}`,
      cx,
      metaY,
      stubX - pad - 24,
      14,
      10,
      fonts.sub
    );

    ctx.fillStyle = accent;
    drawFittedText(ctx, fields.doorsNote, cx, metaY + 22, stubX - pad - 24, 12, 9, fonts.meta);
    ctx.fillStyle = colAlpha(ink, 0.72);
    drawFittedText(ctx, fields.footerNote, cx, h - pad - 10, stubX - pad - 24, 10, 8, fonts.meta);

    if (hasStub) {
      const sCx = stubX + (w - pad - stubX) / 2;
      ctx.fillStyle = band;
      ctx.fillRect(stubX + 10, pad + 10, w - pad - stubX - 20, 34);
      ctx.fillStyle = getContrastOn(band, style.paperColor, ink);
      drawFittedText(ctx, (fields.ticketType || 'VIP').toUpperCase(), sCx, pad + 27, w - pad - stubX - 28, 12, 9, fonts.meta);

      drawMotifIcon(ctx, spec.motif, sCx, h * 0.42, 22, ink, accent);

      ctx.fillStyle = ink;
      drawFittedText(ctx, `${fields.venueLabel}: ${fields.venueValue}`, sCx, h * 0.64, w - pad - stubX - 24, 12, 9, fonts.sub);
      drawFittedText(ctx, `${fields.seatLabel}: ${fields.seatValue}`, sCx, h * 0.74, w - pad - stubX - 24, 14, 10, fonts.display);
      ctx.fillStyle = colAlpha(ink, 0.7);
      drawFittedText(ctx, fields.serial, sCx, h - pad - 12, w - pad - stubX - 24, 10, 8, fonts.meta);
    }
  } else {
    // VERTICAL INVITATION / PARTY PASS
    const hasStub = Boolean(spec.hasPerfStub || spec.hasBarcode);
    const bodyBot = hasStub ? h * 0.76 : h - pad;

    if (spec.hasEyelet) {
      ctx.fillStyle = '#111114';
      ctx.beginPath();
      ctx.arc(w / 2, 34, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    const topY = spec.hasEyelet ? 58 : pad + 8;
    ctx.fillStyle = accent;
    drawFittedText(ctx, (fields.headerTag || 'INVITATION').toUpperCase(), w / 2, topY + 12, w - pad * 2 - 20, 14, 10, fonts.meta);
    drawRule(ctx, pad + 16, topY + 30, w - pad - 16, topY + 30, colAlpha(accent, 0.65), 1.2);

    drawMotifIcon(ctx, spec.motif, w / 2, topY + 76, 26, ink, accent);

    ctx.fillStyle = colAlpha(ink, 0.82);
    drawFittedText(ctx, fields.presenter, w / 2, topY + 122, w - pad * 2 - 20, 12, 9, fonts.sub);

    const titleTop = topY + 140;
    const titleH = Math.max(115, bodyBot - titleTop - 130);
    ctx.fillStyle = ink;
    drawWrappedFittedTitle(ctx, (fields.title || 'CELEBRATION').toUpperCase(), w / 2, titleTop + titleH / 2, w - pad * 2 - 22, titleH, fonts.display, 38, 19);

    const infoY = bodyBot - 102;
    drawRule(ctx, pad + 16, infoY - 20, w - pad - 16, infoY - 20, colAlpha(ink, 0.45), 1.1);
    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.dayOfWeek.toUpperCase()} · ${fields.day} ${fields.month.toUpperCase()} ${fields.year}`, w / 2, infoY, w - pad * 2 - 20, 14, 10, fonts.sub);
    ctx.fillStyle = accent;
    drawFittedText(ctx, `${fields.time} · ${fields.doorsNote}`, w / 2, infoY + 22, w - pad * 2 - 20, 12, 9, fonts.meta);

    const gridY = bodyBot - 44;
    const cols = [
      { l: fields.venueLabel, v: fields.venueValue, x: pad + (w - pad * 2) * 0.2 },
      { l: fields.rowLabel, v: fields.rowValue, x: w / 2 },
      { l: fields.seatLabel, v: fields.seatValue, x: pad + (w - pad * 2) * 0.8 },
    ];
    cols.forEach((c) => {
      ctx.fillStyle = colAlpha(ink, 0.68);
      drawFittedText(ctx, (c.l || '').toUpperCase(), c.x, gridY - 6, 86, 10, 8, fonts.meta);
      ctx.fillStyle = ink;
      drawFittedText(ctx, (c.v || '').toUpperCase(), c.x, gridY + 14, 86, 15, 10, fonts.display);
    });

    if (hasStub) {
      drawPerfLine(ctx, 14, bodyBot + 4, w - 14, bodyBot + 4, colAlpha(ink, 0.65));
      if (spec.hasBarcode) {
        drawBarcode(ctx, pad + 18, bodyBot + 20, w - pad * 2 - 36, 44, ink, doc.templateId + fields.serial);
      } else {
        drawStampBadge(ctx, w / 2, bodyBot + 44, fields.stampCode || 'VIP', accent, -4);
      }
      ctx.fillStyle = colAlpha(ink, 0.72);
      drawFittedText(ctx, fields.footerNote, w / 2, h - pad - 6, w - pad * 2 - 16, 10, 8, fonts.meta);
    } else {
      ctx.fillStyle = colAlpha(ink, 0.72);
      drawFittedText(ctx, fields.footerNote, w / 2, h - pad - 6, w - pad * 2 - 16, 10, 8, fonts.meta);
    }
  }
}

function renderTravelRichTag(
  ctx: CanvasRenderingContext2D,
  doc: TicketDocument,
  spec: RichDesignSpec,
  w: number,
  h: number,
  isVertical: boolean,
  fonts: ReturnType<typeof getFontBuilders>
) {
  const { fields, style } = doc;
  const ink = style.inkColor;
  const accent = style.accentColor;
  const band = style.bandColor;

  if (!isVertical) {
    // Reinforced eyelet ring on left
    ctx.save();
    ctx.strokeStyle = colAlpha(accent, 0.85);
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(42, h / 2, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const leftX = 92;
    const rightPad = 24;
    drawRule(ctx, 78, 22, 78, h - 22, colAlpha(ink, 0.45), 1.5);

    ctx.fillStyle = band;
    ctx.fillRect(leftX, 22, w - leftX - rightPad, 40);
    ctx.fillStyle = getContrastOn(band, style.paperColor, ink);
    drawFittedText(ctx, (fields.presenter || 'AIRWAYS').toUpperCase(), leftX + 12, 42, w - leftX - rightPad - 80, 14, 9, fonts.sub, 'left');
    drawMotifIcon(ctx, spec.motif, w - rightPad - 22, 42, 12, getContrastOn(band, style.paperColor, ink), accent);

    ctx.fillStyle = accent;
    drawFittedText(ctx, (fields.title || 'CDG').toUpperCase(), leftX + 12, h * 0.42, 210, 58, 28, fonts.display, 'left');

    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.headerTag || 'DESTINATION').toUpperCase(), leftX + 12, h * 0.62, w - leftX - rightPad - 170, 22, 12, fonts.sub, 'left');

    drawRule(ctx, leftX, h * 0.73, w - rightPad, h * 0.73, colAlpha(ink, 0.45), 1.2);
    ctx.fillStyle = ink;
    drawFittedText(
      ctx,
      `${fields.seatLabel}: ${fields.seatValue}  ·  ${fields.venueLabel}: ${fields.venueValue}  ·  ${fields.rowLabel}: ${fields.rowValue}`,
      leftX + 12,
      h * 0.83,
      w - leftX - rightPad - 20,
      13,
      9,
      fonts.meta,
      'left'
    );
    ctx.fillStyle = colAlpha(ink, 0.7);
    drawFittedText(ctx, fields.footerNote, leftX + 12, h - 24, w - leftX - rightPad - 20, 10, 8, fonts.meta, 'left');

    if (spec.hasStamp) {
      drawStampBadge(ctx, w - 95, h * 0.48, fields.stampCode || 'INTL', accent, -9);
    } else if (spec.hasBarcode) {
      drawBarcode(ctx, w - 165, h * 0.42, 130, 42, ink, doc.templateId + fields.serial);
    }
  } else {
    // Reinforced eyelet ring on top
    ctx.save();
    ctx.strokeStyle = colAlpha(accent, 0.85);
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w / 2, 42, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const pad = 26;
    drawRule(ctx, pad, 80, w - pad, 80, colAlpha(ink, 0.45), 1.5);

    ctx.fillStyle = band;
    ctx.fillRect(pad, 92, w - pad * 2, 40);
    ctx.fillStyle = getContrastOn(band, style.paperColor, ink);
    drawFittedText(ctx, (fields.presenter || 'AIRWAYS').toUpperCase(), w / 2, 112, w - pad * 2 - 20, 13, 9, fonts.sub);

    ctx.fillStyle = accent;
    drawFittedText(ctx, (fields.title || 'CDG').toUpperCase(), w / 2, 210, w - pad * 2 - 24, 72, 34, fonts.display);

    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.headerTag || 'DESTINATION').toUpperCase(), w / 2, 280, w - pad * 2 - 20, 22, 12, fonts.sub);
    ctx.fillStyle = colAlpha(ink, 0.78);
    drawFittedText(ctx, `${fields.day} ${fields.month.toUpperCase()} ${fields.year} · ${fields.time}`, w / 2, 314, w - pad * 2 - 20, 13, 9, fonts.meta);

    drawRule(ctx, pad, 344, w - pad, 344, colAlpha(ink, 0.45), 1.2);

    const rows = [
      { l: fields.seatLabel, v: fields.seatValue, y: 382 },
      { l: fields.venueLabel, v: fields.venueValue, y: 440 },
      { l: fields.rowLabel, v: fields.rowValue, y: 498 },
    ];
    rows.forEach((r) => {
      ctx.fillStyle = colAlpha(ink, 0.68);
      drawFittedText(ctx, (r.l || '').toUpperCase(), pad + 10, r.y, 130, 12, 9, fonts.meta, 'left');
      ctx.fillStyle = ink;
      drawFittedText(ctx, (r.v || '').toUpperCase(), w - pad - 10, r.y, 180, 18, 11, fonts.display, 'right');
      drawRule(ctx, pad, r.y + 24, w - pad, r.y + 24, colAlpha(ink, 0.25), 1);
    });

    if (spec.hasBarcode) {
      drawBarcode(ctx, pad + 20, 542, w - pad * 2 - 40, 46, ink, doc.templateId + fields.serial);
    } else {
      drawStampBadge(ctx, w / 2, 566, fields.stampCode || 'TAG', accent, -6);
    }

    ctx.fillStyle = colAlpha(ink, 0.72);
    drawFittedText(ctx, fields.footerNote, w / 2, h - 30, w - pad * 2 - 16, 10, 8, fonts.meta);
  }
}
