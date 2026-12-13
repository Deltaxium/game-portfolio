import { biomeOrder, biomes, bosses, enemies, gameTitle, powerUps, relics } from '../config/designData';
import type {
  BiomeDefinition,
  BiomeId,
  BossDefinition,
  EnemyDefinition,
  PowerUpDefinition,
  RelicDefinition,
  RelicRarity,
  RoomType,
} from '../config/designData';
import { createRng } from './rng';

export type Vector2 = {
  x: number;
  y: number;
};

export type RoomNode = {
  id: string;
  x: number;
  y: number;
  type: RoomType;
  biome: BiomeId;
  cleared: boolean;
  discovered: boolean;
  current: boolean;
  exits: string[];
  hidden: boolean;
  descentPortal: boolean;
  falseRoute: boolean;
  tutorialSafeRoom?: boolean;
  tutorialExitBiome?: BiomeId;
};

export type EnemyInstance = {
  id: string;
  definition: EnemyDefinition;
  position: Vector2;
  velocity: Vector2;
  hull: number;
  maxHull: number;
  attackCooldown: number;
  dashCooldown: number;
  dashCharge: number;
  hidden: boolean;
  elite: boolean;
  boss?: BossDefinition;
  phase: number;
  projectileTelegraph?: number;
  bossArenaCooldown?: number;
  specialCooldown?: number;
};

export type Projectile = {
  id: string;
  owner: 'player' | 'enemy';
  position: Vector2;
  velocity: Vector2;
  damage: number;
  ttl: number;
  radius: number;
  curve?: number;
  fieldOnExpire?: FieldEffect['kind'];
};

export type ActivePowerUp = {
  definition: PowerUpDefinition;
  remaining: number;
};

export type EquippedRelic = {
  definition: RelicDefinition;
  level: number;
  xp: number;
};

export type StoredRelic = {
  level: number;
  xp: number;
};

export type FieldEffect = {
  id: string;
  kind: 'kelp' | 'fog' | 'coral' | 'ice' | 'infestation' | 'pressure' | 'heat' | 'echo' | 'machine-plate' | 'weak-point' | 'smoke' | 'sunlight';
  position: Vector2;
  radius: number;
  ttl: number;
  strength: number;
};

export type HazardKind =
  | 'pressure-crack'
  | 'dead-current'
  | 'sonar-fog'
  | 'mine'
  | 'drift-mine'
  | 'chain-mine'
  | 'spore-mine'
  | 'void-mine'
  | 'strong-current'
  | 'coral-spikes'
  | 'light-beam'
  | 'kelp-wall'
  | 'spore-cloud'
  | 'undertow'
  | 'magma-vent'
  | 'steam-jet'
  | 'ash-storm'
  | 'darkness-zone'
  | 'echo-distortion'
  | 'silent-pocket'
  | 'shifting-coral'
  | 'reef-tunnel'
  | 'echo-maze'
  | 'ice-sheet'
  | 'freeze-fog'
  | 'ice-collapse'
  | 'conveyor'
  | 'turbine'
  | 'power-grid'
  | 'living-wall'
  | 'parasite-pool'
  | 'spore-burst'
  | 'gravity-distortion'
  | 'pressure-implosion'
  | 'space-tear'
  | 'corruption-storm'
  | 'abyssal-eye'
  | 'void-rift';

export type HazardInstance = {
  id: string;
  kind: HazardKind;
  position: Vector2;
  radius: number;
  damage: number;
  phase: number;
  pulseRate: number;
  intensity: number;
  ttl?: number;
  cooldown?: number;
  direction?: Vector2;
  bossOwned?: boolean;
};

export type PuzzleAction = 'sonar' | 'boost' | 'fire' | 'still' | 'navigate';

export type ActivePuzzle = {
  roomId: string;
  biome: BiomeId;
  name: string;
  requiredActions: PuzzleAction[];
  progress: number;
  completed: boolean;
  hint: string;
};

export type PlayerState = {
  position: Vector2;
  velocity: Vector2;
  rotation: number;
  hull: number;
  maxHull: number;
  oxygen: number;
  maxOxygen: number;
  energy: number;
  maxEnergy: number;
  pressure: number;
  corruption: number;
  noise: number;
  sonarCooldown: number;
  fireCooldown: number;
  boostCooldown: number;
  dodgeCooldown: number;
  invulnerable: number;
  scrap: number;
};

export type RunLog = {
  id: number;
  text: string;
  tone: 'info' | 'warning' | 'danger' | 'reward';
  rarity?: RelicRarity;
};

export type CorridorState = {
  fromRoomId: string;
  toRoomId: string;
  direction: Vector2;
  startedAt: number;
};

export type GameState = {
  projectName: string;
  tutorialPhase: number;
  tutorialComplete: boolean;
  tutorialDive?: {
    active: boolean;
    step: number;
    relicGranted: boolean;
    vaultOpened: boolean;
    completed: boolean;
    acknowledged: string[];
    card?: TutorialCard;
  };
  metaProgression: {
    abyssalSamples: number;
    hullDurability: number;
    oxygenEfficiency: number;
    startingEnergy: number;
    boostEfficiency: number;
    sonarClarity: number;
    pressureResistance: number;
    repairEfficiency: number;
    relicRerolls: number;
    minimapReveal: number;
    startingScrap: number;
    startingWeaponOptions: number;
  };
  submarine: {
    archetype: 'Fast Scout' | 'Balanced Explorer' | 'Armored Industrial Submarine';
    hullPaint: string;
    sonarColor: string;
    pressureLight: string;
    cockpitStyle: string;
    platingVariant: string;
    engineGlow: string;
    decals: string[];
  };
  factions: string[];
  codex: {
    relics: string[];
    enemies: string[];
    bosses: string[];
    lore: string[];
  };
  discoveredPuzzleSteps: string[];
  audioState: {
    ambient: string;
    sonarTone: number;
    pressureGroan: number;
    corruptionDistortion: number;
  };
  deathStats?: {
    depth: number;
    biome: string;
    bossesDefeated: number;
    enemiesKilled: number;
    relicsFound: number;
    corruption: number;
    samplesEarned: number;
  };
  ending?: 'escape' | 'corruption' | 'abyss-acceptance' | 'endless-descent';
  seed: number;
  elapsed: number;
  biomeIndex: number;
  tier: number;
  floor: number;
  depth: number;
  biome: BiomeDefinition;
  player: PlayerState;
  rooms: RoomNode[];
  currentRoomId: string;
  enemies: EnemyInstance[];
  projectiles: Projectile[];
  fieldEffects: FieldEffect[];
  hazards: HazardInstance[];
  enemiesKilled: number;
  bossesDefeated: number;
  relics: EquippedRelic[];
  relicVault?: Record<string, StoredRelic>;
  activePowerUps: ActivePowerUp[];
  discoveredPowerUps: PowerUpDefinition[];
  portalOpen: boolean;
  portalPosition: Vector2;
  sonarPulse: number;
  sonarRevealed: number;
  corridor?: CorridorState;
  messageLog: RunLog[];
  selectedEnemyId?: string;
  activePuzzle?: ActivePuzzle;
  runOver: boolean;
  victory: boolean;
};

export type TutorialCard = {
  id: string;
  title: string;
  body: string;
  visual: 'gauges' | 'combat' | 'map' | 'relic' | 'vault' | 'hazard' | 'rooms' | 'corruption' | 'boss' | 'resources';
  gate: boolean;
};

type InitialGameOptions = {
  tutorialDive?: boolean;
  startWithTideglass?: boolean;
  biomeIndex?: number;
};

export type DerivedPlayerStats = {
  acceleration: number;
  drag: number;
  turnSpeed: number;
  boostMultiplier: number;
  boostCostPerSecond: number;
  weaponDamage: number;
  fireDelay: number;
  sonarCost: number;
  sonarRadius: number;
  oxygenDrain: number;
  pressureGain: number;
  visibilityRadius: number;
  armor: number;
  collisionResistance: number;
  stealth: number;
  heatResistance: number;
  freezeResistance: number;
  infectionResistance: number;
  pressureWarning: number;
  corruptionWarning: number;
  weakPointDamage: number;
  hiddenRoomReveal: number;
  lightShield: number;
  wreckageRepair: number;
  terrainArmor: number;
  entanglePower: number;
  smokeTrail: number;
  heatArmor: number;
  heatAura: number;
  lightCone: number;
  darknessHandling: number;
  sonarStun: number;
  mazeFocus: number;
  coldEnergy: number;
  stillnessCharge: number;
  machineEnergy: number;
  hazardResistance: number;
  rhythmPower: number;
  sporeVision: number;
  pullResistance: number;
  warpedStability: number;
  echoDefense: number;
  boostImpulse: number;
  boostCooldown: number;
  dodgeImpulse: number;
  dodgeCost: number;
  dodgeCooldown: number;
  currentHandling: number;
  pressureHandling: number;
};

const ROOM_WIDTH = 1768;
const ROOM_HEIGHT = 982;
const LEGENDARY_PUZZLE_CHAIN_STEPS = 3;

export const worldBounds = {
  width: ROOM_WIDTH,
  height: ROOM_HEIGHT,
};

