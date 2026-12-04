import * as THREE from 'three';
import { CHAKRAS, ChakraNode } from '../data/sacredData';
import { SacredMaterialKit } from './materials';

export const MATRIX_CENTER_Y = 2.05;
export const CIRCLE_UNIT_RADIUS = 0.405;

export interface CircleElement {
  group: THREE.Group;
  ring: THREE.Mesh;
  basePos: THREE.Vector2;
  targetZ: number;
  tier: 'center' | 'vesica' | 'inner' | 'outer';
  bloomStart: number;
}

export interface MetatronEdge {
  mesh: THREE.Mesh;
  aIdx: number;
  bIdx: number;
  start2D: THREE.Vector2;
  end2D: THREE.Vector2;
  zA: number;
  zB: number;
}

export interface PlatonicSolidEntry {
  id: string;
  group: THREE.Group;
  chakraY: number;
  centerPos: THREE.Vector3;
  baseScale: number;
  chakraScale: number;
  rotSpeed: THREE.Vector3;
}

export interface ChakraVisual {
  data: ChakraNode;
  group: THREE.Group;
  petalsGroup: THREE.Group;
  yantraGroup: THREE.Group;
  coreMesh: THREE.Mesh;
  haloRing: THREE.Mesh;
  rippleRing: THREE.Mesh;
  hitMesh: THREE.Mesh;
  material: THREE.MeshPhysicalMaterial;
  coreMaterial: THREE.MeshStandardMaterial;
  rippleMaterial: THREE.MeshBasicMaterial;
}

export interface PranaParticle {
  t: number;
  speed: number;
  channel: 'ida' | 'pingala' | 'sushumna';
}

// 13 Fruit of Life node centers in 2D local space (relative to MATRIX_CENTER_Y)
export function getFruitOfLifeNodes(): Array<{
  pos2D: THREE.Vector2;
  zDepth: number;
  tier: 'center' | 'inner' | 'outer';
}> {
  const r = CIRCLE_UNIT_RADIUS;
  const nodes: Array<{
    pos2D: THREE.Vector2;
    zDepth: number;
    tier: 'center' | 'inner' | 'outer';
  }> = [{ pos2D: new THREE.Vector2(0, 0), zDepth: 0, tier: 'center' }];

  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + Math.PI / 6;
    const zSign = i % 2 === 0 ? 1 : -1;
    nodes.push({
      pos2D: new THREE.Vector2(
        Math.cos(angle) * r * 2,
        Math.sin(angle) * r * 2,
      ),
      zDepth: zSign * 0.56,
      tier: 'inner',
    });
  }

  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + Math.PI / 6;
    const zSign = i % 2 === 0 ? -1 : 1;
    nodes.push({
      pos2D: new THREE.Vector2(
        Math.cos(angle) * r * 4,
        Math.sin(angle) * r * 4,
      ),
      zDepth: zSign * 0.98,
      tier: 'outer',
    });
  }

  return nodes;
}

export function buildCirclesSystem(matKit: SacredMaterialKit): {
  group: THREE.Group;
  elements: CircleElement[];
  dispose: () => void;
} {
  const group = new THREE.Group();
  group.position.set(0, MATRIX_CENTER_Y, 0);

  const ringGeo = new THREE.TorusGeometry(CIRCLE_UNIT_RADIUS, 0.0085, 12, 72);
  const innerDiscGeo = new THREE.RingGeometry(
    CIRCLE_UNIT_RADIUS * 0.96,
    CIRCLE_UNIT_RADIUS * 1.0,
    64,
  );
  const vesicaMat = matKit.goldFilament.clone();
  vesicaMat.opacity = 0.72;

  const elements: CircleElement[] = [];

  // 1) Center circle (The Monad)
  const centerGroup = new THREE.Group();
  const centerRing = new THREE.Mesh(ringGeo, matKit.goldFilament);
  centerGroup.add(centerRing);
  const bindu = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 16, 16),
    matKit.goldNode,
  );
  centerGroup.add(bindu);
  group.add(centerGroup);

  elements.push({
    group: centerGroup,
    ring: centerRing,
    basePos: new THREE.Vector2(0, 0),
    targetZ: 0,
    tier: 'center',
    bloomStart: 0.0,
  });

  // 2) Seed of Life vesica rings (overlapping at distance = r)
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + Math.PI / 6;
    const g = new THREE.Group();
    const pos = new THREE.Vector2(
      Math.cos(angle) * CIRCLE_UNIT_RADIUS,
      Math.sin(angle) * CIRCLE_UNIT_RADIUS,
    );
    g.position.set(pos.x, pos.y, -0.01);
    const mesh = new THREE.Mesh(ringGeo, vesicaMat);
    g.add(mesh);
    group.add(g);
    elements.push({
      group: g,
      ring: mesh,
      basePos: pos,
      targetZ: (i % 2 === 0 ? 1 : -1) * 0.25,
      tier: 'vesica',
      bloomStart: 0.08 + i * 0.012,
    });
  }

  // 3) Fruit of Life outer 12 tangent circles (inner 6 at 2r, outer 6 at 4r)
  const nodes = getFruitOfLifeNodes();
  nodes.slice(1).forEach((node, idx) => {
    const g = new THREE.Group();
    g.position.set(node.pos2D.x, node.pos2D.y, 0);
    const mesh = new THREE.Mesh(ringGeo, matKit.goldFilament);
    const subtleRing = new THREE.Mesh(innerDiscGeo, vesicaMat);
    g.add(mesh, subtleRing);
    group.add(g);
    const isInner = node.tier === 'inner';
    elements.push({
      group: g,
      ring: mesh,
      basePos: node.pos2D.clone(),
      targetZ: node.zDepth,
      tier: node.tier,
      bloomStart: isInner
        ? 0.14 + (idx % 6) * 0.012
        : 0.21 + (idx % 6) * 0.014,
    });
  });

  return {
    group,
    elements,
    dispose: () => {
      ringGeo.dispose();
      innerDiscGeo.dispose();
      bindu.geometry.dispose();
      vesicaMat.dispose();
    },
  };
}

