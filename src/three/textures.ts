import * as THREE from 'three';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createThaiFlagTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 342;
  const ctx = canvas.getContext('2d')!;

  const h = canvas.height;
  // Standard Thai flag 1:1:2:1:1 stripes
  const stripes = [
    { ratio: 1 / 6, color: '#d92b3a' },
    { ratio: 1 / 6, color: '#f8fafc' },
    { ratio: 2 / 6, color: '#1e3a8a' },
    { ratio: 1 / 6, color: '#f8fafc' },
    { ratio: 1 / 6, color: '#d92b3a' },
  ];

  let y = 0;
  for (const s of stripes) {
    const sh = h * s.ratio;
    ctx.fillStyle = s.color;
    ctx.fillRect(0, y, canvas.width, sh + 1);
    y += sh;
  }

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createSchoolSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Royal Rajini navy-blue plaque with warm gold border
  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#172554');
  grad.addColorStop(0.5, '#1e3a8a');
  grad.addColorStop(1, '#172554');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 996, 228);

  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, 972, 204);

  // Thai School Title
  ctx.fillStyle = '#fef3c7';
  ctx.font = '700 84px "Kanit", "Sarabun", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('โรงเรียนราชินี', 512, 108);

  ctx.fillStyle = '#fcd34d';
  ctx.font = '600 32px "Kanit", "Sarabun", sans-serif';
  ctx.fillText('RAJINI SCHOOL', 512, 184);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm asphalt
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain
  for (let i = 0; i < 1800; i++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.06)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  // White edge lines
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 20, 512, 10);
  ctx.fillRect(0, 482, 512, 10);

  // Dashed yellow center line
  ctx.fillStyle = '#fbbf24';
  for (let x = 20; x < 512; x += 96) {
    ctx.fillRect(x, 250, 54, 12);
  }

  return finalizeColorTexture(canvas, maxAnisotropy, 8, 1);
}

export function createCrosswalkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#f8fafc';
  for (let x = 16; x < 240; x += 40) {
    ctx.fillRect(x, 18, 22, 220);
  }

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createBasketballCourtTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  // Vibrant outer court border (teal)
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(0, 0, 1024, 640);

  // Inner playing court (warm terracotta-orange)
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(48, 42, 928, 556);

  // Key areas (teal)
  ctx.fillStyle = '#0d9488';
  ctx.fillRect(48, 210, 190, 220);
  ctx.fillRect(786, 210, 190, 220);

  // Crisp white court markings
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;

  // Outer boundary
  ctx.strokeRect(48, 42, 928, 556);

  // Half-court line
  ctx.beginPath();
  ctx.moveTo(512, 42);
  ctx.lineTo(512, 598);
  ctx.stroke();

  // Center circle
  ctx.beginPath();
  ctx.arc(512, 320, 74, 0, Math.PI * 2);
  ctx.stroke();

  // Left key + free-throw circle + 3-point arc
  ctx.strokeRect(48, 210, 190, 220);
  ctx.beginPath();
  ctx.arc(238, 320, 68, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(98, 320, 225, -1.18, 1.18);
  ctx.stroke();

  // Right key + free-throw circle + 3-point arc
  ctx.strokeRect(786, 210, 190, 220);
  ctx.beginPath();
  ctx.arc(786, 320, 68, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(926, 320, 225, Math.PI - 1.18, Math.PI + 1.18);
  ctx.stroke();

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createLawnTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const stripeH = 32;
  for (let y = 0; y < 256; y += stripeH) {
    ctx.fillStyle = (y / stripeH) % 2 === 0 ? '#65d06e' : '#56c260';
    ctx.fillRect(0, y, 256, stripeH);
  }

  return finalizeColorTexture(canvas, maxAnisotropy, 3, 3);
}

export function createWalkwayTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f5ebe0';
  ctx.fillRect(0, 0, 256, 256);

  const tile = 64;
  for (let y = 0; y < 256; y += tile) {
    for (let x = 0; x < 256; x += tile) {
      const alt = ((x + y) / tile) % 2 === 0;
      ctx.fillStyle = alt ? '#f3dfd0' : '#ead0bc';
      ctx.fillRect(x + 3, y + 3, tile - 6, tile - 6);
    }
  }

  return finalizeColorTexture(canvas, maxAnisotropy, 2, 6);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
  grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.16)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
