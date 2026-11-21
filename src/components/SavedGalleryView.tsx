import { Download, Trash2, ArrowLeft } from 'lucide-react';
import { getTemplateById } from '../data/templates';
import { SavedDesign } from '../types/ticket';
import { TemplateThumb } from './TemplateThumb';

interface SavedGalleryViewProps {
  items: SavedDesign[];
  onLoad: (design: SavedDesign) => void;
  onDelete: (id: string) => void;
  onDownload: (design: SavedDesign) => void;
  onBackToStudio: () => void;
}

export function SavedGalleryView({
  items,
  onLoad,
  onDelete,
  onDownload,
  onBackToStudio,
}: SavedGalleryViewProps) {
  return (
    <section className="max-w-[1280px] mx-auto px-6 py-8 space-y-8">
      <div className="space-y-1.5 max-w-2xl">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-100">
          Saved Poster Archive
        </h1>
        <p className="text-sm text-zinc-400 leading-relaxed">
          Re-open your customized tickets and travel tags in the studio or download print-ready PNGs.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="bg-[#151519] rounded-xl border border-zinc-800 p-12 text-center space-y-4 max-w-lg mx-auto">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-zinc-100">
              No saved posters yet
            </h2>
            <p className="text-sm text-zinc-400">
              Customize a ticket or luggage tag in the studio and click Save to keep it in your local archive.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToStudio}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-zinc-950 bg-zinc-100 hover:bg-white rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Studio</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => {
            const tpl = getTemplateById(item.document.templateId);
            const dateStr = new Date(item.createdAt).toLocaleDateString('en-US', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            });
            return (
              <div
                key={item.id}
                className="bg-[#151519] rounded-xl border border-zinc-800 overflow-hidden flex flex-col"
              >
                <div
                  onClick={() => onLoad(item)}
                  className="h-60 p-6 flex items-center justify-center overflow-hidden cursor-pointer"
                  style={{
                    backgroundColor:
                      item.document.poster.aspectRatio === 'ticket-only'
                        ? '#0B0B0D'
                        : item.document.poster.backdropColor,
                  }}
                >
                  <TemplateThumb
                    templateId={item.document.templateId}
                    customDoc={item.document}
                  />
                </div>

                <div className="p-4 border-t border-zinc-800/80 space-y-3">
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-100 truncate">
                      {item.name}
                    </h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {tpl.name} · {dateStr}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onLoad(item)}
                      className="flex-1 px-3 py-1.5 text-xs font-medium text-zinc-950 bg-zinc-100 hover:bg-white rounded-lg transition-colors cursor-pointer"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => onDownload(item)}
                      aria-label="Download"
                      className="p-2 text-zinc-200 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label="Delete"
                      className="p-2 text-zinc-400 bg-zinc-800 hover:bg-red-950/70 hover:text-red-300 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
