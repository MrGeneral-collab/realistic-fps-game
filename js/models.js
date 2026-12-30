import * as THREE from 'three';
import { getTexture } from './textures.js';

function mat(color, roughness = 0.5, metalness = 0.4, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    envMapIntensity: 1.25,
    ...extra,
  });
}

function addBox(parent, w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = false;
  parent.add(m);
  return m;
}

function addCollimatorSight(group, metalMat, y = 0.068, z = -0.1, dotColor = 0xff2a2a) {
  // Base mount
  addBox(group, 0.044, 0.016, 0.095, metalMat, 0, y - 0.008, z);
  // Protective hood frame
  addBox(group, 0.007, 0.042, 0.065, metalMat, -0.022, y + 0.018, z);
  addBox(group, 0.007, 0.042, 0.065, metalMat, 0.022, y + 0.018, z);
  addBox(group, 0.051, 0.007, 0.065, metalMat, 0, y + 0.039, z);
  // Tinted lens glass
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.036, 0.034),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  glass.position.set(0, y + 0.018, z - 0.012);
  group.add(glass);
  // Glowing red dot reticle (bloom-ready)
  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.0042, 8, 8),
    new THREE.MeshBasicMaterial({
      color: dotColor,
      toneMapped: false,
    })
  );
  dot.position.set(0, y + 0.018, z - 0.014);
  group.add(dot);
  return dot;
}

/**
 * First-person viewmodel weapons.
 * Returns { group, muzzleLocal, adsOffset, baseOffset, flash }
 */
