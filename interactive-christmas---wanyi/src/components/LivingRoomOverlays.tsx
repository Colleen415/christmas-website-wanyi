import { useEffect, useRef } from 'react';
import {
  COFFEE_TABLE_GLOBE,
  FIREPLACE_CONFIG,
  LIVING_ROOM_HEIGHT,
  LIVING_ROOM_WIDTH,
  PRESENTS,
  STOCKINGS,
  TREE_LIGHT_POINTS,
  type StockingConfig,
} from '../types/scene';

interface StockingPhysics {
  angle: number;
  velocity: number;
  active: boolean;
  lastPushDir: number;
}

interface StockingSpriteData {
  config: StockingConfig;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  pivotLocalX: number;
  pivotLocalY: number;
  spriteCanvas: HTMLCanvasElement;
  infillCanvas: HTMLCanvasElement;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface TreeSparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  life: number;
  maxLife: number;
}

interface SmokeWisp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
}

interface LivingRoomOverlaysProps {
  imageElement: HTMLImageElement | null;
  imageLoaded: boolean;
  fireLit: boolean;
  activePresents: Record<string, boolean>;
  treeEnchanted: boolean;
  stockingTriggerSeq: Record<string, number>;
  reducedMotion: boolean;
}

/**
 * Extracts each hanging stocking strictly within its tight polygon contour
 * so ZERO surrounding bricks or cream mantel wall ever rotate when swinging.
 */