export function createInitialGameState(seed = 1337, options: InitialGameOptions = {}): GameState {
  const tutorialDive = Boolean(options.tutorialDive);
  const startWithTideglass = options.startWithTideglass ?? !tutorialDive;
  const biome = biomes[biomeOrder[options.biomeIndex ?? 0] ?? biomeOrder[0]];
  const rng = createRng(seed);
  const rooms = tutorialDive ? createTutorialRoomGraph() : createRoomGraph(biome.id, 1, 1, rng);
  const currentRoom = rooms[0];
  currentRoom.current = true;
  currentRoom.discovered = true;
  currentRoom.cleared = true;

  const state: GameState = {
    projectName: gameTitle,
    tutorialPhase: 1,
    tutorialComplete: false,
    metaProgression: {
      abyssalSamples: 0,
      hullDurability: 0,
      oxygenEfficiency: 0,
      startingEnergy: 0,
      boostEfficiency: 0,
      sonarClarity: 0,
      pressureResistance: 0,
      repairEfficiency: 0,
      relicRerolls: 0,
      minimapReveal: 0,
      startingScrap: 0,
      startingWeaponOptions: 0,
    },
    submarine: {
      archetype: 'Balanced Explorer',
      hullPaint: 'bathyal blue',
      sonarColor: 'cyan',
      pressureLight: 'violet',
      cockpitStyle: 'fogged glass',
      platingVariant: 'patched steel',
      engineGlow: 'cold teal',
      decals: ['sanctioned descent mark'],
    },
    factions: ['Abyssal Scavengers', 'Deep Cult', 'Automated Seafloor Defense Network', 'Leviathan Hunters', 'Hollow-Touched'],
    codex: {
      relics: startWithTideglass ? ['tideglass-lens'] : [],
      enemies: [],
      bosses: [],
      lore: ['Sanctioned Descent: movement, sonar, oxygen, combat, relics, procedural routing.'],
    },
    discoveredPuzzleSteps: [],
    audioState: {
      ambient: 'low abyss drone',
      sonarTone: 1,
      pressureGroan: 0,
      corruptionDistortion: 0,
    },
    seed,
    elapsed: 0,
    biomeIndex: options.biomeIndex ?? 0,
    tier: 1,
    floor: 1,
    depth: tutorialDive ? 0 : 1,
    biome,
    player: {
      position: { x: ROOM_WIDTH / 2, y: ROOM_HEIGHT / 2 },
      velocity: { x: 0, y: 0 },
      rotation: 0,
      hull: 120,
      maxHull: 120,
      oxygen: 100,
      maxOxygen: 100,
      energy: 100,
      maxEnergy: 100,
      pressure: 8,
      corruption: 0,
      noise: 0,
      sonarCooldown: 0,
      fireCooldown: 0,
      boostCooldown: 0,
      dodgeCooldown: 0,
      invulnerable: 0,
      scrap: 0,
    },
    rooms,
    currentRoomId: currentRoom.id,
    enemies: [],
    projectiles: [],
    fieldEffects: [],
    hazards: [],
    enemiesKilled: 0,
    bossesDefeated: 0,
    relics: startWithTideglass ? [
      {
        definition: relics.find((relic) => relic.id === 'tideglass-lens') ?? relics[0],
        level: 1,
        xp: 0,
      },
    ] : [],
    relicVault: startWithTideglass ? {
      'tideglass-lens': { level: 1, xp: 0 },
    } : {},
    activePowerUps: [],
    discoveredPowerUps: [],
    portalOpen: false,
    portalPosition: { x: ROOM_WIDTH - 72, y: ROOM_HEIGHT / 2 },
    sonarPulse: 0,
    sonarRevealed: 0,
    corridor: undefined,
    messageLog: [],
    runOver: false,
    victory: false,
    tutorialDive: tutorialDive ? {
      active: true,
      step: 0,
      relicGranted: false,
      vaultOpened: false,
      completed: false,
      acknowledged: [],
      card: {
        id: 'gauges',
        title: 'Survival Gauges',
        body: 'Hull is health. Oxygen drains with time. Pressure rises from stress and punishes movement when high. Energy is stamina for dodges and sonar.',
        visual: 'gauges',
        gate: false,
      },
    } : undefined,
  };

  appendLog(
    state,
    tutorialDive
      ? 'Tutorial Dive begins. No relics are fitted; the first one must be recovered below.'
      : 'Sanctioned descent begins. The water is older than the station reports.',
    'info',
  );
  revealRoomExits(state, currentRoom);
  populateRoom(state, rng);
  return state;
}

export function derivePlayerStats(state: GameState): DerivedPlayerStats {
  const stats: DerivedPlayerStats = {
    acceleration: 172,
    drag: 0.968,
    turnSpeed: 4.5,
    boostMultiplier: 1.75,
    boostCostPerSecond: 25,
    weaponDamage: 18,
    fireDelay: 0.34,
    sonarCost: 17,
    sonarRadius: 245,
    oxygenDrain: 1.05 + state.depth * 0.04,
    pressureGain: 0.4 + state.depth * 0.09,
    visibilityRadius: 205,
    armor: 0,
    collisionResistance: 0,
    stealth: 0,
    heatResistance: 0,
    freezeResistance: 0,
    infectionResistance: 0,
    pressureWarning: 0,
    corruptionWarning: 0,
    weakPointDamage: 1,
    hiddenRoomReveal: 0,
    lightShield: 0,
    wreckageRepair: 0,
    terrainArmor: 0,
    entanglePower: 0,
    smokeTrail: 0,
    heatArmor: 0,
    heatAura: 0,
    lightCone: 0,
    darknessHandling: 0,
    sonarStun: 0,
    mazeFocus: 0,
    coldEnergy: 0,
    stillnessCharge: 0,
    machineEnergy: 0,
    hazardResistance: 0,
    rhythmPower: 0,
    sporeVision: 0,
    pullResistance: 0,
    warpedStability: 0,
    echoDefense: 0,
    boostImpulse: 170,
    boostCooldown: 0.72,
    dodgeImpulse: 245,
    dodgeCost: 18,
    dodgeCooldown: 1.05,
    currentHandling: 0,
    pressureHandling: 0,
  };

  for (const relic of state.relics) {
    const levelFactor = 1 + relic.level * 0.08;
    if (relic.definition.buildIdentity.includes('momentum')) {
      stats.acceleration *= levelFactor;
      stats.boostCostPerSecond *= 0.94;
    }
    if (relic.definition.buildIdentity.includes('scanner') || relic.definition.buildIdentity.includes('sonar')) {
      stats.sonarRadius += 25 * relic.level;
      stats.sonarCost *= 0.95;
    }
    if (relic.definition.buildIdentity.includes('pressure')) {
      stats.pressureGain *= 0.9;
    }
    if (relic.definition.buildIdentity.includes('battery')) {
      stats.fireDelay *= 0.96;
    }
    if (relic.definition.rarity === 'legendary') {
      stats.visibilityRadius += 18;
      stats.weaponDamage += 2 * relic.level;
    }
    if (relic.definition.rarity === 'mythic') {
      stats.visibilityRadius += 22;
      stats.weaponDamage += 2.6 * relic.level;
      stats.armor += 0.8 * relic.level;
    }
    if (relic.definition.id === 'duskplate-lantern') stats.visibilityRadius += 38 + relic.level * 12;
    if (relic.definition.id === 'murkbound-rudder') stats.boostCostPerSecond *= 0.9;
    if (relic.definition.id === 'abyssal-echo-organ') stats.sonarRadius += relic.level * 22;
    if (relic.definition.id === 'grave-current-compass') stats.collisionResistance += 0.08 * relic.level;
    if (relic.definition.id === 'brinehook-charm' || relic.definition.id === 'bonegrip-anchor') stats.armor += relic.level * 2;
    if (relic.definition.id === 'widowvine-heart') stats.weaponDamage += relic.level * 1.2;
    if (relic.definition.id === 'radiant-keel') {
      stats.armor += relic.level * 1.4;
      stats.pressureGain *= Math.max(0.76, 1 - relic.level * 0.035);
    }
    if (relic.definition.id === 'crown-horizon-deep') {
      stats.sonarRadius += relic.level * 28;
      stats.boostCostPerSecond *= Math.max(0.74, 1 - relic.level * 0.035);
      stats.weaponDamage += relic.level * 1.5;
    }
    if (relic.definition.id === 'green-widow-core') {
      stats.armor += relic.level * 1.2;
      stats.collisionResistance += relic.level * 0.04;
    }
    if (relic.definition.id === 'ashwake-injector') {
      stats.stealth += relic.level * 0.06;
      stats.heatResistance += relic.level * 0.04;
    }
    if (relic.definition.id === 'pressure-kiln-plating') stats.heatResistance += 0.12 * relic.level;
    if (relic.definition.id === 'molten-heart-forge') {
      stats.fireDelay *= Math.max(0.66, 1 - relic.level * 0.045);
      stats.heatResistance += 0.04 * relic.level;
    }
    if (relic.definition.id === 'worldburn-furnace') {
      stats.weaponDamage += relic.level * 2;
      stats.heatResistance += relic.level * 0.08;
      stats.stealth -= relic.level * 0.035;
      stats.pressureGain *= 1.04;
    }
    if (relic.definition.id === 'whiteout-core') {
      stats.stealth += relic.level * 0.1;
      stats.freezeResistance += relic.level * 0.05;
    }
    if (relic.definition.id === 'coral-cartographer') stats.sonarRadius += relic.level * 18;
    if (relic.definition.id === 'reefbone-brace') stats.collisionResistance += 0.12 * relic.level;
    if (relic.definition.id === 'labyrinth-pearl') stats.sonarCost *= Math.max(0.65, 1 - relic.level * 0.04);
    if (relic.definition.id === 'catacomb-crown') {
      stats.collisionResistance += relic.level * 0.08;
      stats.armor += relic.level * 1.1;
    }
    if (relic.definition.id === 'cryo-ballast') stats.freezeResistance += 0.14 * relic.level;
    if (relic.definition.id === 'frostbite-capacitor') {
      stats.freezeResistance += 0.08 * relic.level;
      stats.boostCostPerSecond *= Math.max(0.82, 1 - relic.level * 0.025);
    }
    if (relic.definition.id === 'pale-engine-husk') stats.armor += relic.level;
    if (relic.definition.id === 'icebound-monarch-core') {
      stats.freezeResistance += relic.level * 0.13;
      stats.armor += relic.level;
    }
    if (relic.definition.id === 'gearjaw-stabilizer') stats.collisionResistance += 0.1 * relic.level;
    if (relic.definition.id === 'foundry-pulse-engine') stats.fireDelay *= Math.max(0.68, 1 - relic.level * 0.05);
    if (relic.definition.id === 'assembly-heart') {
      stats.armor += relic.level * 2.2;
      stats.collisionResistance += relic.level * 0.04;
    }
    if (relic.definition.id === 'sporelight-gland') stats.visibilityRadius += relic.level * 14;
    if (relic.definition.id === 'parasymbiotic-bloom') {
      stats.infectionResistance += relic.level * 0.12;
      stats.oxygenDrain *= Math.max(0.82, 1 - relic.level * 0.025);
    }
    if (relic.definition.id === 'leechmother-spine') stats.oxygenDrain *= Math.max(0.78, 1 - relic.level * 0.035);
    if (relic.definition.id === 'bent-depth-gauge') stats.pressureGain *= Math.max(0.72, 1 - relic.level * 0.04);
    if (relic.definition.id === 'veil-tuned-ballast') stats.drag += 0.002 * relic.level;
    if (relic.definition.id === 'paradox-hull') stats.stealth += 0.05 * relic.level;
    if (relic.definition.id === 'veilheart-engine') {
      stats.pressureGain *= Math.max(0.7, 1 - relic.level * 0.05);
      stats.weakPointDamage += relic.level * 0.06;
    }
    if (relic.definition.id === 'hollow-signal-charm') stats.corruptionWarning += relic.level;
    if (relic.definition.id === 'deadlight-battery') stats.sonarCost *= Math.max(0.74, 1 - relic.level * 0.035);
    if (relic.definition.id === 'abyss-contract') {
      stats.weaponDamage += relic.level * 2.5;
      stats.oxygenDrain *= 1.08;
    }
    if (relic.definition.id === 'trench-gods-eye') {
      stats.weakPointDamage += relic.level * 0.16;
      stats.oxygenDrain *= 1.08;
    }
    if (relic.definition.id === 'sunwake-hydrofoils') {
      stats.dodgeImpulse += relic.level * 12;
      stats.dodgeCooldown *= Math.max(0.78, 1 - relic.level * 0.035);
      stats.acceleration *= 1 + relic.level * 0.025;
    }
    if (relic.definition.id === 'undertow-shear-keel') {
      stats.currentHandling += relic.level * 0.12;
      stats.boostCostPerSecond *= Math.max(0.84, 1 - relic.level * 0.025);
    }
    if (relic.definition.id === 'magma-skip-nozzle') {
      stats.boostImpulse += relic.level * 18;
      stats.heatResistance += relic.level * 0.035;
      stats.boostCooldown *= Math.max(0.82, 1 - relic.level * 0.03);
    }
    if (relic.definition.id === 'blindwake-fins') {
      stats.stealth += relic.level * 0.045;
      stats.dodgeCost = Math.max(10, stats.dodgeCost - relic.level);
      stats.visibilityRadius -= relic.level * 3;
    }
    if (relic.definition.id === 'spiral-turn-gyre') {
      stats.turnSpeed += relic.level * 0.18;
      stats.currentHandling += relic.level * 0.08;
      stats.collisionResistance += relic.level * 0.025;
    }
    if (relic.definition.id === 'stillwater-kicker') {
      stats.dodgeImpulse += relic.level * 10;
      stats.freezeResistance += relic.level * 0.04;
      stats.dodgeCooldown *= Math.max(0.8, 1 - relic.level * 0.03);
    }
    if (relic.definition.id === 'piston-trim-tabs') {
      stats.acceleration *= 1 + relic.level * 0.035;
      stats.dodgeCost = Math.max(9, stats.dodgeCost - relic.level * 0.8);
      stats.machineEnergy += relic.level * 0.4;
    }
    if (relic.definition.id === 'musclewake-sacs') {
      stats.oxygenDrain *= Math.max(0.86, 1 - relic.level * 0.022);
      stats.boostImpulse += relic.level * 10;
      stats.infectionResistance += relic.level * 0.035;
    }
    if (relic.definition.id === 'folded-vector-fin') {
      stats.warpedStability += relic.level * 0.2;
      stats.pressureHandling += relic.level * 0.08;
      stats.currentHandling += relic.level * 0.06;
    }
    if (relic.definition.id === 'void-slip-ballast') {
      stats.echoDefense += relic.level * 0.12;
      stats.dodgeCooldown *= Math.max(0.78, 1 - relic.level * 0.035);
      stats.corruptionWarning += Math.max(1, Math.floor(relic.level / 2));
    }

    applySummarySpecificRelicStats(stats, relic.definition.id, relic.level);
    applyExpandedRelicStats(stats, relic.definition.id, relic.level);
  }

  for (const powerUp of state.activePowerUps) {
    if (powerUp.definition.id === 'sonar-overcharge') {
      stats.sonarRadius += 180;
      stats.sonarCost *= 0.4;
    }
    if (powerUp.definition.id === 'silent-running') {
      stats.fireDelay *= 1.12;
      stats.stealth += 0.55;
    }
    if (powerUp.definition.id === 'electric-torpedoes') {
      stats.weaponDamage += 10;
    }
    if (powerUp.definition.id === 'pressure-stabilizer') {
      stats.pressureGain *= 0.35;
    }
    if (powerUp.definition.id === 'thermal-shielding') {
      stats.heatResistance += 0.65;
    }
    if (powerUp.definition.id === 'emergency-oxygen') {
      stats.oxygenDrain *= 0.55;
    }
    if (powerUp.definition.id === 'bio-floodlights') {
      stats.visibilityRadius += 170;
      stats.stealth -= 0.2;
    }
  }

  stats.boostCostPerSecond = Math.max(8, stats.boostCostPerSecond);
  stats.fireDelay = Math.max(0.14, stats.fireDelay);
  stats.sonarCost = Math.max(5, stats.sonarCost);
  stats.oxygenDrain = Math.max(0.45, stats.oxygenDrain);
  stats.pressureGain = Math.max(0.18, stats.pressureGain);
  stats.drag = Math.min(0.989, Math.max(0.94, stats.drag));
  stats.dodgeCost = Math.max(8, stats.dodgeCost);
  stats.dodgeCooldown = Math.max(0.55, stats.dodgeCooldown);
  stats.boostCooldown = Math.max(0.42, stats.boostCooldown);

  return stats;
}

