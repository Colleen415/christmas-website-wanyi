export type SceneId = 'living-room' | 'snow-globe' | 'particle-tree';

export type SceneTransitionState =
  | 'idle'
  | 'entering-globe'
  | 'exiting-globe'
  | 'revealing-tree';

export interface SceneManagerState {
  currentScene: SceneId;
  transitionState: SceneTransitionState;
  hasTreeFormed: boolean;
}

export interface StockingConfig {
  id: string;
  label: string;
  /** Bounding box in % of image width/height */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Pivot hook point in % of image width/height */
  pivotX: number;
  pivotY: number;
  /** Background surface behind stocking for seamless texture infill */
  backdrop: 'cream' | 'brick';
  /** Tight polygon contour in native 806x507 pixel coordinates */
  polygonPx: Array<[number, number]>;
}

export interface PresentConfig {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  theme: 'gold' | 'ice';
}


const ASSET_BASE = `${import.meta.env.BASE_URL}assets/aistudio/`;

export const LIVING_ROOM_IMAGE_SRC =
  `${ASSET_BASE}Screenshot_2026-12-10_222558_0778faf2.png`;
export const LIVING_ROOM_WIDTH = 806;
export const LIVING_ROOM_HEIGHT = 507;

export const CRYSTAL_GLOBE_IMAGE_SRC =
  `${ASSET_BASE}________1_____________86f5bb7b.jpg`;
export const CRYSTAL_GLOBE_WIDTH = 1526;
export const CRYSTAL_GLOBE_HEIGHT = 1080;

export const BGM_AUDIO_SRC =
  `${ASSET_BASE}Christmas_Music_by_Infraction___Christmas_Instrumental__No_Copyright_Music____Countdown_128k_b8bb2171.mp3`;

/**
 * Region of the old small snow globe on the mantelpiece to remove cleanly.
 */
export const MANTEL_GLOBE_PATCH = {
  xPx: 416,
  yPx: 206,
  wPx: 30,
  hPx: 23,
};

/**
 * Region of the carousel on the coffee table (inside the pink box) to replace
 * with the uploaded crystal snow globe.
 */
export const CAROUSEL_PATCH = {
  xPx: 550,
  yPx: 374,
  wPx: 45,
  hPx: 57,
};

/**
 * Placement & hotspot of the crystal snow globe on the coffee table (in % of 806x507).
 */
export const COFFEE_TABLE_GLOBE = {
  id: 'crystal-snow-globe',
  label: 'Crystal snow globe',
  x: 68.4,
  y: 74.8,
  width: 5.4,
  height: 9.8,
  centerX: 71.1,
  centerY: 79.2,
  sphereRadiusX: 2.35,
};

/**
 * Four hanging Christmas stockings calibrated to the 806x507 living room image
 * with tight pixel-accurate silhouette polygons so surrounding bricks/mantel never move.
 */
export const STOCKINGS: StockingConfig[] = [
  {
    id: 'stocking-1',
    label: 'Left mantel stocking',
    x: 45.9,
    y: 48.0,
    width: 3.6,
    height: 10.0,
    pivotX: 48.2,
    pivotY: 48.3,
    backdrop: 'cream',
    polygonPx: [
      [383, 244],
      [395, 244],
      [395, 255],
      [390, 260],
      [387, 279],
      [394, 285],
      [393, 291],
      [382, 292],
      [373, 288],
      [371, 281],
      [374, 268],
      [377, 256],
      [382, 253],
    ],
  },
  {
    id: 'stocking-2',
    label: 'Center-left patterned stocking',
    x: 52.3,
    y: 48.3,
    width: 4.1,
    height: 12.1,
    pivotX: 54.9,
    pivotY: 48.7,
    backdrop: 'brick',
    polygonPx: [
      [436, 246],
      [451, 246],
      [451, 258],
      [445, 264],
      [441, 286],
      [451, 293],
      [449, 300],
      [435, 303],
      [424, 301],
      [423, 292],
      [426, 272],
      [429, 259],
      [436, 257],
    ],
  },
  {
    id: 'stocking-3',
    label: 'Center-right mantel stocking',
    x: 60.4,
    y: 48.3,
    width: 3.6,
    height: 9.7,
    pivotX: 62.2,
    pivotY: 48.6,
    backdrop: 'brick',
    polygonPx: [
      [496, 246],
      [509, 246],
      [509, 257],
      [508, 268],
      [505, 279],
      [513, 286],
      [511, 291],
      [502, 292],
      [492, 287],
      [489, 280],
      [491, 266],
      [495, 257],
    ],
  },
  {
    id: 'stocking-4',
    label: 'Right mantel stocking',
    x: 67.3,
    y: 48.1,
    width: 4.6,
    height: 12.4,
    pivotX: 69.2,
    pivotY: 48.5,
    backdrop: 'cream',
    polygonPx: [
      [551, 245],
      [565, 245],
      [565, 258],
      [565, 276],
      [565, 288],
      [577, 294],
      [575, 302],
      [562, 303],
      [549, 301],
      [545, 293],
      [546, 274],
      [548, 257],
    ],
  },
];

/**
 * Fireplace opening & flame center calibrated to the 806x507 living room image.
 * Strictly bounded above the sleeping cat on the cushion (y >= 75.8%).
 */
