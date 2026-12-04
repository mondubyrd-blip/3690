import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  FeatureOffsetsMap,
  LayerVisibility,
  MOVABLE_FEATURES,
  MovableFeatureId,
} from '../data/sacredData';
import {
  buildFacialFeaturesSystem,
  buildInternalOrgansSystem,
  buildSkeletonSystem,
} from './internalAnatomyBuilder';
import { createSacredMaterialKit, SacredMaterialKit } from './materials';
import {
  buildChakrasSystem,
  buildCirclesSystem,
  buildHumanBodySystem,
  buildKundaliniSystem,
  buildMeridiansSystem,
  buildMetatronCube,
  buildPlatonicAndDodecahedronSystem,
  MATRIX_CENTER_Y,
} from './sacredGeometryBuilders';

// Pre-allocated math helpers (zero GC inside render loop)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _mouse = new THREE.Vector2();

function smoothWindow(x: number, start: number, end: number): number {
  if (x <= start) return 0;
  if (x >= end) return 1;
  const t = (x - start) / (end - start);
  return t * t * (3 - 2 * t);
}

export interface ChakraScreenProjection {
  id: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface EngineCallbacks {
  onChakraHover: (chakraId: string | null) => void;
  onChakraSelect: (chakraId: string | null) => void;
  onFeatureSelect: (featureId: MovableFeatureId) => void;
  onContextLost: (lost: boolean) => void;
  onProjectChakras: (projections: ChakraScreenProjection[]) => void;
}

export class SacredSceneEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;

  private matKit: SacredMaterialKit;
  private pmremRT: THREE.WebGLRenderTarget;
  private heartLight: THREE.PointLight;

  private circlesSys: ReturnType<typeof buildCirclesSystem>;
  private metatronSys: ReturnType<typeof buildMetatronCube>;
  private platonicSys: ReturnType<typeof buildPlatonicAndDodecahedronSystem>;
  private chakrasSys: ReturnType<typeof buildChakrasSystem>;
  private kundaliniSys: ReturnType<typeof buildKundaliniSystem>;
  private meridiansSys: ReturnType<typeof buildMeridiansSystem>;
  private bodySys: ReturnType<typeof buildHumanBodySystem>;
  private skeletonSys: ReturnType<typeof buildSkeletonSystem>;
  private organsSys: ReturnType<typeof buildInternalOrgansSystem>;
  private facialSys: ReturnType<typeof buildFacialFeaturesSystem>;
  private featureRingMesh: THREE.Mesh;
  private featureRingGeo: THREE.BufferGeometry;
  private featureRingMat: THREE.MeshBasicMaterial;

  private floorGroup: THREE.Group;
  private starPoints: THREE.Points;
  private starGeo: THREE.BufferGeometry;
  private starMat: THREE.PointsMaterial;

  private raycaster = new THREE.Raycaster();
  private lastRaycastAt = 0;
  private pointerDownPos = { x: 0, y: 0 };

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Interactive animation state
  private targetProgress = 0.04;
  private currentProgress = 0.04;
  private selectedChakraId: string | null = null;
  private hoveredChakraId: string | null = null;
  private selectedFeatureId: MovableFeatureId | null = null;
  private kundaliniSpeed = 1.0;
  private skinOpacityOverride: number | null = null;
  private jawOpen = 0;
  private eyeGaze = { x: 0, y: 0 };
  private featureOffsets: FeatureOffsetsMap = {
    hair: { x: 0, y: 0, z: 0 },
    eyes: { x: 0, y: 0, z: 0 },
    nose: { x: 0, y: 0, z: 0 },
    upperTeeth: { x: 0, y: 0, z: 0 },
    lowerTeeth: { x: 0, y: 0, z: 0 },
  };
  private flowTime = 0;
  private projections: ChakraScreenProjection[] = [];
  private layers: LayerVisibility = {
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

  // Smooth camera transition state
  private camAnimating = false;
  private camTargetPos = new THREE.Vector3(2.85, 2.2, 5.15);
  private camTargetLook = new THREE.Vector3(0, 1.92, 0);

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x07090f);
    this.scene.fog = new THREE.FogExp2(0x07090f, 0.042);