export function buildMetatronCube(matKit: SacredMaterialKit): {
  group: THREE.Group;
  edges: MetatronEdge[];
  nodeSpheres: Array<{ mesh: THREE.Mesh; pos2D: THREE.Vector2; zDepth: number }>;
  dispose: () => void;
} {
  const group = new THREE.Group();
  group.position.set(0, MATRIX_CENTER_Y, 0);

  const nodes = getFruitOfLifeNodes();
  const unitCylGeo = new THREE.CylinderGeometry(0.006, 0.006, 1, 8);
  const sphereGeo = new THREE.SphereGeometry(0.025, 16, 16);

  const edges: MetatronEdge[] = [];
  const nodeSpheres: Array<{
    mesh: THREE.Mesh;
    pos2D: THREE.Vector2;
    zDepth: number;
  }> = [];

  for (let i = 0; i < nodes.length; i++) {
    const m = new THREE.Mesh(sphereGeo, matKit.goldNode);
    m.position.set(nodes[i].pos2D.x, nodes[i].pos2D.y, 0);
    group.add(m);
    nodeSpheres.push({
      mesh: m,
      pos2D: nodes[i].pos2D.clone(),
      zDepth: nodes[i].zDepth,
    });
  }

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const mesh = new THREE.Mesh(unitCylGeo, matKit.goldFilament);
      group.add(mesh);
      edges.push({
        mesh,
        aIdx: i,
        bIdx: j,
        start2D: nodes[i].pos2D.clone(),
        end2D: nodes[j].pos2D.clone(),
        zA: nodes[i].zDepth,
        zB: nodes[j].zDepth,
      });
    }
  }

  return {
    group,
    edges,
    nodeSpheres,
    dispose: () => {
      unitCylGeo.dispose();
      sphereGeo.dispose();
    },
  };
}

function buildPolyhedronEdgeGroup(
  baseGeometry: THREE.BufferGeometry,
  strutRadius: number,
  vertexRadius: number,
  edgeMat: THREE.Material,
  nodeMat: THREE.Material,
  facetMat?: THREE.Material,
): { group: THREE.Group; disposables: THREE.BufferGeometry[] } {
  const group = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [baseGeometry];

  if (facetMat) {
    const crystalMesh = new THREE.Mesh(baseGeometry, facetMat);
    crystalMesh.renderOrder = 4;
    group.add(crystalMesh);
  }

  const edgesGeo = new THREE.EdgesGeometry(baseGeometry, 1);
  disposables.push(edgesGeo);
  const posAttr = edgesGeo.attributes.position;

  const cylGeo = new THREE.CylinderGeometry(strutRadius, strutRadius, 1, 8);
  disposables.push(cylGeo);

  const uniqueVertsMap = new Map<string, THREE.Vector3>();
  const edgeCount = posAttr.count / 2;
  const edgeInst = new THREE.InstancedMesh(cylGeo, edgeMat, edgeCount);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const mat4 = new THREE.Matrix4();

  for (let i = 0; i < edgeCount; i++) {
    a.fromBufferAttribute(posAttr, i * 2);
    b.fromBufferAttribute(posAttr, i * 2 + 1);

    const kA = `${a.x.toFixed(3)},${a.y.toFixed(3)},${a.z.toFixed(3)}`;
    const kB = `${b.x.toFixed(3)},${b.y.toFixed(3)},${b.z.toFixed(3)}`;
    if (!uniqueVertsMap.has(kA)) uniqueVertsMap.set(kA, a.clone());
    if (!uniqueVertsMap.has(kB)) uniqueVertsMap.set(kB, b.clone());

    mid.addVectors(a, b).multiplyScalar(0.5);
    dir.subVectors(b, a);
    const len = dir.length();
    dir.normalize();
    quat.setFromUnitVectors(up, dir);
    scale.set(1, len, 1);
    mat4.compose(mid, quat, scale);
    edgeInst.setMatrixAt(i, mat4);
  }
  edgeInst.instanceMatrix.needsUpdate = true;
  edgeInst.computeBoundingSphere();
  group.add(edgeInst);

  const vertGeo = new THREE.SphereGeometry(vertexRadius, 12, 12);
  disposables.push(vertGeo);
  const vertArr = Array.from(uniqueVertsMap.values());
  const vertInst = new THREE.InstancedMesh(vertGeo, nodeMat, vertArr.length);
  const oneScale = new THREE.Vector3(1, 1, 1);
  const identityQuat = new THREE.Quaternion();
  vertArr.forEach((v, idx) => {
    mat4.compose(v, identityQuat, oneScale);
    vertInst.setMatrixAt(idx, mat4);
  });
  vertInst.instanceMatrix.needsUpdate = true;
  vertInst.computeBoundingSphere();
  group.add(vertInst);

  return { group, disposables };
}

