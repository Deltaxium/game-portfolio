export type BiomeId =
  | 'sunlit-shallows'
  | 'kelp-graveyards'
  | 'thermal-scar'
  | 'blackwater-abyss'
  | 'coral-catacombs'
  | 'frozen-deep'
  | 'machine-grave'
  | 'flesh-reef'
  | 'pressure-veil'
  | 'hollow-trench';

export type RoomType =
  | 'start'
  | 'combat'
  | 'elite'
  | 'treasure'
  | 'hidden'
  | 'shrine'
  | 'event'
  | 'corruption'
  | 'puzzle'
  | 'merchant'
  | 'oxygen'
  | 'lore'
  | 'boss'
  | 'hazard'
  | 'machine'
  | 'relic';

export type EnemyRole =
  | 'ambusher'
  | 'swarm'
  | 'hunter'
  | 'tank'
  | 'controller'
  | 'drainer'
  | 'machine'
  | 'parasite'
  | 'distorter';

export type EnemyDefinition = {
  id: string;
  name: string;
  biome: BiomeId | 'global';
  role: EnemyRole;
  tier: 'common' | 'tier3' | 'tier5';
  hull: number;
  speed: number;
  damage: number;
  behavior: 'flank' | 'swarm' | 'ambush' | 'soundHunter' | 'warden' | 'blink' | 'ranged' | 'leech';
  color: number;
  glow: number;
  pressure: string;
  lootPool?: string[];
  special?: string;
};

export type BossDefinition = {
  id: string;
  name: string;
  biome: BiomeId;
  tier: number;
  hull: number;
  color: number;
  phases: string[];
  bossRelicId?: string;
  patternId?: string;
};

export type RelicRarity = 'rare' | 'epic' | 'legendary' | 'mythic';

export type RelicDefinition = {
  id: string;
  name: string;
  biome: BiomeId;
  rarity: RelicRarity;
  symbol: string;
  effect: string;
  buildIdentity: string;
  transformation?: string;
  sources?: string[];
  dropRates?: string[];
  levelScaling?: string[];
  puzzleChain?: string[];
  balance?: string;
};

export type PowerUpDefinition = {
  id: string;
  name: string;
  duration: number;
  symbol: string;
  effect: string;
  tradeoff?: string;
  balance?: string;
};

export type BiomeDefinition = {
  id: BiomeId;
  name: string;
  mood: string;
  colors: {
    water: number;
    fog: number;
    accent: number;
    warning: number;
  };
  hazards: string[];
  identity: string;
  rooms: string[];
};

export type EventDefinition = {
  id: string;
  biome: BiomeId;
  name: string;
  hook: string;
  reward: 'power-up' | 'relic-xp' | 'oxygen' | 'scrap' | 'lore' | 'risk-reward';
  risk: string;
};

export type MerchantDefinition = {
  id: string;
  name: string;
  stock: string[];
  mood: string;
};

export type StatusEffectDefinition = {
  id: string;
  name: string;
  effect: string;
  commonBiomes: BiomeId[];
};

export type ProjectRuleDefinition = {
  id: string;
  rule: string;
};

export type DesignNoteDefinition = {
  id: string;
  title: string;
  points: string[];
};

export type TutorialPhaseDefinition = {
  phase: number;
  name: string;
  teaches: string[];
};

export type WeaponCategoryDefinition = {
  id: string;
  name: string;
  role: string;
};

export type ReplayModifierDefinition = {
  id: string;
  name: string;
  pressure: string;
};

export const gameTitle = 'Abyssal Iron';

export const biomeOrder: BiomeId[] = [
  'sunlit-shallows',
  'kelp-graveyards',
  'thermal-scar',
  'blackwater-abyss',
  'coral-catacombs',
  'frozen-deep',
  'machine-grave',
  'flesh-reef',
  'pressure-veil',
  'hollow-trench',
];

export const biomes: Record<BiomeId, BiomeDefinition> = {
  'sunlit-shallows': {
    id: 'sunlit-shallows',
    name: 'Sunlit Shallows',
    mood: 'False safety, pale optimism, and bright predators.',
    colors: { water: 0x183c42, fog: 0x57c7bd, accent: 0xf3cf68, warning: 0xff7a3d },
    hazards: ['reefs', 'weak currents', 'light predators', 'shallow wreckage'],
    identity: 'Movement fundamentals, basic sonar learning, early navigation.',
    rooms: ['reef tunnels', 'sunlight caverns', 'drifting wreck fields', 'current trials'],
  },
  'kelp-graveyards': {
    id: 'kelp-graveyards',
    name: 'Kelp Graveyards',
    mood: 'Decay, entanglement, drowned wreckage.',
    colors: { water: 0x17352e, fog: 0x3d6f3d, accent: 0xb28436, warning: 0xc76832 },
    hazards: ['wreckage', 'kelp traps', 'oxygen spores', 'hidden vine predators'],
    identity: 'Navigation restriction, terrain control, oxygen pressure.',
    rooms: ['tangled kelp mazes', 'ship graveyards', 'spore caverns', 'wreck corridors'],
  },
  'thermal-scar': {
    id: 'thermal-scar',
    name: 'Thermal Scar',
    mood: 'Volcanic instability and boiling pressure.',
    colors: { water: 0x211716, fog: 0x5a2318, accent: 0xff6a2a, warning: 0xffb84d },
    hazards: ['magma vents', 'eruptions', 'boiling currents', 'heat zones'],
    identity: 'Hazard timing and overheat pressure.',
    rooms: ['magma vent tunnels', 'unstable chambers', 'furnace rooms', 'eruption gauntlets'],
  },
  'blackwater-abyss': {
    id: 'blackwater-abyss',
    name: 'Blackwater Abyss',
    mood: 'Darkness, paranoia, unseen danger.',
    colors: { water: 0x050910, fog: 0x0a1b2e, accent: 0x45d6ff, warning: 0xc7f6ff },
    hazards: ['hidden predators', 'fake sonar', 'darkness', 'no-light rooms'],
    identity: 'Visibility horror and sonar reliance.',
    rooms: ['sonar blackout rooms', 'predator dens', 'false signal corridors', 'echo chambers'],
  },
  'coral-catacombs': {
    id: 'coral-catacombs',
    name: 'Coral Catacombs',
    mood: 'Ancient reef labyrinth, beauty mixed with danger.',
    colors: { water: 0x17383f, fog: 0x3f7570, accent: 0xff8fa3, warning: 0xf7f2df },
    hazards: ['mazes', 'collapsing coral', 'sealed passages', 'territorial creatures'],
    identity: 'Routing skill and maze pressure.',
    rooms: ['labyrinth passages', 'spiral reef chambers', 'maze-door rooms', 'glyph chambers'],
  },
  'frozen-deep': {
    id: 'frozen-deep',
    name: 'Frozen Deep',
    mood: 'Silent isolation, stillness, cold pressure.',
    colors: { water: 0x142736, fog: 0x9dd4e5, accent: 0xd8f7ff, warning: 0x85c7ff },
    hazards: ['freezing systems', 'ice shear', 'brittle hull zones', 'no-boost tunnels'],
    identity: 'Control loss, freezing, slowed systems.',
    rooms: ['frozen caverns', 'ice tunnel mazes', 'brittle hull corridors', 'generator rooms'],
  },
  'machine-grave': {
    id: 'machine-grave',
    name: 'Machine Grave',
    mood: 'Industrial collapse, oppressive machinery, dead technology.',
    colors: { water: 0x141a1a, fog: 0x33534b, accent: 0x9cff5d, warning: 0xff9348 },
    hazards: ['crushers', 'mines', 'conveyors', 'drones', 'steam pipes'],
    identity: 'Mechanical oppression and drone pressure.',
    rooms: ['conveyor chambers', 'factory halls', 'machine vaults', 'drone assembly rooms'],
  },
  'flesh-reef': {
    id: 'flesh-reef',
    name: 'Flesh Reef',
    mood: 'Biological nightmare, infection, living terrain.',
    colors: { water: 0x261020, fog: 0x6f243f, accent: 0xb5ff68, warning: 0xff658d },
    hazards: ['parasites', 'spores', 'infection', 'organic walls', 'living terrain'],
    identity: 'Biological corruption and parasite pressure.',
    rooms: ['living corridors', 'parasite nests', 'breathing chambers', 'biomass altars'],
  },
  'pressure-veil': {
    id: 'pressure-veil',
    name: 'Pressure Veil',
    mood: 'Reality distortion, warped physics, impossible space.',
    colors: { water: 0x10132e, fog: 0x442c74, accent: 0x71f7ff, warning: 0xb889ff },
    hazards: ['warped physics', 'pressure anomalies', 'false rooms', 'folded geometry'],
    identity: 'Physics corruption and unreliable navigation.',
    rooms: ['warped gravity halls', 'mirrored corridors', 'false minimap rooms', 'pressure cores'],
  },
  'hollow-trench': {
    id: 'hollow-trench',
    name: 'Hollow Trench',
    mood: 'Cosmic abyss, final descent, impossible horror.',
    colors: { water: 0x030305, fog: 0x21070a, accent: 0xff2d35, warning: 0xf7f7ff },
    hazards: ['spatial collapse', 'corruption storms', 'impossible geometry', 'false portals'],
    identity: 'Late-game insanity and reality collapse.',
    rooms: ['void caverns', 'ritual chambers', 'hallucination rooms', 'false portal rooms'],
  },
};

export const powerUps: PowerUpDefinition[] = [
  {
    id: 'sonar-overcharge',
    name: 'Sonar Overcharge',
    duration: 45,
    symbol: 'cyan sonar ring with wave lines',
    effect: 'Sonar reveals enemies through walls and exposes hidden enemies.',
    balance: 'Information tool, not damage tool.',
  },
  {
    id: 'silent-running',
    name: 'Silent Running',
    duration: 35,
    symbol: 'black submarine inside fading sound rings',
    effect: 'Enemies detect the submarine slower, with slightly lower fire rate.',
  },
  {
    id: 'thermal-shielding',
    name: 'Thermal Shielding',
    duration: 60,
    symbol: 'orange heat-plated hull',
    effect: 'Reduces heat and volcanic damage.',
    balance: 'Defensive and biome-specific.',
  },
  {
    id: 'electric-torpedoes',
    name: 'Electric Torpedoes',
    duration: 30,
    symbol: 'blue torpedo surrounded by electric arcs',
    effect: 'Shots arc electricity between nearby enemies.',
    balance: 'Strong crowd control, weaker against insulated machines.',
  },
  {
    id: 'emergency-oxygen',
    name: 'Emergency Oxygen Injection',
    duration: 30,
    symbol: 'oxygen canister with cyan cross',
    effect: 'Instantly restores oxygen and slows oxygen drain briefly.',
    balance: 'Survival utility only.',
  },
  {
    id: 'pressure-stabilizer',
    name: 'Pressure Stabilizer',
    duration: 45,
    symbol: 'steel pressure gauge with stable green indicator',
    effect: 'Temporarily reduces pressure buildup.',
    balance: 'Survival utility with no offensive benefit.',
  },
  {
    id: 'bio-floodlights',
    name: 'Bio-Luminescent Floodlights',
    duration: 90,
    symbol: 'purple glowing angler bulb',
    effect: 'Greatly improves visibility but attracts some predators.',
    tradeoff: 'Attracts some predators.',
    balance: 'Strong visibility tool with predator risk.',
  },
];

