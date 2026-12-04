import * as THREE from 'three';
import { MovableFeatureId } from '../data/sacredData';
import { SacredMaterialKit } from './materials';

export interface SkeletonSystem {
  group: THREE.Group;
  jawBoneGroup: THREE.Group;
  dispose: () => void;
}

export interface OrgansSystem {
  group: THREE.Group;
  heartGroup: THREE.Group;
  dispose: () => void;
}

export interface FacialFeaturesSystem {
  group: THREE.Group;
  hairGroup: THREE.Group;
  eyesGroup: THREE.Group;
  leftEyePivot: THREE.Group;
  rightEyePivot: THREE.Group;
  noseGroup: THREE.Group;
  upperTeethGroup: THREE.Group;
  lowerTeethGroup: THREE.Group;
  lowerJawPivot: THREE.Group;
  featureBases: Record<MovableFeatureId, THREE.Vector3>;
  hitMeshes: THREE.Mesh[];
  dispose: () => void;
}

function addBoneStrut(
  parent: THREE.Group,
  a: THREE.Vector3,
  b: THREE.Vector3,
  rTop: number,
  rBot: number,
  mat: THREE.Material,
  disposables: THREE.BufferGeometry[],
) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 1e-4) return;
  const geo = new THREE.CylinderGeometry(rTop, rBot, len, 10);
  disposables.push(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.normalize(),
  );
  mesh.renderOrder = 1;
  parent.add(mesh);
}

