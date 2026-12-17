import { getTemplateById } from '../data/templates';
import { RichDesignSpec, RichFontMood, TicketDocument, TicketTemplateId } from '../types/ticket';
import {
  buildRichTicketPath,
  colAlpha,
  drawAirmailStripes,
  drawBarcode,
  drawDecoCorners,
  drawDistressedBannerBlock,
  drawFittedText,
  drawFivePointStar,
  drawFlankedHeading,
  drawGuillocheBorder,
  drawHeavyDottedPerf,
  drawMotifIcon,
  drawPaperFoldPatina,
  drawPerfLine,
  drawRule,
  drawStampBadge,
  drawStarDivider,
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
        meta: (s: number) => `600 ${s}px "IBM Plex Mono", monospace`,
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
  const pad = 16;
  if (spec.borderStyle === 'stripes') {
    drawAirmailStripes(ctx, 0, 0, w, 13, accent, band);
    drawAirmailStripes(ctx, 0, h - 13, w, 13, accent, band);
    ctx.strokeStyle = colAlpha(ink, 0.78);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(pad, pad + 6, w - pad * 2, h - (pad + 6) * 2);
    return;
  }

  if (spec.borderStyle === 'double') {
    ctx.strokeStyle = colAlpha(ink, 0.85);
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    ctx.strokeStyle = colAlpha(ink, 0.45);
    ctx.lineWidth = 1;
    ctx.strokeRect(pad + 5, pad + 5, w - (pad + 5) * 2, h - (pad + 5) * 2);
    return;
  }

  if (spec.borderStyle === 'deco-corners') {
    ctx.strokeStyle = colAlpha(ink, 0.78);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(pad + 4, pad + 4, w - (pad + 4) * 2, h - (pad + 4) * 2);
    drawDecoCorners(ctx, pad, pad, w - pad * 2, h - pad * 2, accent, 20);
    return;
  }

  if (spec.borderStyle === 'dashed') {
    ctx.save();
    ctx.strokeStyle = colAlpha(ink, 0.75);
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    ctx.restore();
    return;
  }

  if (spec.borderStyle === 'hairline') {
    ctx.strokeStyle = colAlpha(ink, 0.72);
    ctx.lineWidth = 1.4;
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
  const isVertical = h > w;
  const fonts = getFontBuilders(spec.fontMood);

  // Travel Luggage Tags
  if (spec.layout === 'travel-baggage-classic') {
    renderTravelRichTag(ctx, doc, spec, w, h, isVertical, fonts);
    return;
  }

  // Flight / Boarding Passes
  if (
    spec.layout === 'flight-boarding-main' ||
    spec.layout === 'flight-airmail-retro' ||
    spec.layout === 'flight-jet-manifest'
  ) {
    drawBorderDecoration(ctx, w, h, spec, ink, accent, band);
    renderFlightRichLayout(ctx, doc, spec, w, h, isVertical, fonts);
    return;
  }

  // Special Events
  if (
    spec.layout === 'special-invitation-frame' ||
    spec.layout === 'special-party-pass' ||
    spec.layout === 'special-minimal-foil'
  ) {
    drawBorderDecoration(ctx, w, h, spec, ink, accent, band);
    renderSpecialRichLayout(ctx, doc, spec, w, h, isVertical, fonts);
    return;
  }

  // Subtle paper fold patina for vintage cinema & concert character
  drawPaperFoldPatina(ctx, w, h, ink, style.wearIntensity);

  // Authentic Movie & Concert Multi-Compartment Letterpress Architectures
  switch (spec.layout) {
    case 'cinema-inverted-kraft':
      renderInvertedKraftCinema(ctx, doc, spec, w, h, isVertical, fonts);
      return;
    case 'cinema-four-notch-slab':
      renderFourNotchSlab(ctx, doc, spec, w, h, isVertical, fonts);
      return;
    case 'cinema-palace-guilloche':
      renderPalaceGuilloche(ctx, doc, spec, w, h, isVertical, fonts);
      return;
    case 'cinema-victorian-showcase':
    case 'cinema-editorial':
      renderVictorianShowcase(ctx, doc, spec, w, h, isVertical, fonts);
      return;
    case 'concert-fair-star':
      renderFairStarStub(ctx, doc, spec, w, h, isVertical, fonts);
      return;
    case 'concert-metro-chamfer':
      renderMetroChamfer(ctx, doc, spec, w, h, isVertical, fonts);
      return;
    case 'concert-backstage-laminate':
    case 'concert-backstage':
      renderBackstageLaminate(ctx, doc, spec, w, h, isVertical, fonts);
      return;
    case 'concert-jazz-deco':
      renderJazzMarquee(ctx, doc, spec, w, h, isVertical, fonts);
      return;
    case 'cinema-marquee':
    case 'cinema-dual-stub':
    case 'concert-rock-grid':
    case 'concert-vinyl-stub':
    case 'concert-festival-pass':
    default:
      renderConcertRockGrid(ctx, doc, spec, w, h, isVertical, fonts);
      return;
  }
}

// 1. INVERTED DARK BANNER MULTI-COMPARTMENT KRAFT (Reference: Vintage_Cinema_Ticket_Poster_9dd51ba1.png)
function renderInvertedKraftCinema(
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
  const titleUpper = (fields.title || 'FILM TITLE').toUpperCase();
  const blockBg = getLuminance(band) < 120 ? band : ink;
  const blockText = getContrastOn(blockBg, paper, ink);

  if (!isVertical) {
    const stubX = w * 0.785;
    const mL = 26;
    const mR = stubX - 18;
    const mW = mR - mL;
    const mCx = (mL + mR) / 2;

    // Outer & inner frames around main compartment and right stub (inset 22px to clear corner notches cleanly)
    ctx.strokeStyle = colAlpha(ink, 0.85);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(22, 20, mR - 22, h - 40);
    ctx.strokeRect(stubX + 12, 20, w - stubX - 34, h - 40);

    // Heavy dotted perforation divider
    drawHeavyDottedPerf(ctx, stubX, 18, stubX, h - 18, colAlpha(ink, 0.82), 2.1, 11);

    // Top flanked heading & presenter
    drawFlankedHeading(ctx, fields.headerTag || 'FEATURE SCREENING', mL + 10, mR - 10, 32, ink, fonts.meta, 14, 9);
    ctx.fillStyle = colAlpha(ink, 0.88);
    drawFittedText(ctx, (fields.presenter || 'BOX OFFICE ASSOCIATION').toUpperCase(), mCx, 52, mW - 20, 11, 8, fonts.meta);

    // Distressed dark banner rectangle with paper-colored cutout title
    const banY = 66;
    const banH = 66;
    drawDistressedBannerBlock(ctx, mL + 4, banY, mW - 8, banH, blockBg, paper, doc.templateId);
    ctx.fillStyle = blockText;
    drawFittedText(ctx, titleUpper, mCx, banY + banH / 2 + 1, mW - 26, 42, 18, fonts.display);

    // Middle split matrix (Left Date column | Right Venue + 3-cell Row/Seat/No + Admission Price)
    const gridTop = 144;
    const gridBot = 296;
    const dateR = mL + mW * 0.34;
    drawRule(ctx, mL + 4, gridTop, mR - 4, gridTop, ink, 1.4);
    drawRule(ctx, mL + 4, gridBot, mR - 4, gridBot, ink, 1.4);
    drawRule(ctx, dateR, gridTop + 4, dateR, gridBot - 4, ink, 1.4);

    // Left Date compartment
    const dateCx = (mL + 4 + dateR) / 2;
    const dateW = dateR - mL - 14;
    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.subTag || 'SPECIAL EDITION').toUpperCase(), dateCx, gridTop + 16, dateW, 10, 7.5, fonts.meta);
    drawRule(ctx, mL + 10, gridTop + 28, dateR - 10, gridTop + 28, colAlpha(ink, 0.7), 1.1);
    ctx.fillStyle = colAlpha(ink, 0.78);
    drawFittedText(ctx, 'DATE', dateCx, gridTop + 44, dateW, 10, 8, fonts.meta);
    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.month.slice(0, 3).toUpperCase()} ${fields.day}, ${fields.year}`, dateCx, gridTop + 72, dateW, 20, 12, fonts.display);
    ctx.fillStyle = colAlpha(ink, 0.78);
    drawFittedText(ctx, 'AT', dateCx, gridTop + 100, dateW, 10, 8, fonts.meta);
    ctx.fillStyle = ink;
    drawFittedText(ctx, fields.time.toUpperCase(), dateCx, gridTop + 124, dateW, 17, 10, fonts.sub);

    // Right matrix inside middle section
    const rL = dateR + 8;
    const rR = mR - 6;
    const rW = rR - rL;
    const rCx = (rL + rR) / 2;

    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.venueLabel}: ${fields.venueValue}`.toUpperCase(), rCx, gridTop + 18, rW - 10, 13, 9, fonts.sub);
    ctx.fillStyle = colAlpha(ink, 0.8);
    drawFittedText(ctx, (fields.doorsNote || fields.dayOfWeek).toUpperCase(), rCx, gridTop + 36, rW - 10, 11, 8, fonts.meta);
    drawRule(ctx, rL, gridTop + 50, rR, gridTop + 50, ink, 1.3);

    // 3-cell ROW | SEAT | TICKET NO row
    const midRowY = gridTop + 76;
    const cellW = rW / 3;
    drawRule(ctx, rL + cellW, gridTop + 54, rL + cellW, gridTop + 102, colAlpha(ink, 0.7), 1.1);
    drawRule(ctx, rL + cellW * 2, gridTop + 54, rL + cellW * 2, gridTop + 102, colAlpha(ink, 0.7), 1.1);
    const triple = [
      { l: fields.rowLabel || 'ROW', v: fields.rowValue, cx: rL + cellW * 0.5 },
      { l: fields.seatLabel || 'SEAT', v: fields.seatValue, cx: rL + cellW * 1.5 },
      { l: 'TICKET NO.', v: fields.serial, cx: rL + cellW * 2.5 },
    ];
    triple.forEach((c) => {
      ctx.fillStyle = colAlpha(ink, 0.76);
      drawFittedText(ctx, c.l.toUpperCase(), c.cx, midRowY - 13, cellW - 8, 9.5, 7, fonts.meta);
      ctx.fillStyle = ink;
      drawFittedText(ctx, (c.v || '').toUpperCase(), c.cx, midRowY + 9, cellW - 8, 17, 9, fonts.display);
    });

    drawRule(ctx, rL, gridTop + 104, rR, gridTop + 104, ink, 1.3);
    ctx.fillStyle = colAlpha(ink, 0.76);
    drawFittedText(ctx, 'ADMISSION PRICE', rCx, gridTop + 118, rW - 16, 10, 8, fonts.meta);
    drawFlankedHeading(ctx, fields.price || '$5.00', rL + 16, rR - 16, gridTop + 138, ink, fonts.display, 19, 12, 1.2);

    // Bottom wide compartment
    drawFlankedHeading(ctx, fields.footerNote || 'GOOD FOR ONE ADMISSION', mL + 10, mR - 10, 314, ink, fonts.meta, 11.5, 8, 1.1);
    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.ticketType.toUpperCase()}  ·  ${fields.issuer.toUpperCase()}`, mCx, 336, mW - 24, 12, 8.5, fonts.sub);
    drawFlankedHeading(ctx, fields.stampCode || 'NO REFUNDS', mL + 36, mR - 36, 355, colAlpha(ink, 0.75), fonts.meta, 9.5, 7.5, 1.0);

    // Right tear-off stub with vertical label & vertical red/accent serial
    const sL = stubX + 12;
    const sR = w - 22;
    const sCx = (sL + sR) / 2;
    const sW = sR - sL;

    ctx.save();
    ctx.translate(sCx, 96);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.stampCode || 'ADMIT ONE').toUpperCase(), 0, 0, 122, 16, 10, fonts.display);
    ctx.restore();
    drawRule(ctx, sCx - 20, 30, sCx - 20, 164, colAlpha(ink, 0.65), 1.1);
    drawRule(ctx, sCx + 20, 30, sCx + 20, 164, colAlpha(ink, 0.65), 1.1);

    drawRule(ctx, sL + 4, 178, sR - 4, 178, ink, 1.3);
    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.ticketType || 'SINGLE').toUpperCase(), sCx, 194, sW - 10, 10.5, 7.5, fonts.meta);
    drawRule(ctx, sL + 4, 210, sR - 4, 210, ink, 1.3);

    ctx.fillStyle = colAlpha(ink, 0.78);
    drawFittedText(ctx, 'DATE', sCx, 224, sW - 10, 9.5, 7.5, fonts.meta);
    ctx.save();
    ctx.translate(sCx + 7, 286);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = accent;
    drawFittedText(ctx, fields.serial || 'No.000001', 0, 0, 88, 17, 10, fonts.meta);
    ctx.restore();
    drawRule(ctx, sCx - 15, 240, sCx - 15, 330, colAlpha(accent, 0.75), 1.2);
    ctx.fillStyle = ink;
    drawFittedText(ctx, 'SERIAL NO.', sCx, h - 32, sW - 8, 9, 7, fonts.meta);
  } else {
    // VERTICAL UPRIGHT INVERTED BANNER KRAFT
    const stubY = h * 0.77;
    const mL = 22;
    const mR = w - 22;
    const mW = mR - mL;
    const mCx = w / 2;

    ctx.strokeStyle = colAlpha(ink, 0.85);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(16, 16, w - 32, stubY - 26);
    ctx.strokeRect(16, stubY + 12, w - 32, h - stubY - 28);
    drawHeavyDottedPerf(ctx, 14, stubY, w - 14, stubY, colAlpha(ink, 0.82), 2.1, 11);

    drawFlankedHeading(ctx, fields.headerTag || 'FEATURE SCREENING', mL + 4, mR - 4, 38, ink, fonts.meta, 12, 8.5);
    ctx.fillStyle = colAlpha(ink, 0.86);
    drawFittedText(ctx, (fields.presenter || '').toUpperCase(), mCx, 62, mW - 16, 10.5, 8, fonts.meta);

    const banY = 82;
    const banH = 92;
    drawDistressedBannerBlock(ctx, mL + 2, banY, mW - 4, banH, blockBg, paper, doc.templateId);
    ctx.fillStyle = blockText;
    drawWrappedFittedTitle(ctx, titleUpper, mCx, banY + banH / 2, mW - 22, banH - 12, fonts.display, 34, 17, 1.06);

    // Date & Venue 2-col split
    const splitY = 188;
    const splitBot = 282;
    drawRule(ctx, mL + 2, splitY, mR - 2, splitY, ink, 1.4);
    drawRule(ctx, mL + 2, splitBot, mR - 2, splitBot, ink, 1.4);
    drawRule(ctx, mCx, splitY + 4, mCx, splitBot - 4, ink, 1.3);

    ctx.fillStyle = colAlpha(ink, 0.75);
    drawFittedText(ctx, 'DATE & TIME', (mL + mCx) / 2, splitY + 18, mW * 0.45, 9.5, 7.5, fonts.meta);
    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.month.slice(0, 3).toUpperCase()} ${fields.day}, ${fields.year}`, (mL + mCx) / 2, splitY + 46, mW * 0.45, 17, 10, fonts.display);
    drawFittedText(ctx, fields.time.toUpperCase(), (mL + mCx) / 2, splitY + 72, mW * 0.45, 13, 9, fonts.sub);

    ctx.fillStyle = colAlpha(ink, 0.75);
    drawFittedText(ctx, (fields.venueLabel || 'VENUE').toUpperCase(), (mCx + mR) / 2, splitY + 18, mW * 0.45, 9.5, 7.5, fonts.meta);
    ctx.fillStyle = ink;
    drawFittedText(ctx, fields.venueValue.toUpperCase(), (mCx + mR) / 2, splitY + 46, mW * 0.45, 17, 10, fonts.display);
    drawFittedText(ctx, (fields.doorsNote || fields.subTag).toUpperCase(), (mCx + mR) / 2, splitY + 72, mW * 0.45, 11, 8, fonts.meta);

    // 3-cell ROW | SEAT | TICKET NO
    const rowTop = 294;
    const rowBot = 368;
    drawRule(ctx, mL + 2, rowBot, mR - 2, rowBot, ink, 1.4);
    const colW = mW / 3;
    drawRule(ctx, mL + colW, rowTop, mL + colW, rowBot - 4, colAlpha(ink, 0.7), 1.2);
    drawRule(ctx, mL + colW * 2, rowTop, mL + colW * 2, rowBot - 4, colAlpha(ink, 0.7), 1.2);
    [
      { l: fields.rowLabel || 'ROW', v: fields.rowValue, cx: mL + colW * 0.5 },
      { l: fields.seatLabel || 'SEAT', v: fields.seatValue, cx: mL + colW * 1.5 },
      { l: 'TICKET NO.', v: fields.serial, cx: mL + colW * 2.5 },
    ].forEach((c) => {
      ctx.fillStyle = colAlpha(ink, 0.76);
      drawFittedText(ctx, c.l.toUpperCase(), c.cx, rowTop + 16, colW - 10, 9.5, 7.5, fonts.meta);
      ctx.fillStyle = ink;
      drawFittedText(ctx, c.v.toUpperCase(), c.cx, rowTop + 44, colW - 10, 17, 10, fonts.display);
    });

    // Admission Price & Dedication
    ctx.fillStyle = colAlpha(ink, 0.76);
    drawFittedText(ctx, 'ADMISSION PRICE', mCx, 390, mW - 20, 10, 8, fonts.meta);
    drawFlankedHeading(ctx, fields.price || '$5.00', mL + 16, mR - 16, 418, ink, fonts.display, 24, 14, 1.3);
    drawRule(ctx, mL + 2, 444, mR - 2, 444, ink, 1.3);
    drawFlankedHeading(ctx, fields.footerNote || 'GOOD FOR ONE ADMISSION', mL + 4, mR - 4, 468, ink, fonts.meta, 11, 8, 1.0);
    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.ticketType.toUpperCase()} · ${fields.issuer.toUpperCase()}`, mCx, 496, mW - 16, 11.5, 8.5, fonts.sub);

    // Bottom horizontal tear-off stub
    const sTop = stubY + 18;
    drawMotifIcon(ctx, spec.motif, mL + 36, (sTop + h - 22) / 2, 16, ink, accent);
    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.stampCode || fields.ticketType).toUpperCase(), mCx + 24, sTop + 26, mW - 96, 15, 10, fonts.display);
    drawRule(ctx, mL + 72, sTop + 48, mR - 12, sTop + 48, colAlpha(ink, 0.6), 1.1);
    ctx.fillStyle = accent;
    drawFittedText(ctx, `SERIAL  ${fields.serial}`, mCx + 24, sTop + 76, mW - 96, 17, 10, fonts.meta);
  }
}

// 2. FOUR-NOTCH SLAB SERIF MULTI-GRID (Reference: Vintage_Cinema_Ticket_Poster_1__c40587a1.png)
function renderFourNotchSlab(
  ctx: CanvasRenderingContext2D,
  doc: TicketDocument,
  _spec: RichDesignSpec,
  w: number,
  h: number,
  isVertical: boolean,
  fonts: ReturnType<typeof getFontBuilders>
) {
  const { fields, style } = doc;
  const ink = style.inkColor;
  const accent = style.accentColor;
  const titleUpper = (fields.title || 'FILM TITLE').toUpperCase();

  if (!isVertical) {
    const stubX = w * 0.77;
    const mL = 28;
    const mR = stubX - 18;
    const mW = mR - mL;
    const mCx = (mL + mR) / 2;

    ctx.strokeStyle = colAlpha(ink, 0.85);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(mL - 4, 24, mW + 8, h - 48);
    ctx.strokeRect(stubX + 16, 24, w - stubX - 40, h - 48);

    drawHeavyDottedPerf(ctx, stubX, 22, stubX, h - 22, colAlpha(ink, 0.82), 2.5, 13);

    drawFlankedHeading(ctx, fields.headerTag || 'TOP PRESENTATION', mL + 10, mR - 10, 42, ink, fonts.meta, 14, 9);
    ctx.fillStyle = colAlpha(ink, 0.84);
    drawFittedText(ctx, (fields.presenter || 'SPECIAL SCREENING').toUpperCase(), mCx, 66, mW - 20, 11, 8, fonts.meta);

    // Big bold slab title
    ctx.fillStyle = ink;
    drawFittedText(ctx, titleUpper, mCx, 126, mW - 22, 50, 22, fonts.display);

    // 2-column split: Ticket Type | SubTag
    const r1Top = 170;
    const r1Bot = 212;
    drawRule(ctx, mL + 8, r1Top, mR - 8, r1Top, ink, 1.6);
    drawRule(ctx, mL + 8, r1Bot, mR - 8, r1Bot, ink, 1.5);
    drawRule(ctx, mCx, r1Top + 4, mCx, r1Bot - 4, ink, 1.3);
    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.ticketType || 'ADMIT ONE').toUpperCase(), (mL + mCx) / 2, (r1Top + r1Bot) / 2, mW * 0.45, 14, 9, fonts.sub);
    drawFittedText(ctx, (fields.subTag || fields.stampCode).toUpperCase(), (mCx + mR) / 2, (r1Top + r1Bot) / 2, mW * 0.45, 14, 9, fonts.sub);

    // 3-column split: Date | Time | Venue
    const r2Bot = 258;
    drawRule(ctx, mL + 8, r2Bot, mR - 8, r2Bot, ink, 1.5);
    const c3W = mW / 3;
    drawRule(ctx, mL + c3W, r1Bot + 4, mL + c3W, r2Bot - 4, ink, 1.2);
    drawRule(ctx, mL + c3W * 2, r1Bot + 4, mL + c3W * 2, r2Bot - 4, ink, 1.2);
    [
      { txt: `${fields.day} ${fields.month.slice(0, 3).toUpperCase()} ${fields.year}`, cx: mL + c3W * 0.5 },
      { txt: fields.time.toUpperCase(), cx: mL + c3W * 1.5 },
      { txt: `${fields.venueLabel} ${fields.venueValue}`.toUpperCase(), cx: mL + c3W * 2.5 },
    ].forEach((cell) => {
      ctx.fillStyle = ink;
      drawFittedText(ctx, cell.txt, cell.cx, (r1Bot + r2Bot) / 2, c3W - 14, 14, 9, fonts.sub);
    });

    // 4-column bottom bar: ADMIT / PRICE | SEAT | ROW | SHORT NOTE
    const r3Bot = h - 32;
    const cols4 = [
      { l: '', v: fields.price || 'ADMIT', x1: mL + 6, x2: mL + mW * 0.34, big: true },
      { l: fields.seatLabel || 'SEAT', v: fields.seatValue, x1: mL + mW * 0.34, x2: mL + mW * 0.52, big: false },
      { l: fields.rowLabel || 'ROW', v: fields.rowValue, x1: mL + mW * 0.52, x2: mL + mW * 0.70, big: false },
      { l: '', v: fields.footerNote || 'KEEP STUB', x1: mL + mW * 0.70, x2: mR - 6, big: false },
    ];
    cols4.forEach((col, i) => {
      if (i > 0) drawRule(ctx, col.x1, r2Bot + 6, col.x1, r3Bot, colAlpha(ink, 0.72), 1.2);
      const cx = (col.x1 + col.x2) / 2;
      const cw = col.x2 - col.x1 - 10;
      const cy = (r2Bot + r3Bot) / 2;
      if (col.l) {
        ctx.fillStyle = colAlpha(ink, 0.74);
        drawFittedText(ctx, col.l.toUpperCase(), cx, cy - 14, cw, 9.5, 7, fonts.meta);
        ctx.fillStyle = ink;
        drawFittedText(ctx, col.v.toUpperCase(), cx, cy + 10, cw, 18, 10, fonts.display);
      } else {
        ctx.fillStyle = col.big ? accent : ink;
        drawFittedText(ctx, col.v.toUpperCase(), cx, cy, cw, col.big ? 26 : 11, 8, col.big ? fonts.display : fonts.meta);
      }
    });

    // Right stub with ★ divider & vertical serial
    const sL = stubX + 18;
    const sR = w - 24;
    const sCx = (sL + sR) / 2;
    const sW = sR - sL;

    ctx.fillStyle = ink;
    drawFittedText(ctx, fields.serial || 'NO.001', sCx, 54, sW - 10, 12, 8.5, fonts.meta);
    ctx.fillStyle = accent;
    drawFittedText(ctx, fields.price || '$5.00', sCx, 102, sW - 10, 26, 14, fonts.display);
    drawStarDivider(ctx, sL + 8, sR - 8, 144, ink, 6, 1.3);

    ctx.save();
    ctx.translate(sCx, 248);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.ticketType.toUpperCase()} · ${fields.serial}`, 0, 0, 145, 13, 8.5, fonts.meta);
    ctx.restore();
  } else {
    // VERTICAL FOUR-NOTCH SLAB
    const stubY = h * 0.76;
    const mL = 22;
    const mR = w - 22;
    const mW = mR - mL;
    const mCx = w / 2;

    ctx.strokeStyle = colAlpha(ink, 0.85);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(18, 22, w - 36, stubY - 32);
    ctx.strokeRect(18, stubY + 12, w - 36, h - stubY - 34);
    drawHeavyDottedPerf(ctx, 18, stubY, w - 18, stubY, colAlpha(ink, 0.82), 2.4, 13);

    drawFlankedHeading(ctx, fields.headerTag || 'FEATURE SHOW', mL + 4, mR - 4, 46, ink, fonts.meta, 12, 8.5);
    ctx.fillStyle = colAlpha(ink, 0.84);
    drawFittedText(ctx, (fields.presenter || '').toUpperCase(), mCx, 72, mW - 16, 10.5, 8, fonts.meta);

    ctx.fillStyle = ink;
    drawWrappedFittedTitle(ctx, titleUpper, mCx, 160, mW - 18, 120, fonts.display, 42, 20, 1.06);

    // 2-col row
    const r1Top = 240;
    const r1Bot = 286;
    drawRule(ctx, mL + 4, r1Top, mR - 4, r1Top, ink, 1.6);
    drawRule(ctx, mL + 4, r1Bot, mR - 4, r1Bot, ink, 1.5);
    drawRule(ctx, mCx, r1Top + 4, mCx, r1Bot - 4, ink, 1.2);
    ctx.fillStyle = ink;
    drawFittedText(ctx, fields.ticketType.toUpperCase(), (mL + mCx) / 2, (r1Top + r1Bot) / 2, mW * 0.44, 12.5, 8.5, fonts.sub);
    drawFittedText(ctx, fields.subTag.toUpperCase(), (mCx + mR) / 2, (r1Top + r1Bot) / 2, mW * 0.44, 12.5, 8.5, fonts.sub);

    // 3-col row
    const r2Bot = 342;
    drawRule(ctx, mL + 4, r2Bot, mR - 4, r2Bot, ink, 1.5);
    const c3W = mW / 3;
    drawRule(ctx, mL + c3W, r1Bot + 4, mL + c3W, r2Bot - 4, ink, 1.2);
    drawRule(ctx, mL + c3W * 2, r1Bot + 4, mL + c3W * 2, r2Bot - 4, ink, 1.2);
    [
      { txt: `${fields.day} ${fields.month.slice(0, 3).toUpperCase()}`, cx: mL + c3W * 0.5 },
      { txt: fields.time.toUpperCase(), cx: mL + c3W * 1.5 },
      { txt: `${fields.venueLabel} ${fields.venueValue}`.toUpperCase(), cx: mL + c3W * 2.5 },
    ].forEach((c) => {
      ctx.fillStyle = ink;
      drawFittedText(ctx, c.txt, c.cx, (r1Bot + r2Bot) / 2, c3W - 10, 12.5, 8.5, fonts.sub);
    });

    // Bottom 3-cell Seat / Row / Price
    const r3Bot = 424;
    drawRule(ctx, mL + 4, r3Bot, mR - 4, r3Bot, ink, 1.4);
    drawRule(ctx, mL + c3W, r2Bot + 4, mL + c3W, r3Bot - 4, ink, 1.2);
    drawRule(ctx, mL + c3W * 2, r2Bot + 4, mL + c3W * 2, r3Bot - 4, ink, 1.2);
    [
      { l: fields.rowLabel || 'ROW', v: fields.rowValue, cx: mL + c3W * 0.5 },
      { l: fields.seatLabel || 'SEAT', v: fields.seatValue, cx: mL + c3W * 1.5 },
      { l: 'PRICE', v: fields.price, cx: mL + c3W * 2.5 },
    ].forEach((c) => {
      ctx.fillStyle = colAlpha(ink, 0.72);
      drawFittedText(ctx, c.l.toUpperCase(), c.cx, r2Bot + 22, c3W - 12, 9.5, 7.5, fonts.meta);
      ctx.fillStyle = c.l === 'PRICE' ? accent : ink;
      drawFittedText(ctx, c.v.toUpperCase(), c.cx, r2Bot + 54, c3W - 12, 20, 11, fonts.display);
    });

    ctx.fillStyle = colAlpha(ink, 0.8);
    drawFittedText(ctx, (fields.footerNote || '').toUpperCase(), mCx, 468, mW - 20, 10.5, 8, fonts.meta);

    // Bottom Star Stub
    const sTop = stubY + 24;
    ctx.fillStyle = accent;
    drawFittedText(ctx, fields.price || '$5.00', mCx, sTop + 18, mW - 30, 26, 14, fonts.display);
    drawStarDivider(ctx, mL + 24, mR - 24, sTop + 52, ink, 6, 1.3);
    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.serial}  ·  ${fields.ticketType.toUpperCase()}`, mCx, sTop + 82, mW - 28, 12, 8.5, fonts.meta);
  }
}

// 3. GRAND PALACE GUILLOCHE SCROLLWORK BORDER (Reference: GRAND PALACE CINEMA in 1792767260175_442a1c9a.jpg)
function renderPalaceGuilloche(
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
  const titleUpper = (fields.title || 'GRAND PALACE').toUpperCase();

  drawGuillocheBorder(ctx, 22, 22, w - 44, h - 44, ink, accent);

  if (!isVertical) {
    const railL = 84;
    const railR = w - 84;
    drawRule(ctx, railL, 30, railL, h - 30, ink, 1.5);
    drawRule(ctx, railR, 30, railR, h - 30, ink, 1.5);

    // Rotated serials on left & right rails
    for (const [rx, rot] of [[56, -Math.PI / 2], [w - 56, -Math.PI / 2]] as [number, number][]) {
      ctx.save();
      ctx.translate(rx, h / 2);
      ctx.rotate(rot);
      ctx.fillStyle = ink;
      drawFittedText(ctx, `№ ${fields.serial || '482937'}`, 0, 0, h - 80, 18, 11, fonts.meta);
      ctx.restore();
    }

    const cx = w / 2;
    const cW = railR - railL - 32;
    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.presenter || 'GRAND PALACE CINEMA').toUpperCase(), cx, 66, cW, 21, 12, fonts.sub);
    drawRule(ctx, railL + 18, 92, railR - 18, 92, ink, 1.4);

    ctx.fillStyle = accent;
    drawWrappedFittedTitle(ctx, titleUpper, cx, h * 0.45, cW, 118, fonts.display, 50, 22, 1.05);
    drawRule(ctx, railL + 18, h * 0.65, railR - 18, h * 0.65, ink, 1.4);

    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.month.slice(0, 3).toUpperCase()} ${fields.day}, ${fields.year}`, cx, h * 0.74, cW, 25, 14, fonts.sub);
    ctx.fillStyle = colAlpha(ink, 0.8);
    drawFittedText(ctx, `${fields.ticketType.toUpperCase()}  ·  ${fields.rowLabel} ${fields.rowValue}  ·  ${fields.seatLabel} ${fields.seatValue}  ·  ${fields.price}`, cx, h - 54, cW, 11.5, 8.5, fonts.meta);
  } else {
    const topRail = 84;
    const botRail = h - 84;
    drawRule(ctx, 30, topRail, w - 30, topRail, ink, 1.5);
    drawRule(ctx, 30, botRail, w - 30, botRail, ink, 1.5);

    ctx.fillStyle = ink;
    drawFittedText(ctx, `№ ${fields.serial || '482937'}`, w / 2, 56, w - 90, 16, 10, fonts.meta);
    drawFittedText(ctx, `№ ${fields.serial || '482937'}`, w / 2, h - 56, w - 90, 16, 10, fonts.meta);

    const cW = w - 84;
    drawMotifIcon(ctx, spec.motif, w / 2, 128, 18, ink, accent);
    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.presenter || 'GRAND PALACE CINEMA').toUpperCase(), w / 2, 172, cW, 18, 11, fonts.sub);
    drawRule(ctx, 42, 200, w - 42, 200, ink, 1.4);

    ctx.fillStyle = accent;
    drawWrappedFittedTitle(ctx, titleUpper, w / 2, h * 0.46, cW, 160, fonts.display, 46, 22, 1.06);
    drawRule(ctx, 42, h * 0.66, w - 42, h * 0.66, ink, 1.4);

    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.month.slice(0, 3).toUpperCase()} ${fields.day}, ${fields.year}`, w / 2, h * 0.73, cW, 24, 14, fonts.sub);
    ctx.fillStyle = colAlpha(ink, 0.8);
    drawFittedText(ctx, `${fields.venueLabel} ${fields.venueValue} · ${fields.rowLabel} ${fields.rowValue} · ${fields.seatLabel} ${fields.seatValue}`, w / 2, h * 0.79, cW, 12, 8.5, fonts.meta);
    drawFittedText(ctx, `${fields.ticketType.toUpperCase()}  ·  ${fields.price}`, w / 2, botRail - 24, cW, 14, 9.5, fonts.sub);
  }
}

// 4. VICTORIAN 3-COLUMN SHOWCASE (Reference: THE GALAXY SAGA in 1792761912216_f9e98b7f.jpg)
function renderVictorianShowcase(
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
  const titleUpper = (fields.title || 'FEATURE FILM').toUpperCase();

  if (!isVertical) {
    // Bold vertical side border rails like the Galaxy Saga ticket
    drawRule(ctx, 32, 24, 32, h - 24, ink, 2.2);
    drawRule(ctx, w - 32, 24, w - 32, h - 24, ink, 2.2);
    drawRule(ctx, 40, 24, 40, h - 24, colAlpha(ink, 0.45), 1);
    drawRule(ctx, w - 40, 24, w - 40, h - 24, colAlpha(ink, 0.45), 1);

    const pad = 54;
    const cW = w - pad * 2;
    const cx = w / 2;

    // Top giant title banner
    ctx.fillStyle = ink;
    drawFittedText(ctx, titleUpper, cx, 78, cW, 54, 24, fonts.display);

    // Double rule under title
    drawRule(ctx, pad, 120, w - pad, 120, ink, 1.8);
    drawRule(ctx, pad, 126, w - pad, 126, colAlpha(ink, 0.5), 1);

    ctx.fillStyle = accent;
    drawFittedText(ctx, (fields.headerTag || 'A FEATURE SCREENING').toUpperCase(), cx, 152, cW, 20, 12, fonts.sub);

    // Bottom 3-column matrix
    const matTop = 180;
    const matBot = h - 30;
    const col1R = pad + cW * 0.46;
    const col2R = pad + cW * 0.73;

    drawRule(ctx, col1R, matTop, col1R, matBot, ink, 1.5);
    drawRule(ctx, col2R, matTop, col2R, matBot, ink, 1.5);

    // Col 1: Ticket Type + Day/Date + Price + Presenter
    const c1Cx = (pad + col1R) / 2;
    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.ticketType || 'SINGLE TICKET').toUpperCase(), c1Cx, matTop + 20, col1R - pad - 16, 15, 10, fonts.sub);
    drawFittedText(ctx, `${fields.dayOfWeek}, ${fields.month.slice(0, 3)} ${fields.day}, ${fields.year}`, c1Cx, matTop + 50, col1R - pad - 16, 15, 10, fonts.sub);
    ctx.fillStyle = accent;
    drawFittedText(ctx, fields.price || '7.00', pad + 12, matTop + 98, 120, 38, 20, fonts.display, 'left');
    ctx.fillStyle = colAlpha(ink, 0.8);
    drawFittedText(ctx, fields.presenter || '', pad + 12, matBot - 16, col1R - pad - 20, 11.5, 8.5, fonts.meta, 'left');

    // Col 2: Venue & Row
    const c2Cx = (col1R + col2R) / 2;
    const c2W = col2R - col1R - 14;
    ctx.fillStyle = colAlpha(ink, 0.78);
    drawFittedText(ctx, (fields.venueLabel || 'SCR').toUpperCase(), c2Cx, matTop + 20, c2W, 13, 9, fonts.meta);
    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.venueValue || '4').toUpperCase(), c2Cx, matTop + 52, c2W, 28, 14, fonts.display);
    ctx.fillStyle = colAlpha(ink, 0.78);
    drawFittedText(ctx, (fields.rowLabel || 'ROW').toUpperCase(), c2Cx, matTop + 98, c2W, 13, 9, fonts.meta);
    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.rowValue || '26').toUpperCase(), c2Cx, matTop + 130, c2W, 28, 14, fonts.display);

    // Col 3: Time / Serial & Seat
    const c3Cx = (col2R + w - pad) / 2;
    const c3W = w - pad - col2R - 14;
    ctx.fillStyle = colAlpha(ink, 0.78);
    drawFittedText(ctx, 'TIME', c3Cx, matTop + 20, c3W, 13, 9, fonts.meta);
    ctx.fillStyle = ink;
    drawFittedText(ctx, fields.time.toUpperCase(), c3Cx, matTop + 52, c3W, 19, 11, fonts.sub);
    ctx.fillStyle = colAlpha(ink, 0.78);
    drawFittedText(ctx, (fields.seatLabel || 'SEAT').toUpperCase(), c3Cx, matTop + 98, c3W, 13, 9, fonts.meta);
    ctx.fillStyle = accent;
    drawFittedText(ctx, (fields.seatValue || '11').toUpperCase(), c3Cx, matTop + 130, c3W, 28, 14, fonts.display);
  } else {
    // VERTICAL UPRIGHT SHOWCASE
    const pad = 28;
    const cW = w - pad * 2;
    drawRule(ctx, pad, 26, w - pad, 26, ink, 2.2);
    drawRule(ctx, pad, h - 26, w - pad, h - 26, ink, 2.2);

    ctx.fillStyle = colAlpha(ink, 0.78);
    drawFittedText(ctx, (fields.headerTag || 'A FEATURE SCREENING').toUpperCase(), w / 2, 54, cW, 13, 9, fonts.meta);
    drawRule(ctx, pad, 76, w - pad, 76, ink, 1.5);

    ctx.fillStyle = ink;
    drawWrappedFittedTitle(ctx, titleUpper, w / 2, 168, cW - 12, 138, fonts.display, 46, 22, 1.06);

    drawRule(ctx, pad, 256, w - pad, 256, ink, 1.8);
    drawRule(ctx, pad, 262, w - pad, 262, colAlpha(ink, 0.45), 1);

    drawMotifIcon(ctx, spec.motif, w / 2, 302, 18, ink, accent);

    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.presenter || '').toUpperCase(), w / 2, 344, cW - 12, 12.5, 9, fonts.sub);
    ctx.fillStyle = accent;
    drawFittedText(ctx, `${fields.dayOfWeek.toUpperCase()} · ${fields.day} ${fields.month.toUpperCase()} ${fields.year}`, w / 2, 378, cW - 12, 15, 10, fonts.sub);
    drawFittedText(ctx, fields.doorsNote || fields.time, w / 2, 404, cW - 12, 13, 9, fonts.meta);

    // 3-column lower matrix box
    const boxY = 434;
    const boxH = 128;
    ctx.fillStyle = colAlpha(band, 0.35);
    ctx.fillRect(pad, boxY, cW, boxH);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(pad, boxY, cW, boxH);
    const colW = cW / 3;
    drawRule(ctx, pad + colW, boxY, pad + colW, boxY + boxH, ink, 1.2);
    drawRule(ctx, pad + colW * 2, boxY, pad + colW * 2, boxY + boxH, ink, 1.2);
    [
      { l: fields.venueLabel || 'SCR', v: fields.venueValue, cx: pad + colW * 0.5 },
      { l: fields.rowLabel || 'ROW', v: fields.rowValue, cx: pad + colW * 1.5 },
      { l: fields.seatLabel || 'SEAT', v: fields.seatValue, cx: pad + colW * 2.5 },
    ].forEach((c) => {
      ctx.fillStyle = colAlpha(ink, 0.74);
      drawFittedText(ctx, c.l.toUpperCase(), c.cx, boxY + 34, colW - 12, 11, 8, fonts.meta);
      ctx.fillStyle = ink;
      drawFittedText(ctx, c.v.toUpperCase(), c.cx, boxY + 80, colW - 12, 26, 13, fonts.display);
    });

    ctx.fillStyle = accent;
    drawFittedText(ctx, fields.price || '7.00', pad + 10, h - 76, 140, 32, 18, fonts.display, 'left');
    ctx.fillStyle = ink;
    drawFittedText(ctx, fields.serial || '', w - pad - 10, h - 76, 160, 14, 9, fonts.meta, 'right');
    ctx.fillStyle = colAlpha(ink, 0.78);
    drawFittedText(ctx, (fields.footerNote || '').toUpperCase(), w / 2, h - 46, cW, 10.5, 8, fonts.meta);
  }
}

// 5. COUNTY FAIR & CARNIVAL STAR STUB (Reference: COUNTY FAIR & CARNIVAL in 1792767260175_442a1c9a.jpg)
function renderFairStarStub(
  ctx: CanvasRenderingContext2D,
  doc: TicketDocument,
  _spec: RichDesignSpec,
  w: number,
  h: number,
  isVertical: boolean,
  fonts: ReturnType<typeof getFontBuilders>
) {
  const { fields, style } = doc;
  const ink = style.inkColor;
  const accent = style.accentColor;
  const band = style.bandColor;
  const titleUpper = (fields.title || 'EVENT TITLE').toUpperCase();

  if (!isVertical) {
    const stubX = w * 0.78;
    // Two-tone warm stub tint
    ctx.save();
    ctx.fillStyle = colAlpha(band, 0.74);
    ctx.fillRect(stubX, 0, w - stubX, h);
    ctx.restore();

    drawHeavyDottedPerf(ctx, stubX, 16, stubX, h - 16, colAlpha(ink, 0.8), 2.2, 12);

    // Main double frame
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(24, 24, stubX - 42, h - 48);
    ctx.strokeRect(stubX + 16, 24, w - stubX - 42, h - 48);

    // Left vertical serial rail
    const railL = 72;
    const priceRail = stubX - 66;
    drawRule(ctx, railL, 32, railL, h - 32, ink, 1.5);
    drawRule(ctx, priceRail, 32, priceRail, h - 32, ink, 1.5);

    ctx.save();
    ctx.translate(48, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = ink;
    drawFittedText(ctx, `№ ${fields.serial || '014298'}`, 0, 0, h - 80, 17, 10, fonts.meta);
    ctx.restore();

    // Right inside vertical price rail
    ctx.save();
    ctx.translate((priceRail + stubX - 18) / 2, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = accent;
    drawFittedText(ctx, fields.price || '$6.00', 0, 0, h - 80, 26, 13, fonts.display);
    ctx.restore();

    // Center compartmentalized stack
    const cL = railL + 16;
    const cR = priceRail - 16;
    const cCx = (cL + cR) / 2;
    const cW = cR - cL;

    ctx.fillStyle = ink;
    drawWrappedFittedTitle(ctx, titleUpper, cCx, 98, cW, 112, fonts.display, 42, 18, 1.05);

    drawRule(ctx, cL, 166, cR, 166, ink, 1.8);
    ctx.fillStyle = accent;
    drawFittedText(ctx, (fields.ticketType || 'ONE ADMISSION').toUpperCase(), cCx, 200, cW, 28, 14, fonts.sub);
    drawRule(ctx, cL, 232, cR, 232, ink, 1.8);

    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.month.slice(0, 3).toUpperCase()} ${fields.day}, ${fields.year}`, cCx, 272, cW, 28, 14, fonts.display);
    ctx.fillStyle = colAlpha(ink, 0.8);
    drawFittedText(ctx, `${fields.presenter.toUpperCase()} · ${fields.venueLabel} ${fields.venueValue}`, cCx, h - 42, cW, 11, 8, fonts.meta);

    // Right stub with bold ★ Star & vertical serial
    const sCx = stubX + (w - stubX - 24) / 2 + 6;
    drawFivePointStar(ctx, sCx, h * 0.25, 14, accent);
    ctx.save();
    ctx.translate(sCx, h * 0.62);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = ink;
    drawFittedText(ctx, `№ ${fields.serial || '014298'}`, 0, 0, h * 0.5, 17, 10, fonts.meta);
    ctx.restore();
  } else {
    // VERTICAL FAIR STAR STUB
    const stubY = h * 0.77;
    ctx.save();
    ctx.fillStyle = colAlpha(band, 0.42);
    ctx.fillRect(0, stubY, w, h - stubY);
    ctx.restore();
    drawHeavyDottedPerf(ctx, 16, stubY, w - 16, stubY, colAlpha(ink, 0.8), 2.2, 12);

    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(22, 22, w - 44, stubY - 36);
    ctx.strokeRect(22, stubY + 14, w - 44, h - stubY - 36);

    const pad = 34;
    const cW = w - pad * 2;
    ctx.fillStyle = ink;
    drawFittedText(ctx, `№ ${fields.serial || '014298'}`, w / 2, 46, cW, 14, 9, fonts.meta);
    drawRule(ctx, pad, 68, w - pad, 68, ink, 1.5);

    ctx.fillStyle = ink;
    drawWrappedFittedTitle(ctx, titleUpper, w / 2, 178, cW, 160, fonts.display, 44, 20, 1.06);

    drawRule(ctx, pad, 278, w - pad, 278, ink, 1.8);
    ctx.fillStyle = accent;
    drawFittedText(ctx, (fields.ticketType || 'ONE ADMISSION').toUpperCase(), w / 2, 314, cW, 24, 13, fonts.sub);
    drawRule(ctx, pad, 348, w - pad, 348, ink, 1.8);

    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.month.slice(0, 3).toUpperCase()} ${fields.day}, ${fields.year}`, w / 2, 392, cW, 26, 14, fonts.display);
    drawFittedText(ctx, `${fields.time} · ${fields.rowLabel} ${fields.rowValue} · ${fields.seatLabel} ${fields.seatValue}`, w / 2, 434, cW, 13, 9, fonts.meta);

    drawRule(ctx, pad, 464, w - pad, 464, ink, 1.5);
    ctx.fillStyle = accent;
    drawFittedText(ctx, fields.price || '$6.00', w / 2, 496, cW, 28, 15, fonts.display);

    // Bottom Star Stub
    const sMidY = (stubY + 14 + h - 22) / 2;
    drawFivePointStar(ctx, w * 0.25, sMidY, 15, accent);
    ctx.fillStyle = ink;
    drawFittedText(ctx, `№ ${fields.serial || '014298'}`, w * 0.62, sMidY, w * 0.54, 17, 10, fonts.meta);
  }
}

// 6. METROPOLITAN CHAMFER CONCERT & SHOW (Reference: METROPOLITAN THEATRE in 1792767260175_442a1c9a.jpg)
function renderMetroChamfer(
  ctx: CanvasRenderingContext2D,
  doc: TicketDocument,
  _spec: RichDesignSpec,
  w: number,
  h: number,
  isVertical: boolean,
  fonts: ReturnType<typeof getFontBuilders>
) {
  const { fields, style } = doc;
  const ink = style.inkColor;
  const accent = style.accentColor;
  const titleUpper = (fields.title || 'CONCERT & SHOW').toUpperCase();

  // Chamfered inner frame
  const ch = 28;
  const pad = 18;
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad + ch, pad);
  ctx.lineTo(w - pad - ch, pad);
  ctx.lineTo(w - pad, pad + ch);
  ctx.lineTo(w - pad, h - pad - ch);
  ctx.lineTo(w - pad - ch, h - pad);
  ctx.lineTo(pad + ch, h - pad);
  ctx.lineTo(pad, h - pad - ch);
  ctx.lineTo(pad, pad + ch);
  ctx.closePath();
  ctx.stroke();

  ctx.lineWidth = 1;
  ctx.strokeStyle = colAlpha(ink, 0.55);
  ctx.strokeRect(pad + 6, pad + 6, w - (pad + 6) * 2, h - (pad + 6) * 2);
  ctx.restore();

  if (!isVertical) {
    const railL = 94;
    const railR = w - 94;
    drawRule(ctx, railL, 38, railL, h - 38, ink, 1.5);
    drawRule(ctx, railR, 38, railR, h - 38, ink, 1.5);

    ctx.save();
    ctx.translate(60, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = accent;
    drawFittedText(ctx, fields.price || '$4.50', 0, 0, h - 90, 26, 13, fonts.display);
    ctx.restore();

    ctx.save();
    ctx.translate(w - 60, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = ink;
    drawFittedText(ctx, fields.serial || '905831', 0, 0, h - 90, 22, 12, fonts.meta);
    ctx.restore();

    const cx = w / 2;
    const cW = railR - railL - 32;
    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.presenter || 'METROPOLITAN THEATRE').toUpperCase(), cx, 68, cW, 20, 12, fonts.sub);
    drawRule(ctx, railL + 16, 94, railR - 16, 94, ink, 1.5);

    ctx.fillStyle = ink;
    drawWrappedFittedTitle(ctx, titleUpper, cx, 166, cW, 96, fonts.display, 42, 19, 1.05);
    ctx.fillStyle = accent;
    drawFittedText(ctx, `${fields.month.slice(0, 3).toUpperCase()} ${fields.day}, ${fields.year}  ·  ${fields.time}`, cx, 240, cW, 26, 13, fonts.sub);

    drawRule(ctx, railL + 16, 274, railR - 16, 274, ink, 1.5);
    ctx.fillStyle = ink;
    drawFittedText(
      ctx,
      `${fields.rowLabel} ${fields.rowValue}  •  ${fields.seatLabel} ${fields.seatValue}  •  ${fields.ticketType}`.toUpperCase(),
      cx,
      h - 62,
      cW,
      19,
      11,
      fonts.sub
    );
  } else {
    const padIn = 40;
    const cW = w - padIn * 2;
    drawRule(ctx, padIn, 84, w - padIn, 84, ink, 1.5);
    drawRule(ctx, padIn, h - 84, w - padIn, h - 84, ink, 1.5);

    ctx.fillStyle = accent;
    drawFittedText(ctx, fields.price || '$4.50', w / 2, 56, cW, 24, 13, fonts.display);

    ctx.fillStyle = ink;
    drawFittedText(ctx, (fields.presenter || 'METROPOLITAN THEATRE').toUpperCase(), w / 2, 118, cW, 17, 10, fonts.sub);
    drawRule(ctx, padIn, 146, w - padIn, 146, ink, 1.4);

    drawWrappedFittedTitle(ctx, titleUpper, w / 2, 262, cW, 168, fonts.display, 44, 20, 1.06);

    drawRule(ctx, padIn, 368, w - padIn, 368, ink, 1.4);
    ctx.fillStyle = accent;
    drawFittedText(ctx, `${fields.month.slice(0, 3).toUpperCase()} ${fields.day}, ${fields.year}`, w / 2, 410, cW, 28, 14, fonts.display);
    ctx.fillStyle = ink;
    drawFittedText(ctx, fields.doorsNote || fields.time, w / 2, 446, cW, 15, 10, fonts.meta);

    drawRule(ctx, padIn, 476, w - padIn, 476, ink, 1.4);
    drawFittedText(ctx, `${fields.rowLabel} ${fields.rowValue}  •  ${fields.seatLabel} ${fields.seatValue}`.toUpperCase(), w / 2, 524, cW, 20, 11, fonts.sub);
    ctx.fillStyle = colAlpha(ink, 0.8);
    drawFittedText(ctx, (fields.ticketType || '').toUpperCase(), w / 2, 562, cW, 12.5, 9, fonts.meta);

    ctx.fillStyle = ink;
    drawFittedText(ctx, `NO. ${fields.serial || '905831'}`, w / 2, h - 54, cW, 17, 10, fonts.meta);
  }
}

// 7. CONCERT ROCK / ARENA / VINYL / FESTIVAL COMPARTMENTALIZED GRID
function renderConcertRockGrid(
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
  const titleUpper = (fields.title || 'HEADLINER LIVE').toUpperCase();

  drawBorderDecoration(ctx, w, h, spec, ink, accent, band);
  const pad = spec.borderStyle === 'stripes' ? 28 : 24;

  const banBg = getLuminance(band) < 120 ? band : accent;
  const banText = getContrastOn(banBg, paper, ink);

  if (!isVertical) {
    const stubX = w * 0.74;
    const mL = pad;
    const mR = stubX - 14;
    const mW = mR - mL;
    const mCx = (mL + mR) / 2;

    drawHeavyDottedPerf(ctx, stubX, 16, stubX, h - 16, colAlpha(ink, 0.8), 2.1, 11);

    // Inverted top concert marquee strip
    const banH = 44;
    drawDistressedBannerBlock(ctx, mL, pad, mW, banH, banBg, paper, doc.templateId);
    ctx.fillStyle = banText;
    drawFittedText(ctx, (fields.headerTag || 'LIVE IN CONCERT').toUpperCase(), mCx - 16, pad + banH / 2, mW - 60, 16, 10, fonts.sub);
    drawMotifIcon(ctx, spec.motif, mR - 24, pad + banH / 2, 13, banText, banText);

    // Tour / Venue presenter bar
    ctx.fillStyle = colAlpha(ink, 0.86);
    drawFittedText(ctx, (fields.presenter || '').toUpperCase(), mCx, pad + banH + 18, mW - 14, 11.5, 8.5, fonts.meta);
    drawRule(ctx, mL + 4, pad + banH + 30, mR - 4, pad + banH + 30, colAlpha(ink, 0.65), 1.2);

    // Giant artist headliner
    ctx.fillStyle = ink;
    drawWrappedFittedTitle(ctx, titleUpper, mCx, h * 0.44, mW - 16, 92, fonts.display, 44, 19, 1.05);

    // 4-cell boxed admission grid (DATE | VENUE/STAGE | ROW | SEAT)
    const gTop = h * 0.63;
    const gBot = h - pad - 24;
    ctx.strokeStyle = colAlpha(ink, 0.82);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(mL, gTop, mW, gBot - gTop);
    const colW = mW / 4;
    for (let c = 1; c < 4; c++) {
      drawRule(ctx, mL + colW * c, gTop, mL + colW * c, gBot, colAlpha(ink, 0.72), 1.2);
    }
    const cells = [
      { l: 'DATE', v: `${fields.day} ${fields.month.slice(0, 3)} ${fields.year}`, cx: mL + colW * 0.5 },
      { l: fields.venueLabel || 'STAGE', v: fields.venueValue, cx: mL + colW * 1.5 },
      { l: fields.rowLabel || 'ROW', v: fields.rowValue, cx: mL + colW * 2.5 },
      { l: fields.seatLabel || 'SEAT', v: fields.seatValue, cx: mL + colW * 3.5 },
    ];
    cells.forEach((cell) => {
      ctx.fillStyle = colAlpha(ink, 0.72);
      drawFittedText(ctx, cell.l.toUpperCase(), cell.cx, gTop + 15, colW - 8, 9.5, 7, fonts.meta);
      ctx.fillStyle = ink;
      drawFittedText(ctx, cell.v.toUpperCase(), cell.cx, gTop + (gBot - gTop) * 0.64, colW - 8, 16, 9, fonts.display);
    });

    // Bottom doors & terms
    ctx.fillStyle = accent;
    drawFittedText(ctx, `${fields.time} · ${fields.doorsNote}`.toUpperCase(), mL, h - pad - 8, mW * 0.48, 10.5, 8, fonts.meta, 'left');
    ctx.fillStyle = colAlpha(ink, 0.75);
    drawFittedText(ctx, (fields.footerNote || '').toUpperCase(), mR, h - pad - 8, mW * 0.5, 9.5, 7.5, fonts.meta, 'right');

    // Tilted stamp badge if enabled
    if (spec.hasStamp) {
      drawStampBadge(ctx, mR - 54, h * 0.45, fields.stampCode || 'LIVE', accent, -8);
    }

    // Perforated tear-off concert stub
    const sL = stubX + 12;
    const sR = w - pad;
    const sW = sR - sL;
    const sCx = (sL + sR) / 2;

    ctx.fillStyle = accent;
    drawFittedText(ctx, (fields.ticketType || 'ADMIT ONE').toUpperCase(), sCx, pad + 18, sW - 10, 11.5, 8, fonts.sub);
    drawStarDivider(ctx, sL + 4, sR - 4, pad + 36, ink, 5, 1.2);

    ctx.fillStyle = ink;
    drawFittedText(ctx, fields.price || '$15.00', sCx, h * 0.34, sW - 10, 26, 13, fonts.display);
    drawFittedText(ctx, `${fields.day} ${fields.month.slice(0, 3).toUpperCase()} · ${fields.time}`, sCx, h * 0.46, sW - 10, 11, 8, fonts.meta);

    if (spec.hasBarcode) {
      drawBarcode(ctx, sL + 6, h * 0.55, sW - 12, 46, ink, doc.templateId + fields.serial);
    } else {
      drawStampBadge(ctx, sCx, h * 0.65, fields.stampCode || 'VIP', accent, -6);
    }

    ctx.fillStyle = accent;
    drawFittedText(ctx, fields.serial || '', sCx, h - pad - 8, sW - 8, 11, 8, fonts.meta);
  } else {
    // VERTICAL UPRIGHT CONCERT TICKET
    const stubY = h * 0.75;
    const mW = w - pad * 2;
    const cx = w / 2;
    drawHeavyDottedPerf(ctx, 16, stubY, w - 16, stubY, colAlpha(ink, 0.8), 2.1, 11);

    const banH = 48;
    drawDistressedBannerBlock(ctx, pad, pad, mW, banH, banBg, paper, doc.templateId);
    ctx.fillStyle = banText;
    drawFittedText(ctx, (fields.headerTag || 'LIVE IN CONCERT').toUpperCase(), cx - 14, pad + banH / 2, mW - 56, 15, 9.5, fonts.sub);
    drawMotifIcon(ctx, spec.motif, w - pad - 22, pad + banH / 2, 12, banText, banText);

    ctx.fillStyle = colAlpha(ink, 0.86);
    drawFittedText(ctx, (fields.presenter || '').toUpperCase(), cx, pad + banH + 22, mW - 16, 11.5, 8.5, fonts.meta);
    drawRule(ctx, pad + 6, pad + banH + 38, w - pad - 6, pad + banH + 38, colAlpha(ink, 0.65), 1.2);

    ctx.fillStyle = ink;
    drawWrappedFittedTitle(ctx, titleUpper, cx, 212, mW - 18, 136, fonts.display, 42, 20, 1.06);

    // Date bar
    const dY = 304;
    drawRule(ctx, pad + 6, dY, w - pad - 6, dY, ink, 1.4);
    ctx.fillStyle = accent;
    drawFittedText(ctx, `${fields.dayOfWeek.toUpperCase()} · ${fields.day} ${fields.month.toUpperCase()} ${fields.year}`, cx, dY + 22, mW - 14, 14, 9.5, fonts.sub);
    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.time} · ${fields.doorsNote}`.toUpperCase(), cx, dY + 44, mW - 14, 11.5, 8.5, fonts.meta);

    // 3-cell boxed Venue | Row | Seat grid
    const gTop = 374;
    const gBot = 456;
    ctx.strokeStyle = colAlpha(ink, 0.85);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(pad, gTop, mW, gBot - gTop);
    const colW = mW / 3;
    drawRule(ctx, pad + colW, gTop, pad + colW, gBot, ink, 1.2);
    drawRule(ctx, pad + colW * 2, gTop, pad + colW * 2, gBot, ink, 1.2);
    [
      { l: fields.venueLabel || 'STAGE', v: fields.venueValue, cx: pad + colW * 0.5 },
      { l: fields.rowLabel || 'ROW', v: fields.rowValue, cx: pad + colW * 1.5 },
      { l: fields.seatLabel || 'SEAT', v: fields.seatValue, cx: pad + colW * 2.5 },
    ].forEach((cell) => {
      ctx.fillStyle = colAlpha(ink, 0.72);
      drawFittedText(ctx, cell.l.toUpperCase(), cell.cx, gTop + 20, colW - 10, 10, 7.5, fonts.meta);
      ctx.fillStyle = ink;
      drawFittedText(ctx, cell.v.toUpperCase(), cell.cx, gTop + 54, colW - 10, 20, 11, fonts.display);
    });

    ctx.fillStyle = colAlpha(ink, 0.78);
    drawFittedText(ctx, (fields.footerNote || '').toUpperCase(), cx, gBot + 24, mW - 12, 10.5, 8, fonts.meta);

    // Bottom Stub
    const sTop = stubY + 18;
    if (spec.hasBarcode) {
      drawBarcode(ctx, pad + 16, sTop, mW - 32, 46, ink, doc.templateId + fields.serial);
      ctx.fillStyle = accent;
      drawFittedText(ctx, `${fields.price}  ·  ${fields.ticketType.toUpperCase()}`, cx, sTop + 68, mW - 20, 16, 10, fonts.display);
      ctx.fillStyle = ink;
      drawFittedText(ctx, fields.serial || '', cx, h - pad - 6, mW - 20, 11, 8, fonts.meta);
    } else {
      drawStampBadge(ctx, pad + 72, sTop + 42, fields.stampCode || 'VIP', accent, -6);
      ctx.fillStyle = accent;
      drawFittedText(ctx, fields.price || '', w - pad - 18, sTop + 34, 150, 26, 14, fonts.display, 'right');
      ctx.fillStyle = ink;
      drawFittedText(ctx, fields.serial || '', w - pad - 18, sTop + 62, 150, 12, 8.5, fonts.meta, 'right');
    }
  }
}

