export type DifficultyId = 'normal' | 'veteran' | 'nightmare';
export type BuildTileType = 'sand' | 'altar' | 'ruin' | 'platform' | 'cracked';
export type TowerId = 'archer' | 'priest' | 'obelisk' | 'scarab' | 'statue' | 'catapult';
export type TowerPathId = 'A' | 'B';
export type TargetingMode =
  | 'first'
  | 'last'
  | 'strongest'
  | 'weakest'
  | 'closest'
  | 'flying'
  | 'healers'
  | 'armored'
  | 'fastest'
  | 'boss'
  | 'swarm';
export type EnemyId =
  | 'desertScarab'
  | 'sandRunner'
  | 'cursedWarrior'
  | 'mummifiedGuardian'
  | 'scarabSwarm'
  | 'sandPriest'
  | 'obeliskGolem'
  | 'sunDisc'
  | 'royalChariot'
  | 'forgottenPharaoh';

export interface Point {
  x: number;
  y: number;
}

export interface BuildTile {
  id: string;
  x: number;
  y: number;
  type: BuildTileType;
}

export interface WaveGroup {
  enemy: EnemyId;
  count: number;
  lane?: number;
  delay?: number;
}

export interface LevelData {
  id: string;
  name: string;
  purpose: string;
  size: 'small' | 'medium' | 'large';
  waves: number;
  seal: number;
  startingGold: number;
  unlocks: TowerId[];
  gimmick: string;
  paths: Point[][];
  airPath?: Point[];
  buildTiles: BuildTile[];
  previewEnemies: EnemyId[];
  wavePlan: WaveGroup[][];
  challenges: string[];
  tutorial?: boolean;
  allowedTowers?: TowerId[];
}

export interface EnemyData {
  id: EnemyId;
  name: string;
  role: string;
  hp: number;
  speed: number;
  armor: number;
  magicArmor: number;
  gold: number;
  flying?: boolean;
  healer?: boolean;
  swarm?: boolean;
  boss?: boolean;
  elite?: boolean;
  ability: string;
  counter: string;
}

export interface UpgradeStep {
  name: string;
  text: string;
  damage?: number;
  speed?: number;
  range?: number;
  splash?: number;
  pierce?: number;
  crit?: number;
  armorBreak?: number;
  slow?: number;
  burn?: number;
  summons?: number;
  auraDamage?: number;
  active?: string;
}

export interface TowerPath {
  name: string;
  focus: string;
  active: string;
  levels: UpgradeStep[];
}

export interface TowerData {
  id: TowerId;
  name: string;
  role: string;
  cost: number;
  damage: number;
  attackRate: number;
  range: number;
  splash: number;
  magic: boolean;
  targetsAir: boolean;
  blocker?: boolean;
  support?: boolean;
  allowedTiles: BuildTileType[];
  strengths: string;
  weaknesses: string;
  paths: Record<TowerPathId, TowerPath>;
}

export const palette = {
  sun: 0xf2c14e,
  sunHot: 0xffdf72,
  sand: 0xc99145,
  dune: 0x986634,
  stone: 0x6e6657,
  darkStone: 0x27221c,
  curse: 0x7b4ac9,
  oasis: 0x2d9f91,
  blood: 0xb54332,
  papyrus: 0xf2dfaf,
};

export const difficulties: Record<DifficultyId, { name: string; enemyHp: number; enemySpeed: number; gold: number; seal: number; extra: string }> = {
  normal: {
    name: 'Normal',
    enemyHp: 1,
    enemySpeed: 1,
    gold: 1,
    seal: 1,
    extra: 'Balanced campaign formations.',
  },
  veteran: {
    name: 'Veteran',
    enemyHp: 1.18,
    enemySpeed: 1.08,
    gold: 0.9,
    seal: 0.9,
    extra: 'Sharper formations, more elites, and fewer resources.',
  },
  nightmare: {
    name: 'Nightmare',
    enemyHp: 1.35,
    enemySpeed: 1.16,
    gold: 0.82,
    seal: 0.8,
    extra: 'Alternate paths open early and boss behavior is remixed.',
  },
};

export const enemyData: Record<EnemyId, EnemyData> = {
  desertScarab: {
    id: 'desertScarab',
    name: 'Desert Scarab',
    role: 'basic',
    hp: 42,
    speed: 44,
    armor: 0,
    magicArmor: 0,
    gold: 7,
    ability: 'Simple cursed infantry that teaches lane defense.',
    counter: 'Any tower.',
  },
  sandRunner: {
    id: 'sandRunner',
    name: 'Sand Runner',
    role: 'fast',
    hp: 36,
    speed: 78,
    armor: 0,
    magicArmor: 0,
    gold: 8,
    ability: 'Sprints in short bursts every few seconds.',
    counter: 'Rapid fire, slows, and strong first-turn placement.',
  },
  cursedWarrior: {
    id: 'cursedWarrior',
    name: 'Cursed Warrior',
    role: 'armored',
    hp: 92,
    speed: 34,
    armor: 5,
    magicArmor: 0,
    gold: 13,
    ability: 'Raises a shield that blunts direct physical arrows.',
    counter: 'Magic, side coverage, armor break, catapult splash.',
  },
  mummifiedGuardian: {
    id: 'mummifiedGuardian',
    name: 'Mummified Guardian',
    role: 'tank',
    hp: 210,
    speed: 21,
    armor: 8,
    magicArmor: 1,
    gold: 26,
    elite: true,
    ability: 'Leaves cursed dust and resurrects once as an elite.',
    counter: 'Obelisk Engineer, Royal Siege Engine, armor break.',
  },
  scarabSwarm: {
    id: 'scarabSwarm',
    name: 'Scarab Swarm',
    role: 'swarm',
    hp: 78,
    speed: 48,
    armor: 1,
    magicArmor: 0,
    gold: 16,
    swarm: true,
    ability: 'Splits into smaller scarabs when damaged.',
    counter: 'Area damage, Guardian Statue, Catapult Crew, Swarm Lord.',
  },
  sandPriest: {
    id: 'sandPriest',
    name: 'Sand Priest',
    role: 'support',
    hp: 120,
    speed: 28,
    armor: 1,
    magicArmor: 3,
    gold: 24,
    healer: true,
    ability: 'Heals nearby enemies and speeds formations.',
    counter: 'Target priority, burst damage, long-range archers.',
  },
  obeliskGolem: {
    id: 'obeliskGolem',
    name: 'Obelisk Golem',
    role: 'heavy elite',
    hp: 420,
    speed: 20,
    armor: 13,
    magicArmor: 2,
    gold: 48,
    elite: true,
    ability: 'Immune to knockback and resists projectile damage.',
    counter: 'Magic damage and armor-breaking siege.',
  },
  sunDisc: {
    id: 'sunDisc',
    name: 'Sun Disc',
    role: 'flying',
    hp: 70,
    speed: 64,
    armor: 0,
    magicArmor: 1,
    gold: 18,
    flying: true,
    ability: 'Ignores ground obstacles and follows the aerial path.',
    counter: 'Desert Archer, Obelisk Engineer, Divine Wrath Priest.',
  },
  royalChariot: {
    id: 'royalChariot',
    name: 'Royal Chariot',
    role: 'mini-boss',
    hp: 520,
    speed: 52,
    armor: 6,
    magicArmor: 2,
    gold: 75,
    elite: true,
    ability: 'Charges, calls Sand Runners, and splits into skeletal horses.',
    counter: 'Slows, burst damage, and full-path coverage.',
  },
  forgottenPharaoh: {
    id: 'forgottenPharaoh',
    name: 'The Forgotten Pharaoh',
    role: 'world boss',
    hp: 1650,
    speed: 20,
    armor: 8,
    magicArmor: 4,
    gold: 200,
    boss: true,
    elite: true,
    ability: 'Royal March, Sandstorm Curse, and Golden Undeath phases.',
    counter: 'Everything World 1 teaches: swarm control, anti-air, magic, armor break, and burst windows.',
  },
};