export const relics: RelicDefinition[] = [
  {
    id: 'horizon-sailcloth',
    name: 'Horizon Sailcloth',
    biome: 'sunlit-shallows',
    rarity: 'rare',
    symbol: 'white sail wrapped in cyan water-current lines',
    effect: 'Avoiding damage builds Flow Momentum for acceleration, turning, and boost cost.',
    buildIdentity: 'momentum pilot',
  },
  {
    id: 'tideglass-lens',
    name: 'Tideglass Lens',
    biome: 'sunlit-shallows',
    rarity: 'rare',
    symbol: 'blue glass lens with warped water reflection',
    effect: 'Hidden rooms, treasure shimmer, and destructible walls become easier to read.',
    buildIdentity: 'exploration scanner',
  },
  {
    id: 'radiant-keel',
    name: 'Radiant Keel',
    biome: 'sunlit-shallows',
    rarity: 'epic',
    symbol: 'golden submarine keel with sunlight rays',
    effect: 'Light beams charge a shield that can blind enemies when broken.',
    buildIdentity: 'light-shield navigator',
  },
  {
    id: 'crown-horizon-deep',
    name: 'Crown of the Horizon Deep',
    biome: 'sunlit-shallows',
    rarity: 'legendary',
    symbol: 'golden coral crown surrounding a sun disk',
    effect: 'Sunlight empowers weapons, sonar, and boost efficiency; darkness weakens bonuses.',
    buildIdentity: 'radiant explorer',
    transformation: 'golden trim, solar fins, soft light trails, bright cockpit glow',
  },
  {
    id: 'grave-current-compass',
    name: 'Grave Current Compass',
    biome: 'kelp-graveyards',
    rarity: 'rare',
    symbol: 'rusted compass tangled in seaweed',
    effect: 'Boosting through wreckage restores slight hull durability.',
    buildIdentity: 'wreckage surfer',
  },
  {
    id: 'brinehook-charm',
    name: 'Brinehook Charm',
    biome: 'kelp-graveyards',
    rarity: 'rare',
    symbol: 'hook wrapped in green kelp',
    effect: 'Being pulled or slowed by terrain grants temporary armor.',
    buildIdentity: 'entanglement counter',
  },
  {
    id: 'widowvine-heart',
    name: 'Widowvine Heart',
    biome: 'kelp-graveyards',
    rarity: 'epic',
    symbol: 'dark green heart wrapped in thorned kelp',
    effect: 'Sustained damage entangles enemies and spreads vines on death.',
    buildIdentity: 'crowd-control hunter',
  },
  {
    id: 'green-widow-core',
    name: 'The Green Widow Core',
    biome: 'kelp-graveyards',
    rarity: 'legendary',
    symbol: 'massive glowing kelp eye surrounded by black vines',
    effect: 'The submarine spreads living kelp networks that slow enemies and absorb hazards.',
    buildIdentity: 'living territory control',
    transformation: 'kelp tendrils, algae plating, green glowing spores',
  },
  {
    id: 'ashwake-injector',
    name: 'Ashwake Injector',
    biome: 'thermal-scar',
    rarity: 'rare',
    symbol: 'black volcanic injector nozzle',
    effect: 'Boosting leaves smoke clouds that obscure enemy aim and may ignite.',
    buildIdentity: 'smoke evasive pilot',
  },
  {
    id: 'pressure-kiln-plating',
    name: 'Pressure-Kiln Plating',
    biome: 'thermal-scar',
    rarity: 'rare',
    symbol: 'black armor plate with orange cracks',
    effect: 'Taking heat damage temporarily improves armor.',
    buildIdentity: 'heat-resistant tank',
  },
  {
    id: 'molten-heart-forge',
    name: 'Molten Heart Forge',
    biome: 'thermal-scar',
    rarity: 'epic',
    symbol: 'cracked magma reactor core',
    effect: 'Combat builds Heat Pressure for stronger fire, but overheating damages the hull.',
    buildIdentity: 'overheat berserker',
  },
  {
    id: 'worldburn-furnace',
    name: 'Worldburn Furnace',
    biome: 'thermal-scar',
    rarity: 'legendary',
    symbol: 'volcanic furnace eye with molten teeth',
    effect: 'The submarine radiates heat that panics enemies and raises pressure risk.',
    buildIdentity: 'volcanic close-range aura',
    transformation: 'molten cracks, magma exhaust vents, burning hull seams',
  },
  {
    id: 'duskplate-lantern',
    name: 'Duskplate Lantern',
    biome: 'blackwater-abyss',
    rarity: 'rare',
    symbol: 'dim lantern covered by black metal shutters',
    effect: 'Floodlights reveal farther in a narrow cone and weaken ambush damage.',
    buildIdentity: 'light-cone hunter',
  },
  {
    id: 'murkbound-rudder',
    name: 'Murkbound Rudder',
    biome: 'blackwater-abyss',
    rarity: 'rare',
    symbol: 'black rudder wrapped in blue fog',
    effect: 'Movement improves while outside direct light.',
    buildIdentity: 'darkness pilot',
  },
  {
    id: 'abyssal-echo-organ',
    name: 'Abyssal Echo Organ',
    biome: 'blackwater-abyss',
    rarity: 'epic',
    symbol: 'organic sonar organ with pulsing cyan veins',
    effect: 'Sonar pulses stun hidden enemies and interrupt ambush windups.',
    buildIdentity: 'anti-ambush sonar controller',
  },
  {
    id: 'whiteout-core',
    name: 'Whiteout Core',
    biome: 'blackwater-abyss',
    rarity: 'legendary',
    symbol: 'frozen eye inside swirling white fog',
    effect: 'Movement creates fog zones and decoys that confuse enemies.',
    buildIdentity: 'stealth movement build',
    transformation: 'frost-coated hull, pale lights, fog-emitting vents',
  },
  {
    id: 'coral-cartographer',
    name: 'Coral Cartographer',
    biome: 'coral-catacombs',
    rarity: 'rare',
    symbol: 'pink coral map spiral',
    effect: 'The minimap reveals extra connected rooms and likely hidden walls.',
    buildIdentity: 'maze navigator',
  },
  {
    id: 'reefbone-brace',
    name: 'Reefbone Brace',
    biome: 'coral-catacombs',
    rarity: 'rare',
    symbol: 'white coral ribcage shield',
    effect: 'Wall scrapes deal less damage and can create coral shock fragments.',
    buildIdentity: 'wall-scrape defender',
  },
  {
    id: 'labyrinth-pearl',
    name: 'Labyrinth Pearl',
    biome: 'coral-catacombs',
    rarity: 'epic',
    symbol: 'pale pearl inside a spiral shell',
    effect: 'Efficient routing builds Maze Focus for sonar clarity and reward quality.',
    buildIdentity: 'perfect-route explorer',
  },
  {
    id: 'catacomb-crown',
    name: 'Catacomb Crown',
    biome: 'coral-catacombs',
    rarity: 'legendary',
    symbol: 'coral crown shaped like a spiral maze',
    effect: 'Sharp turns create coral barriers that block projectiles and redirect enemies.',
    buildIdentity: 'defensive maze controller',
    transformation: 'coral plating, spiral shell armor, pearl lights',
  },
  {
    id: 'cryo-ballast',
    name: 'Cryo-Ballast',
    biome: 'frozen-deep',
    rarity: 'rare',
    symbol: 'frozen ballast tank with blue cracks',
    effect: 'Reduces icy drift, knockback, and pressure buildup in frozen hazards.',
    buildIdentity: 'ice stability pilot',
  },
  {
    id: 'frostbite-capacitor',
    name: 'Frostbite Capacitor',
    biome: 'frozen-deep',
    rarity: 'rare',
    symbol: 'blue capacitor covered in frost',
    effect: 'Cold exposure charges energy and can create frost shields.',
    buildIdentity: 'cold-energy converter',
  },
  {
    id: 'pale-engine-husk',
    name: 'Pale Engine Husk',
    biome: 'frozen-deep',
    rarity: 'epic',
    symbol: 'dead white engine shell with cyan glow',
    effect: 'Stillness charges a slowing wave released by movement.',
    buildIdentity: 'stillness burst controller',
  },
  {
    id: 'icebound-monarch-core',
    name: 'Icebound Monarch Core',
    biome: 'frozen-deep',
    rarity: 'legendary',
    symbol: 'frozen crown over a cracked pressure gauge',
    effect: 'Boosts create ice fields that slow enemies and crystallize into cover.',
    buildIdentity: 'freezing battlefield controller',
    transformation: 'frost armor, icicle fins, white-blue exhaust',
  },
  {
    id: 'rustblood-dynamo',
    name: 'Rustblood Dynamo',
    biome: 'machine-grave',
    rarity: 'rare',
    symbol: 'rust-covered battery core leaking green sparks',
    effect: 'Destroying mechanical enemies restores energy and lowers sonar or boost costs.',
    buildIdentity: 'machine-slayer battery',
  },
  {
    id: 'gearjaw-stabilizer',
    name: 'Gearjaw Stabilizer',
    biome: 'machine-grave',
    rarity: 'rare',
    symbol: 'gear with steel jaw teeth',
    effect: 'Moving machinery pushes less and surviving hits releases gear shockwaves.',
    buildIdentity: 'machine hazard survivor',
  },
  {
    id: 'foundry-pulse-engine',
    name: 'Foundry Pulse Engine',
    biome: 'machine-grave',
    rarity: 'epic',
    symbol: 'industrial piston surrounded by rotating gears',
    effect: 'Accurate firing builds Foundry Rhythm for reload speed and armor piercing.',
    buildIdentity: 'accuracy rhythm build',
  },
  {
    id: 'assembly-heart',
    name: 'Assembly Heart',
    biome: 'machine-grave',
    rarity: 'legendary',
    symbol: 'mechanical heart made of pistons and green lights',
    effect: 'Rotating armor segments block attacks and trigger counter-pulses.',
    buildIdentity: 'rotating defense engine',
    transformation: 'rotating armor plates, mechanical arms, green machine lights',
  },
  {
    id: 'sporelight-gland',
    name: 'Sporelight Gland',
    biome: 'flesh-reef',
    rarity: 'rare',
    symbol: 'purple glowing gland releasing spores',
    effect: 'Spore clouds reveal enemies and may generate healing motes.',
    buildIdentity: 'spore vision survivor',
  },
  {
    id: 'bonegrip-anchor',
    name: 'Bonegrip Anchor',
    biome: 'flesh-reef',
    rarity: 'rare',
    symbol: 'bone anchor wrapped in muscle fibers',
    effect: 'Resists organic pull effects and bursts bone shards after grabs.',
    buildIdentity: 'anti-grab survivor',
  },
  {
    id: 'leechmother-spine',
    name: 'Leechmother Spine',
    biome: 'flesh-reef',
    rarity: 'epic',
    symbol: 'parasitic spine wrapped around oxygen tubing',
    effect: 'Close-range kills restore oxygen and can create oxygen auras.',
    buildIdentity: 'aggressive sustain parasite build',
  },
  {
    id: 'parasymbiotic-bloom',
    name: 'Parasymbiotic Bloom',
    biome: 'flesh-reef',
    rarity: 'legendary',
    symbol: 'mutated coral flower with pulsing red-green veins',
    effect: 'Killed enemies spread infestation that slows enemies and spawns healing spores.',
    buildIdentity: 'living battlefield expansion',
    transformation: 'living tendrils, organic hull growths, pulsing veins',
  },
  {
    id: 'bent-depth-gauge',
    name: 'Bent Depth Gauge',
    biome: 'pressure-veil',
    rarity: 'rare',
    symbol: 'cracked pressure gauge bent into a spiral',
    effect: 'Pressure warnings are earlier, clearer, and can prevent one pressure spike.',
    buildIdentity: 'pressure survival navigator',
  },
  {
    id: 'veil-tuned-ballast',
    name: 'Veil-Tuned Ballast',
    biome: 'pressure-veil',
    rarity: 'rare',
    symbol: 'ballast tank twisted by purple gravity waves',
    effect: 'Movement remains stable during warped physics and warped currents grant energy.',
    buildIdentity: 'warped movement stabilizer',
  },
  {
    id: 'paradox-hull',
    name: 'Paradox Hull',
    biome: 'pressure-veil',
    rarity: 'epic',
    symbol: 'submarine hull split into two offset outlines',
    effect: 'Damage creates a delayed echo that absorbs projectiles and distracts enemies.',
    buildIdentity: 'defensive echo misdirection',
  },
  {
    id: 'veilheart-engine',
    name: 'Veilheart Engine',
    biome: 'pressure-veil',
    rarity: 'legendary',
    symbol: 'purple engine core folded into impossible geometry',
    effect: 'Pressure anomalies become semi-controllable defensive timing windows.',
    buildIdentity: 'pressure manipulation mastery',
    transformation: 'warped hull outline, purple pressure rings, bent metal fins',
  },
  {
    id: 'hollow-signal-charm',
    name: 'Hollow Signal Charm',
    biome: 'hollow-trench',
    rarity: 'rare',
    symbol: 'broken radio antenna emitting red-black waves',
    effect: 'Corrupted ambushes warn earlier and false spawns can be canceled.',
    buildIdentity: 'anti-corruption scout',
  },
  {
    id: 'deadlight-battery',
    name: 'Deadlight Battery',
    biome: 'hollow-trench',
    rarity: 'rare',
    symbol: 'dead blue battery with red cracks',
    effect: 'Killing corrupted enemies restores energy and can grant shields.',
    buildIdentity: 'corruption battery',
  },
  {
    id: 'abyss-contract',
    name: 'Abyss Contract',
    biome: 'hollow-trench',
    rarity: 'epic',
    symbol: 'black contract scroll with a red eye seal',
    effect: 'Accept a changing curse each floor for stronger bonuses and relic XP.',
    buildIdentity: 'cursed risk/reward build',
  },
  {
    id: 'trench-gods-eye',
    name: "Trench God's Eye",
    biome: 'hollow-trench',
    rarity: 'legendary',
    symbol: 'huge red eye inside a black abyssal ring',
    effect: 'Reveals impossible weak points while draining oxygen faster.',
    buildIdentity: 'forbidden weak-point hunter',
    transformation: 'red sonar eye, black aura, flickering lights, warped shadow',
  },
  {
    id: 'sunwake-hydrofoils',
    name: 'Sunwake Hydrofoils',
    biome: 'sunlit-shallows',
    rarity: 'rare',
    symbol: 'gold hydrofoils cutting through blue current lines',
    effect: 'Directional dodges travel farther and recover faster; base acceleration rises slightly.',
    buildIdentity: 'evasive movement pilot',
    balance: 'Mobility only; no direct damage increase.',
    levelScaling: ['Dodge impulse +12.', 'Dodge cooldown -7%.', 'Acceleration +7.5%.', 'Dodge cooldown -14%.', 'Dodge impulse +60.'],
  },
  {
    id: 'undertow-shear-keel',
    name: 'Undertow Shear Keel',
    biome: 'kelp-graveyards',
    rarity: 'rare',
    symbol: 'green keel slicing through tangled current knots',
    effect: 'Room currents and kelp drag affect the submarine less, and boost drain is reduced.',
    buildIdentity: 'current control pilot',
    balance: 'Strong in restrictive rooms, modest elsewhere.',
  },
  {
    id: 'magma-skip-nozzle',
    name: 'Magma-Skip Nozzle',
    biome: 'thermal-scar',
    rarity: 'rare',
    symbol: 'orange nozzle skipping over black lava bubbles',
    effect: 'Boost bursts hit harder and recharge faster while adding minor heat resistance.',
    buildIdentity: 'burst boost pilot',
    balance: 'Consumes normal boost energy; does not improve sustained firing.',
  },
  {
    id: 'blindwake-fins',
    name: 'Blindwake Fins',
    biome: 'blackwater-abyss',
    rarity: 'rare',
    symbol: 'black fins leaving pale wake marks',
    effect: 'Dodges cost less energy and generate less threat, but long-range visibility drops slightly.',
    buildIdentity: 'stealth dodge pilot',
    balance: 'Trades visual safety for evasive control.',
  },
  {
    id: 'spiral-turn-gyre',
    name: 'Spiral-Turn Gyre',
    biome: 'coral-catacombs',
    rarity: 'rare',
    symbol: 'pink spiral gyroscope wrapped in coral ribs',
    effect: 'Turn response, current handling, and scrape resistance improve in tight routes.',
    buildIdentity: 'maze handling pilot',
    balance: 'Helps navigation without raising weapon output.',
  },
  {
    id: 'stillwater-kicker',
    name: 'Stillwater Kicker',
    biome: 'frozen-deep',
    rarity: 'rare',
    symbol: 'frozen kick-fin with cyan wake sparks',
    effect: 'Dodges are stronger and recover faster, with minor freeze resistance.',
    buildIdentity: 'ice evasive pilot',
    balance: 'Does not negate no-boost tunnel pressure.',
  },
  {
    id: 'piston-trim-tabs',
    name: 'Piston Trim Tabs',
    biome: 'machine-grave',
    rarity: 'rare',
    symbol: 'green piston fins bolted to steel trim tabs',
    effect: 'Acceleration improves and dodge energy cost falls as machine rhythm stabilizes movement.',
    buildIdentity: 'mechanical handling pilot',
    balance: 'Smoother movement, not extra armor.',
  },
  {
    id: 'musclewake-sacs',
    name: 'Musclewake Sacs',
    biome: 'flesh-reef',
    rarity: 'rare',
    symbol: 'red organic ballast sacs pulsing around a wake trail',
    effect: 'Boost bursts strengthen slightly while oxygen drain and infection pressure ease.',
    buildIdentity: 'organic boost sustain',
    balance: 'Survival mobility with no projectile benefit.',
  },
  {
    id: 'folded-vector-fin',
    name: 'Folded Vector Fin',
    biome: 'pressure-veil',
    rarity: 'rare',
    symbol: 'purple fin folded into three impossible angles',
    effect: 'Warped currents and high pressure disrupt movement less.',
    buildIdentity: 'warped physics pilot',
    balance: 'Best against pressure rooms; moderate in normal water.',
  },
  {
    id: 'void-slip-ballast',
    name: 'Void-Slip Ballast',
    biome: 'hollow-trench',
    rarity: 'rare',
    symbol: 'black ballast tank leaking red echo trails',
    effect: 'Dodges recover faster and briefly echo-shield the submarine during corrupt movement.',
    buildIdentity: 'abyssal evasive pilot',
    balance: 'Small invulnerability window, limited by dodge cooldown and energy.',
  },
  {
    id: 'reefwake-rudders',
    name: 'Reefwake Rudders',
    biome: 'sunlit-shallows',
    rarity: 'rare',
    symbol: 'cyan rudders cutting a reef-current wake',
    effect: 'Improves turn speed, reduces sharp-turn drift, and helps against currents.',
    buildIdentity: 'current handling pilot',
    balance: 'Reliable movement support without direct damage.',
  },
  {
    id: 'azure-pressure-cell',
    name: 'Azure Pressure Cell',
    biome: 'sunlit-shallows',
    rarity: 'rare',
    symbol: 'blue pressure cell with a small shield halo',
    effect: 'Reduces sonar downtime and adds a small exploration-room shield reserve.',
    buildIdentity: 'exploration shield scanner',
    balance: 'Useful utility that depends on exploration pacing.',
  },
  {
    id: 'leviathan-scale-weave',
    name: 'Leviathan Scale Weave',
    biome: 'sunlit-shallows',
    rarity: 'epic',
    symbol: 'woven pale leviathan scales over brass plating',
    effect: 'Greatly reduces collision damage and turns collision hits into temporary armor.',
    buildIdentity: 'collision armor navigator',
    balance: 'Strong defensive anchor for aggressive movement.',
  },
  {
    id: 'tyrant-jawplate',
    name: 'Tyrant Jawplate',
    biome: 'sunlit-shallows',
    rarity: 'rare',
    symbol: 'serrated reef jaw bolted to the submarine prow',
    effect: 'Improves ram impact and collision resistance.',
    buildIdentity: 'ramming bruiser',
    sources: ['Reef Tyrant boss reward'],
    balance: 'Close-range payoff with collision risk.',
  },
  {
    id: 'twin-current-hearts',
    name: 'Twin Current Hearts',
    biome: 'sunlit-shallows',
    rarity: 'epic',
    symbol: 'two blue current hearts spinning opposite directions',
    effect: 'Boosting leaves current trails that tug nearby enemies.',
    buildIdentity: 'current trail controller',
    sources: ['Twinmaw Current Lords boss reward'],
    balance: 'Positioning tool with moderate damage support.',
  },
  {
    id: 'broodwake-organ',
    name: 'Broodwake Organ',
    biome: 'sunlit-shallows',
    rarity: 'epic',
    symbol: 'small tidal organ pulsing inside a glass chamber',
    effect: 'Nearby kills restore minor boost energy.',
    buildIdentity: 'kill momentum pilot',
    sources: ['Leviathan Fry Matriarch boss reward'],
    balance: 'Strong in crowded fights, modest in duels.',
  },
  {
    id: 'solar-maw-reactor',
    name: 'Solar Maw Reactor',
    biome: 'sunlit-shallows',
    rarity: 'legendary',
    symbol: 'golden reactor with a bright jaw-shaped corona',
    effect: 'Weapon crits emit flash bursts that disrupt enemies.',
    buildIdentity: 'solar burst gunner',
    transformation: 'gold jaw glow, bright muzzle flashes, solar exhaust flickers',
    sources: ['Sunflare Devourer boss reward'],
    balance: 'Run-defining ranged pressure with visibility dependence.',
  },
  {
    id: 'emperors-abyss-crown',
    name: "Emperor's Abyss Crown",
    biome: 'sunlit-shallows',
    rarity: 'mythic',
    symbol: 'abyssal crown with gold current fins',
    effect: 'Dodges briefly phase through enemies and acceleration rises sharply.',
    buildIdentity: 'mythic movement mastery',
    transformation: 'imperial fins, phase wake, luminous gold cockpit crown',
    sources: ['The Horizon Emperor mythic boss reward'],
    balance: 'Extremely strong mobility that still depends on precise dodge timing.',
  },
  {
    id: 'rotroot-plating',
    name: 'Rotroot Plating',
    biome: 'kelp-graveyards',
    rarity: 'rare',
    symbol: 'brown-green root plating with barnacle seams',
    effect: 'Reduces terrain slow effects and grants armor after brief stillness.',
    buildIdentity: 'terrain armor sentinel',
    balance: 'Defensive utility for hostile terrain.',
  },
  {
    id: 'drowned-bloom-sac',
    name: 'Drowned Bloom Sac',
    biome: 'kelp-graveyards',
    rarity: 'rare',
    symbol: 'soft drowned flower sac leaking green spores',
    effect: 'Destroyed enemies occasionally release healing spores.',
    buildIdentity: 'spore sustain scavenger',
    balance: 'Sustain improves with kills but does not add burst damage.',
  },
  {
    id: 'hydra-spine-harness',
    name: 'Hydra Spine Harness',
    biome: 'kelp-graveyards',
    rarity: 'epic',
    symbol: 'thorned hydra spine locked into a harness',
    effect: 'Entangled enemies take bonus weak-point damage.',
    buildIdentity: 'entangle weak-point hunter',
    balance: 'Powerful with control builds, weaker without entangles.',
  },
  {
    id: 'harvester-hooks',
    name: 'Harvester Hooks',
    biome: 'kelp-graveyards',
    rarity: 'rare',
    symbol: 'rusted harvesting hooks wrapped in kelp cord',
    effect: 'Greatly improves pull resistance.',
    buildIdentity: 'anti-pull survivor',
    sources: ['Drowned Harvester boss reward'],
    balance: 'Specialized protection for terrain-control fights.',
  },
  {
    id: 'twin-vinemaws',
    name: 'Twin Vinemaws',
    biome: 'kelp-graveyards',
    rarity: 'epic',
    symbol: 'paired vine mouths coiled around the engine wake',
    effect: 'Boosting through kelp grants armor.',
    buildIdentity: 'kelp boost tank',
    sources: ['Kelp Maw Twins boss reward'],
    balance: 'Turns risky terrain routes into defensive windows.',
  },
  {
    id: 'root-cathedral-spine',
    name: 'Root Cathedral Spine',
    biome: 'kelp-graveyards',
    rarity: 'epic',
    symbol: 'cathedral root spine grown through iron plating',
    effect: 'Massively improves terrain armor.',
    buildIdentity: 'terrain fortress',
    sources: ['Cathedral Root boss reward'],
    balance: 'Very durable in terrain fights, limited offense.',
  },
  {
    id: 'vinecoil-throne',
    name: 'Vinecoil Throne',
    biome: 'kelp-graveyards',
    rarity: 'legendary',
    symbol: 'living vine throne wrapped around ballast tanks',
    effect: 'Kelp zones become partially beneficial.',
    buildIdentity: 'beneficial overgrowth sovereign',
    transformation: 'green throne plating, vine wakes, living kelp trim',
    sources: ['Leviathan Vinecoil boss reward'],
    balance: 'Rewrites kelp pressure without removing all danger.',
  },
  {
    id: 'grave-bloom-heart',
    name: 'Grave Bloom Heart',
    biome: 'kelp-graveyards',
    rarity: 'mythic',
    symbol: 'huge grave flower heart beating inside black vines',
    effect: 'Rooms gradually overgrow, granting scaling healing and armor inside overgrowth.',
    buildIdentity: 'mythic overgrowth domain',
    transformation: 'blooming hull, living root trails, pulsing green armor plates',
    sources: ['The Grave Bloom mythic boss reward'],
    balance: 'Major room-control payoff that takes time to ramp.',
  },
  {
    id: 'volcanic-intake-valve',
    name: 'Volcanic Intake Valve',
    biome: 'thermal-scar',
    rarity: 'rare',
    symbol: 'black intake valve glowing with orange heat',
    effect: 'Boosting through heat vents restores energy.',
    buildIdentity: 'heat vent battery',
    balance: 'Biome-specific energy sustain.',
  },
  {
    id: 'cindercoil-armor',
    name: 'Cindercoil Armor',
    biome: 'thermal-scar',
    rarity: 'rare',
    symbol: 'coiled cinder armor with ember seams',
    effect: 'Fire damage taken partially converts into temporary armor.',
    buildIdentity: 'fire conversion tank',
    balance: 'Defensive heat answer with no direct offense.',
  },
  {
    id: 'furnace-pulse-core',
    name: 'Furnace Pulse Core',
    biome: 'thermal-scar',
    rarity: 'epic',
    symbol: 'pulsing furnace core with forward flame vents',
    effect: 'Sustained firing increases projectile speed.',
    buildIdentity: 'sustained fire accelerator',
    balance: 'Strong for committed firing windows, weaker while evasive.',
  },
  {
    id: 'furnace-teeth',
    name: 'Furnace Teeth',
    biome: 'thermal-scar',
    rarity: 'rare',
    symbol: 'molten teeth mounted around the weapon port',
    effect: 'Weapons gain heat buildup bonus damage.',
    buildIdentity: 'heat buildup gunner',
    sources: ['Furnace Maw boss reward'],
    balance: 'Small offensive ramp with heat-risk synergy.',
  },
  {
    id: 'cyclops-core-eye',
    name: 'Cyclops Core Eye',
    biome: 'thermal-scar',
    rarity: 'epic',
    symbol: 'single orange eye suspended in a reactor core',
    effect: 'Weak-point damage increases.',
    buildIdentity: 'weak-point artillery',
    sources: ['The Ash Cyclops boss reward'],
    balance: 'High-skill damage anchor.',
  },
  {
    id: 'cathedral-furnace',
    name: 'Cathedral Furnace',
    biome: 'thermal-scar',
    rarity: 'epic',
    symbol: 'cathedral-shaped furnace behind scorched glass',
    effect: 'Standing near hazards improves fire rate.',
    buildIdentity: 'hazard proximity gunner',
    sources: ['Molten Cathedral boss reward'],
    balance: 'Rewards dangerous positioning.',
  },
  {
    id: 'crown-of-embers',
    name: 'Crown of Embers',
    biome: 'thermal-scar',
    rarity: 'legendary',
    symbol: 'ember crown circling a molten pressure gauge',
    effect: 'Heat becomes partially beneficial.',
    buildIdentity: 'beneficial heat monarch',
    transformation: 'ember crown lights, heat shimmer hull, glowing exhaust ribs',
    sources: ['The Searing Crown boss reward'],
    balance: 'Turns heat into power while preserving pressure risk.',
  },
  {
    id: 'worldburn-heart',
    name: 'Worldburn Heart',
    biome: 'thermal-scar',
    rarity: 'mythic',
    symbol: 'burning world-heart reactor inside black iron ribs',
    effect: 'Heat boosts nearly all offensive stats but becomes extremely dangerous if unmanaged.',
    buildIdentity: 'mythic heat overload',
    transformation: 'worldburn core glow, molten hull cracks, roaring heat wake',
    sources: ['Worldburn Leviathan mythic boss reward'],
    balance: 'Huge offense with severe heat and pressure management demands.',
  },
  {
    id: 'echo-veil-shell',
    name: 'Echo Veil Shell',
    biome: 'blackwater-abyss',
    rarity: 'rare',
    symbol: 'black shell with faint cyan echo ripples',
    effect: 'Reduces sonar detectability.',
    buildIdentity: 'sonar stealth shell',
    balance: 'Stealth utility for dark-water routing.',
  },
  {
    id: 'blackwater-resonator',
    name: 'Blackwater Resonator',
    biome: 'blackwater-abyss',
    rarity: 'epic',
    symbol: 'deep-blue resonator vibrating inside black water',
    effect: 'Sonar pulses briefly stun enemies.',
    buildIdentity: 'sonar stun controller',
    balance: 'Strong control gated by sonar timing.',
  },
  {
    id: 'choir-resonance',
    name: 'Choir Resonance',
    biome: 'blackwater-abyss',
    rarity: 'rare',
    symbol: 'ring of small blackwater choir nodes',
    effect: 'Sonar pulses expand farther.',
    buildIdentity: 'wide sonar scout',
    sources: ['The Blind Choir boss reward'],
    balance: 'Information range without direct damage.',
  },
  {
    id: 'watcher-retina',
    name: 'Watcher Retina',
    biome: 'blackwater-abyss',
    rarity: 'epic',
    symbol: 'pale retina lens floating in dark fluid',
    effect: 'Visibility radius improves heavily.',
    buildIdentity: 'deep visibility hunter',
    sources: ['Abyss Watcher boss reward'],
    balance: 'Large safety increase at epic rarity.',
  },
  {
    id: 'organ-pulse-node',
    name: 'Organ Pulse Node',
    biome: 'blackwater-abyss',
    rarity: 'epic',
    symbol: 'organic sonar node pulsing with cold light',
    effect: 'Sonar attacks weaken enemies.',
    buildIdentity: 'sonar weaken controller',
    sources: ['The Hollow Organism boss reward'],
    balance: 'Requires active sonar timing for damage payoff.',
  },
  {
    id: 'monarch-veilskin',
    name: 'Monarch Veilskin',
    biome: 'blackwater-abyss',
    rarity: 'legendary',
    symbol: 'black veilskin stretched over a pale crown frame',
    effect: 'Darkness becomes partially visible.',
    buildIdentity: 'darkness sight monarch',
    transformation: 'veilskin plating, pale eye lights, soft dark-water outline',
    sources: ['Deepveil Monarch boss reward'],
    balance: 'Major perception shift without full safety.',
  },
  {
    id: 'choir-of-the-abyss',
    name: 'Choir of the Abyss',
    biome: 'blackwater-abyss',
    rarity: 'mythic',
    symbol: 'many white eyes singing inside a black crown',
    effect: 'Darkness massively empowers the player while visibility drops dramatically.',
    buildIdentity: 'mythic darkness empowerment',
    transformation: 'black choir aura, white eye flares, dimmed cockpit glow',
    sources: ['The Black Choir mythic boss reward'],
    balance: 'Huge power in darkness with serious perception cost.',
  },
  {
    id: 'reef-thread-compass',
    name: 'Reef Thread Compass',
    biome: 'coral-catacombs',
    rarity: 'rare',
    symbol: 'pink thread compass wound through coral teeth',
    effect: 'Occasionally reveals route hints.',
    buildIdentity: 'route hint navigator',
    balance: 'Navigation help that does not solve the route automatically.',
  },
  {
    id: 'coral-husk-armor',
    name: 'Coral Husk Armor',
    biome: 'coral-catacombs',
    rarity: 'rare',
    symbol: 'white-pink coral husk armor plates',
    effect: 'Armor improves after scraping terrain.',
    buildIdentity: 'scrape armor survivor',
    balance: 'Converts small mistakes into temporary defense.',
  },
  {
    id: 'spiral-brain-coral',
    name: 'Spiral Brain Coral',
    biome: 'coral-catacombs',
    rarity: 'epic',
    symbol: 'spiral coral brain glowing with route memories',
    effect: 'Repeated room clears improve sonar efficiency.',
    buildIdentity: 'room-clear sonar engine',
    balance: 'Scaling utility that rewards clean exploration.',
  },
  {
    id: 'matron-shell',
    name: 'Matron Shell',
    biome: 'coral-catacombs',
    rarity: 'rare',
    symbol: 'large reefback shell mounted as armor',
    effect: 'Massively improves terrain armor.',
    buildIdentity: 'terrain shell tank',
    sources: ['Reefback Matron boss reward'],
    balance: 'Specialized survival relic.',
  },
  {
    id: 'maw-compass',
    name: 'Maw Compass',
    biome: 'coral-catacombs',
    rarity: 'epic',
    symbol: 'compass needle inside a coral maw',
    effect: 'Maze rooms reveal faster.',
    buildIdentity: 'fast maze reader',
    sources: ['The Maze Maw boss reward'],
    balance: 'Strong exploration anchor, low combat output.',
  },
  {
    id: 'spiral-crown',
    name: 'Spiral Crown',
    biome: 'coral-catacombs',
    rarity: 'epic',
    symbol: 'spiral crown of coral and pearl gears',
    effect: 'Tight-turn maneuvering improves.',
    buildIdentity: 'tight-turn duelist',
    sources: ['Spiral Guardian boss reward'],
    balance: 'Movement power for tight arenas.',
  },
  {
    id: 'limestone-spine',
    name: 'Limestone Spine',
    biome: 'coral-catacombs',
    rarity: 'legendary',
    symbol: 'limestone spine with glowing coral nerves',
    effect: 'Collisions become partially beneficial.',
    buildIdentity: 'beneficial collision maze',
    transformation: 'limestone spine fins, coral scrape sparks, shell armor ridges',
    sources: ['The Limestone Serpent boss reward'],
    balance: 'Major navigation shift that still requires route control.',
  },
  {
    id: 'crownbeast-skull',
    name: 'Crownbeast Skull',
    biome: 'coral-catacombs',
    rarity: 'mythic',
    symbol: 'crowned coral skull with pearl eyes',
    effect: 'Maze navigation massively empowers stats over time.',
    buildIdentity: 'mythic maze mastery',
    transformation: 'crownbeast skull prow, pearl-lit coral armor, spiral wake',
    sources: ['Catacomb Crownbeast mythic boss reward'],
    balance: 'Huge payoff for route mastery rather than raw passive strength.',
  },
];

