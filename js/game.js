import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LEVELS, buildLevelGeometry } from './levels.js';
import { getTexture } from './textures.js';
import {
  createWeaponViewModel,
  createEnemyModel,
  createObjectiveModel,
  createPickupModel,
  createGrenadeMesh,
} from './models.js';
import { WEAPONS, createInitialLoadout, getRewardChoices } from './rewards.js';
import { sound } from './audio.js';

const PLAYER_RADIUS = 0.55;
const PLAYER_EYE_HEIGHT = 1.68;
const BASE_FOV = 74;
const GRAVITY = 22;
const JUMP_VEL = 8.4;

const ENEMY_STATS = {
  patrol: { name: 'Патрульный', hp: 85, speed: 3.6, damage: 9, fireRate: 1.15, range: 28, score: 100 },
  fast: { name: 'Штурмовик', hp: 62, speed: 6.4, damage: 7, fireRate: 0.72, range: 20, score: 120 },
  armored: { name: 'Бронепехотинец', hp: 185, speed: 2.7, damage: 13, fireRate: 1.28, range: 26, score: 200 },
  drone: { name: 'Дрон', hp: 70, speed: 5.0, damage: 8, fireRate: 1.05, range: 32, score: 150 },
  boss: { name: 'Экзо-Мех «Титан»', hp: 1450, speed: 2.6, damage: 16, fireRate: 0.9, range: 44, score: 1000 },
};

// ===== DOM refs =====
const el = (id) => document.getElementById(id);
const canvas = el('game-canvas');
const radarCanvas = el('radar-canvas');
const radarCtx = radarCanvas.getContext('2d');

const ui = {
  hud: el('hud'),
  missionTag: el('hud-mission-tag'),
  missionTitle: el('hud-mission-title'),
  objText: el('hud-objective-text'),
  objCounter: el('hud-objective-counter'),
  timer: el('hud-timer'),
  enemiesLeft: el('hud-enemies-left'),
  bossHud: el('boss-hud'),
  bossName: el('boss-name'),
  bossHpText: el('boss-hp-text'),
  bossBarFill: el('boss-bar-fill'),
  killFeed: el('kill-feed'),
  crosshair: el('crosshair'),
  hitmarker: el('hitmarker'),
  interactPrompt: el('interact-prompt'),
  interactText: el('interact-text'),
  interactBarFill: el('interact-bar-fill'),
  toast: el('hud-toast'),
  hpFill: el('hp-fill'),
  hpValue: el('hp-value'),
  armorFill: el('armor-fill'),
  armorValue: el('armor-value'),
  staminaFill: el('stamina-fill'),
  perkRow: el('perk-row'),
  weaponSlots: el('weapon-slots'),
  weaponName: el('hud-weapon-name'),
  ammoMag: el('hud-ammo-mag'),
  ammoRes: el('hud-ammo-res'),
  reloadWrap: el('reload-wrap'),
  reloadBarFill: el('reload-bar-fill'),
  grenades: el('hud-grenades'),
  damageVignette: el('damage-vignette'),
  lowHpVignette: el('low-hp-vignette'),
  scanPulse: el('scan-pulse'),
  radarCompass: el('radar-compass'),
  dmgArcs: {
    top: el('dmg-top'),
    right: el('dmg-right'),
    bottom: el('dmg-bottom'),
    left: el('dmg-left'),
  },
  menuOverlay: el('menu-overlay'),
  pauseOverlay: el('pause-overlay'),
  rewardOverlay: el('reward-overlay'),
  gameoverOverlay: el('gameover-overlay'),
  victoryOverlay: el('victory-overlay'),
  pauseInfo: el('pause-mission-info'),
  rewardStats: el('reward-stats'),
  rewardGrid: el('reward-grid'),
  gameoverReason: el('gameover-reason'),
  gameoverStats: el('gameover-stats'),
  victoryStats: el('victory-stats'),
  touchControls: el('touch-controls'),
  touchLookZone: el('touch-look-zone'),
  joystickZone: el('joystick-zone'),
  joystickBase: el('joystick-base'),
  joystickThumb: el('joystick-thumb'),
  btnTouchFire: el('btn-touch-fire'),
  btnTouchReload: el('btn-touch-reload'),
  btnTouchJump: el('btn-touch-jump'),
  btnTouchE: el('btn-touch-e'),
};

// ===== Touch Detection =====
const isTouchDevice =
  'ontouchstart' in window ||
  (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
  window.matchMedia('(pointer: coarse)').matches;

const touchMove = { x: 0, y: 0 };
let touchFireHeld = false;
let touchEHeld = false;

// ===== Renderer / Scene / Camera / Post-Processing =====
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.4;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();

// Realistic HDRI environment lighting via PMREMGenerator + RoomEnvironment
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const roomEnv = new RoomEnvironment();
const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
scene.environment = envRT.texture;
scene.environmentIntensity = 0.72;
roomEnv.dispose();
pmremGenerator.dispose();

const camera = new THREE.PerspectiveCamera(BASE_FOV, window.innerWidth / window.innerHeight, 0.08, 300);
scene.add(camera);

const weaponAnchor = new THREE.Group();
camera.add(weaponAnchor);
const muzzleLight = new THREE.PointLight(0xffd27d, 0, 10);
muzzleLight.position.set(0.15, -0.1, -1.0);
camera.add(muzzleLight);

// EffectComposer + RenderPass + UnrealBloomPass (natural glow on lamps, lasers, LEDs, sparks)
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.28, // strength (0.25–0.35)
  0.42, // radius
  0.85  // threshold
);
composer.addPass(bloomPass);

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});

// ===== Game State =====
let gameState = 'menu'; // 'menu' | 'playing' | 'paused' | 'reward' | 'gameover' | 'victory'
let selectedMenuLevel = 0;
let currentLevelIndex = 0;
let currentLevelConfig = null;
let levelGroup = null;
let colliders = [];
let radarWalls = [];

let enemies = [];
let objectives = [];
let pickups = [];
let projectiles = []; // grenades & enemy plasma orbs
let tracers = [];
let particles = [];
let bulletDecals = [];

let sensitivity = 1.0;
let pointerLocked = false;
let lastTime = performance.now();
let clockTime = 0;
let missionTime = 0;
let missionTimer = 0; // countdown for defuse/defense
let waveTimer = 0;
let waveIndex = 0;
let lastSecondBeep = -1;
let bossEnraged = false;
let scanTimer = 0;
let scanActiveUntil = 0;
let hitmarkerTimer = 0;
let toastTimer = 0;
let damageFlash = 0;
let screenShake = 0;
let bobPhase = 0;
let footstepTimer = 0;
let weaponKick = 0;
let recoilRecover = 0;
let muzzleFlashTimer = 0;
let currentViewModel = null;

// Stats
let stats = {
  kills: 0,
  totalKills: 0,
  shots: 0,
  hits: 0,
  damageTaken: 0,
  totalTime: 0,
};

// Player state
const player = {
  pos: new THREE.Vector3(),
  vel: new THREE.Vector3(),
  yaw: 0,
  pitch: 0,
  onGround: true,
  hp: 100,
  maxHp: 100,
  armor: 50,
  maxArmor: 50,
  stamina: 100,
  grenades: 2,
  grenadeDamageMult: 1.0,
  speedMult: 1.0,
  staminaRegenMult: 1.0,
  damageMult: 1.0,
  hasScanner: false,
  radarRange: 34,
  perks: new Set(),
  slots: createInitialLoadout(),
  activeSlot: 0,
  fireCooldown: 0,
  reloading: false,
  reloadTimer: 0,
  switchWeapon(slotIdx) {
    if (slotIdx < 0 || slotIdx >= this.slots.length) return;
    if (this.activeSlot === slotIdx && currentViewModel) return;
    this.activeSlot = slotIdx;
    this.reloading = false;
    this.reloadTimer = 0;
    rebuildViewModel();
    updateWeaponHUD();
  },
  refillAllAmmo() {
    for (const s of this.slots) {
      const spec = WEAPONS[s.id];
      s.mag = spec.magSize;
      s.reserve = spec.maxReserve;
    }
    updateWeaponHUD();
  },
};

function resetPlayerForNewCampaign() {
  player.maxHp = 100;
  player.hp = 100;
  player.maxArmor = 50;
  player.armor = 50;
  player.stamina = 100;
  player.grenades = 2;
  player.grenadeDamageMult = 1.0;
  player.speedMult = 1.0;
  player.staminaRegenMult = 1.0;
  player.damageMult = 1.0;
  player.hasScanner = false;
  player.radarRange = 34;
  player.perks = new Set();
  player.slots = createInitialLoadout();
  player.activeSlot = 0;
  player.reloading = false;
  player.reloadTimer = 0;
  stats.totalKills = 0;
  stats.totalTime = 0;
}