export function createWeaponViewModel(weaponId) {
  const group = new THREE.Group();
  const darkMetal = mat(0x28303b, 0.34, 0.86);
  const gunMetal = mat(0x4b5768, 0.36, 0.82);
  const brushedSteel = mat(0x7c8999, 0.28, 0.92);
  const polymer = mat(0x2c323b, 0.78, 0.18);
  const glove = mat(0x3a404a, 0.86, 0.1);
  const sleeve = mat(0x233148, 0.9, 0.06);

  let muzzleLocal = new THREE.Vector3(0, 0.04, -0.72);
  let baseOffset = new THREE.Vector3(0.24, -0.22, -0.44);
  let adsOffset = new THREE.Vector3(0, -0.145, -0.34);

  // Subtle right hand/forearm holding grip
  const arm = addBox(group, 0.088, 0.088, 0.29, sleeve, 0.072, -0.16, 0.12);
  arm.rotation.x = 0.25;
  addBox(group, 0.074, 0.068, 0.105, glove, 0.0, -0.09, -0.02);

  if (weaponId === 'm4') {
    // Upper & lower receiver
    addBox(group, 0.068, 0.095, 0.42, darkMetal, 0, 0, -0.12);
    addBox(group, 0.072, 0.018, 0.18, brushedSteel, 0.012, 0.018, -0.1); // bolt carrier accent
    // Picatinny rail teeth
    for (let i = 0; i < 8; i++) {
      addBox(group, 0.044, 0.008, 0.022, gunMetal, 0, 0.052, -0.24 - i * 0.036);
    }
    // Quad handguard & ventilated barrel
    addBox(group, 0.058, 0.068, 0.27, gunMetal, 0, 0.005, -0.42);
    addBox(group, 0.024, 0.024, 0.25, brushedSteel, 0, 0.01, -0.64);
    addBox(group, 0.032, 0.032, 0.065, darkMetal, 0, 0.01, -0.77); // flash hider
    // Foregrip
    addBox(group, 0.032, 0.085, 0.034, polymer, 0, -0.065, -0.38).rotation.x = 0.12;
    // Magazine + stock + rear sight + collimator red dot
    addBox(group, 0.038, 0.145, 0.072, polymer, 0, -0.105, -0.14).rotation.x = 0.18;
    addBox(group, 0.052, 0.092, 0.18, polymer, 0, -0.02, 0.16);
    addBox(group, 0.022, 0.045, 0.016, gunMetal, 0, 0.04, -0.53); // front post
    addCollimatorSight(group, darkMetal, 0.064, -0.09, 0xff2a2a);
    muzzleLocal = new THREE.Vector3(0, 0.01, -0.82);
    adsOffset = new THREE.Vector3(0, -0.082, -0.32);
  } else if (weaponId === 'tactical') {
    const tan = mat(0x7c7462, 0.58, 0.34);
    addBox(group, 0.074, 0.105, 0.46, tan, 0, 0, -0.12);
    addBox(group, 0.064, 0.072, 0.28, darkMetal, 0, 0.01, -0.44);
    const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 12), darkMetal);
    sup.rotation.x = Math.PI / 2;
    sup.position.set(0, 0.012, -0.69);
    group.add(sup);
    addBox(group, 0.04, 0.15, 0.068, polymer, 0, -0.1, -0.08).rotation.x = 0.14;
    addCollimatorSight(group, darkMetal, 0.068, -0.11, 0x22c55e);
    // Green tactical laser module + glowing emitter
    addBox(group, 0.026, 0.026, 0.09, darkMetal, 0.046, 0.02, -0.37);
    addBox(group, 0.01, 0.01, 0.018, new THREE.MeshBasicMaterial({ color: 0x4ade80, toneMapped: false }), 0.046, 0.02, -0.42);
    muzzleLocal = new THREE.Vector3(0, 0.012, -0.84);
    adsOffset = new THREE.Vector3(0, -0.086, -0.31);
  } else if (weaponId === 'shotgun') {
    const heavy = mat(0x3a424e, 0.38, 0.8);
    addBox(group, 0.086, 0.112, 0.46, heavy, 0, 0, -0.12);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.49, 12), brushedSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.025, -0.48);
    group.add(barrel);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.42, 10), gunMetal);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, -0.022, -0.44);
    group.add(tube);
    addBox(group, 0.07, 0.068, 0.18, mat(0x9a3412, 0.65, 0.18), 0, -0.026, -0.36);
    for (let i = 0; i < 4; i++) {
      addBox(group, 0.014, 0.036, 0.016, mat(0xef4444, 0.36, 0.35), -0.05, 0.005, -0.06 - i * 0.026);
    }
    addBox(group, 0.058, 0.1, 0.2, polymer, 0, -0.02, 0.16);
    addCollimatorSight(group, darkMetal, 0.068, -0.08, 0xff2a2a);
    muzzleLocal = new THREE.Vector3(0, 0.025, -0.76);
    adsOffset = new THREE.Vector3(0, -0.084, -0.34);
  } else if (weaponId === 'plasma') {
    const chassis = mat(0x283548, 0.28, 0.9);
    const glow = new THREE.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false });
    addBox(group, 0.078, 0.108, 0.5, chassis, 0, 0, -0.12);
    addBox(group, 0.022, 0.038, 0.58, brushedSteel, -0.026, 0.012, -0.52);
    addBox(group, 0.022, 0.038, 0.58, brushedSteel, 0.026, 0.012, -0.52);
    addBox(group, 0.018, 0.022, 0.52, glow, 0, 0.012, -0.49);
    for (let i = 0; i < 3; i++) {
      addBox(group, 0.086, 0.062, 0.026, glow, 0, 0.012, -0.34 - i * 0.14);
    }
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.24, 12), darkMetal);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.086, -0.12);
    group.add(scope);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), glow);
    lens.position.set(0, 0.086, 0.001);
    group.add(lens);
    muzzleLocal = new THREE.Vector3(0, 0.012, -0.85);
    adsOffset = new THREE.Vector3(0, -0.09, -0.36);
  } else if (weaponId === 'smg') {
    addBox(group, 0.064, 0.092, 0.34, darkMetal, 0, 0, -0.1);
    addBox(group, 0.056, 0.036, 0.16, brushedSteel, 0, 0.018, -0.18);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 10), gunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.015, -0.33);
    group.add(barrel);
    addBox(group, 0.034, 0.16, 0.054, polymer, 0, -0.1, -0.13).rotation.x = 0.22;
    addCollimatorSight(group, darkMetal, 0.058, -0.09, 0xff2a2a);
    muzzleLocal = new THREE.Vector3(0, 0.015, -0.45);
    adsOffset = new THREE.Vector3(0, -0.076, -0.3);
  } else {
    // pistol P226
    addBox(group, 0.048, 0.068, 0.25, brushedSteel, 0, 0.02, -0.1); // slide
    addBox(group, 0.044, 0.048, 0.21, darkMetal, 0, -0.02, -0.09); // frame
    addBox(group, 0.016, 0.016, 0.06, darkMetal, 0, 0.018, -0.23); // barrel tip
    addBox(group, 0.038, 0.11, 0.06, polymer, 0, -0.08, -0.01).rotation.x = 0.18;
    // Glowing tritium night sights
    const dotMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, toneMapped: false });
    addBox(group, 0.008, 0.008, 0.012, dotMat, -0.014, 0.058, -0.01);
    addBox(group, 0.008, 0.008, 0.012, dotMat, 0.014, 0.058, -0.01);
    addBox(group, 0.01, 0.01, 0.012, new THREE.MeshBasicMaterial({ color: 0xff2a2a, toneMapped: false }), 0, 0.058, -0.21);
    muzzleLocal = new THREE.Vector3(0, 0.028, -0.25);
    baseOffset = new THREE.Vector3(0.22, -0.21, -0.36);
    adsOffset = new THREE.Vector3(0, -0.06, -0.3);
  }

  // Muzzle flash sprite
  const flashMat = new THREE.SpriteMaterial({
    map: getTexture('muzzle_flash'),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const flash = new THREE.Sprite(flashMat);
  flash.position.copy(muzzleLocal);
  flash.scale.set(0.32, 0.32, 1);
  group.add(flash);

  group.position.copy(baseOffset);
  return { group, muzzleLocal, baseOffset, adsOffset, flash };
}

/**
 * Create enemy 3D model with hitbox tagging via mesh.userData.
 */
export function createEnemyModel(type, enemyRef) {
  const root = new THREE.Group();
  let hpBarFill = null;
  let coreMesh = null;
  let leftLeg = null;
  let rightLeg = null;
  let leftArm = null;
  let rightArm = null;

  const tagHitbox = (mesh, zone = 'body', mult = 1.0) => {
    mesh.userData.enemy = enemyRef;
    mesh.userData.hitZone = zone;
    mesh.userData.damageMult = mult;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  };

  if (type === 'drone') {
    const bodyMat = mat(0x1f2937, 0.35, 0.8);
    const eyeMat = mat(0x38bdf8, 0.1, 0.2, { emissive: 0x0ea5e9, emissiveIntensity: 2.2 });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), bodyMat);
    core.scale.set(1.2, 0.68, 1.2);
    core.position.y = 2.4;
    tagHitbox(core, 'body', 1.0);
    root.add(core);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), eyeMat);
    eye.position.set(0, 2.38, 0.42);
    tagHitbox(eye, 'core', 1.8);
    root.add(eye);
    coreMesh = eye;

    const rotorGeo = new THREE.BoxGeometry(0.65, 0.04, 0.08);
    const rotorMat = mat(0x64748b, 0.4, 0.7);
    const rotors = [];
    for (const [rx, rz] of [[-0.58, -0.58], [0.58, -0.58], [-0.58, 0.58], [0.58, 0.58]]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.08), bodyMat);
      arm.position.set(rx * 0.6, 2.45, rz * 0.6);
      arm.lookAt(rx * 2, 2.45, rz * 2);
      root.add(arm);
      const r = new THREE.Mesh(rotorGeo, rotorMat);
      r.position.set(rx, 2.55, rz);
      root.add(r);
      rotors.push(r);
    }
    root.userData.rotors = rotors;
  } else if (type === 'boss') {
    const armorMat = mat(0x272c35, 0.42, 0.82);
    const accentMat = mat(0x7f1d1d, 0.5, 0.5);
    const coreMat = mat(0x38bdf8, 0.08, 0.2, { emissive: 0x0ea5e9, emissiveIntensity: 3.0 });

    // Legs
    leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.55, 0.72), armorMat);
    leftLeg.position.set(-0.62, 0.78, 0);
    tagHitbox(leftLeg, 'body', 0.8);
    root.add(leftLeg);

    rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.55, 0.72), armorMat);
    rightLeg.position.set(0.62, 0.78, 0);
    tagHitbox(rightLeg, 'body', 0.8);
    root.add(rightLeg);

    // Massive torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.85, 1.35), armorMat);
    torso.position.set(0, 2.45, 0);
    tagHitbox(torso, 'body', 0.85);
    root.add(torso);

    // Shoulder armor pads
    const shL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 1.1), accentMat);
    shL.position.set(-1.35, 3.1, 0);
    tagHitbox(shL, 'body', 0.85);
    root.add(shL);

    const shR = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 1.1), accentMat);
    shR.position.set(1.35, 3.1, 0);
    tagHitbox(shR, 'body', 0.85);
    root.add(shR);

    // Head turret
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.55, 0.75), armorMat);
    head.position.set(0, 3.65, 0.1);
    tagHitbox(head, 'head', 1.5);
    root.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.1), mat(0xef4444, 0.1, 0.1, { emissive: 0xef4444, emissiveIntensity: 2.5 }));
    visor.position.set(0, 3.65, 0.49);
    root.add(visor);

    // Arm cannons
    leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, 1.65), mat(0x181c22, 0.35, 0.85));
    leftArm.position.set(-1.42, 2.25, 0.52);
    tagHitbox(leftArm, 'body', 0.8);
    root.add(leftArm);

    rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, 1.65), mat(0x181c22, 0.35, 0.85));
    rightArm.position.set(1.42, 2.25, 0.52);
    tagHitbox(rightArm, 'body', 0.8);
    root.add(rightArm);

    // Exposed glowing ENERGY CORE on chest (weakspot x2!)
    coreMesh = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 16), coreMat);
    coreMesh.position.set(0, 2.48, 0.7);
    tagHitbox(coreMesh, 'core', 2.0);
    root.add(coreMesh);

    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.08, 8, 20), accentMat);
    coreRing.position.set(0, 2.48, 0.68);
    root.add(coreRing);

    const coreLight = new THREE.PointLight(0x38bdf8, 4.5, 14);
    coreLight.position.set(0, 2.5, 1.3);
    root.add(coreLight);
    root.userData.coreLight = coreLight;
  } else {
    // Humanoid enemies: patrol, fast, armored
    const isArmored = type === 'armored';
    const isFast = type === 'fast';
    const scale = isArmored ? 1.18 : isFast ? 0.94 : 1.0;

    const suitColor = isArmored ? 0x2a313c : isFast ? 0x3b1f24 : 0x293548;
    const gearColor = isArmored ? 0x475569 : isFast ? 0x991b1b : 0x1e293b;
    const visorColor = isArmored ? 0xf59e0b : isFast ? 0xef4444 : 0x38bdf8;

    const suitMat = mat(suitColor, 0.78, 0.18);
    const gearMat = mat(gearColor, 0.48, 0.58);
    const visorMat = mat(visorColor, 0.15, 0.2, { emissive: visorColor, emissiveIntensity: 2.0 });

    const bodyGroup = new THREE.Group();
    bodyGroup.scale.setScalar(scale);

    leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.26), suitMat);
    leftLeg.position.set(-0.16, 0.39, 0);
    tagHitbox(leftLeg, 'body', 0.85);
    bodyGroup.add(leftLeg);

    rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.26), suitMat);
    rightLeg.position.set(0.16, 0.39, 0);
    tagHitbox(rightLeg, 'body', 0.85);
    bodyGroup.add(rightLeg);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(isArmored ? 0.68 : 0.54, 0.68, isArmored ? 0.42 : 0.32), gearMat);
    torso.position.set(0, 1.12, 0);
    tagHitbox(torso, 'body', 1.0);
    bodyGroup.add(torso);

    if (isArmored) {
      const shL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.36), gearMat);
      shL.position.set(-0.42, 1.38, 0);
      tagHitbox(shL, 'body', 0.9);
      bodyGroup.add(shL);
      const shR = shL.clone();
      shR.position.x = 0.42;
      tagHitbox(shR, 'body', 0.9);
      bodyGroup.add(shR);
    }

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), gearMat);
    head.position.set(0, 1.66, 0);
    tagHitbox(head, 'head', 1.9);
    bodyGroup.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.06), visorMat);
    visor.position.set(0, 1.67, 0.17);
    tagHitbox(visor, 'head', 2.0);
    bodyGroup.add(visor);

    leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.2), suitMat);
    leftArm.position.set(-0.36, 1.12, 0.1);
    leftArm.rotation.x = -0.6;
    tagHitbox(leftArm, 'body', 0.9);
    bodyGroup.add(leftArm);

    rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.2), suitMat);
    rightArm.position.set(0.36, 1.12, 0.2);
    rightArm.rotation.x = -1.2;
    tagHitbox(rightArm, 'body', 0.9);
    bodyGroup.add(rightArm);

    const gun = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, isFast ? 0.52 : 0.72), mat(0x111827, 0.4, 0.75));
    gun.position.set(0.28, 1.18, 0.48);
    bodyGroup.add(gun);

    root.add(bodyGroup);
  }

  // Floating HP bar for non-boss enemies
  if (type !== 'boss') {
    const barY = type === 'drone' ? 3.05 : type === 'armored' ? 2.48 : 2.15;
    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 0.09),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
    );
    bg.position.set(0, barY, 0);
    const fill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 0.06),
      new THREE.MeshBasicMaterial({ color: type === 'armored' ? 0xf59e0b : 0xef4444, side: THREE.DoubleSide })
    );
    fill.position.set(0, 0, 0.004);
    bg.add(fill);
    bg.userData.isHpBar = true;
    root.add(bg);
    hpBarFill = fill;
  }

  return { root, hpBarFill, coreMesh, leftLeg, rightLeg, leftArm, rightArm };
}