const legendaryPuzzleChains: Record<string, string[]> = {
  'crown-horizon-deep': [
    'Find Sun Tablets across Tier 2 floors.',
    'Activate ancient mirror structures in Tier 3.',
    'Reach a hidden observatory room in Tier 4.',
    'Align sunlight beams through rotating coral lenses.',
    'Defeat the Solar Guardian encounter.',
    'Claim Crown of the Horizon Deep.',
  ],
  'green-widow-core': [
    'Find drowned navigator corpses holding vine keys.',
    'Unlock sealed wreck chambers.',
    'Restore oxygen flow to an ancient overgrown station.',
    'Navigate living maze corridors without triggering predators.',
    'Burn the parasite root heart.',
    'Claim The Green Widow Core.',
  ],
  'worldburn-furnace': [
    'Collect unstable magma cores.',
    'Transport them without letting them cool.',
    'Power ancient volcanic pumps.',
    'Survive eruption gauntlet rooms.',
    'Descend into a living magma chamber.',
    'Claim Worldburn Furnace.',
  ],
  'whiteout-core': [
    'Recover lost sonar choir recordings.',
    'Follow false sonar echoes through dark sectors.',
    'Enter rooms with disabled floodlights only.',
    'Avoid making sound during hidden predator encounters.',
    'Locate frozen abyssal shrine.',
    'Claim Whiteout Core.',
  ],
  'catacomb-crown': [
    'Find three coral glyph rooms.',
    'Solve rotating maze-door puzzles.',
    'Navigate a no-minimap labyrinth floor.',
    'Defeat the Catacomb Warden without breaking all coral seals.',
    'Activate the spiral reef shrine.',
    'Claim Catacomb Crown.',
  ],
  'icebound-monarch-core': [
    'Locate frozen research logs.',
    'Restore heat to abandoned generator rooms.',
    'Carry a frozen core without letting it shatter.',
    'Survive a no-boost ice tunnel.',
    'Defeat the Icebound Sentinel in a frozen shrine.',
    'Claim Icebound Monarch Core.',
  ],
  'assembly-heart': [
    'Recover broken machine keys from factory rooms.',
    'Redirect steam through pipe networks.',
    'Survive conveyor rooms while carrying a core.',
    'Shut down three corrupted assembly nodes.',
    'Defeat the Assembly Warden.',
    'Claim Assembly Heart.',
  ],
  'parasymbiotic-bloom': [
    'Locate infected coral organs.',
    'Feed them biomass from parasite rooms.',
    'Survive infection rooms without purging all growth.',
    'Open a living gate using oxygen sacrifice.',
    'Defeat the Brood Saint.',
    'Claim Parasymbiotic Bloom.',
  ],
  'veilheart-engine': [
    'Decode pressure glyphs from warped rooms.',
    'Carry unstable pressure cores through anomaly chambers.',
    'Solve a room where doors shift after sonar pulses.',
    'Survive a floor with false minimap connections.',
    'Stabilize the folded shrine engine.',
    'Claim Veilheart Engine.',
  ],
  'trench-gods-eye': [
    'Find three impossible coordinates from corrupted rooms.',
    'Enter rooms in the wrong minimap order.',
    'Sacrifice oxygen at three abyss altars.',
    'Survive a floor with no reliable minimap.',
    "Defeat the Eye's Herald without using floodlights.",
    "Claim Trench God's Eye.",
  ],
};