export const towerData: Record<TowerId, TowerData> = {
  archer: {
    id: 'archer',
    name: 'Desert Archer',
    role: 'Cheap physical DPS with long range.',
    cost: 70,
    damage: 20,
    attackRate: 0.85,
    range: 145,
    splash: 0,
    magic: false,
    targetsAir: true,
    allowedTiles: ['sand', 'altar', 'ruin', 'platform', 'cracked'],
    strengths: 'Low cost, long range, flexible, good early game.',
    weaknesses: 'Struggles against heavy armor and large swarms before upgrades.',
    paths: {
      A: {
        name: 'Master Marksman',
        focus: 'Precision, pierce, critical hits, elite and boss damage.',
        active: "Sun's Judgment",
        levels: [
          { name: 'Reinforced Bow', text: 'Bronze shoulder guard, better bow.', speed: 0.08, range: 10 },
          { name: 'Piercing Arrows', text: 'Sharper arrowheads pierce one extra enemy.', pierce: 1 },
          { name: 'Falcon Aim', text: 'Every fifth shot becomes a guaranteed critical.', crit: 0.25 },
          { name: 'Armor-Split Shot', text: 'Sun-etched arrows punish armor and ricochet.', damage: 8, armorBreak: 2 },
          { name: 'Royal Sharpshooter', text: "Critical hits burst with solar fire. Active: Sun's Judgment.", damage: 12, splash: 34, active: "Sun's Judgment" },
        ],
      },
      B: {
        name: 'Rapid Volley',
        focus: 'Speed, crowd control, and lane coverage.',
        active: 'Rain of Arrows',
        levels: [
          { name: 'Quick Hands', text: 'Faster firing animation.', speed: 0.18 },
          { name: 'Twin Shot', text: 'Fires two arrows per attack.', damage: 8 },
          { name: 'Triple Volley', text: 'Adds a three-arrow spread.', damage: 7, splash: 22 },
          { name: 'Explosive Arrowheads', text: 'Small splash damage detonates in the lane.', splash: 40 },
          { name: 'Storm Archer', text: 'Layered quiver racks. Active: Rain of Arrows.', speed: 0.2, active: 'Rain of Arrows' },
        ],
      },
    },
  },
  priest: {
    id: 'priest',
    name: 'Sun Priest',
    role: 'Support aura that can become blessing engine or offensive magic.',
    cost: 95,
    damage: 0,
    attackRate: 0,
    range: 132,
    splash: 0,
    magic: true,
    targetsAir: false,
    support: true,
    allowedTiles: ['sand', 'altar', 'ruin', 'platform', 'cracked'],
    strengths: 'Makes clustered towers stronger and cleanses curse pressure.',
    weaknesses: 'Weak alone and placement dependent.',
    paths: {
      A: {
        name: 'Solar Blessings',
        focus: 'Healing, buffing, cleansing, and debuff resistance.',
        active: 'Solar Benediction',
        levels: [
          { name: 'Minor Blessing', text: 'Nearby towers gain attack speed.', speed: 0.08 },
          { name: 'Sunlit Focus', text: 'Nearby towers gain range.', range: 16 },
          { name: 'Cleansing Hymn', text: 'Periodically removes curse effects from nearby towers.', speed: 0.06 },
          { name: 'Radiant Protection', text: 'Nearby towers resist enemy debuffs.', range: 16 },
          { name: 'High Priest of Ra', text: 'Gold robes and sun halo. Active: Solar Benediction.', speed: 0.14, active: 'Solar Benediction' },
        ],
      },
      B: {
        name: 'Divine Wrath',
        focus: 'Offensive magic, area damage, and burning effects.',
        active: 'Pillars of the Sun',
        levels: [
          { name: 'Light Bolt', text: 'Priest gains a basic magic attack.', damage: 22, speed: 0.65 },
          { name: 'Chain Sunlight', text: 'Light bolt chains to a nearby enemy.', pierce: 1 },
          { name: 'Solar Burst', text: 'Every few attacks creates a small explosion.', splash: 40 },
          { name: 'Burning Aura', text: 'Enemies near the priest burn over time.', auraDamage: 14, burn: 12 },
          { name: 'Avatar of Ra', text: 'Floating sun disc. Active: Pillars of the Sun.', damage: 18, active: 'Pillars of the Sun' },
        ],
      },
    },
  },
  obelisk: {
    id: 'obelisk',
    name: 'Obelisk Engineer',
    role: 'Magical beam and area-control tower, excellent on Sun Altars.',
    cost: 130,
    damage: 34,
    attackRate: 0.55,
    range: 150,
    splash: 0,
    magic: true,
    targetsAir: true,
    allowedTiles: ['sand', 'altar', 'platform', 'cracked'],
    strengths: 'Strong against armor, good sustained magic damage.',
    weaknesses: 'Expensive and slower to establish.',
    paths: {
      A: {
        name: 'Solar Beam',
        focus: 'Single-target beam, armor piercing, boss pressure.',
        active: 'Sunfire Lance',
        levels: [
          { name: 'Focused Lens', text: 'Stronger beam damage.', damage: 16 },
          { name: 'Extended Beam', text: 'Increased range.', range: 22 },
          { name: 'Piercing Light', text: 'Beam pierces enemies in a line.', pierce: 2 },
          { name: 'Continuous Channel', text: 'Damage ramps while staying on target.', damage: 24 },
          { name: 'Solar Obelisk', text: 'Rotating sun lens. Active: Sunfire Lance.', damage: 28, active: 'Sunfire Lance' },
        ],
      },
      B: {
        name: 'Crystal Network',
        focus: 'Linked tower synergy, chain beams, support grid.',
        active: 'Solar Network',
        levels: [
          { name: 'Crystal Node', text: 'Links to nearby towers.', range: 12 },
          { name: 'Shared Focus', text: 'Linked towers attack faster.', speed: 0.06 },
          { name: 'Chain Beam', text: 'Beam jumps from one target to another.', pierce: 2 },
          { name: 'Network Surge', text: 'Linked obelisks strengthen each other.', damage: 18 },
          { name: 'Sun Nexus', text: 'Floating crystals. Active: Solar Network.', speed: 0.12, active: 'Solar Network' },
        ],
      },
    },
  },
  scarab: {
    id: 'scarab',
    name: 'Scarab Tamer',
    role: 'Summoner that blocks lanes and pressures fast enemies.',
    cost: 105,
    damage: 10,
    attackRate: 0.55,
    range: 118,
    splash: 0,
    magic: false,
    targetsAir: false,
    blocker: true,
    allowedTiles: ['sand', 'altar', 'ruin', 'platform', 'cracked'],
    strengths: 'Creates units on the path and delays fast enemies.',
    weaknesses: 'No anti-air and vulnerable to resistant area pressure.',
    paths: {
      A: {
        name: 'Guardian Beetles',
        focus: 'Durable summoned beetles and lane blocking.',
        active: 'Titan Emergence',
        levels: [
          { name: 'Sacred Beetle', text: 'Summons small beetle defenders.', summons: 1 },
          { name: 'Hardened Carapace', text: 'Beetles gain armor.', armorBreak: 1 },
          { name: 'Guardian Mandibles', text: 'Beetles damage armored enemies harder.', damage: 10 },
          { name: 'Royal Carapace', text: 'Beetles last longer and slow enemies.', slow: 0.16 },
          { name: 'Golden Scarab Titan', text: 'Massive golden shell. Active: Titan Emergence.', summons: 2, active: 'Titan Emergence' },
        ],
      },
      B: {
        name: 'Swarm Lord',
        focus: 'Many small scarabs, swarm damage, anti-fast pressure.',
        active: 'Scarab Flood',
        levels: [
          { name: 'Burrow Nest', text: 'Scarabs spawn faster.', speed: 0.1 },
          { name: 'Swarm Trail', text: 'Scarabs briefly follow enemies.', range: 14 },
          { name: 'Biting Swarm', text: 'Scarabs apply armor shred.', armorBreak: 2 },
          { name: 'Endless Burrow', text: 'Scarabs spawn from multiple nearby points.', summons: 2 },
          { name: 'Lord of the Swarm', text: 'Glowing trails. Active: Scarab Flood.', damage: 14, active: 'Scarab Flood' },
        ],
      },
    },
  },
  statue: {
    id: 'statue',
    name: 'Guardian Statue',
    role: 'Tank and crowd-control tower that awakens near enemies.',
    cost: 150,
    damage: 26,
    attackRate: 0.42,
    range: 88,
    splash: 48,
    magic: false,
    targetsAir: false,
    blocker: true,
    allowedTiles: ['sand', 'altar', 'platform'],
    strengths: 'Slows, blocks, and controls chokepoints.',
    weaknesses: 'Limited range, expensive, and weak against flying enemies.',
    paths: {
      A: {
        name: 'Living Colossus',
        focus: 'Durability, knockback, physical control.',
        active: 'Colossus Stomp',
        levels: [
          { name: 'Stone Wake', text: 'Activates faster.', speed: 0.08 },
          { name: 'Heavy Slam', text: 'Knocks enemies back slightly.', slow: 0.12 },
          { name: 'Reinforced Stone', text: 'More durability and resistance.', damage: 10 },
          { name: 'Earthquake Step', text: 'Slam creates a shockwave.', splash: 75 },
          { name: 'Living Colossus', text: 'Cracked animated stone. Active: Colossus Stomp.', damage: 18, active: 'Colossus Stomp' },
        ],
      },
      B: {
        name: 'Temple Sentinel',
        focus: 'Curses, petrification, and enemy slowing.',
        active: 'Stone Judgment',
        levels: [
          { name: 'Cursed Gaze', text: 'Slows nearby enemies.', slow: 0.12 },
          { name: 'Sand Prison', text: 'Occasionally traps one enemy.', slow: 0.18 },
          { name: 'Petrifying Aura', text: 'Slow lingers after leaving range.', range: 8 },
          { name: 'Curse Pulse', text: 'Periodic curse wave affects groups.', splash: 84 },
          { name: 'Temple Sentinel', text: 'Glowing runes. Active: Stone Judgment.', slow: 0.2, active: 'Stone Judgment' },
        ],
      },
    },
  },
  catapult: {
    id: 'catapult',
    name: 'Catapult Crew',
    role: 'Siege tower with high burst, area damage, and armor breaking.',
    cost: 165,
    damage: 72,
    attackRate: 0.28,
    range: 170,
    splash: 62,
    magic: false,
    targetsAir: false,
    allowedTiles: ['sand', 'altar', 'platform'],
    strengths: 'High burst, strong area damage, excellent against groups.',
    weaknesses: 'Slow reload, expensive, and can miss fast enemies.',
    paths: {
      A: {
        name: 'Royal Siege Engine',
        focus: 'Boss damage, armor breaking, heavy impact.',
        active: 'Pyramid Breaker',
        levels: [
          { name: 'Larger Stones', text: 'Higher damage.', damage: 24 },
          { name: 'Reinforced Arm', text: 'Longer range.', range: 22 },
          { name: 'Armor-Cracking Impact', text: 'Reduces enemy armor.', armorBreak: 4 },
          { name: 'Tombbreaker Boulder', text: 'Bonus damage to elites and bosses.', damage: 34 },
          { name: 'Royal Siege Engine', text: 'Gold-braced arm. Active: Pyramid Breaker.', damage: 46, active: 'Pyramid Breaker' },
        ],
      },
      B: {
        name: 'Sunfire Catapult',
        focus: 'Fire area damage, damage over time, crowd clearing.',
        active: 'Solar Bombardment',
        levels: [
          { name: 'Fire Jars', text: 'Adds burning effect.', burn: 16 },
          { name: 'Oil Splash', text: 'Leaves burning ground briefly.', splash: 78 },
          { name: 'Shrapnel Jar', text: 'Explosion sends fragments outward.', pierce: 2 },
          { name: 'Solar Oil', text: 'Fire deals bonus damage to undead.', damage: 28 },
          { name: 'Sunfire Catapult', text: 'Flaming jars. Active: Solar Bombardment.', burn: 28, active: 'Solar Bombardment' },
        ],
      },
    },
  },
};

