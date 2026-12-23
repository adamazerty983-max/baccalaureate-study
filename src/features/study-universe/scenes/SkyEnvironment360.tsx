import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface SkyEnvironment360Props {
  isNight: boolean;
  worldId: string;
}

interface CelestialSpec {
  pos: [number, number, number];
  radius: number;
  color: string;
  bandColor: string;
  haloColor: string;
  hasRing?: boolean;
  ringColor?: string;
  moonPos?: [number, number, number];
  moonColor?: string;
}

function getWorldPalette(worldId: string) {
  if (worldId === 'pastel-coast') {
    return {
      nightZenith: '#0c1638',
      nightHorizon: '#1e2c5e',
      nightNadir: '#070d24',
      dayZenith: '#71c6e0',
      dayHorizon: '#e8e0b8',
      dayNadir: '#52a8c7',
      primaryPlanet: '#fb923c',
      nebulaA: '#f59e0b',
      nebulaB: '#38bdf8',
    };
  }
  if (worldId === 'snowy-station') {
    return {
      nightZenith: '#0b1436',
      nightHorizon: '#203363',
      nightNadir: '#060c22',
      dayZenith: '#64b5dc',
      dayHorizon: '#dff4ff',
      dayNadir: '#4a98c2',
      primaryPlanet: '#bae6fd',
      nebulaA: '#818cf8',
      nebulaB: '#38bdf8',
    };
  }
  if (worldId === 'magma-forge') {
    return {
      nightZenith: '#1a0a18',
      nightHorizon: '#3d1924',
      nightNadir: '#100610',
      dayZenith: '#7c4352',
      dayHorizon: '#f5b895',
      dayNadir: '#572c38',
      primaryPlanet: '#f97316',
      nebulaA: '#ef4444',
      nebulaB: '#fbbf24',
    };
  }
  if (worldId === 'crystal-nebula') {
    return {
      nightZenith: '#14082e',
      nightHorizon: '#321663',
      nightNadir: '#0a041a',
      dayZenith: '#7c6bc4',
      dayHorizon: '#ddd0fa',
      dayNadir: '#584499',
      primaryPlanet: '#c084fc',
      nebulaA: '#a855f7',
      nebulaB: '#22d3ee',
    };
  }
  // Lush Nova Terra: bright, calm, unmistakable Color-Land sky blue / Poly-Star violet cosmos
  return {
    nightZenith: '#100d2e',
    nightHorizon: '#2a1d54',
    nightNadir: '#080c24',
    dayZenith: '#6ec4de',
    dayHorizon: '#c9edf5',
    dayNadir: '#59aec9',
    primaryPlanet: '#7dd3fc',
    nebulaA: '#a855f7',
    nebulaB: '#2dd4bf',
  };
}

function fibonacciSpherePoint(index: number, total: number, radius: number): [number, number, number] {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const yNorm = 1 - (index / Math.max(1, total - 1)) * 2;
  const rSlice = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
  const theta = goldenAngle * index;
  return [
    Math.cos(theta) * rSlice * radius,
    yNorm * radius,
    Math.sin(theta) * rSlice * radius,
  ];
}

/**
 * Full 360° Pixel-Art Sky & Space Panorama rendered via a synced PerspectiveCamera
 * into a crisp NearestFilter RenderTarget and bound to `scene.background`.
 *
 * Notice the isometric camera tilts downward ~35° (pitch -35°, fov 54°), so its
 * visible vertical elevation band spans roughly -62° to -8° around the equator,
 * plus higher elevations when the user tilts the camera up. Placing celestial
 * bodies, nebula belts, and distant floating islands across [-42° .. +20°] across
 * ALL 360° azimuths guarantees rich cosmic & day scenery from every camera angle!
 */
