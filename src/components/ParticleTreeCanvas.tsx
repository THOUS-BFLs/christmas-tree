import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { GestureState, ParticleTextChar, PhotoItem, TreeMode } from '../types';
import { buildGreetingCardCanvas, buildPolaroidCanvas } from '../utils/proceduralArt';
import {
  createAlpineLandscape,
  createAuroraCurtains,
  createBackgroundStars,
  createCrescentMoon,
  createGalaxyCrystalShards,
  createGalaxyNebulaStreams,
  createGalaxyShockwaveRing,
  createGalaxySwirlSystem,
  createGoldenRibbonGarland,
  createNightSkyDome,
  createParticleTextSystem,
  createParticleTreeSystem,
  createRichOrnaments,
  createShootingStars,
  createSnowfallSystem,
  createSoftGlowTexture,
  createStarTopper,
} from '../scene/buildSceneAssets';

interface ParticleTreeCanvasProps {
  mode: TreeMode;
  photos: PhotoItem[];
  selectedPhotoId: string | null;
  activeText: ParticleTextChar;
  onSelectPhoto: (id: string | null) => void;
  onClearText?: () => void;
  gestureRef: React.MutableRefObject<GestureState>;
}

interface PolaroidNode {
  id: string;
  contentKey: string;
  group: THREE.Group;
  hangerGroup: THREE.Group;
  hitMesh: THREE.Mesh;
  texture: THREE.CanvasTexture;
  material: THREE.MeshBasicMaterial;
  haloMesh: THREE.Mesh;
  treePos: THREE.Vector3;
  treeQuat: THREE.Quaternion;
  galaxyPos: THREE.Vector3;
  galaxyQuat: THREE.Quaternion;
  baseScale: number;
  phase: number;
}

