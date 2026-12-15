import { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2, Copy, Printer, Bookmark } from 'lucide-react';
import { getPosterDimensions, renderPosterToCanvas } from '../engine/ticketRenderer';
import { FILTER_PRESETS, getTemplateById } from '../data/templates';
import { TicketDocument, TicketFilterId, TicketOrientation } from '../types/ticket';

interface TicketPreviewCanvasProps {
  doc: TicketDocument;
  onChangeOrientation: (orientation: TicketOrientation) => void;
  onSelectFilter: (filterId: TicketFilterId, defaultSoftness: number) => void;
  onSave: () => void;
  onCopy: () => void;
  onPrint: () => void;
}

export function TicketPreviewCanvas({
  doc,
  onChangeOrientation,
  onSelectFilter,
  onSave,
  onCopy,
  onPrint,
}: TicketPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fontsReady, setFontsReady] = useState(false);
  const [zoom, setZoom] = useState<number>(100);
  const tpl = getTemplateById(doc.templateId);
  const activeOrientation: TicketOrientation = doc.orientation || tpl.orientation;
  const dims = getPosterDimensions(doc.poster.aspectRatio, doc);

  useEffect(() => {
    let active = true;
    document.fonts.ready.then(() => {
      if (active) setFontsReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderPosterToCanvas(canvas, doc, 1.5);
  }, [doc, fontsReady]);

  const isTransparent = doc.poster.aspectRatio === 'ticket-only';

  return (
    <div className="flex flex-col h-full bg-[#111114] rounded-xl border border-zinc-800/90 overflow-hidden">
      {/* Studio Canvas Top Toolbar */}
      <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-[#16161A] border-b border-zinc-800/90">
        <div className="flex items-center gap-2 text-xs text-zinc-400 min-w-0">
          <span className="font-medium text-zinc-100 truncate">{tpl.name}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular whitespace-nowrap shrink-0">
            {dims.w} × {dims.h} px
          </span>
          <div className="hidden md:inline-flex items-center p-0.5 ml-1 bg-[#0D0D0F] rounded-md border border-zinc-800 shrink-0">
            {(['horizontal', 'vertical'] as TicketOrientation[]).map((ori) => {
              const active = activeOrientation === ori;
              return (
                <button
                  key={ori}
                  type="button"
                  onClick={() => onChangeOrientation(ori)}
                  className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                    active
                      ? 'bg-zinc-100 text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {ori === 'horizontal' ? 'Horizontal' : 'Vertical'}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden sm:flex items-center gap-1 pr-2 mr-1 border-r border-zinc-800">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(60, z - 15))}
              aria-label="Zoom out"
              className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="w-11 text-center text-xs font-mono-tabular text-zinc-300">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(145, z + 15))}
              aria-label="Zoom in"
              className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(100)}
              aria-label="Reset zoom"
              className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-zinc-800/90 hover:bg-zinc-700/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy</span>
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-zinc-800/90 hover:bg-zinc-700/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>

          <button
            type="button"
            onClick={onSave}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-100 bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
        </div>
      </div>

      {/* Centered Poster / Ticket Stage */}
      <div
        className={`flex-1 flex items-center justify-center p-6 sm:p-8 overflow-auto ${
          isTransparent ? 'bg-checkerboard' : 'bg-[#0B0B0D]'
        }`}
      >
        <div
          className="transition-transform duration-150 ease-out flex items-center justify-center"
          style={{
            transform: `scale(${zoom / 100})`,
            transformOrigin: 'center center',
          }}
        >
          <canvas
            ref={canvasRef}
            className={`max-w-full max-h-[60vh] w-auto h-auto object-contain ${
              isTransparent
                ? ''
                : 'shadow-[0_24px_60px_rgba(0,0,0,0.65)] rounded-[2px]'
            }`}
          />
        </div>
      </div>

      {/* Quick Analog Filter Strip */}
      <div className="flex items-center gap-1.5 px-3.5 py-2.5 bg-[#16161A] border-t border-zinc-800/90 overflow-x-auto">
        {FILTER_PRESETS.map((preset) => {
          const active = doc.style.filter === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectFilter(preset.id, preset.defaultSoftness)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                  : 'bg-[#1D1D22] text-zinc-300 border-zinc-800 hover:border-zinc-600 hover:text-white'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-sm border border-white/20 shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${preset.swatchBg} 50%, ${preset.swatchAccent} 50%)`,
                }}
              />
              <span>{preset.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