const levelRoutes: Record<string, { ground: Point[][]; air?: Point[] }> = {
  training: {
    ground: [[
      { x: -70, y: 505 }, { x: 110, y: 505 }, { x: 210, y: 390 }, { x: 355, y: 390 },
      { x: 445, y: 245 }, { x: 610, y: 245 }, { x: 720, y: 370 }, { x: 610, y: 505 },
      { x: 770, y: 615 }, { x: 955, y: 615 }, { x: 1095, y: 470 }, { x: 1040, y: 315 },
      { x: 1175, y: 225 }, { x: 1285, y: 225 },
    ]],
    air: [
      { x: -60, y: 135 }, { x: 170, y: 85 }, { x: 405, y: 165 }, { x: 635, y: 95 },
      { x: 855, y: 175 }, { x: 1065, y: 100 }, { x: 1285, y: 190 },
    ],
  },
  firstSeal: {
    ground: [[
      { x: -70, y: 585 }, { x: 120, y: 585 }, { x: 240, y: 455 }, { x: 200, y: 310 },
      { x: 345, y: 210 }, { x: 530, y: 210 }, { x: 660, y: 345 }, { x: 610, y: 505 },
      { x: 750, y: 600 }, { x: 935, y: 600 }, { x: 1075, y: 450 }, { x: 1015, y: 285 },
      { x: 1150, y: 205 }, { x: 1285, y: 205 },
    ]],
  },
  runners: {
    ground: [
      [
        { x: -70, y: 610 }, { x: 150, y: 610 }, { x: 295, y: 505 }, { x: 455, y: 505 },
        { x: 565, y: 620 }, { x: 735, y: 620 }, { x: 875, y: 470 }, { x: 1040, y: 470 },
        { x: 1155, y: 330 }, { x: 1285, y: 330 },
      ],
      [
        { x: -70, y: 210 }, { x: 150, y: 210 }, { x: 290, y: 110 }, { x: 520, y: 110 },
        { x: 660, y: 250 }, { x: 835, y: 250 }, { x: 985, y: 160 }, { x: 1160, y: 245 },
        { x: 1285, y: 330 },
      ],
    ],
  },
  obeliskRoad: {
    ground: [
      [
        { x: -70, y: 315 }, { x: 95, y: 315 }, { x: 210, y: 170 }, { x: 395, y: 170 },
        { x: 520, y: 330 }, { x: 650, y: 330 }, { x: 760, y: 155 }, { x: 940, y: 155 },
        { x: 1080, y: 330 }, { x: 1025, y: 500 }, { x: 1140, y: 610 }, { x: 1285, y: 610 },
      ],
      [
        { x: -70, y: 620 }, { x: 165, y: 620 }, { x: 300, y: 500 }, { x: 470, y: 500 },
        { x: 585, y: 615 }, { x: 755, y: 615 }, { x: 905, y: 470 }, { x: 1080, y: 470 },
        { x: 1200, y: 350 }, { x: 1285, y: 350 },
      ],
    ],
  },
  scarabCrossing: {
    ground: [
      [
        { x: -70, y: 515 }, { x: 125, y: 515 }, { x: 250, y: 390 }, { x: 405, y: 390 },
        { x: 520, y: 545 }, { x: 690, y: 545 }, { x: 820, y: 640 }, { x: 980, y: 640 },
        { x: 1100, y: 500 }, { x: 1040, y: 360 }, { x: 1160, y: 245 }, { x: 1285, y: 245 },
      ],
      [
        { x: -70, y: 165 }, { x: 155, y: 165 }, { x: 300, y: 285 }, { x: 460, y: 285 },
        { x: 590, y: 145 }, { x: 765, y: 145 }, { x: 905, y: 285 }, { x: 1065, y: 285 },
        { x: 1180, y: 385 }, { x: 1285, y: 245 },
      ],
    ],
  },
  shieldedMarch: {
    ground: [
      [
        { x: -70, y: 260 }, { x: 110, y: 260 }, { x: 230, y: 405 }, { x: 365, y: 405 },
        { x: 480, y: 610 }, { x: 660, y: 610 }, { x: 785, y: 405 }, { x: 930, y: 405 },
        { x: 1055, y: 205 }, { x: 1190, y: 205 }, { x: 1285, y: 360 },
      ],
      [
        { x: -70, y: 640 }, { x: 145, y: 640 }, { x: 290, y: 520 }, { x: 450, y: 520 },
        { x: 590, y: 310 }, { x: 735, y: 310 }, { x: 895, y: 535 }, { x: 1060, y: 535 },
        { x: 1195, y: 405 }, { x: 1285, y: 360 },
      ],
    ],
  },
  oasis: {
    ground: [[
      { x: -70, y: 620 }, { x: 105, y: 620 }, { x: 255, y: 500 }, { x: 235, y: 330 },
      { x: 370, y: 185 }, { x: 555, y: 185 }, { x: 690, y: 330 }, { x: 640, y: 505 },
      { x: 805, y: 630 }, { x: 995, y: 630 }, { x: 1140, y: 480 }, { x: 1075, y: 285 },
      { x: 1210, y: 190 }, { x: 1285, y: 190 },
    ]],
    air: [
      { x: -60, y: 135 }, { x: 170, y: 80 }, { x: 360, y: 155 }, { x: 570, y: 70 },
      { x: 760, y: 175 }, { x: 955, y: 85 }, { x: 1125, y: 190 }, { x: 1285, y: 115 },
    ],
  },
  priestProcession: {
    ground: [
      [
        { x: -70, y: 625 }, { x: 155, y: 625 }, { x: 305, y: 500 }, { x: 470, y: 500 },
        { x: 625, y: 310 }, { x: 785, y: 310 }, { x: 935, y: 480 }, { x: 1095, y: 480 },
        { x: 1215, y: 335 }, { x: 1285, y: 335 },
      ],
      [
        { x: -70, y: 220 }, { x: 160, y: 220 }, { x: 300, y: 350 }, { x: 470, y: 350 },
        { x: 610, y: 160 }, { x: 790, y: 160 }, { x: 955, y: 340 }, { x: 1095, y: 340 },
        { x: 1215, y: 525 }, { x: 1285, y: 335 },
      ],
    ],
    air: [
      { x: -60, y: 115 }, { x: 220, y: 170 }, { x: 455, y: 100 }, { x: 680, y: 180 },
      { x: 920, y: 95 }, { x: 1100, y: 175 }, { x: 1285, y: 135 },
    ],
  },
  chariotCharge: {
    ground: [
      [
        { x: -70, y: 185 }, { x: 300, y: 185 }, { x: 430, y: 320 }, { x: 700, y: 320 },
        { x: 845, y: 165 }, { x: 1100, y: 165 }, { x: 1215, y: 330 }, { x: 1285, y: 330 },
      ],
      [
        { x: -70, y: 640 }, { x: 300, y: 640 }, { x: 440, y: 505 }, { x: 700, y: 505 },
        { x: 850, y: 640 }, { x: 1110, y: 640 }, { x: 1220, y: 455 }, { x: 1285, y: 455 },
      ],
    ],
    air: [
      { x: -60, y: 110 }, { x: 210, y: 70 }, { x: 470, y: 150 }, { x: 735, y: 80 },
      { x: 980, y: 170 }, { x: 1285, y: 100 },
    ],
  },
  golemMarch: {
    ground: [[
      { x: -70, y: 470 }, { x: 140, y: 470 }, { x: 275, y: 620 }, { x: 460, y: 620 },
      { x: 590, y: 420 }, { x: 540, y: 230 }, { x: 710, y: 125 }, { x: 910, y: 125 },
      { x: 1050, y: 305 }, { x: 980, y: 500 }, { x: 1130, y: 635 }, { x: 1285, y: 635 },
    ]],
    air: [
      { x: -60, y: 125 }, { x: 185, y: 70 }, { x: 440, y: 165 }, { x: 670, y: 80 },
      { x: 910, y: 175 }, { x: 1110, y: 95 }, { x: 1285, y: 180 },
    ],
  },
  pharaohTomb: {
    ground: [
      [
        { x: -70, y: 245 }, { x: 125, y: 245 }, { x: 260, y: 105 }, { x: 445, y: 105 },
        { x: 585, y: 295 }, { x: 725, y: 295 }, { x: 860, y: 105 }, { x: 1040, y: 105 },
        { x: 1180, y: 285 }, { x: 1115, y: 455 }, { x: 1230, y: 590 }, { x: 1285, y: 590 },
      ],
      [
        { x: -70, y: 640 }, { x: 165, y: 640 }, { x: 320, y: 500 }, { x: 485, y: 500 },
        { x: 640, y: 640 }, { x: 820, y: 640 }, { x: 975, y: 460 }, { x: 1120, y: 460 },
        { x: 1230, y: 310 }, { x: 1285, y: 590 },
      ],
    ],
    air: [
      { x: -60, y: 105 }, { x: 180, y: 65 }, { x: 360, y: 175 }, { x: 555, y: 75 },
      { x: 750, y: 180 }, { x: 950, y: 70 }, { x: 1120, y: 175 }, { x: 1285, y: 95 },
    ],
  },
};

