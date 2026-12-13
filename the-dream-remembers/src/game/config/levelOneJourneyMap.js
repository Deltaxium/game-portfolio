export const journeyElevationAscii = `The Moonlit Path - continuous geography
 high |                                                              Windflower Rise        Garden Summit      Last Meadow
      |                                                          __/^^^|^^^|^^^\\__      __/^^|^^\\__       _/^^^E -> level 2 canopy
      | Sleeping Valley       Broken Ridge        Moon Chasm    /   upper shelf     \\____/          \\______/^
 mid  |____|__|__|____      __|__       __|__   __/~~~|~~~|~~~\\__  Faceless Garden terraces
 low  | start roots tree|__| rubble|___| rebuild| ravine moon  \\__ Memory Hollow gate __ Orchard canopy \\__ Silent Pond basin
       root terraces      descend/rebuild shelves  cross/rise      fight/drop       rest/remember     branch      reflect    rise   reprise   fracture`;

const section = (id, name, start, end, verb, floorKey, tint, bgTint, landmarkKey, review) => ({
  id,
  name,
  shortTitle: name.toUpperCase(),
  start,
  end,
  terrainVerb: verb,
  floorKey,
  tint,
  bgTint,
  landmarkKey,
  review,
});

export const journeyRooms = [
  section('sleeping-valley', 'Sleeping Valley', 0, 1850, 'wake, reveal, climb', 'floor-sleeping-meadow', 0x8be9ff, 0x223866, 'forge-room1-dream-tree', {
    rating: 'Safe first climb',
    beginning: 'Start low on a flat valley shelf with the dream tree overlapping the route.',
    climax: 'Reveal blooms root and flower terraces around the tree instead of one incline.',
    exit: 'The final shelf finishes above the start and begins cracking into ridge stone.',
  }),
  section('broken-ridge', 'Broken Ridge', 1850, 3650, 'descend, rebuild, climb', 'floor-broken-moonstone', 0x78d7ff, 0x4a5678, 'forge-room2-distant-arch', {
    rating: 'First real terrain change',
    beginning: 'A high grassy ledge drops into broken stair slabs.',
    climax: 'Reveal restores missing stone-flower steps after a rubble descent.',
    exit: 'The climb returns to a cliff edge above the chasm.',
  }),
  section('moon-chasm', 'Moon Chasm', 3650, 5350, 'pull, cross, rise', 'floor-broken-moonstone', 0xcfd8ff, 0x17213d, 'forge-pull-moon-landmark', {
    rating: 'First wow beat',
    beginning: 'The path ends at a huge visible ravine.',
    climax: 'Pull solidifies moon platforms upward and across.',
    exit: 'The opposite cliff is slightly higher and darker.',
  }),
  section('faceless-garden', 'Faceless Garden', 5350, 7050, 'enter, fight, release', 'floor-corrupt-thorns', 0xff4fa3, 0x130b1f, 'forge-faceless-garden-landmark', {
    rating: 'First tactical combat space',
    beginning: 'Moonlight narrows into a crooked garden threshold.',
    climax: 'Fight across upper and lower terraces with a reveal escape lane.',
    exit: 'A local gate opens downward into a quiet hollow.',
  }),
  section('memory-hollow', 'Memory Hollow', 7050, 8700, 'descend, rest, remember', 'floor-sleeping-meadow', 0xd9f4ff, 0x1d2c50, 'forge-field-kept-landmark', {
    rating: 'Breather basin',
    beginning: 'The player descends after combat into a cupped valley.',
    climax: 'Resting flower and memory pickup sit on the main basin route before a memory-root gate.',
    exit: 'The collected memory opens the hollow wall as roots thicken into orchard shade.',
  }),
  section('forgotten-orchard', 'Forgotten Orchard', 8700, 10650, 'choose, climb, rejoin', 'floor-pond-orchard-root', 0x8be9ff, 0x173c3d, 'forge-forgotten-orchard-landmark', {
    rating: 'First route split',
    beginning: 'Lower roots continue safely while upper branches are visible.',
    climax: 'Reveal opens the upper branch route and secret memory.',
    exit: 'Both routes rejoin above a pond drop.',
  }),
  section('silent-pond', 'Silent Pond', 10650, 12350, 'drop, reflect, climb', 'floor-pond-orchard-root', 0x75d8ff, 0x071426, 'forge-silent-pond-landmark', {
    rating: 'Prettiest low point',
    beginning: 'Orchard roots slope into a reflective basin.',
    climax: 'Pull and Reveal combine over water and thorns.',
    exit: 'Reeds become tall stems as the route climbs out.',
  }),
  section('windflower-rise', 'Windflower Rise', 12350, 14550, 'rise, ride, summit', 'floor-sleeping-meadow', 0xff95d8, 0x243a70, 'forge-windflower-rise-landmark', {
    rating: 'Vertical break from hallway structure',
    beginning: 'The camera follows upward from pond reeds into giant stems.',
    climax: 'Petal platforms and revealed supports carry the player high.',
    exit: 'The player emerges on a corrupted high cliff.',
  }),
  section('garden-summit', 'Faceless Garden Summit', 14550, 16250, 'reprise, combine, unlock', 'floor-corrupt-thorns', 0xff3f8f, 0x19091f, 'forge-faceless-reprise-landmark', {
    rating: 'High-altitude combat reprise',
    beginning: 'The earlier garden returns as corrupted shrine platforms.',
    climax: 'Reveal, Pull, petals, and enemies overlap across elevations.',
    exit: 'Corruption thins into the final meadow climb.',
  }),
  section('last-meadow', 'The Last Meadow', 16250, 18380, 'recall, gather, leave', 'floor-broken-moonstone', 0xc77dff, 0x120a2a, 'forge-last-meadow-landmark', {
    rating: 'Highest endpoint and Level 2 handoff',
    beginning: 'A final slope toward a giant fracture tree.',
    climax: 'Reveal, Pull, petals, final enemy, memory, awakened fracture.',
    exit: 'Ends high with orchard/canopy silhouettes visible beyond the fracture.',
  }),
];

