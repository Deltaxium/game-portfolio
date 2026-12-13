import { REALM_WIDTH, realms } from './realms.js';

const p = (x, y, w, h = 24, type = 'solid') => ({ x, y, w, h, type });

export const platforms = [
  // Awakening — five gated lessons that must be completed in order.
  p(0, 640, 230, 80), p(255, 565, 112), p(400, 640, 82, 80), p(430, 505, 112),
  p(585, 640, 55, 80), p(640, 585, 80, 18, 'tutorial'),
  // Quiet Meadow — The Moonlit Path.
  p(720, 640, 120, 80), p(1010, 555, 160), p(1230, 640, 270, 80),
  p(840, 585, 88, 18, 'hidden'), p(920, 525, 88, 18, 'hidden'), p(990, 465, 88, 18, 'hidden'),
  p(1085, 445, 128, 18, 'moon'),
  // Sleeping City
  p(1500, 640, 320, 80), p(1880, 560, 180), p(2130, 470, 160), p(2370, 380, 160), p(2660, 610, 340, 110),
  p(1810, 440, 90, 18, 'hidden'), p(2290, 560, 90, 18, 'fake'), p(2510, 520, 135, 18, 'stitch'),
  // Painted Ocean
  p(3000, 640, 260, 80), p(3430, 570, 160), p(3740, 470, 160), p(4060, 370, 150), p(4350, 610, 150, 110),
  p(3280, 600, 110, 18, 'dream'), p(3620, 520, 110, 18, 'dream'), p(3950, 420, 100, 18, 'dream'),
  // Marionette District
  p(4500, 640, 290, 80), p(4930, 570, 130), p(5270, 500, 120), p(5660, 430, 130), p(5880, 610, 120, 110),
  p(4790, 470, 90, 18, 'fake'), p(5480, 590, 110, 18, 'hidden'),
  // Broken Cathedral
  p(6000, 640, 260, 80), p(6500, 560, 170), p(6810, 450, 160), p(7130, 350, 150), p(7380, 610, 120, 110),
  p(6270, 600, 190, 18, 'stitch'), p(7000, 560, 100, 18, 'hidden'),
  // Red Forest
  p(7500, 640, 350, 80), p(7930, 570, 150), p(8230, 480, 150), p(8510, 590, 160), p(8820, 610, 180, 110),
  p(7850, 450, 90, 18, 'fake'), p(8400, 390, 100, 18, 'hidden'),
  // Mirror Palace
  p(9000, 640, 300, 80), p(9420, 540, 150), p(9700, 440, 150), p(10000, 540, 150), p(10320, 610, 180, 110),
  p(9310, 600, 90, 18, 'perspective'), p(9600, 590, 90, 18, 'perspective'), p(9900, 590, 90, 18, 'perspective'),
  // Deep Sleep
  p(10500, 640, 260, 80), p(10860, 560, 130), p(11120, 470, 130), p(11370, 370, 130), p(11620, 470, 130), p(11840, 610, 160, 110),
  p(10750, 430, 90, 18, 'fake'), p(11010, 600, 90, 18, 'hidden'), p(11520, 580, 90, 18, 'dream'),
];

