import * as THREE from 'three';
import { getTexture, createSkyGradient } from './textures.js';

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

  // Fog
  scene.fog = new THREE.FogExp2(config.fogColor, config.fogDensity);
  scene.background = new THREE.Color(config.fogColor);

  // Lights
  const amb = new THREE.AmbientLight(config.ambient.color, config.ambient.intensity);
  group.add(amb);

  const hemi = new THREE.HemisphereLight(config.hemi.sky, config.hemi.ground, config.hemi.intensity);
  group.add(hemi);

  const sun = new THREE.DirectionalLight(config.sun.color, config.sun.intensity);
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
  sun.shadow.bias = -0.0008;
  group.add(sun);

  for (const pl of config.pointLights || []) {
    const light = new THREE.PointLight(pl.color, pl.intensity, pl.dist, 1.5);
    light.position.set(pl.x, pl.y, pl.z);
    group.add(light);

    // Small emissive fixture bulb
    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.14, 0.6),
      new THREE.MeshBasicMaterial({ color: pl.color })
    );
    bulb.position.set(pl.x, pl.y + 0.15, pl.z);
    group.add(bulb);
  }

  // Floor
  const half = config.size / 2;
  const floorMat = new THREE.MeshStandardMaterial({
    map: getTexture(config.floorTex, Math.round(config.size / 6), Math.round(config.size / 6)),
    roughness: config.floorTex === 'asphalt' ? 0.52 : 0.85,
    metalness: config.floorTex === 'bunker_floor' ? 0.35 : 0.08,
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
        roughness: 0.75,
        metalness: 0.1,
      })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.03, -4);
    pad.receiveShadow = true;
    group.add(pad);

    // Dramatic background skyline silhouettes
    const bMat = new THREE.MeshStandardMaterial({ color: 0x16131c, roughness: 0.9, metalness: 0.3 });
    const winMat = new THREE.MeshBasicMaterial({ color: 0xfdba74 });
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
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 6), winMat);
      beacon.position.set(bx, bh - 21.5, bz);
      group.add(beacon);
    }
  }

  // Bunker ceiling
  if (config.hasCeiling) {
    const ceil = new THREE.Mesh(
      new THREE.PlaneGeometry(config.size, config.size),
      new THREE.MeshStandardMaterial({
        color: 0x171c22,
        roughness: 0.9,
        metalness: 0.25,
      })
    );
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = config.wallHeight;
    group.add(ceil);
  }

  // Perimeter walls
  const wh = config.wallHeight;
  const wt = 1.6;
  const wallMat = new THREE.MeshStandardMaterial({
    map: getTexture(config.wallTex, 8, 1),
    roughness: 0.72,
    metalness: 0.28,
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

  // Obstacles
  const matCache = new Map();
  for (const [x, z, w, h, d, texKey] of config.obstacles) {
    if (!matCache.has(texKey)) {
      matCache.set(
        texKey,
        new THREE.MeshStandardMaterial({
          map: getTexture(texKey, 1, 1),
          roughness: texKey.startsWith('container') ? 0.52 : 0.75,
          metalness: texKey.startsWith('container') ? 0.42 : 0.16,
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

  // Port crane landmark for Level 2 atmosphere
  if (config.id === 1) {
    const craneMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5, metalness: 0.6 });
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
