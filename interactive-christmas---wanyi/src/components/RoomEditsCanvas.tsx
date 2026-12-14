import { useEffect, useRef } from 'react';
import {
  CAROUSEL_PATCH,
  COFFEE_TABLE_GLOBE,
  CRYSTAL_GLOBE_HEIGHT,
  CRYSTAL_GLOBE_WIDTH,
  LIVING_ROOM_HEIGHT,
  LIVING_ROOM_WIDTH,
  MANTEL_GLOBE_PATCH,
} from '../types/scene';

interface RoomEditsCanvasProps {
  roomImage: HTMLImageElement | null;
  roomLoaded: boolean;
  globeImage: HTMLImageElement | null;
  globeLoaded: boolean;
}

/**
 * Composites two clean localized edits directly onto the living room canvas:
 * 1. Removes the small snow globe from the mantelpiece using surrounding wall/mantel pixels.
 * 2. Replaces the carousel on the coffee table with the uploaded crystal snow globe.
 * Runs only on load/resize (zero animation loop).
 */
export function RoomEditsCanvas({
  roomImage,
  roomLoaded,
  globeImage,
  globeLoaded,
}: RoomEditsCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const compositeBufferRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!roomLoaded || !roomImage) return;

    // Build native 806x507 offscreen buffer for pixel-clean patching
    const buf = document.createElement('canvas');
    buf.width = LIVING_ROOM_WIDTH;
    buf.height = LIVING_ROOM_HEIGHT;
    const bCtx = buf.getContext('2d', { willReadFrequently: true });
    if (!bCtx) return;

    bCtx.drawImage(roomImage, 0, 0, LIVING_ROOM_WIDTH, LIVING_ROOM_HEIGHT);
    const srcImg = bCtx.getImageData(0, 0, LIVING_ROOM_WIDTH, LIVING_ROOM_HEIGHT);
    const px = srcImg.data;

    const getPx = (x: number, y: number): [number, number, number] => {
      const cx = Math.max(0, Math.min(LIVING_ROOM_WIDTH - 1, Math.round(x)));
      const cy = Math.max(0, Math.min(LIVING_ROOM_HEIGHT - 1, Math.round(y)));
      const i = (cy * LIVING_ROOM_WIDTH + cx) * 4;
      return [px[i], px[i + 1], px[i + 2]];
    };

    const setPx = (x: number, y: number, r: number, g: number, b: number, a: number) => {
      const i = (y * LIVING_ROOM_WIDTH + x) * 4;
      px[i] = Math.round(px[i] * (1 - a) + r * a);
      px[i + 1] = Math.round(px[i + 1] * (1 - a) + g * a);
      px[i + 2] = Math.round(px[i + 2] * (1 - a) + b * a);
    };

    // 1. Seamlessly remove the old snow globe on the mantelpiece
    {
      const { xPx, yPx, wPx, hPx } = MANTEL_GLOBE_PATCH;
      for (let ly = 0; ly < hPx; ly++) {
        const gy = yPx + ly;
        const vFade = Math.min(1, ly / 3, (hPx - 1 - ly) / 3);
        const [lr, lg, lb] = getPx(xPx - 3, gy);
        const [rr, rg, rb] = getPx(xPx + wPx + 2, gy);
        for (let lx = 0; lx < wPx; lx++) {
          const gx = xPx + lx;
          const hFade = Math.min(1, lx / 3, (wPx - 1 - lx) / 3);
          const t = lx / Math.max(1, wPx - 1);
          // Blend left/right wall columns with slight organic film grain
          const grain = ((gx * 17 + gy * 31) % 5) - 2;
          const ir = Math.max(0, Math.min(255, lr * (1 - t) + rr * t + grain * 0.4));
          const ig = Math.max(0, Math.min(255, lg * (1 - t) + rg * t + grain * 0.4));
          const ib = Math.max(0, Math.min(255, lb * (1 - t) + rb * t + grain * 0.4));
          setPx(gx, gy, ir, ig, ib, Math.min(vFade, hFade));
        }
      }
    }

    // 2. Seamlessly erase the carousel on the coffee table
    {
      const { xPx, yPx, wPx, hPx } = CAROUSEL_PATCH;
      for (let ly = 0; ly < hPx; ly++) {
        const gy = yPx + ly;
        const vFade = Math.min(1, ly / 4, (hPx - 1 - ly) / 4);
        // Sample clean dark backdrop above/right/left depending on height
        const [lr, lg, lb] = getPx(xPx - 2, gy);
        const [rr, rg, rb] = getPx(xPx + wPx + 2, gy);
        const [tr, tg, tb] = getPx(xPx + Math.floor(wPx * 0.5), yPx - 3);
        const [br, bg, bb] = getPx(xPx + Math.floor(wPx * 0.5), yPx + hPx + 2);

        for (let lx = 0; lx < wPx; lx++) {
          const gx = xPx + lx;
          const hFade = Math.min(1, lx / 4, (wPx - 1 - lx) / 4);
          const tx = lx / Math.max(1, wPx - 1);
          const ty = ly / Math.max(1, hPx - 1);

          // Upper region blends mostly from clean background above + right; lower region blends tabletop surface
          const horizR = lr * (1 - tx) * 0.25 + rr * (0.75 + tx * 0.25);
          const horizG = lg * (1 - tx) * 0.25 + rg * (0.75 + tx * 0.25);
          const horizB = lb * (1 - tx) * 0.25 + rb * (0.75 + tx * 0.25);

          const vertR = tr * (1 - ty) + br * ty;
          const vertG = tg * (1 - ty) + bg * ty;
          const vertB = tb * (1 - ty) + bb * ty;

          const ir = horizR * 0.45 + vertR * 0.55;
          const ig = horizG * 0.45 + vertG * 0.55;
          const ib = horizB * 0.45 + vertB * 0.55;

          setPx(gx, gy, ir, ig, ib, Math.min(vFade, hFade));
        }
      }
    }

    bCtx.putImageData(srcImg, 0, 0);

    // 3. Composite the uploaded crystal snow globe cleanly onto the coffee table
    if (globeLoaded && globeImage) {
      const cx = (COFFEE_TABLE_GLOBE.centerX / 100) * LIVING_ROOM_WIDTH;
      const cy = (COFFEE_TABLE_GLOBE.centerY / 100) * LIVING_ROOM_HEIGHT;
      const sphereR = (COFFEE_TABLE_GLOBE.sphereRadiusX / 100) * LIVING_ROOM_WIDTH;

      // Soft ambient icy-blue tabletop glow beneath the globe
      bCtx.save();
      const tableGlow = bCtx.createRadialGradient(
        cx,
        cy + sphereR * 1.15,
        sphereR * 0.1,
        cx,
        cy + sphereR * 1.15,
        sphereR * 1.75
      );
      tableGlow.addColorStop(0, 'rgba(65, 165, 255, 0.32)');
      tableGlow.addColorStop(0.55, 'rgba(35, 110, 210, 0.14)');
      tableGlow.addColorStop(1, 'rgba(20, 60, 130, 0)');
      bCtx.fillStyle = tableGlow;
      bCtx.beginPath();
      bCtx.ellipse(cx, cy + sphereR * 1.15, sphereR * 1.75, sphereR * 0.72, 0, 0, Math.PI * 2);
      bCtx.fill();

      // Contact shadow directly under the pedestal
      bCtx.fillStyle = 'rgba(4, 5, 8, 0.72)';
      bCtx.beginPath();
      bCtx.ellipse(cx, cy + sphereR * 1.12, sphereR * 0.98, sphereR * 0.34, 0, 0, Math.PI * 2);
      bCtx.fill();

      // Dark circular stand base matching the globe's wooden/obsidian pedestal
      const baseGrad = bCtx.createLinearGradient(
        cx - sphereR * 0.85,
        cy + sphereR * 0.7,
        cx + sphereR * 0.85,
        cy + sphereR * 1.15
      );
      baseGrad.addColorStop(0, '#141720');
      baseGrad.addColorStop(0.45, '#262b36');
      baseGrad.addColorStop(1, '#0b0c10');

      bCtx.fillStyle = baseGrad;
      bCtx.beginPath();
      bCtx.ellipse(cx, cy + sphereR * 0.98, sphereR * 0.86, sphereR * 0.3, 0, 0, Math.PI * 2);
      bCtx.fill();

      bCtx.fillStyle = '#181c24';
      bCtx.beginPath();
      bCtx.ellipse(cx, cy + sphereR * 0.8, sphereR * 0.76, sphereR * 0.24, 0, 0, Math.PI * 2);
      bCtx.fill();

      // Clipped circular glass sphere from the uploaded crystal globe photo
      // Center of sphere in 1526x1080 image: (0.502, 0.470), radius ~ 0.198 * width (cleanly inside the fuzz)
      const srcCx = 0.502 * CRYSTAL_GLOBE_WIDTH;
      const srcCy = 0.474 * CRYSTAL_GLOBE_HEIGHT;
      const srcR = 0.196 * CRYSTAL_GLOBE_WIDTH;

      bCtx.save();
      bCtx.beginPath();
      bCtx.arc(cx, cy, sphereR, 0, Math.PI * 2);
      bCtx.clip();

      bCtx.drawImage(
        globeImage,
        srcCx - srcR,
        srcCy - srcR,
        srcR * 2,
        srcR * 2,
        cx - sphereR,
        cy - sphereR,
        sphereR * 2,
        sphereR * 2
      );

      // Subtle rim darkening at the very edge for realistic room integration
      const rimShade = bCtx.createRadialGradient(
        cx,
        cy,
        sphereR * 0.72,
        cx,
        cy,
        sphereR
      );
      rimShade.addColorStop(0, 'rgba(10, 20, 40, 0)');
      rimShade.addColorStop(0.85, 'rgba(12, 24, 48, 0.18)');
      rimShade.addColorStop(1, 'rgba(8, 16, 32, 0.45)');
      bCtx.fillStyle = rimShade;
      bCtx.fillRect(cx - sphereR, cy - sphereR, sphereR * 2, sphereR * 2);

      // Crisp specular glass highlight on top-left curve
      const spec = bCtx.createRadialGradient(
        cx - sphereR * 0.38,
        cy - sphereR * 0.42,
        0,
        cx - sphereR * 0.38,
        cy - sphereR * 0.42,
        sphereR * 0.55
      );
      spec.addColorStop(0, 'rgba(225, 245, 255, 0.42)');
      spec.addColorStop(0.5, 'rgba(190, 230, 255, 0.12)');
      spec.addColorStop(1, 'rgba(190, 230, 255, 0)');
      bCtx.fillStyle = spec;
      bCtx.fillRect(cx - sphereR, cy - sphereR, sphereR * 2, sphereR * 2);

      bCtx.restore();

      // Delicate thin glass edge ring
      bCtx.strokeStyle = 'rgba(175, 225, 255, 0.35)';
      bCtx.lineWidth = 0.9;
      bCtx.beginPath();
      bCtx.arc(cx, cy, sphereR - 0.4, 0, Math.PI * 2);
      bCtx.stroke();

      bCtx.restore();
    }

    compositeBufferRef.current = buf;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.clientWidth || LIVING_ROOM_WIDTH;
      const cssH = canvas.clientHeight || LIVING_ROOM_HEIGHT;
      const tw = Math.max(1, Math.round(cssW * dpr));
      const th = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      const ctx = canvas.getContext('2d');
      if (ctx && compositeBufferRef.current) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, tw, th);
        ctx.drawImage(compositeBufferRef.current, 0, 0, tw, th);
      }
    };

    render();
    const ro = new ResizeObserver(render);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [roomLoaded, roomImage, globeLoaded, globeImage]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