const relicSourcesByRarity: Record<RelicRarity, string[]> = {
  rare: ['elite drops', 'biome challenge rooms', 'hidden rooms', 'treasure rooms', 'event rewards'],
  epic: ['shrine events', 'Tier 3+ elite rooms', 'abyss vaults', 'hidden chain rewards'],
  legendary: ['full biome puzzle chain completion'],
  mythic: ['Tier 5 biome boss reward only'],
};

const relicDropRatesByRarity: Record<RelicRarity, string[]> = {
  rare: ['8% normal elite drop', '20% deep-tier elite drop', '25% biome event reward'],
  epic: ['10% shrine event reward', '15% abyss vault reward', 'guaranteed hidden chain reward'],
  legendary: ['guaranteed after completing the full biome puzzle chain'],
  mythic: ['guaranteed from its matching Tier 5 biome boss'],
};

for (const relic of relics) {
  relic.sources ??= relicSourcesByRarity[relic.rarity];
  relic.dropRates ??= relicDropRatesByRarity[relic.rarity];
  relic.levelScaling ??= [
    'Level 1: unlocks the core behavior.',
    'Level 2: improves uptime, clarity, or handling.',
    'Level 3: adds a tactical secondary effect.',
    'Level 4: adds defensive or resource interaction.',
    'Level 5: adds a powerful fair capstone that still requires skilled play.',
  ];
  relic.balance ??= relic.rarity === 'legendary' || relic.rarity === 'mythic'
    ? 'Run-defining transformation with a clear biome, resource, visibility, or positioning drawback.'
    : 'Strong build support without removing movement, survival, or enemy pressure.';
  if (relic.rarity === 'legendary') {
    relic.puzzleChain ??= legendaryPuzzleChains[relic.id] ?? ['Complete the full biome puzzle chain.'];
  }
}

const commonGlobalEnemies: EnemyDefinition[] = [
  {
    id: 'angler-stalker',
    name: 'Angler Stalker',
    biome: 'global',
    role: 'ambusher',
    tier: 'common',
    hull: 34,
    speed: 54,
    damage: 10,
    behavior: 'ambush',
    color: 0x18242d,
    glow: 0x65e6ff,
    pressure: 'paranoia pressure',
  },
  {
    id: 'hull-leech-swarm',
    name: 'Hull Leech Swarm',
    biome: 'global',
    role: 'drainer',
    tier: 'common',
    hull: 18,
    speed: 92,
    damage: 5,
    behavior: 'leech',
    color: 0x3a1c2a,
    glow: 0xb5ff68,
    pressure: 'oxygen pressure',
  },
  {
    id: 'pressure-eel',
    name: 'Pressure Eel',
    biome: 'global',
    role: 'hunter',
    tier: 'common',
    hull: 28,
    speed: 108,
    damage: 8,
    behavior: 'flank',
    color: 0x18233c,
    glow: 0x8df5ff,
    pressure: 'subsystem pressure',
  },
  {
    id: 'coral-mimic',
    name: 'Coral Mimic',
    biome: 'global',
    role: 'ambusher',
    tier: 'common',
    hull: 42,
    speed: 40,
    damage: 14,
    behavior: 'ambush',
    color: 0xcc6f87,
    glow: 0xf7f2df,
    pressure: 'environmental distrust',
  },
  {
    id: 'blind-leviathan-spawn',
    name: 'Blind Leviathan Spawn',
    biome: 'global',
    role: 'hunter',
    tier: 'tier3',
    hull: 76,
    speed: 44,
    damage: 18,
    behavior: 'soundHunter',
    color: 0x0b0b12,
    glow: 0xff3d45,
    pressure: 'sound pressure',
  },
];

