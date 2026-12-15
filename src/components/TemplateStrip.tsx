import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { TICKET_TEMPLATES } from '../data/templates';
import { TemplateGroup, TicketTemplateId } from '../types/ticket';
import { TemplateThumb } from './TemplateThumb';

interface TemplateStripProps {
  activeTemplateId: TicketTemplateId;
  onSelectTemplate: (id: TicketTemplateId) => void;
}

const GROUP_TABS: { id: 'all' | TemplateGroup; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'concert', label: 'Concert' },
  { id: 'movie', label: 'Movie' },
  { id: 'flight', label: 'Flight' },
  { id: 'travel', label: 'Travel Tags' },
  { id: 'special', label: 'Special Events' },
];

export function TemplateStrip({
  activeTemplateId,
  onSelectTemplate,
}: TemplateStripProps) {
  const [groupFilter, setGroupFilter] = useState<'all' | TemplateGroup>('all');
  const [query, setQuery] = useState('');

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TICKET_TEMPLATES.filter((t) => {
      const matchGroup = groupFilter === 'all' ? true : t.group === groupFilter;
      if (!matchGroup) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.defaultFields.title.toLowerCase().includes(q) ||
        t.defaultFields.headerTag.toLowerCase().includes(q) ||
        t.era.toLowerCase().includes(q)
      );
    });
  }, [groupFilter, query]);

  return (
    <div className="bg-[#151519] rounded-xl border border-zinc-800/90 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-1 pb-2.5">
        <div className="flex items-center gap-1 p-0.5 bg-[#0D0D0F] border border-zinc-800 rounded-lg overflow-x-auto">
          {GROUP_TABS.map((tab) => {
            const active = groupFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGroupFilter(tab.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 100 templates..."
              className="w-44 bg-[#0D0D0F] border border-zinc-800 rounded-md pl-8 pr-7 py-1 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <span className="text-xs font-mono-tabular text-zinc-500 whitespace-nowrap shrink-0">
            {items.length} Shown
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
        {items.length === 0 ? (
          <div className="w-full py-5 text-center text-xs text-zinc-500">
            No templates matched &ldquo;{query}&rdquo;.
          </div>
        ) : (
          items.map((tpl) => {
            const active = tpl.id === activeTemplateId;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelectTemplate(tpl.id)}
                className={`shrink-0 flex flex-col items-center gap-1.5 p-2 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'border-zinc-100 bg-[#1F1F25] ring-1 ring-white/25'
                    : 'border-zinc-800 bg-[#19191E] hover:border-zinc-600'
                }`}
              >
                <div className="w-20 h-14 bg-[#0D0D0F] rounded flex items-center justify-center p-1.5 overflow-hidden">
                  <TemplateThumb templateId={tpl.id} />
                </div>
                <span className="text-[11px] font-medium text-zinc-300 whitespace-nowrap max-w-[100px] truncate">
                  {tpl.name}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