// 8A. BACKSTAGE ALL-ACCESS LAMINATE PASS
function renderBackstageLaminate(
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
  const titleUpper = (fields.title || 'ALL ACCESS').toUpperCase();

  drawBorderDecoration(ctx, w, h, spec, ink, accent, band);
  const pad = 26;
  const banBg = getLuminance(band) < 120 ? band : accent;
  const banText = getContrastOn(banBg, paper, ink);

  if (!isVertical) {
    const stubX = w * 0.72;
    drawHeavyDottedPerf(ctx, stubX, 16, stubX, h - 16, colAlpha(ink, 0.75), 2, 11);

    // Top laminated pass banner
    drawDistressedBannerBlock(ctx, pad, pad, stubX - pad - 14, 46, accent, paper, doc.templateId);
    ctx.fillStyle = getContrastOn(accent, paper, ink);
    drawFittedText(ctx, `${fields.headerTag.toUpperCase()}  ·  ${fields.stampCode.toUpperCase()}`, (pad + stubX - 14) / 2, pad + 23, stubX - pad - 34, 17, 10, fonts.display);

    // Left emblem crest + main artist block
    drawMotifIcon(ctx, spec.motif, pad + 42, h * 0.44, 24, ink, accent);
    ctx.fillStyle = colAlpha(ink, 0.85);
    drawFittedText(ctx, fields.presenter.toUpperCase(), pad + 88, h * 0.34, stubX - pad - 110, 12, 8.5, fonts.meta, 'left');
    ctx.fillStyle = ink;
    drawFittedText(ctx, titleUpper, pad + 88, h * 0.48, stubX - pad - 110, 36, 17, fonts.display, 'left');

    // Bottom credential strip
    const gTop = h * 0.65;
    drawRule(ctx, pad, gTop, stubX - 14, gTop, ink, 1.5);
    const cols = [
      { l: 'DATE', v: `${fields.day} ${fields.month.slice(0, 3)} ${fields.year}`, x: pad + 8 },
      { l: fields.venueLabel, v: fields.venueValue, x: pad + (stubX - pad) * 0.38 },
      { l: fields.rowLabel, v: fields.rowValue, x: pad + (stubX - pad) * 0.62 },
      { l: fields.seatLabel, v: fields.seatValue, x: pad + (stubX - pad) * 0.82 },
    ];
    cols.forEach((c) => {
      ctx.fillStyle = colAlpha(ink, 0.72);
      drawFittedText(ctx, c.l.toUpperCase(), c.x, gTop + 18, 95, 9.5, 7.5, fonts.meta, 'left');
      ctx.fillStyle = ink;
      drawFittedText(ctx, c.v.toUpperCase(), c.x, gTop + 42, 95, 16, 10, fonts.display, 'left');
    });
    ctx.fillStyle = colAlpha(ink, 0.75);
    drawFittedText(ctx, fields.footerNote.toUpperCase(), (pad + stubX - 14) / 2, h - pad - 8, stubX - pad - 24, 10, 8, fonts.meta);

    // Right stub
    const sL = stubX + 14;
    const sW = w - pad - sL;
    const sCx = sL + sW / 2;
    drawDistressedBannerBlock(ctx, sL, pad, sW, 46, banBg, paper, doc.templateId + 's');
    ctx.fillStyle = banText;
    drawFittedText(ctx, (fields.subTag || 'VIP').toUpperCase(), sCx, pad + 23, sW - 12, 13, 9, fonts.meta);

    ctx.fillStyle = accent;
    drawFittedText(ctx, fields.stampCode || 'AAA', sCx, h * 0.42, sW - 14, 34, 16, fonts.display);
    drawBarcode(ctx, sL + 4, h * 0.56, sW - 8, 48, ink, doc.templateId + fields.serial);
    ctx.fillStyle = ink;
    drawFittedText(ctx, fields.serial || '', sCx, h - pad - 10, sW - 10, 11, 8, fonts.meta);
  } else {
    // VERTICAL BACKSTAGE LAMINATE WITH EYELET PUNCH
    if (spec.hasEyelet) {
      ctx.save();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(w / 2, 34, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111114';
      ctx.beginPath();
      ctx.arc(w / 2, 34, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const topY = spec.hasEyelet ? 58 : pad;
    const mW = w - pad * 2;
    drawDistressedBannerBlock(ctx, pad, topY, mW, 54, accent, paper, doc.templateId);
    ctx.fillStyle = getContrastOn(accent, paper, ink);
    drawFittedText(ctx, (fields.headerTag || 'BACKSTAGE PASS').toUpperCase(), w / 2, topY + 27, mW - 20, 20, 11, fonts.display);

    // Zone emblem pill box
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(w / 2 - 58, topY + 72, 116, 46);
    ctx.fillStyle = accent;
    drawFittedText(ctx, (fields.stampCode || 'AAA').toUpperCase(), w / 2, topY + 95, 100, 26, 13, fonts.display);

    drawMotifIcon(ctx, spec.motif, w / 2, topY + 154, 20, ink, accent);
    ctx.fillStyle = colAlpha(ink, 0.85);
    drawFittedText(ctx, fields.presenter.toUpperCase(), w / 2, topY + 194, mW - 16, 11.5, 8.5, fonts.meta);

    ctx.fillStyle = ink;
    drawWrappedFittedTitle(ctx, titleUpper, w / 2, topY + 258, mW - 16, 96, fonts.display, 38, 18, 1.06);

    const gTop = h * 0.59;
    const gBot = h * 0.75;
    ctx.strokeStyle = colAlpha(ink, 0.8);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(pad, gTop, mW, gBot - gTop);
    const colW = mW / 3;
    drawRule(ctx, pad + colW, gTop, pad + colW, gBot, ink, 1.2);
    drawRule(ctx, pad + colW * 2, gTop, pad + colW * 2, gBot, ink, 1.2);
    [
      { l: fields.venueLabel, v: fields.venueValue, cx: pad + colW * 0.5 },
      { l: fields.rowLabel, v: fields.rowValue, cx: pad + colW * 1.5 },
      { l: fields.seatLabel, v: fields.seatValue, cx: pad + colW * 2.5 },
    ].forEach((c) => {
      ctx.fillStyle = colAlpha(ink, 0.72);
      drawFittedText(ctx, c.l.toUpperCase(), c.cx, gTop + 26, colW - 10, 10, 7.5, fonts.meta);
      ctx.fillStyle = ink;
      drawFittedText(ctx, c.v.toUpperCase(), c.cx, gTop + 68, colW - 10, 20, 11, fonts.display);
    });

    drawBarcode(ctx, pad + 18, h * 0.79, mW - 36, 48, ink, doc.templateId + fields.serial);
    ctx.fillStyle = colAlpha(ink, 0.78);
    drawFittedText(ctx, `${fields.serial}  ·  ${fields.footerNote}`.toUpperCase(), w / 2, h - pad - 6, mW - 12, 10, 7.5, fonts.meta);
  }
}

// 8B. JAZZ / SYMPHONY / OPERA ORNATE MARQUEE
function renderJazzMarquee(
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
  const titleUpper = (fields.title || 'EVENING CONCERT').toUpperCase();

  drawBorderDecoration(ctx, w, h, spec, ink, accent, band);
  const pad = 28;

  if (!isVertical) {
    const stubX = spec.hasPerfStub ? w * 0.74 : w - pad;
    const mW = stubX - pad - 12;
    const mCx = pad + mW / 2;

    if (spec.hasPerfStub) {
      drawHeavyDottedPerf(ctx, stubX, 18, stubX, h - 18, colAlpha(ink, 0.72), 2, 11);
    }

    drawFlankedHeading(ctx, fields.headerTag || 'GALA EVENING', pad + 8, stubX - 20, pad + 18, accent, fonts.meta, 13, 9);
    ctx.fillStyle = colAlpha(ink, 0.85);
    drawFittedText(ctx, fields.presenter, mCx, pad + 42, mW - 20, 12.5, 9, fonts.sub);

    drawMotifIcon(ctx, spec.motif, pad + 34, h * 0.48, 22, ink, accent);
    ctx.fillStyle = ink;
    drawWrappedFittedTitle(ctx, titleUpper, mCx + 18, h * 0.48, mW - 76, 98, fonts.display, 40, 19, 1.06);

    const infoY = h * 0.71;
    drawStarDivider(ctx, pad + 10, stubX - 22, infoY - 22, colAlpha(accent, 0.75), 5.5, 1.2);
    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.dayOfWeek.toUpperCase()} · ${fields.day} ${fields.month.toUpperCase()} ${fields.year} · ${fields.time}`, mCx, infoY, mW - 14, 14, 9.5, fonts.sub);
    ctx.fillStyle = accent;
    drawFittedText(ctx, `${fields.venueLabel}: ${fields.venueValue}   |   ${fields.rowLabel}: ${fields.rowValue}   |   ${fields.seatLabel}: ${fields.seatValue}`, mCx, infoY + 26, mW - 14, 12.5, 9, fonts.meta);
    ctx.fillStyle = colAlpha(ink, 0.72);
    drawFittedText(ctx, fields.footerNote, mCx, h - pad - 8, mW - 16, 10, 8, fonts.meta);

    if (spec.hasPerfStub) {
      const sL = stubX + 12;
      const sW = w - pad - sL;
      const sCx = sL + sW / 2;
      ctx.fillStyle = accent;
      drawFittedText(ctx, fields.ticketType.toUpperCase(), sCx, pad + 24, sW - 10, 11.5, 8, fonts.sub);
      drawRule(ctx, sL + 8, pad + 42, w - pad - 4, pad + 42, colAlpha(ink, 0.5), 1);
      drawStampBadge(ctx, sCx, h * 0.42, fields.stampCode || 'VIP', accent, -8);
      ctx.fillStyle = ink;
      drawFittedText(ctx, fields.price || '', sCx, h * 0.68, sW - 10, 22, 13, fonts.display);
      ctx.fillStyle = colAlpha(ink, 0.8);
      drawFittedText(ctx, fields.serial || '', sCx, h - pad - 10, sW - 10, 11, 8, fonts.meta);
    }
  } else {
    const stubY = spec.hasPerfStub ? h * 0.77 : h - pad;
    const mW = w - pad * 2;
    const cx = w / 2;
    if (spec.hasPerfStub) {
      drawHeavyDottedPerf(ctx, 18, stubY, w - 18, stubY, colAlpha(ink, 0.72), 2, 11);
    }

    drawFlankedHeading(ctx, fields.headerTag || 'GALA EVENING', pad + 6, w - pad - 6, pad + 20, accent, fonts.meta, 12.5, 9);
    drawMotifIcon(ctx, spec.motif, cx, pad + 72, 24, ink, accent);

    ctx.fillStyle = colAlpha(ink, 0.85);
    drawFittedText(ctx, fields.presenter, cx, pad + 116, mW - 14, 12, 8.5, fonts.sub);

    ctx.fillStyle = ink;
    drawWrappedFittedTitle(ctx, titleUpper, cx, 244, mW - 18, 132, fonts.display, 40, 20, 1.08);

    const dY = stubY - 144;
    drawStarDivider(ctx, pad + 12, w - pad - 12, dY - 22, colAlpha(accent, 0.75), 5.5, 1.2);
    ctx.fillStyle = ink;
    drawFittedText(ctx, `${fields.dayOfWeek.toUpperCase()} · ${fields.day} ${fields.month.toUpperCase()} ${fields.year}`, cx, dY, mW - 14, 14, 9.5, fonts.sub);
    ctx.fillStyle = accent;
    drawFittedText(ctx, fields.doorsNote || fields.time, cx, dY + 24, mW - 14, 12.5, 9, fonts.meta);

    // 3-col boxed seat row
    const gTop = stubY - 92;
    const gBot = stubY - 18;
    ctx.strokeStyle = colAlpha(ink, 0.75);
    ctx.lineWidth = 1.3;
    ctx.strokeRect(pad + 6, gTop, mW - 12, gBot - gTop);
    const colW = (mW - 12) / 3;
    drawRule(ctx, pad + 6 + colW, gTop, pad + 6 + colW, gBot, colAlpha(ink, 0.65), 1.1);
    drawRule(ctx, pad + 6 + colW * 2, gTop, pad + 6 + colW * 2, gBot, colAlpha(ink, 0.65), 1.1);
    [
      { l: fields.venueLabel, v: fields.venueValue, cx: pad + 6 + colW * 0.5 },
      { l: fields.rowLabel, v: fields.rowValue, cx: pad + 6 + colW * 1.5 },
      { l: fields.seatLabel, v: fields.seatValue, cx: pad + 6 + colW * 2.5 },
    ].forEach((c) => {
      ctx.fillStyle = colAlpha(ink, 0.7);
      drawFittedText(ctx, c.l.toUpperCase(), c.cx, gTop + 20, colW - 8, 9.5, 7, fonts.meta);
      ctx.fillStyle = ink;
      drawFittedText(ctx, c.v.toUpperCase(), c.cx, gTop + 48, colW - 8, 17, 10, fonts.display);
    });

    if (spec.hasPerfStub) {
      drawStampBadge(ctx, pad + 64, stubY + 46, fields.stampCode || 'VIP', accent, -6);
      ctx.fillStyle = ink;
      drawFittedText(ctx, fields.price || '', w - pad - 14, stubY + 34, 130, 22, 13, fonts.display, 'right');
      ctx.fillStyle = colAlpha(ink, 0.8);
      drawFittedText(ctx, fields.serial || '', w - pad - 14, stubY + 62, 130, 11.5, 8, fonts.meta, 'right');
      ctx.fillStyle = colAlpha(ink, 0.72);
      drawFittedText(ctx, fields.footerNote, cx, h - pad - 6, mW - 12, 10, 8, fonts.meta);
    } else {
      ctx.fillStyle = colAlpha(ink, 0.74);
      drawFittedText(ctx, `${fields.price}  ·  ${fields.footerNote}`, cx, h - pad - 8, mW - 12, 11, 8, fonts.meta);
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