export function buildSkeletonSystem(matKit: SacredMaterialKit): SkeletonSystem {
  const group = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];
  const boneMat = matKit.boneIvory;

  // 1) Cranium & Mandible Bone
  const skullPts = [
    new THREE.Vector2(0.005, 3.07),
    new THREE.Vector2(0.088, 3.12),
    new THREE.Vector2(0.118, 3.22),
    new THREE.Vector2(0.132, 3.33),
    new THREE.Vector2(0.122, 3.44),
    new THREE.Vector2(0.075, 3.50),
    new THREE.Vector2(0.005, 3.52),
  ];
  const skullGeo = new THREE.LatheGeometry(skullPts, 18);
  disposables.push(skullGeo);
  const skull = new THREE.Mesh(skullGeo, boneMat);
  skull.position.set(0, 0, 0.015);
  skull.scale.set(0.9, 1, 1.05);
  group.add(skull);

  // Orbital rings (eye sockets)
  const orbitGeo = new THREE.TorusGeometry(0.025, 0.006, 8, 18);
  disposables.push(orbitGeo);
  [-1, 1].forEach((side) => {
    const orb = new THREE.Mesh(orbitGeo, boneMat);
    orb.position.set(side * 0.048, 3.28, 0.128);
    group.add(orb);
  });

  // Bone Mandible (hinged at TMJ)
  const jawBoneGroup = new THREE.Group();
  jawBoneGroup.position.set(0, 3.20, 0.02);
  const jawCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.082, -0.01, -0.01),
    new THREE.Vector3(-0.072, -0.11, 0.05),
    new THREE.Vector3(0, -0.15, 0.115),
    new THREE.Vector3(0.072, -0.11, 0.05),
    new THREE.Vector3(0.082, -0.01, -0.01),
  ]);
  const jawGeo = new THREE.TubeGeometry(jawCurve, 24, 0.014, 8, false);
  disposables.push(jawGeo);
  jawBoneGroup.add(new THREE.Mesh(jawGeo, boneMat));
  group.add(jawBoneGroup);

  // 2) Vertebral Column (22 articulated vertebrae along spinal S-curve)
  const vertGeo = new THREE.CylinderGeometry(0.032, 0.035, 0.036, 12);
  const spinousGeo = new THREE.BoxGeometry(0.014, 0.022, 0.048);
  disposables.push(vertGeo, spinousGeo);
  const vertCount = 22;
  const vertInst = new THREE.InstancedMesh(vertGeo, boneMat, vertCount);
  const spinInst = new THREE.InstancedMesh(spinousGeo, boneMat, vertCount);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < vertCount; i++) {
    const u = i / (vertCount - 1);
    const y = THREE.MathUtils.lerp(1.56, 3.04, u);
    // Subtle anatomical lumbar/thoracic/cervical S-curve
    const zCurve = Math.sin(u * Math.PI * 2.0) * 0.028 - 0.035;
    const s = THREE.MathUtils.lerp(1.18, 0.68, u);
    dummy.position.set(0, y, zCurve);
    dummy.scale.set(s, 1, s);
    dummy.rotation.set(Math.cos(u * Math.PI * 2) * 0.08, 0, 0);
    dummy.updateMatrix();
    vertInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(0, y - 0.005, zCurve - 0.035 * s);
    dummy.scale.set(s, 1, s);
    dummy.updateMatrix();
    spinInst.setMatrixAt(i, dummy.matrix);
  }
  vertInst.instanceMatrix.needsUpdate = true;
  spinInst.instanceMatrix.needsUpdate = true;
  group.add(vertInst, spinInst);

  // 3) Sternum & 8 Pairs of Curved Ribs
  const sternumGeo = new THREE.BoxGeometry(0.038, 0.34, 0.018);
  disposables.push(sternumGeo);
  const sternum = new THREE.Mesh(sternumGeo, boneMat);
  sternum.position.set(0, 2.40, 0.132);
  sternum.rotation.x = 0.08;
  group.add(sternum);

  for (let r = 0; r < 8; r++) {
    const t = r / 7;
    const ySpine = THREE.MathUtils.lerp(2.60, 2.12, t);
    const yFront = ySpine - 0.06;
    const w = 0.145 + Math.sin(t * Math.PI * 0.85) * 0.095;
    const d = 0.125 + Math.sin(t * Math.PI * 0.8) * 0.03;

    [-1, 1].forEach((side) => {
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.025, ySpine, -0.05),
        new THREE.Vector3(side * w * 0.78, ySpine - 0.015, -0.02),
        new THREE.Vector3(side * w, (ySpine + yFront) * 0.5, 0.055),
        new THREE.Vector3(side * w * 0.55, yFront, d),
        new THREE.Vector3(side * 0.022, yFront + 0.01, 0.13),
      ]);
      const ribGeo = new THREE.TubeGeometry(ribCurve, 22, 0.0105, 7, false);
      disposables.push(ribGeo);
      group.add(new THREE.Mesh(ribGeo, boneMat));
    });
  }

  // 4) Clavicles & Pelvic Iliac Wings
  [-1, 1].forEach((side) => {
    const clavCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.025, 2.58, 0.115),
      new THREE.Vector3(side * 0.18, 2.63, 0.08),
      new THREE.Vector3(side * 0.35, 2.63, 0.0),
    ]);
    const clavGeo = new THREE.TubeGeometry(clavCurve, 14, 0.012, 7, false);
    disposables.push(clavGeo);
    group.add(new THREE.Mesh(clavGeo, boneMat));

    // Iliac Pelvic Wing
    const pelvisWingGeo = new THREE.TorusGeometry(0.105, 0.022, 8, 18, Math.PI * 1.15);
    disposables.push(pelvisWingGeo);
    const wing = new THREE.Mesh(pelvisWingGeo, boneMat);
    wing.position.set(side * 0.105, 1.59, 0.01);
    wing.rotation.set(Math.PI * 0.35, side * 0.45, side * -0.35);
    group.add(wing);
  });

  // Sacrum triangle
  const sacrumGeo = new THREE.ConeGeometry(0.068, 0.14, 5);
  disposables.push(sacrumGeo);
  const sacrum = new THREE.Mesh(sacrumGeo, boneMat);
  sacrum.position.set(0, 1.53, -0.035);
  sacrum.rotation.x = Math.PI;
  sacrum.scale.set(1.1, 1, 0.55);
  group.add(sacrum);

  // 5) Limb Long Bones & Joints
  const jointBallGeo = new THREE.SphereGeometry(0.036, 10, 10);
  disposables.push(jointBallGeo);

  [-1, 1].forEach((side) => {
    const sh = new THREE.Vector3(side * 0.36, 2.63, 0);
    const el = new THREE.Vector3(side * 0.505, 2.18, 0.02);
    const wr = new THREE.Vector3(side * 0.625, 1.79, 0.08);
    const fingerTip = new THREE.Vector3(side * 0.68, 1.58, 0.11);

    const hp = new THREE.Vector3(side * 0.165, 1.54, 0);
    const kn = new THREE.Vector3(side * 0.20, 0.86, 0.01);
    const an = new THREE.Vector3(side * 0.22, 0.11, 0.03);
    const toe = new THREE.Vector3(side * 0.23, 0.045, 0.17);

    // Humerus
    addBoneStrut(group, sh, el, 0.028, 0.024, boneMat, disposables);
    // Radius & Ulna pair
    addBoneStrut(
      group,
      el.clone().add(new THREE.Vector3(side * 0.012, 0, 0)),
      wr.clone().add(new THREE.Vector3(side * 0.012, 0, 0)),
      0.017,
      0.014,
      boneMat,
      disposables,
    );
    addBoneStrut(
      group,
      el.clone().add(new THREE.Vector3(side * -0.012, 0, 0.008)),
      wr.clone().add(new THREE.Vector3(side * -0.012, 0, 0.008)),
      0.015,
      0.012,
      boneMat,
      disposables,
    );
    // Hand metacarpals
    addBoneStrut(group, wr, fingerTip, 0.018, 0.01, boneMat, disposables);

    // Femur neck + shaft
    addBoneStrut(
      group,
      new THREE.Vector3(side * 0.11, 1.56, 0),
      hp,
      0.026,
      0.026,
      boneMat,
      disposables,
    );
    addBoneStrut(group, hp, kn, 0.036, 0.03, boneMat, disposables);

    // Tibia & Fibula
    addBoneStrut(group, kn, an, 0.03, 0.023, boneMat, disposables);
    addBoneStrut(
      group,
      kn.clone().add(new THREE.Vector3(side * 0.022, -0.04, -0.01)),
      an.clone().add(new THREE.Vector3(side * 0.02, 0, -0.01)),
      0.012,
      0.01,
      boneMat,
      disposables,
    );

    // Foot tarsals/metatarsals
    addBoneStrut(group, an, toe, 0.024, 0.016, boneMat, disposables);

    [sh, el, wr, hp, kn, an].forEach((pt) => {
      const b = new THREE.Mesh(jointBallGeo, boneMat);
      b.position.copy(pt);
      group.add(b);
    });
  });

  return {
    group,
    jawBoneGroup,
    dispose: () => {
      disposables.forEach((g) => g.dispose());
    },
  };
}