export const enemies: EnemyDefinition[] = [
  ...commonGlobalEnemies,
  { id: 'needlefish-pack', name: 'Needlefish Pack', biome: 'sunlit-shallows', role: 'swarm', tier: 'common', hull: 18, speed: 118, damage: 6, behavior: 'swarm', color: 0xaee8e2, glow: 0xf3cf68, pressure: 'movement pressure' },
  { id: 'reef-drifter', name: 'Reef Drifter', biome: 'sunlit-shallows', role: 'ambusher', tier: 'common', hull: 36, speed: 52, damage: 9, behavior: 'ambush', color: 0x57c7bd, glow: 0xffd67a, pressure: 'ambush pressure' },
  { id: 'current-eel', name: 'Current Eel', biome: 'sunlit-shallows', role: 'controller', tier: 'common', hull: 30, speed: 95, damage: 8, behavior: 'flank', color: 0x3d91ff, glow: 0x85f2ff, pressure: 'area denial' },
  { id: 'sunflare-manta', name: 'Sunflare Manta', biome: 'sunlit-shallows', role: 'controller', tier: 'tier3', hull: 70, speed: 70, damage: 12, behavior: 'ranged', color: 0xf3cf68, glow: 0xfff1a6, pressure: 'open-water flash pressure' },
  { id: 'coral-spearfin', name: 'Coral Spearfin', biome: 'sunlit-shallows', role: 'hunter', tier: 'tier3', hull: 54, speed: 122, damage: 14, behavior: 'flank', color: 0xffb38a, glow: 0x8df5ff, pressure: 'dodge timing pressure' },
  { id: 'tide-hunter', name: 'Tide Hunter', biome: 'sunlit-shallows', role: 'hunter', tier: 'tier3', hull: 58, speed: 98, damage: 13, behavior: 'flank', color: 0x2f9c96, glow: 0xf3cf68, pressure: 'prediction pressure' },
  { id: 'glassfin-seraph', name: 'Glassfin Seraph', biome: 'sunlit-shallows', role: 'distorter', tier: 'tier5', hull: 84, speed: 78, damage: 16, behavior: 'blink', color: 0xc9fff8, glow: 0xffffff, pressure: 'visual confusion' },
  { id: 'vinehook-stalker', name: 'Vinehook Stalker', biome: 'kelp-graveyards', role: 'controller', tier: 'common', hull: 38, speed: 78, damage: 10, behavior: 'flank', color: 0x315d34, glow: 0x91d85c, pressure: 'positioning pressure' },
  { id: 'rotjaw-crab', name: 'Rotjaw Crab', biome: 'kelp-graveyards', role: 'tank', tier: 'common', hull: 64, speed: 42, damage: 13, behavior: 'warden', color: 0x74492d, glow: 0xb5ff68, pressure: 'space pressure' },
  { id: 'grave-lamprey', name: 'Grave Lamprey', biome: 'kelp-graveyards', role: 'drainer', tier: 'common', hull: 24, speed: 104, damage: 6, behavior: 'leech', color: 0x243b24, glow: 0xd1d16d, pressure: 'resource pressure' },
  { id: 'kelp-ripper', name: 'Kelp Ripper', biome: 'kelp-graveyards', role: 'hunter', tier: 'tier3', hull: 56, speed: 116, damage: 14, behavior: 'ambush', color: 0x244729, glow: 0x91d85c, pressure: 'cover dash pressure' },
  { id: 'grave-bloom-cluster', name: 'Grave Bloom Cluster', biome: 'kelp-graveyards', role: 'controller', tier: 'tier3', hull: 74, speed: 16, damage: 10, behavior: 'ranged', color: 0x486234, glow: 0xb5ff68, pressure: 'expanding slow-zone pressure' },
  { id: 'widow-kelp-hydra', name: 'Widow Kelp Hydra', biome: 'kelp-graveyards', role: 'controller', tier: 'tier3', hull: 92, speed: 28, damage: 15, behavior: 'ranged', color: 0x173f21, glow: 0x84ff6c, pressure: 'territory pressure' },
  { id: 'green-widow', name: 'The Green Widow', biome: 'kelp-graveyards', role: 'distorter', tier: 'tier5', hull: 120, speed: 38, damage: 18, behavior: 'warden', color: 0x0f2f19, glow: 0x39ff64, pressure: 'navigation pressure' },
  { id: 'ember-ray', name: 'Ember Ray', biome: 'thermal-scar', role: 'controller', tier: 'common', hull: 32, speed: 76, damage: 9, behavior: 'ranged', color: 0xb74222, glow: 0xff9c45, pressure: 'area denial' },
  { id: 'boiler-crab', name: 'Boiler Crab', biome: 'thermal-scar', role: 'tank', tier: 'common', hull: 72, speed: 36, damage: 14, behavior: 'warden', color: 0x4a2821, glow: 0xff6a2a, pressure: 'heat pressure' },
  { id: 'ash-serpent', name: 'Ash Serpent', biome: 'thermal-scar', role: 'ambusher', tier: 'common', hull: 48, speed: 88, damage: 12, behavior: 'ambush', color: 0x2b1b18, glow: 0xff7d2d, pressure: 'reaction pressure' },
  { id: 'scaldfin-predator', name: 'Scaldfin Predator', biome: 'thermal-scar', role: 'hunter', tier: 'tier3', hull: 62, speed: 96, damage: 13, behavior: 'flank', color: 0x8f2e1c, glow: 0xff8a2f, pressure: 'burning trail pressure' },
  { id: 'magma-warden', name: 'Magma Warden', biome: 'thermal-scar', role: 'controller', tier: 'tier3', hull: 96, speed: 32, damage: 18, behavior: 'warden', color: 0x3a1b15, glow: 0xffad37, pressure: 'terrain corruption' },
  { id: 'ember-widow', name: 'Ember Widow', biome: 'thermal-scar', role: 'ambusher', tier: 'tier5', hull: 108, speed: 102, damage: 18, behavior: 'ambush', color: 0x511616, glow: 0xffc06a, pressure: 'rapid heat-lunge pressure' },
  { id: 'cinder-revenant', name: 'Cinder Revenant', biome: 'thermal-scar', role: 'distorter', tier: 'tier5', hull: 98, speed: 86, damage: 17, behavior: 'blink', color: 0x4e1513, glow: 0xffd05e, pressure: 'rhythm disruption' },
  { id: 'sonar-wraith', name: 'Sonar Wraith', biome: 'blackwater-abyss', role: 'distorter', tier: 'common', hull: 30, speed: 82, damage: 8, behavior: 'blink', color: 0x10152a, glow: 0x45d6ff, pressure: 'information pressure' },
  { id: 'veil-prowler', name: 'Veil Prowler', biome: 'blackwater-abyss', role: 'ambusher', tier: 'tier3', hull: 52, speed: 76, damage: 13, behavior: 'ambush', color: 0x05091a, glow: 0x70dfff, pressure: 'stillness invisibility pressure' },
  { id: 'blind-gnawer', name: 'Blind Gnawer', biome: 'blackwater-abyss', role: 'hunter', tier: 'common', hull: 34, speed: 100, damage: 11, behavior: 'soundHunter', color: 0x06080d, glow: 0x97f2ff, pressure: 'noise pressure' },
  { id: 'abyss-choir', name: 'Abyss Choir', biome: 'blackwater-abyss', role: 'distorter', tier: 'tier3', hull: 86, speed: 36, damage: 15, behavior: 'ranged', color: 0x08101f, glow: 0x78efff, pressure: 'perception pressure' },
  { id: 'blackwater-feeder', name: 'Blackwater Feeder', biome: 'blackwater-abyss', role: 'tank', tier: 'tier5', hull: 132, speed: 34, damage: 19, behavior: 'warden', color: 0x02030a, glow: 0x2f95ff, pressure: 'light devour pressure' },
  { id: 'null-seraph', name: 'Null Seraph', biome: 'blackwater-abyss', role: 'ambusher', tier: 'tier5', hull: 104, speed: 88, damage: 20, behavior: 'blink', color: 0x010204, glow: 0xffffff, pressure: 'existential pressure' },
  { id: 'spinefish-cluster', name: 'Spinefish Cluster', biome: 'coral-catacombs', role: 'swarm', tier: 'common', hull: 24, speed: 82, damage: 8, behavior: 'ranged', color: 0xff8fa3, glow: 0xf7f2df, pressure: 'projectile pressure' },
  { id: 'reefback-guardian', name: 'Reefback Guardian', biome: 'coral-catacombs', role: 'tank', tier: 'common', hull: 78, speed: 34, damage: 13, behavior: 'warden', color: 0xe2c8bb, glow: 0x83fff2, pressure: 'passage control' },
  { id: 'needle-reef-stalker', name: 'Needle Reef Stalker', biome: 'coral-catacombs', role: 'ambusher', tier: 'tier3', hull: 58, speed: 72, damage: 14, behavior: 'ambush', color: 0xd97991, glow: 0xf7f2df, pressure: 'wall ambush pressure' },
  { id: 'labyrinth-eel', name: 'Labyrinth Eel', biome: 'coral-catacombs', role: 'hunter', tier: 'tier3', hull: 66, speed: 98, damage: 14, behavior: 'flank', color: 0x4fc0b7, glow: 0xffa6b5, pressure: 'navigation mistakes' },
  { id: 'cathedral-eel', name: 'Cathedral Eel', biome: 'coral-catacombs', role: 'hunter', tier: 'tier5', hull: 112, speed: 82, damage: 18, behavior: 'ranged', color: 0xffa6b5, glow: 0xffffff, pressure: 'corridor sniping pressure' },
  { id: 'coral-saint', name: 'Coral Saint', biome: 'coral-catacombs', role: 'controller', tier: 'tier5', hull: 124, speed: 30, damage: 19, behavior: 'ranged', color: 0xf1a5b4, glow: 0xffffff, pressure: 'room manipulation' },
  { id: 'ice-ray', name: 'Ice Ray', biome: 'frozen-deep', role: 'controller', tier: 'common', hull: 36, speed: 54, damage: 9, behavior: 'ranged', color: 0x8fd7f2, glow: 0xd8f7ff, pressure: 'movement restriction' },
  { id: 'shard-crab', name: 'Shard Crab', biome: 'frozen-deep', role: 'tank', tier: 'common', hull: 70, speed: 38, damage: 13, behavior: 'warden', color: 0xb9d6df, glow: 0x85c7ff, pressure: 'defensive pressure' },
  { id: 'pale-lantern-fish', name: 'Pale Lantern Fish', biome: 'frozen-deep', role: 'controller', tier: 'common', hull: 28, speed: 66, damage: 7, behavior: 'swarm', color: 0xd5eff6, glow: 0x9fffff, pressure: 'system slow pressure' },
  { id: 'frost-warden', name: 'Frost Warden', biome: 'frozen-deep', role: 'controller', tier: 'tier3', hull: 96, speed: 30, damage: 16, behavior: 'warden', color: 0x6aa3b8, glow: 0xc9f7ff, pressure: 'escape denial' },
  { id: 'white-leviathan-spawn', name: 'White Leviathan Spawn', biome: 'frozen-deep', role: 'ambusher', tier: 'tier5', hull: 118, speed: 74, damage: 20, behavior: 'ambush', color: 0xe8f9ff, glow: 0xffffff, pressure: 'arena break pressure' },
  { id: 'rust-drone', name: 'Rust Drone', biome: 'machine-grave', role: 'machine', tier: 'common', hull: 36, speed: 58, damage: 9, behavior: 'ranged', color: 0x7e5339, glow: 0x9cff5d, pressure: 'crossfire pressure' },
  { id: 'grinder-walker', name: 'Grinder Walker', biome: 'machine-grave', role: 'tank', tier: 'common', hull: 82, speed: 44, damage: 15, behavior: 'warden', color: 0x555e5e, glow: 0xff9348, pressure: 'positional pressure' },
  { id: 'mine-layer', name: 'Mine Layer', biome: 'machine-grave', role: 'controller', tier: 'common', hull: 42, speed: 54, damage: 10, behavior: 'ranged', color: 0x33413f, glow: 0x9cff5d, pressure: 'navigation pressure' },
  { id: 'iron-pursuer', name: 'Iron Pursuer', biome: 'machine-grave', role: 'machine', tier: 'tier3', hull: 86, speed: 92, damage: 16, behavior: 'flank', color: 0x6f756d, glow: 0xc1ff77, pressure: 'adaptive pressure' },
  { id: 'foundry-angel', name: 'Foundry Angel', biome: 'machine-grave', role: 'machine', tier: 'tier5', hull: 126, speed: 86, damage: 20, behavior: 'ranged', color: 0x85908b, glow: 0xaaff64, pressure: 'high-intensity pressure' },
  { id: 'parasite-bloom', name: 'Parasite Bloom', biome: 'flesh-reef', role: 'parasite', tier: 'common', hull: 30, speed: 34, damage: 8, behavior: 'ranged', color: 0x8f2846, glow: 0xb5ff68, pressure: 'environmental corruption' },
  { id: 'fleshcrawler', name: 'Fleshcrawler', biome: 'flesh-reef', role: 'parasite', tier: 'common', hull: 34, speed: 108, damage: 12, behavior: 'flank', color: 0xa63f55, glow: 0xff95ab, pressure: 'panic pressure' },
  { id: 'spore-jelly', name: 'Spore Jelly', biome: 'flesh-reef', role: 'controller', tier: 'common', hull: 32, speed: 48, damage: 8, behavior: 'swarm', color: 0x7a3a82, glow: 0xb5ff68, pressure: 'visibility pressure' },
  { id: 'hive-shepherd', name: 'Hive Shepherd', biome: 'flesh-reef', role: 'parasite', tier: 'tier3', hull: 90, speed: 36, damage: 16, behavior: 'ranged', color: 0x9d314a, glow: 0xcaff7a, pressure: 'escalation pressure' },
  { id: 'cathedral-parasite', name: 'Cathedral Parasite', biome: 'flesh-reef', role: 'parasite', tier: 'tier5', hull: 132, speed: 42, damage: 20, behavior: 'warden', color: 0x6f1831, glow: 0xff6d99, pressure: 'arena manipulation' },
  { id: 'warp-ray', name: 'Warp Ray', biome: 'pressure-veil', role: 'distorter', tier: 'common', hull: 34, speed: 74, damage: 9, behavior: 'blink', color: 0x443785, glow: 0x71f7ff, pressure: 'prediction disruption' },
  { id: 'pressure-husk', name: 'Pressure Husk', biome: 'pressure-veil', role: 'tank', tier: 'common', hull: 62, speed: 32, damage: 15, behavior: 'warden', color: 0x2a2855, glow: 0xb889ff, pressure: 'pressure timing' },
  { id: 'phase-leech', name: 'Phase Leech', biome: 'pressure-veil', role: 'drainer', tier: 'common', hull: 24, speed: 96, damage: 8, behavior: 'leech', color: 0x211d52, glow: 0x8bfff2, pressure: 'spike punishment' },
  { id: 'veil-siren', name: 'Veil Siren', biome: 'pressure-veil', role: 'distorter', tier: 'tier3', hull: 88, speed: 52, damage: 16, behavior: 'ranged', color: 0x312b73, glow: 0xd4a7ff, pressure: 'navigation deception' },
  { id: 'paradox-serpent', name: 'Paradox Serpent', biome: 'pressure-veil', role: 'distorter', tier: 'tier5', hull: 122, speed: 82, damage: 21, behavior: 'blink', color: 0x181545, glow: 0xffffff, pressure: 'prediction confusion' },
  { id: 'hollow-drifter', name: 'Hollow Drifter', biome: 'hollow-trench', role: 'distorter', tier: 'common', hull: 42, speed: 48, damage: 10, behavior: 'blink', color: 0x05050a, glow: 0xff2d35, pressure: 'uncertainty' },
  { id: 'deadlight-eel', name: 'Deadlight Eel', biome: 'hollow-trench', role: 'drainer', tier: 'common', hull: 32, speed: 106, damage: 11, behavior: 'flank', color: 0x13080d, glow: 0x5d8cff, pressure: 'energy pressure' },
  { id: 'trench-mawling', name: 'Trench Mawling', biome: 'hollow-trench', role: 'swarm', tier: 'common', hull: 26, speed: 88, damage: 9, behavior: 'swarm', color: 0x17090b, glow: 0xff4551, pressure: 'swarm dread' },
  { id: 'abyss-herald', name: 'Abyss Herald', biome: 'hollow-trench', role: 'distorter', tier: 'tier3', hull: 104, speed: 34, damage: 17, behavior: 'ranged', color: 0x080509, glow: 0xff2d35, pressure: 'rule corruption' },
  { id: 'unseen-shape', name: 'The Unseen Shape', biome: 'hollow-trench', role: 'ambusher', tier: 'tier5', hull: 150, speed: 76, damage: 24, behavior: 'ambush', color: 0x000000, glow: 0xffffff, pressure: 'cosmic fear' },
];