export function buildPlatonicAndDodecahedronSystem(matKit: SacredMaterialKit): {
  grandDodecaGroup: THREE.Group;
  innerIcosaDualGroup: THREE.Group;
  platonicEntries: PlatonicSolidEntry[];
  dispose: () => void;
} {
  const disposables: THREE.BufferGeometry[] = [];
  const customMats: THREE.Material[] = [];

  // 1) Grand Enclosing Dodecahedron Matrix (centered at MATRIX_CENTER_Y, spans floor to crown)
  const dodecaGeo = new THREE.DodecahedronGeometry(2.02, 0);
  const grandDodeca = buildPolyhedronEdgeGroup(
    dodecaGeo,
    0.011,
    0.028,
    matKit.dodecaEdge,
    matKit.goldNode,
    matKit.dodecaCrystal,
  );
  disposables.push(...grandDodeca.disposables);
  const grandDodecaGroup = grandDodeca.group;
  grandDodecaGroup.position.set(0, MATRIX_CENTER_Y, 0);

  // Dual Icosahedron inside the Grand Dodecahedron (reciprocal golden-ratio symmetry)
  const dualIcoGeo = new THREE.IcosahedronGeometry(1.58, 0);
  const dualIcoMat = matKit.platonicWire.clone();
  dualIcoMat.opacity = 0.42;
  customMats.push(dualIcoMat);
  const dualIco = buildPolyhedronEdgeGroup(
    dualIcoGeo,
    0.0055,
    0.015,
    dualIcoMat,
    matKit.goldNode,
  );
  disposables.push(...dualIco.disposables);
  const innerIcosaDualGroup = dualIco.group;
  innerIcosaDualGroup.position.set(0, MATRIX_CENTER_Y, 0);

  // 2) Five Chakra-Aligned Platonic Solids + Merkaba Dual at Ajna
  const platonicConfigs: Array<{
    id: string;
    chakraY: number;
    color: number;
    buildGeo: () => THREE.BufferGeometry;
    baseScale: number;
    chakraScale: number;
    rotSpeed: THREE.Vector3;
  }> = [
    {
      id: 'cube',
      chakraY: CHAKRAS[0].y, // Muladhara
      color: CHAKRAS[0].hex,
      buildGeo: () => new THREE.BoxGeometry(0.46, 0.46, 0.46),
      baseScale: 1.55,
      chakraScale: 0.72,
      rotSpeed: new THREE.Vector3(0.12, 0.22, 0.08),
    },
    {
      id: 'icosahedron',
      chakraY: CHAKRAS[1].y, // Svadhishthana
      color: CHAKRAS[1].hex,
      buildGeo: () => new THREE.IcosahedronGeometry(0.32, 0),
      baseScale: 1.4,
      chakraScale: 0.68,
      rotSpeed: new THREE.Vector3(-0.14, 0.28, 0.1),
    },
    {
      id: 'tetrahedron',
      chakraY: CHAKRAS[2].y, // Manipura
      color: CHAKRAS[2].hex,
      buildGeo: () => new THREE.TetrahedronGeometry(0.36, 0),
      baseScale: 1.35,
      chakraScale: 0.7,
      rotSpeed: new THREE.Vector3(0.18, -0.3, 0.14),
    },
    {
      id: 'octahedron',
      chakraY: CHAKRAS[3].y, // Anahata
      color: CHAKRAS[3].hex,
      buildGeo: () => new THREE.OctahedronGeometry(0.32, 0),
      baseScale: 1.45,
      chakraScale: 0.75,
      rotSpeed: new THREE.Vector3(0.1, 0.34, -0.12),
    },
    {
      id: 'dodecahedron-throat',
      chakraY: CHAKRAS[4].y, // Vishuddha
      color: CHAKRAS[4].hex,
      buildGeo: () => new THREE.DodecahedronGeometry(0.31, 0),
      baseScale: 1.38,
      chakraScale: 0.68,
      rotSpeed: new THREE.Vector3(-0.1, 0.26, 0.15),
    },
  ];

  const platonicEntries: PlatonicSolidEntry[] = platonicConfigs.map((cfg) => {
    const edgeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(cfg.color),
      emissive: new THREE.Color(cfg.color),
      emissiveIntensity: 0.45,
      metalness: 0.72,
      roughness: 0.2,
      transparent: true,
      opacity: 0.9,
    });
    const facetMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(cfg.color),
      emissive: new THREE.Color(cfg.color),
      emissiveIntensity: 0.18,
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    customMats.push(edgeMat, facetMat);

    const built = buildPolyhedronEdgeGroup(
      cfg.buildGeo(),
      0.0085,
      0.017,
      edgeMat,
      matKit.goldNode,
      facetMat,
    );
    disposables.push(...built.disposables);
    built.group.position.set(0, MATRIX_CENTER_Y, 0);

    return {
      id: cfg.id,
      group: built.group,
      chakraY: cfg.chakraY,
      centerPos: new THREE.Vector3(0, MATRIX_CENTER_Y, 0),
      baseScale: cfg.baseScale,
      chakraScale: cfg.chakraScale,
      rotSpeed: cfg.rotSpeed,
    };
  });

  return {
    grandDodecaGroup,
    innerIcosaDualGroup,
    platonicEntries,
    dispose: () => {
      disposables.forEach((g) => g.dispose());
      customMats.forEach((m) => m.dispose());
    },
  };
}

function createLotusPetalGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.032, 0.035, 0.036, 0.095, 0, 0.145);
  shape.bezierCurveTo(-0.036, 0.095, -0.032, 0.035, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.006,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0025,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.rotateX(Math.PI * 0.42);
  return geo;
}

function buildChakraYantra(
  solidType: ChakraNode['solidType'],
  mat: THREE.Material,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const g = new THREE.Group();

  const addRing = (
    inner: number,
    outer: number,
    segs: number,
    rotZ = 0,
    rotX = 0,
  ) => {
    const geo = new THREE.RingGeometry(inner, outer, segs);
    disposables.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.rotation.z = rotZ;
    m.rotation.x = rotX;
    m.renderOrder = 6;
    g.add(m);
  };

  if (solidType === 'cube') {
    // Muladhara: Square earth yantra
    addRing(0.056, 0.064, 4, Math.PI / 4);
  } else if (solidType === 'icosahedron') {
    // Svadhishthana: Six-sided water seal + inner crescent ring
    addRing(0.055, 0.062, 6, 0);
    const arcGeo = new THREE.RingGeometry(0.036, 0.043, 24, 1, Math.PI * 1.1, Math.PI * 0.8);
    disposables.push(arcGeo);
    const arc = new THREE.Mesh(arcGeo, mat);
    arc.renderOrder = 6;
    g.add(arc);
  } else if (solidType === 'tetrahedron') {
    // Manipura: Downward fire triangle
    addRing(0.056, 0.065, 3, -Math.PI / 2);
  } else if (solidType === 'octahedron') {
    // Anahata: Shatkona (interlocking upward & downward triangles)
    addRing(0.058, 0.065, 3, Math.PI / 2);
    addRing(0.058, 0.065, 3, -Math.PI / 2);
  } else if (solidType === 'dodecahedron') {
    // Vishuddha: Pure ether circle inside inverted triangle
    addRing(0.058, 0.065, 3, -Math.PI / 2);
    addRing(0.036, 0.042, 32, 0);
  } else if (solidType === 'star') {
    // Ajna: Twin-winged brow mandala
    addRing(0.052, 0.06, 24, 0);
    addRing(0.072, 0.078, 3, Math.PI / 2);
  } else {
    // Sahasrara: Crown concentric mandala
    addRing(0.065, 0.072, 32, 0, Math.PI / 2);
    addRing(0.092, 0.098, 12, 0, Math.PI / 2);
  }

  return g;
}

