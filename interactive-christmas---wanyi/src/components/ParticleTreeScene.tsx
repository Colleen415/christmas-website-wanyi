import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Home,
  Music,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ENVELOPE_PLACEMENT, TREE_PHOTOS } from '../data/treeMemories';
import { LetterModal, PhotoLightboxModal } from './TreeMemoryModals';

interface ParticleTreeSceneProps {
  hasFormedBefore: boolean;
  holdFormation?: boolean;
  isMusicPlaying: boolean;
  isMusicMuted: boolean;
  onToggleMusicPlay: () => void;
  onToggleMusicMute: () => void;
  onReturnToSnowGlobe: () => void;
  onReturnToLivingRoom: () => void;
}

const TREE_HEIGHT = 6.3;
const TREE_BASE_Y = -3.55;
const TREE_BASE_RADIUS = 2.58;

export function ParticleTreeScene({
  hasFormedBefore,
  holdFormation = false,
  isMusicPlaying,
  isMusicMuted,
  onToggleMusicPlay,
  onToggleMusicMute,
  onReturnToSnowGlobe,
  onReturnToLivingRoom,
}: ParticleTreeSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [titleVisible, setTitleVisible] = useState(hasFormedBefore);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [isLetterOpen, setIsLetterOpen] = useState(false);

  const pulseTriggerRef = useRef(0);
  const formationTriggerRef = useRef<{ reset: boolean }>({ reset: false });
  const initialFormedRef = useRef(hasFormedBefore);
  const holdFormationRef = useRef(holdFormation);
  const isModalOpenRef = useRef(false);

  useEffect(() => {
    holdFormationRef.current = holdFormation;
  }, [holdFormation]);

  useEffect(() => {
    isModalOpenRef.current = selectedPhotoIndex !== null || isLetterOpen;
  }, [selectedPhotoIndex, isLetterOpen]);

  const handleTriggerSparkleWave = useCallback(() => {
    pulseTriggerRef.current = 1;
  }, []);

  const handleReplayFormation = useCallback(() => {
    setTitleVisible(false);
    formationTriggerRef.current.reset = true;
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    renderer.domElement.className = 'block h-full w-full touch-none';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040c17');
    scene.fog = new THREE.FogExp2('#040c17', 0.036);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(45, width / Math.max(1, height), 0.1, 90);
    camera.position.set(0, 0.65, 12.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.minDistance = 5.8;
    controls.maxDistance = 19.0;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.maxPolarAngle = Math.PI * 0.55;
    controls.autoRotate = !prefersReducedMotion;
    controls.autoRotateSpeed = 0.38;
    controls.target.set(0, 0.05, 0);

    // Lighting rig matching the icy-blue & pearl-ivory holiday aesthetic
    const hemiLight = new THREE.HemisphereLight('#d6f2ff', '#071422', 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff5ea', 1.65);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#55bdff', 1.25);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const starLight = new THREE.PointLight('#d8f2ff', 2.4, 15, 1.7);
    starLight.position.set(0, TREE_BASE_Y + TREE_HEIGHT + 0.55, 0);
    scene.add(starLight);

    // -----------------------------------------------------------------
    // 1. CONCENTRIC LUMINOUS PEDESTAL RINGS ON THE SNOW FLOOR
    // -----------------------------------------------------------------
    const floorUniforms = {
      uTime: { value: 0 },
      uFormation: { value: initialFormedRef.current || prefersReducedMotion ? 1.0 : 0.0 },
      uWaveStrength: { value: 0.0 },
    };

    const floorGeometry = new THREE.PlaneGeometry(9.6, 9.6);
    const floorMaterial = new THREE.ShaderMaterial({
      uniforms: floorUniforms,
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
        uniform float uTime;
        uniform float uFormation;
        uniform float uWaveStrength;
        varying vec2 vUv;

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float d = length(p);
          if (d > 1.0) discard;

          float intro = smoothstep(0.0, 0.25, uFormation);
          float pulse = 0.85 + 0.15 * sin(uTime * 1.8 - d * 10.0);

          // Concentric icy-blue luminous rings like the reference design
          float ring1 = exp(-pow((d - 0.26) * 24.0, 2.0)) * 0.55;
          float ring2 = exp(-pow((d - 0.48) * 22.0, 2.0)) * 0.42;
          float ring3 = exp(-pow((d - 0.72) * 20.0, 2.0)) * 0.34;
          float innerMist = pow(max(0.0, 1.0 - d), 2.4) * 0.35;

          float intensity = (ring1 + ring2 + ring3 + innerMist) * intro * pulse * (1.0 + uWaveStrength * 0.45);
          vec3 col = mix(vec3(0.28, 0.68, 0.96), vec3(0.84, 0.96, 1.0), ring1 + innerMist * 0.5);
          gl_FragColor = vec4(col, intensity);
        }
      `,
    });
    const floorMesh = new THREE.Mesh(floorGeometry, floorMaterial);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = TREE_BASE_Y - 0.08;
    scene.add(floorMesh);

    // -----------------------------------------------------------------
    // 2. LUSH TIERED ICY-BLUE & SILVER PARTICLE TREE (TRANSLUCENT BODY)
    // -----------------------------------------------------------------
    const boughCount = 11900;
    const sparkleCount = 700;
    const groundFrostCount = 1100;
    const totalTreePts = boughCount + sparkleCount + groundFrostCount;

    const positions = new Float32Array(totalTreePts * 3);
    const colors = new Float32Array(totalTreePts * 3);
    const sizes = new Float32Array(totalTreePts);
    const heightsNorm = new Float32Array(totalTreePts);
    const phases = new Float32Array(totalTreePts);
    const isStarGlint = new Float32Array(totalTreePts);

    const cIce = new THREE.Color('#8ad8ff');
    const cSilver = new THREE.Color('#edf8ff');
    const cDeepFrost = new THREE.Color('#3b88b8');
    const cChampagne = new THREE.Color('#f7efe0');
    const tmpColor = new THREE.Color();

    let ptr = 0;
    const tiers = 8.0;

    // Tiered pine boughs: lighter upper crown, fuller & translucent mid/lower tree body
    for (let i = 0; i < boughCount; i++) {
      const h = Math.pow(Math.random(), 1.35);
      const tierProgress = (h * tiers) % 1.0;
      const tierFlare = 1.0 + 0.17 * (1.0 - tierProgress); // stepped bough skirt
      const coneR = TREE_BASE_RADIUS * (1.0 - h * 0.96) * tierFlare;

      // Keep center open and translucent while filling out the boughs
      const radialMix = 0.42 + 0.58 * Math.pow(Math.random(), 0.44);
      const r = Math.max(0.03, coneR * radialMix);
      const angle = Math.random() * Math.PI * 2;

      positions[ptr * 3] = Math.cos(angle) * r;
      positions[ptr * 3 + 1] = TREE_BASE_Y + h * TREE_HEIGHT + (Math.random() - 0.5) * 0.15;
      positions[ptr * 3 + 2] = Math.sin(angle) * r;

      const roll = Math.random();
      if (roll < 0.39) tmpColor.copy(cSilver);
      else if (roll < 0.75) tmpColor.copy(cIce);
      else if (roll < 0.93) tmpColor.copy(cDeepFrost);
      else tmpColor.copy(cChampagne);

      colors[ptr * 3] = tmpColor.r;
      colors[ptr * 3 + 1] = tmpColor.g;
      colors[ptr * 3 + 2] = tmpColor.b;

      sizes[ptr] = 0.06 + Math.random() * 0.1;
      heightsNorm[ptr] = h;
      phases[ptr] = Math.random() * Math.PI * 2;
      isStarGlint[ptr] = 0.0;
      ptr++;
    }

    // Bright 4-point diamond starburst glints nestled on the outer boughs
    for (let i = 0; i < sparkleCount; i++) {
      const h = Math.pow(Math.random(), 1.25);
      const tierProgress = (h * tiers) % 1.0;
      const tierFlare = 1.0 + 0.17 * (1.0 - tierProgress);
      const r = TREE_BASE_RADIUS * (1.0 - h * 0.96) * tierFlare * (0.86 + Math.random() * 0.17);
      const angle = Math.random() * Math.PI * 2;

      positions[ptr * 3] = Math.cos(angle) * r;
      positions[ptr * 3 + 1] = TREE_BASE_Y + h * TREE_HEIGHT;
      positions[ptr * 3 + 2] = Math.sin(angle) * r;

      tmpColor.copy(i % 4 === 0 ? cChampagne : cSilver);
      colors[ptr * 3] = tmpColor.r;
      colors[ptr * 3 + 1] = tmpColor.g;
      colors[ptr * 3 + 2] = tmpColor.b;

      sizes[ptr] = 0.18 + Math.random() * 0.22;
      heightsNorm[ptr] = h;
      phases[ptr] = Math.random() * Math.PI * 2;
      isStarGlint[ptr] = 1.0;
      ptr++;
    }

    // Sparkling frost skirt & concentric dust around the snow pedestal
    for (let i = 0; i < groundFrostCount; i++) {
      const r = 0.25 + Math.pow(Math.random(), 0.72) * 4.35;
      const angle = Math.random() * Math.PI * 2;

      positions[ptr * 3] = Math.cos(angle) * r;
      positions[ptr * 3 + 1] = TREE_BASE_Y - 0.04 + (Math.random() - 0.5) * 0.14;
      positions[ptr * 3 + 2] = Math.sin(angle) * r;

      tmpColor.copy(cIce).lerp(cSilver, Math.random() * 0.65);
      colors[ptr * 3] = tmpColor.r;
      colors[ptr * 3 + 1] = tmpColor.g;
      colors[ptr * 3 + 2] = tmpColor.b;

      sizes[ptr] = 0.055 + Math.random() * 0.095;
      heightsNorm[ptr] = 0.03;
      phases[ptr] = Math.random() * Math.PI * 2;
      isStarGlint[ptr] = i % 18 === 0 ? 1.0 : 0.0;
      ptr++;
    }

    const treeGeometry = new THREE.BufferGeometry();
    treeGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    treeGeometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    treeGeometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    treeGeometry.setAttribute('aHeight', new THREE.BufferAttribute(heightsNorm, 1));
    treeGeometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    treeGeometry.setAttribute('aStarGlint', new THREE.BufferAttribute(isStarGlint, 1));

    const treeUniforms = {
      uTime: { value: 0 },
      uFormation: { value: initialFormedRef.current || prefersReducedMotion ? 1.0 : 0.0 },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uWavePos: { value: -0.2 },
      uWaveStrength: { value: 0.0 },
    };

    const treeMaterial = new THREE.ShaderMaterial({
      uniforms: treeUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aHeight;
        attribute float aPhase;
        attribute float aStarGlint;

        uniform float uTime;
        uniform float uFormation;
        uniform float uPixelRatio;
        uniform float uWavePos;
        uniform float uWaveStrength;

        varying vec3 vColor;
        varying float vAlpha;
        varying float vStar;

        void main() {
          // Dreamy bottom-to-top spiral bloom: particles appear early in a swirling vortex, then lock into branches
          float formationWave = uFormation * 1.26 - 0.04;
          float vis = smoothstep(aHeight - 0.24, aHeight - 0.02, formationWave);
          float settle = smoothstep(aHeight - 0.05, aHeight + 0.15, formationWave);

          // Extra glowing crest right at the ascending formation front
          float crest = exp(-pow((aHeight - (formationWave - 0.02)) * 9.5, 2.0)) * (1.0 - smoothstep(0.92, 1.0, uFormation));

          vec3 pos = position;
          float swirl = (1.0 - settle) * 5.6;
          float cs = cos(swirl);
          float sn = sin(swirl);
          pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;
          pos.xz *= 1.0 + (1.0 - settle) * 0.46;
          pos.y -= (1.0 - settle) * 1.1;

          float twinkle = 0.5 + 0.5 * sin(uTime * (aStarGlint > 0.5 ? 3.8 : 2.3) + aPhase);
          pos.y += sin(uTime * 1.1 + aPhase) * 0.02 * settle;

          // Gentle upward aurora shimmer + interactive wave
          float aurora = 0.5 + 0.5 * sin(aHeight * 7.0 - uTime * 1.6);
          float distToWave = abs(aHeight - uWavePos);
          float wave = exp(-distToWave * distToWave * 60.0) * uWaveStrength;

          vColor = mix(aColor, vec3(0.95, 0.99, 1.0), clamp(crest * 0.9 + wave * 0.8 + aurora * 0.15, 0.0, 1.0));
          vAlpha = vis * (0.45 + 0.55 * twinkle + crest * 0.85 + wave * 0.7);
          vStar = aStarGlint;

          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          float scalePulse = 1.0 + crest * 0.65 + wave * 1.05;
          gl_PointSize = aSize * scalePulse * uPixelRatio * (340.0 / max(1.0, -mvPosition.z));
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        varying float vStar;

        void main() {
          if (vAlpha <= 0.01) discard;
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv) * 2.0;
          if (d > 1.0) discard;

          float alpha = 0.0;
          if (vStar > 0.5) {
            // Crisp 4-pointed diamond starburst glint
            float ax = abs(uv.x) * 2.0;
            float ay = abs(uv.y) * 2.0;
            float crossH = exp(-ay * 14.0) * max(0.0, 1.0 - ax);
            float crossV = exp(-ax * 14.0) * max(0.0, 1.0 - ay);
            float core = exp(-d * d * 8.0);
            alpha = clamp(core + (crossH + crossV) * 0.9, 0.0, 1.0) * vAlpha;
          } else {
            float core = exp(-d * d * 4.8);
            float halo = pow(max(0.0, 1.0 - d), 2.2) * 0.55;
            alpha = (core + halo) * vAlpha;
          }

          gl_FragColor = vec4(vColor, alpha);
        }
      `,
    });

    const treeAssembly = new THREE.Group();
    scene.add(treeAssembly);

    const treePoints = new THREE.Points(treeGeometry, treeMaterial);
    treeAssembly.add(treePoints);

    // -----------------------------------------------------------------
    // 3. LUMINOUS SILVER-WHITE SPIRAL LIGHT RIBBON (TubeGeometry)
    // -----------------------------------------------------------------
    const ribbonPoints: THREE.Vector3[] = [];
    const ribbonTurns = 4.6;
    const ribbonSteps = 180;
    for (let i = 0; i <= ribbonSteps; i++) {
      const h = i / ribbonSteps;
      const angle = h * ribbonTurns * Math.PI * 2;
      const tierProgress = (h * tiers) % 1.0;
      const tierFlare = 1.0 + 0.14 * (1.0 - tierProgress);
      const r = TREE_BASE_RADIUS * (1.0 - h * 0.95) * tierFlare * 1.02;
      ribbonPoints.push(
        new THREE.Vector3(
          Math.cos(angle) * r,
          TREE_BASE_Y + 0.15 + h * (TREE_HEIGHT - 0.35),
          Math.sin(angle) * r
        )
      );
    }
    const ribbonCurve = new THREE.CatmullRomCurve3(ribbonPoints);
    const ribbonGeometry = new THREE.TubeGeometry(ribbonCurve, 320, 0.018, 6, false);
    const ribbonUniforms = {
      uTime: { value: 0 },
      uFormation: { value: initialFormedRef.current || prefersReducedMotion ? 1.0 : 0.0 },
      uWavePos: { value: -0.2 },
      uWaveStrength: { value: 0.0 },
    };
    const ribbonMaterial = new THREE.ShaderMaterial({
      uniforms: ribbonUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 vUv;
        varying float vHeightNorm;
        void main() {
          vUv = uv;
          vHeightNorm = uv.x;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uFormation;
        uniform float uWavePos;
        uniform float uWaveStrength;
        varying vec2 vUv;
        varying float vHeightNorm;

        void main() {
          float reveal = smoothstep(vHeightNorm - 0.06, vHeightNorm + 0.01, uFormation * 1.12);
          if (reveal <= 0.01) discard;

          float flow = 0.7 + 0.3 * sin(vHeightNorm * 28.0 - uTime * 3.5);
          float headGlow = exp(-pow((vHeightNorm - (uFormation * 1.08 - 0.03)) * 18.0, 2.0)) * (1.0 - smoothstep(0.93, 1.0, uFormation));
          float wave = exp(-pow((vHeightNorm - uWavePos) * 10.0, 2.0)) * uWaveStrength;

          vec3 col = mix(vec3(0.75, 0.92, 1.0), vec3(1.0, 0.98, 0.95), clamp(flow * 0.5 + headGlow + wave, 0.0, 1.0));
          float alpha = reveal * (0.48 + 0.35 * flow + headGlow * 0.8 + wave * 0.65);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const ribbonMesh = new THREE.Mesh(ribbonGeometry, ribbonMaterial);
    treeAssembly.add(ribbonMesh);

    // -----------------------------------------------------------------
    // 4. PEARL-IVORY & METALLIC ICY-BLUE SPHERICAL BAUBLES (InstancedMesh)
    // -----------------------------------------------------------------
    const baubleGeo = new THREE.SphereGeometry(0.145, 22, 18);

    const pearlMat = new THREE.MeshPhysicalMaterial({
      color: '#f5ede0',
      emissive: '#3d3326',
      emissiveIntensity: 0.4,
      metalness: 0.22,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });

    const blueBaubleMat = new THREE.MeshPhysicalMaterial({
      color: '#5ec2f5',
      emissive: '#104970',
      emissiveIntensity: 0.48,
      metalness: 0.45,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });

    const pearlCount = 20;
    const blueCount = 20;
    const pearlMesh = new THREE.InstancedMesh(baubleGeo, pearlMat, pearlCount);
    const blueMesh = new THREE.InstancedMesh(baubleGeo, blueBaubleMat, blueCount);

    interface BaubleMeta {
      pos: THREE.Vector3;
      h: number;
      baseScale: number;
    }
    const pearlMetas: BaubleMeta[] = [];
    const blueMetas: BaubleMeta[] = [];
    const dummy = new THREE.Object3D();

    const totalBaubles = pearlCount + blueCount;
    for (let i = 0; i < totalBaubles; i++) {
      const h = 0.08 + (i / totalBaubles) * 0.85;
      const angle = i * 2.39996 + 0.4; // golden-angle distribution for natural coverage
      const tierProgress = (h * tiers) % 1.0;
      const tierFlare = 1.0 + 0.14 * (1.0 - tierProgress);
      const r = TREE_BASE_RADIUS * (1.0 - h * 0.95) * tierFlare * 0.93;
      const pos = new THREE.Vector3(
        Math.cos(angle) * r,
        TREE_BASE_Y + h * TREE_HEIGHT,
        Math.sin(angle) * r
      );
      const baseScale = 0.72 + (i % 4) * 0.16;

      if (i % 2 === 0 && pearlMetas.length < pearlCount) {
        pearlMetas.push({ pos, h, baseScale });
      } else if (blueMetas.length < blueCount) {
        blueMetas.push({ pos, h, baseScale });
      } else {
        pearlMetas.push({ pos, h, baseScale });
      }
    }

    const applyBaubles = (mesh: THREE.InstancedMesh, metas: BaubleMeta[], formVal: number) => {
      for (let i = 0; i < metas.length; i++) {
        const m = metas[i];
        const raw = THREE.MathUtils.clamp((formVal * 1.2 - m.h) / 0.14, 0, 1);
        // Gentle elastic pop-in during dreamy formation
        const c1 = 1.70158;
        const c3 = c1 + 1;
        const spring = raw === 0 || raw === 1 ? raw : 1 + c3 * Math.pow(raw - 1, 3) + c1 * Math.pow(raw - 1, 2);
        dummy.position.copy(m.pos);
        dummy.scale.setScalar(Math.max(0.001, m.baseScale * spring));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    const initForm = initialFormedRef.current || prefersReducedMotion ? 1 : 0;
    applyBaubles(pearlMesh, pearlMetas, initForm);
    applyBaubles(blueMesh, blueMetas, initForm);
    pearlMesh.computeBoundingSphere();
    blueMesh.computeBoundingSphere();
    treeAssembly.add(pearlMesh);
    treeAssembly.add(blueMesh);

    // -----------------------------------------------------------------
    // 5. SINGLE-LAYER 5-POINTED CRYSTAL STAR TOPPER + GEM & HALO
    // -----------------------------------------------------------------
    const starGroup = new THREE.Group();
    starGroup.position.set(0, TREE_BASE_Y + TREE_HEIGHT + 0.34, 0);

    const starMatPrimary = new THREE.MeshPhysicalMaterial({
      color: '#f2f9ff',
      emissive: '#a6e0ff',
      emissiveIntensity: 1.45,
      metalness: 0.35,
      roughness: 0.08,
      clearcoat: 1.0,
    });
    const starMatWarmCore = new THREE.MeshStandardMaterial({
      color: '#fff9ee',
      emissive: '#dff4ff',
      emissiveIntensity: 1.9,
      metalness: 0.5,
      roughness: 0.1,
    });

    const createFivePointStarShape = (outerR: number, innerR: number) => {
      const shape = new THREE.Shape();
      const total = 10;
      for (let i = 0; i < total; i++) {
        const angle = (i * Math.PI) / 5 + Math.PI / 2;
        const r = i % 2 === 0 ? outerR : innerR;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      shape.closePath();
      return shape;
    };

    const starShape = createFivePointStarShape(0.45, 0.176);
    const starExtrude = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.036,
      bevelSize: 0.022,
      bevelSegments: 3,
    });
    starExtrude.center();
    const starBody = new THREE.Mesh(starExtrude, starMatPrimary);
    starGroup.add(starBody);

    const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), starMatWarmCore);
    starGroup.add(starCore);

    // Soft glowing radial 5-pointed star halo behind the crystal topper
    const haloGeo = new THREE.PlaneGeometry(1.7, 1.7);
    const haloMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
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
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float d = length(p);
          if (d > 1.0) discard;
          float pulse = 0.88 + 0.12 * sin(uTime * 2.5);
          float angle = atan(p.y, p.x);
          float rays5 = pow(max(0.0, cos((angle - 1.5708) * 5.0)), 6.0) * max(0.0, 1.0 - d) * 0.5;
          float glow = exp(-d * d * 6.0) * 0.62;
          float alpha = (glow + rays5) * pulse;
          gl_FragColor = vec4(0.88, 0.96, 1.0, alpha);
        }
      `,
    });
    const starHalo = new THREE.Mesh(haloGeo, haloMat);
    starGroup.add(starHalo);

    starGroup.scale.setScalar(initForm > 0.8 ? 1 : 0.001);
    scene.add(starGroup);

    // -----------------------------------------------------------------
    // 6. INCREASED 3D WINTER SNOWFALL (+30% -> 2,418 flakes + bokeh)
    // -----------------------------------------------------------------
    const snowCount = 2418;
    const snowPos = new Float32Array(snowCount * 3);
    const snowPhase = new Float32Array(snowCount);
    const snowSize = new Float32Array(snowCount);
    const snowSpeed = new Float32Array(snowCount);

    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 26;
      snowPos[i * 3 + 1] = -4.6 + Math.random() * 15;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 26;
      snowPhase[i] = Math.random() * Math.PI * 2;
      // Mix crisp flakes with soft dreamy winter bokeh flakes
      snowSize[i] = i % 9 === 0 ? 0.16 + Math.random() * 0.16 : 0.055 + Math.random() * 0.095;
      snowSpeed[i] = 0.45 + Math.random() * 0.55;
    }

    const snowGeometry = new THREE.BufferGeometry();
    snowGeometry.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    snowGeometry.setAttribute('aPhase', new THREE.BufferAttribute(snowPhase, 1));
    snowGeometry.setAttribute('aSize', new THREE.BufferAttribute(snowSize, 1));
    snowGeometry.setAttribute('aSpeed', new THREE.BufferAttribute(snowSpeed, 1));

    const snowUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: renderer.getPixelRatio() },
    };

    const snowMaterial = new THREE.ShaderMaterial({
      uniforms: snowUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aPhase;
        attribute float aSize;
        attribute float aSpeed;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;

        void main() {
          vec3 pos = position;
          float fall = mod(pos.y - uTime * aSpeed + 4.6, 15.0) - 4.6;
          pos.y = fall;
          pos.x += sin(uTime * 0.5 + aPhase) * 0.45;
          pos.z += cos(uTime * 0.42 + aPhase) * 0.45;

          float twinkle = 0.72 + 0.28 * sin(uTime * 2.8 + aPhase);
          vAlpha = smoothstep(-4.6, -3.5, pos.y) * (1.0 - smoothstep(8.0, 10.2, pos.y)) * 0.72 * twinkle;
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = aSize * uPixelRatio * (320.0 / max(1.0, -mvPosition.z));
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv) * 2.0;
          if (d > 1.0) discard;
          float a = pow(1.0 - d, 1.75) * vAlpha;
          gl_FragColor = vec4(0.90, 0.97, 1.0, a);
        }
      `,
    });

    const snowPoints = new THREE.Points(snowGeometry, snowMaterial);
    scene.add(snowPoints);

    // -----------------------------------------------------------------
    // 6B. HANGING POLAROID MEMORIES & SEALED CHRISTMAS LETTER ON TREE
    // -----------------------------------------------------------------
    interface HangingOrnamentMeta {
      pivot: THREE.Group;
      swingGroup: THREE.Group;
      h: number;
      phase: number;
      baseTilt: number;
    }
    const hangingOrnaments: HangingOrnamentMeta[] = [];
    const interactiveHitMeshes: THREE.Mesh[] = [];
    const memoryDisposables: Array<{ dispose: () => void }> = [];

    const polaroidW = 0.44;
    const polaroidH = 0.54;
    const polaroidDepth = 0.016;

    const polaroidBodyGeo = new THREE.BoxGeometry(polaroidW, polaroidH, polaroidDepth);
    const polaroidPhotoGeo = new THREE.PlaneGeometry(0.365, 0.385);
    const polaroidHitGeo = new THREE.BoxGeometry(polaroidW * 1.28, polaroidH * 1.28, 0.12);
    const threadGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.14, 6);

    const polaroidPaperMat = new THREE.MeshStandardMaterial({
      color: '#f8f5ef',
      emissive: '#1e2836',
      emissiveIntensity: 0.45,
      roughness: 0.68,
      metalness: 0.04,
    });
    const threadMat = new THREE.MeshStandardMaterial({
      color: '#dceeff',
      emissive: '#76b5db',
      emissiveIntensity: 0.55,
      metalness: 0.5,
      roughness: 0.25,
    });
    const hitInvisibleMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    memoryDisposables.push(
      polaroidBodyGeo,
      polaroidPhotoGeo,
      polaroidHitGeo,
      threadGeo,
      polaroidPaperMat,
      threadMat,
      hitInvisibleMat
    );

    const createCoverPhotoTexture = (url: string) => {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 340;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const grad = ctx.createLinearGradient(0, 0, 320, 340);
        grad.addColorStop(0, '#c8dff0');
        grad.addColorStop(1, '#e8eff5');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 320, 340);
      }

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = isSoftwareGl ? 1 : 4;

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!ctx || disposed) return;
        const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const targetAspect = canvas.width / canvas.height;
        let sx = 0;
        let sy = 0;
        let sw = img.naturalWidth;
        let sh = img.naturalHeight;
        if (imgAspect > targetAspect) {
          sw = img.naturalHeight * targetAspect;
          sx = (img.naturalWidth - sw) * 0.5;
        } else {
          sh = img.naturalWidth / targetAspect;
          sy = (img.naturalHeight - sh) * 0.5;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        texture.needsUpdate = true;
      };
      img.src = url;
      return texture;
    };

    const computeTreeSurfacePos = (h: number, angle: number, radiusMul = 1.07) => {
      const tierProgress = (h * tiers) % 1.0;
      const tierFlare = 1.0 + 0.17 * (1.0 - tierProgress);
      const r = TREE_BASE_RADIUS * (1.0 - h * 0.96) * tierFlare * radiusMul;
      return new THREE.Vector3(Math.cos(angle) * r, TREE_BASE_Y + h * TREE_HEIGHT, Math.sin(angle) * r);
    };

    TREE_PHOTOS.forEach((photo, idx) => {
      const anchorPos = computeTreeSurfacePos(photo.heightNorm, photo.angleRad, 1.07);
      const pivot = new THREE.Group();
      pivot.position.copy(anchorPos);
      pivot.rotation.y = Math.atan2(anchorPos.x, anchorPos.z);

      const swingGroup = new THREE.Group();
      swingGroup.position.set(0, -0.06, 0);
      swingGroup.rotation.z = photo.tiltRad;

      const cord = new THREE.Mesh(threadGeo, threadMat);
      cord.position.set(0, -0.01, 0);
      swingGroup.add(cord);

      const frameMesh = new THREE.Mesh(polaroidBodyGeo, polaroidPaperMat);
      frameMesh.position.set(0, -0.08 - polaroidH * 0.5, 0);
      swingGroup.add(frameMesh);

      const photoTex = createCoverPhotoTexture(photo.url);
      const photoMat = new THREE.MeshStandardMaterial({
        map: photoTex,
        emissive: '#ffffff',
        emissiveMap: photoTex,
        emissiveIntensity: 0.28,
        roughness: 0.45,
        metalness: 0.02,
      });
      memoryDisposables.push(photoTex, photoMat);

      const photoPlane = new THREE.Mesh(polaroidPhotoGeo, photoMat);
      photoPlane.position.set(0, -0.08 - polaroidH * 0.5 + 0.036, polaroidDepth * 0.5 + 0.002);
      swingGroup.add(photoPlane);

      const hitBox = new THREE.Mesh(polaroidHitGeo, hitInvisibleMat);
      hitBox.position.set(0, -0.08 - polaroidH * 0.5, 0.01);
      hitBox.userData = { memoryType: 'photo', photoIndex: idx };
      swingGroup.add(hitBox);
      interactiveHitMeshes.push(hitBox);

      pivot.add(swingGroup);
      pivot.scale.setScalar(initForm > 0.8 ? 1 : 0.001);
      treeAssembly.add(pivot);

      hangingOrnaments.push({
        pivot,
        swingGroup,
        h: photo.heightNorm,
        phase: idx * 1.15 + 0.4,
        baseTilt: photo.tiltRad,
      });
    });

    // Hanging Wax-Sealed Christmas Envelope
    const envW = 0.62;
    const envH = 0.42;
    const envDepth = 0.018;

    const envCanvas = document.createElement('canvas');
    envCanvas.width = 512;
    envCanvas.height = 352;
    const envCtx = envCanvas.getContext('2d');
    if (envCtx) {
      envCtx.fillStyle = '#f8f3e9';
      envCtx.fillRect(0, 0, 512, 352);

      // Subtle paper border
      envCtx.strokeStyle = '#dfd5c3';
      envCtx.lineWidth = 4;
      envCtx.strokeRect(8, 8, 496, 336);

      // Bottom & side fold creases
      envCtx.strokeStyle = '#d3c6b0';
      envCtx.lineWidth = 3;
      envCtx.beginPath();
      envCtx.moveTo(6, 346);
      envCtx.lineTo(256, 176);
      envCtx.lineTo(506, 346);
      envCtx.stroke();

      // Top triangular envelope flap
      envCtx.fillStyle = '#fdfaf3';
      envCtx.beginPath();
      envCtx.moveTo(6, 6);
      envCtx.lineTo(256, 198);
      envCtx.lineTo(506, 6);
      envCtx.closePath();
      envCtx.fill();
      envCtx.strokeStyle = '#cbbba1';
      envCtx.lineWidth = 3;
      envCtx.stroke();
    }
    const envTexture = new THREE.CanvasTexture(envCanvas);
    envTexture.colorSpace = THREE.SRGBColorSpace;

    const envBodyGeo = new THREE.BoxGeometry(envW, envH, envDepth);
    const envFrontGeo = new THREE.PlaneGeometry(envW - 0.01, envH - 0.01);
    const envRibbonGeo = new THREE.BoxGeometry(0.026, 0.16, 0.008);
    const envSealGeo = new THREE.CylinderGeometry(0.056, 0.058, 0.014, 24);
    const envSealInnerGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.017, 20);
    const envHitGeo = new THREE.BoxGeometry(envW * 1.32, envH * 1.36, 0.14);

    const envFaceMat = new THREE.MeshStandardMaterial({
      map: envTexture,
      emissive: '#ffffff',
      emissiveMap: envTexture,
      emissiveIntensity: 0.25,
      roughness: 0.65,
      metalness: 0.03,
    });
    const crimsonMat = new THREE.MeshPhysicalMaterial({
      color: '#b62434',
      emissive: '#450910',
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.12,
      clearcoat: 0.65,
    });
    const sealGoldRimMat = new THREE.MeshStandardMaterial({
      color: '#d94552',
      emissive: '#591119',
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.25,
    });
    memoryDisposables.push(
      envTexture,
      envBodyGeo,
      envFrontGeo,
      envRibbonGeo,
      envSealGeo,
      envSealInnerGeo,
      envHitGeo,
      envFaceMat,
      crimsonMat,
      sealGoldRimMat
    );

    const envAnchor = computeTreeSurfacePos(
      ENVELOPE_PLACEMENT.heightNorm,
      ENVELOPE_PLACEMENT.angleRad,
      1.09
    );
    const envPivot = new THREE.Group();
    envPivot.position.copy(envAnchor);
    envPivot.rotation.y = Math.atan2(envAnchor.x, envAnchor.z);

    const envSwing = new THREE.Group();
    envSwing.position.set(0, -0.05, 0);
    envSwing.rotation.z = ENVELOPE_PLACEMENT.tiltRad;

    const envRibbon = new THREE.Mesh(envRibbonGeo, crimsonMat);
    envRibbon.position.set(0, -0.02, 0);
    envSwing.add(envRibbon);

    const envBody = new THREE.Mesh(envBodyGeo, polaroidPaperMat);
    envBody.position.set(0, -0.09 - envH * 0.5, 0);
    envSwing.add(envBody);

    const envFront = new THREE.Mesh(envFrontGeo, envFaceMat);
    envFront.position.set(0, -0.09 - envH * 0.5, envDepth * 0.5 + 0.002);
    envSwing.add(envFront);

    const envBack = new THREE.Mesh(envFrontGeo, envFaceMat);
    envBack.position.set(0, -0.09 - envH * 0.5, -(envDepth * 0.5 + 0.002));
    envBack.rotation.y = Math.PI;
    envSwing.add(envBack);

    const envSeal = new THREE.Mesh(envSealGeo, crimsonMat);
    envSeal.rotation.x = Math.PI / 2;
    envSeal.position.set(0, -0.09 - envH * 0.5 - 0.015, envDepth * 0.5 + 0.006);
    envSwing.add(envSeal);

    const envSealInner = new THREE.Mesh(envSealInnerGeo, sealGoldRimMat);
    envSealInner.rotation.x = Math.PI / 2;
    envSealInner.position.set(0, -0.09 - envH * 0.5 - 0.015, envDepth * 0.5 + 0.007);
    envSwing.add(envSealInner);

    const envHit = new THREE.Mesh(envHitGeo, hitInvisibleMat);
    envHit.position.set(0, -0.09 - envH * 0.5, 0.01);
    envHit.userData = { memoryType: 'letter' };
    envSwing.add(envHit);
    interactiveHitMeshes.push(envHit);

    envPivot.add(envSwing);
    envPivot.scale.setScalar(initForm > 0.8 ? 1 : 0.001);
    treeAssembly.add(envPivot);

    hangingOrnaments.push({
      pivot: envPivot,
      swingGroup: envSwing,
      h: ENVELOPE_PLACEMENT.heightNorm,
      phase: 2.75,
      baseTilt: ENVELOPE_PLACEMENT.tiltRad,
    });

    // -----------------------------------------------------------------
    // 7. INTERACTIVE RAYCAST (ORNAMENTS + TREE LIGHT WAVE)
    // -----------------------------------------------------------------
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const hitProxy = new THREE.Mesh(
      new THREE.ConeGeometry(TREE_BASE_RADIUS * 1.1, TREE_HEIGHT, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.set(0, TREE_BASE_Y + TREE_HEIGHT * 0.5, 0);
    scene.add(hitProxy);

    let pointerDownPos = { x: 0, y: 0 };
    const setNdcFromEvent = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (isModalOpenRef.current || formation < 0.7) {
        renderer.domElement.style.cursor = 'grab';
        return;
      }
      setNdcFromEvent(e);
      raycaster.setFromCamera(pointerNdc, camera);
      const ornamentHits = raycaster.intersectObjects(interactiveHitMeshes, false);
      renderer.domElement.style.cursor = ornamentHits.length > 0 ? 'pointer' : 'grab';
    };
    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 8) return;

      setNdcFromEvent(e);
      raycaster.setFromCamera(pointerNdc, camera);

      const ornamentHits = raycaster.intersectObjects(interactiveHitMeshes, false);
      if (ornamentHits.length > 0) {
        const data = ornamentHits[0].object.userData as {
          memoryType?: string;
          photoIndex?: number;
        };
        if (data.memoryType === 'photo' && typeof data.photoIndex === 'number') {
          setSelectedPhotoIndex(data.photoIndex);
          return;
        }
        if (data.memoryType === 'letter') {
          setIsLetterOpen(true);
          return;
        }
      }

      const hits = raycaster.intersectObject(hitProxy, false);
      if (hits.length > 0) {
        pulseTriggerRef.current = 1;
      }
    };
    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      const pr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(pr);
      treeUniforms.uPixelRatio.value = pr;
      snowUniforms.uPixelRatio.value = pr;
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let formation = initialFormedRef.current || prefersReducedMotion ? 1 : 0;
    let titleRevealed = initialFormedRef.current || prefersReducedMotion;
    let wavePos = -0.2;
    let waveStrength = 0;

    if (formation < 1) {
      treeAssembly.rotation.y = -Math.PI * 1.45;
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      if (formationTriggerRef.current.reset) {
        formationTriggerRef.current.reset = false;
        formation = 0;
        titleRevealed = false;
        starGroup.scale.setScalar(0.001);
      }

      if (holdFormationRef.current && formation < 0.01) {
        floorUniforms.uFormation.value = 0.08;
        treeUniforms.uFormation.value = 0;
        ribbonUniforms.uFormation.value = 0;
        treeAssembly.rotation.y = -Math.PI * 1.45;
        starGroup.scale.setScalar(0.001);
      } else if (formation < 1) {
        formation = Math.min(1, formation + delta * 0.145); // ~6.9s slow ascending spiral bloom
        const smoothS = formation * formation * (3 - 2 * formation);
        const eased = formation * 0.42 + smoothS * 0.58;

        floorUniforms.uFormation.value = Math.max(0.08, eased);
        treeUniforms.uFormation.value = eased;
        ribbonUniforms.uFormation.value = eased;
        treeAssembly.rotation.y = -Math.PI * 1.45 * Math.pow(1 - eased, 1.35);

        applyBaubles(pearlMesh, pearlMetas, eased);
        applyBaubles(blueMesh, blueMetas, eased);

        for (let i = 0; i < hangingOrnaments.length; i++) {
          const item = hangingOrnaments[i];
          const raw = THREE.MathUtils.clamp((eased * 1.2 - item.h) / 0.16, 0, 1);
          const pop = raw === 0 || raw === 1 ? raw : 1 - Math.pow(1 - raw, 3);
          item.pivot.scale.setScalar(Math.max(0.001, pop));
        }

        const starPop = THREE.MathUtils.clamp((eased - 0.8) / 0.2, 0, 1);
        starGroup.scale.setScalar(Math.max(0.001, starPop));

        if (!titleRevealed && eased >= 0.72) {
          titleRevealed = true;
          setTitleVisible(true);
        }
      } else {
        floorUniforms.uFormation.value = 1;
        treeUniforms.uFormation.value = 1;
        ribbonUniforms.uFormation.value = 1;
        treeAssembly.rotation.y = 0;
        for (let i = 0; i < hangingOrnaments.length; i++) {
          hangingOrnaments[i].pivot.scale.setScalar(1);
        }
      }

      if (pulseTriggerRef.current > 0) {
        pulseTriggerRef.current = 0;
        wavePos = 0.0;
        waveStrength = 1.0;
      }

      if (waveStrength > 0.005) {
        wavePos += delta * 0.68;
        waveStrength = Math.max(0, waveStrength - delta * 0.52);
      } else {
        waveStrength = 0;
      }

      const animTime = prefersReducedMotion ? 0 : elapsed;
      floorUniforms.uTime.value = animTime;
      floorUniforms.uWaveStrength.value = waveStrength;
      treeUniforms.uTime.value = animTime;
      treeUniforms.uWavePos.value = wavePos;
      treeUniforms.uWaveStrength.value = waveStrength;
      ribbonUniforms.uTime.value = animTime;
      ribbonUniforms.uWavePos.value = wavePos;
      ribbonUniforms.uWaveStrength.value = waveStrength;
      snowUniforms.uTime.value = animTime;
      haloMat.uniforms.uTime.value = animTime;

      if (!prefersReducedMotion) {
        starGroup.rotation.y = elapsed * 0.45;
        starHalo.lookAt(camera.position);
        starLight.intensity = 2.4 + Math.sin(elapsed * 2.2) * 0.4 + waveStrength * 1.6;

        for (let i = 0; i < hangingOrnaments.length; i++) {
          const item = hangingOrnaments[i];
          item.swingGroup.rotation.z =
            item.baseTilt + Math.sin(elapsed * 1.25 + item.phase) * 0.042;
          item.swingGroup.rotation.x = Math.cos(elapsed * 0.92 + item.phase) * 0.025;
        }
      }

      controls.autoRotate = !prefersReducedMotion && !isModalOpenRef.current;
      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      floorGeometry.dispose();
      floorMaterial.dispose();
      treeGeometry.dispose();
      treeMaterial.dispose();
      ribbonGeometry.dispose();
      ribbonMaterial.dispose();
      baubleGeo.dispose();
      pearlMat.dispose();
      blueBaubleMat.dispose();
      for (let i = 0; i < memoryDisposables.length; i++) {
        memoryDisposables[i].dispose();
      }
      starExtrude.dispose();
      starMatPrimary.dispose();
      starMatWarmCore.dispose();
      starCore.geometry.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      snowGeometry.dispose();
      snowMaterial.dispose();
      hitProxy.geometry.dispose();
      (hitProxy.material as THREE.Material).dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#040c17] select-none">
      {webglUnavailable ? (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#08152c] to-[#040c17] text-sm text-sky-100/80">
          3D particle Christmas tree requires WebGL support.
        </div>
      ) : (
        <div ref={containerRef} className="h-full w-full" />
      )}

      {/* Calligraphic script header cleared comfortably above the star */}
      <div
        className={`pointer-events-none fixed left-0 right-0 top-4 z-10 flex justify-center px-6 transition-all duration-1000 sm:top-5 ${
          titleVisible ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
        }`}
      >
        <h1 className="merry-christmas-title text-center text-4xl font-normal tracking-[0.06em] sm:text-5xl md:text-6xl">
          Merry Christmas
        </h1>
      </div>

      {/* Top navigation back to snow globe or living room */}
      <div className="pointer-events-none fixed left-4 right-4 top-4 z-20 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onReturnToSnowGlobe}
          className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap px-3 py-2 text-sm font-medium text-sky-100/90 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Snow Globe</span>
        </button>

        <button
          type="button"
          onClick={onReturnToLivingRoom}
          className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap px-3 py-2 text-sm font-medium text-sky-100/90 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"
        >
          <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Living Room</span>
        </button>
      </div>

      {/* Unified collapsible bottom control dock + non-overlapping interaction micro-hint */}
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 flex w-max max-w-[94vw] -translate-x-1/2 flex-col items-center">
        <p className="mb-1.5 text-center text-[11px] font-normal tracking-[0.14em] text-sky-100/55">
          Drag to rotate · Tap a photo or the hanging letter
        </p>

        <button
          type="button"
          onClick={() => setControlsCollapsed((prev) => !prev)}
          aria-expanded={!controlsCollapsed}
          className="pointer-events-auto mb-1.5 inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-t-lg border border-b-0 border-sky-200/15 bg-[#071324]/92 px-3 py-1 text-xs font-medium text-sky-100/80 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"
        >
          {controlsCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!controlsCollapsed && (
          <div className="pointer-events-auto flex max-w-[94vw] flex-wrap items-center justify-center gap-2 rounded-xl border border-sky-200/15 bg-[#071324]/92 px-3 py-2 shadow-lg">
            <button
              type="button"
              onClick={onToggleMusicPlay}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium text-sky-50 transition-colors hover:bg-sky-400/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"
              aria-label={isMusicPlaying ? 'Pause music' : 'Play music'}
            >
              {isMusicPlaying ? (
                <Pause className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              )}
              <Music className="h-3.5 w-3.5 text-sky-200/80" aria-hidden="true" />
              <span>{isMusicPlaying ? 'Pause Music' : 'Play Music'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleMusicMute}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium text-sky-100/90 transition-colors hover:bg-sky-400/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"
              aria-label={isMusicMuted ? 'Unmute audio' : 'Mute audio'}
            >
              {isMusicMuted ? (
                <VolumeX className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              )}
              <span>{isMusicMuted ? 'Muted' : 'Sound On'}</span>
            </button>

            <div className="h-5 w-px bg-sky-200/15" aria-hidden="true" />

            <button
              type="button"
              onClick={handleTriggerSparkleWave}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium text-sky-100/90 transition-colors hover:bg-sky-400/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"
            >
              <Sparkles className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              <span>Light Wave</span>
            </button>

            <button
              type="button"
              onClick={handleReplayFormation}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium text-sky-100/90 transition-colors hover:bg-sky-400/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"
            >
              <span>Reform Tree</span>
            </button>
          </div>
        )}
      </div>

      <PhotoLightboxModal
        photos={TREE_PHOTOS}
        activeIndex={selectedPhotoIndex}
        onClose={() => setSelectedPhotoIndex(null)}
      />

      <LetterModal isOpen={isLetterOpen} onClose={() => setIsLetterOpen(false)} />
    </main>
  );
}
