import React from 'react';
import { CHAKRAS } from '../data/sacredData';

export interface ChakraLabelRefMap {
  [id: string]: HTMLDivElement | null;
}

interface ChakraOverlayLabelsProps {
  labelRefs: React.MutableRefObject<ChakraLabelRefMap>;
  selectedChakraId: string | null;
  onSelectChakra: (id: string) => void;
}

export const ChakraOverlayLabels: React.FC<ChakraOverlayLabelsProps> = ({
  labelRefs,
  selectedChakraId,
  onSelectChakra,
}) => {
  return (
    <div
      aria-label="Chakra Anatomical Overlay"
      className="pointer-events-none fixed inset-0 z-[5] overflow-hidden select-none"
    >
      {CHAKRAS.map((chakra, idx) => {
        const isSelected = selectedChakraId === chakra.id;
        const alignLeft = idx % 2 === 1;

        return (
          <div
            key={chakra.id}
            ref={(el) => {
              labelRefs.current[chakra.id] = el;
            }}
            style={{
              opacity: 0,
              transform: 'translate3d(-9999px, -9999px, 0)',
            }}
            className="pointer-events-none absolute top-0 left-0 transition-opacity duration-150"
          >
            <button
              type="button"
              onClick={() => onSelectChakra(chakra.id)}
              className={`pointer-events-auto flex items-center gap-1.5 -translate-y-1/2 focus-visible:outline-2 focus-visible:outline-[#e2b76e] ${
                alignLeft
                  ? '-translate-x-full flex-row-reverse pr-4'
                  : 'pl-4'
              }`}
            >
              <span
                aria-hidden="true"
                className="w-6 h-px shrink-0"
                style={{
                  backgroundColor: isSelected
                    ? chakra.color
                    : 'rgba(226, 183, 110, 0.5)',
                }}
              />

              <span
                className={`px-2 py-1 rounded-md border text-left transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#090c14]/95 border-[#e2b76e]/70 text-white'
                    : 'bg-[#090c14]/84 border-white/12 text-slate-200 hover:border-[#e2b76e]/50 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium">
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-sm shrink-0"
                    style={{ backgroundColor: chakra.color }}
                  />
                  <span>{chakra.sanskrit}</span>
                  <span className="text-slate-400 font-normal">
                    · {chakra.platonicSolid.split(' ')[0]}
                  </span>
                </span>
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
};