function applySummarySpecificRelicStats(stats: DerivedPlayerStats, id: string, level: number): void {
  const strength = level / 5;

  if (id === 'horizon-sailcloth') {
    stats.acceleration *= 1 + 0.06 * level;
    stats.turnSpeed += 0.08 * level;
    stats.boostCostPerSecond *= 1 - 0.025 * level;
  } else if (id === 'tideglass-lens') {
    stats.hiddenRoomReveal += level;
    stats.sonarRadius += 10 * level;
  } else if (id === 'radiant-keel') {
    stats.lightShield += 8 * level;
    stats.pressureGain *= 1 - 0.025 * level;
  } else if (id === 'crown-horizon-deep') {
    stats.lightShield += 6 * level;
    stats.sonarRadius += 18 * level;
    stats.boostCostPerSecond *= 1 - 0.025 * level;
  } else if (id === 'grave-current-compass') {
    stats.wreckageRepair += 0.7 * level;
    stats.collisionResistance += 0.04 * level;
  } else if (id === 'brinehook-charm') {
    stats.terrainArmor += 4 * level;
    stats.pullResistance += 0.08 * level;
  } else if (id === 'widowvine-heart') {
    stats.entanglePower += 0.35 * level;
  } else if (id === 'green-widow-core') {
    stats.entanglePower += 0.5 * level;
    stats.terrainArmor += 2 * level;
  } else if (id === 'ashwake-injector') {
    stats.smokeTrail += level;
    stats.stealth += 0.04 * level;
  } else if (id === 'pressure-kiln-plating') {
    stats.heatArmor += 4 * level;
    stats.heatResistance += 0.04 * level;
  } else if (id === 'molten-heart-forge') {
    stats.rhythmPower += 0.12 * level;
    stats.weaponDamage += 1.5 * level;
    stats.fireDelay *= 1 - 0.025 * level;
  } else if (id === 'worldburn-furnace') {
    stats.heatAura += 0.5 * level;
    stats.stealth -= 0.04 * level;
    stats.pressureGain *= 1 + 0.018 * level;
  } else if (id === 'duskplate-lantern') {
    stats.lightCone += 24 * level;
    stats.visibilityRadius += 8 * level;
  } else if (id === 'murkbound-rudder') {
    stats.darknessHandling += 0.08 * level;
    stats.boostCostPerSecond *= 1 - 0.02 * level;
  } else if (id === 'abyssal-echo-organ') {
    stats.sonarStun += 0.12 * level;
    stats.sonarRadius += 12 * level;
  } else if (id === 'whiteout-core') {
    stats.smokeTrail += level;
    stats.stealth += 0.08 * level;
  } else if (id === 'coral-cartographer') {
    stats.mazeFocus += level;
    stats.hiddenRoomReveal += Math.max(1, Math.floor(level / 2));
  } else if (id === 'reefbone-brace') {
    stats.collisionResistance += 0.06 * level;
    stats.terrainArmor += 2 * level;
  } else if (id === 'labyrinth-pearl') {
    stats.mazeFocus += 1.5 * level;
    stats.sonarCost *= 1 - 0.025 * level;
  } else if (id === 'catacomb-crown') {
    stats.mazeFocus += level;
    stats.terrainArmor += 3 * level;
  } else if (id === 'cryo-ballast') {
    stats.warpedStability += 0.04 * level;
    stats.freezeResistance += 0.06 * level;
  } else if (id === 'frostbite-capacitor') {
    stats.coldEnergy += 0.7 * level;
    stats.freezeResistance += 0.03 * level;
  } else if (id === 'pale-engine-husk') {
    stats.stillnessCharge += level;
  } else if (id === 'icebound-monarch-core') {
    stats.stillnessCharge += 0.6 * level;
    stats.freezeResistance += 0.08 * level;
  } else if (id === 'rustblood-dynamo') {
    stats.machineEnergy += 0.8 * level;
  } else if (id === 'gearjaw-stabilizer') {
    stats.hazardResistance += 0.08 * level;
    stats.collisionResistance += 0.04 * level;
  } else if (id === 'foundry-pulse-engine') {
    stats.rhythmPower += 0.16 * level;
    stats.fireDelay *= 1 - 0.03 * level;
  } else if (id === 'assembly-heart') {
    stats.echoDefense += strength;
    stats.armor += 1.5 * level;
  } else if (id === 'sporelight-gland') {
    stats.sporeVision += level;
    stats.visibilityRadius += 10 * level;
  } else if (id === 'bonegrip-anchor') {
    stats.pullResistance += 0.12 * level;
    stats.terrainArmor += 1.5 * level;
  } else if (id === 'leechmother-spine') {
    stats.oxygenDrain *= 1 - 0.025 * level;
  } else if (id === 'parasymbiotic-bloom') {
    stats.entanglePower += 0.3 * level;
    stats.infectionResistance += 0.08 * level;
  } else if (id === 'bent-depth-gauge') {
    stats.pressureWarning += level;
    stats.pressureGain *= 1 - 0.03 * level;
  } else if (id === 'veil-tuned-ballast') {
    stats.warpedStability += 0.1 * level;
    stats.drag += 0.001 * level;
  } else if (id === 'paradox-hull') {
    stats.echoDefense += strength;
    stats.stealth += 0.03 * level;
  } else if (id === 'veilheart-engine') {
    stats.warpedStability += 0.12 * level;
    stats.pressureGain *= 1 - 0.035 * level;
  } else if (id === 'hollow-signal-charm') {
    stats.corruptionWarning += level;
  } else if (id === 'deadlight-battery') {
    stats.machineEnergy += 0.5 * level;
    stats.sonarCost *= 1 - 0.02 * level;
  } else if (id === 'abyss-contract') {
    stats.rhythmPower += 0.1 * level;
    stats.oxygenDrain *= 1 + 0.025 * level;
  } else if (id === 'trench-gods-eye') {
    stats.weakPointDamage += 0.08 * level;
    stats.oxygenDrain *= 1 + 0.025 * level;
  }
}