const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _targetWorldPos = new THREE.Vector3();
const _targetLocalPos = new THREE.Vector3();
const _targetQuat = new THREE.Quaternion();
const _swayQuat = new THREE.Quaternion();
const _zAxis = new THREE.Vector3(0, 0, 1);
const _parentInvQuat = new THREE.Quaternion();
const _dummy = new THREE.Object3D();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _photoRestColor = new THREE.Color('#ccd1d6');
const _photoFocusColor = new THREE.Color('#e8eaee');

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export default function ParticleTreeCanvas({
  mode,
  photos,
  selectedPhotoId,
  activeText,
  onSelectPhoto,
  onClearText,
  gestureRef,
}: ParticleTreeCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<TreeMode>(mode);
  const selectedIdRef = useRef<string | null>(selectedPhotoId);
  const activeTextRef = useRef<ParticleTextChar>(activeText);
  const onSelectRef = useRef(onSelectPhoto);
  const onClearTextRef = useRef(onClearText);
  const syncPhotosRef = useRef<((items: PhotoItem[]) => void) | null>(null);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    selectedIdRef.current = selectedPhotoId;
  }, [selectedPhotoId]);

  useEffect(() => {
    activeTextRef.current = activeText;
  }, [activeText]);

  useEffect(() => {
    onSelectRef.current = onSelectPhoto;
  }, [onSelectPhoto]);

  useEffect(() => {
    onClearTextRef.current = onClearText;
  }, [onClearText]);

  useEffect(() => {
    syncPhotosRef.current?.(photos);
  }, [photos]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#071929');
    scene.fog = new THREE.FogExp2('#082032', 0.0085);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 180);
    camera.position.set(0, 1.35, 18.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // Aurora teal sky + warm amber-gold ground bounce lighting (toned gently to avoid over-brightness)
    const hemiLight = new THREE.HemisphereLight('#78dbd6', '#5e3d1e', 0.56);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff0d6', 0.82);
    keyLight.position.set(6, 10, 11);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#3cc4c2', 0.5);
    rimLight.position.set(-9, 7, -10);
    scene.add(rimLight);

    const topperGlowLight = new THREE.PointLight('#ffdf92', 1.15, 11, 1.7);
    topperGlowLight.position.set(0, 5.4, 0.4);
    scene.add(topperGlowLight);

    const underTreeGlow = new THREE.PointLight('#ffbe66', 1.45, 12.5, 1.5);
    underTreeGlow.position.set(0, -2.6, 2.2);
    scene.add(underTreeGlow);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.minDistance = 7.2;
    controls.maxDistance = 30;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.54;
    controls.target.set(0, 0.2, 0);
    controls.update();

    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.18, // calm comfortable glow in tree mode, lifted smoothly in galaxy mode
        0.38,
        0.88
      );
      composer.addPass(bloomPass);
    }

    // Procedural glow sprites
    const haloTex = createSoftGlowTexture('halo');
    const warmGlowTex = createSoftGlowTexture('warmGlow');
    const starburstTex = createSoftGlowTexture('starburst');
    const snowTex = createSoftGlowTexture('snow');

    // Deep starry Arctic sky + aurora curtains + crescent moon + alpine valley
    const skyDome = createNightSkyDome();
    scene.add(skyDome);

    const bgStars = createBackgroundStars(isSoftwareGl ? 1100 : 2200);
    scene.add(bgStars);

    const { group: auroraGroup, update: updateAurora } = createAuroraCurtains();
    scene.add(auroraGroup);

    const crescentMoon = createCrescentMoon(haloTex);
    scene.add(crescentMoon);

    const { group: meteorGroup, update: updateMeteors } = createShootingStars(haloTex, 5);
    scene.add(meteorGroup);

    const { group: alpineGroup, updatePool: updateAlpinePool } = createAlpineLandscape(warmGlowTex);
    scene.add(alpineGroup);

    // Hero rotating Christmas tree group
    const treeGroup = new THREE.Group();
    scene.add(treeGroup);

    const { points: treePoints, uniforms: treeUniforms } = createParticleTreeSystem(isSoftwareGl);
    treeGroup.add(treePoints);

    const { points: galaxySwirlPoints, uniforms: galaxyUniforms } = createGalaxySwirlSystem(isSoftwareGl);
    treeGroup.add(galaxySwirlPoints);

    const { points: nebulaStreams, uniforms: nebulaUniforms } = createGalaxyNebulaStreams(isSoftwareGl);
    treeGroup.add(nebulaStreams);

    const { mesh: crystalShards, update: updateCrystalShards } = createGalaxyCrystalShards(isSoftwareGl);
    treeGroup.add(crystalShards);

    const { mesh: shockwaveRing, update: updateShockwave } = createGalaxyShockwaveRing();
    treeGroup.add(shockwaveRing);

    const goldenGarland = createGoldenRibbonGarland();
    treeGroup.add(goldenGarland);

    const { group: ornamentsGroup, update: updateOrnaments } = createRichOrnaments();
    treeGroup.add(ornamentsGroup);

    const { group: starGroup, innerStar, halo: starHalo } = createStarTopper(starburstTex);
    starGroup.position.set(0, 5.42, 0);
    treeGroup.add(starGroup);

    // Subtle warm amber interior aura nestled behind the pine foliage
    const treeAuraMat = new THREE.SpriteMaterial({
      map: warmGlowTex,
      color: new THREE.Color('#ffbe5e'),
      transparent: true,
      opacity: 0.07,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const treeAura = new THREE.Sprite(treeAuraMat);
    treeAura.position.set(0, 0.0, 0);
    treeAura.scale.set(8.6, 10.6, 1);
    treeGroup.add(treeAura);

    // Generous drifting large winter snowflakes
    const { points: snowPoints, uniforms: snowUniforms } = createSnowfallSystem(
      isSoftwareGl ? 1200 : 2500,
      snowTex
    );
    scene.add(snowPoints);

    // Floating 3D morphing particle text overlay anchored at the heart of the tree
    const {
      group: particleTextGroup,
      uniforms: particleTextUniforms,
      update: updateParticleText,
    } = createParticleTextSystem(isSoftwareGl, warmGlowTex);
    particleTextGroup.position.set(0, 0.45, 0);
    scene.add(particleTextGroup);

    // Hanging Polaroid frames around the tree & orbiting constellation in galaxy mode
    const polaroidGroup = new THREE.Group();
    treeGroup.add(polaroidGroup);

    const polaroidNodes: PolaroidNode[] = [];
    const polaroidPlaneGeo = new THREE.PlaneGeometry(1.14, 1.38);
    const polaroidBackGeo = new THREE.BoxGeometry(1.16, 1.4, 0.028);
    const polaroidHaloGeo = new THREE.PlaneGeometry(1.88, 2.18);
    const clipGeo = new THREE.BoxGeometry(0.11, 0.24, 0.068);
    const hookRingGeo = new THREE.TorusGeometry(0.055, 0.011, 8, 16);
    const stringGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.52, 6);
    const hookBeadGeo = new THREE.SphereGeometry(0.052, 10, 8);
    const goldMetalMat = new THREE.MeshStandardMaterial({
      color: '#e6c67c',
      emissive: '#6e4912',
      emissiveIntensity: 0.22,
      metalness: 0.72,
      roughness: 0.28,
    });
    const cordMat = new THREE.MeshStandardMaterial({
      color: '#d4b26a',
      roughness: 0.55,
      metalness: 0.35,
    });
    const backCardMat = new THREE.MeshStandardMaterial({
      color: '#8f99a8',
      roughness: 0.88,
      metalness: 0.0,
    });

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const layoutPolaroids = () => {
      const count = polaroidNodes.length;
      if (count === 0) return;

      // Exact pine silhouette constants matching createParticleTreeSystem
      const baseY = -4.05;
      const treeHeight = 9.2;
      const baseRadius = 3.95;
      const tierCount = 9;

      polaroidNodes.forEach((node, idx) => {
        const t = count === 1 ? 0.5 : idx / Math.max(1, count - 1);
        const hNorm = 0.14 + t * 0.62;
        const y = baseY + hNorm * treeHeight;
        const tierWave = Math.sin(hNorm * tierCount * Math.PI * 2) * 0.16 * (1 - hNorm * 0.42);
        // Seat Polaroid right on the outer pine bough tips so it physically hangs on the tree
        const coneR = baseRadius * Math.pow(1 - hNorm * 0.96, 1.03) * (1 + tierWave) + 0.18;
        const angle = idx * 2.3999632 + 0.4; // Golden angle spacing around the branches

        node.treePos.set(Math.cos(angle) * coneR, y, Math.sin(angle) * coneR);
        _dummy.position.copy(node.treePos);
        _dummy.lookAt(Math.cos(angle) * (coneR + 8), y + 0.15, Math.sin(angle) * (coneR + 8));
        // Lean slightly back along the conical tree slope like a card draped on pine needles
        _dummy.rotateX(-0.26);
        _dummy.rotateZ((idx % 2 === 0 ? 1 : -1) * (0.045 + (idx % 3) * 0.025));
        node.treeQuat.copy(_dummy.quaternion);

        const gAngle = (idx / Math.max(1, count)) * Math.PI * 2 + 0.3;
        const gRad = Math.min(8.4, Math.max(4.8, 4.0 + (idx % 3) * 1.45));
        node.galaxyPos.set(
          Math.cos(gAngle) * gRad,
          ((idx % 3) - 1) * 1.9 + Math.sin(idx * 1.9) * 0.65,
          Math.sin(gAngle) * gRad * 0.72
        );
        _dummy.position.copy(node.galaxyPos);
        _dummy.lookAt(Math.cos(gAngle) * (gRad + 8), node.galaxyPos.y, Math.sin(gAngle) * (gRad + 8));
        node.galaxyQuat.copy(_dummy.quaternion);
      });
    };

    const disposeNode = (node: PolaroidNode) => {
      polaroidGroup.remove(node.group);
      node.texture.dispose();
      node.material.dispose();
      (node.haloMesh.material as THREE.Material).dispose();
    };

    const getItemContentKey = (item: PhotoItem): string => {
      if (item.isGreetingCard && item.cardData) {
        return `card:${item.cardData.title}\u0000${item.cardData.message}\u0000${item.cardData.signature}`;
      }
      return `photo:${item.url}\u0000${item.caption}`;
    };

    const applyNodeArtwork = (node: PolaroidNode, item: PhotoItem, key: string) => {
      if (item.isGreetingCard && item.cardData) {
        const rendered = buildGreetingCardCanvas(item.cardData);
        node.texture.image = rendered;
        node.texture.needsUpdate = true;
        return;
      }

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (isDisposed || node.contentKey !== key) return;
        const rendered = buildPolaroidCanvas(img, item.caption);
        node.texture.image = rendered;
        node.texture.needsUpdate = true;
      };
      img.src = item.url;
    };

    const syncPhotos = (items: PhotoItem[]) => {
      const incomingIds = new Set(items.map((p) => p.id));

      for (let i = polaroidNodes.length - 1; i >= 0; i--) {
        if (!incomingIds.has(polaroidNodes[i].id)) {
          disposeNode(polaroidNodes[i]);
          polaroidNodes.splice(i, 1);
        }
      }

      const nodeById = new Map<string, PolaroidNode>();
      polaroidNodes.forEach((n) => nodeById.set(n.id, n));

      const orderedNodes: PolaroidNode[] = [];

      items.forEach((item, idx) => {
        const nextKey = getItemContentKey(item);
        const existing = nodeById.get(item.id);
        if (existing) {
          if (existing.contentKey !== nextKey) {
            existing.contentKey = nextKey;
            applyNodeArtwork(existing, item, nextKey);
          }
          orderedNodes.push(existing);
          return;
        }

        const initCanvas =
          item.isGreetingCard && item.cardData
            ? buildGreetingCardCanvas(item.cardData)
            : buildPolaroidCanvas(null, item.caption);
        const tex = new THREE.CanvasTexture(initCanvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAniso;

        const group = new THREE.Group();

        const frontMat = new THREE.MeshBasicMaterial({
          map: tex,
          color: _photoRestColor.clone(),
          toneMapped: true,
        });
        const frontMesh = new THREE.Mesh(polaroidPlaneGeo, frontMat);
        frontMesh.position.z = 0.016;
        frontMesh.userData.photoId = item.id;
        group.add(frontMesh);

        const backMesh = new THREE.Mesh(polaroidBackGeo, backCardMat);
        backMesh.userData.photoId = item.id;
        group.add(backMesh);

        // Realistic miniature hanging assembly (wooden-gold clothespin, brass ring, inward-angled cord & branch bead)
        const hangerGroup = new THREE.Group();
        const clipMesh = new THREE.Mesh(clipGeo, goldMetalMat);
        clipMesh.position.set(0, 0.71, 0.025);
        hangerGroup.add(clipMesh);

        const ringMesh = new THREE.Mesh(hookRingGeo, goldMetalMat);
        ringMesh.position.set(0, 0.85, 0.01);
        hangerGroup.add(ringMesh);

        const cordMesh = new THREE.Mesh(stringGeo, cordMat);
        cordMesh.position.set(0, 1.09, -0.055);
        cordMesh.rotation.x = 0.24; // angle slightly back into the pine bough above
        hangerGroup.add(cordMesh);

        const beadMesh = new THREE.Mesh(hookBeadGeo, goldMetalMat);
        beadMesh.position.set(0, 1.34, -0.115);
        hangerGroup.add(beadMesh);

        group.add(hangerGroup);

        // Soft warm golden glow only revealed when floating in galaxy mode or zoomed
        const haloMat = new THREE.MeshBasicMaterial({
          map: warmGlowTex,
          color: new THREE.Color('#ffd88a'),
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const haloMesh = new THREE.Mesh(polaroidHaloGeo, haloMat);
        haloMesh.position.z = -0.04;
        group.add(haloMesh);

        const node: PolaroidNode = {
          id: item.id,
          contentKey: nextKey,
          group,
          hangerGroup,
          hitMesh: frontMesh,
          texture: tex,
          material: frontMat,
          haloMesh,
          treePos: new THREE.Vector3(),
          treeQuat: new THREE.Quaternion(),
          galaxyPos: new THREE.Vector3(),
          galaxyQuat: new THREE.Quaternion(),
          baseScale: 0.72,
          phase: idx * 1.13 + Math.random() * 2.0,
        };

        if (!item.isGreetingCard) {
          applyNodeArtwork(node, item, nextKey);
        }

        polaroidGroup.add(group);
        orderedNodes.push(node);
      });

      polaroidNodes.length = 0;
      polaroidNodes.push(...orderedNodes);

      layoutPolaroids();
      polaroidNodes.forEach((n) => {
        if (n.group.position.lengthSq() === 0) {
          n.group.position.copy(n.treePos);
          n.group.quaternion.copy(n.treeQuat);
        }
      });
    };

    syncPhotosRef.current = syncPhotos;
    syncPhotos(photos);

    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      _raycaster.setFromCamera(_pointer, camera);
      const targets = polaroidNodes.map((n) => n.hitMesh);
      const hits = _raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.photoId as string;
        onSelectRef.current(selectedIdRef.current === hitId ? null : hitId);
      } else if (selectedIdRef.current) {
        onSelectRef.current(null);
      } else if (activeTextRef.current) {
        onClearTextRef.current?.();
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.resolution.set(w, h);
      const pr = isSoftwareGl ? 1.0 : Math.min(window.devicePixelRatio || 1, 2);
      treeUniforms.uPixelRatio.value = pr;
      galaxyUniforms.uPixelRatio.value = pr;
      nebulaUniforms.uPixelRatio.value = pr;
      snowUniforms.uPixelRatio.value = pr;
      particleTextUniforms.uPixelRatio.value = pr;
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    let isDisposed = false;
    let morphCurrent = 0;
    let textMorphCurrent = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let handSpinVelocity = 0;

    function afterDraw(cb: () => void) {
      if (isDisposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (isDisposed) {
            gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 85);
      }
    }

    const tick = () => {
      if (isDisposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      elapsed += dt;

      const targetMorph = modeRef.current === 'galaxy' ? 1 : 0;
      morphCurrent = THREE.MathUtils.damp(morphCurrent, targetMorph, 2.4, dt);

      const targetTextMorph = activeTextRef.current ? 1 : 0;
      textMorphCurrent = THREE.MathUtils.damp(
        textMorphCurrent,
        targetTextMorph,
        activeTextRef.current ? 4.2 : 3.2,
        dt
      );
      const scenePresence = Math.max(0, 1 - textMorphCurrent * 1.4);

      treeUniforms.uTime.value = elapsed;
      treeUniforms.uMorph.value = morphCurrent;
      galaxyUniforms.uTime.value = elapsed;
      galaxyUniforms.uMorph.value = morphCurrent;
      nebulaUniforms.uTime.value = elapsed;
      nebulaUniforms.uMorph.value = morphCurrent;
      updateCrystalShards(morphCurrent, elapsed);
      updateShockwave(morphCurrent, elapsed);
      snowUniforms.uTime.value = elapsed;
      (skyDome.material as THREE.ShaderMaterial).uniforms.uTime.value = elapsed;
      updateAurora(elapsed);
      updateMeteors(dt);

      if (bloomPass) {
        const baseBloom = THREE.MathUtils.lerp(0.18, 0.28, morphCurrent);
        bloomPass.strength = THREE.MathUtils.lerp(baseBloom, 0.26, textMorphCurrent);
      }

      const g = gestureRef.current;
      const hasZoomedPhoto = selectedIdRef.current !== null;
      if (g.hasHand && Math.abs(g.handX) > 0.14) {
        const targetSpin = g.handX * 1.65;
        handSpinVelocity = THREE.MathUtils.damp(handSpinVelocity, targetSpin, 5.0, dt);
      } else {
        const idleSpin = hasZoomedPhoto ? 0.03 : morphCurrent > 0.5 ? 0.13 : 0.14;
        handSpinVelocity = THREE.MathUtils.damp(handSpinVelocity, idleSpin, 2.2, dt);
      }
      treeGroup.rotation.y += handSpinVelocity * dt;

      // Smoothly shrink & dissolve the entire hero tree/galaxy while morphing into 小 / 泽 / 宝
      treeGroup.visible = scenePresence > 0.02;
      treeGroup.scale.setScalar(THREE.MathUtils.lerp(0.55, 1.0, Math.pow(scenePresence, 0.65)));

      const treePresence = Math.max(0, 1 - morphCurrent * 1.45) * scenePresence;
      updateAlpinePool(Math.max(treePresence, textMorphCurrent * 0.35), elapsed);
      underTreeGlow.intensity = 1.45 * treePresence;

      // Gracefully fade and shrink the solid ribbon garland during firework explosion or text morph
      goldenGarland.visible = treePresence > 0.02;
      goldenGarland.scale.setScalar(THREE.MathUtils.lerp(0.75, 1.0, treePresence));
      goldenGarland.children.forEach((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
          child.material.opacity = treePresence * 0.78;
        }
      });

      // Rotate & breathe golden 5-point star topper
      starGroup.rotation.y = elapsed * 0.52;
      innerStar.rotation.x = elapsed * 0.8;
      innerStar.rotation.y = -elapsed * 0.65;
      const starPulse = 1 + Math.sin(elapsed * 2.5) * 0.07;
      const starY = THREE.MathUtils.lerp(5.42, 0.7, morphCurrent);
      starGroup.position.y = starY + Math.sin(elapsed * 1.5) * 0.04;
      starGroup.scale.setScalar(THREE.MathUtils.lerp(1.0, 0.55, morphCurrent) * scenePresence);
      starHalo.scale.set(
        THREE.MathUtils.lerp(2.9, 3.2, morphCurrent) * starPulse * scenePresence,
        THREE.MathUtils.lerp(2.9, 3.2, morphCurrent) * starPulse * scenePresence,
        1
      );
      topperGlowLight.position.y = starY;
      topperGlowLight.intensity = (1.15 + Math.sin(elapsed * 2.4) * 0.16) * scenePresence;

      updateOrnaments(morphCurrent, elapsed);

      treeAuraMat.opacity = THREE.MathUtils.lerp(0.07, 0.04, morphCurrent) * scenePresence;

      // Update floating Polaroid cards
      treeGroup.updateMatrixWorld();
      _parentInvQuat.copy(treeGroup.quaternion).invert();
      camera.getWorldDirection(_camDir);
      const focusDist = Math.min(5.2, Math.max(4.1, camera.position.distanceTo(controls.target) * 0.33));
      _targetWorldPos.copy(camera.position).addScaledVector(_camDir, focusDist);
      _targetLocalPos.copy(_targetWorldPos);
      treeGroup.worldToLocal(_targetLocalPos);

      for (let i = 0; i < polaroidNodes.length; i++) {
        const node = polaroidNodes[i];
        const isSelected = node.id === selectedIdRef.current;

        if (isSelected) {
          node.hangerGroup.visible = false;
          node.group.position.x = THREE.MathUtils.damp(node.group.position.x, _targetLocalPos.x, 6.5, dt);
          node.group.position.y = THREE.MathUtils.damp(node.group.position.y, _targetLocalPos.y, 6.5, dt);
          node.group.position.z = THREE.MathUtils.damp(node.group.position.z, _targetLocalPos.z, 6.5, dt);

          _targetQuat.copy(_parentInvQuat).multiply(camera.quaternion);
          node.group.quaternion.slerp(_targetQuat, 1 - Math.exp(-7.5 * dt));

          const nextScale = THREE.MathUtils.damp(node.group.scale.x, 1.9, 6.5, dt);
          node.group.scale.setScalar(nextScale);

          const hm = node.haloMesh.material as THREE.MeshBasicMaterial;
          hm.opacity = THREE.MathUtils.damp(hm.opacity, 0.18, 6.0, dt);
          node.material.color.lerp(_photoFocusColor, 1 - Math.exp(-5.0 * dt));
          node.group.renderOrder = 10;
        } else {
          node.hangerGroup.visible = morphCurrent < 0.35;
          _vecB.lerpVectors(node.treePos, node.galaxyPos, morphCurrent);
          // Stay anchored on the pine branch in tree mode; gently bob when floating in galaxy mode
          _vecB.y += Math.sin(elapsed * 1.1 + node.phase) * 0.12 * morphCurrent;
          _vecC.copy(node.group.position);

          node.group.position.x = THREE.MathUtils.damp(_vecC.x, _vecB.x, 4.2, dt);
          node.group.position.y = THREE.MathUtils.damp(_vecC.y, _vecB.y, 4.2, dt);
          node.group.position.z = THREE.MathUtils.damp(_vecC.z, _vecB.z, 4.2, dt);

          _targetQuat.slerpQuaternions(node.treeQuat, node.galaxyQuat, morphCurrent);
          // Subtle pendulum breeze sway while hanging on the tree
          const sway = Math.sin(elapsed * 1.35 + node.phase) * 0.04 * (1 - morphCurrent);
          _swayQuat.setFromAxisAngle(_zAxis, sway);
          _targetQuat.multiply(_swayQuat);
          node.group.quaternion.slerp(_targetQuat, 1 - Math.exp(-4.8 * dt));

          const restScale =
            THREE.MathUtils.lerp(node.baseScale, 0.9, morphCurrent) * (selectedIdRef.current ? 0.8 : 1.0);
          const nextScale = THREE.MathUtils.damp(node.group.scale.x, restScale, 4.5, dt);
          node.group.scale.setScalar(nextScale);

          const hm = node.haloMesh.material as THREE.MeshBasicMaterial;
          const restHalo = THREE.MathUtils.lerp(0.0, 0.14, morphCurrent);
          hm.opacity = THREE.MathUtils.damp(hm.opacity, restHalo, 4.0, dt);
          node.material.color.lerp(_photoRestColor, 1 - Math.exp(-4.0 * dt));
          node.group.renderOrder = 2;
        }
      }

      // Keep particle calligraphy upright at the tree's heart facing the camera yaw so tree -> text aligns 1:1
      particleTextGroup.position.set(0, 0.45, 0);
      particleTextGroup.lookAt(camera.position.x, 0.45, camera.position.z);
      updateParticleText(activeTextRef.current, modeRef.current, elapsed, dt);

      controls.update();

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      tick();
    } else {
      renderer.compile(scene, camera);
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      polaroidNodes.forEach(disposeNode);
      controls.dispose();
      haloTex.dispose();
      warmGlowTex.dispose();
      starburstTex.dispose();
      snowTex.dispose();
      envTexture.dispose();
      composer?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />;
}
