// Aurora Ridge Grand Prix — every tuning number and colour in one place.
// The world is a 2400 x 1600 track map; the renderer follows the player with a
// camera, so no rule below depends on the screen size.

export const STEP = 1 / 60;
export const TOTAL_LAPS = 3;
export const WORLD = { width: 2400, height: 1600 };
export const VIEW = { width: 1280, height: 800 };

export const TRACK = {
  width: 150,
  halfWidth: 75,
  samples: 1400,
  // Centreline control points, clockwise. A long main straight, a fast
  // right-hander, a hairpin, an S-bend and a sweeping last corner home.
  points: [
    [420, 420], [900, 300], [1420, 290], [1880, 380], [2050, 640],
    [1980, 980], [1720, 1180], [1620, 1380], [1180, 1420], [820, 1300],
    [560, 1420], [330, 1180], [300, 820], [340, 560],
  ],
  // Boost pads: progress fractions where a glowing strip crosses the road.
  boosts: [0.08, 0.42, 0.71],
};

export const CAR = {
  length: 46,
  width: 24,
  accel: 620,
  brake: 900,
  reverseAccel: 320,
  maxSpeed: 560,
  maxReverse: 160,
  drag: 0.55,
  offTrackDrag: 2.6,
  grip: 7.5,
  driftGrip: 2.2,
  steer: 2.8,
  driftSteer: 3.6,
};

// Four drivers: the player plus three AI rivals, each with a colour, a
// silhouette accent and a driving style the AI actually uses.
export const DRIVERS = [
  { name: 'You', short: 'YOU', color: '#ffcf3f', dark: '#c78d00', topSpeed: 560, accel: 620, cornering: 1.0, aggression: 0.5, lane: 0 },
  { name: 'Mara Voss', short: 'VOS', color: '#ff5a5a', dark: '#a41f1f', topSpeed: 548, accel: 600, cornering: 0.96, aggression: 0.8, lane: -26 },
  { name: 'Kenji Ito', short: 'ITO', color: '#4fc3f7', dark: '#146a94', topSpeed: 566, accel: 590, cornering: 1.04, aggression: 0.6, lane: 24 },
  { name: 'Lena Falk', short: 'FLK', color: '#7ee787', dark: '#2c7a35', topSpeed: 540, accel: 640, cornering: 0.9, aggression: 0.9, lane: -8 },
];

export const PALETTE = {
  grassLight: '#3f7a3a',
  grassDark: '#356b31',
  grassEdge: '#2c5c28',
  asphalt: '#3a3f46',
  asphaltEdge: '#2b2f36',
  kerbRed: '#d8443c',
  kerbWhite: '#f2ede2',
  line: '#f5f1e6',
  boost: '#37e0c8',
  boostGlow: '#9ff5e6',
  dirt: '#8a6a44',
  tree: '#1e4d24',
  treeLight: '#2f7a35',
  rock: '#6b7280',
  panel: '#10151d',
  panelEdge: '#2a3442',
  text: '#f4f6f8',
  muted: '#9aa7b5',
  accent: '#ffcf3f',
  danger: '#ff5a5a',
  ok: '#7ee787',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const FONT_DISPLAY = '"Arial Black", "Segoe UI", system-ui, sans-serif';