function applyExpandedRelicStats(stats: DerivedPlayerStats, id: string, level: number): void {
  const strength = level / 5;

  if (id === 'reefwake-rudders') {
    stats.turnSpeed += 0.16 * level;
    stats.currentHandling += 0.1 * level;
    stats.drag += 0.001 * level;
  } else if (id === 'azure-pressure-cell') {
    stats.sonarCost *= 1 - 0.035 * level;
    stats.sonarRadius += 8 * level;
    stats.echoDefense += 0.08 * level;
  } else if (id === 'leviathan-scale-weave') {
    stats.collisionResistance += 0.14 * level;
    stats.armor += 1.8 * level;
  } else if (id === 'tyrant-jawplate') {
    stats.collisionResistance += 0.09 * level;
    stats.weaponDamage += 0.7 * level;
  } else if (id === 'twin-current-hearts') {
    stats.currentHandling += 0.16 * level;
    stats.boostImpulse += 10 * level;
    stats.entanglePower += 0.12 * level;
  } else if (id === 'broodwake-organ') {
    stats.boostCostPerSecond *= 1 - 0.025 * level;
    stats.dodgeCost = Math.max(8, stats.dodgeCost - 0.8 * level);
  } else if (id === 'solar-maw-reactor') {
    stats.weaponDamage += 1.9 * level;
    stats.lightShield += 5 * level;
    stats.visibilityRadius += 8 * level;
  } else if (id === 'emperors-abyss-crown') {
    stats.acceleration *= 1 + 0.075 * level;
    stats.dodgeCooldown *= 1 - 0.04 * level;
    stats.echoDefense += 0.18 * level;
  } else if (id === 'rotroot-plating') {
    stats.terrainArmor += 3.5 * level;
    stats.armor += 0.9 * level;
  } else if (id === 'drowned-bloom-sac') {
    stats.infectionResistance += 0.05 * level;
    stats.oxygenDrain *= 1 - 0.018 * level;
  } else if (id === 'hydra-spine-harness') {
    stats.entanglePower += 0.24 * level;
    stats.weakPointDamage += 0.045 * level;
  } else if (id === 'harvester-hooks') {
    stats.pullResistance += 0.18 * level;
    stats.terrainArmor += 1.2 * level;
  } else if (id === 'twin-vinemaws') {
    stats.entanglePower += 0.18 * level;
    stats.boostImpulse += 8 * level;
    stats.armor += 0.7 * level;
  } else if (id === 'root-cathedral-spine') {
    stats.terrainArmor += 5 * level;
    stats.collisionResistance += 0.045 * level;
  } else if (id === 'vinecoil-throne') {
    stats.entanglePower += 0.35 * level;
    stats.terrainArmor += 2.4 * level;
    stats.pullResistance += 0.08 * level;
  } else if (id === 'grave-bloom-heart') {
    stats.entanglePower += 0.42 * level;
    stats.armor += 1.4 * level;
    stats.oxygenDrain *= 1 - 0.02 * level;
  } else if (id === 'volcanic-intake-valve') {
    stats.heatResistance += 0.07 * level;
    stats.boostCostPerSecond *= 1 - 0.025 * level;
  } else if (id === 'cindercoil-armor') {
    stats.heatArmor += 4.5 * level;
    stats.heatResistance += 0.06 * level;
    stats.armor += 0.5 * level;
  } else if (id === 'furnace-pulse-core') {
    stats.weaponDamage += 1.3 * level;
    stats.fireDelay *= 1 - 0.028 * level;
    stats.rhythmPower += 0.1 * level;
  } else if (id === 'furnace-teeth') {
    stats.weaponDamage += 1.1 * level;
    stats.heatAura += 0.16 * level;
  } else if (id === 'cyclops-core-eye') {
    stats.weakPointDamage += 0.12 * level;
    stats.weaponDamage += 0.7 * level;
  } else if (id === 'cathedral-furnace') {
    stats.hazardResistance += 0.06 * level;
    stats.fireDelay *= 1 - 0.03 * level;
  } else if (id === 'crown-of-embers') {
    stats.heatResistance += 0.12 * level;
    stats.heatAura += 0.32 * level;
    stats.weaponDamage += 1.2 * level;
  } else if (id === 'worldburn-heart') {
    stats.heatResistance += 0.16 * level;
    stats.heatAura += 0.45 * level;
    stats.weaponDamage += 2.2 * level;
    stats.pressureGain *= 1 + 0.02 * level;
  } else if (id === 'echo-veil-shell') {
    stats.stealth += 0.08 * level;
    stats.sonarCost *= 1 - 0.018 * level;
  } else if (id === 'blackwater-resonator') {
    stats.sonarStun += 0.18 * level;
    stats.sonarRadius += 14 * level;
  } else if (id === 'choir-resonance') {
    stats.sonarRadius += 22 * level;
  } else if (id === 'watcher-retina') {
    stats.visibilityRadius += 28 * level;
    stats.hiddenRoomReveal += Math.max(1, Math.floor(level / 2));
  } else if (id === 'organ-pulse-node') {
    stats.sonarStun += 0.14 * level;
    stats.weakPointDamage += 0.06 * level;
  } else if (id === 'monarch-veilskin') {
    stats.darknessHandling += 0.16 * level;
    stats.visibilityRadius += 14 * level;
    stats.stealth += 0.05 * level;
  } else if (id === 'choir-of-the-abyss') {
    stats.darknessHandling += 0.22 * level;
    stats.weaponDamage += 1.8 * level;
    stats.stealth += 0.12 * level;
    stats.visibilityRadius -= 5 * level;
  } else if (id === 'reef-thread-compass') {
    stats.mazeFocus += 0.8 * level;
    stats.hiddenRoomReveal += Math.max(1, Math.floor(level / 3));
  } else if (id === 'coral-husk-armor') {
    stats.terrainArmor += 2.8 * level;
    stats.collisionResistance += 0.06 * level;
  } else if (id === 'spiral-brain-coral') {
    stats.mazeFocus += 1.2 * level;
    stats.sonarCost *= 1 - 0.03 * level;
  } else if (id === 'matron-shell') {
    stats.terrainArmor += 5.5 * level;
    stats.armor += 0.8 * level;
  } else if (id === 'maw-compass') {
    stats.mazeFocus += 1.7 * level;
    stats.sonarRadius += 12 * level;
  } else if (id === 'spiral-crown') {
    stats.turnSpeed += 0.22 * level;
    stats.currentHandling += 0.08 * level;
    stats.dodgeCooldown *= 1 - 0.025 * level;
  } else if (id === 'limestone-spine') {
    stats.collisionResistance += 0.15 * level;
    stats.terrainArmor += 3.5 * level;
    stats.armor += 0.9 * level;
  } else if (id === 'crownbeast-skull') {
    stats.mazeFocus += 2 * level;
    stats.turnSpeed += 0.16 * level;
    stats.weaponDamage += 1.2 * level;
    stats.echoDefense += strength;
  }
}

export function appendLog(state: GameState, text: string, tone: RunLog['tone'] = 'info', rarity?: RelicRarity): void {
  const nextId = state.messageLog.length > 0 ? state.messageLog[0].id + 1 : 1;
  state.messageLog.unshift({ id: nextId, text, tone, rarity });
  state.messageLog = state.messageLog.slice(0, 6);
}

export function ensureRelicVault(state: GameState): Record<string, StoredRelic> {
  state.relicVault ??= {};
  for (const relic of state.relics) {
    const stored = state.relicVault[relic.definition.id];
    if (!stored || stored.level < relic.level || stored.xp < relic.xp) {
      state.relicVault[relic.definition.id] = { level: relic.level, xp: relic.xp };
    }
    if (!state.codex.relics.includes(relic.definition.id)) {
      state.codex.relics.push(relic.definition.id);
    }
  }
  return state.relicVault;
}

