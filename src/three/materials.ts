import * as THREE from 'three';

export interface FlowUniforms {
  uTime: { value: number };
  uFlowRate: { value: number };
  uWaveFreq: { value: number };
  uFlowBoost: { value: number };
}

export interface SacredMaterialKit {
  goldFilament: THREE.MeshPhysicalMaterial;
  goldNode: THREE.MeshPhysicalMaterial;
  platonicWire: THREE.MeshPhysicalMaterial;
  dodecaCrystal: THREE.MeshPhysicalMaterial;
  dodecaEdge: THREE.MeshPhysicalMaterial;
  bodyAlabaster: THREE.MeshPhysicalMaterial;
  bodyGeodesic: THREE.LineBasicMaterial;
  bodyPlatonicFrame: THREE.MeshPhysicalMaterial;
  boneIvory: THREE.MeshPhysicalMaterial;
  organHeart: THREE.MeshPhysicalMaterial;
  organLung: THREE.MeshPhysicalMaterial;
  organBrain: THREE.MeshPhysicalMaterial;
  hairMat: THREE.MeshPhysicalMaterial;
  eyeSclera: THREE.MeshPhysicalMaterial;
  eyeIris: THREE.MeshPhysicalMaterial;
  eyePupil: THREE.MeshBasicMaterial;
  toothEnamel: THREE.MeshPhysicalMaterial;
  oralInterior: THREE.MeshStandardMaterial;
  lipMat: THREE.MeshPhysicalMaterial;
  sushumnaBeam: THREE.MeshStandardMaterial;
  kundaliniCoil: THREE.MeshPhysicalMaterial;
  idaNadi: THREE.MeshPhysicalMaterial;
  pingalaNadi: THREE.MeshPhysicalMaterial;
  meridianWarm: THREE.MeshPhysicalMaterial;
  meridianCool: THREE.MeshPhysicalMaterial;
  torusField: THREE.LineBasicMaterial;
  floorPedestal: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  textures: THREE.Texture[];
  updateFlowUniforms: (flowTime: number, kundaliniIntensity: number) => void;
  setSkinTransition: (opacity: number, skinMix: number) => void;
  dispose: () => void;
}