export function buildChakrasSystem(): {
  group: THREE.Group;
  chakras: ChakraVisual[];
  hitMeshes: THREE.Mesh[];
  dispose: () => void;
} {
  const group = new THREE.Group();
  const petalGeo = createLotusPetalGeometry();
  const coreGeo = new THREE.SphereGeometry(0.05, 20, 20);
  const haloGeo = new THREE.TorusGeometry(0.125, 0.006, 10, 48);
  const rippleGeo = new THREE.RingGeometry(0.11, 0.128, 48);
  const hitGeo = new THREE.SphereGeometry(0.19, 12, 12);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  const disposables: THREE.Material[] = [hitMat];
  const geoDisposables: THREE.BufferGeometry[] = [
    petalGeo,
    coreGeo,
    haloGeo,
    rippleGeo,
    hitGeo,
  ];
  const chakras: ChakraVisual[] = [];
  const hitMeshes: THREE.Mesh[] = [];

  CHAKRAS.forEach((c) => {
    const chakraGroup = new THREE.Group();
    chakraGroup.position.set(0, c.y, 0.015);

    const petalMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(c.hex),
      emissive: new THREE.Color(c.hex),
      emissiveIntensity: 0.65,
      roughness: 0.22,
      metalness: 0.25,
      clearcoat: 0.8,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });

    const coreMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xffffff),
      emissive: new THREE.Color(c.hex),
      emissiveIntensity: 1.6,
      roughness: 0.14,
      metalness: 0.1,
      transparent: true,
      opacity: 1,
    });

    const rippleMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(c.hex),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    disposables.push(petalMat, coreMat, rippleMat);

    const petalsGroup = new THREE.Group();
    const petalCount = c.petals;
    const ringRadius = c.id === 'sahasrara' ? 0.115 : 0.075;
    const petalScale = c.id === 'sahasrara' ? 0.86 : c.id === 'ajna' ? 1.28 : 0.95;

    for (let i = 0; i < petalCount; i++) {
      const angle = (i * Math.PI * 2) / petalCount;
      const pMesh = new THREE.Mesh(petalGeo, petalMat);
      pMesh.position.set(
        Math.cos(angle) * ringRadius,
        0,
        Math.sin(angle) * ringRadius,
      );
      pMesh.rotation.y = -angle + Math.PI / 2;
      pMesh.scale.setScalar(petalScale);
      pMesh.renderOrder = 6;
      petalsGroup.add(pMesh);
    }

    const yantraGroup = buildChakraYantra(c.solidType, coreMat, geoDisposables);
    yantraGroup.position.z = 0.08;

    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.renderOrder = 6;

    const haloRing = new THREE.Mesh(haloGeo, petalMat);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.renderOrder = 6;

    const rippleRing = new THREE.Mesh(rippleGeo, rippleMat);
    rippleRing.rotation.x = Math.PI / 2;
    rippleRing.renderOrder = 7;

    // Dedicated raycast hit sphere on layer 1
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.layers.set(1);
    hitMesh.userData.chakraId = c.id;
    hitMeshes.push(hitMesh);

    chakraGroup.add(
      petalsGroup,
      yantraGroup,
      coreMesh,
      haloRing,
      rippleRing,
      hitMesh,
    );
    group.add(chakraGroup);

    chakras.push({
      data: c,
      group: chakraGroup,
      petalsGroup,
      yantraGroup,
      coreMesh,
      haloRing,
      rippleRing,
      hitMesh,
      material: petalMat,
      coreMaterial: coreMat,
      rippleMaterial: rippleMat,
    });
  });

  return {
    group,
    chakras,
    hitMeshes,
    dispose: () => {
      geoDisposables.forEach((g) => g.dispose());
      disposables.forEach((m) => m.dispose());
    },
  };
}

// Piecewise phase function so Ida and Pingala cross exactly at each chakra Y
function nadiPhaseAtY(y: number): number {
  const stops = [
    1.44,
    CHAKRAS[0].y,
    CHAKRAS[1].y,
    CHAKRAS[2].y,
    CHAKRAS[3].y,
    CHAKRAS[4].y,
    CHAKRAS[5].y,
  ];
  if (y <= stops[0]) return 0;
  for (let i = 0; i < stops.length - 1; i++) {
    if (y <= stops[i + 1]) {
      const u = (y - stops[i]) / (stops[i + 1] - stops[i]);
      return i * Math.PI + u * Math.PI;
    }
  }
  return (stops.length - 1) * Math.PI;
}

