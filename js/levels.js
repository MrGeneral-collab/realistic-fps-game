import * as THREE from 'three';
import { getTexture, getPBRTextures, createSkyGradient } from './textures.js';

export const LEVELS = [
  {
    id: 0,
    name: 'Ночной склад',
    tag: 'МИССИЯ 1 / 4 • РАЗВЕДКА',
    objectiveText: 'Зачистите патруль и скачайте данные с 3 серверов',
    mode: 'recon',
    size: 66,
    sky: ['#020617', '#0f172a', '#1e293b'],
    fogColor: 0x0b1220,
    fogDensity: 0.017,
    spawn: { x: 0, z: 24, yaw: 0 },
    interactDuration: 2.3,
    ambient: { color: 0x64748b, intensity: 0.72 },
    hemi: { sky: 0x3b5998, ground: 0x111827, intensity: 0.65 },
    sun: { color: 0x93c5fd, intensity: 0.9, pos: [18, 34, 16] },
    floorTex: 'asphalt',
    wallTex: 'warehouse_wall',
    wallHeight: 7,
    pointLights: [
      { x: -16, y: 5.5, z: -14, color: 0x38bdf8, intensity: 16, dist: 22 },
      { x: 18, y: 5.5, z: -10, color: 0x38bdf8, intensity: 16, dist: 22 },
      { x: 0, y: 5.5, z: -22, color: 0x38bdf8, intensity: 16, dist: 22 },
      { x: -18, y: 6.0, z: 12, color: 0xf59e0b, intensity: 18, dist: 24 },
      { x: 18, y: 6.0, z: 14, color: 0xf59e0b, intensity: 18, dist: 24 },
    ],
    // [x, z, w, h, d, texKey]
    obstacles: [
      // Warehouse shelving / walls
      [-10, 8, 8, 4.2, 2.2, 'warehouse_wall'],
      [11, 8, 7, 4.2, 2.2, 'warehouse_wall'],
      [-18, -2, 2.2, 4.5, 10, 'warehouse_wall'],
      [18, -2, 2.2, 4.5, 10, 'warehouse_wall'],
      [0, -4, 9, 4.2, 2.4, 'warehouse_wall'],
      [-8, -16, 2.2, 4.5, 8, 'warehouse_wall'],
      [9, -16, 2.2, 4.5, 8, 'warehouse_wall'],
      // Cover crates
      [-4, 16, 2.4, 1.5, 2.4, 'crate'],
      [5, 15, 2.2, 1.5, 2.2, 'crate'],
      [-12, -8, 2.8, 1.8, 2.2, 'crate'],
      [12, -8, 2.8, 1.8, 2.2, 'crate'],
      [0, 6, 3.0, 1.3, 1.6, 'crate'],
      [-23, -18, 3.0, 2.2, 3.0, 'crate'],
      [23, -18, 3.0, 2.2, 3.0, 'crate'],
      [0, -14, 2.4, 1.6, 2.4, 'crate'],
    ],
    objectives: [
      { kind: 'server', x: -16, z: -14, label: 'Скачать данные (Сервер A)' },
      { kind: 'server', x: 18, z: -10, label: 'Скачать данные (Сервер B)' },
      { kind: 'server', x: 0, z: -23, label: 'Скачать данные (Сервер C)' },
    ],
    enemies: [
      { type: 'patrol', x: -10, z: 3 },
      { type: 'patrol', x: 10, z: 3 },
      { type: 'patrol', x: -15, z: -10 },
      { type: 'patrol', x: 15, z: -7 },
      { type: 'fast', x: 0, z: -10 },
      { type: 'patrol', x: -5, z: -21 },
      { type: 'armored', x: 6, z: -22 },
    ],
    pickups: [
      { kind: 'ammo', x: -7, z: 18 },
      { kind: 'health', x: 8, z: 0 },
      { kind: 'armor', x: -15, z: -22 },
    ],
  },

  {
    id: 1,
    name: 'Портовый терминал',
    tag: 'МИССИЯ 2 / 4 • РАЗМИНИРОВАНИЕ',
    objectiveText: 'Найдите и обезвредьте 2 бомбы до истечения таймера',
    mode: 'defuse',
    timeLimit: 120,
    size: 74,
    sky: ['#1d4ed8', '#60a5fa', '#e0f2fe'],
    fogColor: 0xcbd5e1,
    fogDensity: 0.009,
    spawn: { x: 0, z: 28, yaw: 0 },
    interactDuration: 2.8,
    ambient: { color: 0xffffff, intensity: 0.85 },
    hemi: { sky: 0xbae6fd, ground: 0x64748b, intensity: 0.9 },
    sun: { color: 0xfff7ed, intensity: 1.85, pos: [28, 42, 20] },
    floorTex: 'port_concrete',
    wallTex: 'warehouse_wall',
    wallHeight: 5.5,
    pointLights: [
      { x: -20, y: 2.6, z: -16, color: 0xef4444, intensity: 10, dist: 14 },
      { x: 20, y: 2.6, z: -18, color: 0xef4444, intensity: 10, dist: 14 },
    ],
    obstacles: [
      // Shipping container lanes
      [-12, 16, 8.5, 3.2, 3.0, 'container_red'],
      [12, 16, 8.5, 3.2, 3.0, 'container_blue'],
      [0, 10, 3.0, 3.2, 9.0, 'container_orange'],
      [-22, 4, 3.2, 3.2, 9.0, 'container_green'],
      [22, 4, 3.2, 3.2, 9.0, 'container_red'],
      [-12, 0, 8.5, 3.2, 3.0, 'container_blue'],
      [12, 0, 8.5, 3.2, 3.0, 'container_green'],
      [-12, -12, 8.5, 6.2, 3.0, 'container_orange'], // double-stacked
      [12, -12, 8.5, 3.2, 3.0, 'container_red'],
      [0, -14, 3.0, 3.2, 7.5, 'container_blue'],
      [-26, -16, 3.0, 3.2, 8.0, 'container_blue'],
      [26, -16, 3.0, 3.2, 8.0, 'container_orange'],
      // Low crate cover
      [-5, 22, 2.2, 1.4, 2.2, 'crate'],
      [6, 22, 2.2, 1.4, 2.2, 'crate'],
      [-4, -23, 2.4, 1.5, 2.2, 'crate'],
      [5, -24, 2.4, 1.5, 2.2, 'crate'],
      [19, 10, 2.2, 1.4, 2.2, 'crate'],
      [-19, 10, 2.2, 1.4, 2.2, 'crate'],
    ],
    objectives: [
      { kind: 'bomb', x: -20, z: -18, label: 'Обезвредить бомбу А' },
      { kind: 'bomb', x: 20, z: -20, label: 'Обезвредить бомбу Б' },
    ],
    enemies: [
      { type: 'patrol', x: -8, z: 12 },
      { type: 'patrol', x: 9, z: 12 },
      { type: 'fast', x: -16, z: -5 },
      { type: 'fast', x: 16, z: -5 },
      { type: 'armored', x: -19, z: -14 },
      { type: 'armored', x: 19, z: -16 },
      { type: 'patrol', x: 0, z: -23 },
      { type: 'drone', x: 0, z: -4 },
    ],
    pickups: [
      { kind: 'health', x: 0, z: 19 },
      { kind: 'ammo', x: 18, z: -4 },
      { kind: 'armor', x: -18, z: -4 },
    ],
  },

  {
    id: 2,
    name: 'Бункер 09',
    tag: 'МИССИЯ 3 / 4 • ОБОРОНА',
    objectiveText: 'Удерживайте центр управления 90 секунд против волн врагов',
    mode: 'defense',
    surviveTime: 90,
    size: 54,
    hasCeiling: true,
    sky: ['#090b0f', '#0f141a', '#090b0f'],
    fogColor: 0x0b0f14,
    fogDensity: 0.025,
    spawn: { x: 0, z: 9, yaw: 0 },
    ambient: { color: 0x475569, intensity: 0.6 },
    hemi: { sky: 0x334155, ground: 0x0f172a, intensity: 0.55 },
    sun: { color: 0xf8fafc, intensity: 0.35, pos: [0, 12, 0] },
    floorTex: 'bunker_floor',
    wallTex: 'bunker_wall',
    wallHeight: 6.5,
    pointLights: [
      { x: 0, y: 5.5, z: 0, color: 0x38bdf8, intensity: 22, dist: 24 },
      { x: -16, y: 5.2, z: -16, color: 0xef4444, intensity: 16, dist: 20 },
      { x: 16, y: 5.2, z: -16, color: 0xef4444, intensity: 16, dist: 20 },
      { x: -16, y: 5.2, z: 16, color: 0xf59e0b, intensity: 15, dist: 20 },
      { x: 16, y: 5.2, z: 16, color: 0xf59e0b, intensity: 15, dist: 20 },
    ],
    obstacles: [
      // Four corner structural pillars
      [-9, -9, 2.8, 6.5, 2.8, 'bunker_wall'],
      [9, -9, 2.8, 6.5, 2.8, 'bunker_wall'],
      [-9, 9, 2.8, 6.5, 2.8, 'bunker_wall'],
      [9, 9, 2.8, 6.5, 2.8, 'bunker_wall'],
      // Defensive barricades around center console
      [-5, 0, 1.4, 1.35, 5.2, 'hazard_stripe'],
      [5, 0, 1.4, 1.35, 5.2, 'hazard_stripe'],
      [0, -5.5, 5.2, 1.35, 1.4, 'hazard_stripe'],
      [0, 5.5, 5.2, 1.35, 1.4, 'hazard_stripe'],
      // Outer corridor dividers
      [-16, 0, 6.0, 4.2, 2.0, 'bunker_wall'],
      [16, 0, 6.0, 4.2, 2.0, 'bunker_wall'],
      [0, -17, 2.0, 4.2, 6.0, 'bunker_wall'],
      [0, 17, 2.0, 4.2, 6.0, 'bunker_wall'],
    ],
    objectives: [
      { kind: 'console', x: 0, z: 0, label: 'Центр управления' },
    ],
    waveSpawns: [
      { x: -20, z: -20 },
      { x: 20, z: -20 },
      { x: -20, z: 20 },
      { x: 20, z: 20 },
    ],
    enemies: [
      { type: 'fast', x: -18, z: -18 },
      { type: 'fast', x: 18, z: -18 },
      { type: 'armored', x: 0, z: -22 },
    ],
    pickups: [
      { kind: 'health', x: -4, z: -4 },
      { kind: 'armor', x: 4, z: 4 },
      { kind: 'ammo', x: 4, z: -4 },
      { kind: 'ammo', x: -4, z: 4 },
    ],
  },

  {
    id: 3,
    name: 'Промзона: Крыша',
    tag: 'МИССИЯ 4 / 4 • БОСС',
    objectiveText: 'Уничтожьте Экзо-Мех «Титан» и его дронов',
    mode: 'boss',
    size: 64,
    sky: ['#31102f', '#9a3412', '#fbbf24'],
    fogColor: 0x451a24,
    fogDensity: 0.011,
    spawn: { x: 0, z: 24, yaw: 0 },
    ambient: { color: 0xfdba74, intensity: 0.68 },
    hemi: { sky: 0xf97316, ground: 0x1e1b24, intensity: 0.78 },
    sun: { color: 0xfb923c, intensity: 1.75, pos: [-26, 22, -32] },
    floorTex: 'rooftop_floor',
    wallTex: 'warehouse_wall',
    wallHeight: 2.2, // low rooftop parapet
    isRooftop: true,
    pointLights: [
      { x: 0, y: 7, z: 0, color: 0x38bdf8, intensity: 18, dist: 28 },
      { x: -22, y: 4, z: 12, color: 0xf97316, intensity: 14, dist: 22 },
      { x: 22, y: 4, z: 12, color: 0xf97316, intensity: 14, dist: 22 },
    ],
    obstacles: [
      // AC units & steel cover walls
      [-12, 10, 4.5, 2.2, 3.0, 'warehouse_wall'],
      [12, 10, 4.5, 2.2, 3.0, 'warehouse_wall'],
      [-14, -8, 3.2, 2.6, 5.0, 'warehouse_wall'],
      [14, -8, 3.2, 2.6, 5.0, 'warehouse_wall'],
      [0, 14, 5.5, 1.5, 1.6, 'hazard_stripe'],
      [-20, 0, 2.8, 1.9, 2.8, 'crate'],
      [20, 0, 2.8, 1.9, 2.8, 'crate'],
      [-9, -18, 4.0, 2.0, 2.4, 'crate'],
      [9, -18, 4.0, 2.0, 2.4, 'crate'],
    ],
    objectives: [],
    enemies: [
      { type: 'boss', x: 0, z: -10 },
      { type: 'drone', x: -10, z: -8 },
      { type: 'drone', x: 10, z: -8 },
    ],
    waveSpawns: [
      { x: -20, z: -20 },
      { x: 20, z: -20 },
      { x: 0, z: -24 },
    ],
    pickups: [
      { kind: 'health', x: -18, z: 16 },
      { kind: 'armor', x: 18, z: 16 },
      { kind: 'ammo', x: 0, z: 20 },
      { kind: 'ammo', x: -20, z: -14 },
      { kind: 'health', x: 20, z: -14 },
    ],
  },
];

