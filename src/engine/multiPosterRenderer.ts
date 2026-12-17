import {
  drawFittedText,
  drawFivePointStar,
  drawPaperFoldPatina,
  drawRule,
} from './designPrimitives';
import {
  EXACT_8_SLOT_GEOMETRY,
  SlotGeometry,
} from '../data/multiPosterPresets';
import { getTemplateById } from '../data/templates';
import {
  MultiPosterDocument,
  MultiPosterSlot,
  PosterAspectRatio,
  TicketDocument,
  TicketFilterId,
} from '../types/ticket';
import {
  applyAnalogFilterToCanvas,
  getPaperTextureCanvas,
  hexToRgb,
  renderTicketToCanvas,
  rgba,
} from './ticketRenderer';

export interface SlotBoundingBox {
  index: number;
  slotNumber: number; // 1 to 8
  id: string;
  orientation: 'horizontal' | 'vertical';
  x: number;
  y: number;
  w: number;
  h: number;
  isAssigned: boolean;
}

export function getMultiPosterDimensions(
  aspectRatio: PosterAspectRatio
): { w: number; h: number } {
  if (aspectRatio === '4:5') return { w: 1280, h: 1600 };
  if (aspectRatio === '1:1') return { w: 1400, h: 1400 };
  if (aspectRatio === '16:10') return { w: 1600, h: 1000 };
  // Default 3:4 portrait matching 1792x2400 reference image
  return { w: 1200, h: 1600 };
}

// Compute the exact pixel bounding boxes for Slots 1 to 8 based on exact reference geometry
export function calculateSlotPositions(
  doc: MultiPosterDocument,
  posterW: number,
  posterH: number
): SlotBoundingBox[] {
  const isVictorian = doc.settings.frameStyle === 'victorian-banner';
  const offsetX = isVictorian ? posterW * 0.056 : 0;
  const offsetY = isVictorian ? posterH * 0.168 : 0;
  const areaW = isVictorian ? posterW * 0.888 : posterW;
  const areaH = isVictorian ? posterH * 0.752 : posterH;

  return EXACT_8_SLOT_GEOMETRY.map((geom, idx) => {
    const slot = doc.slots[idx];
    const isAssigned = Boolean(slot && slot.isAssigned && slot.templateId);

    return {
      index: idx,
      slotNumber: geom.slotNumber,
      id: slot?.id || `slot-${geom.slotNumber}`,
      orientation: geom.orientation,
      x: offsetX + geom.normX * areaW,
      y: offsetY + geom.normY * areaH,
      w: geom.normW * areaW,
      h: geom.normH * areaH,
      isAssigned,
    };
  });
}

function slotToDocument(
  slot: MultiPosterSlot,
  globalSoftness: number,
  slotOrientation: 'horizontal' | 'vertical',
  globalFilter: TicketFilterId,
  globalFilterIntensity: number
): TicketDocument {
  const tplId = slot.templateId || 'crimson-premiere-24';
  const tpl = getTemplateById(tplId);
  const effectiveFilter =
    slot.style?.filter && slot.style.filter !== 'none'
      ? slot.style.filter
      : globalFilter;
  const effectiveIntensity =
    slot.style?.filter && slot.style.filter !== 'none'
      ? (slot.style.filterIntensity ?? 75)
      : globalFilterIntensity;

  return {
    templateId: tplId,
    orientation: slotOrientation,
    fields: {
      ...tpl.defaultFields,
      ...(slot.fields || {}),
    },
    style: {
      paperColor: slot.style?.paperColor || tpl.defaultPalette.paper,
      inkColor: slot.style?.inkColor || tpl.defaultPalette.ink,
      accentColor: slot.style?.accentColor || tpl.defaultPalette.accent,
      bandColor: slot.style?.bandColor || tpl.defaultPalette.band,
      grainIntensity: slot.style?.grainIntensity ?? 55,
      wearIntensity: slot.style?.wearIntensity ?? 35,
      filter: effectiveFilter,
      filterIntensity: effectiveIntensity,
      softness: globalSoftness > 0 ? globalSoftness : (slot.style?.softness ?? 14),
      showTape: slot.style?.showTape ?? Boolean(tpl.defaultShowTape),
      showShadow: true,
    },
    poster: {
      aspectRatio: 'ticket-only',
      backdropColor: '#ECE8DF',
      showFrameBorder: false,
      showCaption: false,
      captionTitle: '',
      captionMeta: '',
      ticketScale: 100,
    },
  };
}

