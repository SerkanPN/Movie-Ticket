import { useState } from 'react';
import {
  MultiPosterDocument,
  MultiPosterSettings,
  MultiPosterSlot,
  SavedDesign,
  TicketFilterId,
} from '../types/ticket';
import { MultiPosterCanvas } from './MultiPosterCanvas';
import { MultiPosterSidebar } from './MultiPosterSidebar';

interface MultiPosterStudioProps {
  doc: MultiPosterDocument;
  savedItems: SavedDesign[];
  onUpdateDoc: (updated: MultiPosterDocument) => void;
  onSave: () => void;
  onCopy: () => void;
  onPrint: () => void;
}

export function MultiPosterStudio({
  doc,
  savedItems,
  onUpdateDoc,
  onSave,
  onCopy,
  onPrint,
}: MultiPosterStudioProps) {
  const [selectedSlotIndex, setSelectedSlotIndex] = useState(0);

  const handleSelectSlot = (idx: number) => {
    setSelectedSlotIndex(Math.max(0, Math.min(idx, doc.slots.length - 1)));
  };

  const handleUpdateSlot = (idx: number, patch: Partial<MultiPosterSlot>) => {
    const newSlots = doc.slots.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onUpdateDoc({
      ...doc,
      slots: newSlots,
    });
  };

  const handleUpdateSettings = (patch: Partial<MultiPosterSettings>) => {
    onUpdateDoc({
      ...doc,
      settings: {
        ...doc.settings,
        ...patch,
      },
    });
  };

  const handleApplyCurated = (curated: MultiPosterDocument) => {
    onUpdateDoc(JSON.parse(JSON.stringify(curated)));
    setSelectedSlotIndex(0);
  };

  const handleSelectFilter = (filterId: TicketFilterId, defaultSoftness: number) => {
    onUpdateDoc({
      ...doc,
      settings: {
        ...doc.settings,
        filter: filterId,
        softness: filterId === 'none' ? 12 : defaultSoftness,
      },
    });
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch lg:h-[calc(100vh-116px)] min-h-[650px]">
        {/* Left/Center Stage: Interactive Multi-Poster Preview */}
        <div className="lg:col-span-8 flex flex-col gap-4 h-full min-h-[520px]">
          <MultiPosterCanvas
            doc={doc}
            selectedSlotIndex={selectedSlotIndex}
            onSelectSlot={handleSelectSlot}
            onSelectFilter={handleSelectFilter}
            onSave={onSave}
            onCopy={onCopy}
            onPrint={onPrint}
          />
        </div>

        {/* Right Column: Studio Inspector */}
        <div className="lg:col-span-4 h-full min-h-[540px] print:hidden">
          <MultiPosterSidebar
            doc={doc}
            selectedSlotIndex={selectedSlotIndex}
            savedItems={savedItems}
            onSelectSlot={handleSelectSlot}
            onUpdateSlot={handleUpdateSlot}
            onUpdateSettings={handleUpdateSettings}
            onApplyCurated={handleApplyCurated}
          />
        </div>
      </div>
    </div>
  );
}