// ===== Input =====
const keys = new Set();
let mouseLeft = false;
let mouseRight = false;

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
  }
  keys.add(e.code);

  if (gameState !== 'playing') return;
  if (e.code === 'Digit1') player.switchWeapon(0);
  if (e.code === 'Digit2') player.switchWeapon(1);
  if (e.code === 'Digit3') player.switchWeapon(2);
  if (e.code === 'KeyR') startReload();
  if (e.code === 'KeyG') throwGrenade();
  if (e.code === 'KeyQ' && player.hasScanner) triggerScanner();
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

window.addEventListener('mousedown', (e) => {
  if (gameState !== 'playing') return;
  sound.unlock();
  if (!pointerLocked) {
    requestPointerLockSafe();
    return;
  }
  if (e.button === 0) {
    mouseLeft = true;
    tryShoot();
  }
  if (e.button === 2) {
    mouseRight = true;
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouseLeft = false;
  if (e.button === 2) mouseRight = false;
});

window.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('mousemove', (e) => {
  if (gameState !== 'playing' || !pointerLocked) return;
  const sens = 0.0022 * sensitivity * (mouseRight ? 0.65 : 1.0);
  player.yaw -= e.movementX * sens;
  player.pitch = Math.max(-1.42, Math.min(1.42, player.pitch - e.movementY * sens));
});

document.addEventListener('pointerlockchange', () => {
  pointerLocked = document.pointerLockElement === canvas;
  if (!pointerLocked && gameState === 'playing') {
    pauseGame();
  }
});

function requestPointerLockSafe() {
  if (isTouchDevice) return;
  try {
    if (canvas.requestPointerLock) {
      const p = canvas.requestPointerLock();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  } catch {
    // ignore in restricted environments
  }
}

function exitPointerLockSafe() {
  try {
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
  } catch {
    // ignore
  }
}

// ===== Helpers =====
function showToast(msg, duration = 2.6) {
  ui.toast.textContent = msg;
  ui.toast.classList.remove('hidden');
  toastTimer = duration;
}

function addKillFeed(text, isCrit = false) {
  const item = document.createElement('div');
  item.className = `kill-item${isCrit ? ' crit' : ''}`;
  item.textContent = text;
  ui.killFeed.prepend(item);
  setTimeout(() => item.remove(), 3400);
  while (ui.killFeed.children.length > 4) {
    ui.killFeed.lastChild.remove();
  }
}

function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function getCurrentWeaponSpec() {
  return WEAPONS[player.slots[player.activeSlot].id];
}

function rebuildViewModel() {
  if (currentViewModel) {
    weaponAnchor.remove(currentViewModel.group);
    currentViewModel = null;
  }
  const spec = getCurrentWeaponSpec();
  currentViewModel = createWeaponViewModel(spec.id);
  weaponAnchor.add(currentViewModel.group);
}

// ===== Level Lifecycle =====
function clearLevelObjects() {
  if (levelGroup) {
    scene.remove(levelGroup);
    levelGroup = null;
  }
  for (const e of enemies) scene.remove(e.mesh);
  for (const o of objectives) scene.remove(o.mesh);
  for (const p of pickups) scene.remove(p.mesh);
  for (const pr of projectiles) scene.remove(pr.mesh);
  for (const t of tracers) scene.remove(t.mesh);
  for (const pt of particles) scene.remove(pt.mesh);
  for (const dc of bulletDecals) scene.remove(dc);

  enemies = [];
  objectives = [];
  pickups = [];
  projectiles = [];
  tracers = [];
  particles = [];
  bulletDecals = [];
  colliders = [];
  radarWalls = [];
  ui.killFeed.innerHTML = '';
}

function startLevel(index) {
  currentLevelIndex = index;
  const cfg = LEVELS[index];
  currentLevelConfig = cfg;

  clearLevelObjects();
  const built = buildLevelGeometry(scene, cfg);
  levelGroup = built.group;
  colliders = built.colliders;
  radarWalls = built.radarWalls;

  // Player spawn
  player.pos.set(cfg.spawn.x, PLAYER_EYE_HEIGHT, cfg.spawn.z);
  player.vel.set(0, 0, 0);
  player.yaw = cfg.spawn.yaw || 0;
  player.pitch = 0;
  player.onGround = true;
  player.hp = Math.max(player.hp, Math.round(player.maxHp * 0.85));
  player.armor = Math.max(player.armor, Math.round(player.maxArmor * 0.65));
  player.stamina = 100;
  player.reloading = false;
  player.reloadTimer = 0;
  player.fireCooldown = 0;
  player.refillAllAmmo();

  // Mission vars
  missionTime = 0;
  missionTimer = cfg.timeLimit || cfg.surviveTime || 0;
  waveTimer = 11;
  waveIndex = 1;
  lastSecondBeep = -1;
  bossEnraged = false;
  scanTimer = 2.0;
  stats.kills = 0;
  stats.shots = 0;
  stats.hits = 0;
  stats.damageTaken = 0;

  // Objectives
  for (const od of cfg.objectives || []) {
    const builtObj = createObjectiveModel(od.kind);
    builtObj.group.position.set(od.x, 0, od.z);
    scene.add(builtObj.group);
    objectives.push({
      kind: od.kind,
      x: od.x,
      z: od.z,
      label: od.label,
      done: false,
      progress: 0,
      mesh: builtObj.group,
      beacon: builtObj.beacon,
      ring: builtObj.ring,
      light: builtObj.light,
      beepAcc: 0,
    });
  }

  // Pickups
  for (const pk of cfg.pickups || []) {
    spawnPickup(pk.kind, pk.x, pk.z);
  }

  // Enemies
  for (const ed of cfg.enemies || []) {
    spawnEnemy(ed.type, ed.x, ed.z);
  }

  rebuildViewModel();

  // UI
  ui.menuOverlay.classList.add('hidden');
  ui.pauseOverlay.classList.add('hidden');
  ui.rewardOverlay.classList.add('hidden');
  ui.gameoverOverlay.classList.add('hidden');
  ui.victoryOverlay.classList.add('hidden');
  ui.hud.classList.remove('hidden');

  ui.missionTag.textContent = cfg.tag;
  ui.missionTitle.textContent = cfg.name;
  ui.objText.textContent = cfg.objectiveText;
  ui.timer.classList.toggle('hidden', !(cfg.timeLimit || cfg.surviveTime));
  ui.bossHud.classList.toggle('hidden', cfg.mode !== 'boss');

  updateVitalsHUD();
  updateWeaponHUD();
  updateObjectiveHUD();
  updatePerksHUD();

  gameState = 'playing';
  if (ui.touchControls) {
    const showTouch = isTouchDevice || window.innerWidth <= 768;
    ui.touchControls.classList.toggle('hidden', !showTouch);
  }
  showToast(`${cfg.name}: ${cfg.objectiveText}`, 3.0);
  sound.unlock();
  requestPointerLockSafe();
}

function spawnEnemy(type, x, z) {
  const st = ENEMY_STATS[type];
  const enemy = {
    type,
    name: st.name,
    hp: st.hp,
    maxHp: st.hp,
    speed: st.speed,
    damage: st.damage,
    fireRate: st.fireRate,
    range: st.range,
    score: st.score,
    pos: new THREE.Vector3(x, 0, z),
    home: new THREE.Vector3(x, 0, z),
    yaw: Math.random() * Math.PI * 2,
    fireCooldown: 0.6 + Math.random() * 1.1,
    strafeDir: Math.random() > 0.5 ? 1 : -1,
    strafeTimer: 1.5 + Math.random() * 2,
    animPhase: Math.random() * Math.PI * 2,
    hitFlash: 0,
    alive: true,
    mesh: null,
    hpBarFill: null,
    coreMesh: null,
    leftLeg: null,
    rightLeg: null,
    leftArm: null,
    rightArm: null,
  };
  const m = createEnemyModel(type, enemy);
  m.root.position.copy(enemy.pos);
  enemy.mesh = m.root;
  enemy.hpBarFill = m.hpBarFill;
  enemy.coreMesh = m.coreMesh;
  enemy.leftLeg = m.leftLeg;
  enemy.rightLeg = m.rightLeg;
  enemy.leftArm = m.leftArm;
  enemy.rightArm = m.rightArm;
  scene.add(m.root);
  enemies.push(enemy);
  return enemy;
}

function spawnPickup(kind, x, z) {
  const mesh = createPickupModel(kind);
  mesh.position.set(x, 0.45, z);
  scene.add(mesh);
  pickups.push({ kind, x, z, mesh, taken: false, phase: Math.random() * Math.PI * 2 });
}

// ===== Collision Helpers =====
function resolveHorizontalCollision(pos, radius, height = 1.8) {
  for (const c of colliders) {
    if (c.maxY <= 0.1 || pos.y - PLAYER_EYE_HEIGHT > c.maxY) continue;
    const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
    const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      } else {
        // Inside box: push to nearest edge
        const dLeft = Math.abs(pos.x - c.minX);
        const dRight = Math.abs(c.maxX - pos.x);
        const dBack = Math.abs(pos.z - c.minZ);
        const dFront = Math.abs(c.maxZ - pos.z);
        const m = Math.min(dLeft, dRight, dBack, dFront);
        if (m === dLeft) pos.x = c.minX - radius;
        else if (m === dRight) pos.x = c.maxX + radius;
        else if (m === dBack) pos.z = c.minZ - radius;
        else pos.z = c.maxZ + radius;
      }
    }
  }
  const bound = currentLevelConfig ? currentLevelConfig.size / 2 - radius : 30;
  pos.x = Math.max(-bound, Math.min(bound, pos.x));
  pos.z = Math.max(-bound, Math.min(bound, pos.z));
  void height;
}