export function buildKundaliniSystem(matKit: SacredMaterialKit): {
  group: THREE.Group;
  idaCurve: THREE.CatmullRomCurve3;
  pingalaCurve: THREE.CatmullRomCurve3;
  sushumnaCurve: THREE.CatmullRomCurve3;
  pranaInstanced: THREE.InstancedMesh;
  pranaParticles: PranaParticle[];
  pranaMat: THREE.MeshStandardMaterial;
  wavefrontGroup: THREE.Group;
  wavefrontMat: THREE.MeshBasicMaterial;
  coilMesh: THREE.Mesh;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const yMin = 1.44;
  const yMax = CHAKRAS[6].y;
  const steps = 120;

  const sushumnaPts: THREE.Vector3[] = [];
  const idaPts: THREE.Vector3[] = [];
  const pingalaPts: THREE.Vector3[] = [];

  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const y = THREE.MathUtils.lerp(yMin, yMax, u);
    const zSpine = 0.015;
    sushumnaPts.push(new THREE.Vector3(0, y, zSpine));

    if (y <= CHAKRAS[5].y + 0.02) {
      const phase = nadiPhaseAtY(y);
      const envelope =
        Math.sin(Math.min(1, (y - yMin) / (CHAKRAS[5].y - yMin)) * Math.PI) *
          0.085 +
        0.135;
      const dx = Math.sin(phase) * envelope;
      const dz = Math.cos(phase) * envelope * 0.48;
      idaPts.push(new THREE.Vector3(-dx, y, zSpine + dz));
      pingalaPts.push(new THREE.Vector3(dx, y, zSpine - dz));
    }
  }

  const sushumnaCurve = new THREE.CatmullRomCurve3(sushumnaPts);
  const idaCurve = new THREE.CatmullRomCurve3(idaPts);
  const pingalaCurve = new THREE.CatmullRomCurve3(pingalaPts);

  const sushumnaGeo = new THREE.TubeGeometry(sushumnaCurve, 96, 0.017, 10, false);
  const idaGeo = new THREE.TubeGeometry(idaCurve, 140, 0.0135, 10, false);
  const pingalaGeo = new THREE.TubeGeometry(pingalaCurve, 140, 0.0135, 10, false);

  const sushumnaMesh = new THREE.Mesh(sushumnaGeo, matKit.sushumnaBeam);
  const idaMesh = new THREE.Mesh(idaGeo, matKit.idaNadi);
  const pingalaMesh = new THREE.Mesh(pingalaGeo, matKit.pingalaNadi);
  sushumnaMesh.renderOrder = 5;
  idaMesh.renderOrder = 5;
  pingalaMesh.renderOrder = 5;
  group.add(sushumnaMesh, idaMesh, pingalaMesh);

  // Coiled Kundalini Serpent (3.5 spiral coils at Muladhara root)
  const coilPts: THREE.Vector3[] = [];
  const coilTurns = 3.5;
  const coilSamples = 84;
  for (let i = 0; i <= coilSamples; i++) {
    const u = i / coilSamples;
    const angle = u * Math.PI * 2 * coilTurns;
    const r = THREE.MathUtils.lerp(0.145, 0.042, u);
    const y = THREE.MathUtils.lerp(1.42, 1.56, u);
    coilPts.push(
      new THREE.Vector3(Math.cos(angle) * r, y, 0.015 + Math.sin(angle) * r),
    );
  }
  const coilCurve = new THREE.CatmullRomCurve3(coilPts);
  const coilGeo = new THREE.TubeGeometry(coilCurve, 84, 0.0125, 10, false);
  const coilMesh = new THREE.Mesh(coilGeo, matKit.kundaliniCoil);
  coilMesh.renderOrder = 6;
  group.add(coilMesh);

  // Rising Kundalini Spinal Wavefront (ascends Sushumna & ignites chakras)
  const wavefrontGroup = new THREE.Group();
  const wavefrontMat = new THREE.MeshBasicMaterial({
    color: 0xffe4a0,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const wfOrbGeo = new THREE.SphereGeometry(0.055, 16, 16);
  const wfRingGeo = new THREE.TorusGeometry(0.14, 0.008, 10, 42);
  const wfOrb = new THREE.Mesh(wfOrbGeo, wavefrontMat);
  const wfRing = new THREE.Mesh(wfRingGeo, wavefrontMat);
  wfRing.rotation.x = Math.PI / 2;
  wfOrb.renderOrder = 7;
  wfRing.renderOrder = 7;
  wavefrontGroup.add(wfOrb, wfRing);
  wavefrontGroup.position.set(0, yMin, 0.015);
  group.add(wavefrontGroup);

  // Rising Kundalini Prana Pulses
  const pranaCount = 54;
  const pranaGeo = new THREE.SphereGeometry(0.025, 10, 10);
  const pranaMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xfff6d8),
    emissive: new THREE.Color(0xf6c973),
    emissiveIntensity: 1.75,
    roughness: 0.1,
    metalness: 0.1,
    transparent: true,
    opacity: 0,
  });
  const pranaInstanced = new THREE.InstancedMesh(pranaGeo, pranaMat, pranaCount);
  pranaInstanced.frustumCulled = false;
  pranaInstanced.renderOrder = 6;

  const pranaParticles: PranaParticle[] = [];
  const channels: Array<'ida' | 'pingala' | 'sushumna'> = [
    'ida',
    'pingala',
    'sushumna',
  ];
  for (let i = 0; i < pranaCount; i++) {
    const channel = channels[i % 3];
    pranaParticles.push({
      t: (i / pranaCount + (i % 3) * 0.07) % 1,
      speed: 0.16 + (i % 6) * 0.014,
      channel,
    });
    const col =
      channel === 'ida'
        ? new THREE.Color(0x88baff)
        : channel === 'pingala'
          ? new THREE.Color(0xffb85c)
          : new THREE.Color(0xfff5d6);
    pranaInstanced.setColorAt(i, col);
  }
  if (pranaInstanced.instanceColor) {
    pranaInstanced.instanceColor.needsUpdate = true;
  }

  group.add(pranaInstanced);

  return {
    group,
    idaCurve,
    pingalaCurve,
    sushumnaCurve,
    pranaInstanced,
    pranaParticles,
    pranaMat,
    wavefrontGroup,
    wavefrontMat,
    coilMesh,
    dispose: () => {
      sushumnaGeo.dispose();
      idaGeo.dispose();
      pingalaGeo.dispose();
      coilGeo.dispose();
      wfOrbGeo.dispose();
      wfRingGeo.dispose();
      wavefrontMat.dispose();
      pranaGeo.dispose();
      pranaMat.dispose();
    },
  };
}

