import * as THREE from 'three';

export interface OrnamentInstanceData {
  treePos: THREE.Vector3;
  galaxyPos: THREE.Vector3;
  baseScale: number;
  phase: number;
  rotSpeed: number;
}

export function createSoftGlowTexture(kind: 'halo' | 'starburst' | 'snow' | 'warmGlow'): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  ctx.clearRect(0, 0, size, size);

  if (kind === 'halo') {
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(220, 248, 255, 0.85)');
    grad.addColorStop(0.25, 'rgba(130, 214, 242, 0.36)');
    grad.addColorStop(0.55, 'rgba(48, 138, 178, 0.1)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else if (kind === 'warmGlow') {
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(255, 242, 198, 0.92)');
    grad.addColorStop(0.25, 'rgba(255, 196, 102, 0.45)');
    grad.addColorStop(0.58, 'rgba(218, 132, 48, 0.12)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else if (kind === 'starburst') {
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(255, 252, 232, 0.98)');
    grad.addColorStop(0.16, 'rgba(255, 216, 128, 0.62)');
    grad.addColorStop(0.42, 'rgba(245, 172, 72, 0.16)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(half, half);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      const ray = ctx.createLinearGradient(0, 0, half, 0);
      ray.addColorStop(0, 'rgba(255, 246, 206, 0.85)');
      ray.addColorStop(0.4, 'rgba(255, 206, 118, 0.22)');
      ray.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ray;
      ctx.beginPath();
      ctx.moveTo(0, -3.2);
      ctx.lineTo(half * 0.94, 0);
      ctx.lineTo(0, 3.2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else {
    // Fuller, brighter soft-crystal snowflake bokeh sprite
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.96)');
    grad.addColorStop(0.32, 'rgba(232, 246, 255, 0.66)');
    grad.addColorStop(0.66, 'rgba(182, 224, 248, 0.22)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Deep Arctic midnight sky dome with subtle aurora-tinted horizon haze.
 */
export function createNightSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(108, 36, 28);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);

        vec3 zenith = vec3(0.012, 0.028, 0.068);
        vec3 mid = vec3(0.022, 0.064, 0.125);
        vec3 horizon = vec3(0.048, 0.142, 0.212);

        vec3 col = mix(horizon, mid, smoothstep(0.42, 0.66, h));
        col = mix(col, zenith, smoothstep(0.62, 0.94, h));

        // Soft emerald-teal ambient glow from the aurora band across the sky
        float auroraHaze = smoothstep(0.46, 0.64, h) * (1.0 - smoothstep(0.64, 0.88, h));
        float wave = 0.65 + 0.35 * sin(dir.x * 2.8 + uTime * 0.08);
        col += vec3(0.015, 0.095, 0.098) * auroraHaze * wave * 0.55;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Dramatic sweeping emerald-teal Northern Lights (Aurora Borealis) curtains with vertical shimmering rays.
 */
export function createAuroraCurtains(): {
  group: THREE.Group;
  update: (elapsed: number) => void;
} {
  const group = new THREE.Group();
  const materials: THREE.ShaderMaterial[] = [];

  const configs = [
    {
      radius: 42,
      arcStart: Math.PI * 0.12,
      arcSpan: Math.PI * 1.76,
      height: 18.5,
      baseY: 2.2,
      waveAmp: 4.2,
      waveFreq: 2.1,
      phase: 0.0,
      intensity: 0.72,
      colorBottom: '#30ffb6',
      colorMid: '#18c8b8',
      colorTop: '#1668a8',
    },
    {
      radius: 48,
      arcStart: Math.PI * 0.05,
      arcSpan: Math.PI * 1.9,
      height: 22.0,
      baseY: 4.0,
      waveAmp: 5.5,
      waveFreq: 1.65,
      phase: 1.7,
      intensity: 0.54,
      colorBottom: '#42f2c8',
      colorMid: '#1ea3bf',
      colorTop: '#194982',
    },
    {
      radius: 37,
      arcStart: Math.PI * 0.68,
      arcSpan: Math.PI * 0.85,
      height: 15.0,
      baseY: 3.4,
      waveAmp: 3.2,
      waveFreq: 2.8,
      phase: 3.1,
      intensity: 0.48,
      colorBottom: '#6affd0',
      colorMid: '#24d2b4',
      colorTop: '#1e7fb8',
    },
  ];

  configs.forEach((cfg) => {
    const segU = 128;
    const segV = 12;
    const positions = new Float32Array((segU + 1) * (segV + 1) * 3);
    const uvs = new Float32Array((segU + 1) * (segV + 1) * 2);
    const indices: number[] = [];

    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const idx = iv * (segU + 1) + iu;
        const angle = Math.PI + (u - 0.5) * cfg.arcSpan + (cfg.arcStart - Math.PI * 0.12) * 0.2;
        const meander = Math.sin(u * Math.PI * 2 * cfg.waveFreq + cfg.phase) * cfg.waveAmp;
        const r = cfg.radius + meander;
        const verticalCurve = Math.sin(u * Math.PI * 2.2 + cfg.phase * 0.7) * 2.6;

        positions[idx * 3] = Math.sin(angle) * r;
        positions[idx * 3 + 1] = cfg.baseY + verticalCurve + v * cfg.height;
        positions[idx * 3 + 2] = Math.cos(angle) * r;

        uvs[idx * 2] = u;
        uvs[idx * 2 + 1] = v;
      }
    }

    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * (segU + 1) + iu;
        const b = a + 1;
        const c = (iv + 1) * (segU + 1) + iu;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: cfg.phase },
        uIntensity: { value: cfg.intensity },
        uColorBottom: { value: new THREE.Color(cfg.colorBottom) },
        uColorMid: { value: new THREE.Color(cfg.colorMid) },
        uColorTop: { value: new THREE.Color(cfg.colorTop) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform float uTime;
        uniform float uPhase;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float sway = sin(uv.x * 9.0 + uTime * 0.28 + uPhase) * (0.65 + uv.y * 1.45);
          float driftY = cos(uv.x * 6.0 - uTime * 0.18 + uPhase) * 0.45;
          p.z += sway;
          p.y += driftY;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uPhase;
        uniform float uIntensity;
        uniform vec3 uColorBottom;
        uniform vec3 uColorMid;
        uniform vec3 uColorTop;
        varying vec2 vUv;

        void main() {
          // Sharp luminous lower curtain edge feathering softly high into the night sky
          float bottomEdge = smoothstep(0.0, 0.08, vUv.y);
          float topFade = pow(1.0 - smoothstep(0.08, 0.98, vUv.y), 1.45);
          float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

          // Fine vertical shimmering aurora rays
          float rayA = sin(vUv.x * 95.0 + uTime * 0.42 + uPhase * 2.0) * 0.5 + 0.5;
          float rayB = sin(vUv.x * 185.0 - uTime * 0.28 + uPhase * 1.3) * 0.5 + 0.5;
          float rayC = sin(vUv.x * 32.0 + uTime * 0.16) * 0.5 + 0.5;
          float rays = 0.42 + 0.58 * (rayA * 0.52 + rayB * 0.28 + rayC * 0.2);

          // Subtle undulating ribbon density patches along the curtain
          float ribbon = 0.55 + 0.45 * sin(vUv.x * 14.0 - uTime * 0.22 + uPhase);

          vec3 col = mix(uColorBottom, uColorMid, smoothstep(0.05, 0.36, vUv.y));
          col = mix(col, uColorTop, smoothstep(0.32, 0.85, vUv.y));

          // Extra glowing emerald highlight right along the bottom fold
          float edgeBoost = exp(-pow((vUv.y - 0.09) * 10.5, 2.0)) * 0.45;
          float alpha = bottomEdge * topFade * sideFade * rays * ribbon * uIntensity + edgeBoost * sideFade * ribbon * 0.28;

          gl_FragColor = vec4(col * alpha, min(alpha, 0.92));
        }
      `,
    });

    materials.push(mat);
    group.add(new THREE.Mesh(geo, mat));
  });

  return {
    group,
    update: (elapsed: number) => {
      materials.forEach((m) => {
        m.uniforms.uTime.value = elapsed;
      });
    },
  };
}

/**
 * Delicate silver crescent moon with soft halo high in the upper-right sky.
 */
export function createCrescentMoon(haloTex: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Soft outer moonlight glow
  const outer = ctx.createRadialGradient(128, 128, 18, 128, 128, 122);
  outer.addColorStop(0, 'rgba(220, 242, 255, 0.42)');
  outer.addColorStop(0.45, 'rgba(128, 200, 240, 0.14)');
  outer.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = outer;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp crescent shape carved via destination-out
  const moonCanvas = document.createElement('canvas');
  moonCanvas.width = 256;
  moonCanvas.height = 256;
  const mctx = moonCanvas.getContext('2d')!;
  mctx.fillStyle = '#eef7ff';
  mctx.beginPath();
  mctx.arc(128, 128, 48, 0, Math.PI * 2);
  mctx.fill();
  mctx.globalCompositeOperation = 'destination-out';
  mctx.beginPath();
  mctx.arc(146, 114, 42, 0, Math.PI * 2);
  mctx.fill();
  ctx.drawImage(moonCanvas, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const moonSprite = new THREE.Sprite(mat);
  moonSprite.scale.set(4.8, 4.8, 1);
  group.add(moonSprite);

  const subtleHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: new THREE.Color('#9adcf5'),
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  subtleHalo.scale.set(9.5, 9.5, 1);
  group.add(subtleHalo);

  group.position.set(17.5, 10.6, -34);
  return group;
}

/**
 * Stylized snow-capped alpine mountain ring, pine forest silhouette, and aurora-reflecting snowy ground.
 */
export function createAlpineLandscape(warmGlowTex: THREE.CanvasTexture): {
  group: THREE.Group;
  updatePool: (poolAlpha: number, elapsed: number) => void;
} {
  const group = new THREE.Group();
  const groundY = -4.35;

  // --- 1. Shimmering frozen snow valley floor with aurora reflections ---
  const floorGeo = new THREE.CircleGeometry(68, 96);
  const floorMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uWarmPool: { value: 1.0 },
    },
    vertexShader: `
      varying vec2 vWorldXZ;
      varying float vDist;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldXZ = wp.xz;
        vDist = length(wp.xz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uWarmPool;
      varying vec2 vWorldXZ;
      varying float vDist;
      void main() {
        float dist = vDist;
        // Cool frozen teal-blue snow base reflecting the night aurora sky
        vec3 innerIce = vec3(0.08, 0.21, 0.30);
        vec3 outerIce = vec3(0.032, 0.095, 0.148);
        vec3 col = mix(innerIce, outerIce, smoothstep(5.0, 42.0, dist));

        // Gentle horizontal wind-swept snow & frozen lake reflection ripples
        float rippleA = sin(vWorldXZ.y * 0.9 + sin(vWorldXZ.x * 0.22) * 1.4 + uTime * 0.12) * 0.5 + 0.5;
        float rippleB = sin(vWorldXZ.y * 2.1 - vWorldXZ.x * 0.18) * 0.5 + 0.5;
        float band = smoothstep(0.35, 0.92, rippleA * 0.72 + rippleB * 0.28);
        col += vec3(0.032, 0.11, 0.135) * band * (1.0 - smoothstep(10.0, 46.0, dist)) * 0.65;

        // Soft emerald aurora sheen along the distant frozen horizon
        float sheen = smoothstep(14.0, 32.0, dist) * (1.0 - smoothstep(34.0, 56.0, dist));
        col += vec3(0.018, 0.085, 0.095) * sheen * (0.45 + 0.55 * sin(vWorldXZ.x * 0.14 + uTime * 0.2));

        // Warm golden-amber bounce pool directly beneath the Christmas tree & gift boxes
        float treePool = exp(-dist * dist * 0.048) * uWarmPool;
        col += vec3(0.68, 0.39, 0.14) * treePool * 0.4;

        // Subtle glittering frost speckles on snow
        float spark = fract(sin(dot(floor(vWorldXZ * 4.5), vec2(127.1, 311.7))) * 43758.5453);
        if (spark > 0.985) {
          col += vec3(0.32, 0.48, 0.58) * (0.4 + 0.6 * sin(uTime * 2.2 + spark * 40.0));
        }

        // Fade cleanly into horizon mist
        vec3 fogCol = vec3(0.025, 0.08, 0.132);
        col = mix(col, fogCol, smoothstep(34.0, 62.0, dist));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = groundY;
  group.add(floorMesh);

  // Additive soft golden glow disc directly under the tree & gifts
  const warmPoolMat = new THREE.MeshBasicMaterial({
    map: warmGlowTex,
    color: new THREE.Color('#ffbd62'),
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const warmPool = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 14.5), warmPoolMat);
  warmPool.rotation.x = -Math.PI / 2;
  warmPool.position.y = groundY + 0.025;
  group.add(warmPool);

  return {
    group,
    updatePool: (poolAlpha: number, elapsed: number) => {
      floorMat.uniforms.uTime.value = elapsed;
      floorMat.uniforms.uWarmPool.value = poolAlpha;
      warmPoolMat.opacity = 0.28 * poolAlpha;
    },
  };
}

/**
 * Lush emerald-pine Christmas tree particle system with warm golden fairy light garlands
 * that bursts into a dramatic aerial firework galaxy on open palm.
 */
export function createParticleTreeSystem(isSoftwareGl: boolean) {
  const foliageCount = isSoftwareGl ? 5400 : 11200;
  const sparkleCount = isSoftwareGl ? 2400 : 4200;

  const treeHeight = 9.2;
  const baseRadius = 3.95;
  const baseY = -4.05;

  const uniforms = {
    uTime: { value: 0 },
    uMorph: { value: 0 },
    uPixelRatio: { value: isSoftwareGl ? 1.0 : Math.min(window.devicePixelRatio || 1, 2) },
  };

  // --- Layer 1: Lush Layered Emerald Pine Foliage (NormalBlending for rich natural fullness) ---
  const fTreePos = new Float32Array(foliageCount * 3);
  const fFireworkPos = new Float32Array(foliageCount * 3);
  const fColors = new Float32Array(foliageCount * 3);
  const fSizes = new Float32Array(foliageCount);
  const fPhases = new Float32Array(foliageCount);

  const pinePalette = [
    new THREE.Color('#1f693c'), // Rich deep spruce
    new THREE.Color('#2d854b'), // Classic vibrant pine
    new THREE.Color('#3ea158'), // Lush evergreen
    new THREE.Color('#56bd68'), // Sunlit pine needles
    new THREE.Color('#78d67f'), // Bright outer bough tips
    new THREE.Color('#9ce69f'), // Soft frosted highlight tips
  ];

  const centerOffsetY = 0.7;

  for (let i = 0; i < foliageCount; i++) {
    const i3 = i * 3;
    const hNorm = Math.pow(Math.random(), 1.24);
    const y = baseY + hNorm * treeHeight;
    const tierCount = 9;
    const tierWave = Math.sin(hNorm * tierCount * Math.PI * 2) * 0.18 * (1 - hNorm * 0.42);
    const maxR = baseRadius * Math.pow(1 - hNorm * 0.96, 1.03) * (1 + tierWave);
    const radialBias = Math.random() > 0.16 ? 0.44 + 0.56 * Math.pow(Math.random(), 0.42) : Math.random() * 0.44;
    const rad = Math.max(0.05, maxR * radialBias);
    const angle = Math.random() * Math.PI * 2;
    const droop = -Math.pow(radialBias, 1.4) * 0.28 * (1 - hNorm * 0.5);

    fTreePos[i3] = Math.cos(angle) * rad;
    fTreePos[i3 + 1] = y + droop;
    fTreePos[i3 + 2] = Math.sin(angle) * rad;

    // Firework burst coordinates
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const isOuterShell = Math.random() < 0.6;
    const burstR = isOuterShell
      ? 10.6 + (Math.random() - 0.5) * 3.8
      : 3.4 + Math.pow(Math.random(), 0.8) * 9.5;
    fFireworkPos[i3] = burstR * Math.sin(phi) * Math.cos(theta);
    fFireworkPos[i3 + 1] = centerOffsetY + burstR * Math.cos(phi) * 0.92 - (isOuterShell ? 0.7 : 0.25);
    fFireworkPos[i3 + 2] = burstR * Math.sin(phi) * Math.sin(theta);

    // Rich shaded interior fading outward to crisp vibrant pine tips
    const paletteIdx = Math.min(
      pinePalette.length - 1,
      Math.floor(radialBias * (pinePalette.length - 0.4) * (0.68 + Math.random() * 0.46))
    );
    const col = pinePalette[paletteIdx].clone();
    col.multiplyScalar(0.68 + radialBias * 0.36);
    fColors[i3] = col.r;
    fColors[i3 + 1] = col.g;
    fColors[i3 + 2] = col.b;
    fSizes[i] = 1.05 + Math.random() * 1.35;
    fPhases[i] = Math.random() * Math.PI * 2;
  }

  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fTreePos, 3));
  fGeo.setAttribute('aTreePos', new THREE.BufferAttribute(fTreePos, 3));
  fGeo.setAttribute('aFireworkPos', new THREE.BufferAttribute(fFireworkPos, 3));
  fGeo.setAttribute('aColor', new THREE.BufferAttribute(fColors, 3));
  fGeo.setAttribute('aSize', new THREE.BufferAttribute(fSizes, 1));
  fGeo.setAttribute('aPhase', new THREE.BufferAttribute(fPhases, 1));

  const fMat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexShader: `
      attribute vec3 aTreePos;
      attribute vec3 aFireworkPos;
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;

      uniform float uTime;
      uniform float uMorph;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vAlpha;

      mat2 rot2(float a) {
        float c = cos(a);
        float s = sin(a);
        return mat2(c, -s, s, c);
      }

      void main() {
        float burst = 1.0 - pow(1.0 - clamp(uMorph, 0.0, 1.0), 2.8);
        vec3 pos = mix(aTreePos, aFireworkPos, burst);
        pos.y -= burst * (0.4 + 0.3 * sin(uTime * 0.55 + aPhase)) * 0.7;
        pos.xz = rot2(burst * uTime * 0.04) * pos.xz;
        pos.y += (1.0 - burst) * sin(uTime * 1.0 + aPhase * 2.0) * 0.02;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        float ptSize = aSize * mix(1.24, 1.12, burst);
        gl_PointSize = clamp((ptSize * 38.0 * uPixelRatio) / max(-mvPosition.z, 2.0), 2.6, 15.5);

        // Multi-hue cosmic aurora, gold, aqua & lavender stardust shift in galaxy mode
        float pick = fract(aPhase * 1.37);
        vec3 cosmic = pick < 0.34
          ? vec3(0.28, 0.92, 0.74)
          : pick < 0.64
          ? vec3(0.42, 0.78, 1.0)
          : pick < 0.85
          ? vec3(1.0, 0.84, 0.48)
          : vec3(0.8, 0.68, 1.0);
        float shimmer = 0.86 + 0.14 * sin(uTime * 1.7 + aPhase * 4.5);
        vColor = mix(aColor, cosmic, burst * 0.82) * shimmer;
        vAlpha = mix(0.92, 0.72, burst);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float dist = length(gl_PointCoord - 0.5);
        if (dist > 0.5) discard;
        // Crisper pine-leaf cluster dot so individual foliage particles read clearly
        float core = smoothstep(0.5, 0.14, dist);
        float highlight = 1.0 + smoothstep(0.28, 0.0, dist) * 0.18;
        gl_FragColor = vec4(vColor * highlight, core * vAlpha);
      }
    `,
  });

  // --- Layer 2: Warm Golden Fairy Lights, Garland Shimmer & Firework Chrysanthemum Rays ---
  const sTreePos = new Float32Array(sparkleCount * 3);
  const sFireworkPos = new Float32Array(sparkleCount * 3);
  const sColors = new Float32Array(sparkleCount * 3);
  const sSizes = new Float32Array(sparkleCount);
  const sPhases = new Float32Array(sparkleCount);
  const sKinds = new Float32Array(sparkleCount);

  const warmGoldPalette = [
    new THREE.Color('#ffd87a'),
    new THREE.Color('#ffbe52'),
    new THREE.Color('#fff0bd'),
    new THREE.Color('#ffcf6b'),
  ];
  const diamondSpark = new THREE.Color('#fff7dc');
  const mintSpark = new THREE.Color('#7affd0');

  const rayCount = 28;
  const rayDirs: THREE.Vector3[] = [];
  for (let k = 0; k < rayCount; k++) {
    const y = 1 - (k / (rayCount - 1)) * 2;
    const rad = Math.sqrt(Math.max(0, 1 - y * y));
    const phi = k * 2.3999632;
    rayDirs.push(new THREE.Vector3(Math.cos(phi) * rad, y, Math.sin(phi) * rad));
  }

  for (let i = 0; i < sparkleCount; i++) {
    const i3 = i * 3;
    const r = Math.random();
    let tx = 0;
    let ty = 0;
    let tz = 0;
    let col = warmGoldPalette[0];
    let size = 0.8;
    let kind = 0;

    if (r < 0.64) {
      // Spiral warm golden fairy lights hugging the tree garland
      const hNorm = Math.random();
      const spiralArm = i % 2 === 0 ? 0 : Math.PI;
      const turns = 5.5;
      const angle = hNorm * Math.PI * 2 * turns + spiralArm + (Math.random() - 0.5) * 0.22;
      const tierWave = Math.sin(hNorm * 9 * Math.PI * 2) * 0.14 * (1 - hNorm * 0.42);
      const coneR = baseRadius * Math.pow(1 - hNorm * 0.96, 1.03) * (1 + tierWave) + 0.16 + (Math.random() - 0.5) * 0.12;

      tx = Math.cos(angle) * coneR;
      ty = baseY + hNorm * treeHeight + (Math.random() - 0.5) * 0.12;
      tz = Math.sin(angle) * coneR;

      col = warmGoldPalette[Math.floor(Math.random() * warmGoldPalette.length)];
      size = 0.68 + Math.random() * 0.72;
      kind = 0;
    } else {
      // Scattered warm incandescent branch-tip bulbs + occasional emerald aurora glint
      const hNorm = Math.pow(Math.random(), 1.15);
      const tierWave = Math.sin(hNorm * 9 * Math.PI * 2) * 0.15 * (1 - hNorm * 0.42);
      const maxR = baseRadius * Math.pow(1 - hNorm * 0.95, 1.03) * (1 + tierWave) + 0.14;
      const angle = Math.random() * Math.PI * 2;
      const rad = maxR * (0.86 + Math.random() * 0.18);

      tx = Math.cos(angle) * rad;
      ty = baseY + hNorm * treeHeight;
      tz = Math.sin(angle) * rad;

      const pick = Math.random();
      col = pick > 0.88 ? mintSpark : pick > 0.45 ? diamondSpark : warmGoldPalette[1];
      size = 0.92 + Math.random() * 0.9;
      kind = 1;
    }

    sTreePos[i3] = tx;
    sTreePos[i3 + 1] = ty;
    sTreePos[i3 + 2] = tz;

    if (i % 10 < 7) {
      const dir = rayDirs[i % rayCount];
      const t = Math.pow(Math.random(), 0.72);
      const rayLen = 2.6 + t * 11.4;
      const droop = t * t * 1.45;
      sFireworkPos[i3] = dir.x * rayLen + (Math.random() - 0.5) * 0.32;
      sFireworkPos[i3 + 1] = centerOffsetY + dir.y * rayLen - droop + (Math.random() - 0.5) * 0.28;
      sFireworkPos[i3 + 2] = dir.z * rayLen + (Math.random() - 0.5) * 0.32;
    } else {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const dist = 10.5 + Math.random() * 6.5;
      sFireworkPos[i3] = dist * Math.sin(phi) * Math.cos(theta);
      sFireworkPos[i3 + 1] = centerOffsetY + dist * Math.cos(phi) * 0.88;
      sFireworkPos[i3 + 2] = dist * Math.sin(phi) * Math.sin(theta);
    }

    sColors[i3] = col.r;
    sColors[i3 + 1] = col.g;
    sColors[i3 + 2] = col.b;
    sSizes[i] = size;
    sPhases[i] = Math.random() * Math.PI * 2;
    sKinds[i] = kind;
  }

  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sTreePos, 3));
  sGeo.setAttribute('aTreePos', new THREE.BufferAttribute(sTreePos, 3));
  sGeo.setAttribute('aFireworkPos', new THREE.BufferAttribute(sFireworkPos, 3));
  sGeo.setAttribute('aColor', new THREE.BufferAttribute(sColors, 3));
  sGeo.setAttribute('aSize', new THREE.BufferAttribute(sSizes, 1));
  sGeo.setAttribute('aPhase', new THREE.BufferAttribute(sPhases, 1));
  sGeo.setAttribute('aKind', new THREE.BufferAttribute(sKinds, 1));

  const sMat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aTreePos;
      attribute vec3 aFireworkPos;
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aKind;

      uniform float uTime;
      uniform float uMorph;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;

      mat2 rot2(float a) {
        float c = cos(a);
        float s = sin(a);
        return mat2(c, -s, s, c);
      }

      void main() {
        float burst = 1.0 - pow(1.0 - clamp(uMorph, 0.0, 1.0), 3.0);
        vec3 pos = mix(aTreePos, aFireworkPos, burst);
        pos.xz = rot2(burst * uTime * 0.045) * pos.xz;
        pos.y += (1.0 - burst) * sin(uTime * 1.2 + aPhase * 2.0) * 0.025;
        pos.y -= burst * (0.28 + 0.2 * sin(uTime * 0.8 + aPhase));

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        float twinkleFreq = aKind > 0.5 ? 2.8 : 2.0;
        float twinkle = 0.48 + 0.52 * sin(uTime * twinkleFreq + aPhase * 5.6);
        float peak = aKind > 0.5 ? pow(0.5 + 0.5 * sin(uTime * 3.4 + aPhase * 7.1), 6.0) * 0.52 : 0.0;

        float ptSize = aSize * (1.0 + peak * 0.42) * mix(0.88, 1.48, burst);
        gl_PointSize = clamp((ptSize * 20.0 * uPixelRatio) / max(-mvPosition.z, 2.0), 1.3, 14.0);

        float brightnessBoost = mix(0.66, 1.08, burst);
        vColor = aColor * (0.72 + twinkle * 0.32 + peak * 0.42) * brightnessBoost;
        vAlpha = (aKind > 0.5 ? mix(0.46, 0.82, burst) : mix(0.3, 0.58, burst)) * (0.64 + twinkle * 0.36);
        vKind = aKind;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float dist = length(uv);
        if (dist > 0.5) discard;

        float core = exp(-dist * dist * 46.0);
        float halo = pow(smoothstep(0.48, 0.04, dist), 2.8) * 0.22;

        float flare = 0.0;
        if (vKind > 0.5) {
          float rx = exp(-abs(uv.y) * 44.0) * smoothstep(0.48, 0.0, abs(uv.x));
          float ry = exp(-abs(uv.x) * 44.0) * smoothstep(0.48, 0.0, abs(uv.y));
          flare = (rx + ry) * 0.32;
        }

        float intensity = core * 0.92 + halo + flare;
        vec3 finalColor = mix(vColor, vec3(1.0, 0.97, 0.88), core * 0.34);
        gl_FragColor = vec4(finalColor * intensity, min(intensity * vAlpha, 0.78));
      }
    `,
  });

  const group = new THREE.Group();
  const foliagePoints = new THREE.Points(fGeo, fMat);
  const sparklePoints = new THREE.Points(sGeo, sMat);
  foliagePoints.frustumCulled = false;
  sparklePoints.frustumCulled = false;
  group.add(foliagePoints);
  group.add(sparklePoints);

  return { points: group, uniforms };
}

/**
 * Flowing warm golden ribbon garland spiraling gracefully down the Christmas tree.
 */
export function createGoldenRibbonGarland(): THREE.Group {
  const group = new THREE.Group();
  const treeHeight = 8.95;
  const baseRadius = 3.92;
  const baseY = -3.9;

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e6c26e'),
    emissive: new THREE.Color('#b57c26'),
    emissiveIntensity: 0.38,
    metalness: 0.52,
    roughness: 0.34,
    envMapIntensity: 0.48,
    transparent: true,
    opacity: 0.78,
  });

  const beadMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f5dfb0'),
    emissive: new THREE.Color('#c78d36'),
    emissiveIntensity: 0.46,
    metalness: 0.32,
    roughness: 0.28,
    transparent: true,
    opacity: 0.82,
  });

  // Primary sweeping luminous gold garland
  const pts: THREE.Vector3[] = [];
  const steps = 160;
  const turns = 5.6;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const hNorm = t;
    const angle = hNorm * Math.PI * 2 * turns;
    const tierWave = Math.sin(hNorm * 9 * Math.PI * 2) * 0.14 * (1 - hNorm * 0.42);
    const swag = Math.sin(angle * 3.0) * 0.08 * (1 - hNorm * 0.5);
    const rad = baseRadius * Math.pow(1 - hNorm * 0.95, 1.03) * (1 + tierWave) + 0.18;
    const y = baseY + hNorm * treeHeight + swag;
    pts.push(new THREE.Vector3(Math.cos(angle) * rad, y, Math.sin(angle) * rad));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeGeo = new THREE.TubeGeometry(curve, 180, 0.048, 8, false);
  group.add(new THREE.Mesh(tubeGeo, ribbonMat));

  // Delicate secondary golden bulb strand trailing slightly beneath
  const pts2: THREE.Vector3[] = pts.map((p, idx) => {
    const t = idx / steps;
    const wave = Math.sin(t * 28.0) * 0.12 * (1 - t * 0.6);
    return new THREE.Vector3(p.x * 1.015, p.y - 0.12 + wave, p.z * 1.015);
  });
  const curve2 = new THREE.CatmullRomCurve3(pts2);
  const tubeGeo2 = new THREE.TubeGeometry(curve2, 140, 0.018, 6, false);
  group.add(new THREE.Mesh(tubeGeo2, beadMat));

  return group;
}

/**
 * Radiant warm golden 5-point Christmas star topper with starburst halo.
 */
export function createStarTopper(starburstTex: THREE.CanvasTexture): {
  group: THREE.Group;
  innerStar: THREE.Mesh;
  halo: THREE.Sprite;
} {
  const group = new THREE.Group();

  const outerShape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const angle = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const rad = i % 2 === 0 ? 0.88 : 0.36;
    const x = Math.cos(angle) * rad;
    const y = Math.sin(angle) * rad;
    if (i === 0) outerShape.moveTo(x, y);
    else outerShape.lineTo(x, y);
  }
  outerShape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.045,
    bevelThickness: 0.045,
  });
  extrudeGeo.center();

  const goldStarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f0d89a'),
    emissive: new THREE.Color('#c98e2a'),
    emissiveIntensity: 0.58,
    metalness: 0.48,
    roughness: 0.3,
    envMapIntensity: 0.5,
  });
  const outerStar = new THREE.Mesh(extrudeGeo, goldStarMat);
  group.add(outerStar);

  const innerGeo = new THREE.OctahedronGeometry(0.28, 0);
  const innerMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff2cf'),
    emissive: new THREE.Color('#e6b85c'),
    emissiveIntensity: 0.72,
    metalness: 0.15,
    roughness: 0.24,
  });
  const innerStar = new THREE.Mesh(innerGeo, innerMat);
  group.add(innerStar);

  const haloMat = new THREE.SpriteMaterial({
    map: starburstTex,
    color: new THREE.Color('#ffd980'),
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(2.9, 2.9, 1);
  group.add(halo);

  return { group, innerStar, halo };
}

/**
 * Classic festive ornaments (red, gold, pearl, emerald baubles + warm mini lights)
 * and an abundant ring of red, green, cream & gold wrapped gifts piled warmly around the base.
 */
export function createRichOrnaments(): {
  group: THREE.Group;
  update: (morph: number, elapsed: number) => void;
} {
  const group = new THREE.Group();
  const baseY = -3.85;
  const treeHeight = 8.55;
  const baseRadius = 3.88;
  const dummy = new THREE.Object3D();

  // --- Type 1: Classic Satin-Gloss Festive Baubles (Crimson, Gold, Pearl, Berry, Mint) ---
  const baubleCount = 92;
  const baubleGeo = new THREE.SphereGeometry(0.16, 16, 14);
  const baubleMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.52,
    roughness: 0.3,
    clearcoat: 0.35,
    clearcoatRoughness: 0.26,
    emissive: new THREE.Color('#1f1208'),
    emissiveIntensity: 0.12,
    envMapIntensity: 0.56,
  });
  const baubleMesh = new THREE.InstancedMesh(baubleGeo, baubleMat, baubleCount);
  baubleMesh.frustumCulled = false;

  const baubleColors = [
    new THREE.Color('#d93538'), // Festive crimson red
    new THREE.Color('#f2c15a'), // Warm gold
    new THREE.Color('#d93538'), // Extra crimson balance
    new THREE.Color('#f2ebe0'), // Cream pearl
    new THREE.Color('#b82836'), // Deep ruby red
    new THREE.Color('#e8b24c'), // Honey gold
    new THREE.Color('#57b57d'), // Soft emerald sparkle
  ];
  const baubleData: OrnamentInstanceData[] = [];
  for (let i = 0; i < baubleCount; i++) {
    const hNorm = Math.pow(Math.random(), 1.24);
    const tierWave = Math.sin(hNorm * 9 * Math.PI * 2) * 0.14 * (1 - hNorm * 0.42);
    const maxR = baseRadius * Math.pow(1 - hNorm * 0.94, 1.03) * (1 + tierWave);
    const angle = i * 2.3999632 + (Math.random() - 0.5) * 0.32;
    const rad = maxR * (0.86 + Math.random() * 0.16);
    const treePos = new THREE.Vector3(Math.cos(angle) * rad, baseY + hNorm * treeHeight, Math.sin(angle) * rad);
    const gRad = 6.0 + Math.random() * 8.5;
    const gAng = Math.random() * Math.PI * 2;
    const galaxyPos = new THREE.Vector3(Math.cos(gAng) * gRad, (Math.random() - 0.5) * 7.5, Math.sin(gAng) * gRad);

    baubleMesh.setColorAt(i, baubleColors[i % baubleColors.length]);
    baubleData.push({
      treePos,
      galaxyPos,
      baseScale: 0.72 + Math.random() * 0.62,
      phase: Math.random() * Math.PI * 2,
      rotSpeed: 0.2 + Math.random() * 0.3,
    });
  }
  if (baubleMesh.instanceColor) baubleMesh.instanceColor.needsUpdate = true;
  group.add(baubleMesh);

  // --- Type 2: Warm Incandescent Golden Bulb Orbs ---
  const bulbCount = 54;
  const bulbGeo = new THREE.SphereGeometry(0.088, 12, 10);
  const bulbMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#e8be78'),
  });
  const bulbMesh = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbCount);
  bulbMesh.frustumCulled = false;

  const bulbData: OrnamentInstanceData[] = [];
  for (let i = 0; i < bulbCount; i++) {
    const hNorm = 0.04 + Math.pow(Math.random(), 1.15) * 0.88;
    const tierWave = Math.sin(hNorm * 9 * Math.PI * 2) * 0.14 * (1 - hNorm * 0.42);
    const maxR = baseRadius * Math.pow(1 - hNorm * 0.94, 1.03) * (1 + tierWave) + 0.14;
    const angle = i * 2.3999632 + 0.8;
    const treePos = new THREE.Vector3(Math.cos(angle) * maxR, baseY + hNorm * treeHeight, Math.sin(angle) * maxR);
    const gRad = 5.5 + Math.random() * 9.0;
    const gAng = Math.random() * Math.PI * 2;
    const galaxyPos = new THREE.Vector3(Math.cos(gAng) * gRad, (Math.random() - 0.5) * 8.0, Math.sin(gAng) * gRad);

    bulbData.push({
      treePos,
      galaxyPos,
      baseScale: 0.65 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      rotSpeed: 0,
    });
  }
  group.add(bulbMesh);

  // --- Type 3: Brushed Gold Mini 5-Point Star Ornaments ---
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 === 0 ? 0.2 : 0.085;
    const x = Math.cos(ang) * r;
    const y = Math.sin(ang) * r;
    if (i === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }
  starShape.closePath();
  const miniStarGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.032, bevelEnabled: false });
  miniStarGeo.center();
  const miniStarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffda85'),
    emissive: new THREE.Color('#a36e1e'),
    emissiveIntensity: 0.35,
    metalness: 0.62,
    roughness: 0.34,
    envMapIntensity: 0.55,
  });
  const miniStarCount = 24;
  const miniStarMesh = new THREE.InstancedMesh(miniStarGeo, miniStarMat, miniStarCount);
  miniStarMesh.frustumCulled = false;

  const miniStarData: OrnamentInstanceData[] = [];
  for (let i = 0; i < miniStarCount; i++) {
    const hNorm = 0.12 + (i / miniStarCount) * 0.78;
    const maxR = baseRadius * Math.pow(1 - hNorm * 0.94, 1.03);
    const angle = i * 2.3999632 + 2.0;
    const rad = maxR + 0.2;
    const treePos = new THREE.Vector3(Math.cos(angle) * rad, baseY + hNorm * treeHeight, Math.sin(angle) * rad);
    const gRad = 6.5 + Math.random() * 8.5;
    const gAng = Math.random() * Math.PI * 2;
    const galaxyPos = new THREE.Vector3(Math.cos(gAng) * gRad, (Math.random() - 0.5) * 7.5, Math.sin(gAng) * gRad);

    miniStarData.push({
      treePos,
      galaxyPos,
      baseScale: 0.78 + Math.random() * 0.42,
      phase: Math.random() * Math.PI * 2,
      rotSpeed: 0.4 + Math.random() * 0.4,
    });
  }
  group.add(miniStarMesh);

  // --- Type 4: Abundant Festive Ring of Wrapped Gift Boxes (Red, Green, Ivory, Gold) ---
  const giftGroup = new THREE.Group();
  const baseFloorY = -4.34;
  const giftPalette = [
    { body: '#c43238', ribbon: '#f5d89a' },
    { body: '#256b44', ribbon: '#f0e4ce' },
    { body: '#ede4d5', ribbon: '#c43238' },
    { body: '#a8232d', ribbon: '#f0d8a8' },
    { body: '#d49d46', ribbon: '#fff2d6' },
    { body: '#266166', ribbon: '#f0d9a8' },
  ];

  // Double concentric ring of 28 cozy gifts piled under the tree skirt
  const giftCount = 28;
  for (let i = 0; i < giftCount; i++) {
    const isInner = i % 2 === 0;
    const angle = (i / giftCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
    const rad = isInner ? 2.5 + Math.random() * 0.95 : 3.55 + Math.random() * 1.15;
    const w = 0.52 + Math.random() * 0.48;
    const h = 0.44 + Math.random() * 0.56;
    const d = 0.52 + Math.random() * 0.44;
    const cfg = giftPalette[i % giftPalette.length];

    const boxHolder = new THREE.Group();
    const boxMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.body),
      roughness: 0.58,
      metalness: 0.08,
      envMapIntensity: 0.42,
    });
    const ribMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.ribbon),
      emissive: new THREE.Color('#3b2810'),
      emissiveIntensity: 0.14,
      roughness: 0.38,
      metalness: 0.42,
      envMapIntensity: 0.48,
    });

    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
    box.position.y = h / 2;
    boxHolder.add(box);

    const strap1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, h + 0.03, 0.085), ribMat);
    strap1.position.y = h / 2;
    boxHolder.add(strap1);

    const strap2 = new THREE.Mesh(new THREE.BoxGeometry(0.085, h + 0.03, d + 0.03), ribMat);
    strap2.position.y = h / 2;
    boxHolder.add(strap2);

    const bowLoop = new THREE.TorusGeometry(0.09, 0.022, 8, 16);
    const leftLoop = new THREE.Mesh(bowLoop, ribMat);
    leftLoop.position.set(-0.075, h + 0.07, 0);
    leftLoop.rotation.set(0.3, 0.4, 0.4);
    boxHolder.add(leftLoop);

    const rightLoop = new THREE.Mesh(bowLoop, ribMat);
    rightLoop.position.set(0.075, h + 0.07, 0);
    rightLoop.rotation.set(-0.3, -0.4, -0.4);
    boxHolder.add(rightLoop);

    boxHolder.position.set(Math.cos(angle) * rad, baseFloorY, Math.sin(angle) * rad);
    boxHolder.rotation.y = Math.random() * Math.PI;
    giftGroup.add(boxHolder);
  }
  group.add(giftGroup);

  const _tmpVec = new THREE.Vector3();
  const update = (morph: number, elapsed: number) => {
    const burst = 1 - Math.pow(1 - Math.min(1, Math.max(0, morph)), 2.8);

    for (let i = 0; i < baubleData.length; i++) {
      const d = baubleData[i];
      _tmpVec.lerpVectors(d.treePos, d.galaxyPos, burst);
      _tmpVec.y += Math.sin(elapsed * 1.15 + d.phase) * (0.02 + burst * 0.18);
      dummy.position.copy(_tmpVec);
      dummy.scale.setScalar(d.baseScale * THREE.MathUtils.lerp(1.0, 0.65, burst));
      dummy.rotation.set(0, elapsed * d.rotSpeed + d.phase, 0);
      dummy.updateMatrix();
      baubleMesh.setMatrixAt(i, dummy.matrix);
    }
    baubleMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < bulbData.length; i++) {
      const d = bulbData[i];
      _tmpVec.lerpVectors(d.treePos, d.galaxyPos, burst);
      dummy.position.copy(_tmpVec);
      const pulse = 0.78 + 0.35 * Math.sin(elapsed * 2.6 + d.phase * 3.0);
      dummy.scale.setScalar(d.baseScale * pulse * THREE.MathUtils.lerp(1.0, 0.7, burst));
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bulbMesh.setMatrixAt(i, dummy.matrix);
    }
    bulbMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < miniStarData.length; i++) {
      const d = miniStarData[i];
      _tmpVec.lerpVectors(d.treePos, d.galaxyPos, burst);
      _tmpVec.y += Math.sin(elapsed * 1.2 + d.phase) * (0.03 + burst * 0.2);
      dummy.position.copy(_tmpVec);
      dummy.scale.setScalar(d.baseScale * THREE.MathUtils.lerp(1.0, 0.72, burst));
      dummy.rotation.set(elapsed * 0.25 + d.phase, elapsed * d.rotSpeed + d.phase, 0);
      dummy.updateMatrix();
      miniStarMesh.setMatrixAt(i, dummy.matrix);
    }
    miniStarMesh.instanceMatrix.needsUpdate = true;

    const giftVis = Math.max(0, 1 - burst * 1.7);
    giftGroup.visible = giftVis > 0.02;
    giftGroup.scale.setScalar(THREE.MathUtils.lerp(0.65, 1.0, giftVis));
  };

  return { group, update };
}

/**
 * Abundant gentle drifting large winter snowflakes.
 */
export function createSnowfallSystem(count: number, snowTex: THREE.CanvasTexture) {
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    positions[i3] = (Math.random() - 0.5) * 48;
    positions[i3 + 1] = Math.random() * 28 - 8;
    positions[i3 + 2] = (Math.random() - 0.5) * 48;
    phases[i] = Math.random() * Math.PI * 2;
    speeds[i] = 0.42 + Math.random() * 0.8;
    sizes[i] = Math.random() < 0.16 ? 2.4 + Math.random() * 1.35 : 1.05 + Math.random() * 1.55;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const uniforms = {
    uTime: { value: 0 },
    uMap: { value: snowTex },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aSize;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;

      void main() {
        vec3 p = position;
        float fallSpan = 28.0;
        p.y = mod(p.y - uTime * aSpeed * 0.62 + 8.0, fallSpan) - 8.0;
        p.x += sin(uTime * 0.32 + aPhase) * 1.55;
        p.z += cos(uTime * 0.28 + aPhase * 1.3) * 1.25;

        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp((aSize * 56.0 * uPixelRatio) / max(-mvPosition.z, 2.0), 3.0, 32.0);

        float edgeFade = smoothstep(-8.0, -4.5, p.y) * smoothstep(20.0, 14.0, p.y);
        vAlpha = edgeFade * (0.46 + 0.28 * sin(uTime * 1.15 + aPhase));
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        if (tex.a < 0.04) discard;
        gl_FragColor = vec4(vec3(0.95, 0.98, 1.0) * tex.rgb, tex.a * vAlpha);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, uniforms };
}

/**
 * Prominent diagonal shooting stars gliding across the starry aurora sky.
 */
export function createShootingStars(haloTex: THREE.CanvasTexture, count = 5): {
  group: THREE.Group;
  update: (dt: number) => void;
} {
  const group = new THREE.Group();

  interface Meteor {
    holder: THREE.Group;
    tailMat: THREE.ShaderMaterial;
    headSprite: THREE.Sprite;
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    life: number;
    maxLife: number;
    wait: number;
  }

  const meteors: Meteor[] = [];
  const tailGeo = new THREE.PlaneGeometry(10.5, 0.36);
  tailGeo.translate(-5.25, 0, 0);

  const resetMeteor = (m: Meteor, delay: number) => {
    const startX = -26 + Math.random() * 18;
    const startY = 8 + Math.random() * 9;
    const startZ = -18 - Math.random() * 10;
    m.pos.set(startX, startY, startZ);

    const speedX = 15 + Math.random() * 6;
    const speedY = -5.2 - Math.random() * 2.8;
    m.vel.set(speedX, speedY, 0);

    m.holder.rotation.set(0, 0, Math.atan2(speedY, speedX));
    const scaleLen = 0.85 + Math.random() * 0.45;
    m.holder.scale.set(scaleLen, 0.9 + Math.random() * 0.3, 1);

    m.life = 0;
    m.maxLife = 1.9 + Math.random() * 0.7;
    m.wait = delay;
    m.holder.visible = false;
  };

  for (let i = 0; i < count; i++) {
    const holder = new THREE.Group();
    const tailMat = new THREE.ShaderMaterial({
      uniforms: { uAlpha: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          float lengthwise = pow(vUv.x, 1.75);
          float across = 1.0 - abs(vUv.y - 0.5) * 2.0;
          float coreLine = pow(clamp(across, 0.0, 1.0), 1.5) * (0.2 + 0.8 * vUv.x);
          vec3 col = mix(vec3(0.45, 0.95, 0.86), vec3(1.0, 0.98, 0.9), vUv.x);
          float a = lengthwise * coreLine * uAlpha;
          gl_FragColor = vec4(col * a * 1.35, min(a, 1.0));
        }
      `,
    });
    holder.add(new THREE.Mesh(tailGeo, tailMat));

    const headSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        color: new THREE.Color('#ffffff'),
        transparent: true,
        opacity: 1.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    headSprite.scale.set(1.4, 1.4, 1);
    holder.add(headSprite);

    group.add(holder);
    const m: Meteor = {
      holder,
      tailMat,
      headSprite,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      life: 0,
      maxLife: 2.0,
      wait: 0,
    };
    resetMeteor(m, i * 1.5);
    meteors.push(m);
  }

  const update = (dt: number) => {
    for (const m of meteors) {
      if (m.wait > 0) {
        m.wait -= dt;
        continue;
      }
      m.life += dt;
      if (m.life >= m.maxLife) {
        resetMeteor(m, 1.2 + Math.random() * 2.4);
        continue;
      }
      const p = m.life / m.maxLife;
      const alpha = Math.sin(p * Math.PI);
      m.pos.addScaledVector(m.vel, dt);
      m.holder.position.copy(m.pos);
      m.holder.visible = true;
      m.tailMat.uniforms.uAlpha.value = alpha;
      (m.headSprite.material as THREE.SpriteMaterial).opacity = alpha;
    }
  };

  return { group, update };
}