export const anchors = [
  { x: 620, y: 510, action: 'reveal', subject: 'awakening bridge', tutorial: true },
  { x: 790, y: 535, action: 'reveal', subject: 'sleeping flower stairs', levelId: 'meadow-01' },
  { x: 1045, y: 505, action: 'pull', subject: 'moon bridge', levelId: 'meadow-01' },
  { x: 1820, y: 390, action: 'reveal', subject: 'window' },
  { x: 2210, y: 330, action: 'gravity', subject: 'elevator' },
  { x: 2740, y: 470, action: 'stitch', subject: 'hallway' },
  { x: 3290, y: 500, action: 'paint', subject: 'blue paint' },
  { x: 3620, y: 420, action: 'pull', subject: 'painted ship' },
  { x: 4000, y: 300, action: 'paint', subject: 'brush stroke' },
  { x: 4740, y: 300, action: 'cut', subject: 'stage strings', grapple: true },
  { x: 5050, y: 260, action: 'pull', subject: 'puppet bridge', grapple: true },
  { x: 5380, y: 220, action: 'cut', subject: 'enemy strings', grapple: true },
  { x: 5700, y: 250, action: 'push', subject: 'curtain', grapple: true },
  { x: 6280, y: 500, action: 'stitch', subject: 'broken nave' },
  { x: 6870, y: 350, action: 'gravity', subject: 'staircase' },
  { x: 7180, y: 250, action: 'reveal', subject: 'stained glass' },
  { x: 7790, y: 420, action: 'calm', subject: 'red fog' },
  { x: 8330, y: 330, action: 'reveal', subject: 'watching trees' },
  { x: 8650, y: 450, action: 'push', subject: 'predator' },
  { x: 9310, y: 500, action: 'perspective', subject: 'first mirror' },
  { x: 9690, y: 360, action: 'echo', subject: 'remembered path' },
  { x: 10040, y: 450, action: 'perspective', subject: 'last mirror' },
  { x: 10780, y: 410, action: 'reveal', subject: 'buried memory' },
  { x: 11300, y: 220, action: 'gravity', subject: 'watcher sky', grapple: true },
  { x: 11600, y: 400, action: 'echo', subject: 'accepted self' },
];

export const gravityZones = [
  { x: 1960, y: 360, w: 440, h: 420 },
  { x: 6900, y: 310, w: 460, h: 480 },
];

export const hazards = [
  { x: 230, y: 680, w: 25, h: 28 }, { x: 367, y: 680, w: 33, h: 28 },
  { x: 482, y: 680, w: 103, h: 28 }, { x: 640, y: 680, w: 80, h: 28 },
  { x: 840, y: 680, w: 170, h: 28 }, { x: 1170, y: 680, w: 60, h: 28 },
  { x: 2050, y: 630, w: 160, h: 20 },
  { x: 3260, y: 650, w: 170, h: 28 }, { x: 4790, y: 650, w: 140, h: 28 },
  { x: 6260, y: 650, w: 240, h: 28 }, { x: 7860, y: 650, w: 70, h: 28 },
  { x: 9300, y: 650, w: 120, h: 28 }, { x: 10760, y: 650, w: 100, h: 28 },
  { x: 10990, y: 650, w: 130, h: 28 }, { x: 11500, y: 650, w: 120, h: 28 },
];

export const checkpoints = [
  { x: 750, y: 570, realmIndex: 0, restingPlace: 'Moonlit Flower' },
  ...realms.slice(1).map((realm, index) => ({
    x: realm.start + 110,
    y: 570,
    realmIndex: index + 1,
  })),
];

export const fragments = realms.map((realm, index) => ({
  x: index === 0 ? 1390 : realm.start + REALM_WIDTH - 170,
  y: index === 0 ? 540 : index % 2 ? 300 : 410,
  id: realm.id,
  emotion: ['Childhood', 'Loneliness', 'Grief', 'Control', 'Faith', 'Fear', 'Identity', 'Hope'][index],
  memory: [
    'A field made endless because going home meant admitting the day was over.',
    'A lit apartment window where someone always waited, even after nobody did.',
    'A picture painted blue to hide the shape of a goodbye.',
    'Strings tied willingly, because being controlled felt safer than choosing.',
    'A prayer repeated after belief had already broken.',
    'Footsteps in the woods that matched your own because they were your own.',
    'A reflection practiced smiling before you learned how.',
    'The first morning you chose to wake instead of disappear.',
  ][index],
}));

export const enemies = [
  { x: 1285, y: 570, type: 'faceless', levelId: 'meadow-01', required: true },
  { x: 1700, y: 580, type: 'faceless' }, { x: 2790, y: 540, type: 'hand' },
  { x: 3860, y: 410, type: 'mask' }, { x: 5710, y: 360, type: 'puppet' },
  { x: 7200, y: 285, type: 'angel' }, { x: 8100, y: 520, type: 'eyes' },
  { x: 8640, y: 530, type: 'predator' }, { x: 9750, y: 380, type: 'reflection' },
  { x: 11180, y: 400, type: 'watcher' },
];