function buildStockingSprites(img: HTMLImageElement): StockingSpriteData[] {
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = LIVING_ROOM_WIDTH;
  srcCanvas.height = LIVING_ROOM_HEIGHT;
  const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!srcCtx) return [];

  srcCtx.drawImage(img, 0, 0, LIVING_ROOM_WIDTH, LIVING_ROOM_HEIGHT);
  const fullImg = srcCtx.getImageData(0, 0, LIVING_ROOM_WIDTH, LIVING_ROOM_HEIGHT);
  const pixels = fullImg.data;

  const getPixel = (x: number, y: number): [number, number, number] => {
    const cx = Math.max(0, Math.min(LIVING_ROOM_WIDTH - 1, Math.round(x)));
    const cy = Math.max(0, Math.min(LIVING_ROOM_HEIGHT - 1, Math.round(y)));
    const idx = (cy * LIVING_ROOM_WIDTH + cx) * 4;
    return [pixels[idx], pixels[idx + 1], pixels[idx + 2]];
  };

  return STOCKINGS.map((st) => {
    const xs = st.polygonPx.map((p) => p[0]);
    const ys = st.polygonPx.map((p) => p[1]);
    const sx = Math.max(0, Math.min(...xs) - 2);
    const sy = Math.max(0, Math.min(...ys) - 2);
    const ex = Math.min(LIVING_ROOM_WIDTH, Math.max(...xs) + 3);
    const ey = Math.min(LIVING_ROOM_HEIGHT, Math.max(...ys) + 3);
    const sw = Math.max(8, ex - sx);
    const sh = Math.max(8, ey - sy);

    const pivotGlobalX = (st.pivotX / 100) * LIVING_ROOM_WIDTH;
    const pivotGlobalY = (st.pivotY / 100) * LIVING_ROOM_HEIGHT;
    const pivotLocalX = pivotGlobalX - sx;
    const pivotLocalY = pivotGlobalY - sy;

    // 1. Rasterize the tight polygon contour into an anti-aliased alpha mask
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = sw;
    maskCanvas.height = sh;
    const mCtx = maskCanvas.getContext('2d', { willReadFrequently: true })!;
    mCtx.clearRect(0, 0, sw, sh);
    mCtx.save();
    mCtx.filter = 'blur(0.75px)';
    mCtx.fillStyle = '#ffffff';
    mCtx.beginPath();
    st.polygonPx.forEach(([px, py], idx) => {
      if (idx === 0) mCtx.moveTo(px - sx, py - sy);
      else mCtx.lineTo(px - sx, py - sy);
    });
    mCtx.closePath();
    mCtx.fill();
    mCtx.restore();
    const maskData = mCtx.getImageData(0, 0, sw, sh).data;

    // 2. Build clean stocking sprite strictly masked by the polygon
    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = sw;
    spriteCanvas.height = sh;
    const spCtx = spriteCanvas.getContext('2d')!;
    const spImg = spCtx.createImageData(sw, sh);

    // 3. Build seamless wall/brick infill strictly masked by the same polygon
    const infillCanvas = document.createElement('canvas');
    infillCanvas.width = sw;
    infillCanvas.height = sh;
    const inCtx = infillCanvas.getContext('2d')!;
    const inImg = inCtx.createImageData(sw, sh);

    for (let ly = 0; ly < sh; ly++) {
      const gy = sy + ly;

      // Locate left and right boundary pixels outside the polygon mask on this row
      let leftEdge = 0;
      let rightEdge = sw - 1;
      for (let lx = 0; lx < sw; lx++) {
        if (maskData[(ly * sw + lx) * 4 + 3] > 20) {
          leftEdge = Math.max(0, lx - 2);
          break;
        }
      }
      for (let lx = sw - 1; lx >= 0; lx--) {
        if (maskData[(ly * sw + lx) * 4 + 3] > 20) {
          rightEdge = Math.min(sw - 1, lx + 2);
          break;
        }
      }

      const [lr, lg, lb] = getPixel(sx + leftEdge - 1, gy);
      const [rr, rg, rb] = getPixel(sx + rightEdge + 1, gy);

      for (let lx = 0; lx < sw; lx++) {
        const gx = sx + lx;
        const idx = (ly * sw + lx) * 4;
        const rawAlpha = maskData[idx + 3] / 255;
        // Fade top 3px seamlessly under the mantel pine garland
        const topFade = Math.min(1, ly / 3.5);
        const alpha = rawAlpha * topFade;

        const [r, g, b] = getPixel(gx, gy);
        spImg.data[idx] = r;
        spImg.data[idx + 1] = g;
        spImg.data[idx + 2] = b;
        spImg.data[idx + 3] = Math.round(alpha * 255);

        const span = Math.max(1, rightEdge - leftEdge);
        const t = Math.max(0, Math.min(1, (lx - leftEdge) / span));
        let ir = lr * (1 - t) + rr * t;
        let ig = lg * (1 - t) + rg * t;
        let ib = lb * (1 - t) + rb * t;

        if (st.backdrop === 'brick') {
          // Clone clean adjacent brick/mortar texture from just left/right of the stocking
          const sampleOffset = t < 0.5 ? sx + leftEdge - 3 - (lx % 4) : sx + rightEdge + 3 + (lx % 4);
          const [br, bg, bb] = getPixel(sampleOffset, gy);
          ir = ir * 0.5 + br * 0.5;
          ig = ig * 0.5 + bg * 0.5;
          ib = ib * 0.5 + bb * 0.5;
        }

        inImg.data[idx] = Math.round(ir);
        inImg.data[idx + 1] = Math.round(ig);
        inImg.data[idx + 2] = Math.round(ib);
        inImg.data[idx + 3] = Math.round(alpha * 255);
      }
    }

    spCtx.putImageData(spImg, 0, 0);
    inCtx.putImageData(inImg, 0, 0);

    return {
      config: st,
      sx,
      sy,
      sw,
      sh,
      pivotLocalX,
      pivotLocalY,
      spriteCanvas,
      infillCanvas,
    };
  });
}

