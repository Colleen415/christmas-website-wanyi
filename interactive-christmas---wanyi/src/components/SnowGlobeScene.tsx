import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CRYSTAL_GLOBE_HEIGHT,
  CRYSTAL_GLOBE_IMAGE_SRC,
  CRYSTAL_GLOBE_WIDTH,
} from '../types/scene';

interface SnowFlake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface GatherSparkle {
  angle: number;
  dist: number;
  speed: number;
  size: number;
  phase: number;
}

interface BurstParticle {
  angle: number;
  speed: number;
  delay: number;
  size: number;
  spin: number;
  isSilver: boolean;
}

interface SnowGlobeSceneProps {
  onReturn: () => void;
  onRevealTree: () => void;
  onStartTreeBloom?: () => void;
  onCompleteReveal: () => void;
  onPrepareAudio?: () => void;
  isExiting: boolean;
  isRevealingTree: boolean;
}

const GLOBE_CX_PCT = 50.2;
const GLOBE_CY_PCT = 47.4;
const GLOBE_R_PCT_W = 20.2;

export function SnowGlobeScene({
  onReturn,
  onRevealTree,
  onStartTreeBloom,
  onCompleteReveal,
  onPrepareAudio,
  isExiting,
  isRevealingTree,
}: SnowGlobeSceneProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const pulseRef = useRef(0);
  const flakesRef = useRef<SnowFlake[]>([]);
  const clickCountRef = useRef(0);

  // Second-click activation state kept in refs for a single unified animation loop
  const activationRef = useRef({
    active: false,
    progress: 0,
    revealTriggered: false,
    bloomTriggered: false,
    completeTriggered: false,
    gatherSparkles: [] as GatherSparkle[],
    burstParticles: [] as BurstParticle[],
  });

  const [isActivating, setIsActivating] = useState(false);
  const [hasFirstClicked, setHasFirstClicked] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const onRevealTreeRef = useRef(onRevealTree);
  onRevealTreeRef.current = onRevealTree;
  const onStartTreeBloomRef = useRef(onStartTreeBloom);
  onStartTreeBloomRef.current = onStartTreeBloom;
  const onCompleteRevealRef = useRef(onCompleteReveal);
  onCompleteRevealRef.current = onCompleteReveal;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Existing first-click interaction: swirl snowflakes inside the glass & pulse flower
  const spawnSwirl = useCallback((count: number) => {
    pulseRef.current = 1;
    const flakes = flakesRef.current;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * 0.85;
      flakes.push({
        x: GLOBE_CX_PCT + Math.cos(angle) * GLOBE_R_PCT_W * dist,
        y: GLOBE_CY_PCT + Math.sin(angle) * (GLOBE_R_PCT_W * 1.41) * dist,
        vx: (Math.random() - 0.5) * 3.5,
        vy: -2.0 - Math.random() * 4.5,
        size: 1.4 + Math.random() * 2.4,
        alpha: 0.55 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      });
    }
    if (flakes.length > 110) {
      flakes.splice(0, flakes.length - 110);
    }
  }, []);

  // Second-click interaction: trigger magical activation & full-screen transition
  const startMagicalTransition = useCallback(() => {
    const act = activationRef.current;
    if (act.active) return;

    act.active = true;
    act.progress = 0;
    act.revealTriggered = false;
    act.bloomTriggered = false;
    act.completeTriggered = false;

    // Seed 180 silver-white particles that gather around the crystal flower
    const gather: GatherSparkle[] = [];
    for (let i = 0; i < 180; i++) {
      gather.push({
        angle: Math.random() * Math.PI * 2,
        dist: 0.15 + Math.random() * 0.85,
        speed: 1.4 + Math.random() * 2.6,
        size: 1.1 + Math.random() * 2.1,
        phase: Math.random() * Math.PI * 2,
      });
    }
    act.gatherSparkles = gather;

    // Seed 1,650 delicate silver-white & icy-blue particles for the outward full-screen wave
    const burst: BurstParticle[] = [];
    for (let i = 0; i < 1650; i++) {
      burst.push({
        angle: Math.random() * Math.PI * 2,
        speed: 0.35 + Math.pow(Math.random(), 0.75) * 1.45,
        delay: Math.random() * 0.16,
        size: 0.9 + Math.random() * 2.4,
        spin: (Math.random() - 0.5) * 0.9,
        isSilver: i % 3 !== 0,
      });
    }
    act.burstParticles = burst;

    setIsActivating(true);
  }, []);

  const handleGlobeActivate = useCallback(() => {
    // Prevent repeated clicks while the magical transition is playing
    if (activationRef.current.active) return;

    if (clickCountRef.current === 0) {
      // First click: preserve existing swirl interaction
      clickCountRef.current = 1;
      setHasFirstClicked(true);
      spawnSwirl(24);
      return;
    }

    // Second click: unlock uploaded BGM synchronously & trigger magical transition
    onPrepareAudio?.();
    startMagicalTransition();
  }, [onPrepareAudio, spawnSwirl, startMagicalTransition]);

  useEffect(() => {
    const initial: SnowFlake[] = [];
    for (let i = 0; i < 48; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.sqrt(Math.random()) * 0.88;
      initial.push({
        x: GLOBE_CX_PCT + Math.cos(angle) * GLOBE_R_PCT_W * dist,
        y: GLOBE_CY_PCT + Math.sin(angle) * (GLOBE_R_PCT_W * 1.41) * dist,
        vx: (Math.random() - 0.5) * 1.1,
        vy: 0.7 + Math.random() * 1.4,
        size: 1.1 + Math.random() * 1.9,
        alpha: 0.35 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
      });
    }
    flakesRef.current = initial;
  }, []);

  // Single unified full-viewport Canvas 2D loop for snow swirl + second-click magical transition
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cssW = window.innerWidth;
    let cssH = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = window.innerWidth;
      cssH = window.innerHeight;
      const tw = Math.max(1, Math.round(cssW * dpr));
      const th = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId: number | null = null;
    let lastTime = 0;

    const render = (now: number) => {
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
      lastTime = now;
      const t = now / 1000;

      const dpr = canvas.width / Math.max(1, cssW);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      const stageRect = stageRef.current?.getBoundingClientRect();
      const sLeft = stageRect ? stageRect.left : 0;
      const sTop = stageRect ? stageRect.top : 0;
      const sW = stageRect ? stageRect.width : cssW;
      const sH = stageRect ? stageRect.height : cssH;

      const scaleX = sW / CRYSTAL_GLOBE_WIDTH;
      const cx = sLeft + (GLOBE_CX_PCT / 100) * sW;
      const cy = sTop + (GLOBE_CY_PCT / 100) * sH;
      const sphereR = (GLOBE_R_PCT_W / 100) * sW;

      if (pulseRef.current > 0) {
        pulseRef.current = Math.max(0, pulseRef.current - dt * 0.65);
      }

      const act = activationRef.current;
      if (act.active) {
        const duration = reducedMotion ? 1.5 : 4.5;
        act.progress = Math.min(1, act.progress + dt / duration);

        // Mount 3D tree scene behind peak magical glow while holding formation at 0
        if (act.progress >= 0.42 && !act.revealTriggered) {
          act.revealTriggered = true;
          onRevealTreeRef.current();
        }
        // Release bottom-to-top spiral bloom right as the glowing veil starts parting
        if (act.progress >= 0.58 && !act.bloomTriggered) {
          act.bloomTriggered = true;
          onStartTreeBloomRef.current?.();
        }
        if (act.progress >= 1 && !act.completeTriggered) {
          act.completeTriggered = true;
          onCompleteRevealRef.current();
          return;
        }
      }

      const p = act.active ? act.progress : 0;
      const globeBuild = act.active ? Math.min(1, p / 0.44) : 0;
      const veilDissolve = act.active && p > 0.56 ? (p - 0.56) / 0.44 : 0;
      const globeAlphaMult = act.active
        ? 1 - Math.max(0, Math.min(1, (p - 0.42) / 0.24))
        : 1;

      // -----------------------------------------------------------------
      // A. INNER GLOBE LUMINESCENCE & SWIRLING SNOW (when globe is visible)
      // -----------------------------------------------------------------
      if (globeAlphaMult > 0.01) {
        const breathe = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.9);
        const baseGlow = 0.14 + 0.08 * breathe + 0.24 * pulseRef.current;
        const flowerBoost = Math.pow(globeBuild, 1.35) * 0.85;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // 1. Crystal flower glow (centered slightly below sphere center)
        const flowerY = cy + sphereR * 0.06;
        const flowerGrad = ctx.createRadialGradient(
          cx,
          flowerY,
          sphereR * 0.02,
          cx,
          flowerY,
          sphereR * (0.95 + globeBuild * 0.35)
        );
        flowerGrad.addColorStop(
          0,
          `rgba(225, 246, 255, ${((baseGlow + flowerBoost) * globeAlphaMult).toFixed(3)})`
        );
        flowerGrad.addColorStop(
          0.45,
          `rgba(95, 195, 255, ${((baseGlow * 0.6 + flowerBoost * 0.7) * globeAlphaMult).toFixed(3)})`
        );
        flowerGrad.addColorStop(1, 'rgba(40, 120, 220, 0)');
        ctx.fillStyle = flowerGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, sphereR * 1.25, 0, Math.PI * 2);
        ctx.fill();

        // 2. Icy-blue base stronger emission during activation
        if (globeBuild > 0.02) {
          const baseY = cy + sphereR * 0.46;
          const baseGrad = ctx.createRadialGradient(
            cx,
            baseY,
            sphereR * 0.04,
            cx,
            baseY,
            sphereR * (0.7 + globeBuild * 0.5)
          );
          baseGrad.addColorStop(
            0,
            `rgba(60, 175, 255, ${(0.75 * globeBuild * globeAlphaMult).toFixed(3)})`
          );
          baseGrad.addColorStop(
            0.5,
            `rgba(18, 120, 255, ${(0.45 * globeBuild * globeAlphaMult).toFixed(3)})`
          );
          baseGrad.addColorStop(1, 'rgba(10, 80, 210, 0)');
          ctx.fillStyle = baseGrad;
          ctx.beginPath();
          ctx.arc(cx, baseY, sphereR * 1.2, 0, Math.PI * 2);
          ctx.fill();

          // Concentrated inner sphere radiance + outward halo starting past 0.24
          const radiate = Math.max(0, (p - 0.22) / 0.28);
          if (radiate > 0) {
            const rRad = sphereR * (1.05 + radiate * 1.3);
            const outerHalo = ctx.createRadialGradient(cx, cy, sphereR * 0.15, cx, cy, rRad);
            outerHalo.addColorStop(
              0,
              `rgba(220, 245, 255, ${(0.55 * Math.min(1, radiate) * globeAlphaMult).toFixed(3)})`
            );
            outerHalo.addColorStop(
              0.42,
              `rgba(110, 205, 255, ${(0.42 * Math.min(1, radiate) * globeAlphaMult).toFixed(3)})`
            );
            outerHalo.addColorStop(1, 'rgba(45, 140, 235, 0)');
            ctx.fillStyle = outerHalo;
            ctx.beginPath();
            ctx.arc(cx, cy, rRad, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 3. Swirling snowflakes inside the glass dome (faster vortex when activating)
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, sphereR * 0.97, 0, Math.PI * 2);
        ctx.clip();

        const vortexBoost = 1 + globeBuild * 5.2;
        const flakes = flakesRef.current;
        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          if (!reducedMotion) {
            if (act.active) {
              // Fast circular vortex inside the globe
              const fxRel = sLeft + (f.x / 100) * sW - cx;
              const fyRel = sTop + (f.y / 100) * sH - cy;
              const ang = Math.atan2(fyRel, fxRel) + dt * (2.5 + globeBuild * 5.5);
              const rad = Math.min(
                sphereR * 0.9,
                Math.max(sphereR * 0.12, Math.hypot(fxRel, fyRel) * (1 - dt * 0.25))
              );
              const nx = cx + Math.cos(ang) * rad;
              const ny = cy + Math.sin(ang) * rad;
              f.x = ((nx - sLeft) / sW) * 100;
              f.y = ((ny - sTop) / sH) * 100;
            } else {
              const swirlX = Math.sin(t * 1.4 + f.phase) * 0.9;
              f.vy = Math.min(1.6, f.vy + dt * 1.15);
              f.x += (f.vx + swirlX) * dt;
              f.y += f.vy * dt;

              const px = sLeft + (f.x / 100) * sW;
              const py = sTop + (f.y / 100) * sH;
              const dist = Math.hypot(px - cx, py - cy);

              if (dist > sphereR * 0.92 || f.y > GLOBE_CY_PCT + GLOBE_R_PCT_W * 1.25) {
                const a = -Math.PI * (0.15 + Math.random() * 0.7);
                const r = Math.random() * 0.78;
                f.x = GLOBE_CX_PCT + Math.cos(a) * GLOBE_R_PCT_W * r;
                f.y = GLOBE_CY_PCT + Math.sin(a) * (GLOBE_R_PCT_W * 1.35) * r;
                f.vx = (Math.random() - 0.5) * 1.0;
                f.vy = 0.6 + Math.random() * 1.2;
              }
            }
          }

          const fx = sLeft + (f.x / 100) * sW;
          const fy = sTop + (f.y / 100) * sH;
          const twinkle = reducedMotion
            ? 0.8
            : 0.55 + 0.45 * Math.sin(t * (4.5 * vortexBoost * 0.5) + f.phase);
          const rad = f.size * scaleX * 1.45;
          const grad = ctx.createRadialGradient(fx, fy, 0, fx, fy, rad);
          grad.addColorStop(
            0,
            `rgba(240, 250, 255, ${(f.alpha * twinkle * globeAlphaMult).toFixed(3)})`
          );
          grad.addColorStop(
            0.5,
            `rgba(175, 228, 255, ${(f.alpha * 0.45 * twinkle * globeAlphaMult).toFixed(3)})`
          );
          grad.addColorStop(1, 'rgba(175, 228, 255, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(fx, fy, rad, 0, Math.PI * 2);
          ctx.fill();
        }

        // 4. Silver-white sparkling particles gathering tightly around the crystal flower
        if (act.active && !reducedMotion && act.gatherSparkles.length > 0) {
          const gatherProgress = Math.min(1, p / 0.44);
          for (let i = 0; i < act.gatherSparkles.length; i++) {
            const g = act.gatherSparkles[i];
            const orbAngle = g.angle + t * g.speed * (1 + gatherProgress * 2.5);
            const targetDist = 0.08 + (g.dist * (1 - gatherProgress * 0.68)) * 0.78;
            const gx = cx + Math.cos(orbAngle) * sphereR * targetDist;
            const gy = flowerY + Math.sin(orbAngle) * sphereR * targetDist * 0.72;
            const alpha =
              Math.min(1, gatherProgress * 1.8) *
              (0.55 + 0.45 * Math.sin(t * 7 + g.phase)) *
              globeAlphaMult;
            const rad = g.size * scaleX * 1.35;
            ctx.fillStyle = `rgba(235, 248, 255, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(gx, gy, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
        ctx.restore();
      }

      // -----------------------------------------------------------------
      // B. FULL-SCREEN MAGICAL LIGHT WAVE & THOUSANDS OF OUTWARD PARTICLES
      // -----------------------------------------------------------------
      if (act.active && p > 0.28) {
        const waveT = Math.max(0, Math.min(1, (p - 0.28) / 0.34));
        const easedWave = 1 - Math.pow(1 - waveT, 2.0);
        const maxDiag = Math.hypot(Math.max(cx, cssW - cx), Math.max(cy, cssH - cy)) * 1.15;
        const waveRadius = sphereR * 0.9 + easedWave * maxDiag;
        const screenFadeOut = 1 - Math.pow(veilDissolve, 1.25);

        ctx.save();

        // 1. Expanding icy-blue & luminous winter light sphere covering the screen
        const lightCoverAlpha =
          Math.sin(Math.min(1, waveT * 1.05) * (Math.PI * 0.5)) * 0.8 * screenFadeOut;

        if (lightCoverAlpha > 0.005) {
          const fullGrad = ctx.createRadialGradient(
            cx,
            cy,
            waveRadius * 0.06,
            cx,
            cy,
            Math.max(sphereR, waveRadius)
          );
          fullGrad.addColorStop(
            0,
            `rgba(205, 238, 255, ${(lightCoverAlpha * 0.9).toFixed(3)})`
          );
          fullGrad.addColorStop(
            0.35,
            `rgba(98, 192, 255, ${(lightCoverAlpha * 0.84).toFixed(3)})`
          );
          fullGrad.addColorStop(
            0.75,
            `rgba(24, 88, 168, ${(lightCoverAlpha * 0.7).toFixed(3)})`
          );
          fullGrad.addColorStop(1, 'rgba(8, 28, 68, 0)');

          ctx.fillStyle = fullGrad;
          ctx.fillRect(0, 0, cssW, cssH);
        }

        // 2. Circular shockwave ring of icy-blue light
        if (waveT > 0.02 && waveT < 0.95) {
          ctx.globalCompositeOperation = 'lighter';
          const ringAlpha = Math.sin(waveT * Math.PI) * 0.68 * screenFadeOut;
          ctx.strokeStyle = `rgba(175, 232, 255, ${ringAlpha.toFixed(3)})`;
          ctx.lineWidth = Math.max(2, 24 * (1 - waveT * 0.65));
          ctx.beginPath();
          ctx.arc(cx, cy, waveRadius, 0, Math.PI * 2);
          ctx.stroke();
        }

        // 3. Thousands of delicate silver-white & icy-blue outward particles
        if (!reducedMotion && act.burstParticles.length > 0 && screenFadeOut > 0.01) {
          ctx.globalCompositeOperation = 'lighter';
          const burstElapsed = (p - 0.28) / 0.72; // 0 -> 1 through end of transition
          const scaleBase = Math.max(0.7, Math.min(1.3, cssW / 1100));

          for (let i = 0; i < act.burstParticles.length; i++) {
            const bp = act.burstParticles[i];
            const localT = Math.max(0, burstElapsed - bp.delay);
            if (localT <= 0) continue;

            const travel = Math.pow(localT, 0.82) * maxDiag * bp.speed * 1.15;
            const ang = bp.angle + bp.spin * localT * 1.25;
            const px = cx + Math.cos(ang) * (sphereR * 0.4 + travel);
            const py = cy + Math.sin(ang) * (sphereR * 0.4 + travel);

            if (px < -12 || px > cssW + 12 || py < -12 || py > cssH + 12) continue;

            const lifeFade = Math.min(1, localT * 6) * screenFadeOut;
            const r = bp.size * scaleBase;

            ctx.fillStyle = bp.isSilver
              ? `rgba(232, 246, 255, ${(0.78 * lifeFade).toFixed(3)})`
              : `rgba(128, 214, 255, ${(0.72 * lifeFade).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
      }

      if (!reducedMotion || pulseRef.current > 0 || act.active) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <main
      className={`fixed inset-0 z-20 flex h-dvh w-screen items-center justify-center overflow-hidden ${
        isRevealingTree ? 'pointer-events-none bg-transparent' : 'bg-[#05070b]'
      } ${isExiting ? 'scene-fade-out' : !isRevealingTree ? 'scene-fade-in' : ''}`}
    >
      <div
        ref={stageRef}
        className={`snow-globe-stage transition-opacity duration-700 ${
          isRevealingTree ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {imageFailed ? (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#0b1320] to-[#05070b] text-sm text-sky-100/75">
            Crystal snow globe scene unavailable
          </div>
        ) : (
          <img
            src={CRYSTAL_GLOBE_IMAGE_SRC}
            alt="Crystal snow globe glowing with an icy-blue carved flower resting in snow"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImageFailed(true)}
            className="block h-full w-full select-none object-contain"
          />
        )}

        {!imageFailed && !isActivating && (
          <svg
            viewBox={`0 0 ${CRYSTAL_GLOBE_WIDTH} ${CRYSTAL_GLOBE_HEIGHT}`}
            className="absolute inset-0 h-full w-full select-none"
            aria-label="Interactive crystal snow globe"
          >
            <circle
              cx={(GLOBE_CX_PCT / 100) * CRYSTAL_GLOBE_WIDTH}
              cy={(GLOBE_CY_PCT / 100) * CRYSTAL_GLOBE_HEIGHT}
              r={(GLOBE_R_PCT_W / 100) * CRYSTAL_GLOBE_WIDTH}
              fill="transparent"
              className="cursor-pointer outline-none"
              role="button"
              tabIndex={0}
              aria-label="Interact with crystal snow globe"
              onClick={handleGlobeActivate}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleGlobeActivate();
                }
              }}
            />
          </svg>
        )}
      </div>

      {/* Unified full-viewport Canvas 2D overlay for globe shimmer + 2nd-click expanding light wave */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 h-full w-full"
      />

      {!isActivating && (
        <>
          <button
            type="button"
            onClick={onReturn}
            className="fixed left-4 top-4 z-40 inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap px-3.5 py-2 text-sm font-medium text-slate-100/90 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-200/80"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Back to Living Room</span>
          </button>

          <p className="pointer-events-none fixed bottom-7 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap text-xs tracking-[0.18em] text-sky-100/75 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)] sm:text-sm">
            {hasFirstClicked ? 'Click once more' : 'Click the crystal globe'}
          </p>
        </>
      )}
    </main>
  );
}
