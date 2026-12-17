import { useCallback, useEffect, useState } from 'react';
import { Download, Check } from 'lucide-react';
import { EditorSidebar } from './components/EditorSidebar';
import { MultiPosterStudio } from './components/MultiPosterStudio';
import { SavedGalleryView } from './components/SavedGalleryView';
import { TemplateGalleryView } from './components/TemplateGalleryView';
import { TemplateStrip } from './components/TemplateStrip';
import { TicketPreviewCanvas } from './components/TicketPreviewCanvas';
import { CURATED_MULTI_POSTERS } from './data/multiPosterPresets';
import {
  CATEGORY_PRESETS,
  DEFAULT_POSTER_SETTINGS,
  TICKET_TEMPLATES,
  getTemplateById,
} from './data/templates';
import { renderMultiPosterToCanvas } from './engine/multiPosterRenderer';
import { renderPosterToCanvas } from './engine/ticketRenderer';
import {
  EventCategory,
  MultiPosterDocument,
  PosterSettings,
  SavedDesign,
  TicketDocument,
  TicketFields,
  TicketFilterId,
  TicketOrientation,
  TicketStyle,
  TicketTemplateId,
} from './types/ticket';

type ActiveView = 'studio' | 'multi-poster' | 'templates' | 'saved';

const STORAGE_KEY = 'podsypro_saved_designs_v1';
const LEGACY_STORAGE_KEY = 'stubpress_saved_designs_v1';

function createInitialDocument(templateId: TicketTemplateId): TicketDocument {
  const tpl = getTemplateById(templateId);
  return {
    templateId: tpl.id,
    orientation: tpl.orientation,
    fields: { ...tpl.defaultFields },
    style: {
      paperColor: tpl.defaultPalette.paper,
      inkColor: tpl.defaultPalette.ink,
      accentColor: tpl.defaultPalette.accent,
      bandColor: tpl.defaultPalette.band,
      grainIntensity: 55,
      wearIntensity: 35,
      filter: 'none',
      filterIntensity: 75,
      softness: 18,
      showTape: Boolean(tpl.defaultShowTape),
      showShadow: true,
    },
    poster: { ...DEFAULT_POSTER_SETTINGS },
  };
}