function hasLineOfSight(from, to) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.2) return true;
  const steps = Math.min(28, Math.ceil(dist / 1.4));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = from.x + dx * t;
    const pz = from.z + dz * t;
    for (const c of colliders) {
      if (c.maxY > 1.7 && px >= c.minX && px <= c.maxX && pz >= c.minZ && pz <= c.maxZ) {
        return false;
      }
    }
  }
  return true;
}

// ===== Weapons & Combat =====
function startReload() {
  if (player.reloading) return;
  const slot = player.slots[player.activeSlot];
  const spec = WEAPONS[slot.id];
  if (slot.mag >= spec.magSize || slot.reserve <= 0) return;
  player.reloading = true;
  player.reloadTimer = spec.reloadTime;
  sound.playReload();
  ui.reloadWrap.classList.remove('hidden');
}

const raycaster = new THREE.Raycaster();

function tryShoot() {
  if (gameState !== 'playing' || player.reloading || player.fireCooldown > 0) return;
  const slot = player.slots[player.activeSlot];
  const spec = WEAPONS[slot.id];
  if (slot.mag <= 0) {
    sound.playEmpty();
    startReload();
    return;
  }

  slot.mag--;
  player.fireCooldown = spec.fireRate;
  weaponKick = spec.id === 'shotgun' ? 0.14 : spec.id === 'plasma' ? 0.12 : 0.055;
  muzzleFlashTimer = 0.05;
  muzzleLight.intensity = spec.id === 'plasma' ? 6 : 4;
  muzzleLight.color.setHex(spec.id === 'plasma' ? 0x38bdf8 : 0xffd27d);
  player.pitch = Math.min(1.42, player.pitch + spec.recoil * 0.65);
  recoilRecover += spec.recoil * 0.55;
  screenShake = Math.max(screenShake, spec.id === 'shotgun' ? 0.09 : 0.025);

  sound.playShot(spec.id);
  stats.shots++;

  const hitMeshes = [];
  for (const e of enemies) {
    if (!e.alive) continue;
    e.mesh.traverse((child) => {
      if (child.isMesh && child.userData.enemy) hitMeshes.push(child);
    });
  }
  const worldMeshes = levelGroup ? levelGroup.children.filter((c) => c.isMesh) : [];

  const spread = mouseRight ? spec.adsSpread : spec.spread;
  let anyHit = false;
  let anyCrit = false;

  const muzzleWorld = new THREE.Vector3();
  if (currentViewModel) {
    muzzleWorld.copy(currentViewModel.muzzleLocal);
    currentViewModel.group.localToWorld(muzzleWorld);
  } else {
    camera.getWorldPosition(muzzleWorld);
  }

  for (let p = 0; p < spec.pellets; p++) {
    const sx = (Math.random() - 0.5) * spread * 2;
    const sy = (Math.random() - 0.5) * spread * 2;
    raycaster.setFromCamera(new THREE.Vector2(sx, sy), camera);
    raycaster.far = spec.range;

    const enemyHits = raycaster.intersectObjects(hitMeshes, false);
    const wallHits = raycaster.intersectObjects(worldMeshes, false);

    const wallDist = wallHits.length > 0 ? wallHits[0].distance : spec.range;
    const enemyHit = enemyHits.length > 0 && enemyHits[0].distance < wallDist ? enemyHits[0] : null;

    let endPoint = raycaster.ray.at(Math.min(wallDist, spec.range), new THREE.Vector3());

    if (enemyHit) {
      endPoint = enemyHit.point.clone();
      const target = enemyHit.object.userData.enemy;
      const zone = enemyHit.object.userData.hitZone || 'body';
      const mult = enemyHit.object.userData.damageMult || 1;
      const dmg = Math.round(spec.damage * mult * player.damageMult);
      const isCrit = zone === 'head' || zone === 'core';
      anyHit = true;
      if (isCrit) anyCrit = true;

      damageEnemy(target, dmg, isCrit, zone);
      spawnParticles(endPoint, isCrit ? 0x38bdf8 : 0xef4444, isCrit ? 8 : 5, 5.5);

      if (spec.splashRadius) {
        applySplashDamage(endPoint, spec.splashRadius, Math.round(spec.damage * 0.6), target);
        spawnParticles(endPoint, 0x38bdf8, 16, 8);
      }
    } else if (wallHits.length > 0) {
      const hit = wallHits[0];
      const worldNormal = hit.face
        ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize()
        : new THREE.Vector3(0, 1, 0);
      spawnBulletDecal(endPoint, worldNormal, spec.id === 'plasma' ? 0.34 : 0.16);
      spawnParticles(endPoint, spec.id === 'plasma' ? 0x38bdf8 : 0xfde68a, spec.id === 'plasma' ? 14 : 5, 5.2);
      spawnParticles(endPoint, 0x9ca3af, 3, 2.4); // concrete dust puff
      if (spec.splashRadius) {
        applySplashDamage(endPoint, spec.splashRadius, Math.round(spec.damage * 0.65), null);
      }
    }

    spawnTracer(muzzleWorld, endPoint, spec.tracerColor, spec.id === 'plasma' ? 0.045 : 0.016);
  }

  if (anyHit) {
    stats.hits++;
    triggerHitmarker(anyCrit);
    sound.playHit(anyCrit);
  }

  updateWeaponHUD();
  if (slot.mag <= 0 && slot.reserve > 0) startReload();
}

