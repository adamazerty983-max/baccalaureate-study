import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface SkyEnvironment360Props {
  isNight: boolean;
  worldId: string;
  starCount?: number;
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

/**
 * Refined cinematic navy-violet cosmic palettes (and calm twilight-slate day palettes)
 * aligned with `inspiration/Floating Island Among the Stars-1.png` and Mars diorama.
 */
function getWorldPalette(worldId: string) {
  if (worldId === 'pastel-coast') {
    return {
      nightZenith: '#0a0f1f',
      nightHorizon: '#1f213d',
      nightNadir: '#060912',
      dayZenith: '#2c3d59',
      dayHorizon: '#635c69',
      dayNadir: '#1d2738',
      primaryPlanet: '#b8825a',
      nebulaA: '#a36b43',
      nebulaB: '#4a6b9e',
    };
  }
  if (worldId === 'snowy-station') {
    return {
      nightZenith: '#070d1e',
      nightHorizon: '#182542',
      nightNadir: '#040812',
      dayZenith: '#283d5e',
      dayHorizon: '#58718f',
      dayNadir: '#19263b',
      primaryPlanet: '#8aaec9',
      nebulaA: '#4e6da3',
      nebulaB: '#3a7a9c',
    };
  }
  if (worldId === 'magma-forge') {
    return {
      nightZenith: '#110814',
      nightHorizon: '#2b1624',
      nightNadir: '#09040c',
      dayZenith: '#332030',
      dayHorizon: '#663c3e',
      dayNadir: '#1c121b',
      primaryPlanet: '#ad5634',
      nebulaA: '#993e2e',
      nebulaB: '#5c3c6b',
    };
  }
  if (worldId === 'crystal-nebula') {
    return {
      nightZenith: '#0c071e',
      nightHorizon: '#231645',
      nightNadir: '#060412',
      dayZenith: '#2c2352',
      dayHorizon: '#554780',
      dayNadir: '#181330',
      primaryPlanet: '#7e63b0',
      nebulaA: '#6c4ca6',
      nebulaB: '#327c9e',
    };
  }
  // Nova Terra: serene deep navy & muted violet space; calm steel-blue twilight day
  return {
    nightZenith: '#0c132b',
    nightHorizon: '#232852',
    nightNadir: '#080e20',
    dayZenith: '#284066',
    dayHorizon: '#5e7a99',
    dayNadir: '#1c2b42',
    primaryPlanet: '#8095bd',
    nebulaA: '#5f4ea3',
    nebulaB: '#2d7c99',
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
 * Full 360° Atmospheric Space Sky Sphere attached directly inside the scene
 * (zero extra offscreen RenderTarget pass = crisper output and faster on Intel UHD 620!).
 */
export const SkyEnvironment360: React.FC<SkyEnvironment360Props> = ({
  isNight,
  worldId,
  starCount = 300,
}) => {
  const { scene } = useThree();

  const resources = useMemo(() => {
    const palette = getWorldPalette(worldId);
    const disposables: Array<{ dispose: () => void }> = [];
    const root = new THREE.Group();
    const driftGroup = new THREE.Group();
    root.add(driftGroup);

    // 1. Smooth 360° Cosmic / Twilight Sky Dome
    const domeGeo = new THREE.SphereGeometry(140, 32, 20);
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color(isNight ? palette.nightZenith : palette.dayZenith) },
        uHorizon: { value: new THREE.Color(isNight ? palette.nightHorizon : palette.dayHorizon) },
        uNadir: { value: new THREE.Color(isNight ? palette.nightNadir : palette.dayNadir) },
        uNebulaA: { value: new THREE.Color(palette.nebulaA) },
        uNebulaB: { value: new THREE.Color(palette.nebulaB) },
        uIsNight: { value: isNight ? 1.0 : 0.32 },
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
        uniform vec3 uNebulaA;
        uniform vec3 uNebulaB;
        uniform float uIsNight;
        varying vec3 vDir;
        void main() {
          float y = clamp(vDir.y + 0.16, -1.0, 1.0);
          vec3 col = y >= 0.0
            ? mix(uHorizon, uZenith, pow(clamp(y, 0.0, 1.0), 0.72))
            : mix(uHorizon, uNadir, pow(clamp(-y, 0.0, 1.0), 0.85));

          // Soft diagonal atmospheric nebula veil (restrained for calm study focus)
          float band = exp(-pow((vDir.y + 0.14 + vDir.x * 0.25) * 2.5, 2.0));
          float swirl = 0.5 + 0.5 * sin(vDir.x * 3.8 + vDir.z * 2.4);
          vec3 neb = mix(uNebulaA, uNebulaB, swirl);
          col += neb * band * 0.34 * uIsNight;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    root.add(new THREE.Mesh(domeGeo, domeMat));
    disposables.push(domeGeo, domeMat);

    // 2. Crisp Starfield rendered cleanly in Orthographic camera (`sizeAttenuation: false`!)
    const count = isNight ? starCount : Math.floor(starCount * 0.45);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const starPalette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#c7d9ff'),
      new THREE.Color('#ffe8bf'),
      new THREE.Color('#9be4ff'),
      new THREE.Color('#d8c4ff'),
    ];
    for (let i = 0; i < count; i += 1) {
      const r = 68 + (i % 7) * 5;
      const [x, y, z] = fibonacciSpherePoint(i, count, r);
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      const c = starPalette[i % starPalette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const starMat = new THREE.PointsMaterial({
      size: isNight ? 2.4 : 1.6,
      sizeAttenuation: false,
      vertexColors: true,
      transparent: true,
      opacity: isNight ? 0.92 : 0.42,
      depthWrite: false,
    });
    root.add(new THREE.Points(starGeo, starMat));
    disposables.push(starGeo, starMat);

    // Secondary larger bright accent stars (small count for calm sparkle)
    if (isNight) {
      const bigCount = 36;
      const bPos = new Float32Array(bigCount * 3);
      for (let i = 0; i < bigCount; i += 1) {
        const [x, y, z] = fibonacciSpherePoint(i * 3 + 1, bigCount * 3 + 2, 74);
        bPos[i * 3] = x;
        bPos[i * 3 + 1] = y;
        bPos[i * 3 + 2] = z;
      }
      const bigGeo = new THREE.BufferGeometry();
      bigGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
      const bigMat = new THREE.PointsMaterial({
        size: 4.0,
        sizeAttenuation: false,
        color: '#e8efff',
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });
      root.add(new THREE.Points(bigGeo, bigMat));
      disposables.push(bigGeo, bigMat);
    }

    // 3. Restrained Distant Ringed Planet & Moon placed directly in upper-frustum background band
    const celestials: CelestialSpec[] = [
      {
        pos: [-12.5, -2.2, -16.5],
        radius: 2.05,
        color: palette.primaryPlanet,
        bandColor: '#a8b9d6',
        haloColor: '#6d82b0',
        hasRing: true,
        ringColor: '#d9c29c',
        moonPos: [3.2, 0.9, 0.8],
        moonColor: '#cbd5e1',
      },
      {
        pos: [15.0, -4.5, -14.0],
        radius: 1.05,
        color: '#677c9e',
        bandColor: '#8ba2bf',
        haloColor: '#485d7d',
      },
      {
        pos: [-17.5, -6.5, 9.0],
        radius: 1.25,
        color: '#7a6399',
        bandColor: '#9e8ac2',
        haloColor: '#5c4878',
        hasRing: true,
        ringColor: '#a3b3cc',
      },
    ];

    for (const c of celestials) {
      const pGroup = new THREE.Group();
      pGroup.position.set(c.pos[0], c.pos[1], c.pos[2]);

      const bodyGeo = new THREE.IcosahedronGeometry(c.radius, 2);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: c.color,
        roughness: 0.9,
        metalness: 0.05,
        emissive: c.color,
        emissiveIntensity: isNight ? 0.14 : 0.08,
        flatShading: true,
      });
      pGroup.add(new THREE.Mesh(bodyGeo, bodyMat));
      disposables.push(bodyGeo, bodyMat);

      const haloGeo = new THREE.IcosahedronGeometry(c.radius * 1.18, 2);
      const haloMat = new THREE.MeshBasicMaterial({
        color: c.haloColor,
        transparent: true,
        opacity: isNight ? 0.12 : 0.08,
        side: THREE.BackSide,
        depthWrite: false,
      });
      pGroup.add(new THREE.Mesh(haloGeo, haloMat));
      disposables.push(haloGeo, haloMat);

      if (c.hasRing && c.ringColor) {
        const ringGeo = new THREE.RingGeometry(c.radius * 1.42, c.radius * 1.88, 36);
        const ringMat = new THREE.MeshBasicMaterial({
          color: c.ringColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: isNight ? 0.34 : 0.22,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.set(1.25, 0.22, 0.3);
        pGroup.add(ring);
        disposables.push(ringGeo, ringMat);
      }

      if (c.moonPos && c.moonColor) {
        const moonGeo = new THREE.IcosahedronGeometry(c.radius * 0.2, 1);
        const moonMat = new THREE.MeshStandardMaterial({
          color: c.moonColor,
          roughness: 0.92,
          flatShading: true,
        });
        const moon = new THREE.Mesh(moonGeo, moonMat);
        moon.position.set(c.moonPos[0], c.moonPos[1], c.moonPos[2]);
        pGroup.add(moon);
        disposables.push(moonGeo, moonMat);
      }

      root.add(pGroup);
    }

    // 4. Distant Geological Asteroid Belt (low-poly silhouettes framing the island)
    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      color: isNight ? '#2c3747' : '#4a5769',
      roughness: 0.95,
      flatShading: true,
    });
    disposables.push(rockGeo, rockMat);

    for (let i = 0; i < 18; i += 1) {
      const angle = (i / 18) * Math.PI * 2 + 0.18;
      const dist = 34 + (i % 4) * 7;
      const y = -11 + ((i * 5) % 10) - 3;
      const rock = new THREE.Mesh(rockGeo, rockMat);
      const s = 0.55 + (i % 3) * 0.35;
      rock.scale.set(s * 1.35, s * 0.72, s);
      rock.position.set(Math.cos(angle) * dist, y, Math.sin(angle) * dist);
      rock.rotation.set(i * 0.5, i * 1.1, i * 0.3);
      driftGroup.add(rock);
    }

    // 5. Sparse Night Shooting Stars (2 pooled streaks, calm cadence)
    const meteorEntries: Array<{
      group: THREE.Group;
      cycleSeconds: number;
      offset: number;
      startPos: [number, number, number];
      vel: [number, number, number];
    }> = [];

    if (isNight) {
      const headGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
      const tailGeo = new THREE.BoxGeometry(0.1, 0.1, 3.8);
      const headMat = new THREE.MeshBasicMaterial({ color: '#eef4ff' });
      const tailMat = new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.45 });
      disposables.push(headGeo, tailGeo, headMat, tailMat);

      const configs = [
        { cycleSeconds: 12.0, offset: 2.0, startPos: [-48, 2, -62] as [number, number, number], vel: [36, -18, 12] as [number, number, number] },
        { cycleSeconds: 16.5, offset: 9.0, startPos: [44, -2, -56] as [number, number, number], vel: [-34, -16, 16] as [number, number, number] },
      ];
      for (const mc of configs) {
        const mg = new THREE.Group();
        mg.visible = false;
        mg.add(new THREE.Mesh(headGeo, headMat));
        const tail = new THREE.Mesh(tailGeo, tailMat);
        tail.position.set(0, 0, -2.0);
        mg.add(tail);
        mg.lookAt(
          mc.startPos[0] + mc.vel[0],
          mc.startPos[1] + mc.vel[1],
          mc.startPos[2] + mc.vel[2]
        );
        root.add(mg);
        meteorEntries.push({ group: mg, ...mc });
      }
    }

    return { root, driftGroup, meteorEntries, disposables, bgHex: isNight ? palette.nightZenith : palette.dayZenith };
  }, [isNight, worldId, starCount]);

  useEffect(() => {
    scene.background = new THREE.Color(resources.bgHex);
    return () => {
      for (const item of resources.disposables) {
        item.dispose();
      }
    };
  }, [resources, scene]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    resources.driftGroup.rotation.y = t * 0.012;

    for (const m of resources.meteorEntries) {
      const phaseTime = (t + m.offset) % m.cycleSeconds;
      if (phaseTime <= 0.85) {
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
  });

  return <primitive object={resources.root} />;
};