function rememberRelic(state: GameState, relic: EquippedRelic): void {
  const vault = ensureRelicVault(state);
  const stored = vault[relic.definition.id];
  vault[relic.definition.id] = {
    level: Math.max(stored?.level ?? 0, relic.level),
    xp: Math.max(stored?.xp ?? 0, relic.xp),
  };
  if (!state.codex.relics.includes(relic.definition.id)) {
    state.codex.relics.push(relic.definition.id);
  }
}

function storeRelicInVault(state: GameState, definition: RelicDefinition, level = 1, xp = 0): EquippedRelic {
  const relic = { definition, level, xp };
  rememberRelic(state, relic);
  state.tutorialPhase = Math.max(state.tutorialPhase, 6);
  appendLog(state, `Obtained Relic: ${definition.name}!`, 'reward', definition.rarity);
  return relic;
}

function addEquippedRelicXp(state: GameState, amount: number, verb = 'rises'): void {
  for (const relic of state.relics) {
    relic.xp += amount;
    if (relic.xp >= relic.level * 60 && relic.level < 5) {
      relic.xp = 0;
      relic.level += 1;
      appendLog(state, `${relic.definition.name} ${verb} to level ${relic.level}.`, 'reward');
    }
    rememberRelic(state, relic);
  }
}

export function currentRoom(state: GameState): RoomNode {
  return state.rooms.find((room) => room.id === state.currentRoomId) ?? state.rooms[0];
}

export function revealRoomExits(state: GameState, room = currentRoom(state)): void {
  for (const exitId of room.exits) {
    const exit = state.rooms.find((candidate) => candidate.id === exitId);
    if (exit && !exit.hidden) {
      exit.discovered = true;
    }
  }
}

export function currentBoss(state: GameState): BossDefinition {
  return bosses.find((boss) => boss.biome === state.biome.id && boss.tier === state.tier)
    ?? bosses.find((boss) => boss.biome === state.biome.id)
    ?? bosses[bosses.length - 1];
}

export function createTutorialRoomGraph(): RoomNode[] {
  const base = {
    biome: 'sunlit-shallows' as BiomeId,
    cleared: false,
    current: false,
    descentPortal: false,
    falseRoute: false,
  };
  return [
    {
      ...base,
      id: 'room-0',
      x: 0,
      y: 0,
      type: 'start',
      cleared: true,
      discovered: true,
      exits: ['room-1'],
      hidden: false,
      tutorialSafeRoom: true,
    },
    {
      ...base,
      id: 'room-1',
      x: 1,
      y: 0,
      type: 'combat',
      discovered: true,
      exits: ['room-0', 'room-2'],
      hidden: false,
    },
    {
      ...base,
      id: 'room-2',
      x: 2,
      y: 0,
      type: 'hidden',
      discovered: false,
      exits: ['room-1', 'room-3'],
      hidden: true,
    },
    {
      ...base,
      id: 'room-3',
      x: 3,
      y: 0,
      type: 'start',
      cleared: true,
      discovered: false,
      exits: ['room-2', 'room-4'],
      hidden: false,
      tutorialSafeRoom: true,
    },
    {
      ...base,
      id: 'room-4',
      x: 4,
      y: 0,
      type: 'hazard',
      cleared: false,
      discovered: false,
      exits: ['room-3', 'room-5'],
      hidden: false,
    },
    {
      ...base,
      id: 'room-5',
      x: 5,
      y: 0,
      type: 'merchant',
      cleared: true,
      discovered: false,
      exits: ['room-4', 'room-6'],
      hidden: false,
    },
    {
      ...base,
      id: 'room-6',
      x: 6,
      y: 0,
      type: 'corruption',
      discovered: false,
      exits: ['room-5', 'room-7'],
      hidden: false,
      falseRoute: true,
    },
    {
      ...base,
      id: 'room-7',
      x: 7,
      y: 0,
      type: 'boss',
      discovered: false,
      exits: ['room-6', 'room-8'],
      hidden: false,
    },
    {
      ...base,
      id: 'room-8',
      x: 8,
      y: 0,
      type: 'relic',
      cleared: true,
      discovered: false,
      exits: ['room-7', 'room-9', 'room-10', 'room-11'],
      hidden: false,
    },
    {
      ...base,
      id: 'room-9',
      x: 9,
      y: -1,
      type: 'relic',
      cleared: true,
      discovered: false,
      exits: ['room-8'],
      hidden: false,
      tutorialExitBiome: 'kelp-graveyards',
    },
    {
      ...base,
      id: 'room-10',
      x: 9,
      y: 0,
      type: 'relic',
      cleared: true,
      discovered: false,
      exits: ['room-8'],
      hidden: false,
      tutorialExitBiome: 'sunlit-shallows',
    },
    {
      ...base,
      id: 'room-11',
      x: 9,
      y: 1,
      type: 'relic',
      cleared: true,
      discovered: false,
      exits: ['room-8'],
      hidden: false,
      tutorialExitBiome: 'thermal-scar',
    },
  ];
}

export function createRoomGraph(
  biome: BiomeId,
  tier: number,
  floor: number,
  rng: ReturnType<typeof createRng>,
): RoomNode[] {
  const count = 7 + Math.floor(rng.next() * 4) + Math.min(3, tier);
  const directions = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];
  const startExitDirection = rng.pick(directions);
  const rooms: RoomNode[] = [
    {
      id: 'room-0',
      x: 0,
      y: 0,
      type: 'start',
      biome,
      cleared: true,
      discovered: true,
      current: false,
      exits: [],
      hidden: false,
      descentPortal: false,
      falseRoute: false,
    },
  ];

  const occupied = new Set(['0,0']);
  const firstExit: RoomNode = {
    id: 'room-1',
    x: startExitDirection.x,
    y: startExitDirection.y,
    type: chooseRoomType(1, tier, floor, rng, false),
    biome,
    cleared: false,
    discovered: true,
    current: false,
    exits: [],
    hidden: false,
    descentPortal: false,
    falseRoute: false,
  };
  rooms.push(firstExit);
  occupied.add(`${firstExit.x},${firstExit.y}`);

  while (rooms.length < count) {
    const source = rooms[1 + Math.floor(rng.next() * (rooms.length - 1))];
    const dir = directions[Math.floor(rng.next() * directions.length)];
    const x = source.x + dir.x;
    const y = source.y + dir.y;
    const key = `${x},${y}`;
    const adjacentToStart = Math.abs(x) + Math.abs(y) === 1;
    if (occupied.has(key) || key === '0,0' || adjacentToStart) {
      continue;
    }

    occupied.add(key);
    const distance = Math.abs(x) + Math.abs(y);
    const hidden = rng.next() < Math.min(0.08, 0.025 + tier * 0.006);
    const type = chooseRoomType(distance, tier, floor, rng, hidden);
    const room: RoomNode = {
      id: `room-${rooms.length}`,
      x,
      y,
      type,
      biome,
      cleared: type === 'treasure' || type === 'merchant' || type === 'lore',
      discovered: false,
      current: false,
      exits: [],
      hidden,
      descentPortal: false,
      falseRoute: false,
    };
    rooms.push(room);
  }

  const byPosition = new Map(rooms.map((room) => [`${room.x},${room.y}`, room]));
  for (const room of rooms) {
    for (const dir of directions) {
      const neighbor = byPosition.get(`${room.x + dir.x},${room.y + dir.y}`);
      if (neighbor) {
        room.exits.push(neighbor.id);
      }
    }
  }
  rooms[0].exits = [firstExit.id];
  firstExit.exits = [...new Set([rooms[0].id, ...firstExit.exits])];

  const farthest = [...rooms].sort((a, b) => Math.abs(b.x) + Math.abs(b.y) - Math.abs(a.x) - Math.abs(a.y))[0];
  farthest.type = floor === 5 ? 'boss' : 'relic';
  farthest.hidden = false;
  farthest.cleared = false;
  farthest.descentPortal = true;
  openCriticalPathToPortal(rooms, farthest);

  if (tier >= 4) {
    const fake = rooms.find((room) => room !== farthest && !room.hidden && room.type !== 'boss');
    if (fake) fake.falseRoute = true;
  }

  ensurePuzzleRoom(rooms, farthest);

  return rooms;
}

function ensurePuzzleRoom(rooms: RoomNode[], portal: RoomNode): void {
  if (rooms.some((room) => room.type === 'puzzle')) {
    return;
  }
  const candidates = rooms
    .filter((room) => room.id !== 'room-0' && room.id !== 'room-1' && room !== portal && !room.descentPortal && !room.hidden)
    .sort((a, b) => Math.abs(b.x) + Math.abs(b.y) - Math.abs(a.x) - Math.abs(a.y));
  const target = candidates[0] ?? rooms.find((room) => room.id !== 'room-0' && room !== portal && !room.descentPortal && !room.hidden);
  if (!target) {
    return;
  }
  target.type = 'puzzle';
  target.cleared = false;
  target.falseRoute = false;
}

function openCriticalPathToPortal(rooms: RoomNode[], portal: RoomNode): void {
  const byId = new Map(rooms.map((room) => [room.id, room]));
  const previous = new Map<string, string>();
  const queue = [rooms[0].id];
  const visited = new Set(queue);
  while (queue.length > 0) {
    const id = queue.shift();
    if (!id || id === portal.id) break;
    const room = byId.get(id);
    if (!room) continue;
    for (const exitId of room.exits) {
      if (visited.has(exitId)) continue;
      visited.add(exitId);
      previous.set(exitId, id);
      queue.push(exitId);
    }
  }

  let id: string | undefined = portal.id;
  while (id) {
    const room = byId.get(id);
    if (room) {
      room.hidden = false;
      if (room.type === 'hidden') room.type = 'combat';
    }
    if (id === rooms[0].id) break;
    id = previous.get(id);
  }
}

