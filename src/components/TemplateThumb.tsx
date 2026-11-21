import { useEffect, useRef, useState } from 'react';
import { renderTicketToCanvas } from '../engine/ticketRenderer';
import { DEFAULT_POSTER_SETTINGS, getTemplateById } from '../data/templates';
import { TicketDocument, TicketTemplateId } from '../types/ticket';

interface TemplateThumbProps {
  templateId: TicketTemplateId;
  customDoc?: TicketDocument;
  className?: string;
}

export function TemplateThumb({ templateId, customDoc, className = '' }: TemplateThumbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    document.fonts.ready.then(() => {
      if (mounted) setFontsLoaded(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const tpl = getTemplateById(templateId);
    const doc: TicketDocument = customDoc ?? {
      templateId: tpl.id,
      fields: { ...tpl.defaultFields },
      style: {
        paperColor: tpl.defaultPalette.paper,
        inkColor: tpl.defaultPalette.ink,
        accentColor: tpl.defaultPalette.accent,
        bandColor: tpl.defaultPalette.band,
        grainIntensity: 55,
        wearIntensity: 35,
        filter: 'none',
        filterIntensity: 0,
        softness: 18,
        showTape: Boolean(tpl.defaultShowTape),
        showShadow: true,
      },
      poster: { ...DEFAULT_POSTER_SETTINGS },
    };

    renderTicketToCanvas(canvas, doc, 0.75);
  }, [templateId, customDoc, fontsLoaded]);

  return (
    <canvas
      ref={canvasRef}
      className={`max-h-full max-w-full object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.45)] ${className}`}
    />
  );
}