function attachEnergyFlowShader(
  material: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  waveFreq: number,
  flowRate: number,
  flowBoost: number,
  registry: FlowUniforms[],
) {
  const uniforms: FlowUniforms = {
    uTime: { value: 0 },
    uFlowRate: { value: flowRate },
    uWaveFreq: { value: waveFreq },
    uFlowBoost: { value: flowBoost },
  };
  registry.push(uniforms);

  material.customProgramCacheKey = () =>
    `energy-flow-${waveFreq.toFixed(1)}-${flowRate.toFixed(1)}`;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uFlowRate = uniforms.uFlowRate;
    shader.uniforms.uWaveFreq = uniforms.uWaveFreq;
    shader.uniforms.uFlowBoost = uniforms.uFlowBoost;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vEnergyUv;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vEnergyUv = uv;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vEnergyUv;
        uniform float uTime;
        uniform float uFlowRate;
        uniform float uWaveFreq;
        uniform float uFlowBoost;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float energyWaveA = sin(vEnergyUv.x * uWaveFreq - uTime * uFlowRate) * 0.5 + 0.5;
        float energyPulseA = pow(energyWaveA, 4.0);
        float energyWaveB = sin(vEnergyUv.x * (uWaveFreq * 2.0) - uTime * (uFlowRate * 1.45)) * 0.5 + 0.5;
        float energyPulseB = pow(energyWaveB, 6.0);
        totalEmissiveRadiance += emissive * (energyPulseA * 2.1 + energyPulseB * 1.25) * uFlowBoost;`,
      );
  };
}

function createMandalaFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, size * 0.5);
  bg.addColorStop(0, '#131724');
  bg.addColorStop(0.55, '#0b0e17');
  bg.addColorStop(1, '#07090f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  const ringRadii = [60, 120, 180, 260, 340, 410, 465];
  ringRadii.forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle =
      idx === 4 || idx === 6
        ? 'rgba(226, 183, 110, 0.24)'
        : 'rgba(148, 163, 184, 0.11)';
    ctx.lineWidth = idx === 6 ? 1.8 : 1;
    ctx.stroke();
  });

  for (let i = 0; i < 72; i++) {
    const angle = (i * Math.PI * 2) / 72;
    const isMajor = i % 6 === 0;
    const r0 = isMajor ? 436 : 450;
    const r1 = 465;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
    ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.strokeStyle = isMajor
      ? 'rgba(226, 183, 110, 0.36)'
      : 'rgba(226, 183, 110, 0.14)';
    ctx.lineWidth = isMajor ? 1.6 : 0.9;
    ctx.stroke();
  }

  const unitR = 62;
  const centers: Array<[number, number]> = [[cx, cy]];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    centers.push([cx + Math.cos(a) * unitR * 2, cy + Math.sin(a) * unitR * 2]);
    centers.push([cx + Math.cos(a) * unitR * 4, cy + Math.sin(a) * unitR * 4]);
  }

  ctx.strokeStyle = 'rgba(226, 183, 110, 0.13)';
  ctx.lineWidth = 1.1;
  centers.forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, unitR, 0, Math.PI * 2);
    ctx.stroke();
  });

  ctx.strokeStyle = 'rgba(130, 155, 220, 0.08)';
  ctx.lineWidth = 0.85;
  for (let i = 0; i < centers.length; i++) {
    for (let j = i + 1; j < centers.length; j++) {
      ctx.beginPath();
      ctx.moveTo(centers[i][0], centers[i][1]);
      ctx.lineTo(centers[j][0], centers[j][1]);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 4, half, half, half);
  grad.addColorStop(0, 'rgba(3, 5, 10, 0.65)');
  grad.addColorStop(0.45, 'rgba(3, 5, 10, 0.28)');
  grad.addColorStop(1, 'rgba(3, 5, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBrushedRoughnessTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#383838';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    const shade = 44 + Math.floor(Math.sin(y * 0.65) * 14 + ((y * 17) % 19));
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createSacredMaterialKit(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
): SacredMaterialKit {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const mandalaTex = createMandalaFloorTexture(maxAniso);
  const contactTex = createContactShadowTexture();
  const brushedRoughTex = createBrushedRoughnessTexture(maxAniso);
  const flowRegistry: FlowUniforms[] = [];

  const goldFilament = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xe6bc73),
    emissive: new THREE.Color(0x52360e),
    emissiveIntensity: 0.4,
    metalness: 0.92,
    roughness: 0.22,
    roughnessMap: brushedRoughTex,
    anisotropy: 0.75,
    clearcoat: 0.35,
    transparent: true,
    opacity: 1,
  });

  const goldNode = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xf6d899),
    emissive: new THREE.Color(0x8a5b18),
    emissiveIntensity: 0.65,
    metalness: 0.9,
    roughness: 0.14,
    clearcoat: 0.6,
    transparent: true,
    opacity: 1,
  });

  const platonicWire = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xd8b16a),
    emissive: new THREE.Color(0x3a280a),
    emissiveIntensity: 0.35,
    metalness: 0.94,
    roughness: 0.18,
    anisotropy: 0.65,
    transparent: true,
    opacity: 1,
  });

  const dodecaCrystal = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xb8c8f5),
    emissive: new THREE.Color(0x161f3d),
    emissiveIntensity: 0.3,
    metalness: 0.05,
    roughness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.82,
    ior: 1.56,
    thickness: 0.8,
    attenuationColor: new THREE.Color(0x8da9f7),
    attenuationDistance: 3.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: isSoftwareGl ? 0.16 : 0.9,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const dodecaEdge = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xe8c47c),
    emissive: new THREE.Color(0x6b4b16),
    emissiveIntensity: 0.55,
    metalness: 0.95,
    roughness: 0.15,
    anisotropy: 0.8,
    transparent: true,
    opacity: 1,
  });

  const bodyAlabaster = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xd7deee),
    emissive: new THREE.Color(0x13192e),
    emissiveIntensity: 0.35,
    metalness: 0.08,
    roughness: 0.32,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
    iridescence: 0.45,
    iridescenceIOR: 1.35,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xffd7be),
    sheenRoughness: 0.55,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const bodyGeodesic = new THREE.LineBasicMaterial({
    color: new THREE.Color(0x9fb5ec),
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const bodyPlatonicFrame = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xdfc084),
    emissive: new THREE.Color(0x5a4114),
    emissiveIntensity: 0.45,
    metalness: 0.88,
    roughness: 0.22,
    transparent: true,
    opacity: 0,
  });

  const boneIvory = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xe6decc),
    emissive: new THREE.Color(0x1e1a12),
    emissiveIntensity: 0.22,
    roughness: 0.56,
    metalness: 0.04,
    clearcoat: 0.14,
    transparent: true,
    opacity: 0,
  });

  const organHeart = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xb02e35),
    emissive: new THREE.Color(0x4a0c10),
    emissiveIntensity: 0.55,
    roughness: 0.28,
    metalness: 0.05,
    clearcoat: 0.65,
    transparent: true,
    opacity: 0,
  });

  const organLung = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xc86d68),
    emissive: new THREE.Color(0x3a1414),
    emissiveIntensity: 0.28,
    roughness: 0.48,
    metalness: 0.02,
    transparent: true,
    opacity: 0,
  });

  const organBrain = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xd7b7bd),
    emissive: new THREE.Color(0x2d1a26),
    emissiveIntensity: 0.32,
    roughness: 0.36,
    metalness: 0.04,
    clearcoat: 0.45,
    transparent: true,
    opacity: 0,
  });

  const hairMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x1f1916),
    emissive: new THREE.Color(0x0b0807),
    emissiveIntensity: 0.15,
    roughness: 0.42,
    metalness: 0.1,
    anisotropy: 0.85,
    sheen: 0.48,
    sheenColor: new THREE.Color(0x6b5142),
    sheenRoughness: 0.45,
    transparent: true,
    opacity: 0,
  });

  const eyeSclera = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xf4f1ea),
    roughness: 0.12,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0,
  });

  const eyeIris = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x3b6c7a),
    emissive: new THREE.Color(0x12262e),
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.12,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0,
  });

  const eyePupil = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0x060709),
    transparent: true,
    opacity: 0,
  });

  const toothEnamel = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xf6f2e6),
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0,
  });

  const oralInterior = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x3a1419),
    roughness: 0.82,
    metalness: 0.0,
    transparent: true,
    opacity: 0,
  });

  const lipMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xba7568),
    roughness: 0.36,
    metalness: 0.02,
    clearcoat: 0.25,
    transparent: true,
    opacity: 0,
  });

  const sushumnaBeam = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xfef9e8),
    emissive: new THREE.Color(0xffe79e),
    emissiveIntensity: 0.95,
    roughness: 0.2,
    metalness: 0.15,
    transparent: true,
    opacity: 0,
  });
  attachEnergyFlowShader(sushumnaBeam, 18.0, 3.6, 1.35, flowRegistry);

  const kundaliniCoil = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xff9b42),
    emissive: new THREE.Color(0xe04f18),
    emissiveIntensity: 1.05,
    roughness: 0.18,
    metalness: 0.45,
    clearcoat: 0.75,
    transparent: true,
    opacity: 0,
  });
  attachEnergyFlowShader(kundaliniCoil, 24.0, 4.4, 1.2, flowRegistry);

  const idaNadi = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x8bb6ff),
    emissive: new THREE.Color(0x3a6fe0),
    emissiveIntensity: 0.75,
    roughness: 0.22,
    metalness: 0.35,
    clearcoat: 0.6,
    transparent: true,
    opacity: 0,
  });
  attachEnergyFlowShader(idaNadi, 22.0, 3.2, 1.25, flowRegistry);

  const pingalaNadi = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xf6ad55),
    emissive: new THREE.Color(0xc96414),
    emissiveIntensity: 0.75,
    roughness: 0.22,
    metalness: 0.35,
    clearcoat: 0.6,
    transparent: true,
    opacity: 0,
  });
  attachEnergyFlowShader(pingalaNadi, 22.0, 3.2, 1.25, flowRegistry);

  const meridianWarm = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xe6b86e),
    emissive: new THREE.Color(0xa66b18),
    emissiveIntensity: 0.62,
    roughness: 0.28,
    metalness: 0.55,
    transparent: true,
    opacity: 0,
  });
  attachEnergyFlowShader(meridianWarm, 16.0, 2.8, 1.15, flowRegistry);

  const meridianCool = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x63d2d6),
    emissive: new THREE.Color(0x16808f),
    emissiveIntensity: 0.62,
    roughness: 0.28,
    metalness: 0.5,
    transparent: true,
    opacity: 0,
  });
  attachEnergyFlowShader(meridianCool, 16.0, 2.8, 1.15, flowRegistry);

  const torusField = new THREE.LineBasicMaterial({
    color: new THREE.Color(0x7c97d9),
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const floorPedestal = new THREE.MeshStandardMaterial({
    map: mandalaTex,
    roughness: 0.68,
    metalness: 0.18,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: contactTex,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });

  const allMaterials = [
    goldFilament,
    goldNode,
    platonicWire,
    dodecaCrystal,
    dodecaEdge,
    bodyAlabaster,
    bodyGeodesic,
    bodyPlatonicFrame,
    boneIvory,
    organHeart,
    organLung,
    organBrain,
    hairMat,
    eyeSclera,
    eyeIris,
    eyePupil,
    toothEnamel,
    oralInterior,
    lipMat,
    sushumnaBeam,
    kundaliniCoil,
    idaNadi,
    pingalaNadi,
    meridianWarm,
    meridianCool,
    torusField,
    floorPedestal,
    contactShadow,
  ];
  const textures = [mandalaTex, contactTex, brushedRoughTex];
  const quartzColor = new THREE.Color(0xd7deee);
  const skinColor = new THREE.Color(0xd6a384);
  const quartzEmissive = new THREE.Color(0x13192e);
  const skinEmissive = new THREE.Color(0x26120c);

  return {
    goldFilament,
    goldNode,
    platonicWire,
    dodecaCrystal,
    dodecaEdge,
    bodyAlabaster,
    bodyGeodesic,
    bodyPlatonicFrame,
    boneIvory,
    organHeart,
    organLung,
    organBrain,
    hairMat,
    eyeSclera,
    eyeIris,
    eyePupil,
    toothEnamel,
    oralInterior,
    lipMat,
    sushumnaBeam,
    kundaliniCoil,
    idaNadi,
    pingalaNadi,
    meridianWarm,
    meridianCool,
    torusField,
    floorPedestal,
    contactShadow,
    textures,
    updateFlowUniforms: (flowTime: number, kundaliniIntensity: number) => {
      for (let i = 0; i < flowRegistry.length; i++) {
        flowRegistry[i].uTime.value = flowTime;
        flowRegistry[i].uFlowBoost.value = 0.8 + kundaliniIntensity * 0.6;
      }
    },
    setSkinTransition: (opacity: number, skinMix: number) => {
      const clampedOp = THREE.MathUtils.clamp(opacity, 0, 1);
      const isOpaque = clampedOp >= 0.985;
      bodyAlabaster.color.lerpColors(quartzColor, skinColor, skinMix);
      bodyAlabaster.emissive.lerpColors(quartzEmissive, skinEmissive, skinMix);
      bodyAlabaster.emissiveIntensity = THREE.MathUtils.lerp(0.35, 0.16, skinMix);
      bodyAlabaster.roughness = THREE.MathUtils.lerp(0.32, 0.54, skinMix);
      bodyAlabaster.metalness = THREE.MathUtils.lerp(0.08, 0.02, skinMix);
      bodyAlabaster.clearcoat = THREE.MathUtils.lerp(0.72, 0.12, skinMix);
      bodyAlabaster.iridescence = THREE.MathUtils.lerp(0.45, 0.03, skinMix);
      bodyAlabaster.opacity = clampedOp;
      if (bodyAlabaster.transparent === isOpaque) {
        bodyAlabaster.transparent = !isOpaque;
        bodyAlabaster.depthWrite = isOpaque;
        bodyAlabaster.needsUpdate = true;
      }
    },
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