function chooseRoomType(
  distance: number,
  tier: number,
  floor: number,
  rng: ReturnType<typeof createRng>,
  hidden: boolean,
): RoomType {
  if (floor === 5 && distance > 2) {
    return 'boss';
  }
  if (hidden) {
    return rng.pick(['hidden', 'hidden', 'elite', 'relic']);
  }
  const corruptionChance = Math.min(0.23, tier * 0.025);
  const roll = rng.next();
  if (roll < corruptionChance) return 'corruption';
  if (roll < 0.16) return 'event';
  if (roll < 0.26) return 'hazard';
  if (roll < 0.34) return 'elite';
  if (roll < 0.43) return 'treasure';
  if (roll < 0.51) return 'oxygen';
  if (roll < 0.59) return 'merchant';
  if (roll < 0.65) return 'shrine';
  return 'combat';
}

export function populateRoom(state: GameState, rng = createRng(state.seed + state.depth * 97)): void {
  const room = currentRoom(state);
  state.enemies = [];
  state.projectiles = [];
  state.fieldEffects = [];
  state.hazards = [];
  state.activePuzzle = undefined;
  state.portalOpen = room.descentPortal && room.cleared;

  if (state.tutorialDive?.active) {
    populateTutorialRoom(state, room);
    return;
  }

  if (room.cleared) {
    revealRoomExits(state, room);
    return;
  }

  if (room.type === 'treasure') {
    grantPowerUp(state, rng);
    appendLog(state, 'A sealed cache drifts open. Bioluminescent motes coil around the prize.', 'reward');
    room.cleared = true;
    revealRoomExits(state, room);
    return;
  }

  if (room.type === 'oxygen') {
    state.player.oxygen = Math.min(state.player.maxOxygen, state.player.oxygen + 35);
    appendLog(state, 'Oxygen spores vent from a cracked reef cylinder.', 'reward');
    room.cleared = true;
    revealRoomExits(state, room);
    return;
  }

  if (room.type === 'puzzle') {
    state.hazards = createRoomHazards(state, room, rng, 1);
    state.activePuzzle = createPuzzleForRoom(state);
    appendLog(state, `${state.activePuzzle.name}: ${state.activePuzzle.hint}`, 'info');
    return;
  }

  if (room.type === 'merchant' || room.type === 'lore' || room.type === 'event') {
    appendLog(state, roomFlavor(state), 'info');
    if (room.type === 'event') {
      grantPowerUp(state, rng);
      state.discoveredPuzzleSteps.push(`${state.biome.id}-${state.tier}-${state.floor}-${room.type}`);
    }
    room.cleared = true;
    state.portalOpen = room.descentPortal;
    revealRoomExits(state, room);
    return;
  }

  const isBoss = room.type === 'boss';
  if (isBoss) {
    state.hazards = createRoomHazards(state, room, rng, 2);
    const boss = currentBoss(state);
    const baseEnemy = enemies.find((enemy) => enemy.biome === state.biome.id && enemy.tier === 'tier5') ?? enemies[0];
    state.enemies.push({
      id: `boss-${boss.id}`,
      definition: baseEnemy,
      boss,
      position: { x: ROOM_WIDTH * 0.7, y: ROOM_HEIGHT * 0.5 },
      velocity: { x: 0, y: 0 },
      hull: boss.hull,
      maxHull: boss.hull,
      attackCooldown: 1.2,
      dashCooldown: 1.4,
      dashCharge: 0,
      hidden: state.biome.id === 'blackwater-abyss' || state.biome.id === 'hollow-trench',
      elite: true,
      phase: 0,
      specialCooldown: 0.9,
    });
    appendLog(state, `${boss.name} moves in the dark water. ${boss.phases[0]}.`, 'danger');
    return;
  }

  state.hazards = createRoomHazards(state, room, rng);
  const biomeEnemies = enemies.filter((enemy) => enemy.biome === state.biome.id || enemy.biome === 'global');
  const hiddenRoute = room.hidden || room.type === 'hidden';
  const enemyCount = room.type === 'elite' || hiddenRoute ? 4 : 3 + Math.floor(rng.next() * 3) + Math.min(2, state.tier - 1);
  const tierPool = enemyPoolForRoom(biomeEnemies, state.tier, hiddenRoute);
  const rangedPool = tierPool.filter((enemy) => enemy.behavior === 'ranged');
  for (let index = 0; index < enemyCount; index += 1) {
    const definition = index === 0 && rangedPool.length > 0 ? rng.pick(rangedPool) : rng.pick(tierPool);
    const elite = (room.type === 'elite' || hiddenRoute) && index === 0;
    const maxHull = Math.round(definition.hull * (elite ? 1.7 : 1) * (1 + state.depth * 0.035));
    state.enemies.push({
      id: `${definition.id}-${index}-${state.elapsed}`,
      definition,
      position: {
        x: 126 + rng.next() * (ROOM_WIDTH - 252),
        y: 86 + rng.next() * (ROOM_HEIGHT - 172),
      },
      velocity: { x: 0, y: 0 },
      hull: maxHull,
      maxHull,
      attackCooldown: 0.8 + rng.next() * 1.3,
      dashCooldown: 0.65 + rng.next() * 1.7,
      dashCharge: 0,
      hidden: definition.role === 'ambusher' || state.biome.id === 'blackwater-abyss',
      elite,
      phase: 0,
      specialCooldown: 0.6 + rng.next() * 1.8,
    });
  }
}

function populateTutorialRoom(state: GameState, room: RoomNode): void {
  state.hazards = [];
  state.projectiles = [];
  state.fieldEffects = [];
  state.portalOpen = false;
  if (room.cleared) {
    revealRoomExits(state, room);
    return;
  }
  if (room.id === 'room-1') {
    const definition = enemies.find((enemy) => enemy.id === 'needlefish-pack') ?? enemies[0];
    state.enemies.push(createTutorialEnemy(definition, 'tutorial-needlefish', { x: ROOM_WIDTH * 0.72, y: ROOM_HEIGHT * 0.48 }, false));
    appendLog(state, 'Training contact ahead. Aim with the mouse and fire to clear the room.', 'warning');
    return;
  }
  if (room.id === 'room-2') {
    const definition = enemies.find((enemy) => enemy.id === 'sunflare-manta') ?? enemies[0];
    state.enemies.push(createTutorialEnemy(definition, 'tutorial-lens-keeper', { x: ROOM_WIDTH * 0.68, y: ROOM_HEIGHT * 0.45 }, true));
    appendLog(state, 'Hidden chamber breached. The relic-bearing manta is visible after sonar contact.', 'danger');
    return;
  }
  if (room.id === 'room-4') {
    state.hazards = [
      tutorialHazard('tutorial-current', 'strong-current', { x: ROOM_WIDTH * 0.34, y: ROOM_HEIGHT * 0.42 }, 122, 5),
      tutorialHazard('tutorial-light', 'light-beam', { x: ROOM_WIDTH * 0.54, y: ROOM_HEIGHT * 0.58 }, 96, 6),
      tutorialHazard('tutorial-fog', 'sonar-fog', { x: ROOM_WIDTH * 0.72, y: ROOM_HEIGHT * 0.38 }, 110, 0),
    ];
    appendLog(state, 'Hazard chamber ahead. Read the field, then cross between pulses.', 'warning');
    return;
  }
  if (room.id === 'room-6') {
    const definition = enemies.find((enemy) => enemy.id === 'sunray-spearman') ?? enemies[0];
    state.hazards = [
      tutorialHazard('tutorial-corruption', 'corruption-storm', { x: ROOM_WIDTH * 0.52, y: ROOM_HEIGHT * 0.5 }, 116, 4),
    ];
    state.enemies.push(createTutorialEnemy(definition, 'tutorial-false-route-guard', { x: ROOM_WIDTH * 0.68, y: ROOM_HEIGHT * 0.5 }, false));
    appendLog(state, 'False route signal detected. Corruption rises when the map lies.', 'warning');
    return;
  }
  if (room.id === 'room-7') {
    const definition = enemies.find((enemy) => enemy.id === 'sunflare-manta') ?? enemies[0];
    const boss = bosses.find((candidate) => candidate.biome === 'sunlit-shallows') ?? bosses[0];
    const enemy = createTutorialEnemy(definition, 'tutorial-boss', { x: ROOM_WIDTH * 0.68, y: ROOM_HEIGHT * 0.5 }, false);
    enemy.boss = boss;
    enemy.elite = true;
    enemy.hull = 72;
    enemy.maxHull = 72;
    state.enemies.push(enemy);
    state.hazards = [
      tutorialHazard('tutorial-boss-light', 'light-beam', { x: ROOM_WIDTH * 0.42, y: ROOM_HEIGHT * 0.38 }, 100, 4, true),
      tutorialHazard('tutorial-boss-current', 'strong-current', { x: ROOM_WIDTH * 0.5, y: ROOM_HEIGHT * 0.64 }, 118, 3, true),
    ];
    state.fieldEffects = [
      {
        id: 'tutorial-boss-sunlight',
        kind: 'sunlight',
        position: { x: ROOM_WIDTH * 0.5, y: ROOM_HEIGHT * 0.5 },
        radius: 138,
        ttl: 999,
        strength: 0.8,
      },
    ];
    appendLog(state, `${boss.name} training echo formed. Watch the arena field while fighting.`, 'danger');
    return;
  }
  room.cleared = true;
  revealRoomExits(state, room);
}

function tutorialHazard(
  id: string,
  kind: HazardKind,
  position: Vector2,
  radius: number,
  damage: number,
  bossOwned = false,
): HazardInstance {
  return {
    id,
    kind,
    position,
    radius,
    damage,
    phase: 0,
    pulseRate: 0.78,
    intensity: 0.85,
    direction: { x: 1, y: 0 },
    bossOwned,
  };
}

function createTutorialEnemy(
  definition: EnemyDefinition,
  id: string,
  position: Vector2,
  hidden: boolean,
): EnemyInstance {
  return {
    id,
    definition,
    position,
    velocity: { x: 0, y: 0 },
    hull: Math.max(18, Math.round(definition.hull * 0.55)),
    maxHull: Math.max(18, Math.round(definition.hull * 0.55)),
    attackCooldown: 1.8,
    dashCooldown: 2.4,
    dashCharge: 0,
    hidden,
    elite: false,
    phase: 0,
    specialCooldown: 1.2,
  };
}