const p = (x, y, width, height = 46, roomId = 'sleeping-valley', type = 'solid', group = '') => ({
  x, y, width, height, roomId, type, group,
});

const terrainBand = (id, roomId, fill, edge, points, options = {}) => ({
  id,
  roomId,
  fill,
  edge,
  points,
  rootTint: options.rootTint || 0x07101d,
  glow: options.glow || 0x8be9ff,
  alpha: options.alpha || 0.9,
  edgeAsset: options.edgeAsset || 'meadow-edge',
  rootAsset: options.rootAsset || 'hanging-roots',
});

export const journeyTerrainBands = [
  terrainBand('sleeping-valley-ground', 'sleeping-valley', 0x143539, 0x8be9ff, [
    [0, 1136], [390, 1136],
    [390, 1086], [680, 1086],
    [680, 1018], [910, 1018],
    [910, 928], [1140, 928],
    [1140, 836], [1390, 836],
    [1390, 742], [1640, 742],
    [1640, 780], [1850, 780],
  ], { edgeAsset: 'meadow-edge', rootAsset: 'hanging-roots', alpha: 0.94 }),
  terrainBand('broken-ridge-bank', 'broken-ridge', 0x222134, 0x78d7ff, [
    [1850, 782], [2100, 782],
    [2100, 870], [2320, 870],
    [2320, 984], [2580, 984],
    [2580, 1140], [3040, 1140],
    [3040, 1048], [3260, 1048],
    [3260, 942], [3500, 942],
    [3500, 824], [3720, 824],
    [3720, 756], [3960, 756],
  ], { edgeAsset: 'root-lattice', rootAsset: 'forge-room2-rubble', rootTint: 0x170f22, alpha: 0.9 }),
  terrainBand('ridge-overlook-shelf', 'broken-ridge', 0x1a2238, 0x9ae6ff, [
    [3240, 990], [3420, 720], [3600, 650], [3820, 700],
  ], { edgeAsset: 'ravine-arch', rootAsset: 'forge-room2-rubble', rootTint: 0x100b18, alpha: 0.68 }),
  terrainBand('moon-chasm-left-cliff', 'moon-chasm', 0x10192f, 0xcfd8ff, [
    [3900, 858], [4080, 842], [4240, 868], [4380, 992],
  ], { edgeAsset: 'ravine-arch', rootAsset: 'hanging-roots', rootTint: 0x080d19, alpha: 0.86 }),
  terrainBand('moon-chasm-right-cliff', 'moon-chasm', 0x121c33, 0xcfd8ff, [
    [5350, 800], [5540, 734], [5800, 766],
  ], { edgeAsset: 'ravine-arch', rootAsset: 'hanging-roots', rootTint: 0x080d19, alpha: 0.88 }),
  terrainBand('faceless-garden-terraces', 'faceless-garden', 0x130b1f, 0xff4fa3, [
    [5520, 766], [5700, 780], [5790, 836], [6060, 904], [6360, 966], [6660, 868], [6980, 820],
    [7280, 928], [7640, 1008],
  ], { edgeAsset: 'faceless-garden', rootAsset: 'corrupt-root-accent', rootTint: 0x08050d, glow: 0xff6bb5, alpha: 0.9 }),
  terrainBand('memory-hollow-basin', 'memory-hollow', 0x10283d, 0xd9f4ff, [
    [7640, 1008], [7900, 1068], [8180, 1092], [8420, 1062], [8640, 1008], [8980, 930],
  ], { edgeAsset: 'meadow-bank-b', rootAsset: 'dream-moth', rootTint: 0x081322, glow: 0xd9f4ff, alpha: 0.88 }),
  terrainBand('hollow-orchard-preview-roots', 'memory-hollow', 0x0d2230, 0xa7f3ff, [
    [8360, 780], [8580, 720], [8820, 760], [9040, 820],
  ], { edgeAsset: 'root-lattice', rootAsset: 'root-overhang', rootTint: 0x07101d, glow: 0xbdf7ff, alpha: 0.58 }),
  terrainBand('forgotten-orchard-root-road', 'forgotten-orchard', 0x102f2f, 0x8be9ff, [
    [8980, 930], [9320, 976], [9660, 898], [9980, 760],
    [10280, 834], [10650, 980],
  ], { edgeAsset: 'root-lattice', rootAsset: 'root-overhang', rootTint: 0x080d16, alpha: 0.92 }),
  terrainBand('silent-pond-left-bank', 'silent-pond', 0x071426, 0x75d8ff, [
    [10650, 1018], [10960, 1096], [11290, 1214],
  ], { edgeAsset: 'meadow-bank-b', rootAsset: 'moon-reed', rootTint: 0x06101c, alpha: 0.84 }),
  terrainBand('silent-pond-right-bank', 'silent-pond', 0x08182a, 0x75d8ff, [
    [12180, 1088], [12470, 1018], [12740, 1088],
  ], { edgeAsset: 'meadow-bank-b', rootAsset: 'moon-reed', rootTint: 0x06101c, alpha: 0.84 }),
  terrainBand('windflower-stem-climb', 'windflower-rise', 0x12343a, 0xff95d8, [
    [12470, 1118], [12780, 1018], [13060, 900], [13340, 770], [13620, 638],
    [13920, 500], [14220, 372], [14550, 520],
  ], { edgeAsset: 'windflower', rootAsset: 'hanging-vine', rootTint: 0x0b1c25, alpha: 0.62 }),
  terrainBand('garden-summit-cliff', 'garden-summit', 0x16091f, 0xff6bb5, [
    [14550, 540], [14860, 708], [15160, 596], [15460, 486], [15760, 650],
    [16060, 518], [16320, 536],
  ], { edgeAsset: 'root-lattice', rootAsset: 'corrupt-root-accent', rootTint: 0x05030a, glow: 0xc77dff, alpha: 0.9 }),
  terrainBand('last-meadow-fracture-climb', 'last-meadow', 0x18102f, 0xc77dff, [
    [16320, 536], [16680, 464], [17000, 386], [17340, 312], [17650, 246],
    [17940, 206], [18380, 238],
  ], { edgeAsset: 'last-meadow-fracture', rootAsset: 'corrupt-root-accent', rootTint: 0x05030a, glow: 0xc77dff, alpha: 0.9 }),
];