const bulletDecalGeo = new THREE.PlaneGeometry(1, 1);
let bulletDecalMat = null;
function spawnBulletDecal(point, normal, size = 0.16) {
  if (!bulletDecalMat) {
    bulletDecalMat = new THREE.MeshBasicMaterial({
      map: getTexture('bullet_hole'),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
  }
  const mesh = new THREE.Mesh(bulletDecalGeo, bulletDecalMat);
  mesh.scale.set(size, size, 1);
  mesh.position.copy(point).addScaledVector(normal, 0.015);
  mesh.lookAt(point.clone().add(normal));
  mesh.rotateZ(Math.random() * Math.PI * 2);
  scene.add(mesh);
  bulletDecals.push(mesh);
  if (bulletDecals.length > 90) {
    const old = bulletDecals.shift();
    scene.remove(old);
  }
}

function applySplashDamage(center, radius, maxDmg, excludeEnemy) {
  for (const e of enemies) {
    if (!e.alive || e === excludeEnemy) continue;
    const ep = e.pos.clone().setY(e.type === 'boss' ? 2.1 : 1.2);
    const d = ep.distanceTo(center);
    if (d < radius) {
      const dmg = Math.round(maxDmg * (1 - d / radius));
      if (dmg > 0) damageEnemy(e, dmg, false, 'splash');
    }
  }
}

function damageEnemy(enemy, dmg, isCrit = false, zone = 'body') {
  if (!enemy.alive) return;
  enemy.hp -= dmg;
  enemy.hitFlash = 0.14;

  if (enemy.type === 'boss' && !bossEnraged && enemy.hp <= enemy.maxHp * 0.5) {
    bossEnraged = true;
    showToast('ВНИМАНИЕ: Энергоядро босса перегружено! Призваны дроны!', 3.2);
    sound.playWaveHorn();
    spawnEnemy('drone', -14, -14);
    spawnEnemy('drone', 14, -14);
    spawnEnemy('drone', 0, -20);
  }

  if (enemy.hp <= 0) {
    enemy.alive = false;
    enemy.hp = 0;
    stats.kills++;
    stats.totalKills++;
    sound.playKill();
    const label = zone === 'core' ? 'ЯДРО' : zone === 'head' ? 'ГОЛОВА' : 'УБИТ';
    addKillFeed(`${enemy.name} [${label}]`, isCrit);
    spawnParticles(enemy.pos.clone().setY(enemy.type === 'boss' ? 2.2 : 1.2), enemy.type === 'boss' ? 0x38bdf8 : 0xf97316, enemy.type === 'boss' ? 40 : 14, enemy.type === 'boss' ? 11 : 6.5);
    if (enemy.type === 'boss') sound.playExplosion();
    scene.remove(enemy.mesh);
    // Small chance to drop medkit or ammo on kill
    if (Math.random() < 0.22 && enemy.type !== 'boss') {
      spawnPickup(Math.random() < 0.5 ? 'ammo' : 'health', enemy.pos.x, enemy.pos.z);
    }
    checkMissionProgress();
  }
  updateObjectiveHUD();
}

function triggerHitmarker(isCrit = false) {
  hitmarkerTimer = 0.14;
  ui.hitmarker.classList.add('show');
  ui.hitmarker.classList.toggle('crit', isCrit);
}

function damagePlayer(amount, sourcePos = null) {
  if (gameState !== 'playing') return;
  let dmg = amount;
  stats.damageTaken += dmg;
  if (player.armor > 0) {
    const absorbed = Math.min(player.armor, Math.round(dmg * 0.65));
    player.armor -= absorbed;
    dmg -= absorbed;
  }
  player.hp = Math.max(0, player.hp - dmg);
  damageFlash = 0.85;
  screenShake = Math.max(screenShake, 0.08);
  sound.playPlayerDamage();

  if (sourcePos) {
    const toSrc = new THREE.Vector2(sourcePos.x - player.pos.x, sourcePos.z - player.pos.z);
    const forward = new THREE.Vector2(-Math.sin(player.yaw), -Math.cos(player.yaw));
    const right = new THREE.Vector2(Math.cos(player.yaw), -Math.sin(player.yaw));
    const fDot = toSrc.clone().normalize().dot(forward);
    const rDot = toSrc.clone().normalize().dot(right);
    if (fDot > 0.45) flashArc('top');
    else if (fDot < -0.45) flashArc('bottom');
    if (rDot > 0.45) flashArc('right');
    else if (rDot < -0.45) flashArc('left');
  }

  updateVitalsHUD();
  if (player.hp <= 0) {
    triggerGameOver('Оперативник выбыл из строя');
  }
}

function flashArc(dir) {
  const arc = ui.dmgArcs[dir];
  if (!arc) return;
  arc.style.opacity = '0.9';
  setTimeout(() => {
    arc.style.opacity = '0';
  }, 280);
}

function throwGrenade() {
  if (player.grenades <= 0) {
    showToast('Нет гранат!', 1.2);
    return;
  }
  player.grenades--;
  updateWeaponHUD();

  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const pos = camera.position.clone().addScaledVector(dir, 0.7);
  const vel = dir.multiplyScalar(17.5);
  vel.y += 4.2;

  const gm = createGrenadeMesh();
  gm.group.position.copy(pos);
  scene.add(gm.group);

  projectiles.push({
    kind: 'grenade',
    mesh: gm.group,
    led: gm.led,
    pos,
    vel,
    life: 2.0,
    radius: 0.14,
  });
}

function triggerScanner() {
  scanActiveUntil = clockTime + 4.5;
  ui.scanPulse.classList.add('active');
  sound.playScan();
  setTimeout(() => ui.scanPulse.classList.remove('active'), 1100);
}

// ===== VFX =====
function spawnTracer(start, end, color, radius = 0.016) {
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  if (len < 0.2) return;
  const geo = new THREE.CylinderGeometry(radius, radius, len, 5);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(start).addScaledVector(dir, 0.5);
  mesh.lookAt(end);
  scene.add(mesh);
  tracers.push({ mesh, life: 0.075, maxLife: 0.075 });
}

function spawnParticles(pos, color, count = 8, speed = 5) {
  const geo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    const vel = new THREE.Vector3(
      (Math.random() - 0.5) * speed * 2,
      Math.random() * speed * 1.1 + 1.5,
      (Math.random() - 0.5) * speed * 2
    );
    scene.add(mesh);
    particles.push({ mesh, vel, life: 0.35 + Math.random() * 0.3, maxLife: 0.65 });
  }
}

// ===== Mission Logic =====
function checkMissionProgress() {
  const cfg = currentLevelConfig;
  if (!cfg || gameState !== 'playing') return;

  const aliveEnemies = enemies.filter((e) => e.alive);

  if (cfg.mode === 'recon') {
    const doneCount = objectives.filter((o) => o.done).length;
    if (doneCount === objectives.length && aliveEnemies.length === 0) {
      completeMission();
    }
  } else if (cfg.mode === 'defuse') {
    const doneCount = objectives.filter((o) => o.done).length;
    if (doneCount === objectives.length) {
      completeMission();
    }
  } else if (cfg.mode === 'boss') {
    const bossAlive = aliveEnemies.some((e) => e.type === 'boss');
    if (!bossAlive && aliveEnemies.length === 0) {
      completeMission();
    } else if (!bossAlive) {
      showToast('Босс уничтожен! Добейте оставшихся дронов!', 2.5);
    }
  }
}

function completeMission() {
  if (gameState !== 'playing') return;
  stats.totalTime += missionTime;
  sound.playObjectiveDone();
  exitPointerLockSafe();

  if (currentLevelIndex >= LEVELS.length - 1) {
    gameState = 'victory';
    ui.hud.classList.add('hidden');
    ui.victoryOverlay.classList.remove('hidden');
    const acc = stats.shots > 0 ? Math.round((stats.hits / stats.shots) * 100) : 0;
    ui.victoryStats.innerHTML = `
      <div class="stat-pill">Всего убийств: <b>${stats.totalKills}</b></div>
      <div class="stat-pill">Время кампании: <b>${formatTime(stats.totalTime)}</b></div>
      <div class="stat-pill">Точность: <b>${acc}%</b></div>
    `;
    return;
  }

  gameState = 'reward';
  ui.hud.classList.add('hidden');
  ui.rewardOverlay.classList.remove('hidden');

  const acc = stats.shots > 0 ? Math.round((stats.hits / stats.shots) * 100) : 0;
  ui.rewardStats.innerHTML = `
    <div class="stat-pill">Время: <b>${formatTime(missionTime)}</b></div>
    <div class="stat-pill">Ликвидировано: <b>${stats.kills}</b></div>
    <div class="stat-pill">Точность: <b>${acc}%</b></div>
    <div class="stat-pill">Получено урона: <b>${Math.round(stats.damageTaken)}</b></div>
  `;

  const choices = getRewardChoices(currentLevelIndex, player);
  ui.rewardGrid.innerHTML = '';
  for (const ch of choices) {
    const card = document.createElement('button');
    card.className = `reward-card ${ch.category}`;
    card.innerHTML = `
      <div class="rc-tag">${ch.tag}</div>
      <div class="rc-title">${ch.title}</div>
      <div class="rc-desc">${ch.desc}</div>
      <div class="rc-meta">${ch.meta}</div>
      <div class="rc-cta">ВЫБРАТЬ НАГРАДУ</div>
    `;
    card.addEventListener('click', () => {
      ch.apply(player);
      sound.playRewardSelect();
      startLevel(currentLevelIndex + 1);
    });
    ui.rewardGrid.appendChild(card);
  }
}

function triggerGameOver(reason) {
  gameState = 'gameover';
  exitPointerLockSafe();
  ui.hud.classList.add('hidden');
  ui.gameoverOverlay.classList.remove('hidden');
  ui.gameoverReason.textContent = reason;
  ui.gameoverStats.innerHTML = `
    <div class="stat-pill">Миссия: <b>${currentLevelConfig ? currentLevelConfig.name : '-'}</b></div>
    <div class="stat-pill">Убийств: <b>${stats.kills}</b></div>
    <div class="stat-pill">Время: <b>${formatTime(missionTime)}</b></div>
  `;
}

function pauseGame() {
  if (gameState !== 'playing') return;
  gameState = 'paused';
  mouseLeft = false;
  mouseRight = false;
  ui.pauseInfo.textContent = `${currentLevelConfig.tag} — ${currentLevelConfig.name}`;
  ui.pauseOverlay.classList.remove('hidden');
}

function resumeGame() {
  if (gameState !== 'paused') return;
  ui.pauseOverlay.classList.add('hidden');
  gameState = 'playing';
  requestPointerLockSafe();
}

// ===== HUD Updates =====
function updateVitalsHUD() {
  const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
  const arPct = Math.max(0, Math.min(100, (player.armor / player.maxArmor) * 100));
  ui.hpFill.style.width = `${hpPct}%`;
  ui.hpFill.classList.toggle('low', hpPct < 30);
  ui.hpValue.textContent = Math.ceil(player.hp);
  ui.armorFill.style.width = `${arPct}%`;
  ui.armorValue.textContent = Math.ceil(player.armor);
  ui.staminaFill.style.width = `${player.stamina}%`;
  ui.lowHpVignette.classList.toggle('active', hpPct < 28 && gameState === 'playing');
}

function updateWeaponHUD() {
  const slot = player.slots[player.activeSlot];
  const spec = WEAPONS[slot.id];
  ui.weaponName.textContent = spec.name;
  ui.ammoMag.textContent = slot.mag;
  ui.ammoMag.classList.toggle('low', slot.mag <= Math.max(3, Math.ceil(spec.magSize * 0.2)));
  ui.ammoRes.textContent = slot.reserve;
  ui.grenades.textContent = player.grenades;

  const slotEls = ui.weaponSlots.querySelectorAll('.slot');
  slotEls.forEach((sEl, idx) => {
    sEl.classList.toggle('active', idx === player.activeSlot);
    const nameEl = el(`slot-name-${idx}`);
    if (nameEl) nameEl.textContent = WEAPONS[player.slots[idx].id].shortName;
  });
}

function updatePerksHUD() {
  ui.perkRow.innerHTML = '';
  for (const p of player.perks) {
    const b = document.createElement('span');
    b.className = 'perk-badge';
    b.textContent = p;
    ui.perkRow.appendChild(b);
  }
}

function updateObjectiveHUD() {
  const cfg = currentLevelConfig;
  if (!cfg) return;
  const alive = enemies.filter((e) => e.alive);
  ui.enemiesLeft.textContent = `Враги на локации: ${alive.length}`;

  if (cfg.mode === 'recon') {
    const done = objectives.filter((o) => o.done).length;
    ui.objCounter.textContent = `Серверы: ${done} / ${objectives.length}`;
  } else if (cfg.mode === 'defuse') {
    const done = objectives.filter((o) => o.done).length;
    ui.objCounter.textContent = `Бомбы: ${done} / ${objectives.length}`;
    ui.timer.textContent = formatTime(missionTimer);
    ui.timer.classList.toggle('urgent', missionTimer <= 25);
  } else if (cfg.mode === 'defense') {
    ui.objCounter.textContent = `Волна ${waveIndex} • Удержание`;
    ui.timer.textContent = formatTime(missionTimer);
    ui.timer.classList.toggle('urgent', missionTimer <= 15);
  } else if (cfg.mode === 'boss') {
    const boss = enemies.find((e) => e.type === 'boss');
    const drones = alive.filter((e) => e.type === 'drone').length;
    ui.objCounter.textContent = boss && boss.alive ? `Босс активен • Дроны: ${drones}` : `Добейте дронов: ${drones}`;
    if (boss && boss.alive) {
      const pct = Math.max(0, (boss.hp / boss.maxHp) * 100);
      ui.bossBarFill.style.width = `${pct}%`;
      ui.bossHpText.textContent = `${Math.ceil(pct)}%`;
    } else {
      ui.bossBarFill.style.width = '0%';
      ui.bossHpText.textContent = '0%';
    }
  }
}

// ===== Radar / Minimap =====
function drawRadar() {
  const w = radarCanvas.width;
  const h = radarCanvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const r = w / 2 - 4;
  const range = player.radarRange;
  const scale = r / range;

  radarCtx.clearRect(0, 0, w, h);
  radarCtx.save();
  radarCtx.beginPath();
  radarCtx.arc(cx, cy, r, 0, Math.PI * 2);
  radarCtx.clip();

  // Background grid rings
  radarCtx.fillStyle = 'rgba(6, 13, 24, 0.9)';
  radarCtx.fillRect(0, 0, w, h);
  radarCtx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  radarCtx.lineWidth = 1;
  for (const frac of [0.33, 0.66, 1]) {
    radarCtx.beginPath();
    radarCtx.arc(cx, cy, r * frac, 0, Math.PI * 2);
    radarCtx.stroke();
  }

  // Sweep wedge
  const sweepAng = (clockTime * 1.9) % (Math.PI * 2);
  radarCtx.fillStyle = 'rgba(56, 189, 248, 0.12)';
  radarCtx.beginPath();
  radarCtx.moveTo(cx, cy);
  radarCtx.arc(cx, cy, r, sweepAng, sweepAng + 0.55);
  radarCtx.closePath();
  radarCtx.fill();

  const cos = Math.cos(player.yaw);
  const sin = Math.sin(player.yaw);
  const toRadar = (wx, wz) => {
    const dx = wx - player.pos.x;
    const dz = wz - player.pos.z;
    // Rotate so player forward (-Z when yaw=0) points UP on radar
    const rx = dx * cos - dz * sin;
    const ry = dx * sin + dz * cos;
    return { x: cx + rx * scale, y: cy + ry * scale };
  };

  // Walls
  radarCtx.fillStyle = 'rgba(148, 163, 184, 0.35)';
  for (const wall of radarWalls) {
    const p = toRadar(wall.x, wall.z);
    if (Math.hypot(p.x - cx, p.y - cy) > r + 24) continue;
    radarCtx.save();
    radarCtx.translate(p.x, p.y);
    radarCtx.rotate(player.yaw);
    radarCtx.fillRect((-wall.w * scale) / 2, (-wall.d * scale) / 2, wall.w * scale, wall.d * scale);
    radarCtx.restore();
  }

  // FOV cone
  radarCtx.fillStyle = 'rgba(56, 189, 248, 0.14)';
  radarCtx.beginPath();
  radarCtx.moveTo(cx, cy);
  radarCtx.arc(cx, cy, r * 0.65, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55);
  radarCtx.closePath();
  radarCtx.fill();

  // Pickups
  for (const pk of pickups) {
    if (pk.taken) continue;
    const p = toRadar(pk.x, pk.z);
    if (Math.hypot(p.x - cx, p.y - cy) > r - 3) continue;
    radarCtx.fillStyle = pk.kind === 'health' ? '#22c55e' : pk.kind === 'armor' ? '#38bdf8' : '#f59e0b';
    radarCtx.fillRect(p.x - 2, p.y - 2, 4, 4);
  }

  // Objectives
  for (const obj of objectives) {
    if (obj.done) continue;
    const p = toRadar(obj.x, obj.z);
    const d = Math.hypot(p.x - cx, p.y - cy);
    const clamped = d > r - 7 ? (r - 7) / d : 1;
    const ox = cx + (p.x - cx) * clamped;
    const oy = cy + (p.y - cy) * clamped;
    radarCtx.save();
    radarCtx.translate(ox, oy);
    radarCtx.rotate(Math.PI / 4);
    radarCtx.fillStyle = obj.kind === 'bomb' ? '#f59e0b' : '#38bdf8';
    radarCtx.fillRect(-4, -4, 8, 8);
    radarCtx.restore();
  }

  // Enemies
  const scanBoost = clockTime < scanActiveUntil;
  for (const e of enemies) {
    if (!e.alive) continue;
    const p = toRadar(e.pos.x, e.pos.z);
    const d = Math.hypot(p.x - cx, p.y - cy);
    if (d > r - 4 && !scanBoost && e.type !== 'boss') continue;
    const clamped = d > r - 5 ? (r - 5) / d : 1;
    const ex = cx + (p.x - cx) * clamped;
    const ey = cy + (p.y - cy) * clamped;
    radarCtx.beginPath();
    radarCtx.arc(ex, ey, e.type === 'boss' ? 6 : scanBoost ? 4 : 3.2, 0, Math.PI * 2);
    radarCtx.fillStyle = e.type === 'boss' ? '#f97316' : scanBoost ? '#fde047' : '#ef4444';
    radarCtx.fill();
    if (e.type === 'boss' || scanBoost) {
      radarCtx.strokeStyle = '#fff';
      radarCtx.lineWidth = 1;
      radarCtx.stroke();
    }
  }

  // Player dot
  radarCtx.fillStyle = '#fff';
  radarCtx.beginPath();
  radarCtx.moveTo(cx, cy - 5);
  radarCtx.lineTo(cx - 4, cy + 4);
  radarCtx.lineTo(cx + 4, cy + 4);
  radarCtx.closePath();
  radarCtx.fill();

  radarCtx.restore();

  // Compass letter
  const deg = (((-player.yaw * 180) / Math.PI) % 360 + 360) % 360;
  const dirs = ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'];
  ui.radarCompass.textContent = dirs[Math.round(deg / 45) % 8];
}

// ===== Main Update Loop =====
function update(dt) {
  clockTime += dt;

  if (gameState !== 'playing') return;

  missionTime += dt;

  // Player Movement (Keyboard + Mobile Virtual Joystick)
  const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  const wish = new THREE.Vector3();
  if (keys.has('KeyW') || keys.has('ArrowUp')) wish.add(forward);
  if (keys.has('KeyS') || keys.has('ArrowDown')) wish.sub(forward);
  if (keys.has('KeyD') || keys.has('ArrowRight')) wish.add(right);
  if (keys.has('KeyA') || keys.has('ArrowLeft')) wish.sub(right);
  if (Math.abs(touchMove.y) > 0.08) wish.addScaledVector(forward, -touchMove.y);
  if (Math.abs(touchMove.x) > 0.08) wish.addScaledVector(right, touchMove.x);
  if (wish.lengthSq() > 1) wish.normalize();

  const wantsSprint = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && wish.lengthSq() > 0 && !mouseRight;
  const sprinting = wantsSprint && player.stamina > 4;
  if (sprinting) {
    player.stamina = Math.max(0, player.stamina - 24 * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + 18 * player.staminaRegenMult * dt);
  }

  const moveSpeed = (sprinting ? 10.6 : mouseRight ? 4.8 : 6.9) * player.speedMult;
  player.vel.x = THREE.MathUtils.lerp(player.vel.x, wish.x * moveSpeed, Math.min(1, dt * 12));
  player.vel.z = THREE.MathUtils.lerp(player.vel.z, wish.z * moveSpeed, Math.min(1, dt * 12));

  if (keys.has('Space') && player.onGround) {
    player.vel.y = JUMP_VEL;
    player.onGround = false;
  }

  player.vel.y -= GRAVITY * dt;
  player.pos.addScaledVector(player.vel, dt);

  if (player.pos.y <= PLAYER_EYE_HEIGHT) {
    player.pos.y = PLAYER_EYE_HEIGHT;
    player.vel.y = 0;
    player.onGround = true;
  }

  resolveHorizontalCollision(player.pos, PLAYER_RADIUS);

  // Footsteps & headbob
  const horizSpeed = Math.hypot(player.vel.x, player.vel.z);
  let bobY = 0;
  let bobX = 0;
  if (player.onGround && horizSpeed > 0.8) {
    bobPhase += dt * (sprinting ? 13 : 9.2);
    bobY = Math.sin(bobPhase) * (sprinting ? 0.06 : 0.035);
    bobX = Math.cos(bobPhase * 0.5) * 0.02;
    footstepTimer -= dt;
    if (footstepTimer <= 0) {
      sound.playFootstep(sprinting);
      footstepTimer = sprinting ? 0.3 : 0.44;
    }
  } else {
    bobPhase = 0;
  }

  // Smooth recoil recovery
  if (recoilRecover > 0) {
    const rec = Math.min(recoilRecover, dt * 0.14);
    player.pitch -= rec;
    recoilRecover -= rec;
  }

  // Screen shake
  const shX = screenShake > 0 ? (Math.random() - 0.5) * screenShake * 0.4 : 0;
  const shY = screenShake > 0 ? (Math.random() - 0.5) * screenShake * 0.4 : 0;
  screenShake = Math.max(0, screenShake - dt * 0.35);

  camera.position.set(player.pos.x + bobX, player.pos.y + bobY, player.pos.z);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = player.yaw + shX;
  camera.rotation.x = player.pitch + shY;

  // ADS FOV zoom
  const spec = getCurrentWeaponSpec();
  const targetFov = mouseRight ? spec.adsFov : sprinting ? BASE_FOV + 5 : BASE_FOV;
  camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 11));
  camera.updateProjectionMatrix();
  ui.crosshair.classList.toggle('ads', mouseRight);

  // Viewmodel animation
  if (currentViewModel) {
    const targetPos = mouseRight ? currentViewModel.adsOffset : currentViewModel.baseOffset;
    weaponKick = THREE.MathUtils.lerp(weaponKick, 0, Math.min(1, dt * 14));
    const reloadTilt = player.reloading ? 0.42 : 0;
    const reloadDrop = player.reloading ? -0.11 : 0;
    currentViewModel.group.position.x = THREE.MathUtils.lerp(currentViewModel.group.position.x, targetPos.x + bobX * 0.5, dt * 12);
    currentViewModel.group.position.y = THREE.MathUtils.lerp(currentViewModel.group.position.y, targetPos.y + bobY * 0.45 + reloadDrop, dt * 12);
    currentViewModel.group.position.z = THREE.MathUtils.lerp(currentViewModel.group.position.z, targetPos.z + weaponKick, dt * 16);
    currentViewModel.group.rotation.x = THREE.MathUtils.lerp(currentViewModel.group.rotation.x, weaponKick * 1.4 - reloadTilt, dt * 14);
    currentViewModel.group.rotation.z = THREE.MathUtils.lerp(currentViewModel.group.rotation.z, reloadTilt * 0.6, dt * 10);

    if (muzzleFlashTimer > 0) {
      muzzleFlashTimer -= dt;
      currentViewModel.flash.material.opacity = 1;
      currentViewModel.flash.material.rotation = Math.random() * Math.PI * 2;
    } else {
      currentViewModel.flash.material.opacity = 0;
      muzzleLight.intensity = 0;
    }
  }

  // Firing & Reloading
  if (player.fireCooldown > 0) player.fireCooldown -= dt;
  if ((mouseLeft || touchFireHeld) && spec.auto && !player.reloading) {
    tryShoot();
  }
  if (player.reloading) {
    player.reloadTimer -= dt;
    const pct = Math.min(100, Math.max(0, (1 - player.reloadTimer / spec.reloadTime) * 100));
    ui.reloadBarFill.style.width = `${pct}%`;
    if (player.reloadTimer <= 0) {
      const slot = player.slots[player.activeSlot];
      const need = spec.magSize - slot.mag;
      const take = Math.min(need, slot.reserve);
      slot.mag += take;
      slot.reserve -= take;
      player.reloading = false;
      ui.reloadWrap.classList.add('hidden');
      sound.playReloadDone();
      updateWeaponHUD();
    }
  }

  // Auto scanner pulse if perk unlocked
  if (player.hasScanner) {
    scanTimer -= dt;
    if (scanTimer <= 0) {
      triggerScanner();
      scanTimer = 8.5;
    }
  }

  // Mission timers (Defuse & Defense)
  const cfg = currentLevelConfig;
  if (cfg.mode === 'defuse') {
    missionTimer -= dt;
    const s = Math.ceil(missionTimer);
    if (s !== lastSecondBeep && s <= 20 && s > 0) {
      lastSecondBeep = s;
      sound.playTimerBeep(s <= 10);
    }
    if (missionTimer <= 0) {
      triggerGameOver('Бомба детонировала! Время вышло.');
      return;
    }
    updateObjectiveHUD();
  } else if (cfg.mode === 'defense') {
    missionTimer -= dt;
    waveTimer -= dt;
    if (waveTimer <= 0 && missionTimer > 6) {
      waveIndex++;
      waveTimer = Math.max(10, 15 - waveIndex * 1.1);
      sound.playWaveHorn();
      showToast(`ВОЛНА ${waveIndex}! Удерживайте центр управления!`, 2.4);
      const spawns = cfg.waveSpawns || [];
      const count = 2 + Math.min(4, Math.floor(waveIndex * 0.8));
      for (let i = 0; i < count; i++) {
        const sp = spawns[(i + waveIndex) % spawns.length];
        const type = Math.random() < 0.32 ? 'armored' : 'fast';
        spawnEnemy(type, sp.x + (Math.random() - 0.5) * 3, sp.z + (Math.random() - 0.5) * 3);
      }
    }
    if (missionTimer <= 0) {
      completeMission();
      return;
    }
    updateObjectiveHUD();
  }

  // Objectives interaction (E key)
  let promptObj = null;
  for (const obj of objectives) {
    if (obj.done) {
      if (obj.beacon) obj.beacon.visible = false;
      if (obj.ring) obj.ring.material.color.setHex(0x22c55e);
      if (obj.light) obj.light.color.setHex(0x22c55e);
      continue;
    }
    if (obj.beacon) {
      obj.beacon.rotation.y += dt * 2.1;
      obj.beacon.position.y = (obj.kind === 'server' ? 2.95 : obj.kind === 'console' ? 2.05 : 1.65) + Math.sin(clockTime * 3.5) * 0.14;
    }
    if (obj.kind === 'server' || obj.kind === 'bomb') {
      const dist = Math.hypot(player.pos.x - obj.x, player.pos.z - obj.z);
      if (dist < 3.4) promptObj = obj;
    }
  }

  if (promptObj) {
    ui.interactPrompt.classList.remove('hidden');
    ui.interactText.textContent = promptObj.label;
    if (keys.has('KeyE') || touchEHeld) {
      const dur = cfg.interactDuration || 2.5;
      promptObj.progress += dt / dur;
      promptObj.beepAcc += dt;
      if (promptObj.beepAcc > 0.32) {
        promptObj.beepAcc = 0;
        sound.playInteractTick(promptObj.progress);
      }
      if (promptObj.progress >= 1) {
        promptObj.progress = 1;
        promptObj.done = true;
        sound.playObjectiveDone();
        showToast(
          promptObj.kind === 'server' ? 'Данные успешно скачаны!' : 'Бомба обезврежена!',
          2.2
        );
        updateObjectiveHUD();
        checkMissionProgress();
      }
    } else {
      promptObj.progress = Math.max(0, promptObj.progress - dt * 0.9);
    }
    ui.interactBarFill.style.width = `${promptObj.progress * 100}%`;
  } else {
    ui.interactPrompt.classList.add('hidden');
  }

  // Pickups
  for (const pk of pickups) {
    if (pk.taken) continue;
    pk.phase += dt * 2.5;
    pk.mesh.rotation.y += dt * 1.4;
    pk.mesh.position.y = 0.5 + Math.sin(pk.phase) * 0.12;
    const d = Math.hypot(player.pos.x - pk.x, player.pos.z - pk.z);
    if (d < 1.6) {
      if (pk.kind === 'health' && player.hp < player.maxHp) {
        player.hp = Math.min(player.maxHp, player.hp + 38);
        pk.taken = true;
        showToast('+38 HP (Аптечка)', 1.4);
      } else if (pk.kind === 'armor' && player.armor < player.maxArmor) {
        player.armor = Math.min(player.maxArmor, player.armor + 35);
        pk.taken = true;
        showToast('+35 Броня', 1.4);
      } else if (pk.kind === 'ammo') {
        player.refillAllAmmo();
        pk.taken = true;
        showToast('Боеприпасы пополнены', 1.4);
      }
      if (pk.taken) {
        sound.playPickup();
        scene.remove(pk.mesh);
        updateVitalsHUD();
        updateWeaponHUD();
      }
    }
  }

  // Enemies AI
  updateEnemies(dt);

  // Projectiles (grenades & boss plasma orbs)
  updateProjectiles(dt);

  // Tracers & Particles
  for (let i = tracers.length - 1; i >= 0; i--) {
    const t = tracers[i];
    t.life -= dt;
    t.mesh.material.opacity = Math.max(0, t.life / t.maxLife);
    if (t.life <= 0) {
      scene.remove(t.mesh);
      tracers.splice(i, 1);
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life -= dt;
    pt.vel.y -= 14 * dt;
    pt.mesh.position.addScaledVector(pt.vel, dt);
    if (pt.mesh.position.y < 0.05) {
      pt.mesh.position.y = 0.05;
      pt.vel.y *= -0.35;
    }
    pt.mesh.material.opacity = Math.max(0, pt.life / pt.maxLife);
    if (pt.life <= 0) {
      scene.remove(pt.mesh);
      particles.splice(i, 1);
    }
  }

  // Hitmarker / toast / vignette fade
  if (hitmarkerTimer > 0) {
    hitmarkerTimer -= dt;
    if (hitmarkerTimer <= 0) ui.hitmarker.classList.remove('show');
  }
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) ui.toast.classList.add('hidden');
  }
  if (damageFlash > 0) {
    damageFlash = Math.max(0, damageFlash - dt * 2.4);
    ui.damageVignette.style.opacity = String(damageFlash);
  }

  updateVitalsHUD();
  drawRadar();
}

