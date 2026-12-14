import type { KeyboardEvent, MouseEvent } from 'react';
import {
  COFFEE_TABLE_GLOBE,
  FIREPLACE_CONFIG,
  LIVING_ROOM_HEIGHT,
  LIVING_ROOM_WIDTH,
  PRESENTS,
  STOCKINGS,
  TREE_POLYGON_POINTS,
} from '../types/scene';

interface HotspotLayerProps {
  onSwingStocking: (id: string) => void;
  onToggleFireplace: () => void;
  onTogglePresent: (id: string) => void;
  onToggleTree: () => void;
  onOpenSnowGlobe: () => void;
  fireLit: boolean;
  activePresents: Record<string, boolean>;
  treeEnchanted: boolean;
}

const pctToX = (pct: number) => (pct / 100) * LIVING_ROOM_WIDTH;
const pctToY = (pct: number) => (pct / 100) * LIVING_ROOM_HEIGHT;

const treePointsAttr = TREE_POLYGON_POINTS.map(
  ([x, y]) => `${pctToX(x).toFixed(1)},${pctToY(y).toFixed(1)}`
).join(' ');

export function HotspotLayer({
  onSwingStocking,
  onToggleFireplace,
  onTogglePresent,
  onToggleTree,
  onOpenSnowGlobe,
  fireLit,
  activePresents,
  treeEnchanted,
}: HotspotLayerProps) {
  const handleKeyDown = (action: () => void) => (e: KeyboardEvent<SVGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      action();
    }
  };

  const handleClick = (action: () => void) => (e: MouseEvent<SVGElement>) => {
    e.stopPropagation();
    action();
  };

  const fpX = pctToX(FIREPLACE_CONFIG.opening.x);
  const fpY = pctToY(FIREPLACE_CONFIG.opening.y);
  const fpW = pctToX(FIREPLACE_CONFIG.opening.width);
  const fpH = pctToY(FIREPLACE_CONFIG.opening.height);

  const globeCx = pctToX(COFFEE_TABLE_GLOBE.centerX);
  const globeCy = pctToY(COFFEE_TABLE_GLOBE.centerY);
  const globeRx = pctToX(COFFEE_TABLE_GLOBE.sphereRadiusX * 1.25);
  const globeRy = pctToY(COFFEE_TABLE_GLOBE.height * 0.52);

  return (
    <svg
      viewBox={`0 0 ${LIVING_ROOM_WIDTH} ${LIVING_ROOM_HEIGHT}`}
      className="absolute inset-0 h-full w-full select-none"
      aria-label="Interactive Christmas living room objects"
    >
      <defs>
        <radialGradient id="hover-tree-glow" cx="50%" cy="55%" r="52%">
          <stop offset="0%" stopColor="rgba(255, 244, 210, 0.14)" />
          <stop offset="70%" stopColor="rgba(210, 238, 255, 0.06)" />
          <stop offset="100%" stopColor="rgba(210, 238, 255, 0)" />
        </radialGradient>
        <radialGradient id="hover-fire-glow" cx="50%" cy="62%" r="50%">
          <stop offset="0%" stopColor="rgba(255, 195, 110, 0.22)" />
          <stop offset="100%" stopColor="rgba(255, 140, 50, 0)" />
        </radialGradient>
        <radialGradient id="hover-stocking-glow" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="rgba(255, 228, 175, 0.2)" />
          <stop offset="100%" stopColor="rgba(255, 180, 120, 0)" />
        </radialGradient>
        <radialGradient id="hover-present-gold" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="rgba(255, 224, 130, 0.28)" />
          <stop offset="100%" stopColor="rgba(255, 190, 75, 0)" />
        </radialGradient>
        <radialGradient id="hover-present-ice" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="rgba(160, 228, 255, 0.28)" />
          <stop offset="100%" stopColor="rgba(110, 200, 255, 0)" />
        </radialGradient>
        <radialGradient id="hover-globe-ice" cx="50%" cy="46%" r="54%">
          <stop offset="0%" stopColor="rgba(175, 235, 255, 0.36)" />
          <stop offset="65%" stopColor="rgba(90, 185, 255, 0.14)" />
          <stop offset="100%" stopColor="rgba(90, 185, 255, 0)" />
        </radialGradient>
      </defs>

      {/* D. Christmas Tree */}
      <polygon
        points={treePointsAttr}
        fill="url(#hover-tree-glow)"
        className="hotspot-shape"
        role="button"
        tabIndex={0}
        aria-label="Christmas tree"
        aria-pressed={treeEnchanted}
        onClick={handleClick(onToggleTree)}
        onKeyDown={handleKeyDown(onToggleTree)}
      />

      {/* B. Fireplace firebox opening */}
      <rect
        x={fpX}
        y={fpY}
        width={fpW}
        height={fpH}
        rx={12}
        ry={12}
        fill="url(#hover-fire-glow)"
        className="hotspot-shape"
        role="button"
        tabIndex={0}
        aria-label="Fireplace"
        aria-pressed={fireLit}
        onClick={handleClick(onToggleFireplace)}
        onKeyDown={handleKeyDown(onToggleFireplace)}
      />

      {/* A. Four independent Christmas stockings using tight polygon contours */}
      {STOCKINGS.map((st) => (
        <polygon
          key={st.id}
          points={st.polygonPx.map(([px, py]) => `${px},${py}`).join(' ')}
          fill="url(#hover-stocking-glow)"
          className="hotspot-shape"
          role="button"
          tabIndex={0}
          aria-label={st.label}
          onClick={handleClick(() => onSwingStocking(st.id))}
          onKeyDown={handleKeyDown(() => onSwingStocking(st.id))}
        />
      ))}

      {/* C. Independent Christmas presents */}
      {PRESENTS.map((pr) => {
        const px = pctToX(pr.x);
        const py = pctToY(pr.y);
        const pw = pctToX(pr.width);
        const ph = pctToY(pr.height);
        return (
          <rect
            key={pr.id}
            x={px}
            y={py}
            width={pw}
            height={ph}
            rx={10}
            ry={10}
            fill={pr.theme === 'gold' ? 'url(#hover-present-gold)' : 'url(#hover-present-ice)'}
            className="hotspot-shape"
            role="button"
            tabIndex={0}
            aria-label={pr.label}
            aria-pressed={Boolean(activePresents[pr.id])}
            onClick={handleClick(() => onTogglePresent(pr.id))}
            onKeyDown={handleKeyDown(() => onTogglePresent(pr.id))}
          />
        );
      })}

      {/* Crystal Snow Globe on coffee table (opens Crystal Snow Globe scene) */}
      <ellipse
        cx={globeCx}
        cy={globeCy + 3}
        rx={globeRx}
        ry={globeRy}
        fill="url(#hover-globe-ice)"
        className="hotspot-shape"
        role="button"
        tabIndex={0}
        aria-label={COFFEE_TABLE_GLOBE.label}
        onClick={handleClick(onOpenSnowGlobe)}
        onKeyDown={handleKeyDown(onOpenSnowGlobe)}
      />
    </svg>
  );
}
