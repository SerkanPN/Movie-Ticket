import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { TICKET_TEMPLATES } from '../data/templates';
import { TemplateGroup, TicketOrientation, TicketTemplateId } from '../types/ticket';
import { TemplateThumb } from './TemplateThumb';

interface TemplateGalleryViewProps {
  activeTemplateId: TicketTemplateId;
  onSelectTemplate: (id: TicketTemplateId) => void;
}

const GROUP_OPTIONS: { id: 'all' | TemplateGroup; label: string }[] = [
  { id: 'all', label: 'All (100)' },
  { id: 'concert', label: 'Concert (20)' },
  { id: 'movie', label: 'Movie (20)' },
  { id: 'flight', label: 'Flight (20)' },
  { id: 'travel', label: 'Travel Tags (20)' },
  { id: 'special', label: 'Special Events (20)' },
];

const GROUP_LABEL: Record<TemplateGroup, string> = {
  concert: 'Concert',
  movie: 'Movie',
  flight: 'Flight',
  travel: 'Travel Tag',
  special: 'Special Event',
};

export function TemplateGalleryView({
  activeTemplateId,
  onSelectTemplate,
}: TemplateGalleryViewProps) {
  const [groupFilter, setGroupFilter] = useState<'all' | TemplateGroup>('all');
  const [orientationFilter, setOrientationFilter] = useState<'all' | TicketOrientation>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TICKET_TEMPLATES.filter((t) => {
      const matchGroup = groupFilter === 'all' ? true : t.group === groupFilter;
      const matchOrient =
        orientationFilter === 'all' ? true : t.orientation === orientationFilter;
      if (!matchGroup || !matchOrient) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.defaultFields.title.toLowerCase().includes(q) ||
        t.defaultFields.headerTag.toLowerCase().includes(q) ||
        t.era.toLowerCase().includes(q)
      );
    });
  }, [groupFilter, orientationFilter, query]);

  return (
    <section className="max-w-[1280px] mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-100">
            Ticket, Boarding Pass &amp; Celebration Library
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Browse 100 die-cut concert stubs, cinema tickets, airline boarding passes, luggage tags, and baby/bridal shower keepsakes. Every design renders cleanly in both Horizontal and Vertical orientations.
          </p>
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search baby shower, bridal, jazz, flight..."
            className="w-full bg-[#16161A] border border-zinc-800 rounded-lg pl-9 pr-8 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#16161A] border border-zinc-800 rounded-lg">
          {GROUP_OPTIONS.map((item) => {
            const active = groupFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setGroupFilter(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-zinc-100 text-zinc-950 shadow-xs'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#16161A] border border-zinc-800 rounded-lg">
          {(
            [
              { id: 'all', label: 'Any Orientation' },
              { id: 'vertical', label: 'Vertical' },
              { id: 'horizontal', label: 'Horizontal' },
            ] as const
          ).map((item) => {
            const active = orientationFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setOrientationFilter(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-zinc-100 text-zinc-950 shadow-xs'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center bg-[#151519] rounded-xl border border-zinc-800 space-y-2">
          <p className="text-sm font-medium text-zinc-200">No matching templates</p>
          <p className="text-xs text-zinc-400">
            Try clearing your search or switching category filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((tpl) => {
            const isCurrent = tpl.id === activeTemplateId;
            return (
              <div
                key={tpl.id}
                onClick={() => onSelectTemplate(tpl.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectTemplate(tpl.id);
                  }
                }}
                className={`group text-left bg-[#151519] rounded-xl border transition-all cursor-pointer overflow-hidden flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-100 ${
                  isCurrent
                    ? 'border-zinc-100 ring-1 ring-white/25'
                    : 'border-zinc-800 hover:border-zinc-600'
                }`}
              >
                <div className="h-64 bg-[#0B0B0D] p-6 flex items-center justify-center overflow-hidden">
                  <TemplateThumb
                    templateId={tpl.id}
                    className="transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3 border-t border-zinc-800/80">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-zinc-100 truncate">
                        {tpl.name}
                      </h2>
                      <span className="text-xs font-mono-tabular text-zinc-400 whitespace-nowrap shrink-0">
                        {GROUP_LABEL[tpl.group]} · {tpl.era} ·{' '}
                        {tpl.orientation === 'vertical' ? 'Vertical' : 'Horizontal'}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      {tpl.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-medium text-zinc-200 group-hover:underline">
                      {isCurrent ? 'Active Template' : 'Use Template'}
                    </span>
                    <span className="text-xs font-mono-tabular text-zinc-500">
                      {tpl.width}×{tpl.height}
                    </span>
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
