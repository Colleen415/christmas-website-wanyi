import { X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CHRISTMAS_LETTER, TreePhotoItem } from '../data/treeMemories';

interface PhotoLightboxModalProps {
  photos: TreePhotoItem[];
  activeIndex: number | null;
  onClose: () => void;
}

export function PhotoLightboxModal({
  photos,
  activeIndex,
  onClose,
}: PhotoLightboxModalProps) {
  const isOpen = activeIndex !== null && photos[activeIndex] !== undefined;

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || activeIndex === null) return null;

  const photo = photos[activeIndex];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020711]/84 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={photo.label}
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90dvh] w-full max-w-lg flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close photo"
          className="absolute -top-11 right-0 inline-flex h-10 w-10 items-center justify-center rounded-full border border-sky-200/25 bg-[#081529] text-sky-100 transition-colors hover:bg-sky-500/20 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Classic Polaroid frame around enlarged photo */}
        <div className="w-full rounded-sm bg-[#faf7f2] p-3 pb-7 shadow-[0_24px_60px_rgba(0,0,0,0.65)] sm:p-4 sm:pb-9">
          <div className="relative flex max-h-[68dvh] w-full items-center justify-center overflow-hidden bg-[#e7e2d9]">
            <img
              src={photo.url}
              alt={photo.label}
              className="max-h-[68dvh] w-full object-contain select-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

interface SnowParticle {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  phase: number;
}

function ModalSnowCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let cssW = window.innerWidth;
    let cssH = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = window.innerWidth;
      cssH = window.innerHeight;
      canvas.width = Math.max(1, Math.round(cssW * dpr));
      canvas.height = Math.max(1, Math.round(cssH * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    const flakes: SnowParticle[] = Array.from({ length: 150 }, (_, i) => ({
      x: Math.random() * cssW,
      y: Math.random() * cssH,
      r: i % 8 === 0 ? 2.4 + Math.random() * 2.2 : 0.9 + Math.random() * 1.8,
      vy: 24 + Math.random() * 44,
      vx: (Math.random() - 0.5) * 14,
      alpha: 0.35 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
      lastTime = now;
      const t = now / 1000;
      const dpr = canvas.width / Math.max(1, cssW);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!prefersReducedMotion) {
          f.y += f.vy * dt;
          f.x += (f.vx + Math.sin(t * 1.1 + f.phase) * 12) * dt;
          if (f.y > cssH + 8) {
            f.y = -8;
            f.x = Math.random() * cssW;
          }
          if (f.x < -10) f.x = cssW + 10;
          if (f.x > cssW + 10) f.x = -10;
        }

        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 2.2);
        grad.addColorStop(0, `rgba(242, 250, 255, ${f.alpha.toFixed(3)})`);
        grad.addColorStop(0.5, `rgba(195, 232, 255, ${(f.alpha * 0.45).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(195, 232, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full"
    />
  );
}

function GoldHollyCorner({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 80 80"
      aria-hidden="true"
      className={`pointer-events-none absolute h-14 w-14 sm:h-16 sm:w-16 ${className}`}
    >
      {/* Fine gold border curve */}
      <path
        d="M8 52 Q8 14 48 10"
        fill="none"
        stroke="#dfb96d"
        strokeWidth="1.2"
        opacity="0.7"
      />
      {/* Pine bough & holly silhouette */}
      <path
        d="M12 58 C18 39, 30 25, 52 14 C40 28, 28 42, 16 60 Z"
        fill="#276348"
        stroke="#d8b467"
        strokeWidth="0.75"
        opacity="0.92"
      />
      <path
        d="M16 46 C17 31, 24 20, 38 10 C32 23, 25 34, 20 46 Z"
        fill="#2f7455"
        stroke="#d8b467"
        strokeWidth="0.65"
        opacity="0.88"
      />
      <path
        d="M21 51 C33 44, 44 34, 57 25 C46 37, 35 46, 23 53 Z"
        fill="#1e513b"
        stroke="#d8b467"
        strokeWidth="0.65"
        opacity="0.88"
      />
      {/* Crimson berries with gold sheen */}
      <circle cx="22" cy="44" r="3.6" fill="#c7323f" />
      <circle cx="28.5" cy="48.5" r="3.2" fill="#dc3f4c" />
      <circle cx="17.5" cy="50.5" r="3" fill="#ad2430" />
      <circle cx="21" cy="42.8" r="1" fill="#ffd9df" opacity="0.7" />
      {/* Gold star & delicate snowflake dots */}
      <path
        d="M54 17 L55.4 20.5 L59 21 L56.2 23.4 L57 27 L54 25 L51 27 L51.8 23.4 L49 21 L52.6 20.5 Z"
        fill="#edd088"
      />
      <circle cx="64" cy="14" r="1.2" fill="#edd088" opacity="0.8" />
      <circle cx="14" cy="64" r="1.2" fill="#edd088" opacity="0.8" />
    </svg>
  );
}

function ChristmasTopGarland() {
  return (
    <svg
      viewBox="0 0 260 36"
      aria-hidden="true"
      className="mx-auto mb-1 h-7 w-52 sm:h-8 sm:w-60"
    >
      <path
        d="M16 14 Q74 28 130 14 Q186 28 244 14"
        fill="none"
        stroke="#dcb669"
        strokeWidth="1.2"
        opacity="0.78"
      />
      {/* Hanging tiny ornaments */}
      <line x1="68" y1="20" x2="68" y2="27" stroke="#dcb669" strokeWidth="1" opacity="0.75" />
      <circle cx="68" cy="29.5" r="3" fill="#c93643" stroke="#e9cb87" strokeWidth="0.8" />
      <line x1="192" y1="20" x2="192" y2="27" stroke="#dcb669" strokeWidth="1" opacity="0.75" />
      <circle cx="192" cy="29.5" r="3" fill="#c93643" stroke="#e9cb87" strokeWidth="0.8" />
      {/* Center 5-point star ornament */}
      <path
        d="M130 4 L132.7 10.2 L139.4 10.9 L134.3 15.3 L135.8 21.8 L130 18.3 L124.2 21.8 L125.7 15.3 L120.6 10.9 L127.3 10.2 Z"
        fill="#f0d38c"
      />
      <circle cx="38" cy="18" r="1.4" fill="#f0d38c" opacity="0.8" />
      <circle cx="222" cy="18" r="1.4" fill="#f0d38c" opacity="0.8" />
    </svg>
  );
}

interface LetterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function LetterModal({ isOpen, onClose }: LetterModalProps) {
  const letterLines = useMemo(
    () => [
      { text: CHRISTMAS_LETTER.salutation, kind: 'salutation' as const },
      ...CHRISTMAS_LETTER.paragraphs.map((text) => ({ text, kind: 'body' as const })),
      { text: CHRISTMAS_LETTER.signature, kind: 'signature' as const },
    ],
    []
  );

  const lineChars = useMemo(
    () => letterLines.map((item) => Array.from(item.text)),
    [letterLines]
  );

  const [cursor, setCursor] = useState<{ lineIdx: number; charIdx: number; done: boolean }>({
    lineIdx: 0,
    charIdx: 0,
    done: false,
  });

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const activeCursorRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (prefersReducedMotion) {
      setCursor({
        lineIdx: lineChars.length - 1,
        charIdx: lineChars[lineChars.length - 1]?.length ?? 0,
        done: true,
      });
      return;
    }

    setCursor({ lineIdx: 0, charIdx: 0, done: false });
  }, [isOpen, lineChars]);

  useEffect(() => {
    if (!isOpen || cursor.done) return;

    const currentChars = lineChars[cursor.lineIdx] ?? [];
    const atLineEnd = cursor.charIdx >= currentChars.length;

    const delay = atLineEnd ? 460 : 68;
    const timer = window.setTimeout(() => {
      setCursor((prev) => {
        if (prev.done) return prev;
        const chars = lineChars[prev.lineIdx] ?? [];
        if (prev.charIdx < chars.length) {
          return { ...prev, charIdx: prev.charIdx + 1 };
        }
        if (prev.lineIdx < lineChars.length - 1) {
          return { lineIdx: prev.lineIdx + 1, charIdx: 0, done: false };
        }
        return { ...prev, done: true };
      });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [isOpen, cursor, lineChars]);

  useEffect(() => {
    if (!isOpen) return;
    if (cursor.done && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
      return;
    }
    activeCursorRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    });
  }, [isOpen, cursor.lineIdx, cursor.charIdx, cursor.done]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030a16]/54 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Christmas Letter"
      onClick={onClose}
    >
      {/* Continuous winter snowfall around the opened Christmas stationery */}
      <ModalSnowCanvas />

      <div
        className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[#dfb96d]/65 bg-gradient-to-b from-[#173f30] via-[#123326] to-[#0d261d] p-2.5 text-[#fbf4e4] shadow-[0_28px_80px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(247,225,168,0.22)] sm:p-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative overflow-hidden rounded-xl border border-[#dfb96d]/40 bg-[radial-gradient(circle_at_top,_rgba(54,128,97,0.26),_transparent_68%)] px-6 pb-8 pt-6 sm:px-9 sm:pb-10 sm:pt-7">
          {/* Gold-trimmed Christmas pine & berry corner ornaments */}
          <GoldHollyCorner className="left-0 top-0" />
          <GoldHollyCorner className="right-0 top-0 -scale-x-100" />
          <GoldHollyCorner className="bottom-0 left-0 -scale-y-100" />
          <GoldHollyCorner className="bottom-0 right-0 scale-x-[-1] scale-y-[-1]" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close letter"
            className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full text-[#e5cfa1]/80 transition-colors hover:bg-white/10 hover:text-[#fff6df] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0d38c]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          {/* Festive gold garland & script heading */}
          <div className="mb-4 text-center">
            <ChristmasTopGarland />
            <p className="letter-header-script text-2xl tracking-wider text-[#f3d997] sm:text-3xl">
              {CHRISTMAS_LETTER.title}
            </p>
            <div className="mx-auto mt-1.5 h-px w-36 bg-gradient-to-r from-transparent via-[#dfb96d]/65 to-transparent" />
          </div>

          {/* Scrollbar-free stationery writing canvas */}
          <div
            ref={scrollContainerRef}
            className="no-scrollbar christmas-stationery-ruled letter-kaiti-font max-h-[58dvh] space-y-4 overflow-y-auto px-2 py-1 text-[18px] leading-[36px] text-[#fcf5e6] scroll-smooth sm:text-[19.5px]"
          >
            {letterLines.map((line, idx) => {
              if (idx > cursor.lineIdx) return null;

              const chars = lineChars[idx];
              const isActiveLine = idx === cursor.lineIdx && !cursor.done;
              const visibleText =
                idx < cursor.lineIdx
                  ? line.text
                  : chars.slice(0, cursor.charIdx).join('');

              if (line.kind === 'salutation') {
                return (
                  <p
                    key={idx}
                    className="text-[20px] font-semibold tracking-wide text-[#f6dc9c] sm:text-[21px]"
                  >
                    <span>{visibleText}</span>
                    {isActiveLine && (
                      <span
                        ref={activeCursorRef}
                        aria-hidden="true"
                        className="ml-0.5 inline-block h-[1.05em] w-[2px] animate-pulse bg-[#f6dc9c]/80 align-text-bottom"
                      />
                    )}
                  </p>
                );
              }

              if (line.kind === 'signature') {
                return (
                  <p
                    key={idx}
                    className="pt-2 text-right text-[20px] font-semibold text-[#f6dc9c] sm:text-[21px]"
                  >
                    <span>{visibleText}</span>
                    {isActiveLine && (
                      <span
                        ref={activeCursorRef}
                        aria-hidden="true"
                        className="ml-0.5 inline-block h-[1.05em] w-[2px] animate-pulse bg-[#f6dc9c]/80 align-text-bottom"
                      />
                    )}
                  </p>
                );
              }

              return (
                <p key={idx} className="min-h-[36px]">
                  <span>{visibleText}</span>
                  {isActiveLine && (
                    <span
                      ref={activeCursorRef}
                      aria-hidden="true"
                      className="ml-0.5 inline-block h-[1.05em] w-[2px] animate-pulse bg-[#f6dc9c]/80 align-text-bottom"
                    />
                  )}
                </p>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