function enemyPoolForRoom(
  biomeEnemies: EnemyDefinition[],
  tier: number,
  hiddenRoute: boolean,
): EnemyDefinition[] {
  if (hiddenRoute) {
    const rarePool = biomeEnemies.filter((enemy) => enemy.tier !== 'common');
    return rarePool.length > 0 ? rarePool : biomeEnemies;
  }
  if (tier >= 5) return biomeEnemies;
  if (tier >= 3) return biomeEnemies.filter((enemy) => enemy.tier !== 'tier5');
  const commonPool = biomeEnemies.filter((enemy) => enemy.tier === 'common');
  const earlyRanged = biomeEnemies.filter((enemy) => enemy.tier === 'tier3' && enemy.behavior === 'ranged');
  return [...commonPool, ...earlyRanged];
}

function createRoomHazards(
  state: GameState,
  room: RoomNode,
  rng: ReturnType<typeof createRng>,
  bonus = 0,
): HazardInstance[] {
  if (
    room.cleared
    || room.type === 'start'
    || room.type === 'oxygen'
    || room.type === 'treasure'
    || room.type === 'merchant'
    || room.type === 'lore'
    || room.type === 'event'
  ) {
    return [];
  }

  const baseCount = room.type === 'hazard'
    ? 3 + Math.min(2, state.tier)
    : room.type === 'boss'
      ? 2 + Math.floor(state.tier / 2)
      : room.type === 'corruption'
        ? 2
        : room.type === 'puzzle'
          ? 1
          : rng.next() < 0.32 ? 1 : 0;
  const count = Math.min(7, baseCount + bonus);
  const hazards: HazardInstance[] = [];
  for (let index = 0; index < count; index += 1) {
    const kind = hazardKindForRoom(state, room, rng, index);
    hazards.push({
      id: `${room.id}-${kind}-${index}`,
      kind,
      position: {
        x: 145 + rng.next() * (ROOM_WIDTH - 290),
        y: 115 + rng.next() * (ROOM_HEIGHT - 230),
      },
      radius: hazardRadius(kind, state.tier, rng),
      damage: hazardDamage(kind, state.tier, room.type === 'boss'),
      phase: rng.next() * Math.PI * 2,
      pulseRate: 0.65 + rng.next() * 0.75 + state.tier * 0.06,
      intensity: 0.85 + rng.next() * 0.45 + state.tier * 0.04,
      direction: randomHazardDirection(rng),
    });
  }
  return hazards;
}

function hazardKindForRoom(
  state: GameState,
  room: RoomNode,
  rng: ReturnType<typeof createRng>,
  index: number,
): HazardKind {
  const biomeHazards: Record<BiomeId, HazardKind[]> = {
    'sunlit-shallows': ['strong-current', 'coral-spikes', 'light-beam', 'drift-mine'],
    'kelp-graveyards': ['kelp-wall', 'spore-cloud', 'undertow', 'mine'],
    'thermal-scar': ['magma-vent', 'steam-jet', 'ash-storm', 'mine'],
    'blackwater-abyss': ['darkness-zone', 'echo-distortion', 'silent-pocket', 'drift-mine'],
    'coral-catacombs': ['shifting-coral', 'reef-tunnel', 'echo-maze', 'coral-spikes'],
    'frozen-deep': ['ice-sheet', 'freeze-fog', 'ice-collapse', 'mine'],
    'machine-grave': ['conveyor', 'turbine', 'power-grid', 'chain-mine'],
    'flesh-reef': ['living-wall', 'parasite-pool', 'spore-burst', 'spore-mine'],
    'pressure-veil': ['gravity-distortion', 'pressure-implosion', 'space-tear', 'void-mine'],
    'hollow-trench': ['corruption-storm', 'abyssal-eye', 'void-rift', 'void-mine'],
  };
  const globalHazards: HazardKind[] = ['pressure-crack', 'dead-current', 'sonar-fog', 'mine'];
  if (room.type === 'corruption') return index % 2 === 0 ? 'corruption-storm' : 'pressure-crack';
  if (room.type === 'machine') return rng.pick(['chain-mine', 'turbine', 'power-grid', 'conveyor'] as HazardKind[]);
  if (room.type === 'hazard' && rng.next() < 0.28) return rng.pick(globalHazards);
  return rng.pick(biomeHazards[state.biome.id] ?? globalHazards);
}

function hazardRadius(kind: HazardKind, tier: number, rng: ReturnType<typeof createRng>): number {
  const base: Record<HazardKind, number> = {
    'pressure-crack': 92,
    'dead-current': 112,
    'sonar-fog': 118,
    mine: 42,
    'drift-mine': 40,
    'chain-mine': 42,
    'spore-mine': 44,
    'void-mine': 44,
    'strong-current': 124,
    'coral-spikes': 64,
    'light-beam': 96,
    'kelp-wall': 82,
    'spore-cloud': 78,
    undertow: 84,
    'magma-vent': 62,
    'steam-jet': 70,
    'ash-storm': 118,
    'darkness-zone': 120,
    'echo-distortion': 104,
    'silent-pocket': 96,
    'shifting-coral': 76,
    'reef-tunnel': 72,
    'echo-maze': 104,
    'ice-sheet': 92,
    'freeze-fog': 104,
    'ice-collapse': 76,
    conveyor: 116,
    turbine: 78,
    'power-grid': 88,
    'living-wall': 84,
    'parasite-pool': 82,
    'spore-burst': 78,
    'gravity-distortion': 104,
    'pressure-implosion': 82,
    'space-tear': 96,
    'corruption-storm': 118,
    'abyssal-eye': 102,
    'void-rift': 92,
  };
  return base[kind] + tier * 4 + rng.next() * 18;
}

function hazardDamage(kind: HazardKind, tier: number, bossRoom: boolean): number {
  const base: Record<HazardKind, number> = {
    'pressure-crack': 2.8,
    'dead-current': 0.8,
    'sonar-fog': 0.4,
    mine: 13.5,
    'drift-mine': 12.5,
    'chain-mine': 12.0,
    'spore-mine': 10.5,
    'void-mine': 11.2,
    'strong-current': 0.8,
    'coral-spikes': 3.6,
    'light-beam': 0.2,
    'kelp-wall': 1.8,
    'spore-cloud': 2.1,
    undertow: 1.2,
    'magma-vent': 4.8,
    'steam-jet': 2.8,
    'ash-storm': 0.6,
    'darkness-zone': 1.4,
    'echo-distortion': 0.8,
    'silent-pocket': 0.4,
    'shifting-coral': 3.0,
    'reef-tunnel': 2.8,
    'echo-maze': 0.6,
    'ice-sheet': 1.4,
    'freeze-fog': 1.8,
    'ice-collapse': 4.4,
    conveyor: 1.4,
    turbine: 6.8,
    'power-grid': 4.2,
    'living-wall': 2.4,
    'parasite-pool': 3.0,
    'spore-burst': 2.3,
    'gravity-distortion': 1.2,
    'pressure-implosion': 6.8,
    'space-tear': 2.8,
    'corruption-storm': 2.4,
    'abyssal-eye': 1.4,
    'void-rift': 2.2,
  };
  return (base[kind] + tier * 0.55) * (bossRoom ? 0.82 : 1);
}

