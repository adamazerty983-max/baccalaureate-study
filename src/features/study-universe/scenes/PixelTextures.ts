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
  roadDeck: THREE.CanvasTexture;
  cliffStrata: THREE.CanvasTexture;
}

let cachedTextures: PixelTextureSet | null = null;

function makeCanvas(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeatX = 1,
  repeatY = 1,
  crisp = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = !crisp;
    draw(ctx, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = crisp ? THREE.NearestFilter : THREE.LinearFilter;
  tex.minFilter = crisp ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = !crisp;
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

/** Deterministic PRNG for repeatable subtle geological grain & surface breakup. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawRockSurface(
  ctx: CanvasRenderingContext2D,
  s: number,
  base: string,
  dark: string,
  light: string,
  moss: string | null,
  seed: number
) {
  const rand = mulberry32(seed);
  px(ctx, 0, 0, s, s, base);

  // Subtle architectural stone/terrain slab grid for grounded scale
  ctx.strokeStyle = dark;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, s - 1, s - 1);
  ctx.beginPath();
  ctx.moveTo(0, s * 0.5);
  ctx.lineTo(s, s * 0.5);
  ctx.moveTo(s * 0.5, 0);
  ctx.lineTo(s * 0.5, s);
  ctx.stroke();

  // Geological speckle and subtle stone plate breakup
  for (let i = 0; i < 120; i += 1) {
    const x = Math.floor(rand() * s);
    const y = Math.floor(rand() * s);
    const w = 1 + Math.floor(rand() * 4);
    const h = 1 + Math.floor(rand() * 3);
    ctx.globalAlpha = 0.14 + rand() * 0.18;
    px(ctx, x, y, w, h, rand() > 0.45 ? light : dark);
  }

  // Restrained biome patches (moss / frost / ash / dust)
  if (moss) {
    for (let i = 0; i < 14; i += 1) {
      const x = Math.floor(rand() * (s - 6));
      const y = Math.floor(rand() * (s - 6));
      const w = 4 + Math.floor(rand() * 10);
      const h = 3 + Math.floor(rand() * 8);
      ctx.globalAlpha = 0.16 + rand() * 0.14;
      px(ctx, x, y, w, h, moss);
    }
  }
  ctx.globalAlpha = 1;
}

function drawStrataWall(
  ctx: CanvasRenderingContext2D,
  s: number,
  bands: [string, string, string, string],
  veinColor: string | null,
  seed: number
) {
  const rand = mulberry32(seed);
  px(ctx, 0, 0, s, s * 0.24, bands[0]);
  px(ctx, 0, s * 0.24, s, s * 0.28, bands[1]);
  px(ctx, 0, s * 0.52, s, s * 0.26, bands[2]);
  px(ctx, 0, s * 0.78, s, s * 0.22, bands[3]);

  // Horizontal bedding planes & vertical fracture lines
  const seams = [s * 0.24, s * 0.52, s * 0.78];
  for (const y of seams) {
    ctx.globalAlpha = 0.45;
    px(ctx, 0, Math.round(y), s, 2, bands[3]);
    ctx.globalAlpha = 0.18;
    px(ctx, 0, Math.round(y) + 2, s, 1, bands[0]);
  }
  for (let i = 0; i < 18; i += 1) {
    const vx = Math.floor(rand() * s);
    const vy = Math.floor(rand() * s * 0.75);
    const vh = 6 + Math.floor(rand() * 14);
    ctx.globalAlpha = 0.22;
    px(ctx, vx, vy, 2, vh, bands[3]);
    px(ctx, vx + 2, vy, 1, vh, bands[0]);
  }
  for (let i = 0; i < 65; i += 1) {
    const x = Math.floor(rand() * s);
    const y = Math.floor(rand() * s);
    ctx.globalAlpha = 0.18;
    px(ctx, x, y, 2 + Math.floor(rand() * 5), 2, rand() > 0.5 ? bands[0] : bands[3]);
  }
  if (veinColor) {
    ctx.globalAlpha = 0.72;
    px(ctx, 8, Math.floor(s * 0.42), 16, 2, veinColor);
    px(ctx, 36, Math.floor(s * 0.68), 18, 2, veinColor);
    ctx.globalAlpha = 1;
  }
  ctx.globalAlpha = 1;
}

export function getPixelTextureSet(): PixelTextureSet {
  if (cachedTextures) return cachedTextures;

  // Muted sci-fi terrain plates (zero neon lime or toy beige!)
  const terrain = makeCanvas(64, (ctx, s) => {
    drawRockSurface(ctx, s, '#4c6562', '#2f4142', '#64807c', '#3d584d', 101);
  }, 5, 5);

  const terrainNight = makeCanvas(64, (ctx, s) => {
    drawRockSurface(ctx, s, '#36494b', '#1e2b30', '#4a6063', '#2d4540', 102);
  }, 5, 5);

  // Grated metallic construction pad with muted amber perimeter line
  const padDeck = makeCanvas(64, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#2f3846');
    px(ctx, 0, 0, s, 4, '#475569');
    px(ctx, 0, s - 4, s, 4, '#1b222c');
    px(ctx, 0, 0, 4, s, '#475569');
    px(ctx, s - 4, 0, 4, s, '#1b222c');
    // Subtle deck plating
    ctx.strokeStyle = '#3d4859';
    ctx.lineWidth = 1;
    for (let i = 16; i < s; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 4);
      ctx.lineTo(i, s - 4);
      ctx.moveTo(4, i);
      ctx.lineTo(s - 4, i);
      ctx.stroke();
    }
    // Restrained amber perimeter marking
    ctx.strokeStyle = '#d48d2f';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, s - 16, s - 16);
    // Landing crosshair
    px(ctx, s / 2 - 1, 20, 2, s - 40, '#5a687c');
    px(ctx, 20, s / 2 - 1, s - 40, 2, '#5a687c');
    px(ctx, s / 2 - 3, s / 2 - 3, 6, 6, '#2f3846');
    px(ctx, s / 2 - 2, s / 2 - 2, 4, 4, '#e09a38');
  }, 1, 1, true);

  // Brushed ceramic-slate wall panel with recessed panel seams & micro rivets
  const wallPanel = makeCanvas(64, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#b8c3d0');
    px(ctx, 0, 0, s, 3, '#d7e0ea');
    px(ctx, 0, s - 4, s, 4, '#8896a8');
    // Vertical recessed seams
    for (let x = 16; x < s; x += 16) {
      px(ctx, x, 0, 1, s, '#778599');
      px(ctx, x + 1, 0, 1, s, '#d3dce6');
    }
    // Mid horizontal band
    px(ctx, 0, 30, s, 2, '#7d8ba0');
    px(ctx, 0, 32, s, 1, '#dce4ec');
    // Corner rivets
    for (const rx of [4, 12, 20, 28, 36, 44, 52, 60]) {
      px(ctx, rx, 6, 2, 2, '#64748b');
      px(ctx, rx, 56, 2, 2, '#64748b');
    }
  });

  // High-craft ceramic white architectural plating (primary sci-fi building material)
  const techWhite = makeCanvas(64, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#d2dbe6');
    px(ctx, 0, 0, s, 3, '#e5ebf2');
    px(ctx, 0, s - 4, s, 4, '#9aa8ba');
    // Subtle beveled sub-panels
    px(ctx, 0, 31, s, 2, '#8b99ac');
    px(ctx, 0, 33, s, 1, '#e8eef5');
    px(ctx, 31, 0, 2, s, '#8b99ac');
    px(ctx, 33, 0, 1, s, '#e8eef5');
    // Subtle ventilation louver strip & micro status dots
    for (let ly = 44; ly <= 52; ly += 4) {
      px(ctx, 8, ly, 16, 2, '#64748b');
    }
    px(ctx, 50, 8, 4, 4, '#38a8d8');
    px(ctx, 42, 8, 4, 4, '#d89535');
    px(ctx, 6, 6, 2, 2, '#6f7e91');
    px(ctx, 56, 56, 2, 2, '#6f7e91');
  });

  // Dark slate industrial alloy wood/crate substitute
  const woodPlank = makeCanvas(64, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#566270');
    for (let y = 0; y < s; y += 16) {
      px(ctx, 0, y, s, 2, '#36404c');
      px(ctx, 0, y + 2, s, 1, '#6f7d8f');
    }
    px(ctx, 20, 0, 2, 16, '#36404c');
    px(ctx, 44, 16, 2, 16, '#36404c');
    px(ctx, 28, 32, 2, 16, '#36404c');
    px(ctx, 12, 48, 2, 16, '#36404c');
  });

  // Terracotta industrial accent plating
  const roofTile = makeCanvas(64, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#b87638');
    for (let y = 0; y < s; y += 8) {
      px(ctx, 0, y, s, 1, '#7d4d20');
      px(ctx, 0, y + 1, s, 1, '#d19252');
    }
  });

  const roofTeal = makeCanvas(64, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#365861');
    for (let y = 0; y < s; y += 8) {
      px(ctx, 0, y, s, 1, '#223840');
      px(ctx, 0, y + 1, s, 1, '#4c7580');
    }
  });

  // High-density photovoltaic solar array
  const solarPanel = makeCanvas(64, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#152e52');
    px(ctx, 0, 0, s, 3, '#94a3b8');
    px(ctx, 0, s - 3, s, 3, '#64748b');
    px(ctx, 0, 0, 3, s, '#94a3b8');
    px(ctx, s - 3, 0, 3, s, '#64748b');
    for (let i = 10; i < s - 4; i += 9) {
      px(ctx, i, 3, 1, s - 6, '#387ab8');
    }
    for (let j = 12; j < s - 4; j += 12) {
      px(ctx, 3, j, s - 6, 1, '#387ab8');
    }
    // Subtle angled sheen band
    ctx.fillStyle = 'rgba(147, 197, 253, 0.22)';
    ctx.beginPath();
    ctx.moveTo(4, 30);
    ctx.lineTo(30, 4);
    ctx.lineTo(42, 4);
    ctx.lineTo(4, 42);
    ctx.closePath();
    ctx.fill();
  }, 1, 1, true);

  const hazardStripe = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#26303d');
    ctx.fillStyle = '#cf8d2e';
    for (let i = -s; i < s * 2; i += 12) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 6, 0);
      ctx.lineTo(i + 6 + s, s);
      ctx.lineTo(i + s, s);
      ctx.closePath();
      ctx.fill();
    }
  }, 2, 1, true);

  // Warm recessed interior amber glazing (cozy inhabited sci-fi feel)
  const windowGlow = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#232c38');
    px(ctx, 3, 3, s - 6, s - 6, '#c47b27');
    px(ctx, 5, 5, s - 10, s - 10, '#f4b54d');
    px(ctx, 7, 6, s - 14, s - 16, '#ffe19e');
    // Recessed mullions
    px(ctx, 15, 3, 2, s - 6, '#2f3a4a');
    px(ctx, 3, 15, s - 6, 2, '#2f3a4a');
  }, 1, 1, true);

  const windowDark = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#1f2833');
    px(ctx, 3, 3, s - 6, s - 6, '#283647');
    px(ctx, 5, 5, 8, 6, '#3c556e');
    px(ctx, 15, 3, 2, s - 6, '#1f2833');
    px(ctx, 3, 15, s - 6, 2, '#1f2833');
  }, 1, 1, true);

  // Restrained cyan instrument/observation glazing
  const windowCyan = makeCanvas(32, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#1e2938');
    px(ctx, 3, 3, s - 6, s - 6, '#1c638c');
    px(ctx, 5, 5, s - 10, s - 10, '#3aa4d4');
    px(ctx, 6, 6, 9, 5, '#a6dcf2');
    px(ctx, 15, 3, 2, s - 6, '#233042');
  }, 1, 1, true);

  // Geodesic dome glazing with architectural structural ribs
  const domeGlass = makeCanvas(64, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#205675');
    ctx.fillStyle = '#31799e';
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, 0, s, s * 0.45);
    ctx.globalAlpha = 0.25;
    ctx.fillRect(6, 6, s * 0.35, s * 0.25);
    ctx.globalAlpha = 1;
    for (let i = 0; i < s; i += 16) {
      px(ctx, i, 0, 2, s, '#b8cad9');
      px(ctx, 0, i, s, 2, '#9eb3c4');
    }
  });

  // Recessed dark slate water basin (no neon toy cyan!)
  const water = makeCanvas(64, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#1d4f63');
    const rand = mulberry32(404);
    for (let i = 0; i < 40; i += 1) {
      const x = Math.floor(rand() * s);
      const y = Math.floor(rand() * s);
      ctx.globalAlpha = 0.22;
      px(ctx, x, y, 8 + Math.floor(rand() * 10), 2, rand() > 0.4 ? '#367e99' : '#143847');
    }
    ctx.globalAlpha = 0.3;
    px(ctx, 10, 14, 14, 1, '#79bfd6');
    px(ctx, 36, 40, 16, 1, '#79bfd6');
    ctx.globalAlpha = 1;
  }, 3, 3);

  const waterEdge = makeCanvas(64, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#194557');
    px(ctx, 0, 0, s, 4, '#3d8aa6');
    px(ctx, 0, s * 0.5, s, s * 0.5, '#123240');
  }, 3, 1);

  // Dark metallic colony roadway / service walkway
  const roadDeck = makeCanvas(64, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#2e3744');
    px(ctx, 0, 0, s, 2, '#4a5769');
    px(ctx, 0, s - 2, s, 2, '#4a5769');
    // Center dashed muted guide line
    for (let x = 4; x < s; x += 16) {
      px(ctx, x, s / 2 - 1, 8, 2, '#8b99ad');
    }
  }, 6, 1);

  const sandPath = roadDeck;

  // Geological cliff strata textures for each biome
  const earthSide = makeCanvas(64, (ctx, s) => {
    drawStrataWall(ctx, s, ['#495d5f', '#35454d', '#28343d', '#1c252d'], null, 201);
  }, 4, 1);

  const desertSide = makeCanvas(64, (ctx, s) => {
    drawStrataWall(ctx, s, ['#87684b', '#6b4f3a', '#4f3a2c', '#382820'], null, 202);
  }, 4, 1);

  const snowSide = makeCanvas(64, (ctx, s) => {
    drawStrataWall(ctx, s, ['#98aec2', '#647d96', '#44586e', '#2c3a4c'], null, 203);
  }, 4, 1);

  const volcanicSide = makeCanvas(64, (ctx, s) => {
    drawStrataWall(ctx, s, ['#3d3745', '#2a2530', '#1e1a24', '#141118'], '#d45a24', 204);
  }, 4, 1);

  const crystalSide = makeCanvas(64, (ctx, s) => {
    drawStrataWall(ctx, s, ['#4b3e66', '#362b4d', '#261e38', '#1a1429'], '#8f6de0', 205);
  }, 4, 1);

  const cliffStrata = earthSide;

  // Muted, atmospheric top surfaces per biome (sophisticated strategy-game palette)
  const grassDeck = makeCanvas(64, (ctx, s) => {
    drawRockSurface(ctx, s, '#5c7c73', '#3b5252', '#77998f', '#4b735c', 301);
  }, 5, 5);

  const desertDeck = makeCanvas(64, (ctx, s) => {
    drawRockSurface(ctx, s, '#8e7152', '#664e39', '#ab8b68', '#7a5d42', 302);
  }, 5, 5);

  const snowDeck = makeCanvas(64, (ctx, s) => {
    drawRockSurface(ctx, s, '#a8bccc', '#798fa3', '#c8d7e4', '#92a9bf', 303);
  }, 5, 5);

  const volcanicDeck = makeCanvas(64, (ctx, s) => {
    drawRockSurface(ctx, s, '#36323d', '#1f1c24', '#4d4757', '#593326', 304);
  }, 5, 5);

  const crystalDeck = makeCanvas(64, (ctx, s) => {
    drawRockSurface(ctx, s, '#43385c', '#29213d', '#5d4f7d', '#574082', 305);
  }, 5, 5);

  const lavaRiver = makeCanvas(64, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#7d2f18');
    px(ctx, 6, 8, 20, 4, '#c74f1e');
    px(ctx, 26, 28, 24, 4, '#de7728');
    px(ctx, 10, 48, 18, 3, '#c74f1e');
  }, 2, 2);

  const iceWater = makeCanvas(64, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#487394');
    px(ctx, 8, 12, 22, 2, '#9bc4e0');
    px(ctx, 30, 34, 24, 2, '#bddaf0');
  }, 2, 2);

  const crystalRiver = makeCanvas(64, (ctx, s) => {
    px(ctx, 0, 0, s, s, '#2e224f');
    px(ctx, 8, 14, 20, 3, '#6e56a8');
    px(ctx, 28, 38, 22, 2, '#4ba8cc');
  }, 2, 2);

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
    roadDeck,
    cliffStrata,
  };
  return cachedTextures;
}