/**
 * Builds the 3D scene geometry, lights, sky, and AABB colliders for a given level config.
 */
export function buildLevelGeometry(scene, config) {
  const group = new THREE.Group();
  const colliders = []; // { minX, maxX, minZ, maxZ, maxY }
  const radarWalls = []; // { x, z, w, d }

  // Sky dome
  const skyGeo = new THREE.SphereGeometry(220, 20, 14);
  const skyMat = new THREE.MeshBasicMaterial({
    map: createSkyGradient(config.sky[0], config.sky[1], config.sky[2]),
    side: THREE.BackSide,
    fog: false,
  });
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // Subtle atmospheric FogExp2 for depth and distance
  scene.fog = new THREE.FogExp2(config.fogColor, Math.min(config.fogDensity, 0.015));
  scene.background = new THREE.Color(config.fogColor);

  // Lights: stronger ambient/hemi + crisp soft-shadow DirectionalLight
  const amb = new THREE.AmbientLight(config.ambient.color, config.ambient.intensity * 1.15);
  group.add(amb);

  const hemi = new THREE.HemisphereLight(config.hemi.sky, config.hemi.ground, config.hemi.intensity * 1.35);
  group.add(hemi);

  const sun = new THREE.DirectionalLight(config.sun.color, config.sun.intensity * 1.15);
  sun.position.set(...config.sun.pos);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 140;
  const sc = config.size * 0.72;
  sun.shadow.camera.left = -sc;
  sun.shadow.camera.right = sc;
  sun.shadow.camera.top = sc;
  sun.shadow.camera.bottom = -sc;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  group.add(sun);

  for (const pl of config.pointLights || []) {
    const light = new THREE.PointLight(pl.color, pl.intensity * 1.35, pl.dist * 1.25, 1.35);
    light.position.set(pl.x, pl.y, pl.z);
    group.add(light);

    // Bloom-ready emissive fixture strip
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.16, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.8 })
    );
    housing.position.set(pl.x, pl.y + 0.24, pl.z);
    group.add(housing);

    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.08, 0.26),
      new THREE.MeshBasicMaterial({ color: pl.color, toneMapped: false })
    );
    bulb.position.set(pl.x, pl.y + 0.13, pl.z);
    group.add(bulb);
  }

  // Floor with full PBR textures (albedo + normal + roughness)
  const half = config.size / 2;
  const floorRep = Math.round(config.size / 6);
  const floorPBR = getPBRTextures(config.floorTex, floorRep, floorRep);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorPBR.map,
    normalMap: floorPBR.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: floorPBR.roughnessMap,
    roughness: config.floorTex === 'asphalt' ? 0.82 : 0.92,
    metalness: config.floorTex === 'bunker_floor' ? 0.42 : 0.12,
    envMapIntensity: 1.05,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(config.size, config.size), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Rooftop helipad decal
  if (config.isRooftop) {
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.MeshStandardMaterial({
        map: getTexture('helipad', 1, 1),
        roughness: 0.72,
        metalness: 0.15,
      })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.03, -4);
    pad.receiveShadow = true;
    group.add(pad);

    // Dramatic background skyline silhouettes
    const bMat = new THREE.MeshStandardMaterial({ color: 0x201a2a, roughness: 0.82, metalness: 0.35 });
    const winMat = new THREE.MeshBasicMaterial({ color: 0xfdba74, toneMapped: false });
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const dist = 56 + (i % 3) * 14;
      const bw = 10 + (i % 4) * 4;
      const bh = 28 + (i % 5) * 12;
      const bx = Math.cos(ang) * dist;
      const bz = Math.sin(ang) * dist;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), bMat);
      tower.position.set(bx, bh / 2 - 22, bz);
      group.add(tower);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.5, 6, 6), winMat);
      beacon.position.set(bx, bh - 21.5, bz);
      group.add(beacon);
    }
  }

  // Bunker ceiling with PBR texture
  if (config.hasCeiling) {
    const ceilPBR = getPBRTextures('bunker_floor', floorRep, floorRep);
    const ceil = new THREE.Mesh(
      new THREE.PlaneGeometry(config.size, config.size),
      new THREE.MeshStandardMaterial({
        map: ceilPBR.map,
        normalMap: ceilPBR.normalMap,
        roughnessMap: ceilPBR.roughnessMap,
        color: 0x8b95a5,
        roughness: 0.85,
        metalness: 0.35,
      })
    );
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = config.wallHeight;
    group.add(ceil);
  }

  // Perimeter walls with full PBR maps
  const wh = config.wallHeight;
  const wt = 1.6;
  const wallPBR = getPBRTextures(config.wallTex, 8, 1);
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallPBR.map,
    normalMap: wallPBR.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: wallPBR.roughnessMap,
    roughness: 0.85,
    metalness: 0.32,
    envMapIntensity: 1.0,
  });

  const perimeter = [
    [0, -half - wt / 2, config.size + wt * 2, wh, wt],
    [0, half + wt / 2, config.size + wt * 2, wh, wt],
    [-half - wt / 2, 0, wt, wh, config.size],
    [half + wt / 2, 0, wt, wh, config.size],
  ];
  for (const [x, z, w, h, d] of perimeter) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, h / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      maxY: h,
    });
  }

  // Obstacles with PBR maps
  const matCache = new Map();
  for (const [x, z, w, h, d, texKey] of config.obstacles) {
    if (!matCache.has(texKey)) {
      const pbr = getPBRTextures(texKey, 1, 1);
      const isContainer = texKey.startsWith('container');
      matCache.set(
        texKey,
        new THREE.MeshStandardMaterial({
          map: pbr.map,
          normalMap: pbr.normalMap,
          normalScale: new THREE.Vector2(isContainer ? 1.15 : 0.9, isContainer ? 1.15 : 0.9),
          roughnessMap: pbr.roughnessMap,
          roughness: isContainer ? 0.62 : 0.86,
          metalness: isContainer ? 0.56 : 0.18,
          envMapIntensity: isContainer ? 1.15 : 0.95,
        })
      );
    }
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matCache.get(texKey));
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      maxY: h,
    });
    radarWalls.push({ x, z, w, d });
  }

  // InstancedMesh environmental props (pipes, wall lamps, floor plates, debris pebbles)
  addInstancedDetails(group, config, colliders);

  // Port crane landmark for Level 2 atmosphere
  if (config.id === 1) {
    const craneMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.48, metalness: 0.65 });
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 22, 1.5), craneMat);
    leg1.position.set(-28, 11, -30);
    const leg2 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 22, 1.5), craneMat);
    leg2.position.set(-14, 11, -30);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(36, 1.8, 2.2), craneMat);
    boom.position.set(-12, 22, -30);
    group.add(leg1, leg2, boom);
  }

  scene.add(group);
  return { group, colliders, radarWalls };
}