export const journeyPlatforms = [
  p(0, 1100, 360), p(430, 1050, 260), p(690, 1000, 170),
  p(780, 900, 170, 34, 'sleeping-valley', 'reveal', 'valley-bloom'),
  p(1010, 812, 170, 34, 'sleeping-valley', 'reveal', 'valley-bloom'),
  p(1160, 704, 170, 30, 'sleeping-valley'),
  p(1240, 722, 180, 34, 'sleeping-valley', 'reveal', 'valley-bloom'),
  p(1460, 668, 190, 34, 'sleeping-valley', 'reveal', 'valley-bloom'),
  p(1660, 736, 190, 46, 'sleeping-valley'),

  p(1850, 736, 260, 46, 'broken-ridge'), p(2120, 828, 220, 44, 'broken-ridge'),
  p(2360, 940, 220, 44, 'broken-ridge'), p(2620, 1096, 420, 44, 'broken-ridge'),
  p(3090, 1030, 180, 38, 'broken-ridge', 'moving'),
  p(3300, 928, 210, 40, 'broken-ridge'),
  p(3480, 640, 170, 32, 'broken-ridge'),
  p(3540, 810, 190, 34, 'broken-ridge', 'reveal', 'ridge-restored'),
  p(3760, 718, 220, 44, 'broken-ridge'),

  p(3960, 820, 360, 46, 'moon-chasm'),
  p(4420, 990, 210, 34, 'moon-chasm', 'moon', 'chasm-moonrise'),
  p(4700, 930, 210, 34, 'moon-chasm', 'moon', 'chasm-moonrise'),
  p(4980, 860, 210, 34, 'moon-chasm', 'moon', 'chasm-moonrise'),
  p(5260, 790, 210, 34, 'moon-chasm', 'moon', 'chasm-moonrise'),
  p(5520, 720, 270, 46, 'moon-chasm'),

  p(5650, 760, 150, 38, 'faceless-garden'),
  p(5790, 810, 250, 46, 'faceless-garden'), p(6070, 900, 230, 44, 'faceless-garden'),
  p(6350, 980, 220, 44, 'faceless-garden'),
  p(6530, 820, 230, 38, 'faceless-garden', 'reveal', 'garden-escape'),
  p(6810, 720, 240, 38, 'faceless-garden', 'reveal', 'garden-escape'),
  p(7080, 860, 260, 46, 'faceless-garden'), p(7360, 970, 270, 44, 'faceless-garden'),

  p(7630, 1040, 280, 46, 'memory-hollow'), p(7940, 1100, 260, 46, 'memory-hollow'),
  p(8150, 930, 180, 34, 'memory-hollow'),
  p(8230, 1085, 250, 46, 'memory-hollow'), p(8500, 1030, 240, 46, 'memory-hollow'),
  p(8580, 800, 190, 32, 'memory-hollow'),
  p(8770, 950, 210, 46, 'memory-hollow'),

  p(8980, 910, 270, 46, 'forgotten-orchard'), p(9270, 980, 250, 46, 'forgotten-orchard'),
  p(9320, 805, 180, 32, 'forgotten-orchard'),
  p(9570, 900, 250, 46, 'forgotten-orchard'), p(9870, 790, 240, 44, 'forgotten-orchard'),
  p(9150, 760, 210, 34, 'forgotten-orchard', 'reveal', 'orchard-canopy'),
  p(9440, 675, 210, 34, 'forgotten-orchard', 'reveal', 'orchard-canopy'),
  p(9740, 590, 220, 34, 'forgotten-orchard', 'reveal', 'orchard-canopy'),
  p(10030, 695, 220, 34, 'forgotten-orchard', 'reveal', 'orchard-canopy'),
  p(10280, 835, 370, 46, 'forgotten-orchard'),

  p(10650, 980, 310, 46, 'silent-pond'), p(10980, 1080, 290, 44, 'silent-pond'),
  p(10990, 875, 170, 32, 'silent-pond'),
  p(11290, 1180, 330, 44, 'silent-pond'),
  p(11680, 1130, 220, 34, 'silent-pond', 'moon', 'pond-reflection'),
  p(11960, 1065, 220, 34, 'silent-pond', 'reveal', 'pond-bloom'),
  p(12230, 980, 240, 44, 'silent-pond'),

  p(12470, 1085, 240, 44, 'windflower-rise'), p(12760, 980, 190, 34, 'windflower-rise', 'petal'),
  p(13030, 870, 190, 34, 'windflower-rise', 'petal'), p(13300, 750, 190, 34, 'windflower-rise', 'petal'),
  p(13580, 620, 200, 34, 'windflower-rise', 'reveal', 'windflower-bloom'),
  p(13880, 485, 200, 34, 'windflower-rise', 'reveal', 'windflower-bloom'),
  p(14180, 360, 260, 42, 'windflower-rise'),
  p(14440, 470, 140, 40, 'windflower-rise'),

  p(14580, 520, 250, 44, 'garden-summit'), p(14870, 700, 230, 40, 'garden-summit'),
  p(15130, 585, 220, 38, 'garden-summit', 'moon', 'summit-moon'),
  p(15420, 475, 220, 38, 'garden-summit', 'reveal', 'summit-escape'),
  p(15720, 640, 250, 44, 'garden-summit'), p(16020, 505, 240, 44, 'garden-summit'),

  p(16260, 520, 230, 46, 'last-meadow'), p(16520, 450, 210, 38, 'last-meadow', 'reveal', 'last-bloom'),
  p(16790, 375, 210, 36, 'last-meadow', 'moon', 'last-moon'),
  p(17060, 305, 210, 34, 'last-meadow', 'petal'),
  p(17320, 250, 230, 34, 'last-meadow', 'petal'),
  p(17610, 205, 250, 42, 'last-meadow'),
  p(17900, 225, 480, 46, 'last-meadow'),
];