export function createObjectiveModel(kind) {
  const group = new THREE.Group();
  if (kind === 'server') {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b, roughness: 0.45, metalness: 0.65,
    });
    const frontMat = new THREE.MeshStandardMaterial({
      map: getTexture('server_front'),
      emissive: 0x0ea5e9,
      emissiveMap: getTexture('server_front'),
      emissiveIntensity: 0.85,
      roughness: 0.35,
      metalness: 0.5,
    });
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.35, 0.85), [
      bodyMat, bodyMat, bodyMat, bodyMat, frontMat, frontMat,
    ]);
    rack.position.y = 1.175;
    rack.castShadow = true;
    rack.receiveShadow = true;
    group.add(rack);

    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    beacon.position.y = 2.95;
    group.add(beacon);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.3, 1.5, 28),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    group.add(ring);

    const light = new THREE.PointLight(0x38bdf8, 2.6, 10);
    light.position.y = 2.4;
    group.add(light);

    return { group, beacon, ring, light };
  }

  if (kind === 'bomb') {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.42, 0.62),
      mat(0x27272a, 0.55, 0.5)
    );
    base.position.y = 0.62;
    base.castShadow = true;
    group.add(base);

    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.42, 0.82),
      mat(0x3f3f46, 0.7, 0.3)
    );
    stand.position.y = 0.21;
    group.add(stand);

    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.12, 0.28),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    screen.position.set(0, 0.85, 0);
    group.add(screen);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    beacon.position.y = 1.65;
    group.add(beacon);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 1.75, 28),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    group.add(ring);

    const light = new THREE.PointLight(0xef4444, 3.0, 12);
    light.position.y = 1.5;
    group.add(light);

    return { group, beacon, ring, light };
  }

  // Control center console (Level 3)
  const desk = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 1.15, 8), mat(0x1e293b, 0.5, 0.7));
  desk.position.y = 0.575;
  desk.castShadow = true;
  desk.receiveShadow = true;
  group.add(desk);

  const holo = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.55, 0.12, 48, 8),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.75 })
  );
  holo.position.y = 2.05;
  group.add(holo);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(6.8, 7.1, 48),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  group.add(ring);

  const light = new THREE.PointLight(0x38bdf8, 3.2, 16);
  light.position.y = 2.8;
  group.add(light);

  return { group, beacon: holo, ring, light };
}

export function createPickupModel(kind) {
  const group = new THREE.Group();
  if (kind === 'health') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.4, 0.48), mat(0xf8fafc, 0.4, 0.2));
    const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.52), mat(0x22c55e, 0.2, 0.1, { emissive: 0x22c55e, emissiveIntensity: 0.9 }));
    const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.52), mat(0x22c55e, 0.2, 0.1, { emissive: 0x22c55e, emissiveIntensity: 0.9 }));
    group.add(box, cross1, cross2);
  } else if (kind === 'armor') {
    const plate = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), mat(0x38bdf8, 0.25, 0.65, { emissive: 0x0284c7, emissiveIntensity: 0.8 }));
    group.add(plate);
  } else {
    const ammo = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.38), mat(0xd97706, 0.45, 0.45, { emissive: 0x92400e, emissiveIntensity: 0.5 }));
    group.add(ammo);
  }
  return group;
}

export function createGrenadeMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), mat(0x365314, 0.65, 0.35));
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  led.position.y = 0.14;
  g.add(body, led);
  return { group: g, led };
}
