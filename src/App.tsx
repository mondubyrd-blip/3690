/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChakraLabelRefMap,
  ChakraOverlayLabels,
} from './components/ChakraOverlayLabels';
import { DockTab, GenesisDock } from './components/GenesisDock';
import { StageAnnotation } from './components/StageAnnotation';
import {
  CAMERA_PRESETS,
  CameraPreset,
  CHAKRAS,
  FeatureOffset,
  FeatureOffsetsMap,
  GENESIS_STAGES,
  GenesisStage,
  getStageForProgress,
  LayerVisibility,
  MovableFeatureId,
} from './data/sacredData';
import { SacredSceneEngine } from './three/SacredSceneEngine';

const INITIAL_LAYERS: LayerVisibility = {
  circles: true,
  metatron: true,
  platonics: true,
  chakras: true,
  chakraOverlay: true,
  kundalini: true,
  meridians: true,
  skeleton: true,
  organs: true,
  body: true,
  facialFeatures: true,
};

const INITIAL_OFFSETS: FeatureOffsetsMap = {
  hair: { x: 0, y: 0, z: 0 },
  eyes: { x: 0, y: 0, z: 0 },
  nose: { x: 0, y: 0, z: 0 },
  upperTeeth: { x: 0, y: 0, z: 0 },
  lowerTeeth: { x: 0, y: 0, z: 0 },
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SacredSceneEngine | null>(null);
  const chakraLabelRefs = useRef<ChakraLabelRefMap>({});
  const lastStageIdRef = useRef<string>(GENESIS_STAGES[0].id);
  const userMovedCameraRef = useRef<boolean>(false);

  const [prefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  const [progress, setProgress] = useState<number>(() =>
    prefersReducedMotion ? 1.0 : 0.02,
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(() => !prefersReducedMotion);
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [dockTab, setDockTab] = useState<DockTab>('layers');
  const [layers, setLayers] = useState<LayerVisibility>(INITIAL_LAYERS);
  const [selectedChakraId, setSelectedChakraId] = useState<string | null>(null);
  const [hoveredChakraId, setHoveredChakraId] = useState<string | null>(null);
  const [activeCameraId, setActiveCameraId] = useState<string>('three-quarter');
  const [kundaliniSpeed, setKundaliniSpeed] = useState<number>(() =>
    prefersReducedMotion ? 0 : 1,
  );
  const [skinOpacityOverride, setSkinOpacityOverride] = useState<number | null>(
    null,
  );
  const [jawOpen, setJawOpen] = useState<number>(0);
  const [eyeGaze, setEyeGaze] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [selectedFeatureId, setSelectedFeatureId] =
    useState<MovableFeatureId>('hair');
  const [featureOffsets, setFeatureOffsets] =
    useState<FeatureOffsetsMap>(INITIAL_OFFSETS);
  const [contextLost, setContextLost] = useState<boolean>(false);

  const activeStage = useMemo(() => getStageForProgress(progress), [progress]);

  const selectedChakra = useMemo(
    () => CHAKRAS.find((c) => c.id === selectedChakraId) ?? null,
    [selectedChakraId],
  );

  const hoveredChakra = useMemo(
    () => CHAKRAS.find((c) => c.id === hoveredChakraId) ?? null,
    [hoveredChakraId],
  );

  // Initialize Three.js Scene Engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new SacredSceneEngine(container, {
      onChakraHover: (id) => setHoveredChakraId(id),
      onChakraSelect: (id) => {
        setSelectedChakraId((prev) => (prev === id ? null : id));
      },
      onFeatureSelect: (featureId) => {
        setSelectedFeatureId(featureId);
        setDockTab('face');
        setCollapsed(false);
        if (featureId === 'upperTeeth' || featureId === 'lowerTeeth') {
          setJawOpen((prev) => (prev < 0.14 ? 0.24 : prev));
        }
      },
      onContextLost: (lost) => setContextLost(lost),
      onProjectChakras: (projections) => {
        for (let i = 0; i < projections.length; i++) {
          const p = projections[i];
          const el = chakraLabelRefs.current[p.id];
          if (!el) continue;
          if (!p.visible) {
            el.style.opacity = '0';
            el.style.visibility = 'hidden';
          } else {
            el.style.visibility = 'visible';
            el.style.opacity = '1';
            el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
          }
        }
      },
    });

    engineRef.current = engine;
    engine.setProgress(prefersReducedMotion ? 1.0 : 0.02);
    engine.setKundaliniSpeed(prefersReducedMotion ? 0 : 1);

    const markManualCam = () => {
      userMovedCameraRef.current = true;
    };
    container.addEventListener('pointerdown', markManualCam);
    container.addEventListener('wheel', markManualCam, { passive: true });

    return () => {
      container.removeEventListener('pointerdown', markManualCam);
      container.removeEventListener('wheel', markManualCam);
      engine.dispose();
      engineRef.current = null;
    };
  }, [prefersReducedMotion]);

  // Sync progress, layers, selected chakra, and facial controls to engine
  useEffect(() => {
    engineRef.current?.setProgress(progress);

    const stage = getStageForProgress(progress);
    if (stage.id !== lastStageIdRef.current) {
      lastStageIdRef.current = stage.id;
      if (isPlaying && !userMovedCameraRef.current) {
        engineRef.current?.transitionCamera(stage.cameraPos, stage.cameraTarget);
      }
    }
  }, [progress, isPlaying]);

  useEffect(() => {
    engineRef.current?.setLayers(layers);
  }, [layers]);

  useEffect(() => {
    engineRef.current?.setSelectedChakra(selectedChakraId);
  }, [selectedChakraId]);

  useEffect(() => {
    engineRef.current?.setKundaliniSpeed(kundaliniSpeed);
  }, [kundaliniSpeed]);

  useEffect(() => {
    engineRef.current?.setSkinOpacityOverride(skinOpacityOverride);
  }, [skinOpacityOverride]);

  useEffect(() => {
    engineRef.current?.setJawOpen(jawOpen);
  }, [jawOpen]);

  useEffect(() => {
    engineRef.current?.setEyeGaze(eyeGaze.x, eyeGaze.y);
  }, [eyeGaze]);

  useEffect(() => {
    engineRef.current?.setFeatureOffsets(featureOffsets);
  }, [featureOffsets]);

  useEffect(() => {
    engineRef.current?.setSelectedFeature(
      dockTab === 'face' ? selectedFeatureId : null,
    );
  }, [dockTab, selectedFeatureId]);

  // Smooth morphogenesis playback loop
  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      setProgress((prev) => {
        const next = prev + dt * 0.026; // ~38 seconds full morphogenesis
        if (next >= 1) {
          setIsPlaying(false);
          return 1;
        }
        return next;
      });
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying]);

  // Keyboard shortcuts: H toggles HUD, Space toggles Play/Pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setCollapsed((c) => !c);
      } else if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((playing) => {
          if (!playing && progress >= 0.995) {
            userMovedCameraRef.current = false;
            setProgress(0);
          }
          return !playing;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [progress]);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((playing) => {
      if (!playing && progress >= 0.995) {
        userMovedCameraRef.current = false;
        setProgress(0);
      }
      return !playing;
    });
  }, [progress]);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setSelectedChakraId(null);
    setSkinOpacityOverride(null);
    setJawOpen(0);
    setEyeGaze({ x: 0, y: 0 });
    setFeatureOffsets(INITIAL_OFFSETS);
    userMovedCameraRef.current = false;
    setProgress(0.02);
    const first = GENESIS_STAGES[0];
    engineRef.current?.transitionCamera(first.cameraPos, first.cameraTarget);
  }, []);

  const handleProgressChange = useCallback((value: number) => {
    setIsPlaying(false);
    setProgress(value);
  }, []);

  const handleSelectStage = useCallback((stage: GenesisStage) => {
    setIsPlaying(false);
    setSelectedChakraId(null);
    userMovedCameraRef.current = false;
    setProgress(stage.progressValue);
    engineRef.current?.transitionCamera(stage.cameraPos, stage.cameraTarget);
  }, []);

  const handleToggleLayer = useCallback((key: keyof LayerVisibility) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleSelectChakra = useCallback(
    (chakraId: string) => {
      const chakra = CHAKRAS.find((c) => c.id === chakraId);
      if (!chakra) return;

      setSelectedChakraId((prev) => (prev === chakraId ? null : chakraId));
      setIsPlaying(false);
      // Ensure morphogenesis has progressed enough to reveal Chakras
      if (progress < 0.62) {
        setProgress(0.72);
      }
      setLayers((prev) => ({ ...prev, chakras: true }));
      engineRef.current?.transitionCamera(
        [1.55, chakra.y + 0.12, 2.35],
        [0, chakra.y, 0],
      );
    },
    [progress],
  );

  const handleSelectCamera = useCallback((preset: CameraPreset) => {
    setActiveCameraId(preset.id);
    userMovedCameraRef.current = true;
    engineRef.current?.transitionCamera(preset.position, preset.target);
  }, []);

  const handleTabChange = useCallback(
    (tab: DockTab) => {
      setDockTab(tab);
      if (tab === 'face' && progress < 0.96) {
        setIsPlaying(false);
        setProgress(1.0);
        const facePreset = CAMERA_PRESETS.find((c) => c.id === 'face-closeup');
        if (facePreset) {
          setActiveCameraId(facePreset.id);
          engineRef.current?.transitionCamera(
            facePreset.position,
            facePreset.target,
          );
        }
      }
    },
    [progress],
  );

  const handleSelectFeature = useCallback(
    (id: MovableFeatureId) => {
      setSelectedFeatureId(id);
      if (progress < 0.96) {
        setIsPlaying(false);
        setProgress(1.0);
      }
      if (id === 'upperTeeth' || id === 'lowerTeeth') {
        setJawOpen((prev) => (prev < 0.14 ? 0.24 : prev));
      }
    },
    [progress],
  );

  const handleFeatureOffsetChange = useCallback(
    (id: MovableFeatureId, offset: FeatureOffset) => {
      setFeatureOffsets((prev) => ({
        ...prev,
        [id]: offset,
      }));
    },
    [],
  );

  const handleResetFeatureOffset = useCallback((id: MovableFeatureId) => {
    setFeatureOffsets((prev) => ({
      ...prev,
      [id]: { x: 0, y: 0, z: 0 },
    }));
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#07090f]">
      {/* Dedicated WebGL Mount Container (isolated from React HUD re-renders) */}
      <div
        ref={mountRef}
        aria-label="Interactive 3D sacred geometry and subtle body viewport"
        className="w-full h-full"
      />

      {contextLost && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#07090f]/95 text-center px-6">
          <div className="max-w-md rounded-xl bg-[#0e121e] border border-[#e2b76e]/30 p-6">
            <h2 className="font-display text-2xl font-semibold text-[#f5efe3]">
              WebGL Context Interrupted
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Graphics context paused by the browser. Reload or restore your display tab to resume rendering the 3D geometry.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 rounded-lg bg-[#e2b76e] text-[#090c14] text-xs font-semibold hover:bg-[#edd097] transition-colors"
            >
              Reload Scene
            </button>
          </div>
        </div>
      )}

      <ChakraOverlayLabels
        labelRefs={chakraLabelRefs}
        selectedChakraId={selectedChakraId}
        onSelectChakra={handleSelectChakra}
      />

      <StageAnnotation
        stage={activeStage}
        progress={progress}
        selectedChakra={selectedChakra}
        hoveredChakra={hoveredChakra}
        onClearChakra={() => {
          setSelectedChakraId(null);
          const fallback = CAMERA_PRESETS[0];
          engineRef.current?.transitionCamera(fallback.position, fallback.target);
        }}
      />

      <GenesisDock
        progress={progress}
        isPlaying={isPlaying}
        collapsed={collapsed}
        activeTab={dockTab}
        activeStage={activeStage}
        layers={layers}
        selectedChakraId={selectedChakraId}
        activeCameraId={activeCameraId}
        kundaliniSpeed={kundaliniSpeed}
        skinOpacityOverride={skinOpacityOverride}
        jawOpen={jawOpen}
        eyeGaze={eyeGaze}
        selectedFeatureId={selectedFeatureId}
        featureOffsets={featureOffsets}
        onTabChange={handleTabChange}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        onTogglePlay={handleTogglePlay}
        onReset={handleReset}
        onProgressChange={handleProgressChange}
        onSelectStage={handleSelectStage}
        onToggleLayer={handleToggleLayer}
        onSelectChakra={handleSelectChakra}
        onSelectCamera={handleSelectCamera}
        onKundaliniSpeedChange={setKundaliniSpeed}
        onSkinOpacityChange={setSkinOpacityOverride}
        onJawOpenChange={setJawOpen}
        onEyeGazeChange={setEyeGaze}
        onSelectFeature={handleSelectFeature}
        onFeatureOffsetChange={handleFeatureOffsetChange}
        onResetFeatureOffset={handleResetFeatureOffset}
      />
    </main>
  );
}