export const journeyAnchors = [
  { x: 620, y: 990, roomId: 'sleeping-valley', group: 'valley-bloom', kind: 'reveal', label: 'BLOOM THE ROOT STEPS' },
  { x: 3300, y: 910, roomId: 'broken-ridge', group: 'ridge-restored', kind: 'reveal', label: 'RESTORE THE RIDGE' },
  { x: 4140, y: 770, roomId: 'moon-chasm', group: 'chasm-moonrise', kind: 'moon', label: 'PULL THE MOON BRIDGE' },
  { x: 6200, y: 858, roomId: 'faceless-garden', group: 'garden-escape', kind: 'reveal', label: 'OPEN THE HEDGE LANE' },
  { x: 9080, y: 868, roomId: 'forgotten-orchard', group: 'orchard-canopy', kind: 'reveal', label: 'WAKE THE BRANCHES' },
  { x: 11380, y: 1130, roomId: 'silent-pond', group: 'pond-reflection', kind: 'moon', label: 'REFLECT THE MOON' },
  { x: 11880, y: 1040, roomId: 'silent-pond', group: 'pond-bloom', kind: 'reveal', label: 'BLOOM THE LILIES' },
  { x: 13480, y: 710, roomId: 'windflower-rise', group: 'windflower-bloom', kind: 'reveal', label: 'OPEN THE RISE' },
  { x: 14740, y: 490, roomId: 'garden-summit', group: 'summit-moon', kind: 'moon', label: 'PULL THE HIGH MOON' },
  { x: 15380, y: 528, roomId: 'garden-summit', group: 'summit-escape', kind: 'reveal', label: 'UNFOLD THE SHRINE' },
  { x: 16440, y: 480, roomId: 'last-meadow', group: 'last-bloom', kind: 'reveal', label: 'REMEMBER FLOWERS' },
  { x: 16720, y: 410, roomId: 'last-meadow', group: 'last-moon', kind: 'moon', label: 'REMEMBER MOONLIGHT' },
];