/**
 * Crisp distant starfield shining through the Arctic night sky.
 */
export function createBackgroundStars(count: number) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.96); // keep stars mostly above the horizon
    const r = 52 + Math.random() * 44;
    positions[i3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i3 + 1] = r * Math.cos(phi) - 2.0;
    positions[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const tint = Math.random();
    const c =
      tint > 0.6
        ? new THREE.Color('#f0f8ff')
        : tint > 0.25
        ? new THREE.Color('#a8e6e2')
        : new THREE.Color('#ffecc4');
    colors[i3] = c.r;
    colors[i3 + 1] = c.g;
    colors[i3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.22,
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  return new THREE.Points(geo, mat);
}

/**
 * Rich, multi-layered cosmic spiral nebula, shimmering orbital dust rings,
 * and floating aurora/gold bokeh stars that blossom exclusively in Galaxy mode.
 */
export function createGalaxySwirlSystem(isSoftwareGl: boolean) {
  const spiralCount = isSoftwareGl ? 2000 : 4200;
  const ringCount = isSoftwareGl ? 900 : 1800;
  const totalCount = spiralCount + ringCount;

  const positions = new Float32Array(totalCount * 3);
  const colors = new Float32Array(totalCount * 3);
  const sizes = new Float32Array(totalCount);
  const phases = new Float32Array(totalCount);
  const kinds = new Float32Array(totalCount); // 0 = spiral nebula, 1 = orbital stardust ring

  const palette = [
    new THREE.Color('#38f2be'), // Aurora emerald mint
    new THREE.Color('#4fd1ff'), // Glacial aqua cyan
    new THREE.Color('#ffd97a'), // Warm champagne gold
    new THREE.Color('#c2b2ff'), // Soft cosmic lavender
    new THREE.Color('#fff5e0'), // Crisp ivory starlight
    new THREE.Color('#ff9eb8'), // Delicate rose nebula hint
  ];

  // 3-arm logarithmic spiral nebula tilted slightly in 3D space
  const arms = 3;
  for (let i = 0; i < spiralCount; i++) {
    const i3 = i * 3;
    const arm = i % arms;
    const radius = 1.4 + Math.pow(Math.random(), 0.76) * 14.5;
    const spinAngle = radius * 0.52;
    const branchAngle = (arm / arms) * Math.PI * 2;
    const spread = 0.28 + radius * 0.095;

    positions[i3] = Math.cos(branchAngle + spinAngle) * radius + (Math.random() - 0.5) * spread * 2.1;
    positions[i3 + 1] = 0.55 + (Math.random() - 0.5) * (1.2 + Math.exp(-radius * 0.14) * 3.8);
    positions[i3 + 2] = Math.sin(branchAngle + spinAngle) * radius + (Math.random() - 0.5) * spread * 2.1;

    const c = palette[Math.floor(Math.random() * palette.length)];
    const coreWarm = radius < 4.5 ? 0.35 : 0.0;
    colors[i3] = Math.min(1, c.r + coreWarm);
    colors[i3 + 1] = Math.min(1, c.g + coreWarm * 0.7);
    colors[i3 + 2] = c.b;
    sizes[i] = Math.random() < 0.12 ? 1.85 + Math.random() * 1.4 : 0.62 + Math.random() * 0.95;
    phases[i] = Math.random() * Math.PI * 2;
    kinds[i] = 0;
  }

  // Twin sweeping cosmic stardust rings tilted diagonally around the exploded core
  for (let j = 0; j < ringCount; j++) {
    const i = spiralCount + j;
    const i3 = i * 3;
    const isOuter = j % 2 === 0;
    const radius = isOuter ? 11.2 + (Math.random() - 0.5) * 2.6 : 6.8 + (Math.random() - 0.5) * 1.6;
    const angle = Math.random() * Math.PI * 2;
    const tilt = isOuter ? 0.42 : -0.34;
    const px = Math.cos(angle) * radius;
    const pz = Math.sin(angle) * radius;
    const py = Math.sin(angle) * radius * tilt + (Math.random() - 0.5) * 0.75;

    positions[i3] = px;
    positions[i3 + 1] = 0.6 + py;
    positions[i3 + 2] = pz * Math.cos(tilt);

    const c = isOuter
      ? Math.random() < 0.5
        ? palette[1]
        : palette[0]
      : Math.random() < 0.6
      ? palette[2]
      : palette[3];
    colors[i3] = c.r;
    colors[i3 + 1] = c.g;
    colors[i3 + 2] = c.b;
    sizes[i] = 0.75 + Math.random() * 1.1;
    phases[i] = Math.random() * Math.PI * 2;
    kinds[i] = 1;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));

  const uniforms = {
    uTime: { value: 0 },
    uMorph: { value: 0 },
    uPixelRatio: { value: isSoftwareGl ? 1.0 : Math.min(window.devicePixelRatio || 1, 2) },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aKind;
      uniform float uTime;
      uniform float uMorph;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;

      mat2 rot2(float a) {
        float c = cos(a);
        float s = sin(a);
        return mat2(c, -s, s, c);
      }

      void main() {
        float show = smoothstep(0.08, 0.92, clamp(uMorph, 0.0, 1.0));
        vec3 p = position;
        // Expand gracefully outward from the tree core as galaxy blooms
        p *= mix(0.25, 1.0, show);

        // Counter-rotating spiral nebula & orbital dust rings for rich 3D parallax
        float spin = aKind > 0.5 ? -uTime * 0.095 : uTime * 0.075;
        p.xz = rot2(spin) * p.xz;
        p.y += sin(uTime * 0.9 + aPhase) * 0.22;

        // Slight overall galaxy tilt so the spiral arms read majestically from the front camera
        p.yz = rot2(0.32) * p.yz;

        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        float twinkle = 0.55 + 0.45 * sin(uTime * (aKind > 0.5 ? 2.4 : 1.7) + aPhase * 5.0);
        gl_PointSize = clamp((aSize * 22.0 * uPixelRatio * show) / max(-mvPosition.z, 2.0), 1.4, 15.0);

        vColor = aColor * (0.78 + twinkle * 0.42);
        vAlpha = show * twinkle * (aKind > 0.5 ? 0.72 : 0.62);
        vKind = aKind;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float dist = length(uv);
        if (dist > 0.5) discard;

        float core = exp(-dist * dist * 42.0);
        float halo = pow(smoothstep(0.5, 0.05, dist), 2.5) * 0.28;
        float flare = 0.0;
        if (vKind > 0.5) {
          float rx = exp(-abs(uv.y) * 40.0) * smoothstep(0.48, 0.0, abs(uv.x));
          float ry = exp(-abs(uv.x) * 40.0) * smoothstep(0.48, 0.0, abs(uv.y));
          flare = (rx + ry) * 0.25;
        }
        float intensity = core * 0.95 + halo + flare;
        vec3 col = mix(vColor, vec3(1.0, 0.98, 0.92), core * 0.35);
        gl_FragColor = vec4(col * intensity, min(intensity * vAlpha, 0.8));
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, uniforms };
}

/**
 * Flowing multi-color nebula cloud wisps & curl-drifting cosmic ribbon streams
 * that weave gracefully through the exploded firework galaxy for rich painterly depth.
 */
export function createGalaxyNebulaStreams(isSoftwareGl: boolean) {
  const count = isSoftwareGl ? 1600 : 3400;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const streamIds = new Float32Array(count);

  const nebulaPalette = [
    new THREE.Color('#2ef2b8'), // Aurora emerald-mint
    new THREE.Color('#3dbdff'), // Celestial cyan-blue
    new THREE.Color('#9f85ff'), // Soft cosmic violet
    new THREE.Color('#ff7db4'), // Rosy nebula magenta
    new THREE.Color('#ffd373'), // Warm golden stardust
    new THREE.Color('#6ee7ff'), // Glacial aqua glow
  ];

  const streamCount = 4;
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const sId = i % streamCount;
    const t = Math.random();
    const radius = 2.2 + Math.pow(t, 0.82) * 14.5;
    const armAngle = (sId / streamCount) * Math.PI * 2 + radius * 0.42 + (Math.random() - 0.5) * 0.55;
    const bandHeight = Math.sin(t * Math.PI * 2 + sId * 1.4) * 2.4;

    const spread = 0.65 + radius * 0.14;
    positions[i3] = Math.cos(armAngle) * radius + (Math.random() - 0.5) * spread;
    positions[i3 + 1] = 0.55 + bandHeight + (Math.random() - 0.5) * (1.1 + spread * 0.55);
    positions[i3 + 2] = Math.sin(armAngle) * radius + (Math.random() - 0.5) * spread;

    // Smooth dual-tone blend per stream for natural cosmic color gradients
    const colA = nebulaPalette[sId % nebulaPalette.length];
    const colB = nebulaPalette[(sId + 1 + (i % 2)) % nebulaPalette.length];
    const mixed = colA.clone().lerp(colB, Math.random() * 0.78);
    colors[i3] = mixed.r;
    colors[i3 + 1] = mixed.g;
    colors[i3 + 2] = mixed.b;

    sizes[i] = Math.random() < 0.28 ? 2.4 + Math.random() * 2.1 : 1.15 + Math.random() * 1.35;
    phases[i] = Math.random() * Math.PI * 2;
    streamIds[i] = sId;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aStreamId', new THREE.BufferAttribute(streamIds, 1));

  const uniforms = {
    uTime: { value: 0 },
    uMorph: { value: 0 },
    uPixelRatio: { value: isSoftwareGl ? 1.0 : Math.min(window.devicePixelRatio || 1, 2) },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aStreamId;
      uniform float uTime;
      uniform float uMorph;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      mat2 rot2(float a) {
        float c = cos(a);
        float s = sin(a);
        return mat2(c, -s, s, c);
      }

      void main() {
        float show = smoothstep(0.05, 0.9, clamp(uMorph, 0.0, 1.0));
        float burst = 1.0 - pow(1.0 - show, 2.6);

        vec3 p = position * mix(0.18, 1.08, burst);

        // Organic curl-like flowing drift along each nebula stream
        float flow = uTime * (0.14 + mod(aStreamId, 2.0) * 0.04);
        p.xz = rot2(flow * 0.48 + length(p.xz) * 0.015) * p.xz;
        p.x += sin(uTime * 0.52 + aPhase + p.y * 0.35) * 0.65 * burst;
        p.y += cos(uTime * 0.44 + aPhase * 1.3 + p.x * 0.25) * 0.58 * burst;
        p.z += sin(uTime * 0.48 + aPhase * 0.9 + p.x * 0.3) * 0.65 * burst;

        // Tilt gently for dramatic sweeping galactic depth
        p.yz = rot2(0.28) * p.yz;

        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        float breathe = 0.72 + 0.28 * sin(uTime * 1.15 + aPhase * 3.2);
        gl_PointSize = clamp((aSize * 46.0 * uPixelRatio * burst) / max(-mvPosition.z, 2.5), 2.5, 42.0);

        vColor = aColor * (0.7 + breathe * 0.35);
        vAlpha = show * (0.12 + 0.1 * breathe);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float dist = length(uv);
        if (dist > 0.5) discard;

        // Soft volumetric cloud falloff with subtle warm-bright center core
        float cloud = pow(smoothstep(0.5, 0.0, dist), 2.35);
        float core = exp(-dist * dist * 16.0) * 0.35;
        float density = cloud * 0.85 + core;
        vec3 col = mix(vColor, vec3(0.95, 0.98, 1.0), core * 0.45);
        gl_FragColor = vec4(col * density, density * vAlpha);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, uniforms };
}

/**
 * Faceted iridescent 3D crystal prisms & diamond shards bursting radially outward in Galaxy mode,
 * catching directional & environment reflections for tangible crystalline texture against soft nebula clouds.
 */
export function createGalaxyCrystalShards(isSoftwareGl: boolean): {
  mesh: THREE.InstancedMesh;
  update: (morph: number, elapsed: number) => void;
} {
  const count = isSoftwareGl ? 56 : 112;
  // Elongated double-pyramid diamond prism with crisp flat facets
  const geo = new THREE.OctahedronGeometry(0.18, 0);
  geo.scale(0.68, 1.72, 0.68);

  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.28,
    roughness: 0.09,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 1.0,
    iridescence: 0.92,
    iridescenceIOR: 1.48,
    emissive: new THREE.Color('#13283d'),
    emissiveIntensity: 0.22,
    envMapIntensity: 1.05,
    transparent: true,
    opacity: 0.82,
    flatShading: true,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const shardColors = [
    new THREE.Color('#b8f4ff'), // Glacial diamond crystal
    new THREE.Color('#64f2cf'), // Aurora emerald prism
    new THREE.Color('#ffdca0'), // Champagne quartz
    new THREE.Color('#c8b6ff'), // Amethyst ice
    new THREE.Color('#ffbfd8'), // Rose crystal
    new THREE.Color('#8cd6ff'), // Sapphire shard
  ];

  interface ShardData {
    treePos: THREE.Vector3;
    galaxyPos: THREE.Vector3;
    baseScale: number;
    phase: number;
    rotSpeed: THREE.Vector3;
    orbitSpeed: number;
    radialAngle: number;
    radialDist: number;
    baseY: number;
  }

  const data: ShardData[] = [];
  for (let i = 0; i < count; i++) {
    // Packed close along inner cone axes in tree mode (hidden until burst)
    const hNorm = Math.random();
    const tRad = 0.25 + (1 - hNorm) * 1.4;
    const tAng = Math.random() * Math.PI * 2;
    const treePos = new THREE.Vector3(
      Math.cos(tAng) * tRad,
      -2.5 + hNorm * 6.5,
      Math.sin(tAng) * tRad
    );

    // Wide layered 3D shell around the galaxy core
    const goldenAngle = i * 2.3999632;
    const layer = i % 3;
    const gRad = layer === 0 ? 4.4 + Math.random() * 2.8 : layer === 1 ? 7.8 + Math.random() * 3.8 : 11.4 + Math.random() * 4.0;
    const gY = 0.55 + (Math.random() - 0.5) * (layer === 0 ? 5.2 : 8.4);
    const galaxyPos = new THREE.Vector3(
      Math.cos(goldenAngle) * gRad,
      gY,
      Math.sin(goldenAngle) * gRad
    );

    mesh.setColorAt(i, shardColors[i % shardColors.length]);
    data.push({
      treePos,
      galaxyPos,
      baseScale: 0.6 + Math.random() * 1.15,
      phase: Math.random() * Math.PI * 2,
      rotSpeed: new THREE.Vector3(
        (Math.random() - 0.5) * 1.2,
        (Math.random() - 0.5) * 1.4,
        (Math.random() - 0.5) * 1.0
      ),
      orbitSpeed: (layer % 2 === 0 ? 1 : -1) * (0.06 + Math.random() * 0.08),
      radialAngle: goldenAngle,
      radialDist: gRad,
      baseY: gY,
    });
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  const dummy = new THREE.Object3D();
  const pos = new THREE.Vector3();
  const targetOrbit = new THREE.Vector3();

  const update = (morph: number, elapsed: number) => {
    const show = THREE.MathUtils.smoothstep(morph, 0.05, 0.92);
    mesh.visible = show > 0.01;
    if (!mesh.visible) return;

    const burst = 1 - Math.pow(1 - Math.min(1, Math.max(0, morph)), 3.0);
    mat.opacity = 0.84 * show;

    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      const ang = d.radialAngle + elapsed * d.orbitSpeed;
      targetOrbit.set(
        Math.cos(ang) * d.radialDist,
        d.baseY + Math.sin(elapsed * 1.15 + d.phase) * 0.45,
        Math.sin(ang) * d.radialDist
      );
      pos.lerpVectors(d.treePos, targetOrbit, burst);
      dummy.position.copy(pos);
      dummy.rotation.set(
        elapsed * d.rotSpeed.x + d.phase,
        elapsed * d.rotSpeed.y + d.phase * 1.3,
        elapsed * d.rotSpeed.z
      );
      const scale = d.baseScale * show * (0.85 + 0.15 * Math.sin(elapsed * 2.1 + d.phase));
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  return { mesh, update };
}

/**
 * Chromatic expanding shockwave ripple ring that blooms outward as the tree bursts into a galaxy,
 * settling into a whisper-faint prismatic halo orbiting the cosmic center.
 */
export function createGalaxyShockwaveRing(): {
  mesh: THREE.Mesh;
  update: (morph: number, elapsed: number) => void;
} {
  const geo = new THREE.RingGeometry(0.84, 1.0, 128);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAlpha: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vPos;
      void main() {
        vUv = uv;
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uAlpha;
      varying vec2 vUv;
      varying vec3 vPos;
      void main() {
        float ang = atan(vPos.y, vPos.x);
        float radial = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
        float wave = 0.6 + 0.4 * sin(ang * 6.0 - uTime * 1.8);
        vec3 colA = vec3(0.28, 0.96, 0.82);
        vec3 colB = vec3(0.68, 0.58, 1.0);
        vec3 colC = vec3(1.0, 0.84, 0.52);
        vec3 col = mix(colA, colB, 0.5 + 0.5 * sin(ang * 2.0 + uTime * 0.5));
        col = mix(col, colC, 0.35 + 0.35 * cos(ang * 3.0 - uTime * 0.35));
        float a = radial * wave * uAlpha;
        gl_FragColor = vec4(col * a, min(a, 0.85));
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0.55, 0);
  mesh.rotation.x = Math.PI * 0.44;
  mesh.visible = false;

  const update = (morph: number, elapsed: number) => {
    const show = THREE.MathUtils.smoothstep(morph, 0.04, 0.95);
    mesh.visible = show > 0.01;
    if (!mesh.visible) return;

    const burst = 1 - Math.pow(1 - Math.min(1, Math.max(0, morph)), 2.4);
    const scale = THREE.MathUtils.lerp(1.4, 15.2, burst) + Math.sin(elapsed * 0.8) * 0.35;
    mesh.scale.set(scale, scale, 1);
    mesh.rotation.z = elapsed * 0.08;
    // Strongest during the explosive expansion peak, gracefully softening into a cosmic halo
    const peak = Math.sin(Math.min(1, Math.max(0, morph)) * Math.PI) * 0.42;
    mat.uniforms.uAlpha.value = peak + show * 0.14;
    mat.uniforms.uTime.value = elapsed;
  };

  return { mesh, update };
}

type SupportedGlyph = '小' | '泽' | '宝';

function sampleGlyphPositions(char: SupportedGlyph, targetCount: number): Float32Array {
  const size = 320;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const out = new Float32Array(targetCount * 3);
  if (!ctx) return out;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 226px "Kaiti SC", "STKaiti", "Songti SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", serif';
  ctx.fillText(char, size / 2, size / 2 + 8);

  const imgData = ctx.getImageData(0, 0, size, size).data;
  const rawPts: [number, number][] = [];
  const step = 3;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const alpha = imgData[(y * size + x) * 4 + 3];
      if (alpha > 110) {
        rawPts.push([x, y]);
      }
    }
  }

  if (rawPts.length === 0) return out;

  // Deterministic Fisher-Yates shuffle so morph transitions swirl evenly across strokes
  let seed = char.charCodeAt(0) * 997 + 131;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = rawPts.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = rawPts[i];
    rawPts[i] = rawPts[j];
    rawPts[j] = tmp;
  }

  const worldScale = 4.5 / size;
  for (let i = 0; i < targetCount; i++) {
    const [px, py] = rawPts[i % rawPts.length];
    const jitterX = (rand() - 0.5) * 0.045;
    const jitterY = (rand() - 0.5) * 0.045;
    out[i * 3] = (px - size / 2) * worldScale + jitterX;
    out[i * 3 + 1] = -(py - size / 2) * worldScale + jitterY;
    out[i * 3 + 2] = (rand() - 0.5) * 0.24;
  }

  return out;
}

const GLYPH_PALETTES: Record<SupportedGlyph, { a: THREE.Color; b: THREE.Color; glow: THREE.Color }> = {
  小: {
    a: new THREE.Color('#a4f2ff'),
    b: new THREE.Color('#66ffd4'),
    glow: new THREE.Color('#3db4d6'),
  },
  泽: {
    a: new THREE.Color('#70e6ff'),
    b: new THREE.Color('#ffe596'),
    glow: new THREE.Color('#3ab8b0'),
  },
  宝: {
    a: new THREE.Color('#ffe294'),
    b: new THREE.Color('#ffaccb'),
    glow: new THREE.Color('#d48652'),
  },
};

/**
 * Floating 3D morphing particle calligraphy system for gestures 1 (小), 2 (泽), 3 (宝).
 * Starts seamlessly from the exact Christmas tree cone or Galaxy nebula cloud and reverse-morphs back.
 */
export function createParticleTextSystem(
  isSoftwareGl: boolean,
  warmGlowTex: THREE.CanvasTexture
): {
  group: THREE.Group;
  uniforms: { uPixelRatio: { value: number } };
  update: (
    activeChar: SupportedGlyph | null,
    sceneMode: 'tree' | 'galaxy',
    elapsed: number,
    dt: number
  ) => void;
} {
  const count = isSoftwareGl ? 2200 : 4200;
  const group = new THREE.Group();
  group.visible = false;
  group.renderOrder = 25;

  const glyphBuffers: Record<SupportedGlyph, Float32Array> = {
    小: sampleGlyphPositions('小', count),
    泽: sampleGlyphPositions('泽', count),
    宝: sampleGlyphPositions('宝', count),
  };
  // Rescale sampled glyphs cleanly to match the hero Christmas tree's stature at world center (0, 0.45, 0)
  const glyphScaleFactor = 7.6 / 4.5;
  (['小', '泽', '宝'] as SupportedGlyph[]).forEach((g) => {
    const buf = glyphBuffers[g];
    for (let i = 0; i < buf.length; i++) {
      buf[i] *= glyphScaleFactor;
    }
  });

  // Exact hero Christmas tree cone positions & emerald/gold colors (offset by center Y = 0.45)
  const treeConePos = new Float32Array(count * 3);
  const treeConeCol = new Float32Array(count * 3);
  // Galaxy burst shell positions & aurora/gold/violet colors
  const galaxyCloudPos = new Float32Array(count * 3);
  const galaxyCloudCol = new Float32Array(count * 3);

  const fromPos = new Float32Array(count * 3);
  const toPos = new Float32Array(count * 3);
  const fromCol = new Float32Array(count * 3);
  const targetCol = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  const pineCols = [
    new THREE.Color('#2d854b'),
    new THREE.Color('#47ad60'),
    new THREE.Color('#74d47c'),
    new THREE.Color('#ffd87a'),
    new THREE.Color('#ffbe52'),
  ];
  const galaxyCols = [
    new THREE.Color('#2ef2b8'),
    new THREE.Color('#42bfff'),
    new THREE.Color('#9f85ff'),
    new THREE.Color('#ff96c0'),
    new THREE.Color('#ffd67a'),
  ];

  const baseYLocal = -4.05 - 0.45;
  const treeHeight = 9.2;
  const baseRadius = 3.95;

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const hNorm = Math.pow(Math.random(), 1.18);
    const tierWave = Math.sin(hNorm * 9 * Math.PI * 2) * 0.16 * (1 - hNorm * 0.42);
    const maxR = baseRadius * Math.pow(1 - hNorm * 0.96, 1.03) * (1 + tierWave);
    const rad = maxR * (0.48 + 0.56 * Math.pow(Math.random(), 0.45));
    const ang = Math.random() * Math.PI * 2;
    treeConePos[i3] = Math.cos(ang) * rad;
    treeConePos[i3 + 1] = baseYLocal + hNorm * treeHeight;
    treeConePos[i3 + 2] = Math.sin(ang) * rad;

    const pCol = Math.random() < 0.28 ? pineCols[3 + (i % 2)] : pineCols[i % 3];
    treeConeCol[i3] = pCol.r;
    treeConeCol[i3 + 1] = pCol.g;
    treeConeCol[i3 + 2] = pCol.b;

    const gTheta = Math.random() * Math.PI * 2;
    const gPhi = Math.acos(2 * Math.random() - 1);
    const gRad = 5.0 + Math.pow(Math.random(), 0.72) * 8.2;
    galaxyCloudPos[i3] = gRad * Math.sin(gPhi) * Math.cos(gTheta);
    galaxyCloudPos[i3 + 1] = gRad * Math.cos(gPhi) * 0.78;
    galaxyCloudPos[i3 + 2] = gRad * Math.sin(gPhi) * Math.sin(gTheta);

    const gCol = galaxyCols[i % galaxyCols.length];
    galaxyCloudCol[i3] = gCol.r;
    galaxyCloudCol[i3 + 1] = gCol.g;
    galaxyCloudCol[i3 + 2] = gCol.b;

    fromPos[i3] = treeConePos[i3];
    fromPos[i3 + 1] = treeConePos[i3 + 1];
    fromPos[i3 + 2] = treeConePos[i3 + 2];
    toPos[i3] = glyphBuffers['小'][i3];
    toPos[i3 + 1] = glyphBuffers['小'][i3 + 1];
    toPos[i3 + 2] = glyphBuffers['小'][i3 + 2];
    fromCol[i3] = treeConeCol[i3];
    fromCol[i3 + 1] = treeConeCol[i3 + 1];
    fromCol[i3 + 2] = treeConeCol[i3 + 2];
    targetCol[i3] = GLYPH_PALETTES['小'].a.r;
    targetCol[i3 + 1] = GLYPH_PALETTES['小'].a.g;
    targetCol[i3 + 2] = GLYPH_PALETTES['小'].a.b;

    sizes[i] = Math.random() < 0.16 ? 1.55 + Math.random() * 0.85 : 0.88 + Math.random() * 0.7;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  const fromAttr = new THREE.BufferAttribute(fromPos, 3);
  const toAttr = new THREE.BufferAttribute(toPos, 3);
  const fromColAttr = new THREE.BufferAttribute(fromCol, 3);
  const targetColAttr = new THREE.BufferAttribute(targetCol, 3);
  geo.setAttribute('position', new THREE.BufferAttribute(toPos, 3));
  geo.setAttribute('aFromPos', fromAttr);
  geo.setAttribute('aToPos', toAttr);
  geo.setAttribute('aFromCol', fromColAttr);
  geo.setAttribute('aTargetCol', targetColAttr);
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const uniforms = {
    uTime: { value: 0 },
    uMorph: { value: 1 },
    uOpacity: { value: 0 },
    uPixelRatio: { value: isSoftwareGl ? 1.0 : Math.min(window.devicePixelRatio || 1, 2) },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aFromPos;
      attribute vec3 aToPos;
      attribute vec3 aFromCol;
      attribute vec3 aTargetCol;
      attribute float aSize;
      attribute float aPhase;

      uniform float uTime;
      uniform float uMorph;
      uniform float uOpacity;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vAlpha;

      mat2 rot2(float a) {
        float c = cos(a);
        float s = sin(a);
        return mat2(c, -s, s, c);
      }

      void main() {
        float t = clamp(uMorph, 0.0, 1.0);
        // Smooth ease-in-out cubic so tree/galaxy particles sweep naturally into strokes
        float ease = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
        float arc = sin(ease * 3.14159265);

        vec3 p = mix(aFromPos, aToPos, ease);
        // Gentle vortex swirl mid-flight so tree -> character feels like continuous living stardust
        p.xz = rot2(arc * (0.45 + 0.35 * sin(aPhase * 2.0))) * p.xz;
        p.y += sin(aPhase * 3.1 + uTime * 2.0) * arc * 0.52;
        p.x += cos(aPhase * 2.4 + uTime * 1.8) * arc * 0.36;

        // Subtle breathing shimmer once settled
        p.x += sin(uTime * 1.4 + aPhase * 2.0) * 0.022;
        p.y += cos(uTime * 1.2 + aPhase * 2.4) * 0.026;

        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        float twinkle = 0.72 + 0.28 * sin(uTime * 3.1 + aPhase * 6.0);
        gl_PointSize = clamp((aSize * 54.0 * uPixelRatio) / max(-mvPosition.z, 2.5), 2.8, 18.0);

        vec3 blended = mix(aFromCol, aTargetCol, ease);
        vColor = mix(blended, vec3(1.0, 0.99, 0.95), 0.24 * twinkle + arc * 0.14);
        vAlpha = uOpacity * (0.72 + 0.28 * twinkle);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float dist = length(uv);
        if (dist > 0.5) discard;

        float core = exp(-dist * dist * 22.0);
        float soft = pow(smoothstep(0.5, 0.0, dist), 2.0) * 0.48;
        float glow = core + soft;
        gl_FragColor = vec4(vColor * glow, min(glow * vAlpha, 0.96));
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 26;
  group.add(points);

  // Soft tinted ambient backdrop halo so strokes stand out warmly over the aurora sky
  const backdropMat = new THREE.SpriteMaterial({
    map: warmGlowTex,
    color: GLYPH_PALETTES['小'].glow.clone(),
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const backdrop = new THREE.Sprite(backdropMat);
  backdrop.scale.set(11.8, 11.8, 1);
  backdrop.renderOrder = 24;
  group.add(backdrop);

  let currentChar: SupportedGlyph | null = null;
  let lastDesiredChar: SupportedGlyph | null = null;
  let morphProgress = 1;
  let opacity = 0;

  const fillGlyphColors = (dest: Float32Array, glyph: SupportedGlyph) => {
    const pal = GLYPH_PALETTES[glyph];
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const mixT = (Math.sin(phases[i] * 3.7) * 0.5 + 0.5);
      dest[i3] = THREE.MathUtils.lerp(pal.a.r, pal.b.r, mixT);
      dest[i3 + 1] = THREE.MathUtils.lerp(pal.a.g, pal.b.g, mixT);
      dest[i3 + 2] = THREE.MathUtils.lerp(pal.a.b, pal.b.b, mixT);
    }
  };

  const setTarget = (next: SupportedGlyph | null, sceneMode: 'tree' | 'galaxy') => {
    if (next === lastDesiredChar) return;
    lastDesiredChar = next;

    const fromBuf = fromAttr.array as Float32Array;
    const toBuf = toAttr.array as Float32Array;
    const fColBuf = fromColAttr.array as Float32Array;
    const tColBuf = targetColAttr.array as Float32Array;

    const t = Math.min(1, Math.max(0, morphProgress));
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    if (next === null) {
      // Reverse morph seamlessly right back into the Christmas tree cone or Galaxy burst cloud!
      if (opacity > 0.04) {
        for (let i = 0; i < fromBuf.length; i++) {
          fromBuf[i] = THREE.MathUtils.lerp(fromBuf[i], toBuf[i], ease);
          fColBuf[i] = THREE.MathUtils.lerp(fColBuf[i], tColBuf[i], ease);
        }
        const returnPos = sceneMode === 'galaxy' ? galaxyCloudPos : treeConePos;
        const returnCol = sceneMode === 'galaxy' ? galaxyCloudCol : treeConeCol;
        toBuf.set(returnPos);
        tColBuf.set(returnCol);
        fromAttr.needsUpdate = true;
        toAttr.needsUpdate = true;
        fromColAttr.needsUpdate = true;
        targetColAttr.needsUpdate = true;
        morphProgress = 0;
      }
      currentChar = null;
      return;
    }

    if (opacity < 0.08 || currentChar === null) {
      // Start directly from the exact Christmas tree cone or Galaxy burst cloud!
      const sourcePos = sceneMode === 'galaxy' ? galaxyCloudPos : treeConePos;
      const sourceCol = sceneMode === 'galaxy' ? galaxyCloudCol : treeConeCol;
      fromBuf.set(sourcePos);
      fColBuf.set(sourceCol);
      // Pop in immediately at 0.32 so the tree particles seamlessly take over as the real tree dissolves
      opacity = Math.max(opacity, 0.32);
    } else {
      for (let i = 0; i < fromBuf.length; i++) {
        fromBuf[i] = THREE.MathUtils.lerp(fromBuf[i], toBuf[i], ease);
        fColBuf[i] = THREE.MathUtils.lerp(fColBuf[i], tColBuf[i], ease);
      }
    }

    toBuf.set(glyphBuffers[next]);
    fillGlyphColors(tColBuf, next);
    fromAttr.needsUpdate = true;
    toAttr.needsUpdate = true;
    fromColAttr.needsUpdate = true;
    targetColAttr.needsUpdate = true;
    currentChar = next;
    morphProgress = 0;
  };

  const update = (
    activeChar: SupportedGlyph | null,
    sceneMode: 'tree' | 'galaxy',
    elapsed: number,
    dt: number
  ) => {
    setTarget(activeChar, sceneMode);

    uniforms.uTime.value = elapsed;

    if (activeChar) {
      morphProgress = Math.min(1, morphProgress + dt * 0.92);
      opacity = THREE.MathUtils.damp(opacity, 1.0, 5.5, dt);
      const pal = GLYPH_PALETTES[activeChar];
      backdropMat.color.lerp(pal.glow, 1 - Math.exp(-4.5 * dt));
      backdropMat.opacity = opacity * 0.24 * (0.9 + 0.1 * Math.sin(elapsed * 2.2));
    } else {
      morphProgress = Math.min(1, morphProgress + dt * 1.15);
      // Hold visible while flying back into the tree, then fade cleanly into the real tree/galaxy
      const returnFade = morphProgress > 0.55 ? 0.0 : 0.72;
      opacity = THREE.MathUtils.damp(opacity, returnFade, morphProgress > 0.55 ? 6.5 : 3.2, dt);
      backdropMat.opacity = THREE.MathUtils.damp(backdropMat.opacity, 0, 5.0, dt);
    }

    uniforms.uMorph.value = morphProgress;
    uniforms.uOpacity.value = opacity;
    group.visible = opacity > 0.015;
  };

  return { group, uniforms, update };
}
