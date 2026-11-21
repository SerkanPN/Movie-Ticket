import { TICKET_TEMPLATES } from '../data/templates';
import { UI_COPY } from '../data/i18n';
import { TicketTemplateId, UILanguage } from '../types/ticket';
import { TemplateThumb } from './TemplateThumb';

interface TemplateStripProps {
  activeTemplateId: TicketTemplateId;
  lang: UILanguage;
  onSelectTemplate: (id: TicketTemplateId) => void;
}

export function TemplateStrip({
  activeTemplateId,
  lang,
  onSelectTemplate,
}: TemplateStripProps) {
  const copy = UI_COPY[lang];

  return (
    <div className="bg-[#151519] rounded-xl border border-zinc-800/90 p-3">
      <div className="flex items-center justify-between px-1 pb-2">
        <span className="text-xs font-semibold text-zinc-300">
          {copy.quickSwitchTemplate}
        </span>
        <span className="text-xs font-mono-tabular text-zinc-500">
          {TICKET_TEMPLATES.length} {lang === 'tr' ? 'Şablon' : 'Templates'}
        </span>
      </div>

      <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
        {TICKET_TEMPLATES.map((tpl) => {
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
              <span className="text-[11px] font-medium text-zinc-300 whitespace-nowrap max-w-[84px] truncate">
                {lang === 'tr' ? tpl.nameTr : tpl.nameEn}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
