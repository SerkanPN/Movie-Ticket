import { useState } from 'react';
import { TICKET_TEMPLATES } from '../data/templates';
import { TemplateGroup, TicketTemplateId } from '../types/ticket';
import { TemplateThumb } from './TemplateThumb';

interface TemplateStripProps {
  activeTemplateId: TicketTemplateId;
  onSelectTemplate: (id: TicketTemplateId) => void;
}

export function TemplateStrip({
  activeTemplateId,
  onSelectTemplate,
}: TemplateStripProps) {
  const [groupFilter, setGroupFilter] = useState<'all' | TemplateGroup>('all');

  const items = TICKET_TEMPLATES.filter((t) =>
    groupFilter === 'all' ? true : t.group === groupFilter
  );

  return (
    <div className="bg-[#151519] rounded-xl border border-zinc-800/90 p-3">
      <div className="flex items-center justify-between gap-4 px-1 pb-2.5">
        <div className="flex items-center gap-1 p-0.5 bg-[#0D0D0F] border border-zinc-800 rounded-lg">
          {(
            [
              { id: 'all', label: 'All Templates' },
              { id: 'ticket', label: 'Event Tickets' },
              { id: 'travel', label: 'Travel Tags' },
            ] as const
          ).map((tab) => {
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

        <span className="text-xs font-mono-tabular text-zinc-500 whitespace-nowrap shrink-0">
          {items.length} Templates
        </span>
      </div>

      <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
        {items.map((tpl) => {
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
              <span className="text-[11px] font-medium text-zinc-300 whitespace-nowrap max-w-[92px] truncate">
                {tpl.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