const mapCenter = { x: 640, y: 360 };
const mapExpansion = { x: 1.1, y: 1.22 };

const expandedPoint = (point: Point): Point => ({
  x: Math.round(mapCenter.x + (point.x - mapCenter.x) * mapExpansion.x),
  y: Math.round(mapCenter.y + (point.y - mapCenter.y) * mapExpansion.y),
});

const expandedPaths = (paths: Point[][]): Point[][] =>
  paths.map((path) => path.map(expandedPoint));

const expandedPath = (path?: Point[]): Point[] | undefined =>
  path?.map(expandedPoint);

const tiles = (items: Array<[string, number, number, BuildTileType]>): BuildTile[] =>
  items.map(([id, x, y, type]) => ({ id, ...expandedPoint({ x, y }), type }));

const repeatPlan = (groups: WaveGroup[][], waves: number): WaveGroup[][] => {
  const plan: WaveGroup[][] = [];
  for (let i = 0; i < waves; i += 1) {
    plan.push(groups[i % groups.length].map((group) => ({ ...group, count: group.count + Math.floor(i / groups.length) })));
  }
  return plan;
};

export const worldOneLevels: LevelData[] = [
  {
    id: 'order-of-the-sun-training',
    name: 'Order of the Sun Training',
    purpose: 'Learn placement, waves, upgrades, targeting, Sacred Links, active abilities, and mixed enemy counters.',
    size: 'small',
    waves: 4,
    seal: 18,
    startingGold: 1900,
    unlocks: ['archer', 'priest', 'obelisk', 'catapult'],
    allowedTowers: ['archer', 'priest', 'obelisk', 'catapult'],
    tutorial: true,
    gimmick: 'A guided proving ground where only the required action is available until the lesson is complete.',
    paths: expandedPaths(levelRoutes.training.ground),
    airPath: expandedPath(levelRoutes.training.air),
    buildTiles: tiles([
      ['a', 210, 295, 'platform'],
      ['b', 325, 370, 'altar'],
      ['c', 350, 285, 'sand'],
      ['d', 650, 495, 'sand'],
      ['e', 860, 365, 'platform'],
      ['f', 1020, 235, 'sand'],
    ]),
    previewEnemies: ['desertScarab', 'sandRunner', 'cursedWarrior', 'sunDisc'],
    wavePlan: [
      [{ enemy: 'desertScarab', count: 3 }],
      [{ enemy: 'sandRunner', count: 5 }, { enemy: 'cursedWarrior', count: 2, delay: 3 }],
      [{ enemy: 'sunDisc', count: 2 }, { enemy: 'scarabSwarm', count: 1, delay: 2 }],
      [{ enemy: 'sandPriest', count: 1 }, { enemy: 'cursedWarrior', count: 2 }, { enemy: 'sandRunner', count: 4, delay: 4 }],
    ],
    challenges: ['Complete every lesson.', 'Use the active ability.', 'Hold the Sacred Seal through the final drill.'],
  },
  {
    id: 'road-to-the-first-seal',
    name: 'Road to the First Seal',
    purpose: 'Teach basic placement, waves, and gold economy.',
    size: 'small',
    waves: 8,
    seal: 20,
    startingGold: 245,
    unlocks: ['archer', 'priest'],
    gimmick: 'One main lane, simple build pattern, no flying enemies.',
    paths: expandedPaths(levelRoutes.firstSeal.ground),
    buildTiles: tiles([
      ['a', 180, 275, 'sand'],
      ['b', 330, 385, 'sand'],
      ['c', 500, 315, 'ruin'],
      ['d', 650, 520, 'sand'],
      ['e', 850, 370, 'platform'],
      ['f', 1015, 210, 'sand'],
    ]),
    previewEnemies: ['desertScarab'],
    wavePlan: repeatPlan([
      [{ enemy: 'desertScarab', count: 8 }],
      [{ enemy: 'desertScarab', count: 12 }],
      [{ enemy: 'desertScarab', count: 10 }, { enemy: 'cursedWarrior', count: 1, delay: 5 }],
    ], 8),
    challenges: ['Win without losing seal health.', 'Clear with only Desert Archers.', 'End with 100 gold unspent.'],
  },
  {
    id: 'dunes-of-the-runners',
    name: 'Dunes of the Runners',
    purpose: 'Teach fast enemies and early targeting decisions.',
    size: 'small',
    waves: 10,
    seal: 20,
    startingGold: 285,
    unlocks: ['archer', 'priest', 'scarab'],
    gimmick: 'A shortcut lane pressures weak coverage.',
    paths: expandedPaths(levelRoutes.runners.ground),
    buildTiles: tiles([
      ['a', 175, 300, 'sand'],
      ['b', 305, 585, 'ruin'],
      ['c', 430, 230, 'platform'],
      ['d', 570, 510, 'sand'],
      ['e', 720, 260, 'sand'],
      ['f', 875, 520, 'cracked'],
      ['g', 1030, 355, 'sand'],
    ]),
    previewEnemies: ['desertScarab', 'sandRunner'],
    wavePlan: repeatPlan([
      [{ enemy: 'desertScarab', count: 10 }, { enemy: 'sandRunner', count: 4, lane: 1, delay: 3 }],
      [{ enemy: 'sandRunner', count: 10, lane: 1 }, { enemy: 'desertScarab', count: 8 }],
      [{ enemy: 'cursedWarrior', count: 3 }, { enemy: 'sandRunner', count: 8, lane: 1, delay: 5 }],
    ], 10),
    challenges: ['Use no Guardian Statue.', 'Do not let any Sand Runner reach the final bend.', 'Win with three tower types or fewer.'],
  },
  {
    id: 'broken-obelisk-road',
    name: 'Broken Obelisk Road',
    purpose: 'Introduce Sun Altars and placement bonuses.',
    size: 'medium',
    waves: 12,
    seal: 22,
    startingGold: 330,
    unlocks: ['archer', 'priest', 'obelisk', 'scarab'],
    gimmick: 'Sun Altars amplify sacred towers and support networks.',
    paths: expandedPaths(levelRoutes.obeliskRoad.ground),
    buildTiles: tiles([
      ['a', 160, 285, 'altar'],
      ['b', 300, 410, 'sand'],
      ['c', 455, 230, 'platform'],
      ['d', 565, 540, 'altar'],
      ['e', 705, 240, 'ruin'],
      ['f', 825, 520, 'sand'],
      ['g', 975, 350, 'altar'],
      ['h', 1080, 535, 'cracked'],
    ]),
    previewEnemies: ['desertScarab', 'sandRunner', 'cursedWarrior'],
    wavePlan: repeatPlan([
      [{ enemy: 'desertScarab', count: 14 }, { enemy: 'cursedWarrior', count: 2, lane: 1 }],
      [{ enemy: 'sandRunner', count: 12, lane: 1 }, { enemy: 'desertScarab', count: 10 }],
      [{ enemy: 'cursedWarrior', count: 6 }, { enemy: 'sandPriest', count: 1, delay: 8 }],
    ], 12),
    challenges: ['Place at least one tower on every Sun Altar.', 'Win without losing an altar-adjacent tower.', 'No Level 5 towers.'],
  },
  {
    id: 'scarab-burrow-crossing',
    name: 'Scarab Burrow Crossing',
    purpose: 'Teach swarm management and area damage.',
    size: 'medium',
    waves: 14,
    seal: 22,
    startingGold: 370,
    unlocks: ['archer', 'priest', 'obelisk', 'scarab', 'catapult'],
    gimmick: 'Burrows release split swarms from multiple lanes.',
    paths: expandedPaths(levelRoutes.scarabCrossing.ground),
    buildTiles: tiles([
      ['a', 145, 430, 'ruin'],
      ['b', 275, 245, 'sand'],
      ['c', 405, 520, 'sand'],
      ['d', 535, 265, 'altar'],
      ['e', 685, 520, 'platform'],
      ['f', 810, 260, 'sand'],
      ['g', 940, 545, 'sand'],
      ['h', 1065, 340, 'cracked'],
      ['i', 1120, 210, 'platform'],
    ]),
    previewEnemies: ['scarabSwarm', 'sandRunner', 'cursedWarrior'],
    wavePlan: repeatPlan([
      [{ enemy: 'scarabSwarm', count: 5 }, { enemy: 'desertScarab', count: 16, lane: 1 }],
      [{ enemy: 'scarabSwarm', count: 8, lane: 1 }, { enemy: 'sandRunner', count: 8 }],
      [{ enemy: 'cursedWarrior', count: 5 }, { enemy: 'scarabSwarm', count: 7, lane: 1, delay: 5 }],
    ], 14),
    challenges: ['Use at least one Catapult Crew.', 'Defeat every Scarab Swarm before it reaches the merge.', 'Win with no Sun Altar placement.'],
  },
  {
    id: 'shielded-tomb-march',
    name: 'Shielded Tomb March',
    purpose: 'Teach armored enemies and directional defense.',
    size: 'medium',
    waves: 12,
    seal: 24,
    startingGold: 390,
    unlocks: ['archer', 'priest', 'obelisk', 'scarab', 'statue', 'catapult'],
    gimmick: 'Winding lanes make raised platforms and magic coverage matter.',
    paths: expandedPaths(levelRoutes.shieldedMarch.ground),
    buildTiles: tiles([
      ['a', 125, 315, 'platform'],
      ['b', 250, 590, 'sand'],
      ['c', 370, 250, 'sand'],
      ['d', 520, 545, 'altar'],
      ['e', 645, 280, 'sand'],
      ['f', 765, 540, 'ruin'],
      ['g', 910, 255, 'platform'],
      ['h', 1025, 525, 'sand'],
      ['i', 1125, 355, 'altar'],
    ]),
    previewEnemies: ['cursedWarrior', 'mummifiedGuardian'],
    wavePlan: repeatPlan([
      [{ enemy: 'cursedWarrior', count: 8 }, { enemy: 'desertScarab', count: 12, lane: 1 }],
      [{ enemy: 'mummifiedGuardian', count: 2 }, { enemy: 'cursedWarrior', count: 6, lane: 1, delay: 4 }],
      [{ enemy: 'mummifiedGuardian', count: 3, lane: 1 }, { enemy: 'sandPriest', count: 2, delay: 5 }],
    ], 12),
    challenges: ['Armor-break 20 enemies.', 'Win with at least one Obelisk Engineer on a Sun Altar.', 'Use no Catapult towers.'],
  },
  {
    id: 'oasis-of-sun-discs',
    name: 'Oasis of Sun Discs',
    purpose: 'Introduce flying enemies and targeting choices.',
    size: 'medium',
    waves: 15,
    seal: 24,
    startingGold: 405,
    unlocks: ['archer', 'priest', 'obelisk', 'scarab', 'statue', 'catapult'],
    gimmick: 'Ground path plus aerial route over an oasis shrine.',
    paths: expandedPaths(levelRoutes.oasis.ground),
    airPath: expandedPath(levelRoutes.oasis.air),
    buildTiles: tiles([
      ['a', 150, 285, 'platform'],
      ['b', 285, 475, 'sand'],
      ['c', 420, 220, 'altar'],
      ['d', 550, 520, 'ruin'],
      ['e', 685, 250, 'platform'],
      ['f', 800, 505, 'sand'],
      ['g', 925, 215, 'altar'],
      ['h', 1050, 405, 'sand'],
      ['i', 1135, 260, 'platform'],
    ]),
    previewEnemies: ['sunDisc', 'sandRunner', 'cursedWarrior'],
    wavePlan: repeatPlan([
      [{ enemy: 'sunDisc', count: 5 }, { enemy: 'desertScarab', count: 14 }],
      [{ enemy: 'sunDisc', count: 8 }, { enemy: 'sandRunner', count: 10 }],
      [{ enemy: 'cursedWarrior', count: 8 }, { enemy: 'sunDisc', count: 9, delay: 4 }],
    ], 15),
    challenges: ['No Sun Disc reaches the seal.', 'Win with at least three anti-air towers.', 'Clear without Guardian Statue.'],
  },
  {
    id: 'priest-procession',
    name: 'Priest Procession',
    purpose: 'Teach support enemy priority.',
    size: 'medium',
    waves: 13,
    seal: 24,
    startingGold: 420,
    unlocks: ['archer', 'priest', 'obelisk', 'scarab', 'statue', 'catapult'],
    gimmick: 'Grouped enemies and chokepoints reward healer targeting.',
    paths: expandedPaths(levelRoutes.priestProcession.ground),
    airPath: expandedPath(levelRoutes.priestProcession.air),
    buildTiles: tiles([
      ['a', 130, 585, 'ruin'],
      ['b', 215, 285, 'sand'],
      ['c', 365, 510, 'altar'],
      ['d', 500, 250, 'platform'],
      ['e', 620, 550, 'sand'],
      ['f', 750, 245, 'altar'],
      ['g', 890, 520, 'sand'],
      ['h', 1010, 310, 'platform'],
      ['i', 1135, 520, 'cracked'],
    ]),
    previewEnemies: ['sandPriest', 'mummifiedGuardian', 'sunDisc'],
    wavePlan: repeatPlan([
      [{ enemy: 'sandPriest', count: 2 }, { enemy: 'desertScarab', count: 18 }],
      [{ enemy: 'sandPriest', count: 3, lane: 1 }, { enemy: 'cursedWarrior', count: 8 }],
      [{ enemy: 'mummifiedGuardian', count: 2 }, { enemy: 'sandPriest', count: 3, delay: 5 }, { enemy: 'sunDisc', count: 4, delay: 7 }],
    ], 13),
    challenges: ['Use Target Healers at least once.', 'Defeat all Sand Priests before half path.', 'Win without losing seal health.'],
  },
  {
    id: 'royal-chariot-charge',
    name: 'The Royal Chariot Charge',
    purpose: 'Introduce mini-boss enemy behavior.',
    size: 'medium',
    waves: 16,
    seal: 24,
    startingGold: 455,
    unlocks: ['archer', 'priest', 'obelisk', 'scarab', 'statue', 'catapult'],
    gimmick: 'Long straights and curves test burst defense.',
    paths: expandedPaths(levelRoutes.chariotCharge.ground),
    airPath: expandedPath(levelRoutes.chariotCharge.air),
    buildTiles: tiles([
      ['a', 140, 300, 'platform'],
      ['b', 260, 545, 'sand'],
      ['c', 390, 245, 'altar'],
      ['d', 520, 470, 'sand'],
      ['e', 640, 245, 'platform'],
      ['f', 780, 540, 'sand'],
      ['g', 900, 300, 'altar'],
      ['h', 1030, 535, 'cracked'],
      ['i', 1135, 335, 'sand'],
      ['j', 1160, 175, 'platform'],
    ]),
    previewEnemies: ['royalChariot', 'sandRunner', 'sunDisc'],
    wavePlan: repeatPlan([
      [{ enemy: 'sandRunner', count: 16 }, { enemy: 'cursedWarrior', count: 8, lane: 1 }],
      [{ enemy: 'royalChariot', count: 1 }, { enemy: 'sandRunner', count: 12, lane: 1, delay: 6 }],
      [{ enemy: 'royalChariot', count: 2, lane: 1 }, { enemy: 'sunDisc', count: 8, delay: 5 }],
    ], 16),
    challenges: ['Defeat a Royal Chariot before the final bend.', 'Win with at least one active ability used.', 'No Sand Runner leaks.'],
  },
  {
    id: 'obelisk-golem-march',
    name: 'Obelisk Golem March',
    purpose: 'Test armor breaking and magic damage.',
    size: 'large',
    waves: 12,
    seal: 26,
    startingGold: 500,
    unlocks: ['archer', 'priest', 'obelisk', 'scarab', 'statue', 'catapult'],
    gimmick: 'Limited build space makes Sun Altars decisive.',
    paths: expandedPaths(levelRoutes.golemMarch.ground),
    airPath: expandedPath(levelRoutes.golemMarch.air),
    buildTiles: tiles([
      ['a', 175, 270, 'altar'],
      ['b', 315, 500, 'sand'],
      ['c', 450, 250, 'platform'],
      ['d', 585, 530, 'altar'],
      ['e', 720, 280, 'sand'],
      ['f', 850, 525, 'ruin'],
      ['g', 980, 260, 'altar'],
      ['h', 1105, 405, 'platform'],
    ]),
    previewEnemies: ['obeliskGolem', 'mummifiedGuardian', 'sandPriest'],
    wavePlan: repeatPlan([
      [{ enemy: 'mummifiedGuardian', count: 2 }, { enemy: 'sandPriest', count: 1, delay: 2 }],
      [{ enemy: 'obeliskGolem', count: 1 }, { enemy: 'cursedWarrior', count: 7, delay: 2 }],
      [{ enemy: 'obeliskGolem', count: 1 }, { enemy: 'sunDisc', count: 6, delay: 2 }, { enemy: 'sandPriest', count: 1, delay: 3 }],
    ], 12),
    challenges: ['Win with at least two magic towers.', 'Armor-break an Obelisk Golem.', 'No cracked-ground placement.'],
  },
  {
    id: 'tomb-of-the-forgotten-pharaoh',
    name: 'Tomb of the Forgotten Pharaoh',
    purpose: 'World 1 finale and full-system test.',
    size: 'large',
    waves: 20,
    seal: 30,
    startingGold: 620,
    unlocks: ['archer', 'priest', 'obelisk', 'scarab', 'statue', 'catapult'],
    gimmick: 'Multiple lanes, Sun Altars, flying route, boss arena path, and broken obelisks.',
    paths: expandedPaths(levelRoutes.pharaohTomb.ground),
    airPath: expandedPath(levelRoutes.pharaohTomb.air),
    buildTiles: tiles([
      ['a', 110, 285, 'platform'],
      ['b', 210, 565, 'ruin'],
      ['c', 315, 255, 'altar'],
      ['d', 430, 525, 'sand'],
      ['e', 545, 250, 'platform'],
      ['f', 660, 545, 'altar'],
      ['g', 775, 255, 'sand'],
      ['h', 890, 525, 'ruin'],
      ['i', 1005, 285, 'altar'],
      ['j', 1095, 500, 'cracked'],
      ['k', 1160, 190, 'platform'],
    ]),
    previewEnemies: ['forgottenPharaoh', 'royalChariot', 'obeliskGolem', 'sunDisc'],
    wavePlan: [
      [{ enemy: 'desertScarab', count: 14 }, { enemy: 'sandRunner', count: 6, lane: 1 }],
      [{ enemy: 'cursedWarrior', count: 8 }, { enemy: 'scarabSwarm', count: 4, lane: 1 }],
      [{ enemy: 'sunDisc', count: 6 }, { enemy: 'sandPriest', count: 1, delay: 3 }],
      [{ enemy: 'mummifiedGuardian', count: 2 }, { enemy: 'cursedWarrior', count: 8, lane: 1 }],
      [{ enemy: 'royalChariot', count: 1 }, { enemy: 'sandRunner', count: 10, lane: 1, delay: 2 }],
      [{ enemy: 'obeliskGolem', count: 1 }, { enemy: 'sunDisc', count: 7, delay: 2 }],
      [{ enemy: 'sandPriest', count: 2 }, { enemy: 'scarabSwarm', count: 7, lane: 1 }],
      [{ enemy: 'royalChariot', count: 1 }, { enemy: 'mummifiedGuardian', count: 2, lane: 1 }],
      [{ enemy: 'obeliskGolem', count: 1 }, { enemy: 'sunDisc', count: 8 }, { enemy: 'sandPriest', count: 2, delay: 3 }],
      [{ enemy: 'forgottenPharaoh', count: 1 }, { enemy: 'desertScarab', count: 12, delay: 2 }],
      [{ enemy: 'cursedWarrior', count: 10, lane: 1 }, { enemy: 'sandPriest', count: 2, delay: 2 }],
      [{ enemy: 'obeliskGolem', count: 1 }, { enemy: 'sunDisc', count: 8, delay: 2 }],
      [{ enemy: 'royalChariot', count: 2, lane: 1 }],
      [{ enemy: 'forgottenPharaoh', count: 1 }, { enemy: 'scarabSwarm', count: 8, lane: 1, delay: 2 }],
      [{ enemy: 'sandPriest', count: 3 }, { enemy: 'mummifiedGuardian', count: 2, lane: 1 }],
      [{ enemy: 'obeliskGolem', count: 2 }],
      [{ enemy: 'royalChariot', count: 2, lane: 1 }, { enemy: 'sunDisc', count: 8, delay: 2 }],
      [{ enemy: 'forgottenPharaoh', count: 1 }, { enemy: 'sandPriest', count: 3, delay: 2 }],
      [{ enemy: 'sunDisc', count: 12 }, { enemy: 'scarabSwarm', count: 8, lane: 1 }],
      [{ enemy: 'forgottenPharaoh', count: 1 }, { enemy: 'obeliskGolem', count: 1, lane: 1, delay: 3 }, { enemy: 'sandPriest', count: 2, delay: 4 }],
    ],
    challenges: ['Defeat the Pharaoh before the final bend.', 'Use all six tower types.', 'Win without the Sacred Seal falling below 15.'],
  },
];