export const SkyEnvironment360: React.FC<SkyEnvironment360Props> = ({ isNight, worldId }) => {
  const { gl, scene, camera, size } = useThree();

  const resources = useMemo(() => {
    const skyScene = new THREE.Scene();
    const skyCamera = new THREE.PerspectiveCamera(56, 1, 0.1, 240);

    const rt = new THREE.WebGLRenderTarget(360, 200, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      type: THREE.HalfFloatType,
      depthBuffer: true,
      generateMipmaps: false,
    });
    rt.texture.minFilter = THREE.NearestFilter;
    rt.texture.magFilter = THREE.NearestFilter;
    rt.texture.generateMipmaps = false;

    const palette = getWorldPalette(worldId);
    const disposables: Array<{ dispose: () => void }> = [];

    // 1. 360° Banded Pixel-Art Sky Dome Shader (centered on isometric pitch band)
    const domeGeo = new THREE.SphereGeometry(150, 28, 18);
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color(isNight ? palette.nightZenith : palette.dayZenith) },
        uHorizon: { value: new THREE.Color(isNight ? palette.nightHorizon : palette.dayHorizon) },
        uNadir: { value: new THREE.Color(isNight ? palette.nightNadir : palette.dayNadir) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uNadir;
        varying vec3 vDir;
        void main() {
          // Shift horizon center slightly downward (-0.28) to match isometric view horizon
          float y = clamp(vDir.y + 0.28, -1.0, 1.0);
          float qy = floor(y * 16.0) / 16.0;
          vec3 col = qy >= 0.0
            ? mix(uHorizon, uZenith, pow(clamp(qy, 0.0, 1.0), 0.78))
            : mix(uHorizon, uNadir, pow(clamp(-qy, 0.0, 1.0), 0.85));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    skyScene.add(new THREE.Mesh(domeGeo, domeMat));
    disposables.push(domeGeo, domeMat);

    skyScene.add(new THREE.AmbientLight(isNight ? '#cbd5e1' : '#ffffff', isNight ? 0.9 : 1.05));
    const sunDir = new THREE.DirectionalLight(isNight ? '#fde68a' : '#fff7ed', isNight ? 1.2 : 1.3);
    sunDir.position.set(20, 35, 18);
    skyScene.add(sunDir);

    const driftGroup = new THREE.Group();
    skyScene.add(driftGroup);

    const twinkleEntries: Array<{
      mesh: THREE.Mesh;
      baseScale: number;
      phase: number;
      speed: number;
    }> = [];

    const cloudEntries: Array<{
      group: THREE.Group;
      angle: number;
      radius: number;
      y: number;
      speed: number;
    }> = [];

    const meteorEntries: Array<{
      group: THREE.Group;
      cycleSeconds: number;
      offset: number;
      startPos: [number, number, number];
      vel: [number, number, number];
    }> = [];

    if (isNight) {
      // 2. Dense 360° Multi-Tier Pixel Starfield (480 stars evenly around full sphere)
      const starGeo = new THREE.BoxGeometry(1, 1, 1);
      disposables.push(starGeo);

      const starColors = ['#ffffff', '#fef3c7', '#fde68a', '#bae6fd', '#fbcfe8'];
      const starMats = starColors.map((c) => {
        const m = new THREE.MeshBasicMaterial({ color: c });
        disposables.push(m);
        return m;
      });

      const TOTAL_STARS = 480;
      for (let i = 0; i < TOTAL_STARS; i += 1) {
        const r = 92 + (i % 5) * 6;
        const pos = fibonacciSpherePoint(i, TOTAL_STARS, r);
        const baseScale = i % 11 === 0 ? 0.56 : i % 3 === 0 ? 0.36 : 0.22;
        const mesh = new THREE.Mesh(starGeo, starMats[i % starMats.length]);
        mesh.position.set(pos[0], pos[1], pos[2]);
        mesh.scale.setScalar(baseScale);
        skyScene.add(mesh);

        if (i % 4 === 0) {
          twinkleEntries.push({
            mesh,
            baseScale,
            phase: (i * 1.37) % (Math.PI * 2),
            speed: 1.3 + (i % 5) * 0.35,
          });
        }
      }

      // 3. Subtle 360° Micro-Pixel Cosmic Dust Belt (soft & starry, no chunky streaks)
      const nebGeo = new THREE.BoxGeometry(1, 1, 1);
      const nebMatA = new THREE.MeshBasicMaterial({ color: palette.nebulaA, transparent: true, opacity: 0.14 });
      const nebMatB = new THREE.MeshBasicMaterial({ color: palette.nebulaB, transparent: true, opacity: 0.12 });
      disposables.push(nebGeo, nebMatA, nebMatB);

      const nebulaGroup = new THREE.Group();
      nebulaGroup.rotation.set(0.24, 0.3, 0.32);
      for (let i = 0; i < 180; i += 1) {
        const angle = (i / 180) * Math.PI * 2;
        const spreadR = 104 + ((i * 13) % 10);
        const spreadY = -24 + Math.sin(i * 2.7) * 9;
        const m = new THREE.Mesh(nebGeo, i % 2 === 0 ? nebMatA : nebMatB);
        m.position.set(Math.cos(angle) * spreadR, spreadY, Math.sin(angle) * spreadR);
        const s = 0.65 + (i % 3) * 0.35;
        m.scale.set(s * 1.4, s * 0.9, s);
        nebulaGroup.add(m);
      }
      skyScene.add(nebulaGroup);

      // 4. Five Celestial Bodies across ALL 360° Quadrants positioned directly inside
      //    the isometric camera's elevation band (y = -46 .. -12 at radius ~95)!
      //    Note: Initial camera is at [+22, +23, +22] looking toward [-1, -1, -1].
      //    Right of screen = [+1, 0, -1], Left of screen = [-1, 0, +1],
      //    Top-right of initial view = around [-18, -14, -84] or [-12, -16, -86]!
      const celestials: CelestialSpec[] = [
        // Initial View Top-Right: Pastel Rose Ringed Planet + Companion Moon (Image 1 signature!)
        {
          pos: [-16, -15, -88],
          radius: 4.8,
          color: palette.primaryPlanet,
          bandColor: '#fce7f3',
          haloColor: '#fbcfe8',
          hasRing: true,
          ringColor: '#fde68a',
          moonPos: [7.4, -2.0, 1.5],
          moonColor: '#fef3c7',
        },
        // Initial View Far-Left / Rotate Left: Lavender Ice Moon
        {
          pos: [-86, -18, -10],
          radius: 3.9,
          color: '#a78bfa',
          bandColor: '#ddd6fe',
          haloColor: '#c4b5fd',
          moonPos: [-5.5, 2.2, 1.2],
          moonColor: '#f5d0fe',
        },
        // Rotate 90° Right (SE): Turquoise Ringed Giant
        {
          pos: [84, -22, -26],
          radius: 4.4,
          color: '#38bdf8',
          bandColor: '#bae6fd',
          haloColor: '#7dd3fc',
          hasRing: true,
          ringColor: '#a5f3fc',
          moonPos: [-6.2, 1.8, -1.0],
          moonColor: '#e0f2fe',
        },
        // Rotate 180° (Opposite side SW): Warm Amber Dwarf Planet
        {
          pos: [32, -18, 84],
          radius: 4.0,
          color: '#f59e0b',
          bandColor: '#fde68a',
          haloColor: '#fcd34d',
          moonPos: [5.4, -1.4, -1.0],
          moonColor: '#fef08a',
        },
        // Rotate 270° (NW): Emerald Crescent & Star Cluster
        {
          pos: [-58, -24, 68],
          radius: 3.6,
          color: '#34d399',
          bandColor: '#a7f3d0',
          haloColor: '#6ee7b7',
          moonPos: [-4.6, 2.0, -1.1],
          moonColor: '#d1fae5',
        },
      ];

      for (const c of celestials) {
        const pGroup = new THREE.Group();
        pGroup.position.set(c.pos[0], c.pos[1], c.pos[2]);

        const bodyGeo = new THREE.IcosahedronGeometry(c.radius, 1);
        const bodyMat = new THREE.MeshLambertMaterial({ color: c.color, flatShading: true });
        pGroup.add(new THREE.Mesh(bodyGeo, bodyMat));
        disposables.push(bodyGeo, bodyMat);

        const bandGeo = new THREE.CylinderGeometry(c.radius * 1.02, c.radius * 1.02, c.radius * 0.34, 12);
        const bandMat = new THREE.MeshBasicMaterial({ color: c.bandColor, transparent: true, opacity: 0.45 });
        const bandMesh = new THREE.Mesh(bandGeo, bandMat);
        bandMesh.rotation.z = 0.25;
        pGroup.add(bandMesh);
        disposables.push(bandGeo, bandMat);

        const haloGeo = new THREE.IcosahedronGeometry(c.radius * 1.24, 1);
        const haloMat = new THREE.MeshBasicMaterial({ color: c.haloColor, transparent: true, opacity: 0.14 });
        pGroup.add(new THREE.Mesh(haloGeo, haloMat));
        disposables.push(haloGeo, haloMat);

        if (c.hasRing && c.ringColor) {
          const ringGeo = new THREE.RingGeometry(c.radius * 1.45, c.radius * 1.9, 18);
          const ringMat = new THREE.MeshBasicMaterial({
            color: c.ringColor,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.55,
          });
          const ring = new THREE.Mesh(ringGeo, ringMat);
          ring.rotation.set(1.22, 0.2, 0.28);
          pGroup.add(ring);
          disposables.push(ringGeo, ringMat);
        }

        if (c.moonPos && c.moonColor) {
          const moonGeo = new THREE.IcosahedronGeometry(c.radius * 0.24, 1);
          const moonMat = new THREE.MeshBasicMaterial({ color: c.moonColor });
          const moon = new THREE.Mesh(moonGeo, moonMat);
          moon.position.set(c.moonPos[0], c.moonPos[1], c.moonPos[2]);
          pGroup.add(moon);
          disposables.push(moonGeo, moonMat);
        }

        skyScene.add(pGroup);
      }

      // 5. 360° Ring of Distant Floating Asteroids & Faraway Mini Sky-Islands around the lower horizon
      const rockGeo = new THREE.DodecahedronGeometry(1, 0);
      const rockMat = new THREE.MeshLambertMaterial({ color: '#334155', flatShading: true });
      const beaconGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
      const beaconMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
      disposables.push(rockGeo, rockMat, beaconGeo, beaconMat);

      for (let i = 0; i < 28; i += 1) {
        const angle = (i / 28) * Math.PI * 2 + 0.14;
        const dist = 78 + (i % 4) * 8;
        const y = -42 + ((i * 5) % 24);
        const cluster = new THREE.Group();
        cluster.position.set(Math.cos(angle) * dist, y, Math.sin(angle) * dist);

        const rock = new THREE.Mesh(rockGeo, rockMat);
        const s = 1.2 + (i % 3) * 0.65;
        rock.scale.set(s * 1.4, s * 0.72, s);
        rock.rotation.set(i * 0.4, i * 0.9, 0);
        cluster.add(rock);

        if (i % 3 === 0) {
          const light = new THREE.Mesh(beaconGeo, beaconMat);
          light.position.set(0, s * 0.78, 0);
          cluster.add(light);
        }
        driftGroup.add(cluster);
      }

      // 6. Sparse, Lightweight Pooled Night Meteors / Shooting Stars (2 pooled objects, zero clutter)
      const meteorHeadGeo = new THREE.BoxGeometry(0.65, 0.65, 0.65);
      const meteorTailGeo = new THREE.BoxGeometry(0.32, 0.32, 4.6);
      const meteorMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
      const meteorTailMat = new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.72 });
      disposables.push(meteorHeadGeo, meteorTailGeo, meteorMat, meteorTailMat);

      const meteorConfigs: Array<{
        cycleSeconds: number;
        offset: number;
        startPos: [number, number, number];
        vel: [number, number, number];
      }> = [
        { cycleSeconds: 9.5, offset: 1.5, startPos: [-55, -2, -75], vel: [52, -26, 20] },
        { cycleSeconds: 13.0, offset: 7.2, startPos: [62, -6, -68], vel: [-48, -24, 24] },
      ];

      for (const mc of meteorConfigs) {
        const mg = new THREE.Group();
        mg.visible = false;
        mg.add(new THREE.Mesh(meteorHeadGeo, meteorMat));
        const tail = new THREE.Mesh(meteorTailGeo, meteorTailMat);
        tail.position.set(0, 0, -2.5);
        mg.add(tail);
        mg.lookAt(
          mc.startPos[0] + mc.vel[0],
          mc.startPos[1] + mc.vel[1],
          mc.startPos[2] + mc.vel[2]
        );
        skyScene.add(mg);
        meteorEntries.push({ group: mg, ...mc });
      }
    } else {
      // DAY MODE: Crisp Radiant Pixel-Art Azure Sky, Golden Sun, Distant Pale Planet, Two-Tone Clouds & Islands
      const sunGroup = new THREE.Group();
      sunGroup.position.set(-18, -12, -84);
      const sunGeo = new THREE.IcosahedronGeometry(5.2, 1);
      const sunMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
      const sunHaloGeo = new THREE.IcosahedronGeometry(7.2, 1);
      const sunHaloMat = new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.34 });
      sunGroup.add(new THREE.Mesh(sunGeo, sunMat));
      sunGroup.add(new THREE.Mesh(sunHaloGeo, sunHaloMat));
      skyScene.add(sunGroup);
      disposables.push(sunGeo, sunMat, sunHaloGeo, sunHaloMat);

      // Subtle Distant Daytime Crescent Moon / Pale Planet on opposite horizon
      const dayMoonGeo = new THREE.IcosahedronGeometry(3.4, 1);
      const dayMoonMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.42 });
      const dayMoon = new THREE.Mesh(dayMoonGeo, dayMoonMat);
      dayMoon.position.set(76, -15, -42);
      skyScene.add(dayMoon);
      disposables.push(dayMoonGeo, dayMoonMat);

      // 360° Ring of Multi-Block Two-Tone Pixel Cumulus Clouds
      const cGeo = new THREE.BoxGeometry(1, 1, 1);
      const cMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
      const cShadeMat = new THREE.MeshBasicMaterial({ color: '#bae6fd' });
      disposables.push(cGeo, cMat, cShadeMat);

      for (let i = 0; i < 20; i += 1) {
        const angle = (i / 20) * Math.PI * 2;
        const radius = 76 + (i % 3) * 9;
        const y = -32 + ((i * 7) % 22);
        const cg = new THREE.Group();

        const base = new THREE.Mesh(cGeo, cShadeMat);
        base.scale.set(7.2, 1.3, 3.6);
        cg.add(base);

        const top = new THREE.Mesh(cGeo, cMat);
        top.position.set(0, 1.05, 0);
        top.scale.set(4.8, 1.45, 2.6);
        cg.add(top);

        const puff = new THREE.Mesh(cGeo, cMat);
        puff.position.set(-2.3, 0.55, 0.2);
        puff.scale.set(2.6, 1.15, 2.2);
        cg.add(puff);

        cg.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        cg.lookAt(0, y, 0);
        skyScene.add(cg);

        cloudEntries.push({
          group: cg,
          angle,
          radius,
          y,
          speed: 0.015 + (i % 4) * 0.004,
        });
      }

      // 360° Distant Floating Sky-Islands around lower horizon
      const islTopGeo = new THREE.BoxGeometry(5.2, 1.0, 5.2);
      const islTopMat = new THREE.MeshLambertMaterial({ color: '#4ade80' });
      const islRockGeo = new THREE.ConeGeometry(2.9, 3.6, 5);
      const islRockMat = new THREE.MeshLambertMaterial({ color: '#64748b', flatShading: true });
      disposables.push(islTopGeo, islTopMat, islRockGeo, islRockMat);

      for (let i = 0; i < 12; i += 1) {
        const angle = (i / 12) * Math.PI * 2 + 0.25;
        const dist = 82 + (i % 3) * 8;
        const y = -45 + (i % 3) * 5;
        const ig = new THREE.Group();
        ig.position.set(Math.cos(angle) * dist, y, Math.sin(angle) * dist);
        const s = 0.85 + (i % 3) * 0.45;
        ig.scale.setScalar(s);

        ig.add(new THREE.Mesh(islTopGeo, islTopMat));
        const base = new THREE.Mesh(islRockGeo, islRockMat);
        base.position.set(0, -2.2, 0);
        base.rotation.x = Math.PI;
        ig.add(base);
        skyScene.add(ig);
      }
    }

    return { skyScene, skyCamera, rt, driftGroup, twinkleEntries, cloudEntries, meteorEntries, disposables };
  }, [isNight, worldId]);

  useEffect(() => {
    const pixelRatio = Math.min(1.5, gl.getPixelRatio());
    const pixelSize = Math.max(2, Math.round(2 * pixelRatio));
    const w = Math.min(320, Math.max(120, Math.floor(size.width / pixelSize)));
    const h = Math.min(200, Math.max(80, Math.floor(size.height / pixelSize)));
    resources.rt.setSize(w, h);
    resources.skyCamera.aspect = size.width / Math.max(1, size.height);
    resources.skyCamera.updateProjectionMatrix();
  }, [resources, size.width, size.height, gl]);

  useEffect(() => {
    return () => {
      if (scene.background === resources.rt.texture) {
        scene.background = null;
      }
      resources.rt.dispose();
      for (const item of resources.disposables) {
        item.dispose();
      }
    };
  }, [resources, scene]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    resources.skyCamera.quaternion.copy(camera.quaternion);
    const ortho = camera as THREE.OrthographicCamera;
    if (ortho.isOrthographicCamera) {
      const targetFov = THREE.MathUtils.clamp(60 - (ortho.zoom - 26) * 0.14, 44, 62);
      if (Math.abs(resources.skyCamera.fov - targetFov) > 0.05) {
        resources.skyCamera.fov = targetFov;
        resources.skyCamera.updateProjectionMatrix();
      }
    }

    resources.driftGroup.rotation.y = t * 0.018;

    for (const s of resources.twinkleEntries) {
      const pulse = 0.72 + 0.35 * Math.sin(t * s.speed + s.phase);
      s.mesh.scale.setScalar(s.baseScale * pulse);
    }

    for (const c of resources.cloudEntries) {
      const a = c.angle + t * c.speed;
      c.group.position.set(Math.cos(a) * c.radius, c.y, Math.sin(a) * c.radius);
      c.group.lookAt(0, c.y, 0);
    }

    for (const m of resources.meteorEntries) {
      const phaseTime = (t + m.offset) % m.cycleSeconds;
      if (phaseTime <= 0.72) {
        m.group.visible = true;
        m.group.position.set(
          m.startPos[0] + m.vel[0] * phaseTime,
          m.startPos[1] + m.vel[1] * phaseTime,
          m.startPos[2] + m.vel[2] * phaseTime
        );
      } else {
        m.group.visible = false;
      }
    }

    const prevTarget = gl.getRenderTarget();
    gl.setRenderTarget(resources.rt);
    gl.clear();
    gl.render(resources.skyScene, resources.skyCamera);
    gl.setRenderTarget(prevTarget);

    scene.background = resources.rt.texture;
  }, 0);

  return null;
};