    const aspect = Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1);
    this.camera = new THREE.PerspectiveCamera(44, aspect, 0.1, 60);
    this.camera.position.set(0, 2.15, 4.4);

    // Studio Environment Reflection (mandatory on all devices)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.pmremRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.pmremRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // 3-Point Warm/Cool Studio Lighting
    const hemi = new THREE.HemisphereLight(0x9cb4e8, 0x1a1510, 0.65);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe7c2, 2.1);
    keyLight.position.set(4.5, 7.5, 5.2);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -1;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6e9eff, 1.35);
    rimLight.position.set(-4.8, 4.2, -5.0);
    this.scene.add(rimLight);

    this.heartLight = new THREE.PointLight(0xe6bc73, 0.9, 6.5, 1.8);
    this.heartLight.position.set(0, 2.38, 0.2);
    this.scene.add(this.heartLight);

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 2.02, 0);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 10.5;
    this.controls.minPolarAngle = 0.12;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.enablePan = true;
    this.controls.addEventListener('start', () => {
      // Cancel scripted transition immediately on manual user drag/zoom
      this.camAnimating = false;
    });

    // Materials & Sacred Systems
    this.matKit = createSacredMaterialKit(this.renderer, this.isSoftwareGl);

    this.floorGroup = this.buildFloorPedestal();
    this.scene.add(this.floorGroup);

    const stars = this.buildAmbientStarfield();
    this.starPoints = stars.points;
    this.starGeo = stars.geo;
    this.starMat = stars.mat;
    this.scene.add(this.starPoints);

    this.circlesSys = buildCirclesSystem(this.matKit);
    this.metatronSys = buildMetatronCube(this.matKit);
    this.platonicSys = buildPlatonicAndDodecahedronSystem(this.matKit);
    this.chakrasSys = buildChakrasSystem();
    this.kundaliniSys = buildKundaliniSystem(this.matKit);
    this.meridiansSys = buildMeridiansSystem(this.matKit);
    this.bodySys = buildHumanBodySystem(this.matKit);
    this.skeletonSys = buildSkeletonSystem(this.matKit);
    this.organsSys = buildInternalOrgansSystem(this.matKit);
    this.facialSys = buildFacialFeaturesSystem(this.matKit);

    this.featureRingGeo = new THREE.TorusGeometry(0.065, 0.0022, 8, 32);
    this.featureRingMat = new THREE.MeshBasicMaterial({
      color: 0xe2b76e,
      transparent: true,
      opacity: 0.78,
      depthTest: false,
    });
    this.featureRingMesh = new THREE.Mesh(
      this.featureRingGeo,
      this.featureRingMat,
    );
    this.featureRingMesh.visible = false;
    this.featureRingMesh.renderOrder = 10;

    this.scene.add(
      this.circlesSys.group,
      this.metatronSys.group,
      this.platonicSys.grandDodecaGroup,
      this.platonicSys.innerIcosaDualGroup,
      ...this.platonicSys.platonicEntries.map((p) => p.group),
      this.chakrasSys.group,
      this.kundaliniSys.group,
      this.meridiansSys.group,
      this.skeletonSys.group,
      this.organsSys.group,
      this.bodySys.group,
      this.facialSys.group,
      this.featureRingMesh,
    );

    this.raycaster.layers.set(1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.applyMorphogenesis(this.currentProgress, 0, 0);
    this.tick();
  }

  private buildFloorPedestal(): THREE.Group {
    const g = new THREE.Group();
    const discGeo = new THREE.CircleGeometry(3.8, 72);
    const disc = new THREE.Mesh(discGeo, this.matKit.floorPedestal);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0;
    disc.receiveShadow = true;
    g.add(disc);

    const shadowGeo = new THREE.PlaneGeometry(2.6, 2.6);
    const shadowPlane = new THREE.Mesh(shadowGeo, this.matKit.contactShadow);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.012;
    g.add(shadowPlane);

    const rimGeo = new THREE.RingGeometry(3.78, 3.82, 96);
    const rimMesh = new THREE.Mesh(rimGeo, this.matKit.goldFilament);
    rimMesh.rotation.x = -Math.PI / 2;
    rimMesh.position.y = 0.015;
    g.add(rimMesh);

    return g;
  }

  private buildAmbientStarfield(): {
    points: THREE.Points;
    geo: THREE.BufferGeometry;
    mat: THREE.PointsMaterial;
  } {
    const count = 240;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 6.5 + ((i * 37) % 100) * 0.09;
      const theta = i * 2.3999632; // Golden angle distribution
      const y = 0.4 + ((i * 19) % 100) * 0.075;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xcbd5f5,
      size: 0.036,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    return { points, geo, mat };
  }

  public setProgress(progress: number) {
    this.targetProgress = THREE.MathUtils.clamp(progress, 0, 1);
  }

  public setLayers(nextLayers: LayerVisibility) {
    this.layers = { ...nextLayers };
  }

  public setSelectedChakra(id: string | null) {
    this.selectedChakraId = id;
  }

  public setSelectedFeature(id: MovableFeatureId | null) {
    this.selectedFeatureId = id;
  }

  public setKundaliniSpeed(speed: number) {
    this.kundaliniSpeed = Math.max(0, speed);
  }

  public setSkinOpacityOverride(opacity: number | null) {
    this.skinOpacityOverride =
      opacity === null ? null : THREE.MathUtils.clamp(opacity, 0, 1);
  }

  public setJawOpen(radians: number) {
    this.jawOpen = THREE.MathUtils.clamp(radians, 0, 0.45);
  }

  public setEyeGaze(x: number, y: number) {
    this.eyeGaze.x = THREE.MathUtils.clamp(x, -1, 1);
    this.eyeGaze.y = THREE.MathUtils.clamp(y, -1, 1);
  }

  public setFeatureOffsets(offsets: FeatureOffsetsMap) {
    MOVABLE_FEATURES.forEach((f) => {
      this.featureOffsets[f.id] = { ...offsets[f.id] };
    });
  }

  public transitionCamera(pos: [number, number, number], target: [number, number, number]) {
    this.camTargetPos.set(pos[0], pos[1], pos[2]);
    this.camTargetLook.set(target[0], target[1], target[2]);
    this.camAnimating = true;
  }

  private applyMorphogenesis(p: number, elapsed: number, flowTime: number) {
    // Toroidal Heart Implosion Pull (Stage 07 -> 08: Dodecahedron & Metatron's Cube pull into body's toroidal field)
    const implodeT = smoothWindow(p, 0.78, 0.935);
    const torusCoreY = 2.25;

    // 1. Circles (Monad -> Seed of Life -> Fruit of Life -> pulled inward at implosion)
    const circlesFadeOut = 1 - smoothWindow(p, 0.56, 0.92);
    this.circlesSys.group.visible = this.layers.circles && circlesFadeOut > 0.01;
    const expand3D = smoothWindow(p, 0.34, 0.54);
    const circleScaleBreath = 1 + Math.sin(elapsed * 1.4) * 0.018;

    this.circlesSys.group.position.set(
      0,
      THREE.MathUtils.lerp(MATRIX_CENTER_Y, torusCoreY, implodeT),
      0,
    );
    this.circlesSys.group.scale.setScalar(
      Math.max(0.05, 1.0 - implodeT * 0.92),
    );

    this.circlesSys.elements.forEach((el) => {
      if (el.tier === 'center') {
        const s = (0.35 + 0.65 * smoothWindow(p, 0.0, 0.06)) * circleScaleBreath;
        el.group.scale.setScalar(s);
        el.group.position.set(0, 0, 0);
        return;
      }
      const appear = smoothWindow(p, el.bloomStart, el.bloomStart + 0.08);
      const vesicaRecede =
        el.tier === 'vesica' ? 1 - smoothWindow(p, 0.22, 0.40) * 0.7 : 1;
      const finalScale = appear * vesicaRecede;
      el.group.visible = finalScale > 0.01;
      el.group.scale.setScalar(Math.max(0.001, finalScale));
      el.group.position.set(
        el.basePos.x * appear,
        el.basePos.y * appear,
        el.targetZ * expand3D * 0.72,
      );
    });

    // 2. Metatron's Cube (78 vectors -> pulled inward into torso's toroidal field)
    const metatronBuild = smoothWindow(p, 0.24, 0.37);
    const metatronFade = 1 - smoothWindow(p, 0.84, 0.95);
    this.metatronSys.group.visible =
      this.layers.metatron && metatronBuild > 0.01 && metatronFade > 0.015;

    if (this.metatronSys.group.visible) {
      this.metatronSys.group.position.set(
        0,
        THREE.MathUtils.lerp(MATRIX_CENTER_Y, torusCoreY, implodeT),
        0,
      );
      this.metatronSys.group.scale.setScalar(
        Math.max(0.04, 1.0 - implodeT * 0.94),
      );
      this.metatronSys.group.rotation.z = implodeT * Math.PI * 0.85;
      this.metatronSys.group.rotation.y = implodeT * Math.PI * 0.5;

      this.metatronSys.nodeSpheres.forEach((node) => {
        node.mesh.position.set(
          node.pos2D.x,
          node.pos2D.y,
          node.zDepth * expand3D,
        );
        node.mesh.scale.setScalar(metatronBuild * metatronFade);
      });

      this.metatronSys.edges.forEach((edge, idx) => {
        const stagger = (idx % 13) * 0.005;
        const edgeGrow = smoothWindow(p, 0.24 + stagger, 0.36 + stagger);
        if (edgeGrow <= 0.005) {
          edge.mesh.visible = false;
          return;
        }
        edge.mesh.visible = true;
        _vA.set(edge.start2D.x, edge.start2D.y, edge.zA * expand3D);
        _vB.set(edge.end2D.x, edge.end2D.y, edge.zB * expand3D);
        _vB.lerpVectors(_vA, _vB, edgeGrow);
        _mid.addVectors(_vA, _vB).multiplyScalar(0.5);
        _dir.subVectors(_vB, _vA);
        const len = _dir.length();
        if (len < 1e-4) {
          edge.mesh.visible = false;
          return;
        }
        _dir.divideScalar(len);
        _quat.setFromUnitVectors(_up, _dir);
        _scale.set(metatronFade, len, metatronFade);
        _mat4.compose(_mid, _quat, _scale);
        edge.mesh.position.copy(_mid);
        edge.mesh.quaternion.copy(_quat);
        edge.mesh.scale.copy(_scale);
      });
    }

    // 3. Grand Dodecahedron & 5 Platonic Solids (shrink inward toward toroidal core during implosion)
    const dodecaAppear = smoothWindow(p, 0.37, 0.50);
    const dodecaFadeAfterImplode = 1 - smoothWindow(p, 0.91, 0.96);
    const showGrandDodeca =
      this.layers.platonics && dodecaAppear > 0.01 && dodecaFadeAfterImplode > 0.01;
    this.platonicSys.grandDodecaGroup.visible = showGrandDodeca;
    this.platonicSys.innerIcosaDualGroup.visible = showGrandDodeca;

    if (showGrandDodeca) {
      const crystalFade = 1 - smoothWindow(p, 0.78, 0.94);
      this.matKit.dodecaCrystal.opacity =
        (this.isSoftwareGl ? 0.16 : 0.86) * dodecaAppear * crystalFade;
      this.matKit.dodecaEdge.opacity = dodecaAppear * dodecaFadeAfterImplode;

      const sDodeca =
        THREE.MathUtils.lerp(0.18, 1.0, dodecaAppear) *
        THREE.MathUtils.lerp(1.0, 0.055, implodeT);
      this.platonicSys.grandDodecaGroup.position.set(
        0,
        THREE.MathUtils.lerp(MATRIX_CENTER_Y, torusCoreY, implodeT),
        0,
      );
      this.platonicSys.grandDodecaGroup.scale.setScalar(Math.max(0.01, sDodeca));
      this.platonicSys.grandDodecaGroup.rotation.y =
        elapsed * 0.065 + implodeT * Math.PI * 1.65;
      this.platonicSys.grandDodecaGroup.rotation.x =
        Math.sin(elapsed * 0.15) * 0.05 + implodeT * 0.35;

      const sDual =
        THREE.MathUtils.lerp(0.15, 1.0, smoothWindow(p, 0.41, 0.54)) *
        THREE.MathUtils.lerp(1.0, 0.04, implodeT);
      this.platonicSys.innerIcosaDualGroup.position.set(
        0,
        THREE.MathUtils.lerp(MATRIX_CENTER_Y, torusCoreY, implodeT),
        0,
      );
      this.platonicSys.innerIcosaDualGroup.scale.setScalar(Math.max(0.01, sDual));
      this.platonicSys.innerIcosaDualGroup.rotation.y =
        -elapsed * 0.085 - implodeT * Math.PI * 1.95;
      this.platonicSys.innerIcosaDualGroup.rotation.z =
        Math.cos(elapsed * 0.12) * 0.04;
    }

    const solidEmerge = smoothWindow(p, 0.36, 0.49);
    const chakraAlign = smoothWindow(p, 0.50, 0.63);
    const bodyFadeSolids = 1 - smoothWindow(p, 0.84, 0.96);

    this.platonicSys.platonicEntries.forEach((entry, idx) => {
      const visible =
        this.layers.platonics && solidEmerge > 0.01 && bodyFadeSolids > 0.01;
      entry.group.visible = visible;
      if (!visible) return;

      const targetY = THREE.MathUtils.lerp(
        MATRIX_CENTER_Y,
        entry.chakraY,
        chakraAlign,
      );
      const targetScale =
        THREE.MathUtils.lerp(entry.baseScale, entry.chakraScale, chakraAlign) *
        solidEmerge *
        bodyFadeSolids;

      entry.group.position.set(0, targetY, 0.015);
      entry.group.scale.setScalar(Math.max(0.001, targetScale));
      entry.group.rotation.x = elapsed * entry.rotSpeed.x + idx * 0.4;
      entry.group.rotation.y = elapsed * entry.rotSpeed.y + idx * 0.7;
      entry.group.rotation.z = elapsed * entry.rotSpeed.z;
    });

    // Upward Kundalini Spine Wavefront Position (cycles smoothly from 1.44 -> 3.48)
    const kundaliniAppear = smoothWindow(p, 0.51, 0.64);
    const waveCycle = (flowTime * 0.24) % 1;
    const waveY = THREE.MathUtils.lerp(1.42, 3.52, waveCycle);

    // 4. Chakras & Kundalini Wavefront Ignition Ripples
    const chakraAppear = smoothWindow(p, 0.49, 0.63);
    this.chakrasSys.group.visible = this.layers.chakras && chakraAppear > 0.01;

    if (this.chakrasSys.group.visible) {
      this.chakrasSys.chakras.forEach((cv, idx) => {
        const localAppear = smoothWindow(
          p,
          0.49 + idx * 0.014,
          0.59 + idx * 0.014,
        );
        const isSelected = this.selectedChakraId === cv.data.id;
        const isHovered = this.hoveredChakraId === cv.data.id;

        // Calculate proximity to rising Kundalini wavefront
        const dyWave = waveY - cv.data.y;
        const waveActive =
          this.layers.kundalini && kundaliniAppear > 0.3 && this.kundaliniSpeed > 0;
        const ignition =
          waveActive && dyWave >= -0.06 && dyWave <= 0.34
            ? Math.sin(
                THREE.MathUtils.clamp((dyWave + 0.06) / 0.4, 0, 1) * Math.PI,
              )
            : 0;

        const focusBoost = (isSelected ? 1.38 : isHovered ? 1.2 : 1.0) + ignition * 0.14;
        const dimOthers =
          this.selectedChakraId && !isSelected ? 0.55 : 1.0;

        cv.group.visible = localAppear > 0.01;
        cv.group.scale.setScalar(Math.max(0.001, localAppear * focusBoost));
        cv.petalsGroup.rotation.y =
          elapsed * (idx % 2 === 0 ? 0.42 : -0.38);
        cv.yantraGroup.rotation.z =
          elapsed * (idx % 2 === 0 ? -0.25 : 0.25);
        cv.haloRing.rotation.z = elapsed * 0.35;

        cv.material.opacity = 0.9 * localAppear * dimOthers;
        cv.coreMaterial.opacity = localAppear * dimOthers;
        cv.coreMaterial.emissiveIntensity =
          (isSelected ? 2.45 : 1.4) +
          ignition * 1.45 +
          Math.sin(elapsed * 2.5 + idx) * 0.22;

        // Expanding Kundalini Activation Ripple Ring
        if (ignition > 0.02) {
          const rippleProg = THREE.MathUtils.clamp((dyWave + 0.06) / 0.4, 0, 1);
          cv.rippleRing.visible = true;
          cv.rippleRing.scale.setScalar(1.0 + rippleProg * 2.1);
          cv.rippleMaterial.opacity =
            (1 - rippleProg) * 0.85 * localAppear * dimOthers;
        } else {
          cv.rippleRing.visible = false;
        }
      });
    }

    // 5. Kundalini & Triple Nadis
    this.kundaliniSys.group.visible =
      this.layers.kundalini && kundaliniAppear > 0.01;

    if (this.kundaliniSys.group.visible) {
      this.matKit.sushumnaBeam.opacity = 0.86 * kundaliniAppear;
      this.matKit.kundaliniCoil.opacity = 0.92 * kundaliniAppear;
      this.matKit.idaNadi.opacity = 0.88 * kundaliniAppear;
      this.matKit.pingalaNadi.opacity = 0.88 * kundaliniAppear;
      this.kundaliniSys.pranaMat.opacity = 0.95 * kundaliniAppear;
      this.kundaliniSys.group.scale.set(1, Math.max(0.01, kundaliniAppear), 1);
      this.kundaliniSys.group.position.y = (1 - kundaliniAppear) * 1.44;

      // Update rising spinal wavefront orb & ring
      const wfFade = Math.sin(waveCycle * Math.PI);
      this.kundaliniSys.wavefrontGroup.position.set(0, waveY, 0.015);
      this.kundaliniSys.wavefrontGroup.scale.setScalar(0.85 + wfFade * 0.45);
      this.kundaliniSys.wavefrontMat.opacity =
        (this.kundaliniSpeed > 0 ? 0.78 : 0.25) * kundaliniAppear * (0.2 + 0.8 * wfFade);

      const oneScale = _scale.set(1, 1, 1);
      const idQuat = _quat.identity();
      this.kundaliniSys.pranaParticles.forEach((pt, idx) => {
        const u = (pt.t + flowTime * pt.speed) % 1;
        const curve =
          pt.channel === 'ida'
            ? this.kundaliniSys.idaCurve
            : pt.channel === 'pingala'
              ? this.kundaliniSys.pingalaCurve
              : this.kundaliniSys.sushumnaCurve;
        curve.getPointAt(u, _vA);
        const pulse = 0.72 + Math.sin(u * Math.PI) * 0.56;
        oneScale.setScalar(pulse);
        _mat4.compose(_vA, idQuat, oneScale);
        this.kundaliniSys.pranaInstanced.setMatrixAt(idx, _mat4);
      });
      this.kundaliniSys.pranaInstanced.instanceMatrix.needsUpdate = true;
    }

    // 6. Meridians & Torus Field (field swells during toroidal implosion)
    const meridianAppear = smoothWindow(p, 0.56, 0.68);
    this.meridiansSys.group.visible =
      this.layers.meridians && meridianAppear > 0.01;
    if (this.meridiansSys.group.visible) {
      this.matKit.meridianWarm.opacity = 0.84 * meridianAppear;
      this.matKit.meridianCool.opacity = 0.84 * meridianAppear;
      const implosionPulse = Math.sin(implodeT * Math.PI) * 0.38;
      this.matKit.torusField.opacity =
        (0.24 + implosionPulse) * meridianAppear;
    }

    // 7. Internal Anatomy Assembly (Skeleton & Vital Organs during Toroidal Implosion)
    const skeletonAppear = smoothWindow(p, 0.76, 0.86);
    this.skeletonSys.group.visible =
      this.layers.skeleton && skeletonAppear > 0.01;
    if (this.skeletonSys.group.visible) {
      this.matKit.boneIvory.opacity = skeletonAppear;
      const boneSolid = skeletonAppear >= 0.985;
      if (this.matKit.boneIvory.transparent === boneSolid) {
        this.matKit.boneIvory.transparent = !boneSolid;
        this.matKit.boneIvory.depthWrite = boneSolid;
        this.matKit.boneIvory.needsUpdate = true;
      }
      this.skeletonSys.group.scale.setScalar(
        THREE.MathUtils.lerp(0.95, 1.0, skeletonAppear),
      );
      this.skeletonSys.jawBoneGroup.rotation.x = this.jawOpen;
    }

    const organsAppear = smoothWindow(p, 0.81, 0.90);
    this.organsSys.group.visible = this.layers.organs && organsAppear > 0.01;
    if (this.organsSys.group.visible) {
      this.matKit.organHeart.opacity = organsAppear;
      this.matKit.organLung.opacity = organsAppear;
      this.matKit.organBrain.opacity = organsAppear;
      const organSolid = organsAppear >= 0.985;
      if (this.matKit.organHeart.transparent === organSolid) {
        this.matKit.organHeart.transparent = !organSolid;
        this.matKit.organHeart.depthWrite = organSolid;
        this.matKit.organLung.transparent = !organSolid;
        this.matKit.organLung.depthWrite = organSolid;
        this.matKit.organBrain.transparent = !organSolid;
        this.matKit.organBrain.depthWrite = organSolid;
        this.matKit.organHeart.needsUpdate = true;
        this.matKit.organLung.needsUpdate = true;
        this.matKit.organBrain.needsUpdate = true;
      }
      // Subtle 68 bpm physiological cardiac pulse
      const hb = Math.pow(Math.max(0, Math.sin(elapsed * 3.55)), 6);
      this.organsSys.heartGroup.scale.setScalar(1.0 + hb * 0.075);
    }

    // 8. Sculpted 3D Human Body (Translucent Geodesic -> Opaque Anatomical Skin)
    const geodesicAppear = smoothWindow(p, 0.63, 0.74);
    const vesselAppear = smoothWindow(p, 0.66, 0.78);
    const skinReveal = smoothWindow(p, 0.88, 0.985);

    const autoOpacity = vesselAppear * THREE.MathUtils.lerp(0.36, 1.0, skinReveal);
    const finalSkinOpacity =
      this.skinOpacityOverride !== null ? this.skinOpacityOverride : autoOpacity;
    const finalSkinMix =
      this.skinOpacityOverride !== null
        ? Math.max(skinReveal, this.skinOpacityOverride)
        : skinReveal;

    this.bodySys.group.visible =
      this.layers.body &&
      (geodesicAppear > 0.01 || finalSkinOpacity > 0.01);

    if (this.bodySys.group.visible) {
      const skinCoverFade = Math.max(0, (finalSkinOpacity - 0.55) / 0.45);
      this.matKit.bodyGeodesic.opacity =
        geodesicAppear * (0.44 - 0.36 * skinCoverFade);
      this.matKit.bodyPlatonicFrame.opacity =
        geodesicAppear * (0.82 - 0.72 * skinCoverFade);

      this.matKit.setSkinTransition(finalSkinOpacity, finalSkinMix);

      const bodySettle = THREE.MathUtils.lerp(0.95, 1.0, vesselAppear);
      this.bodySys.group.scale.setScalar(bodySettle);
    }

    // 9. Independent Movable Facial Features (Hair, Eyes, Nose, Upper & Lower Teeth, Jaw)
    const faceAppear = smoothWindow(p, 0.89, 0.985);
    this.facialSys.group.visible =
      this.layers.facialFeatures && faceAppear > 0.01;

    if (this.facialSys.group.visible) {
      this.matKit.hairMat.opacity = faceAppear;
      this.matKit.eyeSclera.opacity = faceAppear;
      this.matKit.eyeIris.opacity = faceAppear;
      this.matKit.eyePupil.opacity = faceAppear;
      this.matKit.toothEnamel.opacity = faceAppear;
      this.matKit.oralInterior.opacity = faceAppear;
      this.matKit.lipMat.opacity = faceAppear;

      const faceSolid = faceAppear >= 0.985;
      if (this.matKit.hairMat.transparent === faceSolid) {
        [
          this.matKit.hairMat,
          this.matKit.eyeSclera,
          this.matKit.eyeIris,
          this.matKit.eyePupil,
          this.matKit.toothEnamel,
          this.matKit.oralInterior,
          this.matKit.lipMat,
        ].forEach((m) => {
          m.transparent = !faceSolid;
          m.depthWrite = faceSolid;
          m.needsUpdate = true;
        });
      }

      // Articulated Jaw & Eye Gaze
      this.facialSys.lowerJawPivot.rotation.x = this.jawOpen;
      this.facialSys.leftEyePivot.rotation.y = this.eyeGaze.x * 0.38;
      this.facialSys.leftEyePivot.rotation.x = -this.eyeGaze.y * 0.28;
      this.facialSys.rightEyePivot.rotation.y = this.eyeGaze.x * 0.38;
      this.facialSys.rightEyePivot.rotation.x = -this.eyeGaze.y * 0.28;

      // Apply individual offset transforms for each movable mesh object
      const { featureBases } = this.facialSys;
      const applyOffset = (obj: THREE.Object3D, id: MovableFeatureId) => {
        const base = featureBases[id];
        const off = this.featureOffsets[id];
        obj.position.set(base.x + off.x, base.y + off.y, base.z + off.z);
      };
      applyOffset(this.facialSys.hairGroup, 'hair');
      applyOffset(this.facialSys.eyesGroup, 'eyes');
      applyOffset(this.facialSys.noseGroup, 'nose');
      applyOffset(this.facialSys.upperTeethGroup, 'upperTeeth');
      applyOffset(this.facialSys.lowerTeethGroup, 'lowerTeeth');
    }

    // Highlight ring on currently selected movable facial mesh
    if (this.selectedFeatureId && this.facialSys.group.visible) {
      const targetMap: Record<MovableFeatureId, THREE.Object3D> = {
        hair: this.facialSys.hairGroup,
        eyes: this.facialSys.eyesGroup,
        nose: this.facialSys.noseGroup,
        upperTeeth: this.facialSys.upperTeethGroup,
        lowerTeeth: this.facialSys.lowerTeethGroup,
      };
      const targetObj = targetMap[this.selectedFeatureId];
      targetObj.getWorldPosition(_vA);
      this.featureRingMesh.position.copy(_vA);
      if (this.selectedFeatureId === 'hair') {
        this.featureRingMesh.position.y += 0.08;
        this.featureRingMesh.scale.setScalar(2.6);
      } else if (this.selectedFeatureId === 'eyes') {
        this.featureRingMesh.scale.setScalar(1.3);
      } else {
        this.featureRingMesh.scale.setScalar(0.85);
      }
      this.featureRingMesh.lookAt(this.camera.position);
      this.featureRingMesh.visible = true;
    } else {
      this.featureRingMesh.visible = false;
    }

    // Modulate heart light hue toward selected chakra or golden-emerald Anahata
    if (this.selectedChakraId) {
      const idx = this.chakrasSys.chakras.findIndex(
        (c) => c.data.id === this.selectedChakraId,
      );
      if (idx >= 0) {
        this.heartLight.color.setHex(this.chakrasSys.chakras[idx].data.hex);
        this.heartLight.position.y = this.chakrasSys.chakras[idx].data.y;
        this.heartLight.intensity = 1.45;
      }
    } else {
      this.heartLight.color.setHex(0xe6bc73);
      this.heartLight.position.y = waveY;
      this.heartLight.intensity = 0.9 + Math.sin(elapsed * 1.8) * 0.15;
    }
  }

  private emitChakraProjections() {
    const show =
      this.layers.chakraOverlay &&
      this.layers.chakras &&
      this.chakrasSys.group.visible;

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    if (this.projections.length !== this.chakrasSys.chakras.length) {
      this.projections = this.chakrasSys.chakras.map((cv) => ({
        id: cv.data.id,
        x: 0,
        y: 0,
        visible: false,
      }));
    }

    for (let i = 0; i < this.chakrasSys.chakras.length; i++) {
      const cv = this.chakrasSys.chakras[i];
      const out = this.projections[i];
      if (!show || !cv.group.visible) {
        out.visible = false;
        continue;
      }
      _vA.copy(cv.group.position);
      _vA.project(this.camera);
      const inFront = _vA.z >= -1 && _vA.z <= 1;
      out.x = (_vA.x * 0.5 + 0.5) * width;
      out.y = (-_vA.y * 0.5 + 0.5) * height;
      out.visible =
        inFront &&
        out.x > 40 &&
        out.x < width - 40 &&
        out.y > 40 &&
        out.y < height - 90;
    }

    this.callbacks.onProjectChakras(this.projections);
  }

  private tick = () => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.getElapsedTime();
    this.flowTime += delta * this.kundaliniSpeed;

    this.matKit.updateFlowUniforms(this.flowTime, this.kundaliniSpeed);

    this.currentProgress = THREE.MathUtils.damp(
      this.currentProgress,
      this.targetProgress,
      6.5,
      delta,
    );

    if (this.camAnimating) {
      const k = 1 - Math.exp(-4.2 * delta);
      this.camera.position.lerp(this.camTargetPos, k);
      this.controls.target.lerp(this.camTargetLook, k);
      if (
        this.camera.position.distanceTo(this.camTargetPos) < 0.015 &&
        this.controls.target.distanceTo(this.camTargetLook) < 0.015
      ) {
        this.camAnimating = false;
      }
    }

    this.applyMorphogenesis(this.currentProgress, elapsed, this.flowTime);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.emitChakraProjections();

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updatePointerNDC(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastRaycastAt < 45) return;
    this.lastRaycastAt = now;

    const pickables: THREE.Object3D[] = [];
    if (this.facialSys.group.visible) {
      pickables.push(...this.facialSys.hitMeshes);
    }
    if (this.chakrasSys.group.visible) {
      pickables.push(...this.chakrasSys.hitMeshes);
    }

    if (pickables.length === 0) {
      if (this.hoveredChakraId !== null) {
        this.hoveredChakraId = null;
        this.renderer.domElement.style.cursor = 'grab';
        this.callbacks.onChakraHover(null);
      }
      return;
    }

    this.updatePointerNDC(e);
    this.raycaster.setFromCamera(_mouse, this.camera);
    const hits = this.raycaster.intersectObjects(pickables, false);

    const hitObj = hits.length > 0 ? hits[0].object : null;
    const hitFeature = hitObj?.userData.featureId as MovableFeatureId | undefined;
    const nextChakraHover =
      hitObj && !hitFeature ? (hitObj.userData.chakraId as string) : null;

    if (hitFeature) {
      this.renderer.domElement.style.cursor = 'pointer';
    } else {
      this.renderer.domElement.style.cursor = nextChakraHover ? 'pointer' : 'grab';
    }

    if (nextChakraHover !== this.hoveredChakraId) {
      this.hoveredChakraId = nextChakraHover;
      this.callbacks.onChakraHover(nextChakraHover);
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 36) return; // Ignore orbit drags

    this.updatePointerNDC(e);
    this.raycaster.setFromCamera(_mouse, this.camera);

    if (this.facialSys.group.visible) {
      const faceHits = this.raycaster.intersectObjects(
        this.facialSys.hitMeshes,
        false,
      );
      if (faceHits.length > 0) {
        const featureId = faceHits[0].object.userData
          .featureId as MovableFeatureId;
        this.callbacks.onFeatureSelect(featureId);
        return;
      }
    }

    if (this.chakrasSys.group.visible) {
      const chakraHits = this.raycaster.intersectObjects(
        this.chakrasSys.hitMeshes,
        false,
      );
      if (chakraHits.length > 0) {
        const id = chakraHits[0].object.userData.chakraId as string;
        this.callbacks.onChakraSelect(id);
      }
    }
  };

  private handleResize = () => {
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onContextLost(false);
  };

  private bindEvents() {
    const canvas = this.renderer.domElement;
    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
    window.addEventListener('resize', this.handleResize);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
    window.removeEventListener('resize', this.handleResize);

    this.controls.dispose();
    this.circlesSys.dispose();
    this.metatronSys.dispose();
    this.platonicSys.dispose();
    this.chakrasSys.dispose();
    this.kundaliniSys.dispose();
    this.meridiansSys.dispose();
    this.skeletonSys.dispose();
    this.organsSys.dispose();
    this.bodySys.dispose();
    this.facialSys.dispose();
    this.featureRingGeo.dispose();
    this.featureRingMat.dispose();
    this.starGeo.dispose();
    this.starMat.dispose();
    this.floorGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.geometry.dispose();
    });
    this.matKit.dispose();
    this.pmremRT.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
