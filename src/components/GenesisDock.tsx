import React from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  CameraPreset,
  CHAKRAS,
  FeatureOffset,
  FeatureOffsetsMap,
  GENESIS_STAGES,
  GenesisStage,
  LayerVisibility,
  MOVABLE_FEATURES,
  MovableFeatureId,
} from '../data/sacredData';

export type DockTab = 'layers' | 'face' | 'chakras' | 'camera';

interface GenesisDockProps {
  progress: number;
  isPlaying: boolean;
  collapsed: boolean;
  activeTab: DockTab;
  activeStage: GenesisStage;
  layers: LayerVisibility;
  selectedChakraId: string | null;
  activeCameraId: string;
  kundaliniSpeed: number;
  skinOpacityOverride: number | null;
  jawOpen: number;
  eyeGaze: { x: number; y: number };
  selectedFeatureId: MovableFeatureId;
  featureOffsets: FeatureOffsetsMap;
  onTabChange: (tab: DockTab) => void;
  onToggleCollapse: () => void;
  onTogglePlay: () => void;
  onReset: () => void;
  onProgressChange: (value: number) => void;
  onSelectStage: (stage: GenesisStage) => void;
  onToggleLayer: (key: keyof LayerVisibility) => void;
  onSelectChakra: (chakraId: string) => void;
  onSelectCamera: (preset: CameraPreset) => void;
  onKundaliniSpeedChange: (speed: number) => void;
  onSkinOpacityChange: (value: number | null) => void;
  onJawOpenChange: (radians: number) => void;
  onEyeGazeChange: (next: { x: number; y: number }) => void;
  onSelectFeature: (id: MovableFeatureId) => void;
  onFeatureOffsetChange: (id: MovableFeatureId, offset: FeatureOffset) => void;
  onResetFeatureOffset: (id: MovableFeatureId) => void;
}

const LAYER_ITEMS: Array<{ key: keyof LayerVisibility; label: string }> = [
  { key: 'circles', label: 'Circles' },
  { key: 'metatron', label: "Metatron's Cube" },
  { key: 'platonics', label: 'Platonic Solids' },
  { key: 'chakras', label: 'Chakras' },
  { key: 'chakraOverlay', label: 'Chakra Pins' },
  { key: 'kundalini', label: 'Kundalini' },
  { key: 'meridians', label: 'Meridians' },
  { key: 'skeleton', label: 'Skeleton' },
  { key: 'organs', label: 'Organs' },
  { key: 'body', label: 'Skin Shell' },
  { key: 'facialFeatures', label: 'Face Meshes' },
];

const KUNDALINI_SPEEDS = [
  { value: 0, label: 'Paused' },
  { value: 0.5, label: '0.5×' },
  { value: 1, label: '1×' },
  { value: 2, label: '2×' },
];