export const bossPhases = [
  {
    name: 'Royal March',
    threshold: 0.66,
    text: 'The Pharaoh summons Desert Scarabs and Cursed Warriors while marching toward the seal.',
  },
  {
    name: 'Sandstorm Curse',
    threshold: 0.33,
    text: 'A sandstorm dims the map, Sand Priests arrive, and cursed zones slow tower speed.',
  },
  {
    name: 'Golden Undeath',
    threshold: 0,
    text: 'Golden curse armor, elite summons, broken obelisks, and shielded burst windows.',
  },
];

export const buildTileRules: Record<BuildTileType, { name: string; text: string; color: number }> = {
  sand: {
    name: 'Sand Foundation',
    text: 'Standard build tile with no special bonus.',
    color: palette.sand,
  },
  altar: {
    name: 'Sun Altar',
    text: 'Sacred platform: stronger beams, wider blessings, tougher guardians, solar arrows.',
    color: palette.sunHot,
  },
  ruin: {
    name: 'Ruined Foundation',
    text: 'Damaged spot for light and support towers only.',
    color: 0x8b8065,
  },
  platform: {
    name: 'Ancient Platform',
    text: '+10% range and better anti-air line of sight.',
    color: 0x9f9272,
  },
  cracked: {
    name: 'Cracked Ground',
    text: 'Risky unstable tile. Heavy towers cannot be placed here.',
    color: 0x7d573d,
  },
};