export const journeyRequiredManipulationGroups = [
  'valley-bloom',
  'ridge-restored',
  'chasm-moonrise',
  'garden-escape',
  'pond-reflection',
  'pond-bloom',
  'windflower-bloom',
  'summit-moon',
  'summit-escape',
  'last-bloom',
  'last-moon',
];

export const journeyOptionalManipulationGroups = [
  'orchard-canopy',
];

export const journeyHazards = [
  { x: 910, y: 958, width: 180, height: 40, roomId: 'sleeping-valley', style: 'thorns' },
  { x: 2580, y: 1105, width: 220, height: 38, roomId: 'broken-ridge', style: 'crystal' },
  { x: 4530, y: 1110, width: 740, height: 50, roomId: 'moon-chasm', style: 'ravine' },
  { x: 6180, y: 1006, width: 240, height: 42, roomId: 'faceless-garden', style: 'corrupt' },
  { x: 11280, y: 1220, width: 340, height: 44, roomId: 'silent-pond', style: 'ravine' },
  { x: 14870, y: 740, width: 250, height: 40, roomId: 'garden-summit', style: 'corrupt' },
];

export const journeyEnemies = [
  { x: 6250, y: 850, type: 'faceless', roomId: 'faceless-garden', patrol: 210 },
  { x: 7180, y: 840, type: 'hand', roomId: 'faceless-garden', patrol: 170 },
  { x: 9840, y: 740, type: 'faceless', roomId: 'forgotten-orchard', patrol: 180 },
  { x: 12100, y: 930, type: 'hand', roomId: 'silent-pond', patrol: 170 },
  { x: 15020, y: 560, type: 'mask', roomId: 'garden-summit', patrol: 190 },
  { x: 15880, y: 460, type: 'hand', roomId: 'garden-summit', patrol: 160 },
  { x: 17780, y: 160, type: 'mask', roomId: 'last-meadow', patrol: 180 },
];