export function buildMeridiansSystem(matKit: SacredMaterialKit): {
  group: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];

  const nodeGeo = new THREE.SphereGeometry(0.017, 10, 10);
  disposables.push(nodeGeo);

  const addTube = (
    points: THREE.Vector3[],
    radius: number,
    mat: THREE.Material,
    closed = false,
  ) => {
    const curve = new THREE.CatmullRomCurve3(points, closed);
    const geo = new THREE.TubeGeometry(curve, 72, radius, 8, closed);
    disposables.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 4;
    group.add(mesh);
  };

  const addJunction = (pos: THREE.Vector3, mat: THREE.Material) => {
    const m = new THREE.Mesh(nodeGeo, mat);
    m.position.copy(pos);
    m.renderOrder = 5;
    group.add(m);
  };

  // Governing Vessel (posterior spinal bridge linking all 7 chakras up to Crown & Ajna)
  addTube(
    [
      new THREE.Vector3(0, CHAKRAS[0].y, 0.015),
      new THREE.Vector3(0, CHAKRAS[0].y + 0.02, -0.09),
      new THREE.Vector3(0, CHAKRAS[2].y, -0.145),
      new THREE.Vector3(0, CHAKRAS[3].y, -0.145),
      new THREE.Vector3(0, CHAKRAS[4].y, -0.115),
      new THREE.Vector3(0, CHAKRAS[5].y, -0.13),
      new THREE.Vector3(0, CHAKRAS[6].y + 0.04, 0.0),
      new THREE.Vector3(0, CHAKRAS[5].y + 0.14, 0.16),
      new THREE.Vector3(0, CHAKRAS[5].y, 0.18),
      new THREE.Vector3(0, CHAKRAS[5].y, 0.015),
    ],
    0.0095,
    matKit.meridianWarm,
  );

  // Conception Vessel (anterior midline bridge linking Muladhara -> Svadhishthana -> Manipura -> Anahata -> Vishuddha -> Ajna)
  addTube(
    [
      new THREE.Vector3(0, CHAKRAS[0].y, 0.015),
      new THREE.Vector3(0, CHAKRAS[1].y, 0.165),
      new THREE.Vector3(0, CHAKRAS[2].y, 0.155),
      new THREE.Vector3(0, CHAKRAS[3].y, 0.195),
      new THREE.Vector3(0, CHAKRAS[4].y, 0.105),
      new THREE.Vector3(0, CHAKRAS[5].y, 0.165),
    ],
    0.0095,
    matKit.meridianCool,
  );

  // Direct Inter-Chakra Horizontal Resonant Bridges (connecting anterior Conception <-> Sushumna <-> posterior Governing)
  CHAKRAS.slice(0, 6).forEach((c, idx) => {
    const zFront = idx === 4 ? 0.105 : idx === 3 ? 0.195 : 0.16;
    const zBack = -0.135;
    addTube(
      [
        new THREE.Vector3(0, c.y, zFront),
        new THREE.Vector3(0, c.y, 0.015),
        new THREE.Vector3(0, c.y, zBack),
      ],
      0.0055,
      idx % 2 === 0 ? matKit.meridianWarm : matKit.meridianCool,
    );
  });

  // Bilateral Arm, Lateral Trunk & Leg Meridians (mirrored X)
  [-1, 1].forEach((side) => {
    // Lateral Dai/Chong Trunk Meridian: Muladhara -> Hip -> Ribs -> Anahata -> Vishuddha -> Ajna
    addTube(
      [
        new THREE.Vector3(0, CHAKRAS[0].y, 0.015),
        new THREE.Vector3(side * 0.21, CHAKRAS[1].y, 0.02),
        new THREE.Vector3(side * 0.185, CHAKRAS[2].y, 0.02),
        new THREE.Vector3(side * 0.25, CHAKRAS[3].y, 0.03),
        new THREE.Vector3(side * 0.105, CHAKRAS[4].y, 0.02),
        new THREE.Vector3(side * 0.13, CHAKRAS[5].y, 0.03),
        new THREE.Vector3(0, CHAKRAS[6].y, 0.015),
      ],
      0.0068,
      matKit.meridianCool,
    );

    // Heart / Pericardium Yin Arm Channel: Anahata -> Axilla -> Inner Forearm -> Fingertips
    const handTipYin = new THREE.Vector3(side * 0.71, 1.52, 0.12);
    addTube(
      [
        new THREE.Vector3(0, CHAKRAS[3].y, 0.02),
        new THREE.Vector3(side * 0.24, 2.58, 0.06),
        new THREE.Vector3(side * 0.39, 2.60, 0.02),
        new THREE.Vector3(side * 0.505, 2.18, 0.05),
        new THREE.Vector3(side * 0.625, 1.79, 0.10),
        handTipYin,
      ],
      0.008,
      matKit.meridianCool,
    );
    addJunction(new THREE.Vector3(side * 0.39, 2.60, 0.02), matKit.meridianCool);
    addJunction(new THREE.Vector3(side * 0.505, 2.18, 0.05), matKit.meridianCool);
    addJunction(handTipYin, matKit.meridianCool);

    // Yang Arm Channel: Hand -> Outer Elbow -> Outer Deltoid -> Vishuddha/Ajna
    addTube(
      [
        new THREE.Vector3(side * 0.74, 1.52, 0.08),
        new THREE.Vector3(side * 0.66, 1.80, 0.04),
        new THREE.Vector3(side * 0.55, 2.21, -0.04),
        new THREE.Vector3(side * 0.43, 2.65, -0.04),
        new THREE.Vector3(side * 0.18, CHAKRAS[4].y + 0.03, -0.05),
        new THREE.Vector3(0, CHAKRAS[5].y, 0.015),
      ],
      0.0072,
      matKit.meridianWarm,
    );

    // Kidney / Liver Yin Leg Channel: Sole of foot -> Inner Ankle -> Inner Thigh -> Muladhara/Svadhishthana
    const footSole = new THREE.Vector3(side * 0.22, 0.05, 0.03);
    addTube(
      [
        footSole,
        new THREE.Vector3(side * 0.20, 0.48, 0.02),
        new THREE.Vector3(side * 0.19, 0.88, 0.04),
        new THREE.Vector3(side * 0.16, 1.38, 0.05),
        new THREE.Vector3(side * 0.09, CHAKRAS[0].y, 0.05),
        new THREE.Vector3(0, CHAKRAS[1].y, 0.02),
      ],
      0.0082,
      matKit.meridianCool,
    );
    addJunction(footSole, matKit.meridianCool);
    addJunction(new THREE.Vector3(side * 0.19, 0.88, 0.04), matKit.meridianCool);

    // Bladder / Stomach Yang Leg Channel: Anahata/Root -> Outer Hip -> Outer Knee -> Foot
    addTube(
      [
        new THREE.Vector3(0, CHAKRAS[3].y, -0.08),
        new THREE.Vector3(side * 0.16, 1.95, -0.08),
        new THREE.Vector3(side * 0.25, CHAKRAS[0].y, -0.02),
        new THREE.Vector3(side * 0.25, 0.90, 0.02),
        new THREE.Vector3(side * 0.23, 0.45, -0.01),
        new THREE.Vector3(side * 0.24, 0.06, 0.09),
      ],
      0.0072,
      matKit.meridianWarm,
    );
  });

  // 8 Toroidal Auric Field Loops connecting Crown and Root through the Dodecahedral Matrix
  for (let i = 0; i < 8; i++) {
    const phi = (i * Math.PI * 2) / 8;
    const cos = Math.cos(phi);
    const sin = Math.sin(phi);
    const rMax = 1.94;
    const pts = [
      new THREE.Vector3(0, 3.45, 0),
      new THREE.Vector3(cos * 0.65, 3.88, sin * 0.65),
      new THREE.Vector3(cos * 1.58, 3.25, sin * 1.58),
      new THREE.Vector3(cos * rMax, MATRIX_CENTER_Y, sin * rMax),
      new THREE.Vector3(cos * 1.52, 0.85, sin * 1.52),
      new THREE.Vector3(cos * 0.55, 0.18, sin * 0.55),
      new THREE.Vector3(0, 1.48, 0),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(72));
    disposables.push(lineGeo);
    group.add(new THREE.Line(lineGeo, matKit.torusField));
  }

  return {
    group,
    dispose: () => {
      disposables.forEach((g) => g.dispose());
    },
  };
}