const enemyRelicLootPools: Record<string, string[]> = {
  'angler-stalker': ['duskplate-lantern', 'tideglass-lens', 'azure-pressure-cell'],
  'hull-leech-swarm': ['grave-current-compass', 'musclewake-sacs'],
  'pressure-eel': ['bent-depth-gauge', 'murkbound-rudder'],
  'coral-mimic': ['coral-cartographer', 'reefbone-brace'],
  'blind-leviathan-spawn': ['abyssal-echo-organ', 'void-slip-ballast'],
  'reef-drifter': ['reefwake-rudders'],
  'current-eel': ['reefwake-rudders'],
  'needlefish-pack': ['azure-pressure-cell'],
  'tide-hunter': ['leviathan-scale-weave'],
  'coral-spearfin': ['sunwake-hydrofoils'],
  'sunflare-manta': ['reefwake-rudders'],
  'rotjaw-crab': ['rotroot-plating'],
  'grave-lamprey': ['drowned-bloom-sac'],
  'parasite-bloom': ['drowned-bloom-sac'],
  'widow-kelp-hydra': ['hydra-spine-harness'],
  'kelp-ripper': ['undertow-shear-keel'],
  'grave-bloom-cluster': ['rotroot-plating', 'drowned-bloom-sac'],
  'ember-ray': ['volcanic-intake-valve'],
  'boiler-crab': ['cindercoil-armor'],
  'magma-warden': ['furnace-pulse-core'],
  'scaldfin-predator': ['volcanic-intake-valve'],
  'ember-widow': ['furnace-pulse-core'],
  'sonar-wraith': ['echo-veil-shell'],
  'abyss-choir': ['blackwater-resonator'],
  'veil-prowler': ['echo-veil-shell'],
  'blackwater-feeder': ['blackwater-resonator'],
  'labyrinth-eel': ['reef-thread-compass'],
  'reefback-guardian': ['coral-husk-armor'],
  'coral-saint': ['spiral-brain-coral'],
  'needle-reef-stalker': ['reef-thread-compass'],
  'cathedral-eel': ['spiral-brain-coral'],
};

const enemySpecials: Record<string, string> = {
  'angler-stalker': 'lure-flash-ambush',
  'hull-leech-swarm': 'hull-oxygen-attach',
  'pressure-eel': 'boost-punish-charge',
  'coral-mimic': 'terrain-disguise-burst',
  'blind-leviathan-spawn': 'sonar-distortion-breach',
  'needlefish-pack': 'split-pack-rush',
  'reef-drifter': 'pass-behind-stalker',
  'current-eel': 'current-strip-weaver',
  'sunflare-manta': 'solar-flash-washout',
  'coral-spearfin': 'straight-line-jouster',
  'tide-hunter': 'velocity-predictor',
  'glassfin-seraph': 'afterimage-blink',
  'vinehook-stalker': 'vine-tether-pull',
  'rotjaw-crab': 'armored-front-crab',
  'grave-lamprey': 'oxygen-drain-detach',
  'kelp-ripper': 'kelp-cover-pounce',
  'grave-bloom-cluster': 'expanding-spore-rings',
  'widow-kelp-hydra': 'multi-head-vine-lanes',
  'green-widow': 'living-kelp-maze',
  'ember-ray': 'slow-heat-orb',
  'boiler-crab': 'damage-vent-heat',
  'ash-serpent': 'burrow-eruption-line',
  'scaldfin-predator': 'burning-trail-hunter',
  'magma-warden': 'permanent-heat-corruptor',
  'ember-widow': 'chain-lunge-window',
  'cinder-revenant': 'rhythm-teleport',
  'sonar-wraith': 'sonar-vulnerable-wraith',
  'veil-prowler': 'motionless-invisible-prowler',
  'blind-gnawer': 'noise-fed-gnawer',
  'abyss-choir': 'false-sonar-decoys',
  'blackwater-feeder': 'light-devouring-tank',
  'null-seraph': 'blind-spot-vanisher',
  'spinefish-cluster': 'death-thorn-burst',
  'reefback-guardian': 'armored-front-weak-rear',
  'needle-reef-stalker': 'wall-edge-ambusher',
  'labyrinth-eel': 'corridor-turn-blocker',
  'cathedral-eel': 'charged-corridor-sniper',
  'coral-saint': 'coral-field-arranger',
  'ice-ray': 'turn-slow-freeze-beam',
  'shard-crab': 'shatter-shell-burst',
  'pale-lantern-fish': 'glow-bait-system-slow',
  'frost-warden': 'expanding-ice-prison',
  'white-leviathan-spawn': 'cracking-ice-lanes',
  'rust-drone': 'drone-formation-crossfire',
  'grinder-walker': 'grinder-cone-contact',
  'mine-layer': 'actual-mine-layer',
  'iron-pursuer': 'adaptive-kite-punisher',
  'foundry-angel': 'alternating-weapon-modes',
  'parasite-bloom': 'growing-infection-seeds',
  'fleshcrawler': 'edge-pounce-crawler',
  'spore-jelly': 'death-spore-cloud',
  'hive-shepherd': 'parasite-buffer-summoner',
  'cathedral-parasite': 'living-wall-manipulator',
  'warp-ray': 'delayed-echo-strike',
  'pressure-husk': 'hold-still-pressure-wave',
  'phase-leech': 'pressure-energy-leech',
  'veil-siren': 'false-route-siren',
  'paradox-serpent': 'delayed-trail-memory',
  'hollow-drifter': 'sonar-only-drifter',
  'deadlight-eel': 'direct-energy-drain',
  'trench-mawling': 'surround-before-close',
  'abyss-herald': 'temporary-rule-corruption',
  'unseen-shape': 'outside-vision-breach',
};

for (const enemy of enemies) {
  enemy.lootPool ??= enemyRelicLootPools[enemy.id];
  enemy.special ??= enemySpecials[enemy.id];
}