function addInstancedDetails(group, config, colliders) {
  const dummy = new THREE.Object3D();
  const half = config.size / 2;

  // 1) Perimeter & ceiling industrial pipes
  const pipeGeo = new THREE.CylinderGeometry(0.16, 0.16, 1, 8);
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.38, metalness: 0.85, envMapIntensity: 1.2 });
  const pipeCount = config.hasCeiling ? 14 : 8;
  const pipes = new THREE.InstancedMesh(pipeGeo, pipeMat, pipeCount);
  let pi = 0;
  // Horizontal wall conduits
  for (let side = 0; side < 4 && pi < pipeCount; side++) {
    for (const hOff of [config.wallHeight - 0.85, config.wallHeight - 1.35]) {
      if (pi >= pipeCount) break;
      dummy.position.set(
        side === 2 ? -half + 0.25 : side === 3 ? half - 0.25 : 0,
        Math.max(1.2, hOff),
        side === 0 ? -half + 0.25 : side === 1 ? half - 0.25 : 0
      );
      dummy.rotation.set(side >= 2 ? Math.PI / 2 : 0, 0, side < 2 ? Math.PI / 2 : 0);
      dummy.scale.set(1, config.size - 1.5, 1);
      dummy.updateMatrix();
      pipes.setMatrixAt(pi++, dummy.matrix);
    }
  }
  // Overhead bunker ceiling beams/pipes
  if (config.hasCeiling) {
    for (let z = -half + 6; z <= half - 6 && pi < pipeCount; z += 8) {
      dummy.position.set(0, config.wallHeight - 0.28, z);
      dummy.rotation.set(0, 0, Math.PI / 2);
      dummy.scale.set(1.3, config.size - 1, 1.3);
      dummy.updateMatrix();
      pipes.setMatrixAt(pi++, dummy.matrix);
    }
  }
  pipes.count = pi;
  pipes.instanceMatrix.needsUpdate = true;
  group.add(pipes);

  // 2) Perimeter glowing industrial wall sconces (bloom-ready)
  const lampGeo = new THREE.BoxGeometry(0.9, 0.14, 0.18);
  const lampColor = config.id === 1 ? 0xfff7ed : config.id === 3 ? 0xfb923c : config.id === 2 ? 0xf59e0b : 0x38bdf8;
  const lampMat = new THREE.MeshBasicMaterial({ color: lampColor, toneMapped: false });
  const lampPositions = [];
  for (let p = -half + 9; p <= half - 9; p += 14) {
    lampPositions.push([p, Math.min(config.wallHeight - 0.5, 4.4), -half + 0.15, 0]);
    lampPositions.push([p, Math.min(config.wallHeight - 0.5, 4.4), half - 0.15, 0]);
    lampPositions.push([-half + 0.15, Math.min(config.wallHeight - 0.5, 4.4), p, Math.PI / 2]);
    lampPositions.push([half - 0.15, Math.min(config.wallHeight - 0.5, 4.4), p, Math.PI / 2]);
  }
  const lamps = new THREE.InstancedMesh(lampGeo, lampMat, lampPositions.length);
  lampPositions.forEach(([x, y, z, ry], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lamps.setMatrixAt(i, dummy.matrix);
  });
  lamps.instanceMatrix.needsUpdate = true;
  group.add(lamps);

  // 3) Subtle metal floor plates / grates
  const plateGeo = new THREE.BoxGeometry(2.6, 0.04, 2.6);
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.48, metalness: 0.65 });
  const platePositions = [];
  for (let x = -half + 7; x < half - 6; x += 12) {
    for (let z = -half + 7; z < half - 6; z += 12) {
      if ((Math.abs(x) + Math.abs(z)) % 2 === 0) continue;
      platePositions.push([x, z]);
    }
  }
  const plates = new THREE.InstancedMesh(plateGeo, plateMat, platePositions.length);
  plates.receiveShadow = true;
  platePositions.forEach(([x, z], i) => {
    dummy.position.set(x, 0.02, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    plates.setMatrixAt(i, dummy.matrix);
  });
  plates.instanceMatrix.needsUpdate = true;
  group.add(plates);

  // 4) Scattered rubble / concrete pebbles (non-colliding micro detail)
  const pebbleGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const pebbleMat = new THREE.MeshStandardMaterial({ color: 0x646c75, roughness: 0.92, metalness: 0.08 });
  const pebbleCount = 72;
  const pebbles = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbleCount);
  let placed = 0;
  for (let tries = 0; tries < 220 && placed < pebbleCount; tries++) {
    const x = (Math.random() - 0.5) * (config.size - 4);
    const z = (Math.random() - 0.5) * (config.size - 4);
    let inside = false;
    for (const c of colliders) {
      if (x > c.minX - 0.4 && x < c.maxX + 0.4 && z > c.minZ - 0.4 && z < c.maxZ + 0.4) {
        inside = true;
        break;
      }
    }
    if (inside) continue;
    const s = 0.55 + Math.random() * 1.1;
    dummy.position.set(x, 0.05 * s, z);
    dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    dummy.scale.set(s * 1.2, s * 0.55, s);
    dummy.updateMatrix();
    pebbles.setMatrixAt(placed++, dummy.matrix);
  }
  pebbles.count = placed;
  pebbles.instanceMatrix.needsUpdate = true;
  group.add(pebbles);
}