function updateEnemies(dt) {
  for (const e of enemies) {
    if (!e.alive) continue;
    const dx = player.pos.x - e.pos.x;
    const dz = player.pos.z - e.pos.z;
    const dist = Math.hypot(dx, dz);
    const angleToPlayer = Math.atan2(dx, dz);

    const hasLOS = dist < e.range + 6 && hasLineOfSight(e.pos, player.pos);
    e.yaw = angleToPlayer;
    e.mesh.rotation.y = e.yaw;

    // Movement
    let moveX = 0;
    let moveZ = 0;
    e.strafeTimer -= dt;
    if (e.strafeTimer <= 0) {
      e.strafeTimer = 1.6 + Math.random() * 1.8;
      e.strafeDir = -e.strafeDir;
    }

    const dirX = dist > 0.01 ? dx / dist : 0;
    const dirZ = dist > 0.01 ? dz / dist : 0;
    const sideX = -dirZ * e.strafeDir;
    const sideZ = dirX * e.strafeDir;

    const preferredDist = e.type === 'fast' ? 5 : e.type === 'drone' ? 11 : e.type === 'boss' ? 13 : 10;

    if (e.type === 'drone') {
      // Hover & orbit
      e.animPhase += dt * 3;
      e.mesh.position.y = Math.sin(e.animPhase) * 0.25;
      if (e.mesh.userData.rotors) {
        for (const r of e.mesh.userData.rotors) r.rotation.y += dt * 22;
      }
      if (dist > preferredDist + 2) {
        moveX = dirX * e.speed;
        moveZ = dirZ * e.speed;
      } else {
        moveX = sideX * e.speed * 0.85;
        moveZ = sideZ * e.speed * 0.85;
      }
    } else if (dist > preferredDist || !hasLOS) {
      moveX = dirX * e.speed + sideX * (hasLOS ? 0.5 : 1.4);
      moveZ = dirZ * e.speed + sideZ * (hasLOS ? 0.5 : 1.4);
    } else if (e.type !== 'boss') {
      moveX = sideX * e.speed * 0.55;
      moveZ = sideZ * e.speed * 0.55;
    }

    e.pos.x += moveX * dt;
    e.pos.z += moveZ * dt;
    resolveHorizontalCollision(e.pos, e.type === 'boss' ? 1.4 : 0.58);
    e.mesh.position.x = e.pos.x;
    e.mesh.position.z = e.pos.z;

    // Simple leg animation
    if (e.leftLeg && e.rightLeg && Math.hypot(moveX, moveZ) > 0.3) {
      e.animPhase += dt * (e.type === 'fast' ? 11 : 6.5);
      e.leftLeg.rotation.x = Math.sin(e.animPhase) * 0.45;
      e.rightLeg.rotation.x = -Math.sin(e.animPhase) * 0.45;
    }

    // Boss core pulse
    if (e.coreMesh) {
      const pulse = 1 + Math.sin(clockTime * (bossEnraged ? 12 : 6)) * 0.08;
      e.coreMesh.scale.setScalar(pulse);
      if (bossEnraged && e.coreMesh.material) {
        e.coreMesh.material.color.setHex(0xf97316);
        e.coreMesh.material.emissive.setHex(0xef4444);
        if (e.mesh.userData.coreLight) e.mesh.userData.coreLight.color.setHex(0xef4444);
      }
    }

    // HP bar billboard
    if (e.hpBarFill) {
      e.hpBarFill.scale.x = Math.max(0.01, e.hp / e.maxHp);
      e.hpBarFill.parent.lookAt(camera.position);
    }

    // Shooting
    e.fireCooldown -= dt;
    if (hasLOS && dist < e.range && e.fireCooldown <= 0) {
      e.fireCooldown = e.fireRate * (e.type === 'boss' && bossEnraged ? 0.68 : 1);
      const origin = e.pos.clone().setY(e.type === 'boss' ? 2.4 : e.type === 'drone' ? 2.35 : 1.35);

      if (e.type === 'boss') {
        sound.playEnemyShot(dist, true);
        // Fire glowing plasma orb toward player
        const target = player.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, -0.1, (Math.random() - 0.5) * 1.4));
        const vel = target.sub(origin).normalize().multiplyScalar(bossEnraged ? 23 : 19);
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.28, 10, 10),
          new THREE.MeshBasicMaterial({ color: bossEnraged ? 0xef4444 : 0x38bdf8 })
        );
        orb.position.copy(origin);
        scene.add(orb);
        projectiles.push({ kind: 'orb', mesh: orb, pos: origin, vel, life: 3.5, damage: e.damage });
      } else {
        sound.playEnemyShot(dist, e.type === 'armored');
        const hitChance = Math.max(0.22, 0.72 - dist * 0.014);
        const targetPt = player.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, -0.15, (Math.random() - 0.5) * 0.8));
        spawnTracer(origin, targetPt, e.type === 'armored' ? 0xf59e0b : 0xf87171, 0.018);
        if (Math.random() < hitChance) {
          damagePlayer(e.damage, e.pos);
        }
      }
    }
  }
}

