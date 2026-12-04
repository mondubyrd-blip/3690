export interface GenesisStage {
  id: string;
  index: string;
  label: string;
  title: string;
  subtitle: string;
  description: string;
  invariant: string;
  progressValue: number;
  range: [number, number];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}

export interface ChakraNode {
  id: string;
  name: string;
  sanskrit: string;
  location: string;
  y: number;
  petals: number;
  color: string;
  hex: number;
  element: string;
  platonicSolid: string;
  solidType:
    | 'cube'
    | 'icosahedron'
    | 'tetrahedron'
    | 'octahedron'
    | 'dodecahedron'
    | 'star'
    | 'crown';
  seedMantra: string;
  frequencyHz: string;
  description: string;
}

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface LayerVisibility {
  circles: boolean;
  metatron: boolean;
  platonics: boolean;
  chakras: boolean;
  chakraOverlay: boolean;
  kundalini: boolean;
  meridians: boolean;
  skeleton: boolean;
  organs: boolean;
  body: boolean;
  facialFeatures: boolean;
}

export type MovableFeatureId =
  | 'hair'
  | 'eyes'
  | 'nose'
  | 'upperTeeth'
  | 'lowerTeeth';

export interface FeatureOffset {
  x: number;
  y: number;
  z: number;
}

export type FeatureOffsetsMap = Record<MovableFeatureId, FeatureOffset>;

export const MOVABLE_FEATURES: Array<{ id: MovableFeatureId; label: string }> = [
  { id: 'hair', label: 'Hair' },
  { id: 'eyes', label: 'Eyes' },
  { id: 'nose', label: 'Nose' },
  { id: 'upperTeeth', label: 'Upper Teeth' },
  { id: 'lowerTeeth', label: 'Lower Teeth' },
];