export const journeyDecor = [
  { x: 840, y: 900, key: 'forge-room1-dream-tree', roomId: 'sleeping-valley', scale: 0.68, depth: -2 },
  { x: 1180, y: 750, key: 'root-overhang', roomId: 'sleeping-valley', scale: 0.54, depth: -1 },
  { x: 1360, y: 620, key: 'forge-moonflower-arch', roomId: 'sleeping-valley', scale: 0.44, depth: -3 },
  { x: 2650, y: 890, key: 'forge-room2-broken-stair', roomId: 'broken-ridge', scale: 0.5, depth: -2 },
  { x: 3560, y: 590, key: 'forge-room2-distant-arch', roomId: 'broken-ridge', scale: 0.55, depth: -4 },
  { x: 3860, y: 655, key: 'forge-pull-moon-landmark', roomId: 'broken-ridge', scale: 0.42, depth: -5 },
  { x: 4920, y: 585, key: 'forge-pull-moon-landmark', roomId: 'moon-chasm', scale: 0.76, depth: -5 },
  { x: 5620, y: 620, key: 'forge-faceless-garden-landmark', roomId: 'moon-chasm', scale: 0.4, depth: -5 },
  { x: 6860, y: 660, key: 'forge-faceless-garden-landmark', roomId: 'faceless-garden', scale: 0.66, depth: -4 },
  { x: 7720, y: 880, key: 'forge-field-kept-landmark', roomId: 'faceless-garden', scale: 0.36, depth: -5 },
  { x: 8240, y: 855, key: 'forge-field-kept-landmark', roomId: 'memory-hollow', scale: 0.58, depth: -4 },
  { x: 8890, y: 740, key: 'forge-forgotten-orchard-landmark', roomId: 'memory-hollow', scale: 0.38, depth: -5 },
  { x: 9480, y: 700, key: 'forge-forgotten-orchard-landmark', roomId: 'forgotten-orchard', scale: 0.72, depth: -4 },
  { x: 11520, y: 945, key: 'forge-silent-pond-landmark', roomId: 'silent-pond', scale: 0.66, depth: -5 },
  { x: 13660, y: 315, key: 'forge-windflower-rise-landmark', roomId: 'windflower-rise', scale: 0.82, depth: -5 },
  { x: 15340, y: 380, key: 'forge-faceless-reprise-landmark', roomId: 'garden-summit', scale: 0.68, depth: -4 },
  { x: 17860, y: 55, key: 'forge-last-meadow-landmark', roomId: 'last-meadow', scale: 0.78, depth: -5 },
];

