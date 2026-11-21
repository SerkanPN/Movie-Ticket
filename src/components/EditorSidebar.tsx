import { useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { UI_COPY } from '../data/i18n';
import { ARCHIVAL_PALETTES, FILTER_PRESETS, POSTER_BACKDROPS } from '../data/templates';
import {
  EventCategory,
  PosterAspectRatio,
  PosterSettings,
  TicketDocument,
  TicketFields,
  TicketFilterId,
  TicketPalette,
  TicketStyle,
  UILanguage,
} from '../types/ticket';

interface EditorSidebarProps {
  doc: TicketDocument;
  lang: UILanguage;
  onUpdateFields: (patch: Partial<TicketFields>) => void;
  onUpdateStyle: (patch: Partial<TicketStyle>) => void;
  onSelectFilter: (filterId: TicketFilterId, defaultSoftness: number) => void;
  onUpdatePoster: (patch: Partial<PosterSettings>) => void;
  onApplyPreset: (category: EventCategory) => void;
  onReset: () => void;
}

type InspectorTab = 'content' | 'date-seat' | 'style' | 'poster';

export function EditorSidebar({
  doc,
  lang,
  onUpdateFields,
  onUpdateStyle,
  onSelectFilter,
  onUpdatePoster,
  onApplyPreset,
  onReset,
}: EditorSidebarProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('content');
  const copy = UI_COPY[lang];

  const categories: { id: EventCategory; label: string }[] = [
    { id: 'movie', label: copy.catMovie },
    { id: 'concert', label: copy.catConcert },
    { id: 'theater', label: copy.catTheater },
    { id: 'festival', label: copy.catFestival },
  ];

  const tabs: { id: InspectorTab; label: string }[] = [
    { id: 'content', label: copy.tabContent },
    { id: 'date-seat', label: copy.tabDateSeat },
    { id: 'style', label: copy.tabStyle },
    { id: 'poster', label: copy.tabPoster },
  ];

  const applyPalette = (p: TicketPalette) => {
    onUpdateStyle({
      paperColor: p.paper,
      inkColor: p.ink,
      accentColor: p.accent,
      bandColor: p.band,
    });
  };

  return (
    <aside className="flex flex-col h-full bg-[#151519] rounded-xl border border-zinc-800/90 overflow-hidden">
      {/* Category Preset Strip */}
      <div className="p-4 border-b border-zinc-800/90 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-zinc-300">{copy.eventCategory}</span>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{copy.resetTemplate}</span>
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1 p-1 bg-[#0D0D0F] rounded-lg border border-zinc-800/80">
          {categories.map((cat) => {
            const active = doc.fields.category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onApplyPreset(cat.id)}
                className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                  active
                    ? 'bg-zinc-100 text-zinc-950 shadow-xs'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inspector Section Tabs */}
      <div className="grid grid-cols-4 border-b border-zinc-800/90 bg-[#111114]">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2.5 px-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap truncate cursor-pointer ${
                active
                  ? 'border-zinc-100 text-zinc-100 bg-[#151519]'
                  : 'border-transparent text-zinc-500 hover:text-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Scrollable Inspector Form */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'content' && (
          <div className="space-y-3.5">
            <FieldInput
              label={copy.mainTitle}
              value={doc.fields.title}
              onChange={(v) => onUpdateFields({ title: v })}
              placeholder="PAST LIVES"
              bold
            />
            <FieldInput
              label={copy.headerTag}
              value={doc.fields.headerTag}
              onChange={(v) => onUpdateFields({ headerTag: v })}
              placeholder="NOW SCREENING"
            />
            <FieldInput
              label={copy.presenter}
              value={doc.fields.presenter}
              onChange={(v) => onUpdateFields({ presenter: v })}
              placeholder="BOX OFFICE ASSOCIATION presents"
            />
            <div className="grid grid-cols-2 gap-3">
              <FieldInput
                label={copy.ticketType}
                value={doc.fields.ticketType}
                onChange={(v) => onUpdateFields({ ticketType: v })}
                placeholder="SINGLE TICKET"
              />
              <FieldInput
                label={copy.subTag}
                value={doc.fields.subTag}
                onChange={(v) => onUpdateFields({ subTag: v })}
                placeholder="NO REFUNDS"
              />
            </div>
            <FieldInput
              label={copy.footerNote}
              value={doc.fields.footerNote}
              onChange={(v) => onUpdateFields({ footerNote: v })}
              placeholder="Good For One Admission"
            />
            <FieldInput
              label={copy.issuer}
              value={doc.fields.issuer}
              onChange={(v) => onUpdateFields({ issuer: v })}
              placeholder="NATIONAL TICKET CO."
            />

            <button
              type="button"
              onClick={() => onApplyPreset(doc.fields.category)}
              className="w-full mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-200 bg-[#1D1D22] border border-zinc-700/80 hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{copy.applyCategoryPreset}</span>
            </button>
          </div>
        )}

        {activeTab === 'date-seat' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <FieldInput
                label={copy.dayOfWeek}
                value={doc.fields.dayOfWeek}
                onChange={(v) => onUpdateFields({ dayOfWeek: v })}
              />
              <FieldInput
                label={copy.day}
                value={doc.fields.day}
                onChange={(v) => onUpdateFields({ day: v })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FieldInput
                label={copy.month}
                value={doc.fields.month}
                onChange={(v) => onUpdateFields({ month: v })}
              />
              <FieldInput
                label={copy.year}
                value={doc.fields.year}
                onChange={(v) => onUpdateFields({ year: v })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FieldInput
                label={copy.time}
                value={doc.fields.time}
                onChange={(v) => onUpdateFields({ time: v })}
              />
              <FieldInput
                label={copy.doorsNote}
                value={doc.fields.doorsNote}
                onChange={(v) => onUpdateFields({ doorsNote: v })}
              />
            </div>

            <div className="pt-2 border-t border-zinc-800/90 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <FieldInput
                  label={copy.venueLabel}
                  value={doc.fields.venueLabel}
                  onChange={(v) => onUpdateFields({ venueLabel: v })}
                />
                <FieldInput
                  label={copy.venueValue}
                  value={doc.fields.venueValue}
                  onChange={(v) => onUpdateFields({ venueValue: v })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <FieldInput
                  label={copy.rowLabel}
                  value={doc.fields.rowLabel}
                  onChange={(v) => onUpdateFields({ rowLabel: v })}
                />
                <FieldInput
                  label={copy.rowValue}
                  value={doc.fields.rowValue}
                  onChange={(v) => onUpdateFields({ rowValue: v })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <FieldInput
                  label={copy.seatLabel}
                  value={doc.fields.seatLabel}
                  onChange={(v) => onUpdateFields({ seatLabel: v })}
                />
                <FieldInput
                  label={copy.seatValue}
                  value={doc.fields.seatValue}
                  onChange={(v) => onUpdateFields({ seatValue: v })}
                />
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-800/90 grid grid-cols-3 gap-2.5">
              <FieldInput
                label={copy.price}
                value={doc.fields.price}
                onChange={(v) => onUpdateFields({ price: v })}
              />
              <FieldInput
                label={copy.serial}
                value={doc.fields.serial}
                onChange={(v) => onUpdateFields({ serial: v })}
              />
              <FieldInput
                label={copy.stampCode}
                value={doc.fields.stampCode}
                onChange={(v) => onUpdateFields({ stampCode: v })}
              />
            </div>
          </div>
        )}

        {activeTab === 'style' && (
          <div className="space-y-5">
            {/* Analog & Atmospheric Filters */}
            <div>
              <span className="block text-xs font-semibold text-zinc-300 mb-2">
                {copy.filterSection}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {FILTER_PRESETS.map((preset) => {
                  const active = doc.style.filter === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectFilter(preset.id, preset.defaultSoftness)}
                      className={`flex items-center gap-2 px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                          : 'bg-[#1C1C21] text-zinc-300 border-zinc-800 hover:border-zinc-600'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-sm border border-white/20 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${preset.swatchBg} 50%, ${preset.swatchAccent} 50%)`,
                        }}
                      />
                      <span className="truncate">
                        {lang === 'tr' ? preset.nameTr : preset.nameEn}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 space-y-3">
                {doc.style.filter !== 'none' && (
                  <SliderField
                    label={copy.filterIntensity}
                    value={doc.style.filterIntensity}
                    min={10}
                    max={100}
                    suffix="%"
                    onChange={(v) => onUpdateStyle({ filterIntensity: v })}
                  />
                )}
                <SliderField
                  label={copy.inkSoftness}
                  value={doc.style.softness}
                  min={0}
                  max={100}
                  suffix="%"
                  onChange={(v) => onUpdateStyle({ softness: v })}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-800/90">
              <span className="block text-xs font-semibold text-zinc-300 mb-2">
                {copy.archivalPalettes}
              </span>
              <div className="grid grid-cols-5 gap-2">
                {ARCHIVAL_PALETTES.map((pal) => {
                  const isActive =
                    pal.paper.toLowerCase() === doc.style.paperColor.toLowerCase() &&
                    pal.ink.toLowerCase() === doc.style.inkColor.toLowerCase();
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() => applyPalette(pal)}
                      title={lang === 'tr' ? pal.nameTr : pal.nameEn}
                      className={`group relative h-9 rounded-lg border transition-transform cursor-pointer ${
                        isActive
                          ? 'border-zinc-100 ring-2 ring-white/25 scale-[1.03]'
                          : 'border-zinc-700 hover:border-zinc-500'
                      }`}
                      style={{ backgroundColor: pal.paper }}
                    >
                      <span
                        className="absolute bottom-1 right-1 w-3 h-3 rounded-sm border border-black/25"
                        style={{ backgroundColor: pal.ink }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-800/90">
              <ColorField
                label={copy.paperColor}
                value={doc.style.paperColor}
                onChange={(v) => onUpdateStyle({ paperColor: v })}
              />
              <ColorField
                label={copy.inkColor}
                value={doc.style.inkColor}
                onChange={(v) => onUpdateStyle({ inkColor: v })}
              />
              <ColorField
                label={copy.accentColor}
                value={doc.style.accentColor}
                onChange={(v) => onUpdateStyle({ accentColor: v })}
              />
              <ColorField
                label={copy.bandColor}
                value={doc.style.bandColor}
                onChange={(v) => onUpdateStyle({ bandColor: v })}
              />
            </div>

            <div className="space-y-3 pt-2 border-t border-zinc-800/90">
              <SliderField
                label={copy.paperGrain}
                value={doc.style.grainIntensity}
                min={0}
                max={100}
                suffix="%"
                onChange={(v) => onUpdateStyle({ grainIntensity: v })}
              />
              <SliderField
                label={copy.edgeWear}
                value={doc.style.wearIntensity}
                min={0}
                max={100}
                suffix="%"
                onChange={(v) => onUpdateStyle({ wearIntensity: v })}
              />
            </div>

            <div className="space-y-2.5 pt-2 border-t border-zinc-800/90">
              <ToggleRow
                label={copy.showTape}
                checked={doc.style.showTape}
                onChange={(v) => onUpdateStyle({ showTape: v })}
              />
              <ToggleRow
                label={copy.showShadow}
                checked={doc.style.showShadow}
                onChange={(v) => onUpdateStyle({ showShadow: v })}
              />
            </div>
          </div>
        )}

        {activeTab === 'poster' && (
          <div className="space-y-5">
            <div>
              <span className="block text-xs font-semibold text-zinc-300 mb-2">
                {copy.outputRatio}
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {(
                  [
                    { id: '3:4', label: copy.ratio34 },
                    { id: '4:5', label: copy.ratio45 },
                    { id: '1:1', label: copy.ratio11 },
                    { id: '16:10', label: copy.ratio1610 },
                    { id: 'ticket-only', label: copy.ticketOnly },
                  ] as { id: PosterAspectRatio; label: string }[]
                ).map((item) => {
                  const active = doc.poster.aspectRatio === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onUpdatePoster({ aspectRatio: item.id })}
                      className={`w-full text-left px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                          : 'bg-[#1C1C21] text-zinc-300 border-zinc-800 hover:border-zinc-600'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {doc.poster.aspectRatio !== 'ticket-only' && (
              <>
                <div className="pt-2 border-t border-zinc-800/90">
                  <span className="block text-xs font-semibold text-zinc-300 mb-2">
                    {copy.posterBackdrop}
                  </span>
                  <div className="flex items-center gap-2">
                    {POSTER_BACKDROPS.map((bg) => {
                      const active =
                        bg.color.toLowerCase() === doc.poster.backdropColor.toLowerCase();
                      return (
                        <button
                          key={bg.id}
                          type="button"
                          onClick={() => onUpdatePoster({ backdropColor: bg.color })}
                          title={lang === 'tr' ? bg.nameTr : bg.nameEn}
                          className={`w-9 h-9 rounded-lg border transition-transform cursor-pointer ${
                            active
                              ? 'border-zinc-100 ring-2 ring-white/25 scale-105'
                              : 'border-zinc-700 hover:border-zinc-500'
                          }`}
                          style={{ backgroundColor: bg.color }}
                        />
                      );
                    })}
                    <input
                      type="color"
                      value={doc.poster.backdropColor}
                      onChange={(e) => onUpdatePoster({ backdropColor: e.target.value })}
                      aria-label={copy.posterBackdrop}
                      className="w-9 h-9 rounded-lg border border-zinc-700 p-0.5 cursor-pointer bg-[#1C1C21]"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-zinc-800/90">
                  <SliderField
                    label={copy.ticketScale}
                    value={doc.poster.ticketScale}
                    min={60}
                    max={100}
                    suffix="%"
                    onChange={(v) => onUpdatePoster({ ticketScale: v })}
                  />
                </div>

                <div className="space-y-3 pt-2 border-t border-zinc-800/90">
                  <ToggleRow
                    label={copy.showFrameBorder}
                    checked={doc.poster.showFrameBorder}
                    onChange={(v) => onUpdatePoster({ showFrameBorder: v })}
                  />
                  <ToggleRow
                    label={copy.showCaption}
                    checked={doc.poster.showCaption}
                    onChange={(v) => onUpdatePoster({ showCaption: v })}
                  />
                </div>

                {doc.poster.showCaption && (
                  <div className="space-y-3 pt-1">
                    <FieldInput
                      label={copy.captionTitle}
                      value={doc.poster.captionTitle}
                      onChange={(v) => onUpdatePoster({ captionTitle: v })}
                      placeholder={doc.fields.title.toUpperCase()}
                    />
                    <FieldInput
                      label={copy.captionMeta}
                      value={doc.poster.captionMeta}
                      onChange={(v) => onUpdatePoster({ captionMeta: v })}
                      placeholder="ORIGINAL ADMISSION STUB"
                    />
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}

function FieldInput({
  label,
  value,
  onChange,
  placeholder,
  bold = false,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  bold?: boolean;
}) {
  return (
    <label className="block space-y-1">
      <span className="block text-xs font-medium text-zinc-400">{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full px-3 py-2 text-sm bg-[#1C1C21] border border-zinc-800 rounded-lg text-zinc-100 placeholder:text-zinc-600 focus:bg-[#222228] focus:outline-none focus:ring-2 focus:ring-white/15 focus:border-zinc-500 transition-colors ${
          bold ? 'font-semibold' : ''
        }`}
      />
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <label className="block space-y-1">
      <span className="block text-xs font-medium text-zinc-400">{label}</span>
      <div className="flex items-center gap-2 px-2 py-1.5 bg-[#1C1C21] border border-zinc-800 rounded-lg">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-6 h-6 rounded border-0 bg-transparent p-0 cursor-pointer shrink-0"
        />
        <span className="text-xs font-mono-tabular text-zinc-300 uppercase truncate">
          {value}
        </span>
      </div>
    </label>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  suffix = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix?: string;
  onChange: (val: number) => void;
}) {
  return (
    <label className="block space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-zinc-400">{label}</span>
        <span className="font-mono-tabular text-zinc-200 font-medium">
          {value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
      />
    </label>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 cursor-pointer py-1">
      <span className="text-xs font-medium text-zinc-300">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-150 cursor-pointer ${
          checked ? 'bg-zinc-100' : 'bg-zinc-700'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full shadow-xs transition duration-150 ${
            checked ? 'translate-x-4 bg-zinc-950' : 'translate-x-0 bg-zinc-300'
          }`}
        />
      </button>
    </label>
  );
}