export function buildInternalOrgansSystem(matKit: SacredMaterialKit): OrgansSystem {
  const group = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];

  // 1) Anatomical Heart (near Anahata, slightly left)
  const heartGroup = new THREE.Group();
  heartGroup.position.set(-0.035, 2.38, 0.055);
  const heartGeo = new THREE.SphereGeometry(0.068, 16, 16);
  heartGeo.scale(0.85, 1.15, 0.78);
  disposables.push(heartGeo);
  const heartMesh = new THREE.Mesh(heartGeo, matKit.organHeart);
  heartMesh.rotation.z = 0.25;
  heartGroup.add(heartMesh);

  const aortaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.01, 0.04, 0),
    new THREE.Vector3(0.02, 0.11, 0.01),
    new THREE.Vector3(0.04, 0.12, -0.03),
    new THREE.Vector3(0.03, 0.02, -0.05),
  ]);
  const aortaGeo = new THREE.TubeGeometry(aortaCurve, 16, 0.014, 8, false);
  disposables.push(aortaGeo);
  heartGroup.add(new THREE.Mesh(aortaGeo, matKit.organHeart));
  group.add(heartGroup);

  // 2) Twin Lung Lobes
  const lungGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, -0.14),
      new THREE.Vector2(0.088, -0.11),
      new THREE.Vector2(0.082, 0.02),
      new THREE.Vector2(0.045, 0.14),
      new THREE.Vector2(0.008, 0.18),
    ],
    14,
  );
  disposables.push(lungGeo);
  [-1, 1].forEach((side) => {
    const lung = new THREE.Mesh(lungGeo, matKit.organLung);
    lung.position.set(side * 0.105, 2.41, 0.015);
    lung.scale.set(0.95, 1, 0.85);
    lung.rotation.z = side * -0.1;
    group.add(lung);
  });

  // 3) Cerebral Hemispheres inside Cranium
  const brainGeo = new THREE.SphereGeometry(0.095, 16, 14);
  brainGeo.scale(0.54, 0.88, 1.15);
  disposables.push(brainGeo);
  [-1, 1].forEach((side) => {
    const hemi = new THREE.Mesh(brainGeo, matKit.organBrain);
    hemi.position.set(side * 0.046, 3.31, 0.01);
    group.add(hemi);
  });

  return {
    group,
    heartGroup,
    dispose: () => {
      disposables.forEach((g) => g.dispose());
    },
  };
}

