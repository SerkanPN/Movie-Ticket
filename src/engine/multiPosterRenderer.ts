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
  return EXACT_8_SLOT_GEOMETRY.map((geom, idx) => {
    const slot = doc.slots[idx];
    const isAssigned = Boolean(slot && slot.isAssigned && slot.templateId);

    return {
      index: idx,
      slotNumber: geom.slotNumber,
      id: slot?.id || `slot-${geom.slotNumber}`,
      orientation: geom.orientation,
      x: geom.normX * posterW,
      y: geom.normY * posterH,
      w: geom.normW * posterW,
      h: geom.normH * posterH,
      isAssigned,
    };
  });
}

function slotToDocument(
  slot: MultiPosterSlot,
  globalSoftness: number,
  slotOrientation: 'horizontal' | 'vertical'
): TicketDocument {
  const tplId = slot.templateId || 'crimson-premiere-24';
  const tpl = getTemplateById(tplId);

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
      filter: slot.style?.filter || 'none',
      filterIntensity: slot.style?.filterIntensity ?? 75,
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
  const isCompact = h < 250;
  const badgeR = isCompact ? 22 : 28;
  const badgeY = isCompact ? y + h / 2 - 14 : y + h / 2 - 22;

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
  ctx.font = `800 ${isCompact ? '20px' : '26px'} "Fraunces", "Oswald", serif`;
  ctx.fillText(String(box.slotNumber), cx, badgeY);

  // 5. Orientation Badge Pill
  const pillY = badgeY + badgeR + (isCompact ? 16 : 22);
  const oriLabel = geom.orientation === 'horizontal' ? 'HORIZONTAL TICKET' : 'VERTICAL TICKET';

  ctx.font = '700 11px "IBM Plex Mono", monospace';
  const textMetrics = ctx.measureText(oriLabel);
  const pillW = textMetrics.width + 16;
  const pillH = 20;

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
    ctx.font = '600 12px sans-serif';
    ctx.fillText('+ Click to choose ticket', cx, pillY + 22);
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
  matInk: string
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

  ctx.save();
  ctx.scale(exportScale, exportScale);

  // 1. Archival museum paper mat backdrop (warm cream paper texture matching user's photo #ECE8DF)
  const backdropColor = doc.settings.backdropColor || '#ECE8DF';
  const bgCanvas = getPaperTextureCanvas(
    w,
    h,
    backdropColor,
    34,
    0,
    'multi-poster-mat'
  );
  ctx.drawImage(bgCanvas, 0, 0);

  const { r, g, b } = hexToRgb(backdropColor);
  const isDarkMat = r * 0.299 + g * 0.587 + b * 0.114 < 128;
  const matInk = isDarkMat ? '#EAE8E2' : '#1C1917';

  // 2. Optional fine border
  if (doc.settings.showFrameBorder) {
    ctx.save();
    ctx.strokeStyle = rgba(matInk, 0.28);
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, w - 56, h - 56);
    ctx.strokeStyle = rgba(matInk, 0.14);
    ctx.lineWidth = 1;
    ctx.strokeRect(36, 36, w - 72, h - 72);
    ctx.restore();
  }

  // 3. Calculate slot layout coordinates
  const boxes = calculateSlotPositions(doc, w, h);

  // 4. Render each slot (Placeholder or Assigned Ticket)
  boxes.forEach((box) => {
    const slot = doc.slots[box.index];
    const geom = EXACT_8_SLOT_GEOMETRY[box.index];
    const isSelected = box.index === selectedSlotIndex;

    // CASE A: UNASSIGNED SLOT -> Render placeholder with numbered badge 1 to 8
    if (!slot || !slot.isAssigned || !slot.templateId) {
      drawEmptySlotPlaceholder(ctx, box, geom, isSelected, matInk, isDarkMat);
      return;
    }

    // CASE B: ASSIGNED SLOT -> Render ticket preserving authentic aspect ratio without distortion!
    const slotDoc = slotToDocument(slot, doc.settings.softness, box.orientation);
    const ticketOffscreen = document.createElement('canvas');
    const scaleFactor = Math.max(exportScale, 2.0);
    renderTicketToCanvas(ticketOffscreen, slotDoc, scaleFactor);

    if (ticketOffscreen.width === 0 || ticketOffscreen.height === 0) return;

    // FIT PRESERVING ASPECT RATIO (NO SQUASHING, NO STRETCHING)
    const ticketAspect = ticketOffscreen.width / ticketOffscreen.height;
    const slotAspect = box.w / box.h;

    let drawW = box.w;
    let drawH = box.h;

    if (ticketAspect > slotAspect) {
      // Wider than slot
      drawW = box.w;
      drawH = box.w / ticketAspect;
    } else {
      // Taller than slot
      drawH = box.h;
      drawW = box.h * ticketAspect;
    }

    ctx.save();
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;

    ctx.translate(cx, cy);

    // Directional photographic drop shadow matching the user's reference photograph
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

    // Subtle corner chip with slot number (if enabled)
    if (doc.settings.showSlotNumbers) {
      const chipLeft = cx - drawW / 2;
      const chipTop = cy - drawH / 2;
      drawAssignedSlotChip(ctx, box.slotNumber, chipLeft, chipTop, isSelected, matInk);
    }

    // Active selection border around ticket
    if (isSelected) {
      ctx.save();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(cx - drawW / 2 - 2, cy - drawH / 2 - 2, drawW + 4, drawH + 4);
      ctx.restore();
    }
  });

  ctx.restore();

  // 5. Global analog filter grading (Retro, Vintage, Noir B&W, Sepia, Atmospheric, etc.)
  const filterId = doc.settings.filter ?? 'none';
  const filterIntensity = doc.settings.filterIntensity ?? 75;
  if (filterId !== 'none' && filterIntensity > 0) {
    applyAnalogFilterToCanvas(canvas, filterId, filterIntensity, false);
  }

  return boxes;
}
