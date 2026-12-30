import * as THREE from 'three';

const cache = new Map();

function makeCanvas(size = 256) {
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
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addNoise(ctx, w, h, amount = 18, baseAlpha = 0.2) {
  for (let i = 0; i < (w * h) / 6; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const v = Math.random() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${Math.random() * baseAlpha * (amount / 20)})`;
    ctx.fillRect(x, y, 2, 2);
  }
}

export function getTexture(key, repeatX = 1, repeatY = 1) {
  const cacheKey = `${key}_${repeatX}_${repeatY}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  let tex;
  switch (key) {
    case 'asphalt': {
      const c = makeCanvas(256);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#1b2029';
      ctx.fillRect(0, 0, 256, 256);
      addNoise(ctx, 256, 256, 22, 0.14);
      // subtle puddle sheen patches
      for (let i = 0; i < 6; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const r = 20 + Math.random() * 38;
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        g.addColorStop(0, 'rgba(60, 90, 125, 0.22)');
        g.addColorStop(1, 'rgba(20, 25, 35, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, 252, 252);
      tex = finalizeTexture(c, repeatX, repeatY);
      break;
    }

    case 'warehouse_wall': {
      const c = makeCanvas(256);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#2c3543';
      ctx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 16) {
        ctx.fillStyle = x % 32 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.16)';
        ctx.fillRect(x, 0, 8, 256);
      }
      // horizontal seam & grime
      ctx.fillStyle = 'rgba(10,14,20,0.45)';
      ctx.fillRect(0, 124, 256, 6);
      ctx.fillRect(0, 232, 256, 24);
      addNoise(ctx, 256, 256, 16, 0.12);
      tex = finalizeTexture(c, repeatX, repeatY);
      break;
    }

    case 'port_concrete': {
      const c = makeCanvas(256);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#8b939c';
      ctx.fillRect(0, 0, 256, 256);
      addNoise(ctx, 256, 256, 24, 0.14);
      ctx.strokeStyle = 'rgba(40,48,58,0.35)';
      ctx.lineWidth = 3;
      ctx.strokeRect(1, 1, 254, 254);
      ctx.beginPath();
      ctx.moveTo(0, 128);
      ctx.lineTo(256, 128);
      ctx.moveTo(128, 0);
      ctx.lineTo(128, 256);
      ctx.stroke();
      tex = finalizeTexture(c, repeatX, repeatY);
      break;
    }

    case 'container_red':
    case 'container_blue':
    case 'container_green':
    case 'container_orange': {
      const palette = {
        container_red: ['#991b1b', '#7f1d1d', '#dc2626'],
        container_blue: ['#1d4ed8', '#1e3a8a', '#3b82f6'],
        container_green: ['#15803d', '#14532d', '#22c55e'],
        container_orange: ['#c2410c', '#9a3412', '#f97316'],
      }[key];
      const c = makeCanvas(256);
      const ctx = c.getContext('2d');
      ctx.fillStyle = palette[0];
      ctx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 18) {
        ctx.fillStyle = palette[1];
        ctx.fillRect(x, 12, 7, 232);
        ctx.fillStyle = palette[2];
        ctx.globalAlpha = 0.28;
        ctx.fillRect(x + 7, 12, 4, 232);
        ctx.globalAlpha = 1;
      }
      // top/bottom frame
      ctx.fillStyle = '#1e293b';
      ctx.globalAlpha = 0.35;
      ctx.fillRect(0, 0, 256, 12);
      ctx.fillRect(0, 244, 256, 12);
      ctx.globalAlpha = 1;
      // white stencil mark
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('PORT-47', 22, 54);
      addNoise(ctx, 256, 256, 15, 0.12);
      tex = finalizeTexture(c, repeatX, repeatY);
      break;
    }

    case 'bunker_floor': {
      const c = makeCanvas(256);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#262b30';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#14181c';
      ctx.lineWidth = 4;
      for (let y = 0; y <= 256; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      for (let x = 0; x <= 256; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 256);
        ctx.stroke();
      }
      // metallic diamond tread hints
      ctx.fillStyle = 'rgba(180,195,210,0.09)';
      for (let y = 16; y < 256; y += 32) {
        for (let x = 16; x < 256; x += 32) {
          ctx.fillRect(x - 3, y - 1, 6, 2);
          ctx.fillRect(x - 1, y - 3, 2, 6);
        }
      }
      addNoise(ctx, 256, 256, 14, 0.12);
      tex = finalizeTexture(c, repeatX, repeatY);
      break;
    }

    case 'bunker_wall': {
      const c = makeCanvas(256);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#333b44';
      ctx.fillRect(0, 0, 256, 256);
      // hazard stripe along bottom
      for (let x = -256; x < 512; x += 28) {
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.moveTo(x, 224);
        ctx.lineTo(x + 14, 224);
        ctx.lineTo(x - 2, 256);
        ctx.lineTo(x - 16, 256);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(15,20,26,0.55)';
      ctx.fillRect(0, 218, 256, 6);
      // rivets & seams
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 252, 216);
      ctx.fillStyle = 'rgba(220,230,240,0.18)';
      for (let x = 16; x < 256; x += 48) {
        ctx.beginPath();
        ctx.arc(x, 18, 3, 0, Math.PI * 2);
        ctx.arc(x, 200, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      addNoise(ctx, 256, 256, 18, 0.14);
      tex = finalizeTexture(c, repeatX, repeatY);
      break;
    }

    case 'rooftop_floor': {
      const c = makeCanvas(256);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#3a393f';
      ctx.fillRect(0, 0, 256, 256);
      addNoise(ctx, 256, 256, 28, 0.22);
      ctx.strokeStyle = 'rgba(255, 190, 90, 0.12)';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, 248, 248);
      tex = finalizeTexture(c, repeatX, repeatY);
      break;
    }

    case 'crate': {
      const c = makeCanvas(256);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#7c5835';
      ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) {
        ctx.fillStyle = y % 64 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,220,170,0.06)';
        ctx.fillRect(0, y, 256, 28);
        ctx.fillStyle = 'rgba(35,20,10,0.5)';
        ctx.fillRect(0, y + 28, 256, 4);
      }
      ctx.strokeStyle = '#3e2915';
      ctx.lineWidth = 18;
      ctx.strokeRect(9, 9, 238, 238);
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(16, 16);
      ctx.lineTo(240, 240);
      ctx.moveTo(240, 16);
      ctx.lineTo(16, 240);
      ctx.stroke();
      addNoise(ctx, 256, 256, 14, 0.1);
      tex = finalizeTexture(c, repeatX, repeatY);
      break;
    }

    case 'hazard_stripe': {
      const c = makeCanvas(128);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#f59e0b';
      for (let i = -128; i < 256; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 16, 0);
        ctx.lineTo(i - 48, 128);
        ctx.lineTo(i - 64, 128);
        ctx.closePath();
        ctx.fill();
      }
      tex = finalizeTexture(c, repeatX, repeatY);
      break;
    }

    case 'server_front': {
      const c = makeCanvas(128);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 128, 128);
      for (let y = 8; y < 120; y += 18) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(8, y, 112, 13);
        ctx.fillStyle = '#020617';
        ctx.fillRect(14, y + 3, 60, 7);
        // LEDs
        ctx.fillStyle = y % 36 === 8 ? '#38bdf8' : '#22c55e';
        ctx.fillRect(84, y + 4, 8, 5);
        ctx.fillStyle = y % 54 === 8 ? '#f59e0b' : '#0ea5e9';
        ctx.fillRect(98, y + 4, 8, 5);
      }
      tex = finalizeTexture(c, repeatX, repeatY);
      break;
    }

    case 'muzzle_flash': {
      const c = makeCanvas(128);
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);
      g.addColorStop(0, 'rgba(255,255,240,1)');
      g.addColorStop(0.28, 'rgba(255,210,110,0.95)');
      g.addColorStop(0.6, 'rgba(255,120,30,0.45)');
      g.addColorStop(1, 'rgba(255,80,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      tex = new THREE.CanvasTexture(c);
      break;
    }

    case 'helipad': {
      const c = makeCanvas(256);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#2d3138';
      ctx.fillRect(0, 0, 256, 256);
      addNoise(ctx, 256, 256, 20, 0.16);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(128, 128, 102, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(82, 74, 18, 108);
      ctx.fillRect(156, 74, 18, 108);
      ctx.fillRect(98, 118, 60, 18);
      tex = finalizeTexture(c, 1, 1);
      break;
    }

    default: {
      const c = makeCanvas(64);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#64748b';
      ctx.fillRect(0, 0, 64, 64);
      tex = finalizeTexture(c, repeatX, repeatY);
      break;
    }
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
