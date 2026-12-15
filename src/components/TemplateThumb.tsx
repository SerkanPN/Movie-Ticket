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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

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
    const el = containerRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '260px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;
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
        grainIntensity: 45,
        wearIntensity: 35,
        filter: 'none',
        filterIntensity: 0,
        softness: 14,
        showTape: Boolean(tpl.defaultShowTape),
        showShadow: true,
      },
      poster: { ...DEFAULT_POSTER_SETTINGS },
    };

    renderTicketToCanvas(canvas, doc, 0.72);
  }, [templateId, customDoc, fontsLoaded, isVisible]);

  const tpl = getTemplateById(templateId);

  return (
    <div ref={containerRef} className="w-full h-full flex items-center justify-center">
      {isVisible ? (
        <canvas
          ref={canvasRef}
          className={`max-h-full max-w-full object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.45)] ${className}`}
        />
      ) : (
        <div
          className="rounded opacity-70"
          style={{
            backgroundColor: tpl.defaultPalette.paper,
            width: tpl.orientation === 'horizontal' ? '78%' : '42%',
            height: tpl.orientation === 'horizontal' ? '55%' : '82%',
          }}
        />
      )}
    </div>
  );
}
