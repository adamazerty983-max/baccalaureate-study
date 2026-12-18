import * as THREE from 'three';

export interface PixelTextureSet {
  terrain: THREE.CanvasTexture;
  terrainNight: THREE.CanvasTexture;
  padDeck: THREE.CanvasTexture;
  wallPanel: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  roofTile: THREE.CanvasTexture;
  roofTeal: THREE.CanvasTexture;
  solarPanel: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  windowGlow: THREE.CanvasTexture;
  windowDark: THREE.CanvasTexture;
  windowCyan: THREE.CanvasTexture;
  techWhite: THREE.CanvasTexture;
  domeGlass: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  grassDeck: THREE.CanvasTexture;
  desertDeck: THREE.CanvasTexture;
  snowDeck: THREE.CanvasTexture;
  volcanicDeck: THREE.CanvasTexture;
  crystalDeck: THREE.CanvasTexture;
  lavaRiver: THREE.CanvasTexture;
  iceWater: THREE.CanvasTexture;
  crystalRiver: THREE.CanvasTexture;
}

let cachedTextures: PixelTextureSet | null = null;

function makeCanvas(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    draw(ctx, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function getPixelTextureSet(): PixelTextureSet {
  if (cachedTextures) return cachedTextures;

  const terrain = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#768684');
    // Recessed tile border seams
    px(ctx, 0, 0, s, 1, '#4b5859');
    px(ctx, 0, 0, 1, s, '#4b5859');
    px(ctx, 0, 16, s, 1, '#586666');
    px(ctx, 16, 0, 1, s, '#586666');
    // Highlight bevels
    px(ctx, 1, 1, s - 1, 1, '#8fa09d');
    px(ctx, 1, 17, s - 1, 1, '#8a9b98');
    // Subtle micro pebbles / craters
    px(ctx, 5, 6, 2, 2, '#62706f');
    px(ctx, 6, 7, 1, 1, '#93a3a0');
    px(ctx, 22, 10, 3, 2, '#5d6b6a');
    px(ctx, 10, 23, 2, 2, '#647472');
    px(ctx, 25, 25, 2, 2, '#8b9c99');
  }, 7, 7);

  const terrainNight = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#4c5f63');
    px(ctx, 0, 0, s, 1, '#263136');
    px(ctx, 0, 0, 1, s, '#263136');
    px(ctx, 0, 16, s, 1, '#334247');
    px(ctx, 16, 0, 1, s, '#334247');
    px(ctx, 1, 1, s - 1, 1, '#61767a');
    px(ctx, 1, 17, s - 1, 1, '#5b7074');
    px(ctx, 6, 5, 2, 2, '#3d4d51');
    px(ctx, 21, 9, 3, 2, '#39484c');
    px(ctx, 11, 22, 2, 2, '#596e72');
    px(ctx, 24, 24, 2, 2, '#3d4d51');
  }, 7, 7);

  const padDeck = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#3f4756');
    px(ctx, 0, 0, s, 2, '#64748b');
    px(ctx, 0, s - 2, s, 2, '#272d38');
    px(ctx, 0, 0, 2, s, '#64748b');
    px(ctx, s - 2, 0, 2, s, '#272d38');
    // Amber inner trim like Stage 2 reference
    px(ctx, 4, 4, s - 8, 1, '#d97706');
    px(ctx, 4, s - 5, s - 8, 1, '#d97706');
    px(ctx, 4, 4, 1, s - 8, '#d97706');
    px(ctx, s - 5, 4, 1, s - 8, '#d97706');
    // Center cross mark
    px(ctx, 15, 11, 2, 10, '#64748b');
    px(ctx, 11, 15, 10, 2, '#64748b');
    px(ctx, 15, 15, 2, 2, '#f59e0b');
  });

  const wallPanel = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#cbd5e1');
    px(ctx, 0, 0, s, 2, '#e2e8f0');
    px(ctx, 0, s - 2, s, 2, '#94a3b8');
    // Vertical architectural seam ribs
    px(ctx, 8, 0, 1, s, '#94a3b8');
    px(ctx, 16, 0, 1, s, '#64748b');
    px(ctx, 24, 0, 1, s, '#94a3b8');
    // Rivet dots & subtle pixel shading
    px(ctx, 3, 4, 1, 1, '#64748b');
    px(ctx, 19, 4, 1, 1, '#64748b');
    px(ctx, 3, 26, 1, 1, '#64748b');
    px(ctx, 19, 26, 1, 1, '#64748b');
    px(ctx, 0, 15, s, 1, '#b6c2d1');
  });

  const woodPlank = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#b88456');
    for (let y = 0; y < s; y += 8) {
      px(ctx, 0, y, s, 1, '#7c5130');
      px(ctx, 0, y + 1, s, 1, '#ce9b6c');
    }
    px(ctx, 10, 0, 1, 8, '#7c5130');
    px(ctx, 22, 8, 1, 8, '#7c5130');
    px(ctx, 14, 16, 1, 8, '#7c5130');
    px(ctx, 6, 24, 1, 8, '#7c5130');
  });

  const roofTile = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#d96b43');
    for (let y = 0; y < s; y += 4) {
      px(ctx, 0, y, s, 1, '#9a4024');
      px(ctx, 0, y + 1, s, 1, '#eb865e');
    }
    for (let x = 0; x < s; x += 8) {
      px(ctx, x, 0, 1, s, '#b55131');
    }
  });

  const roofTeal = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#4c8c85');
    for (let y = 0; y < s; y += 4) {
      px(ctx, 0, y, s, 1, '#31615c');
      px(ctx, 0, y + 1, s, 1, '#66aba3');
    }
    for (let x = 0; x < s; x += 8) {
      px(ctx, x, 0, 1, s, '#3b736d');
    }
  });

  const solarPanel = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#1e3a8a');
    px(ctx, 0, 0, s, 2, '#cbd5e1');
    px(ctx, 0, s - 2, s, 2, '#94a3b8');
    px(ctx, 0, 0, 2, s, '#cbd5e1');
    px(ctx, s - 2, 0, 2, s, '#94a3b8');
    for (let i = 8; i < s; i += 8) {
      px(ctx, i, 2, 1, s - 4, '#60a5fa');
      px(ctx, 2, i, s - 4, 1, '#60a5fa');
    }
    // Diagonal sheen pixels
    px(ctx, 5, 5, 3, 2, '#93c5fd');
    px(ctx, 13, 13, 3, 2, '#93c5fd');
  });

  const hazardStripe = makeCanvas(16, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#1e293b');
    for (let i = -s; i < s * 2; i += 6) {
      ctx.fillStyle = '#f59e0b';
      for (let d = 0; d < s; d += 1) {
        ctx.fillRect(i + d, d, 3, 1);
      }
    }
  }, 2, 1);

  const windowGlow = makeCanvas(16, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#334155');
    px(ctx, 2, 2, s - 4, s - 4, '#fbbf24');
    px(ctx, 4, 3, s - 8, s - 8, '#fef3c7');
    px(ctx, 7, 2, 2, s - 4, '#475569');
    px(ctx, 2, 7, s - 4, 2, '#475569');
  });

  const windowDark = makeCanvas(16, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#334155');
    px(ctx, 2, 2, s - 4, s - 4, '#1e293b');
    px(ctx, 3, 3, 4, 3, '#38bdf8');
    px(ctx, 7, 2, 2, s - 4, '#475569');
  });

  const water = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#3b7fa1');
    px(ctx, 4, 6, 8, 1, '#7dd3fc');
    px(ctx, 18, 14, 10, 1, '#7dd3fc');
    px(ctx, 8, 24, 9, 1, '#bae6fd');
    px(ctx, 20, 4, 6, 1, '#58a6cc');
  }, 2, 4);

  const windowCyan = makeCanvas(16, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#1e293b');
    px(ctx, 2, 2, s - 4, s - 4, '#0284c7');
    px(ctx, 3, 3, s - 6, s - 6, '#38bdf8');
    px(ctx, 4, 4, 5, 3, '#bae6fd');
  });

  const techWhite = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#e2e8f0');
    px(ctx, 0, 0, s, 2, '#f8fafc');
    px(ctx, 0, s - 2, s, 2, '#94a3b8');
    px(ctx, 0, 15, s, 1, '#cbd5e1');
    px(ctx, 15, 0, 1, s, '#cbd5e1');
    px(ctx, 3, 4, 2, 2, '#64748b');
    px(ctx, 25, 4, 2, 2, '#f59e0b');
    px(ctx, 3, 24, 2, 2, '#38bdf8');
  });

  const domeGlass = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#1d4ed8');
    for (let i = 0; i < s; i += 8) {
      px(ctx, i, 0, 1, s, '#93c5fd');
      px(ctx, 0, i, s, 1, '#60a5fa');
    }
    px(ctx, 4, 4, 4, 4, '#bae6fd');
    px(ctx, 12, 12, 4, 4, '#38bdf8');
  });

  const grassDeck = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#5da35e');
    px(ctx, 0, 0, s, 1, '#3e7844');
    px(ctx, 0, 0, 1, s, '#3e7844');
    px(ctx, 16, 0, 1, s, '#4c8c50');
    px(ctx, 0, 16, s, 1, '#4c8c50');
    px(ctx, 3, 4, 3, 2, '#7bc471');
    px(ctx, 19, 10, 4, 2, '#7bc471');
    px(ctx, 8, 22, 3, 2, '#4a854d');
    px(ctx, 23, 24, 2, 2, '#9ce084');
  }, 7, 7);

  const desertDeck = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#d99a54');
    px(ctx, 0, 0, s, 1, '#9f6934');
    px(ctx, 0, 0, 1, s, '#9f6934');
    px(ctx, 16, 0, 1, s, '#b87d41');
    px(ctx, 0, 16, s, 1, '#b87d41');
    px(ctx, 4, 7, 5, 2, '#eab875');
    px(ctx, 20, 12, 4, 2, '#b97b3f');
    px(ctx, 10, 23, 5, 2, '#eab875');
  }, 7, 7);

  const snowDeck = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#dbeafe');
    px(ctx, 0, 0, s, 1, '#93c5fd');
    px(ctx, 0, 0, 1, s, '#93c5fd');
    px(ctx, 16, 0, 1, s, '#bfdbfe');
    px(ctx, 0, 16, s, 1, '#bfdbfe');
    px(ctx, 5, 5, 4, 2, '#f8fafc');
    px(ctx, 18, 12, 5, 2, '#ffffff');
    px(ctx, 9, 24, 3, 2, '#bae6fd');
  }, 7, 7);

  const volcanicDeck = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#342c3b');
    px(ctx, 0, 0, s, 1, '#1e1924');
    px(ctx, 0, 0, 1, s, '#1e1924');
    px(ctx, 16, 0, 1, s, '#27202e');
    px(ctx, 0, 16, s, 1, '#27202e');
    px(ctx, 6, 8, 3, 2, '#4c4054');
    px(ctx, 21, 14, 3, 1, '#ea580c');
    px(ctx, 22, 14, 1, 1, '#fbbf24');
    px(ctx, 8, 25, 2, 1, '#dc2626');
  }, 7, 7);

  const crystalDeck = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#4c3478');
    px(ctx, 0, 0, s, 1, '#2d1c4d');
    px(ctx, 0, 0, 1, s, '#2d1c4d');
    px(ctx, 16, 0, 1, s, '#3b2661');
    px(ctx, 0, 16, s, 1, '#3b2661');
    px(ctx, 5, 6, 3, 2, '#6d4ca6');
    px(ctx, 19, 10, 2, 2, '#a855f7');
    px(ctx, 22, 23, 2, 2, '#38bdf8');
  }, 7, 7);

  const lavaRiver = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#c2410c');
    px(ctx, 3, 4, 9, 2, '#f97316');
    px(ctx, 14, 12, 11, 2, '#fbbf24');
    px(ctx, 5, 22, 10, 2, '#fb923c');
    px(ctx, 20, 26, 6, 2, '#fef08a');
  }, 2, 4);

  const iceWater = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#7dd3fc');
    px(ctx, 4, 5, 10, 1, '#e0f2fe');
    px(ctx, 16, 15, 9, 1, '#ffffff');
    px(ctx, 7, 25, 11, 1, '#bae6fd');
  }, 2, 4);

  const crystalRiver = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#3b0764');
    px(ctx, 4, 6, 10, 1, '#22d3ee');
    px(ctx, 15, 14, 9, 2, '#c084fc');
    px(ctx, 7, 24, 11, 1, '#38bdf8');
  }, 2, 4);

  cachedTextures = {
    terrain,
    terrainNight,
    padDeck,
    wallPanel,
    woodPlank,
    roofTile,
    roofTeal,
    solarPanel,
    hazardStripe,
    windowGlow,
    windowDark,
    windowCyan,
    techWhite,
    domeGlass,
    water,
    grassDeck,
    desertDeck,
    snowDeck,
    volcanicDeck,
    crystalDeck,
    lavaRiver,
    iceWater,
    crystalRiver,
  };
  return cachedTextures;
}