function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    pr.life -= dt;

    if (pr.kind === 'grenade') {
      pr.vel.y -= GRAVITY * dt;
      pr.pos.addScaledVector(pr.vel, dt);
      if (pr.pos.y < 0.14) {
        pr.pos.y = 0.14;
        pr.vel.y *= -0.45;
        pr.vel.x *= 0.72;
        pr.vel.z *= 0.72;
      }
      // Bounce off walls
      for (const c of colliders) {
        if (pr.pos.y < c.maxY && pr.pos.x > c.minX - 0.2 && pr.pos.x < c.maxX + 0.2 && pr.pos.z > c.minZ - 0.2 && pr.pos.z < c.maxZ + 0.2) {
          pr.vel.x *= -0.5;
          pr.vel.z *= -0.5;
          break;
        }
      }
      pr.mesh.position.copy(pr.pos);
      pr.led.visible = Math.sin(clockTime * 22) > 0;

      if (pr.life <= 0) {
        sound.playExplosion();
        spawnParticles(pr.pos, 0xf97316, 28, 10);
        spawnParticles(pr.pos, 0xfef08a, 14, 7);
        screenShake = Math.max(screenShake, 0.16);
        const radius = 8.5;
        for (const e of enemies) {
          if (!e.alive) continue;
          const d = Math.hypot(e.pos.x - pr.pos.x, e.pos.z - pr.pos.z);
          if (d < radius) {
            const dmg = Math.round(165 * player.grenadeDamageMult * (1 - d / radius));
            damageEnemy(e, dmg, true, 'grenade');
          }
        }
        const pd = pr.pos.distanceTo(player.pos);
        if (pd < 5.5) damagePlayer(Math.round(32 * (1 - pd / 5.5)), pr.pos);
        scene.remove(pr.mesh);
        projectiles.splice(i, 1);
      }
    } else if (pr.kind === 'orb') {
      pr.pos.addScaledVector(pr.vel, dt);
      pr.mesh.position.copy(pr.pos);
      if (pr.pos.distanceTo(player.pos) < 1.05) {
        damagePlayer(pr.damage, pr.pos);
        spawnParticles(pr.pos, 0x38bdf8, 10, 5);
        scene.remove(pr.mesh);
        projectiles.splice(i, 1);
        continue;
      }
      let hitWall = pr.pos.y < 0.2;
      if (!hitWall) {
        for (const c of colliders) {
          if (pr.pos.y < c.maxY && pr.pos.x >= c.minX && pr.pos.x <= c.maxX && pr.pos.z >= c.minZ && pr.pos.z <= c.maxZ) {
            hitWall = true;
            break;
          }
        }
      }
      if (hitWall || pr.life <= 0) {
        spawnParticles(pr.pos, 0x38bdf8, 6, 4);
        scene.remove(pr.mesh);
        projectiles.splice(i, 1);
      }
    }
  }
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  if (gameState === 'menu') {
    // Slow scenic camera orbit over preview scene
    const ang = now * 0.00018;
    camera.position.set(Math.sin(ang) * 28, 12, Math.cos(ang) * 28);
    camera.lookAt(0, 2, 0);
  } else {
    update(dt);
  }

  composer.render();
}

