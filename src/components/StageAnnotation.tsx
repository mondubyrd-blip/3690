import React from 'react';
import { X } from 'lucide-react';
import { ChakraNode, GenesisStage } from '../data/sacredData';

interface StageAnnotationProps {
  stage: GenesisStage;
  progress: number;
  selectedChakra: ChakraNode | null;
  hoveredChakra: ChakraNode | null;
  onClearChakra: () => void;
}

export const StageAnnotation: React.FC<StageAnnotationProps> = ({
  stage,
  progress,
  selectedChakra,
  hoveredChakra,
  onClearChakra,
}) => {
  const activeChakra = selectedChakra ?? hoveredChakra;

  return (
    <aside
      aria-label="Sacred Geometry Stage Information"
      className="pointer-events-none fixed top-5 left-5 z-10 w-[min(360px,calc(100vw-2.5rem))] select-none"
    >
      <div className="px-5 py-4 rounded-xl bg-[#090c14]/90 border border-[#e2b76e]/20">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="font-display text-[26px] leading-tight font-semibold tracking-tight text-[#f5efe3]">
            Harmonic Morphogenesis
          </h1>
          <span className="font-mono-tabular text-xs text-[#e2b76e] shrink-0">
            {Math.round(progress * 100)}%
          </span>
        </div>

        <p className="mt-1 text-xs text-slate-400 tracking-wide">
          Sacred Geometry <span aria-hidden="true">·</span> Platonic Solids{' '}
          <span aria-hidden="true">·</span> Subtle Anatomy
        </p>

        <div className="my-3 h-px bg-[#e2b76e]/15" />

        {activeChakra ? (
          <div className="pointer-events-auto">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  aria-hidden="true"
                  className="inline-block w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: activeChakra.color }}
                />
                <h2 className="font-display text-xl font-semibold text-[#f5efe3] truncate">
                  {activeChakra.sanskrit} — {activeChakra.name}
                </h2>
              </div>
              {selectedChakra && (
                <button
                  type="button"
                  onClick={onClearChakra}
                  aria-label="Close chakra details"
                  className="p-1.5 rounded-md text-slate-400 hover:text-[#f5efe3] hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#e2b76e]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="mt-1.5 text-xs text-[#e2b76e]/90 font-mono-tabular">
              {activeChakra.platonicSolid} <span aria-hidden="true">·</span>{' '}
              {activeChakra.element} <span aria-hidden="true">·</span>{' '}
              {activeChakra.petals} Petals
            </div>

            <p className="mt-2 text-[13px] leading-relaxed text-slate-300">
              {activeChakra.description}
            </p>

            <div className="mt-2.5 flex items-center gap-2 text-[11px] font-mono-tabular text-slate-400">
              <span>{activeChakra.location}</span>
              <span aria-hidden="true">·</span>
              <span>Bija: {activeChakra.seedMantra}</span>
              <span aria-hidden="true">·</span>
              <span>{activeChakra.frequencyHz}</span>
            </div>
          </div>
        ) : (
          <div>
            <h2 className="font-display text-xl font-semibold text-[#f5efe3] [text-wrap:balance]">
              {stage.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#e2b76e]/90">{stage.subtitle}</p>
            <p className="mt-2 text-[13px] leading-relaxed text-slate-300">
              {stage.description}
            </p>
            <p className="mt-2.5 text-[11px] font-mono-tabular text-slate-400">
              {stage.invariant}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};