export const GENESIS_STAGES: GenesisStage[] = [
  {
    id: 'monad',
    index: '01',
    label: 'Monad',
    title: '01. The Single Circle',
    subtitle: 'Bindu · Unmanifest Unity',
    description:
      'All sacred proportion begins with a single self-contained circle—the primal boundary around an undivided center point.',
    invariant: 'r = 1.000 · C = 2πr · 1 Center',
    progressValue: 0.03,
    range: [0, 0.11],
    cameraPos: [0, 2.15, 4.4],
    cameraTarget: [0, 2.05, 0],
  },
  {
    id: 'blossoming',
    index: '02',
    label: 'Blossoming',
    title: '02. Seed & Fruit of Life',
    subtitle: 'Vesica Piscis · 13-Circle Matrix',
    description:
      'The circle replicates radially by sixes—forming the Vesica Piscis and Seed of Life, then blossoming outward into the thirteen circles of the Fruit of Life.',
    invariant: '6-Fold Symmetry · 13 Circles · 60° Lattice',
    progressValue: 0.17,
    range: [0.11, 0.24],
    cameraPos: [0, 2.15, 5.2],
    cameraTarget: [0, 2.05, 0],
  },
  {
    id: 'metatron',
    index: '03',
    label: "Metatron's Cube",
    title: "03. Metatron's Cube",
    subtitle: '78 Harmonic Filaments · 2D to 3D Bridge',
    description:
      'Connecting the center of each of the thirteen circles produces seventy-eight vectors containing the orthographic projections of all five Platonic solids.',
    invariant: '13 Nodes · 78 Vectors · 5 Polyhedral Blueprints',
    progressValue: 0.30,
    range: [0.24, 0.37],
    cameraPos: [1.5, 2.35, 5.1],
    cameraTarget: [0, 2.05, 0],
  },
  {
    id: 'dodecahedron',
    index: '04',
    label: 'Dodecahedron',
    title: '04. Platonic Solids & Dodecahedron',
    subtitle: 'Dimensional Unfolding · Etheric Matrix',
    description:
      'The planar cube expands into Z-depth. The five Platonic solids unfold along the golden ratio, enclosed by the twelve-faced dodecahedron of Ether.',
    invariant: 'φ = 1.618 · 12 Pentagons · 20 Vertices · 30 Edges',
    progressValue: 0.44,
    range: [0.37, 0.51],
    cameraPos: [3.2, 2.55, 4.9],
    cameraTarget: [0, 1.98, 0],
  },
  {
    id: 'subtle-body',
    index: '05',
    label: 'Subtle Body',
    title: '05. Chakras, Kundalini & Meridians',
    subtitle: 'Sushumna Axis · Ida & Pingala · Pranic Circuitry',
    description:
      'Platonic solids align vertically along the central Sushumna spinal pillar to anchor the seven chakras, coiled Kundalini nadis, and meridian channels.',
    invariant: '7 Chakras · 3 Nadis · 12 Meridian Circuits',
    progressValue: 0.58,
    range: [0.51, 0.65],
    cameraPos: [2.4, 2.25, 4.8],
    cameraTarget: [0, 1.98, 0],
  },
  {
    id: 'translucent-form',
    index: '06',
    label: 'Translucent',
    title: '06. Translucent Geodesic Vessel',
    subtitle: 'Golden-Ratio Scaffold · See-Through Form',
    description:
      'From the Platonic lattice, a see-through geodesic human vessel emerges—revealing the chakras, rising Kundalini, and toroidal field within.',
    invariant: 'φ Proportion · Geodesic Mesh · Translucent Shell',
    progressValue: 0.72,
    range: [0.65, 0.78],
    cameraPos: [2.85, 2.2, 5.15],
    cameraTarget: [0, 1.92, 0],
  },
  {
    id: 'implosion-anatomy',
    index: '07',
    label: 'Implosion',
    title: '07. Toroidal Implosion & Internal Anatomy',
    subtitle: 'Dodecahedron Condenses · Skeleton & Organs Assemble',
    description:
      "The dodecahedron and Metatron's Cube pull inward into the body's toroidal core as the skeletal frame, spine, ribcage, and vital organs materialize inside.",
    invariant: 'Toroidal Pull · 24 Vertebrae · Axial & Appendicular Skeleton',
    progressValue: 0.84,
    range: [0.78, 0.90],
    cameraPos: [2.35, 2.35, 4.15],
    cameraTarget: [0, 2.05, 0],
  },
  {
    id: 'embodied-skin',
    index: '08',
    label: 'Living Form',
    title: '08. Opaque Skin & Articulated Features',
    subtitle: 'Defined Epidermis · Hair, Eyes, Nose & Teeth',
    description:
      'The translucent shell solidifies into opaque anatomical skin with sculpted musculature and independent facial meshes—hair, eyes, nose, and teeth.',
    invariant: 'Opaque Dermis · Movable Facial Meshes · Unified Subtle Field',
    progressValue: 1.0,
    range: [0.90, 1.01],
    cameraPos: [0.95, 3.12, 2.15],
    cameraTarget: [0, 3.05, 0.05],
  },
];