// ===== Menu & UI Bindings =====
function loadMenuPreview(idx) {
  clearLevelObjects();
  const built = buildLevelGeometry(scene, LEVELS[idx]);
  levelGroup = built.group;
  colliders = built.colliders;
  radarWalls = built.radarWalls;
}

document.querySelectorAll('.level-card').forEach((card) => {
  card.addEventListener('click', () => {
    document.querySelectorAll('.level-card').forEach((c) => c.classList.remove('selected'));
    card.classList.add('selected');
    selectedMenuLevel = Number(card.dataset.level);
    loadMenuPreview(selectedMenuLevel);
  });
});

el('btn-start').addEventListener('click', () => {
  sound.unlock();
  resetPlayerForNewCampaign();
  startLevel(selectedMenuLevel);
});

el('btn-resume').addEventListener('click', resumeGame);
el('btn-restart').addEventListener('click', () => startLevel(currentLevelIndex));
el('btn-retry').addEventListener('click', () => startLevel(currentLevelIndex));
el('btn-play-again').addEventListener('click', () => {
  resetPlayerForNewCampaign();
  startLevel(0);
});

const returnToMenu = () => {
  gameState = 'menu';
  touchMove.x = 0;
  touchMove.y = 0;
  touchFireHeld = false;
  touchEHeld = false;
  exitPointerLockSafe();
  ui.hud.classList.add('hidden');
  ui.pauseOverlay.classList.add('hidden');
  ui.rewardOverlay.classList.add('hidden');
  ui.gameoverOverlay.classList.add('hidden');
  ui.victoryOverlay.classList.add('hidden');
  ui.menuOverlay.classList.remove('hidden');
  loadMenuPreview(selectedMenuLevel);
};