function randomHazardDirection(rng: ReturnType<typeof createRng>): Vector2 {
  const angle = rng.next() * Math.PI * 2;
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

function createPuzzleForRoom(state: GameState): ActivePuzzle {
  const puzzleByBiome: Record<BiomeId, Omit<ActivePuzzle, 'roomId' | 'biome' | 'progress' | 'completed'>> = {
    'sunlit-shallows': {
      name: 'Reef Mirror Puzzle',
      requiredActions: ['sonar', 'navigate', 'boost'],
      hint: 'Ping the mirrors, drift through the lit lane, then boost across the final current.',
    },
    'kelp-graveyards': {
      name: 'Living Kelp Maze',
      requiredActions: ['sonar', 'still', 'boost'],
      hint: 'Reveal the living path, hold still while it opens, then boost free before it closes.',
    },
    'thermal-scar': {
      name: 'Magma Stabilization',
      requiredActions: ['fire', 'sonar', 'boost'],
      hint: 'Shoot the vent locks, sonar-check the pressure flow, then boost through the cooling lane.',
    },
    'blackwater-abyss': {
      name: 'False Sonar Event',
      requiredActions: ['sonar', 'still', 'fire'],
      hint: 'Ping once, wait out the fake return, then fire at the late echo.',
    },
    'coral-catacombs': {
      name: 'Coral Glyph Puzzle',
      requiredActions: ['sonar', 'navigate', 'fire'],
      hint: 'Read the glyphs, cross the spiral route, then shoot the sealing coral.',
    },
    'frozen-deep': {
      name: 'Frozen Generator Repair',
      requiredActions: ['still', 'fire', 'navigate'],
      hint: 'Hold steady near the core, heat the lock, then drift out without boosting.',
    },
    'machine-grave': {
      name: 'Drone Shutdown Puzzle',
      requiredActions: ['fire', 'fire', 'sonar'],
      hint: 'Hit the machine switches in rhythm, then confirm the shutdown ping.',
    },
    'flesh-reef': {
      name: 'Biomass Sacrifice Gate',
      requiredActions: ['fire', 'still', 'sonar'],
      hint: 'Cut the growth, hold in the oxygen drain, then ping the living lock.',
    },
    'pressure-veil': {
      name: 'Folded Door Puzzle',
      requiredActions: ['sonar', 'navigate', 'sonar'],
      hint: 'Ping the first door, cross the folded route, then ping again after the room lies.',
    },
    'hollow-trench': {
      name: 'Abyss Altar Sacrifice',
      requiredActions: ['still', 'sonar', 'fire'],
      hint: 'Wait at the altar, ping the impossible coordinate, then fire at the eye seal.',
    },
  };
  const template = puzzleByBiome[state.biome.id];
  return {
    roomId: state.currentRoomId,
    biome: state.biome.id,
    progress: 0,
    completed: false,
    ...template,
  };
}

export function grantPowerUp(state: GameState, rng = createRng(state.seed + state.elapsed)): void {
  const definition = rng.pick(powerUps);
  state.discoveredPowerUps.push(definition);
  if (!state.codex.lore.includes(`Power-Up: ${definition.name}`)) {
    state.codex.lore.push(`Power-Up: ${definition.name}`);
  }
  state.activePowerUps.push({ definition, remaining: definition.duration });
  if (definition.id === 'emergency-oxygen') {
    state.player.oxygen = Math.min(state.player.maxOxygen, state.player.oxygen + 30);
  }
  state.tutorialPhase = Math.max(state.tutorialPhase, 5);
  appendLog(state, `${definition.name} online: ${definition.effect}`, 'reward');
}

export function grantRelic(state: GameState, rng = createRng(state.seed + state.depth), preferredRelicIds: string[] = []): void {
  const vault = ensureRelicVault(state);

  const preferredRelics = preferredRelicIds.length > 0
    ? relics.filter((relic) => preferredRelicIds.includes(relic.id))
    : [];
  const biomeRelics = preferredRelics.length > 0
    ? preferredRelics
    : relics.filter((relic) => relic.biome === state.biome.id);
  const available = biomeRelics.filter((relic) => (
    !state.relics.some((owned) => owned.definition.id === relic.id)
    && !vault[relic.id]
  ));
  if (available.length === 0) {
    addEquippedRelicXp(state, 40);
    return;
  }
  const pool = available.filter((relic) => relic.rarity !== 'legendary' && relic.rarity !== 'mythic');
  if (pool.length === 0) {
    addEquippedRelicXp(state, 40);
    return;
  }
  const definition = rng.pick(pool);
  const relic = storeRelicInVault(state, definition);
  if (state.relics.length < 5) {
    state.relics.push(relic);
  }
}

export function grantSpecificRelic(state: GameState, relicId: string, _source = 'Relic reward'): RelicDefinition | undefined {
  const vault = ensureRelicVault(state);
  const definition = relics.find((relic) => relic.id === relicId);
  if (!definition) {
    return undefined;
  }
  const existing = state.relics.find((relic) => relic.definition.id === relicId);
  if (existing) {
    existing.xp += 80;
    if (existing.xp >= existing.level * 60 && existing.level < 5) {
      existing.xp = 0;
      existing.level += 1;
      appendLog(state, `${definition.name} rises to level ${existing.level}.`, 'reward');
    }
    rememberRelic(state, existing);
    return definition;
  }
  const stored = vault[relicId];
  if (stored) {
    stored.xp += 80;
    if (stored.xp >= stored.level * 60 && stored.level < 5) {
      stored.xp = 0;
      stored.level += 1;
      appendLog(state, `${definition.name} rises to level ${stored.level}.`, 'reward', definition.rarity);
    } else {
      appendLog(state, `Obtained Relic: ${definition.name}!`, 'reward', definition.rarity);
    }
    if (!state.codex.relics.includes(definition.id)) {
      state.codex.relics.push(definition.id);
    }
    return definition;
  }

  const relic = storeRelicInVault(state, definition);
  if (state.relics.length < 5) {
    state.relics.push(relic);
  }
  if (!state.codex.relics.includes(definition.id)) {
    state.codex.relics.push(definition.id);
  }
  state.tutorialPhase = Math.max(state.tutorialPhase, 6);
  return definition;
}

export function grantLegendaryRelicForPuzzleChain(state: GameState): RelicDefinition | undefined {
  const definition = relics.find((relic) => relic.biome === state.biome.id && relic.rarity === 'legendary');
  if (!definition || state.codex.relics.includes(definition.id)) {
    return undefined;
  }
  const completedSteps = new Set(state.discoveredPuzzleSteps
    .filter((step) => step.startsWith(`${state.biome.id}-`))
    .map((step) => step.split('-').slice(0, -1).join('-')));
  if (completedSteps.size < LEGENDARY_PUZZLE_CHAIN_STEPS) {
    return undefined;
  }

  const relic = storeRelicInVault(state, definition);
  if (state.relics.length < 5) {
    state.relics.push(relic);
  }
  state.tutorialPhase = Math.max(state.tutorialPhase, 6);
  return definition;
}

export function descend(state: GameState): void {
  if (!state.portalOpen || state.runOver) {
    return;
  }

  state.floor += 1;
  if (state.floor > 5) {
    state.floor = 1;
    state.tier += 1;
  }
  if (state.tier > 5) {
    state.tier = 1;
    state.floor = 1;
    state.biomeIndex += 1;
  }
  if (state.biomeIndex >= biomeOrder.length) {
    state.victory = true;
    state.runOver = true;
    state.ending = state.player.corruption > 70 ? 'corruption' : state.player.corruption > 40 ? 'abyss-acceptance' : 'escape';
    state.deathStats = {
      depth: state.depth,
      biome: state.biome.name,
      bossesDefeated: state.bossesDefeated,
      enemiesKilled: state.enemiesKilled,
      relicsFound: state.codex.relics.length,
      corruption: Math.round(state.player.corruption),
      samplesEarned: Math.max(20, Math.round(state.depth * 2 + state.bossesDefeated * 5)),
    };
    state.metaProgression.abyssalSamples += state.deathStats.samplesEarned;
    appendLog(state, 'The Thing Below All Water falls silent. The abyss waits for an answer.', 'reward');
    return;
  }

  state.depth += 1;
  state.biome = biomes[biomeOrder[state.biomeIndex]];
  state.player.position = { x: ROOM_WIDTH / 2, y: ROOM_HEIGHT / 2 };
  state.player.velocity = { x: 0, y: 0 };
  state.player.pressure = Math.min(96, state.player.pressure + 4 + state.tier);
  state.player.corruption = Math.min(100, state.player.corruption + (state.biome.id === 'hollow-trench' ? 8 : 2));
  state.audioState.ambient = `${state.biome.name} abyss drone`;
  state.audioState.pressureGroan = state.player.pressure / 100;
  state.audioState.corruptionDistortion = state.player.corruption / 100;
  state.tutorialPhase = Math.min(7, state.tutorialPhase + 1);
  state.tutorialComplete = state.tutorialPhase >= 7;

  const rng = createRng(state.seed + state.depth * 101);
  state.rooms = createRoomGraph(state.biome.id, state.tier, state.floor, rng);
  const start = state.rooms[0];
  start.current = true;
  start.discovered = true;
  start.cleared = true;
  state.currentRoomId = start.id;
  state.corridor = undefined;
  revealRoomExits(state, start);
  appendLog(state, `${state.biome.name} ${state.tier}-${state.floor}. ${state.biome.mood}`, 'warning');
  populateRoom(state, rng);
}

export function startBiomeFromTutorial(state: GameState, biomeId: BiomeId): void {
  const biomeIndex = Math.max(0, biomeOrder.indexOf(biomeId));
  state.tutorialDive = state.tutorialDive ? { ...state.tutorialDive, active: false, completed: true } : undefined;
  state.tutorialComplete = true;
  state.tutorialPhase = 7;
  state.biomeIndex = biomeIndex;
  state.biome = biomes[biomeOrder[biomeIndex]];
  state.tier = 1;
  state.floor = 1;
  state.depth = 1;
  state.player.position = { x: ROOM_WIDTH / 2, y: ROOM_HEIGHT / 2 };
  state.player.velocity = { x: 0, y: 0 };
  state.player.pressure = Math.min(18, state.player.pressure);
  state.player.oxygen = state.player.maxOxygen;
  state.player.energy = state.player.maxEnergy;
  state.corridor = undefined;
  state.portalOpen = false;
  const rng = createRng(state.seed + biomeIndex * 997 + 31);
  state.rooms = createRoomGraph(state.biome.id, 1, 1, rng);
  const start = state.rooms[0];
  start.current = true;
  start.discovered = true;
  start.cleared = true;
  state.currentRoomId = start.id;
  revealRoomExits(state, start);
  appendLog(state, `${state.biome.name} tier 1 floor 1 begins. Tutorial systems are complete.`, 'reward');
  populateRoom(state, rng);
}

export function moveToRoom(state: GameState, roomId: string, entryPosition?: Vector2): void {
  const from = currentRoom(state);
  if (!from.exits.includes(roomId) || state.enemies.length > 0 || state.runOver) {
    return;
  }

  const target = state.rooms.find((room) => room.id === roomId);
  if (!target || target.hidden && !target.discovered && state.sonarRevealed <= 0) {
    return;
  }
  if (target.tutorialExitBiome && state.tutorialDive?.active) {
    startBiomeFromTutorial(state, target.tutorialExitBiome);
    return;
  }

  for (const room of state.rooms) {
    room.current = false;
  }
  target.current = true;
  target.discovered = true;
  if (target.falseRoute) {
    state.player.corruption = Math.min(100, state.player.corruption + 4);
    state.audioState.corruptionDistortion = state.player.corruption / 100;
    appendLog(state, 'The minimap lied. The route folds into a pressure echo.', 'warning');
  }
  state.currentRoomId = target.id;
  state.corridor = undefined;
  state.player.position = entryPosition ?? { x: ROOM_WIDTH / 2, y: ROOM_HEIGHT / 2 };
  state.player.velocity = { x: 0, y: 0 };
  populateRoom(state, createRng(state.seed + state.depth * 211 + Number(target.id.replace('room-', ''))));
}

function roomFlavor(state: GameState): string {
  const options = [
    'A black box recording repeats under a layer of whale song.',
    'Ancient stone ribs cut through the silt. The submarine lights flicker over carved warnings.',
    'A dead observation station hangs above the trench shelf, windows fogged from the inside.',
    'Bioluminescent organisms bloom around a pressure door that should not still have power.',
    'The sonar returns a room larger than the visible walls.',
  ];
  return options[(state.depth + state.currentRoomId.length) % options.length];
}