export const bosses: BossDefinition[] = [
  { id: 'reef-tyrant', name: 'Reef Tyrant', biome: 'sunlit-shallows', tier: 1, hull: 180, color: 0x57c7bd, phases: ['direct charges', 'destroys coral cover', 'wave shocks push into reefs'] },
  { id: 'twinmaw-current-lords', name: 'Twinmaw Current Lords', biome: 'sunlit-shallows', tier: 2, hull: 220, color: 0x3d91ff, phases: ['alternating charges', 'crossing current beams', 'synchronized opposite charges'] },
  { id: 'leviathan-fry-matriarch', name: 'Leviathan Fry Matriarch', biome: 'sunlit-shallows', tier: 3, hull: 260, color: 0x2f9c96, phases: ['summons swarms', 'arena-wide tidal pushes', 'rotating pressure zones'] },
  { id: 'sunflare-devourer', name: 'Sunflare Devourer', biome: 'sunlit-shallows', tier: 4, hull: 300, color: 0xf3cf68, phases: ['bright flash attacks', 'fake weak points', 'light distortion fields'] },
  { id: 'horizon-emperor', name: 'The Horizon Emperor', biome: 'sunlit-shallows', tier: 5, hull: 360, color: 0xffd67a, phases: ['current manipulation', 'collapsing reef arenas', 'flooded room sections'] },
  { id: 'drowned-harvester', name: 'Drowned Harvester', biome: 'kelp-graveyards', tier: 1, hull: 190, color: 0x74492d, phases: ['debris projectiles', 'wreck storms', 'entangling vine hazards'] },
  { id: 'kelp-maw-twins', name: 'Kelp Maw Twins', biome: 'kelp-graveyards', tier: 2, hull: 230, color: 0x315d34, phases: ['synchronized ambushes', 'room division attacks', 'closing trap zones'] },
  { id: 'cathedral-root', name: 'Cathedral Root', biome: 'kelp-graveyards', tier: 3, hull: 270, color: 0x173f21, phases: ['expanding roots', 'oxygen-draining spores', 'collapsing pathways'] },
  { id: 'leviathan-vinecoil', name: 'Leviathan Vinecoil', biome: 'kelp-graveyards', tier: 4, hull: 315, color: 0x0f2f19, phases: ['wraps room edges', 'shrinks arena', 'drags through hazards'] },
  { id: 'grave-bloom', name: 'The Grave Bloom', biome: 'kelp-graveyards', tier: 5, hull: 370, color: 0x39ff64, phases: ['living maze walls', 'room layout transformation', 'endless elite predators'] },
  { id: 'furnace-maw', name: 'Furnace Maw', biome: 'thermal-scar', tier: 1, hull: 190, color: 0xff6a2a, phases: ['terrain eruptions', 'overheating attacks', 'collapsing lava floors'] },
  { id: 'ash-cyclops', name: 'The Ash Cyclops', biome: 'thermal-scar', tier: 2, hull: 235, color: 0xff9c45, phases: ['magma bombardments', 'rotating laser vents', 'heat shockwaves'] },
  { id: 'molten-cathedral', name: 'Molten Cathedral', biome: 'thermal-scar', tier: 3, hull: 280, color: 0xff7d2d, phases: ['living fortress attacks', 'lava flooding', 'environmental collapse'] },
  { id: 'searing-crown', name: 'The Searing Crown', biome: 'thermal-scar', tier: 4, hull: 325, color: 0xffd05e, phases: ['heat storms', 'visibility reduction', 'overheat punishment waves'] },
  { id: 'worldburn-leviathan', name: 'Worldburn Leviathan', biome: 'thermal-scar', tier: 5, hull: 385, color: 0xffad37, phases: ['eruption patterns', 'volcanic tidal waves', 'arena-wide collapse'] },
  { id: 'blind-choir', name: 'The Blind Choir', biome: 'blackwater-abyss', tier: 1, hull: 185, color: 0x45d6ff, phases: ['light extinction', 'fake sonar signals', 'sound-hunting frenzy'] },
  { id: 'abyss-watcher', name: 'Abyss Watcher', biome: 'blackwater-abyss', tier: 2, hull: 230, color: 0x78efff, phases: ['invisible movement', 'sonar distortion', 'sudden ambush chains'] },
  { id: 'hollow-organism', name: 'The Hollow Organism', biome: 'blackwater-abyss', tier: 3, hull: 275, color: 0x97f2ff, phases: ['darkness pulses', 'shifting geometry', 'false safe zones'] },
  { id: 'deepveil-monarch', name: 'Deepveil Monarch', biome: 'blackwater-abyss', tier: 4, hull: 330, color: 0xc7f6ff, phases: ['hallucination attacks', 'false room generation', 'minimap disruption'] },
  { id: 'black-choir', name: 'The Black Choir', biome: 'blackwater-abyss', tier: 5, hull: 400, color: 0xffffff, phases: ['visibility collapse', 'impossible movement', 'corrupted sonar failure'] },
  { id: 'reefback-matron', name: 'Reefback Matron', biome: 'coral-catacombs', tier: 1, hull: 190, color: 0xe2c8bb, phases: ['armored charges', 'Spinefish summons', 'arena routes blocked'] },
  { id: 'maze-maw', name: 'The Maze Maw', biome: 'coral-catacombs', tier: 2, hull: 235, color: 0x4fc0b7, phases: ['attacks from walls', 'coral paths open and close', 'rotating maze pockets'] },
  { id: 'spiral-guardian', name: 'Spiral Guardian', biome: 'coral-catacombs', tier: 3, hull: 280, color: 0xf7f2df, phases: ['coral beam attacks', 'rotating arena', 'maze hazard shifts'] },
  { id: 'limestone-serpent', name: 'The Limestone Serpent', biome: 'coral-catacombs', tier: 4, hull: 330, color: 0xdccfc1, phases: ['breaks walls', 'rebuilds paths', 'constant rerouting'] },
  { id: 'catacomb-crownbeast', name: 'Catacomb Crownbeast', biome: 'coral-catacombs', tier: 5, hull: 380, color: 0xff8fa3, phases: ['living coral attacks', 'arena becomes maze', 'mimics spawn from walls'] },
  { id: 'icebreaker-crown', name: 'Icebreaker Crown', biome: 'frozen-deep', tier: 1, hull: 190, color: 0x8fd7f2, phases: ['ice charges', 'arena edges freeze', 'shattering ice hazards'] },
  { id: 'frostglass-twins', name: 'Frostglass Twins', biome: 'frozen-deep', tier: 2, hull: 235, color: 0xb9d6df, phases: ['mirror movement', 'projectile reflection', 'crossing ice beams'] },
  { id: 'pale-engine-husk-boss', name: 'Pale Engine Husk', biome: 'frozen-deep', tier: 3, hull: 280, color: 0xd5eff6, phases: ['energy systems freeze', 'dead zones appear', 'boost windows disabled'] },
  { id: 'cryo-monarch', name: 'The Cryo Monarch', biome: 'frozen-deep', tier: 4, hull: 335, color: 0xc9f7ff, phases: ['ice wall summons', 'movement slowdown', 'minimap freeze and vision fog'] },
  { id: 'absolute-zero-leviathan', name: 'Absolute Zero Leviathan', biome: 'frozen-deep', tier: 5, hull: 390, color: 0xd8f7ff, phases: ['freeze waves', 'shattering ice hazards', 'movement lockdown'] },
  { id: 'iron-leviathan', name: 'Iron Leviathan', biome: 'machine-grave', tier: 1, hull: 200, color: 0x7e5339, phases: ['drone deployment', 'mine zones', 'arena machinery activation'] },
  { id: 'factory-spine', name: 'Factory Spine', biome: 'machine-grave', tier: 2, hull: 245, color: 0x555e5e, phases: ['conveyor arena', 'crushing walls', 'mechanical arm traps'] },
  { id: 'assembly-cathedral', name: 'Assembly Cathedral', biome: 'machine-grave', tier: 3, hull: 290, color: 0x85908b, phases: ['builds enemies mid-fight', 'rotating hazards', 'shifting factory floor'] },
  { id: 'forge-king', name: 'The Forge King', biome: 'machine-grave', tier: 4, hull: 345, color: 0xff9348, phases: ['adaptive weapons', 'reactive armor', 'mechanical counterattacks'] },
  { id: 'machine-choir', name: 'The Machine Choir', biome: 'machine-grave', tier: 5, hull: 400, color: 0x9cff5d, phases: ['synchronized attack systems', 'mechanized arena', 'environmental weaponization'] },
  { id: 'brood-cathedral', name: 'Brood Cathedral', biome: 'flesh-reef', tier: 1, hull: 200, color: 0x8f2846, phases: ['parasite spawning', 'infection spread', 'living walls close in'] },
  { id: 'flesh-regent', name: 'Flesh Regent', biome: 'flesh-reef', tier: 2, hull: 245, color: 0xa63f55, phases: ['mutation attacks', 'absorbs corpses', 'regenerates unless growths are destroyed'] },
  { id: 'organ-throne', name: 'Organ Throne', biome: 'flesh-reef', tier: 3, hull: 295, color: 0x9d314a, phases: ['living room attacks', 'pulsating walls', 'blood pressure waves'] },
  { id: 'bloom-saint', name: 'The Bloom Saint', biome: 'flesh-reef', tier: 4, hull: 350, color: 0xff6d99, phases: ['infection storms', 'regenerating flesh zones', 'parasite waves'] },
  { id: 'leviathan-heart', name: 'Leviathan Heart', biome: 'flesh-reef', tier: 5, hull: 420, color: 0xff658d, phases: ['organic arena growth', 'biome transformation', 'body-horror collapse'] },
  { id: 'pressure-warden', name: 'Pressure Warden', biome: 'pressure-veil', tier: 1, hull: 205, color: 0x443785, phases: ['pressure waves', 'gravity distortion', 'hull stress attacks'] },
  { id: 'folded-maw', name: 'The Folded Maw', biome: 'pressure-veil', tier: 2, hull: 250, color: 0x312b73, phases: ['arena geometry bends', 'projectiles warp', 'paths fold into hazards'] },
  { id: 'veil-oracle', name: 'Veil Oracle', biome: 'pressure-veil', tier: 3, hull: 300, color: 0xd4a7ff, phases: ['false enemy copies', 'minimap lies', 'shifting exits'] },
  { id: 'bent-leviathan', name: 'The Bent Leviathan', biome: 'pressure-veil', tier: 4, hull: 360, color: 0x8bfff2, phases: ['folded movement', 'impossible angle attacks', 'room geometry collapses inward'] },
  { id: 'paradox-godform', name: 'Paradox Godform', biome: 'pressure-veil', tier: 5, hull: 430, color: 0xb889ff, phases: ['time-delayed attacks', 'warped pressure storms', 'fake death phases'] },
  { id: 'hollow-witness', name: 'Hollow Witness', biome: 'hollow-trench', tier: 1, hull: 215, color: 0xff2d35, phases: ['observes before attacking', 'fear zones spread', 'sonar distortion'] },
  { id: 'deadlight-regent', name: 'Deadlight Regent', biome: 'hollow-trench', tier: 2, hull: 265, color: 0x5d8cff, phases: ['energy drain waves', 'corruption bullets', 'dark room pulses'] },
  { id: 'trench-choir', name: 'The Trench Choir', biome: 'hollow-trench', tier: 3, hull: 320, color: 0xff4551, phases: ['multiple voices', 'sound hallucinations', 'summoned swarms'] },
  { id: 'drowned-star', name: 'The Drowned Star', biome: 'hollow-trench', tier: 4, hull: 390, color: 0xf7f7ff, phases: ['gravitational pull attacks', 'room space warping', 'void center pull'] },
  { id: 'thing-below-all-water', name: 'The Thing Below All Water', biome: 'hollow-trench', tier: 5, hull: 500, color: 0xff2d35, phases: ['impossible creature reveal', 'arena collapse', 'UI and sonar rules break', 'abyssal reality collapse'] },
];

const bossRelicIds: Record<string, string> = {
  'reef-tyrant': 'tyrant-jawplate',
  'twinmaw-current-lords': 'twin-current-hearts',
  'leviathan-fry-matriarch': 'broodwake-organ',
  'sunflare-devourer': 'solar-maw-reactor',
  'horizon-emperor': 'emperors-abyss-crown',
  'drowned-harvester': 'harvester-hooks',
  'kelp-maw-twins': 'twin-vinemaws',
  'cathedral-root': 'root-cathedral-spine',
  'leviathan-vinecoil': 'vinecoil-throne',
  'grave-bloom': 'grave-bloom-heart',
  'furnace-maw': 'furnace-teeth',
  'ash-cyclops': 'cyclops-core-eye',
  'molten-cathedral': 'cathedral-furnace',
  'searing-crown': 'crown-of-embers',
  'worldburn-leviathan': 'worldburn-heart',
  'blind-choir': 'choir-resonance',
  'abyss-watcher': 'watcher-retina',
  'hollow-organism': 'organ-pulse-node',
  'deepveil-monarch': 'monarch-veilskin',
  'black-choir': 'choir-of-the-abyss',
  'reefback-matron': 'matron-shell',
  'maze-maw': 'maw-compass',
  'spiral-guardian': 'spiral-crown',
  'limestone-serpent': 'limestone-spine',
  'catacomb-crownbeast': 'crownbeast-skull',
};

for (const boss of bosses) {
  boss.bossRelicId ??= bossRelicIds[boss.id];
  boss.patternId ??= boss.id;
}

export const projectRules: ProjectRuleDefinition[] = [
  { id: 'atmosphere-first', rule: 'Every room should feel like hostile abyssal ocean first: ancient, submerged, dark, pressurized, alive, and dangerous.' },
  { id: 'ocean-before-industry', rule: 'Industrial elements support submarines, wrecks, abandoned stations, and Machine Grave only; the dominant identity is ancient ocean abyss, not a factory game underwater.' },
  { id: 'readability-second', rule: 'Enemies, hazards, interactables, silhouettes, and warning cues must remain readable despite darkness and distortion.' },
  { id: 'fairness-over-randomness', rule: 'Deaths should punish greed, panic, poor movement, bad resource management, or ignored tells, not unavoidable randomness.' },
  { id: 'darkness-is-gameplay', rule: 'Darkness hides threats, changes routing, makes sonar valuable, and turns information into a resource.' },
  { id: 'strong-not-invincible-builds', rule: 'Relics create strong synergies and playstyles but never remove survival pressure or movement skill.' },
  { id: 'movement-threatening-enemies', rule: 'Enemies must hunt, flank, ambush, drain, punish boosting, and manipulate space instead of acting like target dummies.' },
  { id: 'silhouette-first-sprites', rule: 'Sprites must communicate enemy role, movement type, danger level, biome identity, and attack behavior without labels.' },
  { id: 'marine-shape-language', rule: 'Enemy shapes derive from abyssal marine life, reefs, parasites, pressure distortion, and drowned ecology; machine silhouettes are rusted, broken, and biome-limited.' },
  { id: 'real-submarine-player', rule: 'The player vessel should read as a weathered survival submarine with thick hull, sonar dish, ballast tanks, pipes, floodlights, rivets, vents, rust, warning lamps, and repeated dive modifications.' },
  { id: 'no-placeholder-art', rule: 'Avoid rectangles, empty grid rooms, abstract enemy icons, passive sprites, clean sci-fi assets, sterile corridors, and flat square arenas.' },
];

export const designNotes: DesignNoteDefinition[] = [
  {
    id: 'core-loop',
    title: 'Core Loop',
    points: [
      'Start dive, enter a procedural biome, explore rooms, fight hostile enemies, manage hull oxygen energy pressure and visibility.',
      'Find power-ups, relics, events, puzzles, hidden paths, and the descent portal before moving deeper.',
      'Bosses grant relic XP and run-defining rewards; death returns samples for capped meta progression.',
    ],
  },
  {
    id: 'floor-structure',
    title: 'Floor Structure',
    points: [
      'A label like Blackwater Abyss 2-3 means biome Blackwater Abyss, tier 2, floor 3.',
      'Every biome has tiers 1 through 5, each with floors 1 through 5.',
      'Bosses appear on 1-5, 2-5, 3-5, 4-5, and 5-5.',
    ],
  },
  {
    id: 'threat-escalation',
    title: 'Threat Escalation',
    points: [
      'Depth raises enemy aggression, elite rates, corruption, pressure, room complexity, visibility loss, and boss phase complexity.',
      'Late game can add fake minimap paths, false portals, fake loot, corrupted sonar, distorted UI, and impossible geometry.',
    ],
  },
  {
    id: 'stormwake-refinement',
    title: 'Stormwake Systems To Refine',
    points: [
      'Keep the left-side HUD and relic leveling foundation, but skin it as a compact submarine sonar console with oceanographic instruments and pressure-worn materials.',
      'Keep procedural biome and relic identity systems, but avoid passive enemies, sterile rooms, rectangle sprites, and low-threat combat.',
    ],
  },
  {
    id: 'sprite-shape-language',
    title: 'Sprite Shape Language',
    points: [
      'Ambush predators use long narrow bodies, oversized jaws, glowing lures, thin fins, drifting movement, and sudden lunges.',
      'Swarm creatures use small sharp silhouettes, clustered twitch motion, exaggerated mouths or eyes, and surrounding attacks.',
      'Heavy creatures use wide armored fronts, thick silhouettes, claws or shell plating, and slow oppressive movement.',
      'Organic horror uses tendrils, exposed organs, pulsing flesh, asymmetry, wall-crawling, and parasite lunges.',
      'Corruption enemies use warped silhouettes, flickering visibility, impossible anatomy, red-black glow, delayed motion, and phasing.',
      'Machine enemies are rusted, asymmetrical, repaired, sonar-sensored, and confined to the mechanical ecology of Machine Grave.',
    ],
  },
  {
    id: 'map-art-direction',
    title: 'Map Art Direction',
    points: [
      'Rooms should contain coral structures, wreckage, sea growth, cliffs, cave walls, kelp forests, vents, bones, bioluminescent plants, broken glass, ancient ruins, and drifting debris.',
      'Avoid flat rectangles, empty arenas, simple square rooms, and sterile corridors.',
      'Layouts should imply cover, hazards, vertical layering, environmental storytelling, and traversal pressure.',
      'Room transitions should feel physical through sonar fades, lighting changes, gradual darkness reveal, and distant silhouettes.',
    ],
  },
];

export const tutorialPhases: TutorialPhaseDefinition[] = [
  { phase: 1, name: 'Movement', teaches: ['heavy drift', 'turning', 'momentum', 'boosting', 'collision danger'] },
  { phase: 2, name: 'Sonar', teaches: ['sonar pulses', 'hidden enemies', 'darkness', 'floodlights'] },
  { phase: 3, name: 'Resources', teaches: ['oxygen', 'energy', 'pressure', 'repairs'] },
  { phase: 4, name: 'Combat', teaches: ['enemy movement', 'dodging', 'positioning', 'aggression', 'sound danger'] },
  { phase: 5, name: 'Power-Ups', teaches: ['temporary boosts', 'timers', 'aggressive timing', 'momentum windows'] },
  { phase: 6, name: 'Relics', teaches: ['relic slots', 'rarity', 'levels', 'build identity', 'first visible gameplay change'] },
  { phase: 7, name: 'Procedural Exploration', teaches: ['room routing', 'minimap reading', 'portal searching', 'hidden room awareness'] },
];