export default function App() {
  const [view, setView] = useState<ActiveView>('studio');
  const [doc, setDoc] = useState<TicketDocument>(() =>
    createInitialDocument(TICKET_TEMPLATES[0].id)
  );
  const [multiDoc, setMultiDoc] = useState<MultiPosterDocument>(() =>
    JSON.parse(JSON.stringify(CURATED_MULTI_POSTERS[0]))
  );
  const [hasCustomEdits, setHasCustomEdits] = useState(false);
  const [savedItems, setSavedItems] = useState<SavedDesign[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedDesign[]) : [];
    } catch {
      return [];
    }
  });
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedItems]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2400);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const handleSelectTemplate = (id: TicketTemplateId) => {
    const tpl = getTemplateById(id);
    const currentGroup = getTemplateById(doc.templateId).group;
    const switchedGroup = tpl.group !== currentGroup;

    setDoc((prev) => ({
      templateId: tpl.id,
      orientation: tpl.orientation,
      fields:
        hasCustomEdits && !switchedGroup
          ? { ...prev.fields }
          : { ...tpl.defaultFields },
      style: {
        paperColor: tpl.defaultPalette.paper,
        inkColor: tpl.defaultPalette.ink,
        accentColor: tpl.defaultPalette.accent,
        bandColor: tpl.defaultPalette.band,
        grainIntensity: prev.style.grainIntensity,
        wearIntensity: prev.style.wearIntensity,
        filter: prev.style.filter,
        filterIntensity: prev.style.filterIntensity,
        softness: prev.style.softness,
        showTape: Boolean(tpl.defaultShowTape),
        showShadow: prev.style.showShadow,
      },
      poster: { ...prev.poster },
    }));
    if (switchedGroup) {
      setHasCustomEdits(false);
    }
    setView('studio');
  };

  const handleUpdateFields = (patch: Partial<TicketFields>) => {
    setHasCustomEdits(true);
    setDoc((prev) => ({
      ...prev,
      fields: { ...prev.fields, ...patch },
    }));
  };

  const handleUpdateStyle = (patch: Partial<TicketStyle>) => {
    setDoc((prev) => ({
      ...prev,
      style: { ...prev.style, ...patch },
    }));
  };

  const handleSelectFilter = (filterId: TicketFilterId, defaultSoftness: number) => {
    setDoc((prev) => ({
      ...prev,
      style: {
        ...prev.style,
        filter: filterId,
        softness: filterId === 'none' ? 12 : defaultSoftness,
        filterIntensity: prev.style.filterIntensity || 75,
      },
    }));
  };

  const handleUpdatePoster = (patch: Partial<PosterSettings>) => {
    setDoc((prev) => ({
      ...prev,
      poster: { ...prev.poster, ...patch },
    }));
  };

  const handleChangeOrientation = (orientation: TicketOrientation) => {
    setDoc((prev) => ({
      ...prev,
      orientation,
    }));
  };

  const handleApplyPreset = (category: EventCategory) => {
    const preset = CATEGORY_PRESETS[category];
    setHasCustomEdits(true);

    const targetGroup =
      category === 'theater' || category === 'festival' ? 'concert' : category;
    const currentTpl = getTemplateById(doc.templateId);

    if (currentTpl.group !== targetGroup) {
      const firstMatch = TICKET_TEMPLATES.find((t) => t.group === targetGroup);
      if (firstMatch) {
        setDoc((prev) => ({
          templateId: firstMatch.id,
          orientation: firstMatch.orientation,
          fields: {
            ...firstMatch.defaultFields,
            ...(category !== targetGroup ? preset : {}),
            category,
          },
          style: {
            ...prev.style,
            paperColor: firstMatch.defaultPalette.paper,
            inkColor: firstMatch.defaultPalette.ink,
            accentColor: firstMatch.defaultPalette.accent,
            bandColor: firstMatch.defaultPalette.band,
            showTape: Boolean(firstMatch.defaultShowTape),
          },
          poster: { ...prev.poster },
        }));
        return;
      }
    }

    setDoc((prev) => ({
      ...prev,
      fields: {
        ...prev.fields,
        ...preset,
        category,
      },
    }));
  };

  const handleReset = () => {
    setHasCustomEdits(false);
    setDoc(createInitialDocument(doc.templateId));
  };

  const exportDocumentAsPng = async (targetDoc: TicketDocument) => {
    setIsExporting(true);
    try {
      await document.fonts.ready;
      const offscreen = document.createElement('canvas');
      renderPosterToCanvas(offscreen, targetDoc, 2.5);

      const blob = await new Promise<Blob | null>((resolve) =>
        offscreen.toBlob(resolve, 'image/png')
      );
      if (!blob) return;

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeTitle = (targetDoc.fields.title || 'ticket-poster')
        .toLowerCase()
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-|-$/g, '');
      a.href = url;
      a.download = `podsypro-${safeTitle || 'poster'}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setIsExporting(false);
    }
  };

  const exportMultiPosterAsPng = async (targetDoc: MultiPosterDocument) => {
    setIsExporting(true);
    try {
      await document.fonts.ready;
      const offscreen = document.createElement('canvas');
      renderMultiPosterToCanvas(offscreen, targetDoc, 2.5);

      const blob = await new Promise<Blob | null>((resolve) =>
        offscreen.toBlob(resolve, 'image/png')
      );
      if (!blob) return;

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeTitle = (
        targetDoc.settings.headerTitle ||
        targetDoc.title ||
        'multi-poster'
      )
        .toLowerCase()
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-|-$/g, '');
      a.href = url;
      a.download = `podsypro-${safeTitle || 'sheet'}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyImage = async () => {
    try {
      await document.fonts.ready;
      const offscreen = document.createElement('canvas');
      renderPosterToCanvas(offscreen, doc, 2);
      const blob = await new Promise<Blob | null>((resolve) =>
        offscreen.toBlob(resolve, 'image/png')
      );
      if (!blob || !navigator.clipboard?.write) {
        await exportDocumentAsPng(doc);
        return;
      }
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast('Copied single poster to clipboard');
    } catch {
      await exportDocumentAsPng(doc);
    }
  };

  const handleCopyMultiImage = async () => {
    try {
      await document.fonts.ready;
      const offscreen = document.createElement('canvas');
      renderMultiPosterToCanvas(offscreen, multiDoc, 2);
      const blob = await new Promise<Blob | null>((resolve) =>
        offscreen.toBlob(resolve, 'image/png')
      );
      if (!blob || !navigator.clipboard?.write) {
        await exportMultiPosterAsPng(multiDoc);
        return;
      }
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast('Copied multi-poster to clipboard');
    } catch {
      await exportMultiPosterAsPng(multiDoc);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSaveToArchive = () => {
    const newItem: SavedDesign = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
      name: doc.fields.title.trim() || 'Untitled Poster',
      type: 'single',
      document: JSON.parse(JSON.stringify(doc)) as TicketDocument,
    };
    setSavedItems((prev) => [newItem, ...prev]);
    showToast('Saved to collection');
  };

  const handleSaveMultiToArchive = () => {
    const newItem: SavedDesign = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
      name:
        multiDoc.settings.headerTitle ||
        multiDoc.title ||
        `Multi-Poster (${multiDoc.slots.length} items)`,
      type: 'multi',
      document: JSON.parse(JSON.stringify(doc)) as TicketDocument,
      multiDocument: JSON.parse(JSON.stringify(multiDoc)) as MultiPosterDocument,
    };
    setSavedItems((prev) => [newItem, ...prev]);
    showToast('Saved multi-poster to collection');
  };

  const handleLoadSaved = (design: SavedDesign) => {
    if (design.type === 'multi' && design.multiDocument) {
      setMultiDoc(JSON.parse(JSON.stringify(design.multiDocument)) as MultiPosterDocument);
      setView('multi-poster');
      showToast('Loaded multi-poster sheet');
      return;
    }

    setHasCustomEdits(true);
    const loaded = JSON.parse(JSON.stringify(design.document)) as TicketDocument;
    loaded.style.filter = loaded.style.filter ?? 'none';
    loaded.style.filterIntensity = loaded.style.filterIntensity ?? 75;
    loaded.style.softness = loaded.style.softness ?? 18;
    setDoc(loaded);
    setView('studio');
  };

  const handleDeleteSaved = (id: string) => {
    setSavedItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0D0F] text-zinc-100">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#131316]/95 backdrop-blur-xs border-b border-zinc-800/90 print:hidden">
        <div className="max-w-[1440px] mx-auto px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => setView('studio')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-zinc-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            PodsyPro Ticket Creator
          </button>

          {/* Zone 2: Navigation Links */}
          <nav className="flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setView('studio')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'studio'
                  ? 'border-zinc-100 text-zinc-100'
                  : 'border-transparent text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Studio
            </button>

            <button
              type="button"
              onClick={() => setView('multi-poster')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                view === 'multi-poster'
                  ? 'border-amber-400 text-amber-300'
                  : 'border-transparent text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <span>Multi-Poster</span>
              <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-semibold uppercase">
                Sheet
              </span>
            </button>

            <button
              type="button"
              onClick={() => setView('templates')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'templates'
                  ? 'border-zinc-100 text-zinc-100'
                  : 'border-transparent text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Templates
            </button>

            <button
              type="button"
              onClick={() => setView('saved')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'saved'
                  ? 'border-zinc-100 text-zinc-100'
                  : 'border-transparent text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Collection{savedItems.length > 0 ? ` (${savedItems.length})` : ''}
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                if (view === 'multi-poster') {
                  exportMultiPosterAsPng(multiDoc);
                } else {
                  exportDocumentAsPng(doc);
                }
              }}
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-zinc-950 bg-zinc-100 hover:bg-white disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {isExporting
                  ? 'Exporting...'
                  : view === 'multi-poster'
                  ? 'Export Poster Sheet'
                  : 'Export PNG'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {view === 'studio' && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch lg:h-[calc(100vh-116px)] min-h-[650px]">
              {/* Left/Center Stage: Live Preview + Quick Template Strip */}
              <div className="lg:col-span-8 flex flex-col gap-4 h-full min-h-[520px]">
                <div className="flex-1 min-h-0">
                  <TicketPreviewCanvas
                    doc={doc}
                    onChangeOrientation={handleChangeOrientation}
                    onSelectFilter={handleSelectFilter}
                    onSave={handleSaveToArchive}
                    onCopy={handleCopyImage}
                    onPrint={handlePrint}
                  />
                </div>
                <div className="shrink-0 print:hidden">
                  <TemplateStrip
                    activeTemplateId={doc.templateId}
                    onSelectTemplate={handleSelectTemplate}
                  />
                </div>
              </div>

              {/* Right Column: Studio Inspector */}
              <div className="lg:col-span-4 h-full min-h-[540px] print:hidden">
                <EditorSidebar
                  doc={doc}
                  onUpdateFields={handleUpdateFields}
                  onUpdateStyle={handleUpdateStyle}
                  onChangeOrientation={handleChangeOrientation}
                  onSelectFilter={handleSelectFilter}
                  onUpdatePoster={handleUpdatePoster}
                  onApplyPreset={handleApplyPreset}
                  onReset={handleReset}
                  onOpenMultiPoster={() => setView('multi-poster')}
                />
              </div>
            </div>
          </div>
        )}

        {view === 'multi-poster' && (
          <MultiPosterStudio
            doc={multiDoc}
            savedItems={savedItems}
            onUpdateDoc={setMultiDoc}
            onSave={handleSaveMultiToArchive}
            onCopy={handleCopyMultiImage}
            onPrint={handlePrint}
          />
        )}

        {view === 'templates' && (
          <TemplateGalleryView
            activeTemplateId={doc.templateId}
            onSelectTemplate={handleSelectTemplate}
          />
        )}

        {view === 'saved' && (
          <SavedGalleryView
            items={savedItems}
            onLoad={handleLoadSaved}
            onDelete={handleDeleteSaved}
            onDownload={(design) => {
              if (design.type === 'multi' && design.multiDocument) {
                exportMultiPosterAsPng(design.multiDocument);
              } else {
                exportDocumentAsPng(design.document);
              }
            }}
            onBackToStudio={() => setView('studio')}
          />
        )}
      </main>

      {/* Quiet Studio Footer */}
      <footer className="border-t border-zinc-800/80 bg-[#111114] py-2.5 px-6 print:hidden">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between text-xs text-zinc-500">
          <span>
            PodsyPro Ticket Creator · 100 archival ticket, flight &amp; celebration templates · Single &amp; Multi-Poster Studio
          </span>
          <span>Print-ready PNG export</span>
        </div>
      </footer>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 bg-zinc-100 text-zinc-950 text-xs font-semibold rounded-lg shadow-xl print:hidden">
          <Check className="w-3.5 h-3.5 text-emerald-600" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
