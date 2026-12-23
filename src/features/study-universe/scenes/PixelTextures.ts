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
  waterEdge: THREE.CanvasTexture;
  sandPath: THREE.CanvasTexture;
  earthSide: THREE.CanvasTexture;
  desertSide: THREE.CanvasTexture;
  snowSide: THREE.CanvasTexture;
  volcanicSide: THREE.CanvasTexture;
  crystalSide: THREE.CanvasTexture;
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
    px(ctx, 0, 0, s, s, '#36cde0');
    // Subtle crisp tile border like Color Land
    px(ctx, 0, 0, s, 1, '#58e2f2');
    px(ctx, 0, 0, 1, s, '#58e2f2');
    px(ctx, 0, 16, s, 1, '#28b8cc');
    px(ctx, 16, 0, 1, s, '#28b8cc');
    // Sparkling surface highlights
    px(ctx, 4, 5, 6, 1, '#aef6ff');
    px(ctx, 19, 11, 7, 1, '#e0fbff');
    px(ctx, 7, 22, 6, 1, '#aef6ff');
    px(ctx, 21, 27, 5, 1, '#79e8f5');
  }, 4, 4);

  const waterEdge = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#22b8cf');
    // Bright top water rim
    px(ctx, 0, 0, s, 3, '#72eaf7');
    px(ctx, 0, 3, s, 1, '#e6fcff');
    // Mid-depth wave band
    px(ctx, 0, 10, s, 10, '#1aa3b8');
    // Deep lower water band
    px(ctx, 0, 20, s, 12, '#138699');
    // Signature stylized white wave ribbons (like Color Land!)
    for (let x = 0; x < s; x += 1) {
      const y1 = 11 + Math.round(Math.sin((x / s) * Math.PI * 2) * 1.4);
      const y2 = 21 + Math.round(Math.cos((x / s) * Math.PI * 2) * 1.5);
      px(ctx, x, y1, 1, 2, '#99f0fa');
      px(ctx, x, y2, 1, 1, '#73e2f0');
    }
  }, 5, 1);

  const sandPath = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#f6e4b8');
    // Crisp cozy tile grid lines
    px(ctx, 0, 0, s, 1, '#dfca95');
    px(ctx, 0, 0, 1, s, '#dfca95');
    px(ctx, 0, 16, s, 1, '#e5d19e');
    px(ctx, 16, 0, 1, s, '#e5d19e');
    // Sunlit bevel corners & pebble dots
    px(ctx, 1, 1, s - 1, 1, '#fcf2d6');
    px(ctx, 5, 7, 2, 1, '#e5cc93');
    px(ctx, 21, 19, 2, 1, '#e5cc93');
    px(ctx, 11, 26, 2, 1, '#fff8e7');
  }, 4, 4);

  const earthSide = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, 12, '#a87046');
    px(ctx, 0, 12, s, 10, '#8a5934');
    px(ctx, 0, 22, s, 10, '#694125');
    // Subtle pixel soil strata pebbles
    px(ctx, 4, 6, 4, 2, '#915d38');
    px(ctx, 20, 4, 5, 2, '#bd8356');
    px(ctx, 11, 15, 6, 2, '#734729');
    px(ctx, 24, 25, 4, 2, '#805232');
    px(ctx, 0, 12, s, 1, '#784c2d');
    px(ctx, 0, 22, s, 1, '#54331d');
  }, 4, 1);

  const desertSide = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, 11, '#d99a54');
    px(ctx, 0, 11, s, 11, '#bc7a3c');
    px(ctx, 0, 22, s, 10, '#8f5628');
    px(ctx, 6, 5, 5, 2, '#e8b374');
    px(ctx, 19, 15, 6, 2, '#a86931');
    px(ctx, 0, 11, s, 1, '#a66832');
    px(ctx, 0, 22, s, 1, '#73441e');
  }, 4, 1);

  const snowSide = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, 10, '#e2f1ff');
    px(ctx, 0, 10, s, 12, '#8cb8dc');
    px(ctx, 0, 22, s, 10, '#5a84ab');
    px(ctx, 5, 9, 4, 3, '#f8fafc');
    px(ctx, 18, 9, 5, 2, '#f8fafc');
    px(ctx, 11, 16, 6, 2, '#729ec4');
  }, 4, 1);

  const volcanicSide = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, 14, '#3d3345');
    px(ctx, 0, 14, s, 18, '#261f2b');
    // Glowing magma fissure veins along cliff edge
    px(ctx, 4, 11, 7, 2, '#f97316');
    px(ctx, 6, 11, 3, 1, '#fde047');
    px(ctx, 19, 17, 6, 2, '#ea580c');
    px(ctx, 21, 17, 2, 1, '#fbbf24');
  }, 4, 1);

  const crystalSide = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, 12, '#624196');
    px(ctx, 0, 12, s, 10, '#492d78');
    px(ctx, 0, 22, s, 10, '#321c57');
    px(ctx, 5, 10, 4, 3, '#c084fc');
    px(ctx, 21, 15, 3, 3, '#38bdf8');
  }, 4, 1);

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
    // Cheerful Color-Land sunlit lime-mint tile grid
    px(ctx, 0, 0, s, s, '#85dc78');
    px(ctx, 0, 0, s, 1, '#71c966');
    px(ctx, 0, 0, 1, s, '#71c966');
    px(ctx, 16, 0, 1, s, '#75ce6a');
    px(ctx, 0, 16, s, 1, '#75ce6a');
    // Subtle sunlit highlights & grass tufts
    px(ctx, 1, 1, 14, 1, '#9be88f');
    px(ctx, 17, 17, 14, 1, '#9be88f');
    px(ctx, 4, 6, 2, 2, '#69bd5e');
    px(ctx, 21, 9, 2, 2, '#a3ee97');
    px(ctx, 9, 22, 2, 2, '#69bd5e');
    px(ctx, 25, 25, 1, 1, '#fef08a');
    px(ctx, 6, 11, 1, 1, '#fef08a');
  }, 7, 7);

  const desertDeck = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#f2c179');
    px(ctx, 0, 0, s, 1, '#d9a459');
    px(ctx, 0, 0, 1, s, '#d9a459');
    px(ctx, 16, 0, 1, s, '#dfb06a');
    px(ctx, 0, 16, s, 1, '#dfb06a');
    px(ctx, 1, 1, 14, 1, '#fbd497');
    px(ctx, 4, 7, 5, 2, '#fce0b3');
    px(ctx, 20, 12, 4, 2, '#e2ad63');
    px(ctx, 10, 23, 5, 2, '#fce0b3');
  }, 7, 7);

  const snowDeck = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#e8f4ff');
    px(ctx, 0, 0, s, 1, '#bfdcf7');
    px(ctx, 0, 0, 1, s, '#bfdcf7');
    px(ctx, 16, 0, 1, s, '#cce4fa');
    px(ctx, 0, 16, s, 1, '#cce4fa');
    px(ctx, 5, 5, 4, 2, '#ffffff');
    px(ctx, 18, 12, 5, 2, '#ffffff');
    px(ctx, 9, 24, 3, 2, '#bae6fd');
  }, 7, 7);

  const volcanicDeck = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#463b4f');
    px(ctx, 0, 0, s, 1, '#2b2333');
    px(ctx, 0, 0, 1, s, '#2b2333');
    px(ctx, 16, 0, 1, s, '#362d3d');
    px(ctx, 0, 16, s, 1, '#362d3d');
    px(ctx, 6, 8, 3, 2, '#5c4e66');
    px(ctx, 20, 14, 4, 1, '#f97316');
    px(ctx, 21, 14, 2, 1, '#fde047');
    px(ctx, 8, 25, 3, 1, '#ea580c');
  }, 7, 7);

  const crystalDeck = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#634399');
    px(ctx, 0, 0, s, 1, '#442b70');
    px(ctx, 0, 0, 1, s, '#442b70');
    px(ctx, 16, 0, 1, s, '#523482');
    px(ctx, 0, 16, s, 1, '#523482');
    px(ctx, 5, 6, 3, 2, '#8b65c7');
    px(ctx, 19, 10, 2, 2, '#c084fc');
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
    waterEdge,
    sandPath,
    earthSide,
    desertSide,
    snowSide,
    volcanicSide,
    crystalSide,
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