export const journeyCheckpoints = [
  { x: 8040, y: 1000, roomId: 'memory-hollow', label: 'RESTING FLOWER' },
  { x: 14280, y: 315, roomId: 'windflower-rise', label: 'HIGH BLOOM' },
];

export const journeyGates = [
  { x: 7600, y: 760, width: 22, height: 280, roomId: 'faceless-garden', requiresRoomId: 'faceless-garden', label: 'THE GARDEN LISTENS' },
  { x: 8660, y: 770, width: 22, height: 250, roomId: 'memory-hollow', requiresMemory: true, label: 'THE HOLLOW REMEMBERS' },
  { x: 16210, y: 365, width: 22, height: 260, roomId: 'garden-summit', requiresRoomId: 'garden-summit', requiresGroup: 'summit-escape', label: 'THE SUMMIT UNCLENCHES' },
];

export const journeyParallax = {
  continuous: {
    imageKey: 'moonlit-path-continuous-bg',
    sourceWidth: 4096,
    sourceHeight: 768,
    displayHeight: 768,
    y: -30,
    x: 7140,
    alpha: 0.11,
  },
  plates: [
    { imageKey: 'moonlit-path-plate-a', start: 120, end: 3520, sourceWidth: 1672, sourceHeight: 941, displayHeight: 760, y: -20, anchor: 0.32, fadeWidth: 520, alpha: 0.42 },
    { imageKey: 'moonlit-path-plate-b', start: 5750, end: 11900, sourceWidth: 1672, sourceHeight: 941, displayHeight: 760, y: -20, anchor: 0.5, fadeWidth: 620, alpha: 0.38 },
    { imageKey: 'moonlit-path-plate-c', start: 13600, end: 18380, sourceWidth: 1672, sourceHeight: 941, displayHeight: 760, y: -20, anchor: 0.72, fadeWidth: 600, alpha: 0.42 },
  ],
  scrollFactors: [0.14, 0.24],
  blendZones: [
    { x: 5450, width: 1450, alpha: 0.07 },
    { x: 11980, width: 1650, alpha: 0.075 },
  ],
  prompt: 'artifacts/generated-backgrounds/moonlit-path-plate-a.prompt.txt',
};

export const journeyLevel = {
  id: 'meadow-01',
  title: 'The Moonlit Path',
  width: 18380,
  height: 1380,
  start: { x: 120, y: 1076 },
  exit: { x: 18180, y: 165 },
  memory: { x: 8420, y: 990, label: 'THE HOLLOW KEPT YOUR NAME' },
  secret: { x: 9740, y: 542, label: 'A HUM BENEATH THE ROOTS' },
  finalMemory: { x: 18000, y: 175, label: 'THE PATH REMEMBERS' },
  rooms: journeyRooms,
  terrainBands: journeyTerrainBands,
  requiredManipulationGroups: journeyRequiredManipulationGroups,
  optionalManipulationGroups: journeyOptionalManipulationGroups,
  platforms: journeyPlatforms,
  anchors: journeyAnchors,
  hazards: journeyHazards,
  enemies: journeyEnemies,
  decor: journeyDecor,
  checkpoints: journeyCheckpoints,
  gates: journeyGates,
  parallax: journeyParallax,
};