export function LivingRoomOverlays({
  imageElement,
  imageLoaded,
  fireLit,
  activePresents,
  treeEnchanted,
  stockingTriggerSeq,
  reducedMotion,
}: LivingRoomOverlaysProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spritesRef = useRef<StockingSpriteData[]>([]);

  const stockingStateRef = useRef<Record<string, StockingPhysics>>(
    Object.fromEntries(
      STOCKINGS.map((s) => [
        s.id,
        { angle: 0, velocity: 0, active: false, lastPushDir: 1 },
      ])
    )
  );
  const prevStockingSeqRef = useRef<Record<string, number>>({});

  const fireStateRef = useRef({
    intensity: fireLit ? 1 : 0,
    target: fireLit ? 1 : 0,
    sparks: [] as SparkParticle[],
    smoke: [] as SmokeWisp[],
    wasLit: fireLit,
  });

  const presentStateRef = useRef<
    Record<
      string,
      {
        level: number;
        target: number;
        particles: SparkParticle[];
      }
    >
  >(
    Object.fromEntries(
      PRESENTS.map((p) => [p.id, { level: 0, target: 0, particles: [] }])
    )
  );

  const treeStateRef = useRef({
    progress: 0,
    target: 0,
    sparkles: [] as TreeSparkle[],
  });

  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const ensureLoopRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!imageLoaded || !imageElement) return;
    spritesRef.current = buildStockingSprites(imageElement);
  }, [imageLoaded, imageElement]);

  useEffect(() => {
    let triggered = false;
    for (const s of STOCKINGS) {
      const nextSeq = stockingTriggerSeq[s.id] ?? 0;
      const prevSeq = prevStockingSeqRef.current[s.id] ?? 0;
      if (nextSeq > prevSeq) {
        prevStockingSeqRef.current[s.id] = nextSeq;
        const st = stockingStateRef.current[s.id];
        if (st) {
          if (reducedMotionRef.current) {
            st.angle = 0;
            st.velocity = 0;
            st.active = false;
          } else {
            const dir = Math.abs(st.angle) < 0.02 ? st.lastPushDir : -Math.sign(st.angle);
            st.lastPushDir = -dir;
            st.velocity = Math.max(-1.45, Math.min(1.45, st.velocity + dir * 0.86));
            st.active = true;
            triggered = true;
          }
        }
      }
    }
    if (triggered) {
      ensureLoopRef.current();
    }
  }, [stockingTriggerSeq]);

  useEffect(() => {
    const fs = fireStateRef.current;
    fs.target = fireLit ? 1 : 0;
    if (!fireLit && fs.wasLit) {
      for (let i = 0; i < 6; i++) {
        fs.smoke.push({
          x: FIREPLACE_CONFIG.flameCore.x + (Math.random() - 0.5) * 4.5,
          y: FIREPLACE_CONFIG.flameCore.y - 1 - Math.random() * 2,
          vx: (Math.random() - 0.5) * 0.8,
          vy: -2.5 - Math.random() * 2.0,
          radius: 1.2 + Math.random() * 1.4,
          life: 0,
          maxLife: 1.6 + Math.random() * 1.0,
        });
      }
    }
    fs.wasLit = fireLit;
    ensureLoopRef.current();
  }, [fireLit]);

  useEffect(() => {
    let anyActive = false;
    for (const p of PRESENTS) {
      const target = activePresents[p.id] ? 1 : 0;
      const st = presentStateRef.current[p.id];
      if (st) {
        if (target === 1 && st.target === 0 && !reducedMotionRef.current) {
          const color = p.theme === 'gold' ? '255, 222, 138' : '168, 232, 255';
          for (let i = 0; i < 10; i++) {
            st.particles.push({
              x: p.x + p.width * (0.2 + Math.random() * 0.6),
              y: p.y + p.height * (0.2 + Math.random() * 0.6),
              vx: (Math.random() - 0.5) * 1.6,
              vy: -1.8 - Math.random() * 2.4,
              size: 1.4 + Math.random() * 2.1,
              life: Math.random() * 0.2,
              maxLife: 1.0 + Math.random() * 0.9,
              color,
            });
          }
        }
        st.target = target;
        if (target > 0 || st.level > 0.005 || st.particles.length > 0) {
          anyActive = true;
        }
      }
    }
    if (anyActive) {
      ensureLoopRef.current();
    }
  }, [activePresents]);

  useEffect(() => {
    treeStateRef.current.target = treeEnchanted ? 1 : 0;
    ensureLoopRef.current();
  }, [treeEnchanted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cssW = canvas.clientWidth || LIVING_ROOM_WIDTH;
    let cssH = canvas.clientHeight || LIVING_ROOM_HEIGHT;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = canvas.clientWidth || LIVING_ROOM_WIDTH;
      cssH = canvas.clientHeight || LIVING_ROOM_HEIGHT;
      const targetW = Math.max(1, Math.round(cssW * dpr));
      const targetH = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    resizeCanvas();
    const ro = new ResizeObserver(() => {
      resizeCanvas();
      ensureLoopRef.current();
    });
    ro.observe(canvas);

    const drawFrame = (now: number) => {
      const dt = lastTimeRef.current
        ? Math.min(0.05, (now - lastTimeRef.current) / 1000)
        : 0.016;
      lastTimeRef.current = now;
      const elapsedSec = now / 1000;

      const dpr = canvas.width / Math.max(1, cssW);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      let keepRunning = false;
      const isReduced = reducedMotionRef.current;
      const scaleX = cssW / LIVING_ROOM_WIDTH;
      const scaleY = cssH / LIVING_ROOM_HEIGHT;

      // ---------------------------------------------------------------
      // 1. FIREPLACE OVERLAY (soft feathered flames, warm hearth glow, extinguish)
      // ---------------------------------------------------------------
      const fire = fireStateRef.current;
      const fireDiff = fire.target - fire.intensity;
      if (Math.abs(fireDiff) > 0.002) {
        const rate = isReduced ? 6 : 0.75;
        fire.intensity += Math.sign(fireDiff) * Math.min(Math.abs(fireDiff), dt * rate);
        keepRunning = true;
      } else {
        fire.intensity = fire.target;
      }

      const fireLevel = fire.intensity;
      const fcX = (FIREPLACE_CONFIG.flameCore.x / 100) * cssW;
      const fcY = (FIREPLACE_CONFIG.flameCore.y / 100) * cssH;
      const openX = (FIREPLACE_CONFIG.opening.x / 100) * cssW;
      const openY = (FIREPLACE_CONFIG.opening.y / 100) * cssH;
      const openW = (FIREPLACE_CONFIG.opening.width / 100) * cssW;
      const openH = (FIREPLACE_CONFIG.opening.height / 100) * cssH;

      if (fireLevel < 0.995) {
        const darkAlpha = 1 - fireLevel;
        ctx.save();
        ctx.beginPath();
        ctx.rect(openX, openY, openW, openH);
        ctx.clip();

        const quenchGrad = ctx.createRadialGradient(
          fcX,
          fcY - openH * 0.06,
          openW * 0.05,
          fcX,
          fcY,
          openW * 0.56
        );
        quenchGrad.addColorStop(0, `rgba(14, 9, 7, ${(0.95 * darkAlpha).toFixed(3)})`);
        quenchGrad.addColorStop(0.55, `rgba(18, 12, 9, ${(0.82 * darkAlpha).toFixed(3)})`);
        quenchGrad.addColorStop(1, 'rgba(18, 12, 9, 0)');
        ctx.fillStyle = quenchGrad;
        ctx.fillRect(openX, openY, openW, openH);

        if (fireLevel > 0.04) {
          const emberAlpha = Math.sin(fireLevel * Math.PI) * 0.55;
          const emberGrad = ctx.createRadialGradient(
            fcX,
            fcY + openH * 0.14,
            0,
            fcX,
            fcY + openH * 0.14,
            openW * 0.3
          );
          emberGrad.addColorStop(0, `rgba(255, 110, 30, ${emberAlpha.toFixed(3)})`);
          emberGrad.addColorStop(1, 'rgba(160, 40, 10, 0)');
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = emberGrad;
          ctx.fillRect(openX, openY, openW, openH);
        }
        ctx.restore();

        ctx.save();
        const hearthCool = ctx.createRadialGradient(
          fcX,
          fcY + openH * 0.25,
          openW * 0.15,
          fcX,
          fcY + openH * 0.25,
          openW * 1.15
        );
        hearthCool.addColorStop(0, `rgba(10, 8, 7, ${(0.34 * darkAlpha).toFixed(3)})`);
        hearthCool.addColorStop(1, 'rgba(10, 8, 7, 0)');
        ctx.fillStyle = hearthCool;
        ctx.fillRect(openX - openW * 0.5, openY - openH * 0.2, openW * 2, openH * 1.5);
        ctx.restore();
      }

      if (fireLevel > 0.01) {
        if (!isReduced) keepRunning = true;

        const flicker = isReduced
          ? 0.92
          : 0.9 +
            0.06 * Math.sin(elapsedSec * 7.3) +
            0.04 * Math.sin(elapsedSec * 13.7);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        const auraRadius = openW * 1.05;
        const auraGrad = ctx.createRadialGradient(
          fcX,
          fcY,
          openW * 0.04,
          fcX,
          fcY,
          auraRadius
        );
        auraGrad.addColorStop(
          0,
          `rgba(255, 165, 65, ${(0.22 * fireLevel * flicker).toFixed(3)})`
        );
        auraGrad.addColorStop(
          0.45,
          `rgba(235, 110, 30, ${(0.11 * fireLevel * flicker).toFixed(3)})`
        );
        auraGrad.addColorStop(1, 'rgba(200, 75, 15, 0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(fcX, fcY, auraRadius, 0, Math.PI * 2);
        ctx.fill();

        // Soft feathered vertical flame wisps (no hard horizontal bottom edges)
        ctx.beginPath();
        ctx.rect(openX, openY, openW, openH);
        ctx.clip();

        const wispCount = 5;
        for (let i = 0; i < wispCount; i++) {
          const offsetNorm = (i - (wispCount - 1) / 2) / 2.2;
          const sway = isReduced
            ? 0
            : Math.sin(elapsedSec * (5.0 + i * 1.3) + i * 1.9) * (openW * 0.032);
          const stretch = isReduced
            ? 1
            : 0.9 + 0.14 * Math.sin(elapsedSec * (6.4 + i * 1.1) + i);

          const wCx = fcX + offsetNorm * openW * 0.19 + sway;
          const wCy = fcY + openH * 0.02 - openH * 0.14 * fireLevel * stretch;
          const rx = openW * (0.11 - Math.abs(offsetNorm) * 0.018);
          const ry = openH * (0.28 - Math.abs(offsetNorm) * 0.04) * fireLevel * stretch;

          ctx.save();
          ctx.translate(wCx, wCy);
          ctx.scale(1, Math.max(0.1, ry / Math.max(1, rx)));
          const wGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
          wGrad.addColorStop(0, `rgba(255, 225, 130, ${(0.28 * fireLevel * flicker).toFixed(3)})`);
          wGrad.addColorStop(0.45, `rgba(255, 145, 42, ${(0.16 * fireLevel * flicker).toFixed(3)})`);
          wGrad.addColorStop(1, 'rgba(255, 100, 20, 0)');
          ctx.fillStyle = wGrad;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        if (!isReduced && Math.random() < 0.18 * fireLevel && fire.sparks.length < 14) {
          fire.sparks.push({
            x: FIREPLACE_CONFIG.flameCore.x + (Math.random() - 0.5) * 4.5,
            y: FIREPLACE_CONFIG.flameCore.y + 1.5,
            vx: (Math.random() - 0.5) * 1.2,
            vy: -3.2 - Math.random() * 2.8,
            size: 1.0 + Math.random() * 1.3,
            life: 0,
            maxLife: 0.7 + Math.random() * 0.7,
            color: '255, 200, 105',
          });
        }
        ctx.restore();
      }

      if (fire.sparks.length > 0) {
        keepRunning = true;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = fire.sparks.length - 1; i >= 0; i--) {
          const sp = fire.sparks[i];
          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            fire.sparks.splice(i, 1);
            continue;
          }
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vx += Math.sin(elapsedSec * 9 + i) * 0.6 * dt;
          const alpha = Math.sin((sp.life / sp.maxLife) * Math.PI) * 0.85 * Math.max(0.15, fireLevel);
          const px = (sp.x / 100) * cssW;
          const py = (sp.y / 100) * cssH;
          ctx.fillStyle = `rgba(${sp.color}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, sp.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (fire.smoke.length > 0) {
        keepRunning = true;
        ctx.save();
        for (let i = fire.smoke.length - 1; i >= 0; i--) {
          const sm = fire.smoke[i];
          sm.life += dt;
          if (sm.life >= sm.maxLife) {
            fire.smoke.splice(i, 1);
            continue;
          }
          sm.x += (sm.vx + Math.sin(elapsedSec * 2 + i) * 0.4) * dt;
          sm.y += sm.vy * dt;
          const progress = sm.life / sm.maxLife;
          const alpha = Math.sin(progress * Math.PI) * 0.22;
          const px = (sm.x / 100) * cssW;
          const py = (sm.y / 100) * cssH;
          const rad = (sm.radius / 100) * cssW * (1 + progress * 0.9);
          const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
          grad.addColorStop(0, `rgba(205, 200, 198, ${alpha.toFixed(3)})`);
          grad.addColorStop(1, 'rgba(205, 200, 198, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // ---------------------------------------------------------------
      // 2. STOCKINGS ARTICULATED CLOTH PENDULUM PHYSICS
      // ---------------------------------------------------------------
      const sprites = spritesRef.current;

      for (const sprite of sprites) {
        const phys = stockingStateRef.current[sprite.config.id];
        if (!phys) continue;

        if (phys.active) {
          keepRunning = true;
          const stiffness = 22.0;
          const damping = 1.55;
          const accel = -stiffness * phys.angle - damping * phys.velocity;
          phys.velocity += accel * dt;
          phys.angle += phys.velocity * dt;

          if (phys.angle > 0.24) {
            phys.angle = 0.24;
            phys.velocity *= -0.4;
          } else if (phys.angle < -0.24) {
            phys.angle = -0.24;
            phys.velocity *= -0.4;
          }

          if (Math.abs(phys.angle) < 0.002 && Math.abs(phys.velocity) < 0.0035) {
            phys.angle = 0;
            phys.velocity = 0;
            phys.active = false;
          }
        }

        if (Math.abs(phys.angle) > 0.0006) {
          const dx = sprite.sx * scaleX;
          const dy = sprite.sy * scaleY;
          const dw = sprite.sw * scaleX;
          const dh = sprite.sh * scaleY;
          const pivX = (sprite.sx + sprite.pivotLocalX) * scaleX;
          const pivY = (sprite.sy + sprite.pivotLocalY) * scaleY;

          const blend = Math.min(1, Math.abs(phys.angle) / 0.012);

          // Step A: Cover resting stocking strictly inside its exact tight polygon contour
          ctx.save();
          ctx.globalAlpha = blend;
          ctx.drawImage(sprite.infillCanvas, dx, dy, dw, dh);
          ctx.restore();

          // Step B: Articulated multi-slice fabric swing (supple cuff -> curving leg -> trailing toe)
          const slices = 12;
          const natSliceH = sprite.sh / slices;
          const destSliceH = dh / slices;

          // Subtle cast shadow moving opposite to the stocking swing
          ctx.save();
          ctx.globalAlpha = 0.28 * blend;
          ctx.translate(pivX - Math.sin(phys.angle) * 5 * scaleX, pivY + 2 * scaleY);
          ctx.rotate(phys.angle * 0.92);
          ctx.filter = `blur(${Math.max(1.5, 2.5 * scaleX)}px)`;
          ctx.drawImage(
            sprite.spriteCanvas,
            -sprite.pivotLocalX * scaleX,
            -sprite.pivotLocalY * scaleY,
            dw,
            dh
          );
          ctx.restore();

          for (let i = 0; i < slices; i++) {
            const t = (i + 0.5) / slices;
            // Top cuff tilts gently (0.45x), mid swings cleanly (1.0x), toe trails slightly with velocity
            const bendFactor = 0.45 + 0.65 * Math.pow(t, 0.85);
            const inertiaLag = phys.velocity * 0.014 * Math.pow(t, 1.4);
            const sliceAngle = phys.angle * bendFactor - inertiaLag;

            const srcY = i * natSliceH;
            const localTopY = (srcY - sprite.pivotLocalY) * scaleY;

            ctx.save();
            ctx.translate(pivX, pivY);
            ctx.rotate(sliceAngle);
            ctx.drawImage(
              sprite.spriteCanvas,
              0,
              srcY,
              sprite.sw,
              natSliceH + 0.6,
              -sprite.pivotLocalX * scaleX,
              localTopY,
              dw,
              destSliceH + 0.6
            );
            ctx.restore();
          }
        }
      }

      // ---------------------------------------------------------------
      // 3. CHRISTMAS PRESENTS GLOW & SPARKLE PARTICLES
      // ---------------------------------------------------------------
      for (const present of PRESENTS) {
        const pst = presentStateRef.current[present.id];
        if (!pst) continue;

        const diff = pst.target - pst.level;
        if (Math.abs(diff) > 0.002) {
          const speed = isReduced ? 6 : 2.2;
          pst.level += Math.sign(diff) * Math.min(Math.abs(diff), dt * speed);
          keepRunning = true;
        } else {
          pst.level = pst.target;
        }

        const cx = ((present.x + present.width * 0.5) / 100) * cssW;
        const cy = ((present.y + present.height * 0.5) / 100) * cssH;
        const rad = ((Math.max(present.width, present.height) * 0.85) / 100) * cssW;

        if (pst.level > 0.01) {
          if (!isReduced) keepRunning = true;

          const pulse = isReduced
            ? 1
            : 0.9 + 0.1 * Math.sin(elapsedSec * 2.6 + present.x * 0.2);

          const isGold = present.theme === 'gold';
          const coreRgb = isGold ? '255, 224, 130' : '155, 226, 255';
          const midRgb = isGold ? '255, 185, 72' : '95, 190, 255';

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';

          const glow = ctx.createRadialGradient(cx, cy, rad * 0.08, cx, cy, rad * 1.15);
          glow.addColorStop(
            0,
            `rgba(${coreRgb}, ${(0.38 * pst.level * pulse).toFixed(3)})`
          );
          glow.addColorStop(
            0.5,
            `rgba(${midRgb}, ${(0.18 * pst.level * pulse).toFixed(3)})`
          );
          glow.addColorStop(1, `rgba(${midRgb}, 0)`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(cx, cy, rad * 1.15, 0, Math.PI * 2);
          ctx.fill();

          const px = (present.x / 100) * cssW;
          const py = (present.y / 100) * cssH;
          const pw = (present.width / 100) * cssW;
          const ph = (present.height / 100) * cssH;
          const boxGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(pw, ph) * 0.65);
          boxGlow.addColorStop(
            0,
            `rgba(${coreRgb}, ${(0.22 * pst.level * pulse).toFixed(3)})`
          );
          boxGlow.addColorStop(1, `rgba(${coreRgb}, 0)`);
          ctx.fillStyle = boxGlow;
          ctx.fillRect(px - pw * 0.2, py - ph * 0.2, pw * 1.4, ph * 1.4);

          ctx.restore();

          if (!isReduced && Math.random() < 0.08 * pst.level && pst.particles.length < 14) {
            pst.particles.push({
              x: present.x + present.width * (0.15 + Math.random() * 0.7),
              y: present.y + present.height * (0.2 + Math.random() * 0.6),
              vx: (Math.random() - 0.5) * 0.9,
              vy: -1.4 - Math.random() * 1.6,
              size: 1.2 + Math.random() * 1.8,
              life: 0,
              maxLife: 1.1 + Math.random() * 0.8,
              color: coreRgb,
            });
          }
        }

        if (pst.particles.length > 0) {
          keepRunning = true;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let i = pst.particles.length - 1; i >= 0; i--) {
            const pt = pst.particles[i];
            pt.life += dt;
            if (pt.life >= pt.maxLife) {
              pst.particles.splice(i, 1);
              continue;
            }
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            const alpha = Math.sin((pt.life / pt.maxLife) * Math.PI) * 0.9;
            const px = (pt.x / 100) * cssW;
            const py = (pt.y / 100) * cssH;
            drawFourPointSparkle(ctx, px, py, pt.size * scaleX, `rgba(${pt.color}, ${alpha.toFixed(3)})`);
          }
          ctx.restore();
        }
      }

      // ---------------------------------------------------------------
      // 4. CHRISTMAS TREE TWINKLING & WARM GOLD -> ICY BLUE TRANSITION
      // ---------------------------------------------------------------
      const tree = treeStateRef.current;
      const treeDiff = tree.target - tree.progress;
      if (Math.abs(treeDiff) > 0.002) {
        const rate = isReduced ? 5 : 0.34;
        tree.progress += Math.sign(treeDiff) * Math.min(Math.abs(treeDiff), dt * rate);
        keepRunning = true;
      } else {
        tree.progress = tree.target;
      }

      if (tree.progress > 0.005) {
        if (!isReduced) keepRunning = true;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        const totalBulbs = TREE_LIGHT_POINTS.length;
        for (let i = 0; i < totalBulbs; i++) {
          const [lxPct, lyPct] = TREE_LIGHT_POINTS[i];
          const lx = (lxPct / 100) * cssW;
          const ly = (lyPct / 100) * cssH;

          const seqNorm = i / totalBulbs;
          const localActivation = Math.max(
            0,
            Math.min(1, (tree.progress * 1.45 - seqNorm * 0.55) / 0.65)
          );
          if (localActivation <= 0.005) continue;

          const colorBlend = Math.max(0, Math.min(1, (localActivation - 0.12) / 0.88));
          const isSilverAccent = i % 3 === 0;
          const targetR = isSilverAccent ? 236 : 138;
          const targetG = isSilverAccent ? 246 : 220;
          const targetB = 255;

          const r = Math.round(255 * (1 - colorBlend) + targetR * colorBlend);
          const g = Math.round(215 * (1 - colorBlend) + targetG * colorBlend);
          const b = Math.round(130 * (1 - colorBlend) + targetB * colorBlend);

          const twinkle = isReduced
            ? 0.85
            : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(elapsedSec * (2.8 + (i % 7) * 0.45) + i * 1.37));

          const isStar = i === 0;
          const baseRadius = (isStar ? 18 : 7.2) * scaleX * (0.85 + 0.35 * twinkle);
          const alpha = localActivation * (isStar ? 0.72 : 0.56) * twinkle;

          const bulbGrad = ctx.createRadialGradient(lx, ly, 0, lx, ly, baseRadius);
          bulbGrad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, alpha * 1.25).toFixed(3)})`);
          bulbGrad.addColorStop(0.32, `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`);
          bulbGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

          ctx.fillStyle = bulbGrad;
          ctx.beginPath();
          ctx.arc(lx, ly, baseRadius, 0, Math.PI * 2);
          ctx.fill();

          if (twinkle > 0.78 || isStar) {
            const glintSize = (isStar ? 12 : 4.2) * scaleX * twinkle * localActivation;
            drawFourPointSparkle(
              ctx,
              lx,
              ly,
              glintSize,
              `rgba(240, 248, 255, ${(alpha * 0.85).toFixed(3)})`
            );
          }
        }

        if (!isReduced && tree.progress > 0.25 && Math.random() < 0.22 && tree.sparkles.length < 28) {
          const yPct = 15 + Math.random() * 58;
          const halfSpan = ((yPct - 13) / 60) * 14.5;
          const xPct = 32.3 + (Math.random() - 0.5) * 2 * halfSpan;
          tree.sparkles.push({
            x: xPct,
            y: yPct,
            vx: (Math.random() - 0.5) * 0.45,
            vy: -0.6 - Math.random() * 0.9,
            size: 1.6 + Math.random() * 2.2,
            phase: Math.random() * Math.PI * 2,
            life: 0,
            maxLife: 1.4 + Math.random() * 1.2,
          });
        }

        ctx.restore();
      }

      if (tree.sparkles.length > 0) {
        keepRunning = true;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = tree.sparkles.length - 1; i >= 0; i--) {
          const sp = tree.sparkles[i];
          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            tree.sparkles.splice(i, 1);
            continue;
          }
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          const fade = Math.sin((sp.life / sp.maxLife) * Math.PI);
          const shimmer = 0.55 + 0.45 * Math.sin(elapsedSec * 7 + sp.phase);
          const alpha = fade * shimmer * Math.max(0.2, tree.progress);
          const px = (sp.x / 100) * cssW;
          const py = (sp.y / 100) * cssH;
          drawFourPointSparkle(
            ctx,
            px,
            py,
            sp.size * scaleX,
            `rgba(205, 240, 255, ${alpha.toFixed(3)})`
          );
        }
        ctx.restore();
      }

      // ---------------------------------------------------------------
      // 5. SUBTLE BREATHING ICY SHIMMER ON COFFEE-TABLE CRYSTAL SNOW GLOBE
      // ---------------------------------------------------------------
      if (!isReduced) {
        keepRunning = true;
        const gx = (COFFEE_TABLE_GLOBE.centerX / 100) * cssW;
        const gy = (COFFEE_TABLE_GLOBE.centerY / 100) * cssH;
        const gr = (COFFEE_TABLE_GLOBE.sphereRadiusX / 100) * cssW;
        const shimmer = 0.55 + 0.45 * Math.sin(elapsedSec * 2.1);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const gGrad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr * 1.25);
        gGrad.addColorStop(0, `rgba(165, 230, 255, ${(0.18 * shimmer).toFixed(3)})`);
        gGrad.addColorStop(0.55, `rgba(65, 165, 255, ${(0.09 * shimmer).toFixed(3)})`);
        gGrad.addColorStop(1, 'rgba(65, 165, 255, 0)');
        ctx.fillStyle = gGrad;
        ctx.beginPath();
        ctx.arc(gx, gy, gr * 1.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (keepRunning) {
        rafRef.current = requestAnimationFrame(drawFrame);
      } else {
        rafRef.current = null;
        lastTimeRef.current = 0;
      }
    };

    const ensureLoop = () => {
      if (rafRef.current === null) {
        lastTimeRef.current = 0;
        rafRef.current = requestAnimationFrame(drawFrame);
      }
    };
    ensureLoopRef.current = ensureLoop;

    ensureLoop();

    return () => {
      ro.disconnect();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

function drawFourPointSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  fillStyle: string
) {
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  const inner = radius * 0.22;
  ctx.moveTo(x, y - radius);
  ctx.quadraticCurveTo(x + inner, y - inner, x + radius, y);
  ctx.quadraticCurveTo(x + inner, y + inner, x, y + radius);
  ctx.quadraticCurveTo(x - inner, y + inner, x - radius, y);
  ctx.quadraticCurveTo(x - inner, y - inner, x, y - radius);
  ctx.closePath();
  ctx.fill();
}