export const CHAKRAS: ChakraNode[] = [
  {
    id: 'muladhara',
    name: 'Root Chakra',
    sanskrit: 'Muladhara',
    location: 'Pelvic Floor · Base of Spine',
    y: 1.54,
    petals: 4,
    color: '#EF4444',
    hex: 0xef4444,
    element: 'Earth (Prithvi)',
    platonicSolid: 'Hexahedron (Cube)',
    solidType: 'cube',
    seedMantra: 'LAM',
    frequencyHz: '194.18 Hz',
    description:
      'Four-petaled grounding vortex anchored by the six-faced Cube, stabilizing skeletal structure and leg meridians.',
  },
  {
    id: 'svadhishthana',
    name: 'Sacral Chakra',
    sanskrit: 'Svadhishthana',
    location: 'Sacrum · Lower Abdomen',
    y: 1.79,
    petals: 6,
    color: '#F97316',
    hex: 0xf97316,
    element: 'Water (Apas)',
    platonicSolid: 'Icosahedron',
    solidType: 'icosahedron',
    seedMantra: 'VAM',
    frequencyHz: '210.42 Hz',
    description:
      'Six-petaled fluid matrix structured by the twenty-faced Icosahedron, governing generative vitality and wave motion.',
  },
  {
    id: 'manipura',
    name: 'Solar Plexus',
    sanskrit: 'Manipura',
    location: 'Navel · Epigastric Center',
    y: 2.08,
    petals: 10,
    color: '#EAB308',
    hex: 0xeab308,
    element: 'Fire (Agni)',
    platonicSolid: 'Tetrahedron',
    solidType: 'tetrahedron',
    seedMantra: 'RAM',
    frequencyHz: '126.22 Hz',
    description:
      'Ten-petaled metabolic furnace governed by the sharp four-faced Tetrahedron, radiating pranic heat across the torso.',
  },
  {
    id: 'anahata',
    name: 'Heart Chakra',
    sanskrit: 'Anahata',
    location: 'Cardiac Plexus · Sternum',
    y: 2.42,
    petals: 12,
    color: '#10B981',
    hex: 0x10b981,
    element: 'Air (Vayu)',
    platonicSolid: 'Octahedron',
    solidType: 'octahedron',
    seedMantra: 'YAM',
    frequencyHz: '136.10 Hz',
    description:
      'Twelve-petaled bridge between lower matter and upper spirit, balanced by the dual-pyramid Octahedron and feeding the arm meridians.',
  },
  {
    id: 'vishuddha',
    name: 'Throat Chakra',
    sanskrit: 'Vishuddha',
    location: 'Cervical Plexus · Larynx',
    y: 2.79,
    petals: 16,
    color: '#0EA5E9',
    hex: 0x0ea5e9,
    element: 'Ether (Akasha)',
    platonicSolid: 'Dodecahedron',
    solidType: 'dodecahedron',
    seedMantra: 'HAM',
    frequencyHz: '141.27 Hz',
    description:
      'Sixteen-petaled resonant chamber attuned to the twelve-faced Dodecahedron, translating geometry into vibrational expression.',
  },
  {
    id: 'ajna',
    name: 'Third Eye',
    sanskrit: 'Ajna',
    location: 'Pineal / Brow Center',
    y: 3.12,
    petals: 2,
    color: '#818CF8',
    hex: 0x818cf8,
    element: 'Light (Manas)',
    platonicSolid: 'Dodeca–Icosa Dual',
    solidType: 'star',
    seedMantra: 'OM',
    frequencyHz: '221.23 Hz',
    description:
      'Two-petaled command nexus where Ida and Pingala converge back into the central Sushumna axis.',
  },
  {
    id: 'sahasrara',
    name: 'Crown Chakra',
    sanskrit: 'Sahasrara',
    location: 'Cranial Vertex · Fontanelle',
    y: 3.45,
    petals: 32,
    color: '#C084FC',
    hex: 0xc084fc,
    element: 'Consciousness (Chit)',
    platonicSolid: 'Great Dodecahedral Field',
    solidType: 'crown',
    seedMantra: 'AUM',
    frequencyHz: '172.06 Hz',
    description:
      'Thousand-petaled crown aperture opening into the overarching Dodecahedral torus that encloses the subtle and physical body.',
  },
];

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'three-quarter',
    label: 'Full Figure',
    position: [2.85, 2.2, 5.15],
    target: [0, 1.92, 0],
  },
  {
    id: 'face-closeup',
    label: 'Head & Face',
    position: [0.55, 3.24, 1.15],
    target: [0, 3.22, 0.04],
  },
  {
    id: 'front',
    label: 'Front Axis',
    position: [0, 2.05, 5.45],
    target: [0, 1.92, 0],
  },
  {
    id: 'spine',
    label: 'Kundalini Spine',
    position: [1.65, 2.38, 2.35],
    target: [0, 2.25, 0],
  },
  {
    id: 'top',
    label: 'Top Mandala',
    position: [0.01, 6.2, 0.95],
    target: [0, 1.92, 0],
  },
];

export function getStageForProgress(progress: number): GenesisStage {
  for (let i = GENESIS_STAGES.length - 1; i >= 0; i--) {
    if (progress >= GENESIS_STAGES[i].range[0]) {
      return GENESIS_STAGES[i];
    }
  }
  return GENESIS_STAGES[0];
}
