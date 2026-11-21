import { useState } from 'react';
import { TICKET_TEMPLATES } from '../data/templates';
import { TemplateGroup, TicketOrientation, TicketTemplateId } from '../types/ticket';
import { TemplateThumb } from './TemplateThumb';

interface TemplateGalleryViewProps {
  activeTemplateId: TicketTemplateId;
  onSelectTemplate: (id: TicketTemplateId) => void;
}

export function TemplateGalleryView({
  activeTemplateId,
  onSelectTemplate,
}: TemplateGalleryViewProps) {
  const [groupFilter, setGroupFilter] = useState<'all' | TemplateGroup>('all');
  const [orientationFilter, setOrientationFilter] = useState<'all' | TicketOrientation>('all');

  const filtered = TICKET_TEMPLATES.filter((t) => {
    const matchGroup = groupFilter === 'all' ? true : t.group === groupFilter;
    const matchOrient =
      orientationFilter === 'all' ? true : t.orientation === orientationFilter;
    return matchGroup && matchOrient;
  });

  return (
    <section className="max-w-[1280px] mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-100">
            Vintage Ticket &amp; Travel Tag Templates
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Choose from 22 die-cut cinema tickets, concert stubs, and international airline baggage tags.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-[#16161A] border border-zinc-800 rounded-lg">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'ticket', label: 'Event Tickets' },
                { id: 'travel', label: 'Travel Tags' },
              ] as const
            ).map((item) => {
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
      </div>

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
                      {tpl.group === 'travel' ? 'Travel Tag' : 'Ticket'} · {tpl.era} ·{' '}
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
    </section>
  );
}