el('btn-menu').addEventListener('click', returnToMenu);
el('btn-gameover-menu').addEventListener('click', returnToMenu);
el('btn-victory-menu').addEventListener('click', returnToMenu);

// Allow tapping weapon slots directly (great for mobile)
ui.weaponSlots.querySelectorAll('.slot').forEach((slotEl) => {
  slotEl.addEventListener('click', () => {
    if (gameState !== 'playing') return;
    player.switchWeapon(Number(slotEl.dataset.slot));
  });
});

const syncSens = (val) => {
  sensitivity = parseFloat(val);
  el('sens-slider').value = val;
  el('pause-sens-slider').value = val;
};
el('sens-slider').addEventListener('input', (e) => syncSens(e.target.value));
el('pause-sens-slider').addEventListener('input', (e) => syncSens(e.target.value));

const toggleMute = () => {
  sound.setMuted(!sound.muted);
  const label = sound.muted ? 'Звук: ВЫКЛ' : 'Звук: ВКЛ';
  el('btn-sound').textContent = label;
  el('btn-pause-sound').textContent = label;
};
el('btn-sound').addEventListener('click', toggleMute);
el('btn-pause-sound').addEventListener('click', toggleMute);

// ===== Mobile Touch Controls =====
if (ui.joystickZone && ui.joystickBase && ui.joystickThumb) {
  let joyTouchId = null;
  let joyOrigin = { x: 0, y: 0 };
  const maxR = 44;

  ui.joystickZone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    sound.unlock();
    const t = e.changedTouches[0];
    joyTouchId = t.identifier;
    const rect = ui.joystickBase.getBoundingClientRect();
    joyOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }, { passive: false });

  ui.joystickZone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier !== joyTouchId) continue;
      let dx = t.clientX - joyOrigin.x;
      let dy = t.clientY - joyOrigin.y;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      touchMove.x = dx / maxR;
      touchMove.y = dy / maxR;
      ui.joystickThumb.style.transform = `translate(${dx}px, ${dy}px)`;
    }
  }, { passive: false });

  const endJoy = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyTouchId) {
        joyTouchId = null;
        touchMove.x = 0;
        touchMove.y = 0;
        ui.joystickThumb.style.transform = 'translate(0px, 0px)';
      }
    }
  };
  ui.joystickZone.addEventListener('touchend', endJoy);
  ui.joystickZone.addEventListener('touchcancel', endJoy);
}

if (ui.touchLookZone) {
  let lookTouchId = null;
  let lastLook = { x: 0, y: 0 };

  ui.touchLookZone.addEventListener('touchstart', (e) => {
    if (gameState !== 'playing') return;
    e.preventDefault();
    sound.unlock();
    const t = e.changedTouches[0];
    lookTouchId = t.identifier;
    lastLook = { x: t.clientX, y: t.clientY };
  }, { passive: false });

  ui.touchLookZone.addEventListener('touchmove', (e) => {
    if (gameState !== 'playing') return;
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier !== lookTouchId) continue;
      const dx = t.clientX - lastLook.x;
      const dy = t.clientY - lastLook.y;
      lastLook = { x: t.clientX, y: t.clientY };
      const sens = 0.0052 * sensitivity;
      player.yaw -= dx * sens;
      player.pitch = Math.max(-1.42, Math.min(1.42, player.pitch - dy * sens));
    }
  }, { passive: false });

  const endLook = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) lookTouchId = null;
    }
  };
  ui.touchLookZone.addEventListener('touchend', endLook);
  ui.touchLookZone.addEventListener('touchcancel', endLook);
}

if (ui.btnTouchFire) {
  ui.btnTouchFire.addEventListener('touchstart', (e) => {
    e.preventDefault();
    sound.unlock();
    touchFireHeld = true;
    tryShoot();
  }, { passive: false });
  const endFire = () => { touchFireHeld = false; };
  ui.btnTouchFire.addEventListener('touchend', endFire);
  ui.btnTouchFire.addEventListener('touchcancel', endFire);
}

if (ui.btnTouchReload) {
  ui.btnTouchReload.addEventListener('touchstart', (e) => {
    e.preventDefault();
    sound.unlock();
    startReload();
  }, { passive: false });
}

if (ui.btnTouchJump) {
  ui.btnTouchJump.addEventListener('touchstart', (e) => {
    e.preventDefault();
    sound.unlock();
    if (player.onGround) {
      player.vel.y = JUMP_VEL;
      player.onGround = false;
    }
  }, { passive: false });
}

if (ui.btnTouchE) {
  ui.btnTouchE.addEventListener('touchstart', (e) => {
    e.preventDefault();
    sound.unlock();
    touchEHeld = true;
  }, { passive: false });
  const endE = () => { touchEHeld = false; };
  ui.btnTouchE.addEventListener('touchend', endE);
  ui.btnTouchE.addEventListener('touchcancel', endE);
}

// Boot
loadMenuPreview(0);
requestAnimationFrame(animate);