export const GenesisDock: React.FC<GenesisDockProps> = ({
  progress,
  isPlaying,
  collapsed,
  activeTab,
  activeStage,
  layers,
  selectedChakraId,
  activeCameraId,
  kundaliniSpeed,
  skinOpacityOverride,
  jawOpen,
  eyeGaze,
  selectedFeatureId,
  featureOffsets,
  onTabChange,
  onToggleCollapse,
  onTogglePlay,
  onReset,
  onProgressChange,
  onSelectStage,
  onToggleLayer,
  onSelectChakra,
  onSelectCamera,
  onKundaliniSpeedChange,
  onSkinOpacityChange,
  onJawOpenChange,
  onEyeGazeChange,
  onSelectFeature,
  onFeatureOffsetChange,
  onResetFeatureOffset,
}) => {
  const activeOffset = featureOffsets[selectedFeatureId];
  const autoSkinApprox =
    progress < 0.66
      ? 0
      : progress < 0.88
        ? 0.36
        : Math.min(1, 0.36 + ((progress - 0.88) / 0.105) * 0.64);
  const displayedSkinPct = Math.round(
    (skinOpacityOverride !== null ? skinOpacityOverride : autoSkinApprox) * 100,
  );

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(1040px,95vw)] flex flex-col items-center pointer-events-none">
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#090c14]/92 border border-[#e2b76e]/25 text-xs font-medium text-[#e6decb] hover:text-white hover:border-[#e2b76e]/50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e2b76e]"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5 text-[#e2b76e]" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5 text-[#e2b76e]" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {!collapsed && (
        <section
          aria-label="Morphogenesis Controls"
          className="pointer-events-auto w-full rounded-xl bg-[#090c14]/92 border border-[#e2b76e]/20 px-4 py-3 shadow-2xl"
        >
          {/* Row 1: Transport + Continuous Timeline Slider */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onTogglePlay}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#e2b76e] text-[#090c14] text-xs font-semibold hover:bg-[#edd097] transition-colors whitespace-nowrap shrink-0 min-h-[36px] focus-visible:outline-2 focus-visible:outline-white"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onReset}
                aria-label="Reset morphogenesis"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 min-h-[36px] focus-visible:outline-2 focus-visible:outline-[#e2b76e]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            <div className="flex-1 flex items-center gap-3 min-w-[180px]">
              <label htmlFor="genesis-progress" className="sr-only">
                Genesis Morphogenesis Progression
              </label>
              <input
                id="genesis-progress"
                type="range"
                min={0}
                max={1000}
                value={Math.round(progress * 1000)}
                onChange={(e) => onProgressChange(Number(e.target.value) / 1000)}
                className="genesis-slider w-full"
              />
              <span className="font-mono-tabular text-xs text-[#e2b76e] w-10 text-right shrink-0">
                {Math.round(progress * 100)}%
              </span>
            </div>

            {/* Kundalini Upward Spine Flow Speed */}
            <div className="hidden lg:flex items-center gap-1.5 pl-2 border-l border-white/10 shrink-0">
              <span className="text-[11px] text-slate-400 whitespace-nowrap mr-1">
                Kundalini Flow
              </span>
              {KUNDALINI_SPEEDS.map((sp) => (
                <button
                  key={sp.value}
                  type="button"
                  onClick={() => onKundaliniSpeedChange(sp.value)}
                  className={`px-2 py-1 rounded text-[11px] font-mono-tabular transition-colors whitespace-nowrap shrink-0 ${
                    kundaliniSpeed === sp.value
                      ? 'bg-[#e2b76e]/25 text-[#f5efe3] border border-[#e2b76e]/50'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {sp.label}
                </button>
              ))}
            </div>
          </div>

          {/* Row 2: 8 Stage Jump Selector */}
          <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
            {GENESIS_STAGES.map((stage) => {
              const isActive = activeStage.id === stage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => onSelectStage(stage)}
                  className={`px-2 py-1.5 rounded-lg text-left transition-colors border whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-[#e2b76e] ${
                    isActive
                      ? 'bg-[#e2b76e]/16 border-[#e2b76e]/60 text-[#f8f2e4]'
                      : 'bg-white/[0.03] border-white/[0.07] text-slate-400 hover:text-slate-200 hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="font-mono-tabular text-[10px] text-[#e2b76e] mr-1">
                    {stage.index}
                  </span>
                  <span className="text-[11px] font-medium">{stage.label}</span>
                </button>
              );
            })}
          </div>

          {/* Row 3: Compact Sub-Controls (Layers | Face & Skin | Chakras | Camera) */}
          <div className="mt-2.5 pt-2.5 border-t border-white/10 flex flex-col gap-2.5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
              <div
                role="tablist"
                aria-label="Inspector Tabs"
                className="inline-flex items-center gap-1 p-1 rounded-lg bg-white/[0.04] border border-white/[0.06] self-start shrink-0"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'layers'}
                  onClick={() => onTabChange('layers')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'layers'
                      ? 'bg-[#e2b76e]/20 text-[#f5efe3]'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Layers</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'face'}
                  onClick={() => onTabChange('face')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'face'
                      ? 'bg-[#e2b76e]/20 text-[#f5efe3]'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Face & Skin</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'chakras'}
                  onClick={() => onTabChange('chakras')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'chakras'
                      ? 'bg-[#e2b76e]/20 text-[#f5efe3]'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Chakras</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'camera'}
                  onClick={() => onTabChange('camera')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'camera'
                      ? 'bg-[#e2b76e]/20 text-[#f5efe3]'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Camera</span>
                </button>
              </div>

              {activeTab !== 'face' && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {activeTab === 'layers' &&
                    LAYER_ITEMS.map((item) => {
                      const enabled = layers[item.key];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => onToggleLayer(item.key)}
                          aria-pressed={enabled}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                            enabled
                              ? 'bg-white/10 border-[#e2b76e]/40 text-[#f5efe3]'
                              : 'bg-transparent border-white/10 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}

                  {activeTab === 'chakras' &&
                    CHAKRAS.map((c) => {
                      const active = selectedChakraId === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => onSelectChakra(c.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-white/12 border-[#e2b76e]/60 text-white'
                              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:text-white hover:bg-white/[0.07]'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="w-2 h-2 rounded-sm shrink-0"
                            style={{ backgroundColor: c.color }}
                          />
                          <span>{c.sanskrit}</span>
                        </button>
                      );
                    })}

                  {activeTab === 'camera' &&
                    CAMERA_PRESETS.map((preset) => {
                      const active = activeCameraId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onSelectCamera(preset)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-[#e2b76e]/20 border-[#e2b76e]/50 text-[#f5efe3]'
                              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:text-white hover:bg-white/[0.07]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                </div>
              )}

              {activeTab === 'face' && (
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 whitespace-nowrap">
                      Skin Opacity
                    </span>
                    <input
                      aria-label="Skin Opacity"
                      type="range"
                      min={0}
                      max={100}
                      value={displayedSkinPct}
                      onChange={(e) =>
                        onSkinOpacityChange(Number(e.target.value) / 100)
                      }
                      className="genesis-slider w-24"
                    />
                    <span className="font-mono-tabular text-[11px] text-[#e2b76e] w-9 text-right">
                      {displayedSkinPct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => onSkinOpacityChange(null)}
                      className={`px-2 py-0.5 rounded border text-[11px] whitespace-nowrap ${
                        skinOpacityOverride === null
                          ? 'border-[#e2b76e]/50 bg-[#e2b76e]/15 text-[#f5efe3]'
                          : 'border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      Auto
                    </button>
                  </div>

                  <div className="flex items-center gap-2 pl-2 border-l border-white/10">
                    <span className="text-slate-400 whitespace-nowrap">
                      Jaw Open
                    </span>
                    <input
                      aria-label="Jaw Open Angle"
                      type="range"
                      min={0}
                      max={42}
                      value={Math.round(jawOpen * 100)}
                      onChange={(e) =>
                        onJawOpenChange(Number(e.target.value) / 100)
                      }
                      className="genesis-slider w-20"
                    />
                    <span className="font-mono-tabular text-[11px] text-slate-300 w-7 text-right">
                      {Math.round((jawOpen * 180) / Math.PI)}°
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pl-2 border-l border-white/10">
                    <span className="text-slate-400 whitespace-nowrap">
                      Gaze H/V
                    </span>
                    <input
                      aria-label="Horizontal Eye Gaze"
                      type="range"
                      min={-100}
                      max={100}
                      value={Math.round(eyeGaze.x * 100)}
                      onChange={(e) =>
                        onEyeGazeChange({
                          ...eyeGaze,
                          x: Number(e.target.value) / 100,
                        })
                      }
                      className="genesis-slider w-16"
                    />
                    <input
                      aria-label="Vertical Eye Gaze"
                      type="range"
                      min={-100}
                      max={100}
                      value={Math.round(eyeGaze.y * 100)}
                      onChange={(e) =>
                        onEyeGazeChange({
                          ...eyeGaze,
                          y: Number(e.target.value) / 100,
                        })
                      }
                      className="genesis-slider w-16"
                    />
                  </div>
                </div>
              )}
            </div>

            {activeTab === 'face' && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  <span className="text-[11px] text-slate-400 mr-1 whitespace-nowrap">
                    Move Mesh:
                  </span>
                  {MOVABLE_FEATURES.map((f) => {
                    const selected = selectedFeatureId === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onSelectFeature(f.id)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                          selected
                            ? 'bg-[#e2b76e]/20 border-[#e2b76e]/60 text-[#f5efe3]'
                            : 'bg-white/[0.03] border-white/10 text-slate-300 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  {(['x', 'y', 'z'] as const).map((axis) => (
                    <label key={axis} className="flex items-center gap-1.5">
                      <span className="font-mono-tabular uppercase text-[11px] text-[#e2b76e]">
                        {axis}
                      </span>
                      <input
                        aria-label={`${selectedFeatureId} ${axis} offset`}
                        type="range"
                        min={-120}
                        max={120}
                        value={Math.round(activeOffset[axis] * 1000)}
                        onChange={(e) =>
                          onFeatureOffsetChange(selectedFeatureId, {
                            ...activeOffset,
                            [axis]: Number(e.target.value) / 1000,
                          })
                        }
                        className="genesis-slider w-20"
                      />
                    </label>
                  ))}
                  <button
                    type="button"
                    onClick={() => onResetFeatureOffset(selectedFeatureId)}
                    className="px-2 py-1 rounded border border-white/10 text-[11px] text-slate-300 hover:text-white hover:bg-white/5 whitespace-nowrap"
                  >
                    Reset Part
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