export function buildFacialFeaturesSystem(
  matKit: SacredMaterialKit,
): FacialFeaturesSystem {
  const group = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];
  const hitMats: THREE.Material[] = [];
  const hitMeshes: THREE.Mesh[] = [];

  const registerMovableHit = (
    parent: THREE.Object3D,
    featureId: MovableFeatureId,
    radius: number,
    localPos: [number, number, number] = [0, 0, 0],
  ) => {
    const hGeo = new THREE.SphereGeometry(radius, 10, 10);
    const hMat = new THREE.MeshBasicMaterial({ visible: false });
    disposables.push(hGeo);
    hitMats.push(hMat);
    const hm = new THREE.Mesh(hGeo, hMat);
    hm.position.set(...localPos);
    hm.layers.set(1);
    hm.userData.featureId = featureId;
    parent.add(hm);
    hitMeshes.push(hm);
  };

  // 1) Hair Group (layered cap + sculpted swept crown locks + back nape strands)
  const hairBase = new THREE.Vector3(0, 3.31, 0.01);
  const hairGroup = new THREE.Group();
  hairGroup.name = 'hair';
  hairGroup.position.copy(hairBase);

  const hairCapGeo = new THREE.SphereGeometry(
    0.156,
    24,
    18,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.62,
  );
  hairCapGeo.scale(0.95, 1.06, 1.12);
  disposables.push(hairCapGeo);
  const hairCap = new THREE.Mesh(hairCapGeo, matKit.hairMat);
  hairCap.position.set(0, 0.04, 0.0);
  hairCap.rotation.x = -0.22;
  hairGroup.add(hairCap);

  // Sculpted flowing side & crown locks
  for (let i = -3; i <= 3; i++) {
    const xOff = i * 0.036;
    const zCurve = 0.12 - Math.abs(i) * 0.02;
    const strandCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xOff * 0.5, 0.21, 0.04),
      new THREE.Vector3(xOff * 0.9, 0.16, zCurve),
      new THREE.Vector3(xOff * 1.12, 0.02, zCurve - 0.08),
      new THREE.Vector3(xOff * 1.05, -0.14, -0.12 + Math.abs(i) * 0.015),
    ]);
    const strandGeo = new THREE.TubeGeometry(strandCurve, 18, 0.024, 8, false);
    disposables.push(strandGeo);
    hairGroup.add(new THREE.Mesh(strandGeo, matKit.hairMat));
  }
  registerMovableHit(hairGroup, 'hair', 0.18, [0, 0.1, 0]);
  group.add(hairGroup);

  // 2) Eyes Group (Left & Right Articulated Eye Sockets + Eyeballs)
  const eyesBase = new THREE.Vector3(0, 3.275, 0.148);
  const eyesGroup = new THREE.Group();
  eyesGroup.name = 'eyes';
  eyesGroup.position.copy(eyesBase);

  const scleraGeo = new THREE.SphereGeometry(0.02, 16, 14);
  const irisGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.004, 16);
  irisGeo.rotateX(Math.PI / 2);
  const pupilGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.005, 14);
  pupilGeo.rotateX(Math.PI / 2);
  const lidGeo = new THREE.TorusGeometry(0.021, 0.0032, 6, 16, Math.PI);
  disposables.push(scleraGeo, irisGeo, pupilGeo, lidGeo);

  const createEyeUnit = (xPos: number, name: string) => {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(xPos, 0, 0);

    const sclera = new THREE.Mesh(scleraGeo, matKit.eyeSclera);
    const iris = new THREE.Mesh(irisGeo, matKit.eyeIris);
    iris.position.z = 0.0175;
    const pupil = new THREE.Mesh(pupilGeo, matKit.eyePupil);
    pupil.position.z = 0.0185;
    pivot.add(sclera, iris, pupil);

    // Subtle upper eyelid arc anchored outside pivot rotation
    const lid = new THREE.Mesh(lidGeo, matKit.bodyAlabaster);
    lid.position.set(xPos, 0.003, 0.002);
    eyesGroup.add(lid);

    return pivot;
  };

  const leftEyePivot = createEyeUnit(-0.048, 'leftEye');
  const rightEyePivot = createEyeUnit(0.048, 'rightEye');
  eyesGroup.add(leftEyePivot, rightEyePivot);
  registerMovableHit(eyesGroup, 'eyes', 0.075, [0, 0, 0.01]);
  group.add(eyesGroup);

  // 3) Nose Group (Sculpted bridge, tip & nostrils)
  const noseBase = new THREE.Vector3(0, 3.225, 0.156);
  const noseGroup = new THREE.Group();
  noseGroup.name = 'nose';
  noseGroup.position.copy(noseBase);

  const noseShape = new THREE.Shape();
  noseShape.moveTo(0, 0.055);
  noseShape.lineTo(0.024, -0.018);
  noseShape.lineTo(-0.004, -0.022);
  noseShape.closePath();

  const noseBridgeGeo = new THREE.ExtrudeGeometry(noseShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 3,
  });
  noseBridgeGeo.translate(0, 0, -0.011);
  noseBridgeGeo.rotateY(-Math.PI / 2);
  disposables.push(noseBridgeGeo);

  const noseBridge = new THREE.Mesh(noseBridgeGeo, matKit.bodyAlabaster);
  const noseTipGeo = new THREE.SphereGeometry(0.013, 12, 10);
  const nostrilGeo = new THREE.SphereGeometry(0.009, 10, 8);
  disposables.push(noseTipGeo, nostrilGeo);

  const noseTip = new THREE.Mesh(noseTipGeo, matKit.bodyAlabaster);
  noseTip.position.set(0, -0.014, 0.018);
  const lNostril = new THREE.Mesh(nostrilGeo, matKit.bodyAlabaster);
  lNostril.position.set(-0.012, -0.018, 0.009);
  const rNostril = new THREE.Mesh(nostrilGeo, matKit.bodyAlabaster);
  rNostril.position.set(0.012, -0.018, 0.009);

  noseGroup.add(noseBridge, noseTip, lNostril, rNostril);
  registerMovableHit(noseGroup, 'nose', 0.045, [0, 0.005, 0.01]);
  group.add(noseGroup);

  // 4) Upper & Lower Teeth + Hinged Articulated Jaw
  const toothGeo = new THREE.BoxGeometry(0.009, 0.013, 0.007);
  disposables.push(toothGeo);

  const buildDentalArch = (targetGroup: THREE.Group) => {
    const count = 8;
    for (let i = 0; i < count; i++) {
      const angle = THREE.MathUtils.lerp(-0.95, 0.95, i / (count - 1));
      const rx = 0.044;
      const rz = 0.036;
      const tooth = new THREE.Mesh(toothGeo, matKit.toothEnamel);
      tooth.position.set(
        Math.sin(angle) * rx,
        0,
        Math.cos(angle) * rz - rz,
      );
      tooth.rotation.y = angle;
      targetGroup.add(tooth);
    }
  };

  const upperTeethBase = new THREE.Vector3(0, 3.156, 0.145);
  const upperTeethGroup = new THREE.Group();
  upperTeethGroup.name = 'upperTeeth';
  upperTeethGroup.position.copy(upperTeethBase);
  buildDentalArch(upperTeethGroup);
  registerMovableHit(upperTeethGroup, 'upperTeeth', 0.05, [0, 0, -0.01]);
  group.add(upperTeethGroup);

  // Upper Lip Ridge & Oral Cavity Backdrop
  const lipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.034, 3.160, 0.142),
    new THREE.Vector3(-0.012, 3.166, 0.153),
    new THREE.Vector3(0, 3.163, 0.155),
    new THREE.Vector3(0.012, 3.166, 0.153),
    new THREE.Vector3(0.034, 3.160, 0.142),
  ]);
  const upperLipGeo = new THREE.TubeGeometry(lipCurve, 16, 0.0055, 8, false);
  const oralCavGeo = new THREE.SphereGeometry(0.042, 12, 10);
  oralCavGeo.scale(1.1, 0.75, 1.1);
  disposables.push(upperLipGeo, oralCavGeo);
  group.add(new THREE.Mesh(upperLipGeo, matKit.lipMat));
  const oralCavity = new THREE.Mesh(oralCavGeo, matKit.oralInterior);
  oralCavity.position.set(0, 3.150, 0.114);
  group.add(oralCavity);

  // Articulated Lower Jaw Pivot at TMJ (0, 3.20, 0.02)
  const lowerJawPivot = new THREE.Group();
  lowerJawPivot.position.set(0, 3.20, 0.02);

  // Lower Chin / Jaw Skin Shell (positioned relative to TMJ pivot)
  const chinLathe = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.005, -0.225), // Base of chin/neck junction
      new THREE.Vector2(0.072, -0.195), // Chin prominence
      new THREE.Vector2(0.095, -0.13),  // Jawline
      new THREE.Vector2(0.104, -0.055), // Below lower lip
      new THREE.Vector2(0.01, -0.055),
    ],
    18,
  );
  disposables.push(chinLathe);
  const chinMesh = new THREE.Mesh(chinLathe, matKit.bodyAlabaster);
  chinMesh.position.set(0, 0, 0.005);
  chinMesh.scale.set(0.92, 1, 1.06);
  lowerJawPivot.add(chinMesh);

  // Lower Lip Ridge
  const lowLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.032, -0.053, 0.123),
    new THREE.Vector3(0, -0.058, 0.133),
    new THREE.Vector3(0.032, -0.053, 0.123),
  ]);
  const lowLipGeo = new THREE.TubeGeometry(lowLipCurve, 14, 0.0058, 8, false);
  disposables.push(lowLipGeo);
  lowerJawPivot.add(new THREE.Mesh(lowLipGeo, matKit.lipMat));

  // Lower Teeth Group (child of lowerJawPivot, also movable independently)
  const lowerTeethBase = new THREE.Vector3(0, -0.060, 0.123);
  const lowerTeethGroup = new THREE.Group();
  lowerTeethGroup.name = 'lowerTeeth';
  lowerTeethGroup.position.copy(lowerTeethBase);
  buildDentalArch(lowerTeethGroup);
  registerMovableHit(lowerTeethGroup, 'lowerTeeth', 0.05, [0, 0, -0.01]);
  lowerJawPivot.add(lowerTeethGroup);

  group.add(lowerJawPivot);

  return {
    group,
    hairGroup,
    eyesGroup,
    leftEyePivot,
    rightEyePivot,
    noseGroup,
    upperTeethGroup,
    lowerTeethGroup,
    lowerJawPivot,
    featureBases: {
      hair: hairBase,
      eyes: eyesBase,
      nose: noseBase,
      upperTeeth: upperTeethBase,
      lowerTeeth: lowerTeethBase,
    },
    hitMeshes,
    dispose: () => {
      disposables.forEach((g) => g.dispose());
      hitMats.forEach((m) => m.dispose());
    },
  };
}
