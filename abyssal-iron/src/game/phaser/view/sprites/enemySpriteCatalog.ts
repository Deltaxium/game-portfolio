import type { BiomeId, EnemyDefinition, EnemyRole } from '../../../config/designData';

export type EnemySpriteArchetype =
  | 'eel'
  | 'swarm'
  | 'crab'
  | 'ray'
  | 'shark'
  | 'serpent'
  | 'specter'
  | 'coral'
  | 'machine'
  | 'parasite'
  | 'leviathan';

export type EnemySpriteSpec = {
  id: string;
  sheetKey: string;
  frameSize: 32 | 48 | 64 | 96;
  archetype: EnemySpriteArchetype;
  palette: {
    body: number;
    shadow: number;
    glow: number;
    accent: number;
  };
  silhouette: string;
  motion: string;
};

const archetypeByRole: Record<EnemyRole, EnemySpriteArchetype> = {
  ambusher: 'eel',
  controller: 'ray',
  distorter: 'specter',
  drainer: 'parasite',
  hunter: 'shark',
  machine: 'machine',
  parasite: 'parasite',
  swarm: 'swarm',
  tank: 'crab',
};

const biomeAccent: Record<BiomeId | 'global', number> = {
  global: 0x8df5ff,
  'sunlit-shallows': 0xf3cf68,
  'kelp-graveyards': 0x8ff5b2,
  'thermal-scar': 0xff9348,
  'blackwater-abyss': 0x45d6ff,
  'coral-catacombs': 0xff8fa3,
  'frozen-deep': 0xc9f7ff,
  'machine-grave': 0x9cff5d,
  'flesh-reef': 0xff658d,
  'pressure-veil': 0xb889ff,
  'hollow-trench': 0xff2d35,
};

const bespokeArchetypes: Record<string, EnemySpriteArchetype> = {
  'angler-stalker': 'eel',
  'hull-leech-swarm': 'swarm',
  'pressure-eel': 'eel',
  'coral-mimic': 'coral',
  'blind-leviathan-spawn': 'leviathan',
  'needlefish-pack': 'swarm',
  'sunflare-manta': 'ray',
  'widow-kelp-hydra': 'serpent',
  'green-widow': 'leviathan',
  'ash-serpent': 'serpent',
  'cinder-revenant': 'specter',
  'blackwater-feeder': 'leviathan',
  'null-seraph': 'specter',
  'white-leviathan-spawn': 'leviathan',
  'foundry-angel': 'machine',
  'paradox-serpent': 'serpent',
  'unseen-shape': 'leviathan',
};

export function enemySpriteSpec(definition: EnemyDefinition): EnemySpriteSpec {
  const biome = definition.biome as BiomeId | 'global';
  const archetype = bespokeArchetypes[definition.id] ?? archetypeByRole[definition.role];
  const frameSize = definition.tier === 'tier5' ? 64 : definition.tier === 'tier3' ? 48 : definition.role === 'swarm' ? 32 : 48;
  return {
    id: definition.id,
    sheetKey: `enemy:${definition.biome}:${archetype}`,
    frameSize,
    archetype,
    palette: {
      body: definition.color,
      shadow: biome === 'global' ? 0x06131a : definition.color,
      glow: definition.glow,
      accent: biomeAccent[biome] ?? biomeAccent.global,
    },
    silhouette: silhouetteFor(archetype, definition.role),
    motion: motionFor(archetype, definition.role),
  };
}

function silhouetteFor(archetype: EnemySpriteArchetype, role: EnemyRole): string {
  if (archetype === 'swarm') return 'clustered bodies with shifting negative space';
  if (archetype === 'crab') return 'wide armored shell with readable claws';
  if (archetype === 'ray') return 'broad wings, small head, long trailing fins';
  if (archetype === 'specter') return 'broken translucent body with offset afterimage outline';
  if (archetype === 'machine') return 'hard angular hull, weapon nose, exposed glowing core';
  if (archetype === 'parasite') return 'soft lamprey body, circular mouth, tendrils';
  if (archetype === 'leviathan') return 'dominant head, heavy trailing body, oversized jaws';
  if (archetype === 'coral') return 'reef silhouette that opens into a hidden maw';
  if (archetype === 'serpent') return 'segmented spine with bending tail';
  return role === 'hunter' ? 'spearhead predator with forked tail' : 'narrow eel body with clear head and tail';
}

function motionFor(archetype: EnemySpriteArchetype, role: EnemyRole): string {
  if (archetype === 'swarm') return 'chaotic twitching cluster with readable group direction';
  if (archetype === 'crab') return 'heavy side-weighted stomps and claw anticipation';
  if (archetype === 'ray') return 'gliding wing pulses and wide turning arcs';
  if (archetype === 'specter') return 'flickering visibility and delayed echo trails';
  if (archetype === 'machine') return 'stuttering thrust, recoil ticks, warning-light pulses';
  if (archetype === 'parasite') return 'writhing tendrils and attach-lunge stretch';
  if (archetype === 'leviathan') return 'slow stalking drift with violent jaw-led lunge';
  if (archetype === 'coral') return 'still camouflage idle with explosive maw reveal';
  if (archetype === 'serpent') return 'sine-wave spine bend and elongated charge';
  return role === 'ambusher' ? 'quiet drift into sudden burst lunge' : 'directional swim bend with tail follow-through';
}