export const FIREPLACE_CONFIG = {
  id: 'fireplace',
  label: 'Fireplace',
  opening: {
    x: 50.4,
    y: 57.6,
    width: 16.2,
    height: 17.6,
  },
  flameCore: {
    x: 58.6,
    y: 69.8,
    radiusX: 5.8,
    radiusY: 6.4,
  },
};

/**
 * Wrapped Christmas presents positioned around the tree, hearth, and side table.
 */
export const PRESENTS: PresentConfig[] = [
  {
    id: 'present-1',
    label: 'Plaid gift stack under teddy bear',
    x: 18.0,
    y: 78.4,
    width: 7.8,
    height: 12.0,
    theme: 'gold',
  },
  {
    id: 'present-2',
    label: 'Dark tartan present under tree',
    x: 26.2,
    y: 78.6,
    width: 4.8,
    height: 7.5,
    theme: 'ice',
  },
  {
    id: 'present-3',
    label: 'Center ribboned present under tree',
    x: 31.3,
    y: 80.2,
    width: 4.6,
    height: 6.0,
    theme: 'gold',
  },
  {
    id: 'present-4',
    label: 'Gift beside drum and mouse',
    x: 36.6,
    y: 77.4,
    width: 4.6,
    height: 5.8,
    theme: 'ice',
  },
  {
    id: 'present-5',
    label: 'Gift stack beside fireplace',
    x: 64.2,
    y: 75.0,
    width: 4.0,
    height: 12.0,
    theme: 'gold',
  },
  {
    id: 'present-6',
    label: 'Back gift on right floor',
    x: 88.2,
    y: 83.6,
    width: 5.8,
    height: 6.2,
    theme: 'ice',
  },
  {
    id: 'present-7',
    label: 'Foreground ribboned gift on right floor',
    x: 90.6,
    y: 87.4,
    width: 8.6,
    height: 8.6,
    theme: 'gold',
  },
];

/**
 * Conical polygon points (in % of width/height) matching the Christmas tree & star topper.
 */
export const TREE_POLYGON_POINTS: Array<[number, number]> = [
  [32.3, 10.6],
  [35.0, 17.5],
  [41.5, 42.0],
  [46.8, 72.5],
  [43.8, 77.0],
  [18.2, 77.2],
  [17.4, 71.0],
  [23.2, 43.0],
  [29.8, 17.5],
];

/**
 * 102 actual light cluster positions [x%, y%] extracted directly from the original photograph.
 */
export const TREE_LIGHT_POINTS: Array<[number, number]> = [
  [32.26, 13.81], [33.0, 26.23], [31.14, 27.42], [35.24, 29.78], [31.89, 31.56],
  [35.24, 31.56], [34.12, 32.74], [32.63, 34.52], [34.12, 35.11], [37.1, 36.29],
  [28.16, 36.88], [33.75, 36.88], [30.02, 38.66], [33.37, 38.66], [27.05, 39.25],
  [35.24, 39.25], [38.59, 39.84], [33.37, 40.43], [28.54, 41.03], [25.93, 41.62],
  [38.96, 41.62], [32.26, 42.8], [37.1, 43.39], [25.93, 43.98], [35.61, 43.98],
  [39.7, 45.17], [29.65, 45.76], [36.35, 45.76], [32.63, 46.94], [40.07, 46.94],
  [24.44, 47.53], [27.05, 47.53], [31.51, 48.13], [35.61, 48.13], [40.45, 48.72],
  [24.44, 49.31], [29.65, 49.31], [33.75, 49.9], [27.42, 51.08], [37.1, 51.08],
  [41.56, 51.08], [24.81, 52.27], [29.28, 52.27], [27.79, 52.86], [40.45, 52.86],
  [42.31, 53.45], [24.81, 54.04], [34.12, 54.04], [37.84, 54.04], [22.58, 55.23],
  [36.72, 55.23], [27.42, 55.82], [34.12, 55.82], [25.93, 56.41], [37.84, 56.41],
  [42.31, 56.41], [21.84, 57.0], [31.89, 57.0], [35.24, 57.0], [24.44, 57.59],
  [40.82, 57.59], [21.84, 58.78], [41.94, 58.78], [36.35, 59.37], [25.19, 59.96],
  [40.07, 59.96], [23.33, 60.55], [32.63, 60.55], [41.94, 60.55], [43.8, 60.55],
  [21.46, 61.74], [38.59, 62.33], [42.68, 62.33], [22.58, 62.92], [20.35, 63.51],
  [27.42, 63.51], [25.56, 64.1], [21.84, 65.29], [23.33, 65.88], [28.54, 65.88],
  [25.93, 66.47], [32.63, 66.47], [37.1, 66.47], [41.94, 66.47], [43.8, 66.47],
  [24.44, 67.06], [22.95, 67.65], [30.02, 67.65], [19.98, 68.24], [18.49, 68.84],
  [21.84, 69.43], [41.19, 69.43], [44.54, 69.43], [25.93, 70.02], [28.54, 70.61],
  [22.58, 71.79], [37.47, 71.79], [40.07, 71.79], [25.56, 72.39], [35.24, 72.39],
  [28.16, 72.98], [30.77, 72.98],
];