function buildLatheLimb(
  profile: Array<[number, number]>,
  segments = 24,
): THREE.LatheGeometry {
  const vecs = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(vecs, segments);
  geo.computeVertexNormals();
  return geo;
}

export function buildHumanBodySystem(matKit: SacredMaterialKit): {
  group: THREE.Group;
  geodesicGroup: THREE.Group;
  sculptedGroup: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const geodesicGroup = new THREE.Group();
  const sculptedGroup = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];

  const addBodyPart = (
    geo: THREE.BufferGeometry,
    pos: [number, number, number],
    rot: [number, number, number],
    scale: [number, number, number],
  ) => {
    disposables.push(geo);
    const mesh = new THREE.Mesh(geo, matKit.bodyAlabaster);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    mesh.scale.set(...scale);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.renderOrder = 2;
    sculptedGroup.add(mesh);

    const wireGeo = new THREE.WireframeGeometry(geo);
    disposables.push(wireGeo);
    const wire = new THREE.LineSegments(wireGeo, matKit.bodyGeodesic);
    wire.position.set(...pos);
    wire.rotation.set(...rot);
    wire.scale.set(...scale);
    geodesicGroup.add(wire);
  };

  // 1) Torso (Pelvis -> Waist -> Ribcage -> Shoulders)
  const torsoGeo = buildLatheLimb(
    [
      [0.01, 1.44],
      [0.18, 1.50],
      [0.24, 1.66],
      [0.21, 1.82],
      [0.185, 2.02], // Waist
      [0.23, 2.26],  // Lower ribs
      [0.285, 2.48], // Chest / Heart
      [0.32, 2.64],  // Clavicle / Shoulders
      [0.12, 2.74],  // Base of neck
      [0.01, 2.75],
    ],
    20,
  );
  addBodyPart(torsoGeo, [0, 0, 0], [0, 0, 0], [1.0, 1.0, 0.64]);

  // 2) Neck
  const neckGeo = buildLatheLimb(
    [
      [0.105, 2.70],
      [0.088, 2.82],
      [0.085, 2.94],
      [0.095, 3.00],
    ],
    14,
  );
  addBodyPart(neckGeo, [0, 0, 0], [0, 0, 0], [1.0, 1.0, 0.92]);

  // 3) Cranium & Upper Face (ends at maxilla so lowerJawPivot articulates jaw & teeth cleanly)
  const headGeo = buildLatheLimb(
    [
      [0.01, 3.15],
      [0.106, 3.162],
      [0.132, 3.235],
      [0.142, 3.30],
      [0.140, 3.40],
      [0.096, 3.50],
      [0.005, 3.54],
    ],
    18,
  );
  addBodyPart(headGeo, [0, 0, 0.02], [0, 0, 0], [0.92, 1.0, 1.08]);

  // 4) Arms, Forearms, Hands, Thighs, Calves, Feet (Symmetrical)
  const shoulderGeo = new THREE.SphereGeometry(0.105, 14, 12);
  const upperArmGeo = buildLatheLimb(
    [
      [0.086, 0.0],
      [0.078, -0.22],
      [0.068, -0.46],
    ],
    12,
  );
  const forearmGeo = buildLatheLimb(
    [
      [0.068, 0.0],
      [0.062, -0.18],
      [0.045, -0.42],
    ],
    12,
  );
  const handGeo = buildLatheLimb(
    [
      [0.042, 0.0],
      [0.052, -0.09],
      [0.036, -0.20],
      [0.006, -0.25],
    ],
    10,
  );

  const elbowGeo = new THREE.SphereGeometry(0.068, 12, 10);
  const hipGeo = new THREE.SphereGeometry(0.128, 14, 12);
  const thighGeo = buildLatheLimb(
    [
      [0.125, 0.0],
      [0.118, -0.22],
      [0.096, -0.48],
      [0.082, -0.68],
    ],
    14,
  );
  const kneeGeo = new THREE.SphereGeometry(0.08, 12, 10);
  const calfGeo = buildLatheLimb(
    [
      [0.08, 0.0],
      [0.088, -0.20],
      [0.066, -0.48],
      [0.052, -0.74],
    ],
    14,
  );
  const footGeo = new THREE.BoxGeometry(0.11, 0.075, 0.26);

  [-1, 1].forEach((side) => {
    // Shoulder cap
    addBodyPart(shoulderGeo, [side * 0.36, 2.63, 0], [0, 0, 0], [1, 1, 0.9]);
    // Upper arm angled serenely outward (~14 deg)
    addBodyPart(
      upperArmGeo,
      [side * 0.39, 2.61, 0],
      [0.04, 0, side * 0.25],
      [1, 1, 0.92],
    );
    // Elbow cap
    addBodyPart(elbowGeo, [side * 0.505, 2.18, 0.02], [0, 0, 0], [1, 1, 0.9]);
    // Forearm angled slightly forward
    addBodyPart(
      forearmGeo,
      [side * 0.505, 2.18, 0.02],
      [-0.14, 0, side * 0.28],
      [1, 1, 0.88],
    );
    // Hand
    addBodyPart(
      handGeo,
      [side * 0.625, 1.79, 0.08],
      [-0.12, 0, side * 0.24],
      [0.52, 1, 1.05],
    );

    // Hip & Thigh
    addBodyPart(hipGeo, [side * 0.16, 1.56, 0], [0, 0, 0], [1, 1, 0.92]);
    addBodyPart(
      thighGeo,
      [side * 0.17, 1.54, 0],
      [0.015, 0, side * 0.045],
      [1, 1, 0.96],
    );
    // Knee & Calf
    addBodyPart(kneeGeo, [side * 0.20, 0.86, 0.01], [0, 0, 0], [1, 1, 0.96]);
    addBodyPart(
      calfGeo,
      [side * 0.20, 0.85, 0.01],
      [-0.015, 0, side * 0.027],
      [1, 1, 0.96],
    );
    // Grounded Foot resting on y = 0.02
    addBodyPart(
      footGeo,
      [side * 0.22, 0.058, 0.075],
      [0, side * -0.08, 0],
      [1, 1, 1],
    );
  });

  // 5) Platonic Anatomical Structural Frame (links Platonic solids directly into body structure)
  const platonicSkeletonGroup = new THREE.Group();
  const strutGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 1, 6);
  const jointGeo = new THREE.SphereGeometry(0.016, 10, 10);
  disposables.push(strutGeo, jointGeo);

  const addStructuralVector = (a: THREE.Vector3, b: THREE.Vector3) => {
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 1e-4) return;
    dir.divideScalar(len);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir,
    );
    const strut = new THREE.Mesh(strutGeo, matKit.bodyPlatonicFrame);
    strut.position.copy(mid);
    strut.quaternion.copy(quat);
    strut.scale.set(1, len, 1);
    platonicSkeletonGroup.add(strut);
  };

  // Shoulder & Pelvic Golden-Ratio Crossbeams
  const lShoulder = new THREE.Vector3(-0.36, 2.63, 0);
  const rShoulder = new THREE.Vector3(0.36, 2.63, 0);
  const lHip = new THREE.Vector3(-0.17, 1.54, 0);
  const rHip = new THREE.Vector3(0.17, 1.54, 0);
  const anahataPt = new THREE.Vector3(0, CHAKRAS[3].y, 0.015);
  const manipuraPt = new THREE.Vector3(0, CHAKRAS[2].y, 0.015);
  const crownPt = new THREE.Vector3(0, CHAKRAS[6].y + 0.06, 0.02);

  addStructuralVector(lShoulder, rShoulder);
  addStructuralVector(lHip, rHip);
  // Thoracic downward triangle (Shoulders -> Manipura) & Pelvic upward triangle (Hips -> Anahata)
  addStructuralVector(lShoulder, manipuraPt);
  addStructuralVector(rShoulder, manipuraPt);
  addStructuralVector(lHip, anahataPt);
  addStructuralVector(rHip, anahataPt);
  addStructuralVector(lShoulder, crownPt);
  addStructuralVector(rShoulder, crownPt);

  // Limb vector armature
  [-1, 1].forEach((side) => {
    const sh = new THREE.Vector3(side * 0.36, 2.63, 0);
    const el = new THREE.Vector3(side * 0.505, 2.18, 0.02);
    const wr = new THREE.Vector3(side * 0.625, 1.79, 0.08);
    const hp = new THREE.Vector3(side * 0.17, 1.54, 0);
    const kn = new THREE.Vector3(side * 0.20, 0.86, 0.01);
    const an = new THREE.Vector3(side * 0.22, 0.11, 0.03);
    addStructuralVector(sh, el);
    addStructuralVector(el, wr);
    addStructuralVector(hp, kn);
    addStructuralVector(kn, an);
    [sh, el, wr, hp, kn, an].forEach((pt) => {
      const j = new THREE.Mesh(jointGeo, matKit.bodyPlatonicFrame);
      j.position.copy(pt);
      platonicSkeletonGroup.add(j);
    });
  });

  group.add(geodesicGroup, platonicSkeletonGroup, sculptedGroup);

  return {
    group,
    geodesicGroup,
    sculptedGroup,
    dispose: () => {
      disposables.forEach((g) => g.dispose());
    },
  };
}
