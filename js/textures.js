import * as THREE from 'three';

const cache = new Map();
const pbrCache = new Map();

function makeCanvas(size = 512) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, srgb = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Fast deterministic-ish noise speckles for grit/concrete/metal
function addNoise(ctx, w, h, amount = 20, baseAlpha = 0.16, size = 2) {
  const count = Math.min(18000, Math.floor((w * h) / (size * size * 3.5)));
  for (let i = 0; i < count; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const v = Math.random() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${Math.random() * baseAlpha * (amount / 20)})`;
    ctx.fillRect(x, y, size, size);
  }
}

// Build a tangent-space normal map from a grayscale height canvas
function heightToNormalCanvas(heightCanvas, strength = 2.2) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d');
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const out = makeCanvas(w);
  out.height = h;
  const outCtx = out.getContext('2d');
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return srcData[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz) || 1;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return out;
}

function buildAlbedoBumpRoughness(key) {
  const S = 512;
  const albedo = makeCanvas(S);
  const bump = makeCanvas(S);
  const rough = makeCanvas(S);
  const a = albedo.getContext('2d');
  const b = bump.getContext('2d');
  const r = rough.getContext('2d');

  // Defaults: neutral mid-height, fairly matte roughness
  b.fillStyle = '#808080';
  b.fillRect(0, 0, S, S);
  r.fillStyle = '#c8c8c8';
  r.fillRect(0, 0, S, S);

  let normalStrength = 2.0;

  switch (key) {
    case 'asphalt': {
      a.fillStyle = '#252c38';
      a.fillRect(0, 0, S, S);
      addNoise(a, S, S, 26, 0.16, 2);
      addNoise(b, S, S, 30, 0.22, 2);
      r.fillStyle = '#d4d4d4';
      r.fillRect(0, 0, S, S);
      addNoise(r, S, S, 24, 0.18, 3);

      // Subtle damp puddles (darker albedo, smoother/glossy roughness, flat height)
      for (let i = 0; i < 8; i++) {
        const px = Math.random() * S;
        const py = Math.random() * S;
        const rad = 36 + Math.random() * 68;
        const ga = a.createRadialGradient(px, py, 6, px, py, rad);
        ga.addColorStop(0, 'rgba(55, 78, 108, 0.34)');
        ga.addColorStop(1, 'rgba(30, 36, 46, 0)');
        a.fillStyle = ga;
        a.beginPath();
        a.arc(px, py, rad, 0, Math.PI * 2);
        a.fill();

        const gr = r.createRadialGradient(px, py, 8, px, py, rad);
        gr.addColorStop(0, 'rgba(38, 38, 38, 0.92)');
        gr.addColorStop(1, 'rgba(200, 200, 200, 0)');
        r.fillStyle = gr;
        r.beginPath();
        r.arc(px, py, rad, 0, Math.PI * 2);
        r.fill();
      }
      // Slab joints
      a.strokeStyle = 'rgba(15, 20, 28, 0.45)';
      a.lineWidth = 4;
      a.strokeRect(2, 2, S - 4, S - 4);
      b.strokeStyle = '#303030';
      b.lineWidth = 5;
      b.strokeRect(2, 2, S - 4, S - 4);
      normalStrength = 2.4;
      break;
    }

    case 'warehouse_wall': {
      a.fillStyle = '#3a4657';
      a.fillRect(0, 0, S, S);
      r.fillStyle = '#8e8e8e';
      r.fillRect(0, 0, S, S);
      for (let x = 0; x < S; x += 24) {
        a.fillStyle = x % 48 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.22)';
        a.fillRect(x, 0, 12, S);
        b.fillStyle = x % 48 === 0 ? '#b8b8b8' : '#4a4a4a';
        b.fillRect(x, 0, 12, S);
        r.fillStyle = x % 48 === 0 ? '#767676' : '#a8a8a8';
        r.fillRect(x, 0, 12, S);
      }
      // Structural horizontal beams & lower grime
      a.fillStyle = 'rgba(15, 20, 28, 0.55)';
      a.fillRect(0, 248, S, 12);
      a.fillRect(0, 464, S, 48);
      b.fillStyle = '#2a2a2a';
      b.fillRect(0, 248, S, 12);
      // Rust streaks
      for (let i = 0; i < 12; i++) {
        const rx = Math.random() * S;
        const g = a.createLinearGradient(0, 250, 0, 360 + Math.random() * 110);
        g.addColorStop(0, 'rgba(120, 58, 28, 0.35)');
        g.addColorStop(1, 'rgba(120, 58, 28, 0)');
        a.fillStyle = g;
        a.fillRect(rx, 250, 8 + Math.random() * 14, 180);
      }
      addNoise(a, S, S, 18, 0.14, 2);
      addNoise(b, S, S, 14, 0.12, 2);
      normalStrength = 3.0;
      break;
    }

    case 'port_concrete': {
      a.fillStyle = '#9aa3ad';
      a.fillRect(0, 0, S, S);
      r.fillStyle = '#dcdcdc';
      r.fillRect(0, 0, S, S);
      addNoise(a, S, S, 24, 0.16, 2);
      addNoise(b, S, S, 28, 0.22, 2);
      addNoise(r, S, S, 22, 0.16, 3);
      // Concrete slab expansion joints
      a.strokeStyle = 'rgba(42, 48, 56, 0.45)';
      a.lineWidth = 5;
      b.strokeStyle = '#252525';
      b.lineWidth = 6;
      for (const c of [a, b]) {
        c.strokeRect(2, 2, S - 4, S - 4);
        c.beginPath();
        c.moveTo(0, S / 2);
        c.lineTo(S, S / 2);
        c.moveTo(S / 2, 0);
        c.lineTo(S / 2, S);
        c.stroke();
      }
      // Faint yellow port markings
      a.fillStyle = 'rgba(250, 204, 21, 0.22)';
      a.fillRect(24, S / 2 - 6, 92, 12);
      a.fillRect(S - 116, S / 2 - 6, 92, 12);
      normalStrength = 2.5;
      break;
    }

    case 'container_red':
    case 'container_blue':
    case 'container_green':
    case 'container_orange': {
      const palette = {
        container_red: ['#b91c1c', '#7f1d1d', '#ef4444'],
        container_blue: ['#2563eb', '#1e3a8a', '#60a5fa'],
        container_green: ['#16a34a', '#14532d', '#4ade80'],
        container_orange: ['#ea580c', '#9a3412', '#fb923c'],
      }[key];
      a.fillStyle = palette[0];
      a.fillRect(0, 0, S, S);
      r.fillStyle = '#7c7c7c';
      r.fillRect(0, 0, S, S);

      for (let x = 0; x < S; x += 32) {
        a.fillStyle = palette[1];
        a.fillRect(x, 22, 12, S - 44);
        a.fillStyle = palette[2];
        a.globalAlpha = 0.26;
        a.fillRect(x + 12, 22, 7, S - 44);
        a.globalAlpha = 1;

        b.fillStyle = '#383838';
        b.fillRect(x, 22, 12, S - 44);
        b.fillStyle = '#d4d4d4';
        b.fillRect(x + 12, 22, 10, S - 44);

        r.fillStyle = '#9a9a9a';
        r.fillRect(x, 22, 12, S - 44);
      }
      // Heavy frame top/bottom
      a.fillStyle = 'rgba(15, 23, 42, 0.5)';
      a.fillRect(0, 0, S, 24);
      a.fillRect(0, S - 24, S, 24);
      b.fillStyle = '#f0f0f0';
      b.fillRect(0, 0, S, 24);
      b.fillRect(0, S - 24, S, 24);
      // Stencil markings
      a.fillStyle = 'rgba(255,255,255,0.72)';
      a.font = 'bold 38px monospace';
      a.fillText('PORT-47', 38, 102);
      a.fillRect(38, 118, 140, 6);
      // Scuffs & scratches
      addNoise(a, S, S, 18, 0.14, 2);
      addNoise(r, S, S, 22, 0.18, 2);
      normalStrength = 3.2;
      break;
    }

    case 'bunker_floor': {
      a.fillStyle = '#313942';
      a.fillRect(0, 0, S, S);
      r.fillStyle = '#969696';
      r.fillRect(0, 0, S, S);
      a.strokeStyle = '#181e24';
      b.strokeStyle = '#202020';
      r.strokeStyle = '#d8d8d8';
      a.lineWidth = 6;
      b.lineWidth = 8;
      r.lineWidth = 6;
      for (let i = 0; i <= S; i += 128) {
        for (const c of [a, b, r]) {
          c.beginPath();
          c.moveTo(0, i);
          c.lineTo(S, i);
          c.moveTo(i, 0);
          c.lineTo(i, S);
          c.stroke();
        }
      }
      // Diamond plate pattern
      a.fillStyle = 'rgba(195, 210, 225, 0.12)';
      b.fillStyle = '#d8d8d8';
      r.fillStyle = '#5c5c5c';
      for (let y = 24; y < S; y += 32) {
        for (let x = 24; x < S; x += 32) {
          for (const c of [a, b, r]) {
            c.fillRect(x - 6, y - 2, 12, 4);
            c.fillRect(x - 2, y - 6, 4, 12);
          }
        }
      }
      addNoise(a, S, S, 16, 0.12, 2);
      normalStrength = 2.8;
      break;
    }

    case 'bunker_wall': {
      a.fillStyle = '#404a56';
      a.fillRect(0, 0, S, S);
      r.fillStyle = '#a8a8a8';
      r.fillRect(0, 0, S, S);
      // Hazard stripe band at base
      for (let x = -S; x < S * 2; x += 56) {
        a.fillStyle = '#eab308';
        a.beginPath();
        a.moveTo(x, 448);
        a.lineTo(x + 28, 448);
        a.lineTo(x - 4, S);
        a.lineTo(x - 32, S);
        a.closePath();
        a.fill();
      }
      a.fillStyle = 'rgba(15, 20, 26, 0.65)';
      a.fillRect(0, 438, S, 10);
      b.fillStyle = '#303030';
      b.fillRect(0, 438, S, 10);
      // Panel seams & rivets
      a.strokeStyle = 'rgba(0,0,0,0.42)';
      a.lineWidth = 6;
      b.strokeStyle = '#252525';
      b.lineWidth = 8;
      for (const c of [a, b]) {
        c.strokeRect(4, 4, S - 8, 430);
        c.beginPath();
        c.moveTo(S / 2, 4);
        c.lineTo(S / 2, 434);
        c.stroke();
      }
      a.fillStyle = 'rgba(220,235,248,0.3)';
      b.fillStyle = '#efefef';
      r.fillStyle = '#5a5a5a';
      for (let x = 28; x < S; x += 64) {
        for (const ry of [28, 410]) {
          for (const c of [a, b, r]) {
            c.beginPath();
            c.arc(x, ry, 5, 0, Math.PI * 2);
            c.fill();
          }
        }
      }
      addNoise(a, S, S, 20, 0.14, 2);
      addNoise(b, S, S, 16, 0.16, 2);
      normalStrength = 2.8;
      break;
    }

    case 'rooftop_floor': {
      a.fillStyle = '#47464d';
      a.fillRect(0, 0, S, S);
      r.fillStyle = '#dedede';
      r.fillRect(0, 0, S, S);
      addNoise(a, S, S, 30, 0.22, 2);
      addNoise(b, S, S, 34, 0.28, 2);
      a.strokeStyle = 'rgba(255, 195, 100, 0.16)';
      a.lineWidth = 4;
      a.strokeRect(6, 6, S - 12, S - 12);
      normalStrength = 2.6;
      break;
    }

    case 'crate': {
      a.fillStyle = '#8b6239';
      a.fillRect(0, 0, S, S);
      r.fillStyle = '#d4d4d4';
      r.fillRect(0, 0, S, S);
      for (let y = 0; y < S; y += 64) {
        a.fillStyle = y % 128 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,220,175,0.08)';
        a.fillRect(0, y, S, 58);
        a.fillStyle = 'rgba(35,20,10,0.58)';
        a.fillRect(0, y + 58, S, 6);
        b.fillStyle = '#262626';
        b.fillRect(0, y + 58, S, 6);
        b.fillStyle = '#a0a0a0';
        b.fillRect(0, y + 4, S, 50);
      }
      // Diagonal & frame braces
      a.strokeStyle = '#4e3319';
      a.lineWidth = 34;
      b.strokeStyle = '#efefef';
      b.lineWidth = 34;
      for (const c of [a, b]) {
        c.strokeRect(17, 17, S - 34, S - 34);
        c.lineWidth = 22;
        c.beginPath();
        c.moveTo(28, 28);
        c.lineTo(S - 28, S - 28);
        c.moveTo(S - 28, 28);
        c.lineTo(28, S - 28);
        c.stroke();
      }
      addNoise(a, S, S, 18, 0.14, 2);
      normalStrength = 3.0;
      break;
    }

    case 'hazard_stripe': {
      a.fillStyle = '#27313f';
      a.fillRect(0, 0, S, S);
      r.fillStyle = '#9a9a9a';
      r.fillRect(0, 0, S, S);
      a.fillStyle = '#f59e0b';
      for (let i = -S; i < S * 2; i += 64) {
        a.beginPath();
        a.moveTo(i, 0);
        a.lineTo(i + 32, 0);
        a.lineTo(i - 96, S);
        a.lineTo(i - 128, S);
        a.closePath();
        a.fill();
      }
      addNoise(a, S, S, 18, 0.16, 2);
      addNoise(b, S, S, 18, 0.18, 2);
      normalStrength = 1.8;
      break;
    }

    default: {
      a.fillStyle = '#64748b';
      a.fillRect(0, 0, S, S);
      addNoise(a, S, S, 16, 0.14, 2);
      break;
    }
  }

  const normal = heightToNormalCanvas(bump, normalStrength);
  return { albedo, bump, normal, rough };
}

/**
 * Returns cached PBR texture set: { map, normalMap, bumpMap, roughnessMap }.
 */
export function getPBRTextures(key, repeatX = 1, repeatY = 1) {
  const cacheKey = `${key}_${repeatX}_${repeatY}`;
  if (pbrCache.has(cacheKey)) return pbrCache.get(cacheKey);

  const maps = buildAlbedoBumpRoughness(key);
  const set = {
    map: finalizeTexture(maps.albedo, repeatX, repeatY, true),
    normalMap: finalizeTexture(maps.normal, repeatX, repeatY, false),
    bumpMap: finalizeTexture(maps.bump, repeatX, repeatY, false),
    roughnessMap: finalizeTexture(maps.rough, repeatX, repeatY, false),
  };
  pbrCache.set(cacheKey, set);
  return set;
}

export function getTexture(key, repeatX = 1, repeatY = 1) {
  const cacheKey = `${key}_${repeatX}_${repeatY}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  let tex;
  if (key === 'server_front') {
    const c = makeCanvas(256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 16; y < 240; y += 36) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(16, y, 224, 26);
      ctx.fillStyle = '#020617';
      ctx.fillRect(28, y + 6, 120, 14);
      ctx.fillStyle = y % 72 === 16 ? '#38bdf8' : '#22c55e';
      ctx.fillRect(168, y + 8, 16, 10);
      ctx.fillStyle = y % 108 === 16 ? '#f59e0b' : '#0ea5e9';
      ctx.fillRect(196, y + 8, 16, 10);
    }
    tex = finalizeTexture(c, repeatX, repeatY);
  } else if (key === 'muzzle_flash') {
    const c = makeCanvas(256);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 120);
    g.addColorStop(0, 'rgba(255,255,245,1)');
    g.addColorStop(0.22, 'rgba(255,220,120,0.96)');
    g.addColorStop(0.55, 'rgba(255,130,30,0.48)');
    g.addColorStop(1, 'rgba(255,70,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    // Star streaks for crisp muzzle flash
    ctx.save();
    ctx.translate(128, 128);
    ctx.fillStyle = 'rgba(255, 240, 180, 0.72)';
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(106, 0);
      ctx.lineTo(0, 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    tex = new THREE.CanvasTexture(c);
  } else if (key === 'bullet_hole') {
    const c = makeCanvas(128);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 58);
    g.addColorStop(0, 'rgba(10, 10, 12, 0.96)');
    g.addColorStop(0.28, 'rgba(25, 22, 20, 0.88)');
    g.addColorStop(0.55, 'rgba(85, 78, 70, 0.42)');
    g.addColorStop(1, 'rgba(60, 56, 52, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    // Subtle cracks
    ctx.strokeStyle = 'rgba(18, 18, 22, 0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2 + Math.random() * 0.4;
      ctx.beginPath();
      ctx.moveTo(64 + Math.cos(ang) * 10, 64 + Math.sin(ang) * 10);
      ctx.lineTo(64 + Math.cos(ang) * (28 + Math.random() * 20), 64 + Math.sin(ang) * (28 + Math.random() * 20));
      ctx.stroke();
    }
    tex = new THREE.CanvasTexture(c);
  } else if (key === 'helipad') {
    const c = makeCanvas(512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#383d46';
    ctx.fillRect(0, 0, 512, 512);
    addNoise(ctx, 512, 512, 22, 0.16, 2);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(256, 256, 204, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(164, 148, 36, 216);
    ctx.fillRect(312, 148, 36, 216);
    ctx.fillRect(196, 236, 120, 36);
    tex = finalizeTexture(c, 1, 1);
  } else {
    tex = getPBRTextures(key, repeatX, repeatY).map;
  }

  cache.set(cacheKey, tex);
  return tex;
}

export function createSkyGradient(topColor, midColor, bottomColor) {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topColor);
  grad.addColorStop(0.55, midColor);
  grad.addColorStop(1, bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