// Draw arched text along an upward-curving quadratic/circular arc
function drawArchedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  arcBaseY: number,
  arcRadius: number,
  maxSpanAngle: number,
  fontSize: number,
  fontString: string,
  color: string
) {
  const clean = text.trim();
  if (!clean) return;
  ctx.save();
  ctx.font = fontString;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const chars = clean.split('');
  const widths = chars.map((ch) => Math.max(fontSize * 0.28, ctx.measureText(ch).width + 1.5));
  const totalWidth = widths.reduce((a, b) => a + b, 0);
  const idealAngle = totalWidth / arcRadius;
  const spanAngle = Math.min(maxSpanAngle, idealAngle);
  const scale = idealAngle > 0 ? spanAngle / idealAngle : 1;

  const arcOriginY = arcBaseY + arcRadius;
  let angle = -spanAngle / 2;

  for (let i = 0; i < chars.length; i++) {
    const charArc = (widths[i] * scale) / arcRadius;
    const midAngle = angle + charArc / 2;
    const px = centerX + Math.sin(midAngle) * arcRadius;
    const py = arcOriginY - Math.cos(midAngle) * arcRadius;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(midAngle);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();

    angle += charArc;
  }

  ctx.restore();
}

// Draw ornate corner scrollwork flourish
function drawCornerScroll(
  ctx: CanvasRenderingContext2D,
  cornerX: number,
  cornerY: number,
  dirX: number,
  dirY: number,
  ink: string
) {
  ctx.save();
  ctx.translate(cornerX, cornerY);
  ctx.scale(dirX, dirY);
  ctx.strokeStyle = rgba(ink, 0.78);
  ctx.fillStyle = rgba(ink, 0.14);
  ctx.lineWidth = 1.6;

  // Outer corner spiral bracket
  ctx.beginPath();
  ctx.moveTo(0, 62);
  ctx.bezierCurveTo(6, 20, 20, 6, 62, 0);
  ctx.bezierCurveTo(34, 8, 22, 22, 24, 42);
  ctx.bezierCurveTo(25, 52, 16, 56, 12, 48);
  ctx.stroke();

  // Inner spiral curl
  ctx.beginPath();
  ctx.moveTo(8, 28);
  ctx.bezierCurveTo(12, 12, 28, 8, 48, 12);
  ctx.bezierCurveTo(38, 18, 30, 26, 36, 34);
  ctx.bezierCurveTo(42, 40, 48, 34, 43, 28);
  ctx.stroke();

  // Rosette dot at inner corner
  ctx.beginPath();
  ctx.arc(16, 16, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

// Draw Victorian Cinema Banner frame matching reference 1792761854111_3b4494ea.jpg
function drawVictorianBannerFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  doc: MultiPosterDocument,
  backdropColor: string,
  matInk: string
) {
  const s = doc.settings;
  const cx = w / 2;
  const outerPad = 24;
  const innerPad = 42;

  // Subtle folded parchment patina across mat
  drawPaperFoldPatina(ctx, w, h, matInk, 48);

  // Double outer rules
  ctx.save();
  ctx.strokeStyle = rgba(matInk, 0.76);
  ctx.lineWidth = 2.2;
  ctx.strokeRect(outerPad, outerPad, w - outerPad * 2, h - outerPad * 2);
  ctx.strokeStyle = rgba(matInk, 0.48);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(innerPad, innerPad, w - innerPad * 2, h - innerPad * 2);
  ctx.restore();

  // Star-studded rail along left & right vertical edges
  const sideRailXLeft = (outerPad + innerPad) / 2;
  const sideRailXRight = w - sideRailXLeft;
  for (let py = 104; py <= h - 104; py += 20) {
    // Small middle break at crease
    if (Math.abs(py - h * 0.48) < 16) continue;
    drawFivePointStar(ctx, sideRailXLeft, py, 3.6, rgba(matInk, 0.72));
    drawFivePointStar(ctx, sideRailXRight, py, 3.6, rgba(matInk, 0.72));
  }

  // Star-studded rail along top & bottom edges (flanking center badges)
  const topStarY = (outerPad + innerPad) / 2;
  const botStarY = h - topStarY;
  for (let px = 100; px <= w * 0.41; px += 20) {
    drawFivePointStar(ctx, px, topStarY, 3.6, rgba(matInk, 0.72));
    drawFivePointStar(ctx, w - px, topStarY, 3.6, rgba(matInk, 0.72));
  }
  for (let px = 100; px <= w * 0.27; px += 20) {
    drawFivePointStar(ctx, px, botStarY, 3.6, rgba(matInk, 0.72));
    drawFivePointStar(ctx, w - px, botStarY, 3.6, rgba(matInk, 0.72));
  }

  // Ornamental scrollwork in all 4 corners
  drawCornerScroll(ctx, outerPad + 2, outerPad + 2, 1, 1, matInk);
  drawCornerScroll(ctx, w - outerPad - 2, outerPad + 2, -1, 1, matInk);
  drawCornerScroll(ctx, outerPad + 2, h - outerPad - 2, 1, -1, matInk);
  drawCornerScroll(ctx, w - outerPad - 2, h - outerPad - 2, -1, -1, matInk);

  // Top small plaque ("THE" or custom bannerTopTitle)
  const topWord = (s.bannerTopTitle ?? 'THE').trim().toUpperCase();
  if (topWord) {
    ctx.save();
    ctx.fillStyle = backdropColor;
    ctx.fillRect(cx - 58, outerPad - 4, 116, 30);
    ctx.fillStyle = rgba(matInk, 0.88);
    drawFittedText(ctx, topWord, cx, topStarY + 1, 96, 22, 12, (sz) => `700 ${sz}px "Oswald", sans-serif`);
    ctx.restore();
  }

  // Curved Ribbon Banner ("THE GOLDEN ERA OF CINEMA")
  const ribTopY = 58;
  const ribH = 62;
  const ribHalfW = Math.min(w * 0.37, 440);
  const ribCurveLift = 34;

  // Swallowtail folded ends on left and right
  ctx.save();
  ctx.strokeStyle = rgba(matInk, 0.86);
  ctx.lineWidth = 2;

  const drawRibbonTail = (side: -1 | 1) => {
    const xOuter = cx + side * (ribHalfW + 52);
    const xInner = cx + side * (ribHalfW - 6);
    const yStart = ribTopY + 34;
    ctx.fillStyle = backdropColor;
    ctx.beginPath();
    ctx.moveTo(xInner, yStart);
    ctx.lineTo(xOuter, yStart + 16);
    ctx.lineTo(xOuter - side * 18, yStart + 36);
    ctx.lineTo(xOuter + side * 4, yStart + 56);
    ctx.lineTo(xInner - side * 12, yStart + 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ribbon fold shadow triangle
    ctx.fillStyle = rgba(matInk, 0.2);
    ctx.beginPath();
    ctx.moveTo(xInner, yStart + ribH - 8);
    ctx.lineTo(cx + side * (ribHalfW - 22), yStart + ribH + 4);
    ctx.lineTo(cx + side * (ribHalfW - 14), yStart + ribH - 18);
    ctx.closePath();
    ctx.fill();
  };

  drawRibbonTail(-1);
  drawRibbonTail(1);

  // Main arched ribbon body
  ctx.fillStyle = backdropColor;
  ctx.beginPath();
  ctx.moveTo(cx - ribHalfW, ribTopY + 36);
  ctx.quadraticCurveTo(cx, ribTopY - ribCurveLift, cx + ribHalfW, ribTopY + 36);
  ctx.lineTo(cx + ribHalfW - 12, ribTopY + 36 + ribH);
  ctx.quadraticCurveTo(cx, ribTopY + ribH - ribCurveLift, cx - ribHalfW + 12, ribTopY + 36 + ribH);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner double hairline on ribbon
  ctx.strokeStyle = rgba(matInk, 0.45);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - ribHalfW + 8, ribTopY + 41);
  ctx.quadraticCurveTo(cx, ribTopY - ribCurveLift + 6, cx + ribHalfW - 8, ribTopY + 41);
  ctx.moveTo(cx - ribHalfW + 18, ribTopY + 31 + ribH);
  ctx.quadraticCurveTo(cx, ribTopY + ribH - ribCurveLift - 6, cx + ribHalfW - 18, ribTopY + 31 + ribH);
  ctx.stroke();
  ctx.restore();

  const bannerHeadline = (s.bannerMessage || 'THE GOLDEN ERA OF CINEMA').toUpperCase();
  const headlineSize = Math.max(24, Math.min(40, Math.floor(780 / Math.max(12, bannerHeadline.length))));
  drawArchedText(
    ctx,
    bannerHeadline,
    cx,
    ribTopY + 48,
    w * 1.12,
    0.66,
    headlineSize,
    `700 ${headlineSize}px "Oswald", sans-serif`,
    rgba(matInk, 0.92)
  );

  // Arched subtitle under ribbon + 5 stars
  const subText = (s.bannerSubtext || 'A CELEBRATION OF MOVIE MAGIC • 1975–1985').toUpperCase();
  drawArchedText(
    ctx,
    subText,
    cx,
    ribTopY + ribH + 54,
    w * 1.15,
    0.58,
    17,
    '600 17px "Oswald", "Archivo", sans-serif',
    rgba(matInk, 0.85)
  );

  for (let i = -2; i <= 2; i++) {
    drawFivePointStar(ctx, cx + i * 24, ribTopY + ribH + 86, i === 0 ? 7.2 : 5.6, rgba(matInk, 0.82));
  }

  // Bottom chamfered collection plaque
  const plqW = Math.min(w * 0.46, 540);
  const plqH = 68;
  const plqX = cx - plqW / 2;
  const plqY = h - 78;
  const ch = 10;

  ctx.save();
  ctx.fillStyle = backdropColor;
  ctx.strokeStyle = rgba(matInk, 0.85);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(plqX + ch, plqY);
  ctx.lineTo(plqX + plqW - ch, plqY);
  ctx.lineTo(plqX + plqW, plqY + ch);
  ctx.lineTo(plqX + plqW, plqY + plqH - ch);
  ctx.lineTo(plqX + plqW - ch, plqY + plqH);
  ctx.lineTo(plqX + ch, plqY + plqH);
  ctx.lineTo(plqX, plqY + plqH - ch);
  ctx.lineTo(plqX, plqY + ch);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = rgba(matInk, 0.4);
  ctx.lineWidth = 1;
  ctx.strokeRect(plqX + 6, plqY + 6, plqW - 12, plqH - 12);

  drawFivePointStar(ctx, plqX + 20, plqY + plqH / 2, 4.2, rgba(matInk, 0.8));
  drawFivePointStar(ctx, plqX + plqW - 20, plqY + plqH / 2, 4.2, rgba(matInk, 0.8));

  ctx.fillStyle = rgba(matInk, 0.92);
  drawFittedText(
    ctx,
    (s.bottomName || 'CLASSIC TICKET COLLECTION').toUpperCase(),
    cx,
    plqY + 26,
    plqW - 56,
    24,
    13,
    (sz) => `700 ${sz}px "Oswald", sans-serif`
  );
  ctx.fillStyle = rgba(matInk, 0.78);
  drawFittedText(
    ctx,
    (s.bottomSubtext || 'A NOSTALGIC TRIBUTE TO THE SILVER SCREEN').toUpperCase(),
    cx,
    plqY + 50,
    plqW - 56,
    13,
    9,
    (sz) => `600 ${sz}px "Archivo", sans-serif`
  );
  ctx.restore();

  // Subtle etched cinema ornaments tucked under the ribbon wings (clear of all 8 slots)
  ctx.save();
  ctx.strokeStyle = rgba(matInk, 0.32);
  ctx.fillStyle = rgba(matInk, 0.14);
  ctx.lineWidth = 1.4;

  // Left: Vintage film reel with trailing strip
  const reelX = 88;
  const reelY = 232;
  ctx.beginPath();
  ctx.arc(reelX, reelY, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(reelX, reelY, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.arc(reelX + Math.cos(a) * 16, reelY + Math.sin(a) * 16, 4.2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(reelX + 20, reelY + 16);
  ctx.quadraticCurveTo(reelX + 42, reelY + 26, reelX + 56, reelY + 14);
  ctx.stroke();

  // Right: Vintage cinema spotlight & projector flare
  const spotX = w - 88;
  const spotY = 232;
  ctx.beginPath();
  ctx.ellipse(spotX, spotY, 20, 14, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(spotX - 16, spotY - 6);
  ctx.lineTo(spotX - 42, spotY - 18);
  ctx.moveTo(spotX - 18, spotY + 4);
  ctx.lineTo(spotX - 46, spotY + 10);
  ctx.stroke();
  ctx.restore();
}

// Draw an authentic unassigned placeholder slot (dashed box, badge with slot number 1-8, orientation)
function drawEmptySlotPlaceholder(
  ctx: CanvasRenderingContext2D,
  box: SlotBoundingBox,
  geom: SlotGeometry,
  isSelected: boolean,
  matInk: string,
  isDarkMat: boolean
) {
  ctx.save();

  const radius = 10;
  const x = box.x;
  const y = box.y;
  const w = box.w;
  const h = box.h;

  // 1. Subtle warm background fill
  ctx.fillStyle = isDarkMat ? 'rgba(255, 255, 255, 0.035)' : 'rgba(24, 18, 12, 0.035)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();

  // 2. Dashed placeholder outline
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.lineWidth = isSelected ? 2.5 : 1.8;
  ctx.strokeStyle = isSelected
    ? '#D97706'
    : isDarkMat
    ? 'rgba(255, 255, 255, 0.28)'
    : 'rgba(30, 24, 18, 0.32)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.stroke();
  ctx.restore();

  // 3. Corner tick marks (vintage blueprints / ticket markers)
  const tickLen = 14;
  ctx.strokeStyle = isSelected
    ? '#F59E0B'
    : isDarkMat
    ? 'rgba(255, 255, 255, 0.45)'
    : 'rgba(30, 24, 18, 0.45)';
  ctx.lineWidth = 2;

  // Top-left
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 4 + tickLen);
  ctx.lineTo(x + 4, y + 4);
  ctx.lineTo(x + 4 + tickLen, y + 4);
  // Top-right
  ctx.moveTo(x + w - 4 - tickLen, y + 4);
  ctx.lineTo(x + w - 4, y + 4);
  ctx.lineTo(x + w - 4, y + 4 + tickLen);
  // Bottom-left
  ctx.moveTo(x + 4, y + h - 4 - tickLen);
  ctx.lineTo(x + 4, y + h - 4);
  ctx.lineTo(x + 4 + tickLen, y + h - 4);
  // Bottom-right
  ctx.moveTo(x + w - 4 - tickLen, y + h - 4);
  ctx.lineTo(x + w - 4, y + h - 4);
  ctx.lineTo(x + w - 4, y + h - 4 - tickLen);
  ctx.stroke();

  // 4. Center Number Badge (1, 2, 3, 4, 5, 6, 7, 8)
  const cx = x + w / 2;
  const isCompact = h < 230;
  const badgeR = isCompact ? 20 : 26;
  const badgeY = isCompact ? y + h / 2 - 12 : y + h / 2 - 20;

  // Badge background circle
  ctx.fillStyle = isSelected
    ? '#FEF3C7'
    : isDarkMat
    ? '#2A2A30'
    : '#F4EFE6';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.12)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;

  ctx.beginPath();
  ctx.arc(cx, badgeY, badgeR, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = isSelected
    ? '#D97706'
    : isDarkMat
    ? 'rgba(255, 255, 255, 0.4)'
    : 'rgba(30, 24, 18, 0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Slot number text
  ctx.fillStyle = isSelected ? '#92400E' : matInk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${isCompact ? '18px' : '24px'} "Fraunces", "Oswald", serif`;
  ctx.fillText(String(box.slotNumber), cx, badgeY);

  // 5. Orientation Badge Pill
  const pillY = badgeY + badgeR + (isCompact ? 15 : 20);
  const oriLabel = geom.orientation === 'horizontal' ? 'HORIZONTAL TICKET' : 'VERTICAL TICKET';

  ctx.font = '700 10.5px "IBM Plex Mono", monospace';
  const textMetrics = ctx.measureText(oriLabel);
  const pillW = textMetrics.width + 14;
  const pillH = 19;

  ctx.fillStyle = isSelected
    ? 'rgba(217, 119, 6, 0.15)'
    : isDarkMat
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(30, 24, 18, 0.08)';
  ctx.beginPath();
  ctx.roundRect(cx - pillW / 2, pillY - pillH / 2, pillW, pillH, 4);
  ctx.fill();

  ctx.fillStyle = isSelected ? '#B45309' : rgba(matInk, 0.75);
  ctx.fillText(oriLabel, cx, pillY);

  // 6. Action instruction
  if (!isCompact) {
    ctx.fillStyle = isSelected ? '#D97706' : rgba(matInk, 0.55);
    ctx.font = '600 11.5px sans-serif';
    ctx.fillText('+ Click to choose ticket', cx, pillY + 21);
  }

  // 7. Active selection glow
  if (isSelected) {
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x - 2, y - 2, w + 4, h + 4, radius + 2);
    ctx.stroke();
  }

  ctx.restore();
}

// Draw a subtle corner chip on assigned tickets showing "Slot #"
function drawAssignedSlotChip(
  ctx: CanvasRenderingContext2D,
  slotNumber: number,
  x: number,
  y: number,
  isSelected: boolean,
  _matInk: string
) {
  ctx.save();
  const chipR = 14;
  const cx = x + chipR + 6;
  const cy = y + chipR + 6;

  ctx.fillStyle = isSelected ? '#F59E0B' : '#1C1917';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;

  ctx.beginPath();
  ctx.arc(cx, cy, chipR, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = isSelected ? '#FEF3C7' : '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = isSelected ? '#1C1917' : '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 12px "Fraunces", "Oswald", sans-serif';
  ctx.fillText(String(slotNumber), cx, cy);

  ctx.restore();
}

export function renderMultiPosterToCanvas(
  canvas: HTMLCanvasElement,
  doc: MultiPosterDocument,
  exportScale = 1,
  selectedSlotIndex = -1
): SlotBoundingBox[] {
  const { w, h } = getMultiPosterDimensions(doc.settings.aspectRatio);

  canvas.width = Math.round(w * exportScale);
  canvas.height = Math.round(h * exportScale);

  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const backdropColor = doc.settings.backdropColor || '#ECE8DF';
  const { r, g, b } = hexToRgb(backdropColor);
  const isDarkMat = r * 0.299 + g * 0.587 + b * 0.114 < 128;
  const matInk = isDarkMat ? '#EAE8E2' : '#2B2219';

  const filterId = doc.settings.filter ?? 'none';
  const filterIntensity = doc.settings.filterIntensity ?? 75;

  // 1. Render archival mat + optional Victorian/Gallery frame on offscreen matCanvas & apply analog filter ONLY to mat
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
      backdropColor,
      36,
      doc.settings.frameStyle === 'victorian-banner' ? 42 : 0,
      'multi-poster-mat'
    );
    matCtx.drawImage(bgCanvas, 0, 0);

    if (doc.settings.frameStyle === 'victorian-banner') {
      drawVictorianBannerFrame(matCtx, w, h, doc, backdropColor, matInk);
    } else if (doc.settings.showFrameBorder || doc.settings.frameStyle === 'gallery-border') {
      matCtx.save();
      matCtx.strokeStyle = rgba(matInk, 0.28);
      matCtx.lineWidth = 2;
      matCtx.strokeRect(28, 28, w - 56, h - 56);
      matCtx.strokeStyle = rgba(matInk, 0.14);
      matCtx.lineWidth = 1;
      matCtx.strokeRect(36, 36, w - 72, h - 72);
      matCtx.restore();
    }

    matCtx.restore();

    if (filterId !== 'none' && filterIntensity > 0) {
      applyAnalogFilterToCanvas(matCanvas, filterId, filterIntensity, false);
    }
    ctx.drawImage(matCanvas, 0, 0);
  }

  ctx.save();
  ctx.scale(exportScale, exportScale);

  // 2. Calculate slot layout coordinates
  const boxes = calculateSlotPositions(doc, w, h);

  // 3. Render each slot (Placeholder or Assigned Ticket with pixel-accurate analog grading)
  boxes.forEach((box) => {
    const slot = doc.slots[box.index];
    const geom = EXACT_8_SLOT_GEOMETRY[box.index];
    const isSelected = box.index === selectedSlotIndex;

    if (!slot || !slot.isAssigned || !slot.templateId) {
      drawEmptySlotPlaceholder(ctx, box, geom, isSelected, matInk, isDarkMat);
      return;
    }

    const slotDoc = slotToDocument(
      slot,
      doc.settings.softness,
      box.orientation,
      filterId,
      filterIntensity
    );
    const ticketOffscreen = document.createElement('canvas');
    const scaleFactor = Math.max(exportScale, 2.0);
    renderTicketToCanvas(ticketOffscreen, slotDoc, scaleFactor, true);

    if (ticketOffscreen.width === 0 || ticketOffscreen.height === 0) return;

    const ticketAspect = ticketOffscreen.width / ticketOffscreen.height;
    const slotAspect = box.w / box.h;

    let drawW = box.w;
    let drawH = box.h;

    if (ticketAspect > slotAspect) {
      drawW = box.w;
      drawH = box.w / ticketAspect;
    } else {
      drawH = box.h;
      drawW = box.h * ticketAspect;
    }

    ctx.save();
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;

    ctx.translate(cx, cy);

    ctx.shadowColor = isDarkMat ? 'rgba(0, 0, 0, 0.65)' : 'rgba(18, 14, 10, 0.28)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 12;

    ctx.drawImage(
      ticketOffscreen,
      -drawW / 2,
      -drawH / 2,
      drawW,
      drawH
    );

    ctx.restore();

    if (doc.settings.showSlotNumbers) {
      const chipLeft = cx - drawW / 2;
      const chipTop = cy - drawH / 2;
      drawAssignedSlotChip(ctx, box.slotNumber, chipLeft, chipTop, isSelected, matInk);
    }

    if (isSelected) {
      ctx.save();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(cx - drawW / 2 - 2, cy - drawH / 2 - 2, drawW + 4, drawH + 4);
      ctx.restore();
    }
  });

  ctx.restore();

  // Keep drawRule referenced cleanly
  void drawRule;

  return boxes;
}