export const eventRooms: EventDefinition[] = [
  { id: 'damaged-scout-rescue', biome: 'sunlit-shallows', name: 'Damaged Scout Sub Rescue', hook: 'A scout pings through cracked glass beside a reef shelf.', reward: 'oxygen', risk: 'Reef predators converge if the rescue takes too long.' },
  { id: 'current-navigation-trial', biome: 'sunlit-shallows', name: 'Current Navigation Trial', hook: 'Ancient turbines create safe and deadly current lanes.', reward: 'power-up', risk: 'Collisions punish rushed boosts.' },
  { id: 'reef-mirror-puzzle', biome: 'sunlit-shallows', name: 'Reef Mirror Puzzle', hook: 'Coral mirrors catch pale sunlight from above.', reward: 'relic-xp', risk: 'Misalignment wakes a guardian pack.' },
  { id: 'oxygen-spore-bloom', biome: 'kelp-graveyards', name: 'Oxygen Spore Bloom', hook: 'A wreck is sealed by green spore sacks.', reward: 'oxygen', risk: 'Spores can drain oxygen if ruptured carelessly.' },
  { id: 'living-kelp-maze', biome: 'kelp-graveyards', name: 'Living Kelp Maze', hook: 'The exit moves when the kelp breathes.', reward: 'risk-reward', risk: 'Entanglement pulls the submarine into hidden predators.' },
  { id: 'magma-stabilization', biome: 'thermal-scar', name: 'Magma Stabilization', hook: 'Volcanic pumps need rerouting before the room boils.', reward: 'scrap', risk: 'Heat zones expand after every wrong switch.' },
  { id: 'overheating-reactor', biome: 'thermal-scar', name: 'Overheating Reactor Room', hook: 'A dead station reactor vents pressure in timed pulses.', reward: 'power-up', risk: 'Overheat can become hull damage.' },
  { id: 'false-sonar-event', biome: 'blackwater-abyss', name: 'False Sonar Event', hook: 'Every ping returns more contacts than entered the room.', reward: 'lore', risk: 'Fake signals hide one real ambusher.' },
  { id: 'no-light-predator-room', biome: 'blackwater-abyss', name: 'No-Light Predator Room', hook: 'Floodlights die as something circles outside sonar range.', reward: 'risk-reward', risk: 'Boosting attracts sound hunters.' },
  { id: 'coral-glyph-puzzle', biome: 'coral-catacombs', name: 'Coral Glyph Puzzle', hook: 'Three sealed glyphs rotate the reef corridors.', reward: 'relic-xp', risk: 'Wrong turns wake mimics.' },
  { id: 'no-minimap-maze', biome: 'coral-catacombs', name: 'No-Minimap Maze', hook: 'The sonar map collapses into spiral static.', reward: 'risk-reward', risk: 'Backtracking lowers reward quality.' },
  { id: 'frozen-generator-repair', biome: 'frozen-deep', name: 'Frozen Generator Repair', hook: 'A white generator needs heat restored without cracking the core.', reward: 'power-up', risk: 'Cold slows systems during the repair.' },
  { id: 'no-boost-tunnel', biome: 'frozen-deep', name: 'No-Boost Tunnel', hook: 'Thin ice responds to engine noise.', reward: 'relic-xp', risk: 'Boosting breaks cover and spawns hunters.' },
  { id: 'conveyor-overload', biome: 'machine-grave', name: 'Conveyor Overload', hook: 'Factory belts drag mines toward the submarine.', reward: 'scrap', risk: 'Machinery damage rises until switches are hit.' },
  { id: 'drone-shutdown-puzzle', biome: 'machine-grave', name: 'Drone Shutdown Puzzle', hook: 'Green optics track every wrong terminal.', reward: 'power-up', risk: 'Failed inputs deploy Rust Drones.' },
  { id: 'infection-chamber', biome: 'flesh-reef', name: 'Infection Chamber', hook: 'The walls breathe around a sealed biomass gate.', reward: 'risk-reward', risk: 'Infection spreads if growths are left alive.' },
  { id: 'biomass-sacrifice-gate', biome: 'flesh-reef', name: 'Biomass Sacrifice Gate', hook: 'A living lock accepts oxygen or enemy remains.', reward: 'relic-xp', risk: 'Oxygen sacrifice can leave the next room dangerous.' },
  { id: 'pressure-core-transport', biome: 'pressure-veil', name: 'Pressure Core Transport', hook: 'A core bends the room around the submarine.', reward: 'relic-xp', risk: 'Pressure spikes follow sharp movement.' },
  { id: 'folded-door-puzzle', biome: 'pressure-veil', name: 'Folded Door Puzzle', hook: 'Doors shift after sonar pulses and lie on the minimap.', reward: 'risk-reward', risk: 'Wrong doors lead to false routes.' },
  { id: 'hallucination-room', biome: 'hollow-trench', name: 'Hallucination Room', hook: 'The HUD reports enemies that are not there, then misses one that is.', reward: 'lore', risk: 'Corruption increases while the player hesitates.' },
  { id: 'abyss-altar-sacrifice', biome: 'hollow-trench', name: 'Abyss Altar Sacrifice', hook: 'A red altar offers power for oxygen, hull, or map certainty.', reward: 'risk-reward', risk: 'The curse can persist across the floor.' },
];

export const merchants: MerchantDefinition[] = [
  { id: 'scavenger-traders', name: 'Scavenger Traders', stock: ['repairs', 'oxygen', 'basic power-ups', 'map information'], mood: 'desperate, patched, useful, and never fully safe' },
  { id: 'cult-vendors', name: 'Cult Vendors', stock: ['risky relic upgrades', 'cursed items', 'forbidden knowledge'], mood: 'ritualistic, suspicious, and pressure-worshipping' },
  { id: 'machine-vending-stations', name: 'Machine Vending Stations', stock: ['energy tools', 'drone parts', 'mechanical upgrades'], mood: 'dead facility automation still selling to intruders' },
  { id: 'black-market-submarines', name: 'Black-Market Submarines', stock: ['rare power-ups', 'relic rerolls', 'high-risk upgrades'], mood: 'armed, predatory, and opportunistic' },
  { id: 'wandering-abyss-merchants', name: 'Wandering Abyss Merchants', stock: ['strange relic services', 'unknown items', 'late-game corruption deals'], mood: 'impossible, helpful, and probably not human' },
];

export const statusEffects: StatusEffectDefinition[] = [
  { id: 'heat', name: 'Heat', effect: 'Overheating damage and system stress.', commonBiomes: ['thermal-scar'] },
  { id: 'corrosion', name: 'Corrosion', effect: 'Reduces armor and hull integrity.', commonBiomes: ['machine-grave', 'flesh-reef'] },
  { id: 'emp', name: 'EMP', effect: 'Temporarily disables systems.', commonBiomes: ['machine-grave', 'blackwater-abyss'] },
  { id: 'infection', name: 'Infection', effect: 'Damage over time and biological distortion.', commonBiomes: ['flesh-reef'] },
  { id: 'freeze', name: 'Freeze', effect: 'Slows movement and systems.', commonBiomes: ['frozen-deep'] },
  { id: 'hull-rupture', name: 'Hull Rupture', effect: 'Creates oxygen leaks.', commonBiomes: ['kelp-graveyards', 'coral-catacombs', 'hollow-trench'] },
  { id: 'pressure-rupture', name: 'Pressure Rupture', effect: 'Creates explosive hull instability.', commonBiomes: ['pressure-veil', 'hollow-trench'] },
  { id: 'sonar-disruption', name: 'Sonar Disruption', effect: 'Creates false readings and hides enemies.', commonBiomes: ['blackwater-abyss', 'hollow-trench'] },
];

export const weaponCategories: WeaponCategoryDefinition[] = [
  { id: 'rapid-fire-cannons', name: 'Rapid-Fire Cannons', role: 'Reliable sustained pressure with relic rhythm synergies.' },
  { id: 'torpedoes', name: 'Torpedoes', role: 'Slow heavy hits that reward positioning and timing.' },
  { id: 'sonar-pulse-weapons', name: 'Sonar Pulse Weapons', role: 'Information-damage hybrid for hidden and ambush enemies.' },
  { id: 'electric-launchers', name: 'Electric Launchers', role: 'Crowd control and chain damage against clustered enemies.' },
  { id: 'industrial-drills', name: 'Industrial Drills', role: 'Close-range high-risk damage that pairs with sustain relics.' },
  { id: 'spread-shot-launchers', name: 'Spread-Shot Launchers', role: 'Area coverage for swarms and narrow corridors.' },
  { id: 'precision-railguns', name: 'Precision Railguns', role: 'Long-range weak-point punishment with low panic tolerance.' },
  { id: 'pressure-burst-weapons', name: 'Pressure Burst Weapons', role: 'Environmental shockwaves that interact with pressure hazards.' },
];

export const replayModifiers: ReplayModifierDefinition[] = [
  { id: 'cursed-run', name: 'Cursed Run', pressure: 'Every floor adds a curse with a compensating reward.' },
  { id: 'darkness-run', name: 'Darkness Run', pressure: 'Visibility is reduced and sonar becomes the main routing tool.' },
  { id: 'elite-heavy-run', name: 'Elite-Heavy Run', pressure: 'More elite rooms and stronger elite mutations.' },
  { id: 'low-oxygen-run', name: 'Low Oxygen Run', pressure: 'Oxygen drains faster and oxygen rooms become critical.' },
  { id: 'biome-mutation-run', name: 'Biome Mutation Run', pressure: 'Biome hazards bleed into rooms where they do not normally belong.' },
  { id: 'challenge-seed', name: 'Challenge Seed', pressure: 'Fixed seed for repeatable routing, boss, and relic competition.' },
  { id: 'pressure-overload-run', name: 'Pressure Overload Run', pressure: 'Pressure spikes earlier and more often.' },
  { id: 'machine-uprising-run', name: 'Machine Uprising Run', pressure: 'Automated enemies and machine hazards invade multiple biomes.' },
];

export const submarineArchetypes: DesignNoteDefinition[] = [
  { id: 'fast-scout', title: 'Fast Scout', points: ['high speed', 'low hull', 'strong sonar', 'fragile'] },
  { id: 'balanced-explorer', title: 'Balanced Explorer', points: ['balanced hull', 'balanced energy', 'balanced speed'] },
  { id: 'armored-industrial-submarine', title: 'Armored Industrial Submarine', points: ['high hull', 'slow movement', 'strong pressure resistance', 'poor acceleration'] },
];

export const factionNotes: DesignNoteDefinition[] = [
  { id: 'abyssal-scavengers', title: 'Abyssal Scavengers', points: ['patched metal', 'welding marks', 'scavenged parts', 'dim yellow lamps'] },
  { id: 'deep-cult', title: 'Deep Cult', points: ['ritual diving suits', 'glowing abyss symbols', 'distorted submarine hulls', 'bone-like decorations'] },
  { id: 'automated-defense-network', title: 'Automated Seafloor Defense Network', points: ['industrial steel', 'rotating machinery', 'glowing sensors', 'toxic green lights'] },
  { id: 'leviathan-hunters', title: 'Leviathan Hunters', points: ['reinforced armor', 'harpoon systems', 'giant creature trophies', 'heavy weapon rigs'] },
  { id: 'hollow-touched', title: 'Hollow-Touched', points: ['warped bodies', 'impossible geometry', 'corrupted sonar glow', 'red-black distortion'] },
];

export const presentationNotes: DesignNoteDefinition[] = [
  {
    id: 'ui-system',
    title: 'UI System',
    points: [
      'Left-side HUD, large gameplay viewport, clean information separation.',
      'Show hull, oxygen, energy, pressure, biome/floor, minimap, power-up timers, relics, relic levels, portal discovery, and danger warnings.',
      'Avoid MMO hotbars, giant damage numbers, full stat sheets in combat, and constant tutorial popups.',
      'Low oxygen pulses warnings, corruption warps UI, pressure shakes gauges, low hull flickers red, sonar disruption distorts minimap.',
    ],
  },
  {
    id: 'audio',
    title: 'Audio Design',
    points: [
      'Deep sonar pulses, creaking metal, muffled underwater explosions, pressure groans, low oxygen breathing, distant machine hum, predator movement, boss roars, and corrupted whispers.',
      'Music escalates by biome depth, corruption, boss phase, and elite room danger.',
      'Silence should be used as a threat in the scariest rooms.',
    ],
  },
  {
    id: 'visual-fx',
    title: 'Visual FX',
    points: [
      'Sonar distortion, underwater particles, drifting debris, bioluminescent bloom, fog density, heat shimmer, freezing overlays, corruption warping, pressure cracks, condensation, cracked glass, toxic clouds, and flesh pulses.',
      'Use industrial sparks and hard machinery effects mainly for submarines, wrecked facilities, and Machine Grave.',
    ],
  },
  {
    id: 'death-and-endings',
    title: 'Death And Endings',
    points: [
      'Death screen should show depth, relic progression, biome reached, bosses defeated, corruption, relic discoveries, enemies killed, and samples earned.',
      'Final biome is Hollow Trench and final boss is The Thing Below All Water.',
      'Endings include escape, corruption, abyss acceptance, and endless descent mode.',
    ],
  },
];
