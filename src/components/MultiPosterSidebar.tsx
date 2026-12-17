import { useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Layers,
  Paintbrush,
  Plus,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import {
  EXACT_8_SLOT_GEOMETRY,
  createEmpty8SlotDocument,
  createEmptySlot,
  createGoldenEra8SlotDocument,
  createPopulatedSlot,
  createSample8SlotDocument,
  getSlotGeometry,
} from '../data/multiPosterPresets';
import {
  ARCHIVAL_PALETTES,
  FILTER_PRESETS,
  POSTER_BACKDROPS,
  TICKET_TEMPLATES,
  getTemplateById,
} from '../data/templates';
import {
  MultiPosterDocument,
  MultiPosterSettings,
  MultiPosterSlot,
  SavedDesign,
  TemplateGroup,
  TicketTemplateId,
} from '../types/ticket';

interface MultiPosterSidebarProps {
  doc: MultiPosterDocument;
  selectedSlotIndex: number;
  savedItems?: SavedDesign[];
  onSelectSlot: (index: number) => void;
  onUpdateSlot: (index: number, patch: Partial<MultiPosterSlot>) => void;
  onUpdateSettings: (patch: Partial<MultiPosterSettings>) => void;
  onApplyCurated: (preset: MultiPosterDocument) => void;
  onChangeLayout?: (layout: any) => void;
}

type SidebarTab = 'slots' | 'mat' | 'filter';

export function MultiPosterSidebar({
  doc,
  selectedSlotIndex,
  savedItems = [],
  onSelectSlot,
  onUpdateSlot,
  onUpdateSettings,
  onApplyCurated,
}: MultiPosterSidebarProps) {
  const [activeTab, setActiveTab] = useState<SidebarTab>('slots');
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [templateFilter, setTemplateFilter] = useState<'all' | TemplateGroup>('all');
  const [templateQuery, setTemplateQuery] = useState('');

  const activeSlot = doc.slots[selectedSlotIndex] || doc.slots[0];
  const slotGeom = EXACT_8_SLOT_GEOMETRY[selectedSlotIndex] || EXACT_8_SLOT_GEOMETRY[0];
  const requiredOri = slotGeom.orientation;

  const GROUP_LABEL: Record<TemplateGroup, string> = {
    concert: 'Concert',
    movie: 'Movie',
    flight: 'Flight',
    travel: 'Travel Tag',
    special: 'Special Event',
  };

  // All 100 templates adapt cleanly to any slot's orientation
  const filteredTemplates = TICKET_TEMPLATES.filter((t) => {
    const matchGroup = templateFilter === 'all' ? true : t.group === templateFilter;
    if (!matchGroup) return false;
    const q = templateQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.defaultFields.title.toLowerCase().includes(q) ||
      t.defaultFields.headerTag.toLowerCase().includes(q)
    );
  });

  // Assign template to current slot (adapted to this slot's required orientation)
  const handleAssignTemplate = (tplId: TicketTemplateId) => {
    const tpl = getTemplateById(tplId);
    onUpdateSlot(selectedSlotIndex, {
      isAssigned: true,
      orientation: requiredOri,
      templateId: tplId,
      fields: {
        ...tpl.defaultFields,
      },
      style: {
        paperColor: tpl.defaultPalette.paper,
        inkColor: tpl.defaultPalette.ink,
        accentColor: tpl.defaultPalette.accent,
        bandColor: tpl.defaultPalette.band,
        grainIntensity: 55,
        wearIntensity: 35,
        filter: 'none',
        filterIntensity: 75,
        softness: 14,
        showTape: Boolean(tpl.defaultShowTape),
        showShadow: true,
      },
    });
    setShowTemplatePicker(false);
  };

  // Assign saved design to current slot (adapted to this slot's required orientation)
  const handleAssignSaved = (saved: SavedDesign) => {
    onUpdateSlot(selectedSlotIndex, {
      isAssigned: true,
      orientation: requiredOri,
      templateId: saved.document.templateId,
      fields: { ...saved.document.fields },
      style: { ...saved.document.style },
    });
    setShowTemplatePicker(false);
  };

  // Clear current slot back to empty placeholder
  const handleClearCurrentSlot = () => {
    const empty = createEmptySlot(slotGeom.slotNumber);
    onUpdateSlot(selectedSlotIndex, empty);
  };

  // Load Golden Era Victorian poster with all new Movie & Concert designs
  const handleLoadGoldenEra = () => {
    const golden = createGoldenEra8SlotDocument();
    onApplyCurated(golden);
  };

  // Load sample tickets matching reference image 1792762085681_09f71bfc.jpg
  const handleLoadSample = () => {
    const sample = createSample8SlotDocument();
    onApplyCurated(sample);
  };

  // Clear all slots to empty placeholders
  const handleClearAll = () => {
    const emptyDoc = createEmpty8SlotDocument();
    onApplyCurated(emptyDoc);
  };

  const assignedCount = doc.slots.filter((s) => s.isAssigned).length;

  return (
    <aside className="flex flex-col h-full bg-[#131316] rounded-xl border border-zinc-800/80 overflow-hidden shadow-2xl">
      {/* Top Banner: Quick Load / Clear */}
      <div className="px-4 py-3 bg-[#111114] border-b border-zinc-800/80 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
            <span>8-Ticket Exact Collage</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold bg-zinc-800 text-amber-300">
              {assignedCount}/8 Placed
            </span>
          </div>
          <p className="text-[10px] text-zinc-400 mt-0.5">
            Click any slot to assign tickets in exact positions
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleLoadGoldenEra}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-zinc-950 bg-amber-400 hover:bg-amber-300 rounded transition-colors cursor-pointer"
            title="Load Golden Era Victorian frame with new Movie & Concert designs"
          >
            <Sparkles className="w-3 h-3" />
            <span>Golden Era</span>
          </button>

          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-zinc-200 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700/70 rounded transition-colors cursor-pointer"
            title="Populate all 8 slots with classic reference tickets"
          >
            <span>Classic 8</span>
          </button>

          <button
            type="button"
            onClick={handleClearAll}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-zinc-400 hover:text-zinc-100 bg-zinc-800/70 hover:bg-zinc-800 border border-zinc-700/60 rounded transition-colors cursor-pointer"
            title="Clear all 8 slots to empty placeholders"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Empty</span>
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="grid grid-cols-3 border-b border-zinc-800/90 bg-[#111114]">
        <button
          type="button"
          onClick={() => setActiveTab('slots')}
          className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'slots'
              ? 'border-amber-400 text-amber-300 bg-amber-400/5'
              : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Slots 1–8</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('mat')}
          className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'mat'
              ? 'border-amber-400 text-amber-300 bg-amber-400/5'
              : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
          }`}
        >
          <Paintbrush className="w-3.5 h-3.5" />
          <span>Backdrop &amp; Mat</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('filter')}
          className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'filter'
              ? 'border-amber-400 text-amber-300 bg-amber-400/5'
              : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Analog Grade</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs text-zinc-300">
        {/* TAB 1: SLOTS 1 TO 8 INSPECTOR */}
        {activeTab === 'slots' && (
          <div className="space-y-4">
            {/* Slot selector grid (8 slots numbered 1 to 8) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-zinc-200 uppercase tracking-wider text-[11px]">
                  Pick Slot to Configure
                </span>
                <span className="text-zinc-500 text-[10px]">Slots 1 to 8</span>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {EXACT_8_SLOT_GEOMETRY.map((geom, idx) => {
                  const isCurrent = idx === selectedSlotIndex;
                  const slot = doc.slots[idx];
                  const isAssigned = Boolean(slot && slot.isAssigned);
                  const isH = geom.orientation === 'horizontal';

                  return (
                    <button
                      key={geom.slotNumber}
                      type="button"
                      onClick={() => {
                        onSelectSlot(idx);
                        setShowTemplatePicker(false);
                      }}
                      className={`p-2 rounded-lg text-left transition-all border cursor-pointer ${
                        isCurrent
                          ? 'bg-amber-400 text-zinc-950 font-bold border-amber-400 shadow-md ring-2 ring-amber-400/30'
                          : isAssigned
                          ? 'bg-[#18181C] text-zinc-200 border-zinc-700/80 hover:border-zinc-600'
                          : 'bg-[#141418] text-zinc-400 border-dashed border-zinc-800 hover:border-zinc-700 hover:text-zinc-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-black">{geom.slotNumber}</span>
                        <span
                          className={`text-[9px] px-1 py-0.2 rounded font-mono font-bold ${
                            isCurrent
                              ? 'bg-zinc-950 text-amber-300'
                              : isH
                              ? 'bg-blue-950/80 text-blue-300 border border-blue-800/50'
                              : 'bg-purple-950/80 text-purple-300 border border-purple-800/50'
                          }`}
                        >
                          {isH ? 'HORIZ' : 'VERT'}
                        </span>
                      </div>
                      <div className="truncate text-[10px] leading-tight font-medium">
                        {isAssigned
                          ? slot?.fields?.title || 'Assigned'
                          : 'Empty Slot'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Slot Detailed Editor */}
            <div className="pt-3 border-t border-zinc-800/80 space-y-4">
              {/* Header for active slot */}
              <div className="flex items-center justify-between bg-[#18181C] p-2.5 rounded-lg border border-zinc-800">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-amber-400 text-zinc-950 font-black flex items-center justify-center text-xs">
                    {slotGeom.slotNumber}
                  </span>
                  <div>
                    <div className="font-bold text-zinc-100 text-xs">
                      {slotGeom.name}
                    </div>
                    <div className="text-[10px] text-zinc-400">
                      {slotGeom.description}
                    </div>
                  </div>
                </div>

                <span
                  className={`text-[10px] uppercase px-2 py-0.5 rounded font-mono font-bold ${
                    requiredOri === 'horizontal'
                      ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                      : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                  }`}
                >
                  {requiredOri} ticket
                </span>
              </div>

              {/* CASE 1: SLOT IS EMPTY -> Big Prominent Template Picker */}
              {(!activeSlot || !activeSlot.isAssigned || !activeSlot.templateId) && (
                <div className="space-y-3.5 bg-[#16161A] p-3.5 rounded-xl border border-dashed border-zinc-700">
                  <div className="text-center py-2">
                    <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-zinc-800/90 text-amber-400 flex items-center justify-center">
                      <Ticket className="w-5 h-5" />
                    </div>
                    <div className="font-semibold text-zinc-200 text-xs">
                      Slot {slotGeom.slotNumber} is Empty
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-0.5 max-w-xs mx-auto">
                      Pick any of the {TICKET_TEMPLATES.length} ticket or travel tag designs below — it adapts automatically to Slot {slotGeom.slotNumber}&apos;s {requiredOri} layout.
                    </p>
                  </div>

                  {/* Category Filter Tabs (6 options across 100 templates) */}
                  <div className="grid grid-cols-3 gap-1 p-1 bg-[#0D0D0F] rounded-lg border border-zinc-800/80">
                    {(
                      [
                        { id: 'all', label: `All (${TICKET_TEMPLATES.length})` },
                        { id: 'concert', label: 'Concert (20)' },
                        { id: 'movie', label: 'Movie (20)' },
                        { id: 'flight', label: 'Flight (20)' },
                        { id: 'travel', label: 'Travel (20)' },
                        { id: 'special', label: 'Special (20)' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTemplateFilter(f.id)}
                        className={`py-1 px-1.5 text-[10px] font-semibold rounded transition-colors cursor-pointer ${
                          templateFilter === f.id
                            ? 'bg-amber-400 text-zinc-950'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {/* Quick Search */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={templateQuery}
                      onChange={(e) => setTemplateQuery(e.target.value)}
                      placeholder="Search concert, movie, flight, baby shower..."
                      className="w-full bg-[#0D0D0F] border border-zinc-800 rounded-lg pl-8 pr-7 py-1.5 text-[11px] text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                    />
                    {templateQuery && (
                      <button
                        type="button"
                        onClick={() => setTemplateQuery('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* All Templates adapted to this slot's orientation */}
                  <div>
                    <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <span>Templates ({requiredOri})</span>
                      <span className="text-zinc-600">·</span>
                      <span className="text-amber-400 font-mono">
                        {filteredTemplates.length} Ready
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto pr-1">
                      {filteredTemplates.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleAssignTemplate(tpl.id)}
                          className="flex items-center justify-between p-2.5 rounded-lg bg-[#1B1B20] hover:bg-zinc-800 border border-zinc-800 hover:border-amber-400/60 transition-colors text-left group cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className="w-4 h-4 rounded-full border border-black/40 shrink-0 shadow-xs"
                              style={{ backgroundColor: tpl.defaultPalette.paper }}
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-zinc-200 group-hover:text-amber-300 transition-colors text-xs truncate">
                                {tpl.name}
                              </div>
                              <div className="text-[10px] text-zinc-400 truncate">
                                {GROUP_LABEL[tpl.group]} · {tpl.era}
                              </div>
                            </div>
                          </div>

                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-800 group-hover:bg-amber-400 group-hover:text-zinc-950 text-zinc-300 text-[10px] font-bold shrink-0 transition-colors">
                            <Plus className="w-3 h-3" />
                            <span>Assign</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Saved designs matching orientation (if available) */}
                  {savedItems.length > 0 && (
                    <div className="pt-2 border-t border-zinc-800/80">
                      <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">
                        From Your Saved Tickets
                      </div>
                      <div className="grid grid-cols-1 gap-1.5">
                        {savedItems
                          .filter((item) => item.type !== 'multi')
                          .map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleAssignSaved(item)}
                              className="flex items-center justify-between p-2 rounded bg-[#1B1B20] hover:bg-zinc-800 border border-zinc-800 text-left transition-colors cursor-pointer"
                            >
                              <span className="font-medium text-zinc-200 truncate">
                                {item.name || item.document.fields.title}
                              </span>
                              <span className="text-[10px] text-amber-400 font-bold shrink-0">
                                Use
                              </span>
                            </button>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* CASE 2: SLOT IS ASSIGNED -> Field & Style Editors */}
              {activeSlot && activeSlot.isAssigned && activeSlot.templateId && (
                <div className="space-y-4">
                  {/* Action Bar: Change Template or Clear */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowTemplatePicker(!showTemplatePicker)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold text-xs transition-colors cursor-pointer border border-zinc-700/60"
                    >
                      <Ticket className="w-3.5 h-3.5 text-amber-400" />
                      <span>{showTemplatePicker ? 'Close Picker' : 'Change Template'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleClearCurrentSlot}
                      className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-lg bg-red-950/40 hover:bg-red-900/60 text-red-300 font-semibold text-xs transition-colors cursor-pointer border border-red-800/50"
                      title="Clear this slot back to empty placeholder"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear Slot</span>
                    </button>
                  </div>

                  {/* Template Picker Dropdown (if toggled) */}
                  {showTemplatePicker && (
                    <div className="p-3 bg-[#16161A] rounded-xl border border-amber-400/40 space-y-2.5">
                      <div className="text-[10px] font-bold text-amber-300 uppercase tracking-wider">
                        Select Template (Renders {requiredOri.toUpperCase()})
                      </div>
                      <div className="grid grid-cols-3 gap-1 p-1 bg-[#0D0D0F] rounded-lg border border-zinc-800/80">
                        {(
                          [
                            { id: 'all', label: `All (${TICKET_TEMPLATES.length})` },
                            { id: 'concert', label: 'Concert' },
                            { id: 'movie', label: 'Movie' },
                            { id: 'flight', label: 'Flight' },
                            { id: 'travel', label: 'Travel' },
                            { id: 'special', label: 'Special' },
                          ] as const
                        ).map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setTemplateFilter(f.id)}
                            className={`py-1 px-1.5 text-[10px] font-semibold rounded transition-colors cursor-pointer ${
                              templateFilter === f.id
                                ? 'bg-amber-400 text-zinc-950'
                                : 'text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={templateQuery}
                          onChange={(e) => setTemplateQuery(e.target.value)}
                          placeholder="Search templates..."
                          className="w-full bg-[#0D0D0F] border border-zinc-800 rounded-lg pl-8 pr-7 py-1 text-[11px] text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                        />
                        {templateQuery && (
                          <button
                            type="button"
                            onClick={() => setTemplateQuery('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
                        {filteredTemplates.map((tpl) => (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => handleAssignTemplate(tpl.id)}
                            className={`w-full flex items-center justify-between p-2 rounded-lg text-left transition-colors cursor-pointer ${
                              tpl.id === activeSlot.templateId
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200'
                                : 'bg-[#1B1B20] hover:bg-zinc-800 border border-zinc-800 text-zinc-300'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-3 h-3 rounded-full border border-black/40 shrink-0"
                                style={{ backgroundColor: tpl.defaultPalette.paper }}
                              />
                              <span className="font-semibold text-xs truncate">{tpl.name}</span>
                            </div>
                            {tpl.id === activeSlot.templateId ? (
                              <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            ) : (
                              <span className="text-[10px] text-zinc-500 font-mono shrink-0 uppercase">
                                {tpl.group}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Field Editors: Title, Subtitle, Date, Venue, Seat, Price */}
                  <div className="space-y-3 pt-2">
                    <span className="block font-semibold text-zinc-200 uppercase tracking-wider text-[11px]">
                      Ticket Text Content
                    </span>

                    {/* Main Title */}
                    <div>
                      <label className="block text-[10px] font-medium text-zinc-400 uppercase mb-1">
                        Title / Headliner
                      </label>
                      <input
                        type="text"
                        value={activeSlot.fields?.title || ''}
                        onChange={(e) =>
                          onUpdateSlot(selectedSlotIndex, {
                            fields: {
                              ...(activeSlot.fields as any),
                              title: e.target.value,
                            },
                          })
                        }
                        className="w-full bg-[#18181C] border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-100 font-semibold focus:border-amber-400 focus:outline-hidden text-xs"
                      />
                    </div>

                    {/* Presenter / Subtitle */}
                    <div>
                      <label className="block text-[10px] font-medium text-zinc-400 uppercase mb-1">
                        Presenter / Subtitle
                      </label>
                      <input
                        type="text"
                        value={activeSlot.fields?.presenter || ''}
                        onChange={(e) =>
                          onUpdateSlot(selectedSlotIndex, {
                            fields: {
                              ...(activeSlot.fields as any),
                              presenter: e.target.value,
                            },
                          })
                        }
                        className="w-full bg-[#18181C] border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-200 focus:border-amber-400 focus:outline-hidden text-xs"
                      />
                    </div>

                    {/* Date Row: Day, Month, Year */}
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] font-medium text-zinc-400 uppercase mb-1">
                          Day
                        </label>
                        <input
                          type="text"
                          value={activeSlot.fields?.day || ''}
                          onChange={(e) =>
                            onUpdateSlot(selectedSlotIndex, {
                              fields: {
                                ...(activeSlot.fields as any),
                                day: e.target.value,
                              },
                            })
                          }
                          className="w-full bg-[#18181C] border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-200 focus:border-amber-400 focus:outline-hidden text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-medium text-zinc-400 uppercase mb-1">
                          Month
                        </label>
                        <input
                          type="text"
                          value={activeSlot.fields?.month || ''}
                          onChange={(e) =>
                            onUpdateSlot(selectedSlotIndex, {
                              fields: {
                                ...(activeSlot.fields as any),
                                month: e.target.value,
                              },
                            })
                          }
                          className="w-full bg-[#18181C] border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-200 focus:border-amber-400 focus:outline-hidden text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-medium text-zinc-400 uppercase mb-1">
                          Year
                        </label>
                        <input
                          type="text"
                          value={activeSlot.fields?.year || ''}
                          onChange={(e) =>
                            onUpdateSlot(selectedSlotIndex, {
                              fields: {
                                ...(activeSlot.fields as any),
                                year: e.target.value,
                              },
                            })
                          }
                          className="w-full bg-[#18181C] border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-200 focus:border-amber-400 focus:outline-hidden text-xs"
                        />
                      </div>
                    </div>

                    {/* Time & Venue */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-medium text-zinc-400 uppercase mb-1">
                          Time
                        </label>
                        <input
                          type="text"
                          value={activeSlot.fields?.time || ''}
                          onChange={(e) =>
                            onUpdateSlot(selectedSlotIndex, {
                              fields: {
                                ...(activeSlot.fields as any),
                                time: e.target.value,
                              },
                            })
                          }
                          className="w-full bg-[#18181C] border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-200 focus:border-amber-400 focus:outline-hidden text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-medium text-zinc-400 uppercase mb-1">
                          Venue / Screen
                        </label>
                        <input
                          type="text"
                          value={activeSlot.fields?.venueValue || ''}
                          onChange={(e) =>
                            onUpdateSlot(selectedSlotIndex, {
                              fields: {
                                ...(activeSlot.fields as any),
                                venueValue: e.target.value,
                              },
                            })
                          }
                          className="w-full bg-[#18181C] border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-200 focus:border-amber-400 focus:outline-hidden text-xs"
                        />
                      </div>
                    </div>

                    {/* Seat & Price */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-medium text-zinc-400 uppercase mb-1">
                          Seat / Row
                        </label>
                        <input
                          type="text"
                          value={activeSlot.fields?.seatValue || ''}
                          onChange={(e) =>
                            onUpdateSlot(selectedSlotIndex, {
                              fields: {
                                ...(activeSlot.fields as any),
                                seatValue: e.target.value,
                              },
                            })
                          }
                          className="w-full bg-[#18181C] border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-200 focus:border-amber-400 focus:outline-hidden text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-medium text-zinc-400 uppercase mb-1">
                          Price / Admission
                        </label>
                        <input
                          type="text"
                          value={activeSlot.fields?.price || ''}
                          onChange={(e) =>
                            onUpdateSlot(selectedSlotIndex, {
                              fields: {
                                ...(activeSlot.fields as any),
                                price: e.target.value,
                              },
                            })
                          }
                          className="w-full bg-[#18181C] border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-200 focus:border-amber-400 focus:outline-hidden text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Colors for this ticket */}
                  <div className="space-y-3 pt-3 border-t border-zinc-800/80">
                    <span className="block font-semibold text-zinc-200 uppercase tracking-wider text-[11px]">
                      Ticket Paper &amp; Ink Palette
                    </span>

                    {/* Quick Palettes */}
                    <div className="grid grid-cols-4 gap-1.5">
                      {ARCHIVAL_PALETTES.slice(0, 8).map((pal) => (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={() =>
                            onUpdateSlot(selectedSlotIndex, {
                              style: {
                                ...(activeSlot.style as any),
                                paperColor: pal.paper,
                                inkColor: pal.ink,
                                accentColor: pal.accent,
                                bandColor: pal.band,
                              },
                            })
                          }
                          className="p-1.5 rounded-lg bg-[#18181C] hover:bg-zinc-800 border border-zinc-800 flex items-center gap-1.5 text-left cursor-pointer transition-colors"
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/40 shrink-0"
                            style={{ backgroundColor: pal.paper }}
                          />
                          <span className="text-[10px] font-medium text-zinc-300 truncate">
                            {pal.name.split(' ')[0]}
                          </span>
                        </button>
                      ))}
                    </div>

                    {/* Custom Color Pickers */}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <label className="block text-[10px] font-medium text-zinc-400 mb-1">
                          Paper Tone
                        </label>
                        <div className="flex items-center gap-2 bg-[#18181C] p-1.5 rounded-lg border border-zinc-800">
                          <input
                            type="color"
                            value={activeSlot.style?.paperColor || '#ECE8DF'}
                            onChange={(e) =>
                              onUpdateSlot(selectedSlotIndex, {
                                style: {
                                  ...(activeSlot.style as any),
                                  paperColor: e.target.value,
                                },
                              })
                            }
                            className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                          />
                          <span className="font-mono text-[10px] text-zinc-300">
                            {activeSlot.style?.paperColor || '#ECE8DF'}
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-medium text-zinc-400 mb-1">
                          Ink Tone
                        </label>
                        <div className="flex items-center gap-2 bg-[#18181C] p-1.5 rounded-lg border border-zinc-800">
                          <input
                            type="color"
                            value={activeSlot.style?.inkColor || '#1C1917'}
                            onChange={(e) =>
                              onUpdateSlot(selectedSlotIndex, {
                                style: {
                                  ...(activeSlot.style as any),
                                  inkColor: e.target.value,
                                },
                              })
                            }
                            className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                          />
                          <span className="font-mono text-[10px] text-zinc-300">
                            {activeSlot.style?.inkColor || '#1C1917'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Optional per-slot Analog Filter Override */}
                    <div className="pt-2">
                      <label className="block text-[10px] font-medium text-zinc-400 uppercase mb-1.5">
                        Slot Filter Grade (or inherit sheet)
                      </label>
                      <div className="grid grid-cols-4 gap-1">
                        {FILTER_PRESETS.map((fp) => {
                          const slotFilter = activeSlot.style?.filter || 'none';
                          const isSelected = slotFilter === fp.id;
                          return (
                            <button
                              key={fp.id}
                              type="button"
                              onClick={() =>
                                onUpdateSlot(selectedSlotIndex, {
                                  style: {
                                    ...(activeSlot.style as any),
                                    filter: fp.id,
                                  },
                                })
                              }
                              className={`px-1.5 py-1 rounded text-[10px] font-medium truncate border transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                                  : 'bg-[#18181C] border-zinc-800 text-zinc-400 hover:text-zinc-200'
                              }`}
                            >
                              {fp.id === 'none' ? 'Sheet' : fp.name.split(' ')[0]}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: MAT & BACKDROP */}
        {activeTab === 'mat' && (
          <div className="space-y-4">
            <div>
              <span className="block font-semibold text-zinc-200 uppercase tracking-wider text-[11px] mb-2">
                Poster Paper Mat Color
              </span>
              <div className="grid grid-cols-2 gap-2">
                {POSTER_BACKDROPS.map((bd) => {
                  const isSelected = doc.settings.backdropColor === bd.color;
                  return (
                    <button
                      key={bd.id}
                      type="button"
                      onClick={() => onUpdateSettings({ backdropColor: bd.color })}
                      className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-amber-400/10 border-amber-400 text-zinc-100'
                          : 'bg-[#18181C] border-zinc-800 hover:border-zinc-700 text-zinc-300'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/30 shrink-0"
                        style={{ backgroundColor: bd.color }}
                      />
                      <span className="text-[11px] font-medium">{bd.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Poster Frame Style */}
            <div className="pt-3 border-t border-zinc-800/80 space-y-2.5">
              <span className="block font-semibold text-zinc-200 uppercase tracking-wider text-[11px]">
                Poster Frame Style
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'minimal-mat', label: 'Clean Mat' },
                    { id: 'gallery-border', label: 'Double Rule' },
                    { id: 'victorian-banner', label: 'Victorian' },
                  ] as const
                ).map((fs) => {
                  const currentStyle = doc.settings.frameStyle || (doc.settings.showFrameBorder ? 'gallery-border' : 'minimal-mat');
                  const isActive = currentStyle === fs.id;
                  return (
                    <button
                      key={fs.id}
                      type="button"
                      onClick={() => {
                        if (fs.id === 'victorian-banner') {
                          onUpdateSettings({
                            frameStyle: 'victorian-banner',
                            showFrameBorder: true,
                            bannerTopTitle: doc.settings.bannerTopTitle ?? 'THE',
                            bannerMessage: doc.settings.bannerMessage || 'THE GOLDEN ERA OF CINEMA',
                            bannerSubtext: doc.settings.bannerSubtext || 'A CELEBRATION OF MOVIE MAGIC • 1975–1985',
                            bottomName: doc.settings.bottomName || 'CLASSIC TICKET COLLECTION',
                            bottomSubtext: doc.settings.bottomSubtext || 'A NOSTALGIC TRIBUTE TO THE SILVER SCREEN',
                          });
                        } else {
                          onUpdateSettings({
                            frameStyle: fs.id,
                            showFrameBorder: fs.id === 'gallery-border',
                          });
                        }
                      }}
                      className={`py-2 px-2 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-amber-400/15 border-amber-400 text-amber-300'
                          : 'bg-[#18181C] border-zinc-800 hover:border-zinc-700 text-zinc-300'
                      }`}
                    >
                      {fs.label}
                    </button>
                  );
                })}
              </div>

              {doc.settings.frameStyle === 'victorian-banner' && (
                <div className="p-3 rounded-xl bg-[#16161A] border border-zinc-800 space-y-2.5">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-medium text-zinc-400 uppercase mb-1">
                        Top Word
                      </label>
                      <input
                        type="text"
                        value={doc.settings.bannerTopTitle ?? 'THE'}
                        onChange={(e) => onUpdateSettings({ bannerTopTitle: e.target.value })}
                        className="w-full bg-[#0D0D0F] border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-200 focus:border-amber-400 focus:outline-hidden"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[10px] font-medium text-zinc-400 uppercase mb-1">
                        Arched Ribbon Headline
                      </label>
                      <input
                        type="text"
                        value={doc.settings.bannerMessage ?? 'THE GOLDEN ERA OF CINEMA'}
                        onChange={(e) => onUpdateSettings({ bannerMessage: e.target.value })}
                        className="w-full bg-[#0D0D0F] border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-200 focus:border-amber-400 focus:outline-hidden"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-zinc-400 uppercase mb-1">
                      Ribbon Subtitle
                    </label>
                    <input
                      type="text"
                      value={doc.settings.bannerSubtext ?? 'A CELEBRATION OF MOVIE MAGIC • 1975–1985'}
                      onChange={(e) => onUpdateSettings({ bannerSubtext: e.target.value })}
                      className="w-full bg-[#0D0D0F] border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-200 focus:border-amber-400 focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-zinc-400 uppercase mb-1">
                      Bottom Plaque Title
                    </label>
                    <input
                      type="text"
                      value={doc.settings.bottomName ?? 'CLASSIC TICKET COLLECTION'}
                      onChange={(e) => onUpdateSettings({ bottomName: e.target.value })}
                      className="w-full bg-[#0D0D0F] border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-200 focus:border-amber-400 focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-zinc-400 uppercase mb-1">
                      Bottom Plaque Subtitle
                    </label>
                    <input
                      type="text"
                      value={doc.settings.bottomSubtext ?? 'A NOSTALGIC TRIBUTE TO THE SILVER SCREEN'}
                      onChange={(e) => onUpdateSettings({ bottomSubtext: e.target.value })}
                      className="w-full bg-[#0D0D0F] border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-200 focus:border-amber-400 focus:outline-hidden"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Poster Details Toggles */}
            <div className="pt-3 border-t border-zinc-800/80 space-y-3">
              <span className="block font-semibold text-zinc-200 uppercase tracking-wider text-[11px]">
                Poster Visual Options
              </span>

              {/* Show Slot Numbers on Tickets */}
              <label className="flex items-center justify-between p-2.5 rounded-lg bg-[#18181C] border border-zinc-800 cursor-pointer">
                <div>
                  <div className="font-semibold text-zinc-200 text-xs flex items-center gap-1.5">
                    {doc.settings.showSlotNumbers ? (
                      <Eye className="w-3.5 h-3.5 text-amber-400" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-zinc-500" />
                    )}
                    <span>Slot Numbers Indicator</span>
                  </div>
                  <div className="text-[10px] text-zinc-400 mt-0.5">
                    Show small corner chips (1–8) on assigned tickets
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={doc.settings.showSlotNumbers}
                  onChange={(e) =>
                    onUpdateSettings({ showSlotNumbers: e.target.checked })
                  }
                  className="w-4 h-4 accent-amber-400 rounded cursor-pointer"
                />
              </label>
            </div>
          </div>
        )}

        {/* TAB 3: ANALOG GRADE */}
        {activeTab === 'filter' && (
          <div className="space-y-4">
            <div>
              <span className="block font-semibold text-zinc-200 uppercase tracking-wider text-[11px] mb-2">
                Analog Photographic Grade
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {FILTER_PRESETS.map((fp) => {
                  const isActive = (doc.settings.filter ?? 'none') === fp.id;
                  return (
                    <button
                      key={fp.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          filter: fp.id,
                          softness: fp.id === 'none' ? 12 : fp.defaultSoftness,
                        })
                      }
                      className={`flex items-center justify-between p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-amber-400/10 border-amber-400 text-zinc-100 ring-1 ring-amber-400/30'
                          : 'bg-[#18181C] border-zinc-800 hover:border-zinc-700 text-zinc-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-4 h-4 rounded-full border border-black/40 shrink-0"
                          style={{ backgroundColor: fp.swatchBg }}
                        />
                        <div>
                          <div className="font-semibold text-xs">{fp.name}</div>
                          <div className="text-[10px] text-zinc-400">
                            {fp.defaultSoftness > 0 ? `Softness ${fp.defaultSoftness}%` : 'Crisp Letterpress'}
                          </div>
                        </div>
                      </div>
                      {isActive && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filter Intensity Slider */}
            <div className="pt-3 border-t border-zinc-800/80 space-y-3.5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-medium text-zinc-300">Grade Intensity</span>
                  <span className="font-mono text-zinc-400">
                    {doc.settings.filterIntensity}%
                  </span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="100"
                  value={doc.settings.filterIntensity}
                  onChange={(e) =>
                    onUpdateSettings({ filterIntensity: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-medium text-zinc-300">Atmospheric Softness</span>
                  <span className="font-mono text-zinc-400">
                    {doc.settings.softness}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="40"
                  value={doc.settings.softness}
                  onChange={(e) =>
                    onUpdateSettings({ softness: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
