import desertScarabSvg from './enemies/desert-scarab.svg?raw';
import sandRunnerSvg from './enemies/sand-runner.svg?raw';
import cursedWarriorSvg from './enemies/cursed-warrior.svg?raw';
import mummifiedGuardianSvg from './enemies/mummified-guardian.svg?raw';
import scarabSwarmSvg from './enemies/scarab-swarm.svg?raw';
import sandPriestSvg from './enemies/sand-priest.svg?raw';
import obeliskGolemSvg from './enemies/obelisk-golem.svg?raw';
import sunDiscSvg from './enemies/sun-disc.svg?raw';
import royalChariotSvg from './enemies/royal-chariot.svg?raw';
import forgottenPharaohSvg from './enemies/forgotten-pharaoh.svg?raw';
import desertArcherSvg from './towers/desert-archer.svg?raw';
import sunPriestSvg from './towers/sun-priest.svg?raw';
import obeliskEngineerSvg from './towers/obelisk-engineer.svg?raw';
import scarabTamerSvg from './towers/scarab-tamer.svg?raw';
import guardianStatueSvg from './towers/guardian-statue.svg?raw';
import catapultCrewSvg from './towers/catapult-crew.svg?raw';
import raStatueSvg from './environment/ra-statue.svg?raw';
import brokenObeliskSvg from './environment/broken-obelisk.svg?raw';
import buriedPyramidSvg from './environment/buried-pyramid.svg?raw';
import palmGroveSvg from './environment/palm-grove.svg?raw';
import scarabBurrowSvg from './environment/scarab-burrow.svg?raw';
import sealedGateSvg from './environment/sealed-gate.svg?raw';
import raisedTerraceSvg from './environment/raised-terrace.svg?raw';
import glyphFloorSvg from './environment/glyph-floor.svg?raw';
import sphinxHeadSvg from './environment/sphinx-head.svg?raw';
import chariotRutsSvg from './environment/chariot-ruts.svg?raw';
import sandFloorTileSvg from './environment/sand-floor-tile.svg?raw';
import templeFloorTileSvg from './environment/temple-floor-tile.svg?raw';
import mountainRangeSvg from './environment/mountain-range.svg?raw';
import templeFacadeSvg from './environment/temple-facade.svg?raw';
import smallTempleSvg from './environment/small-temple.svg?raw';
import type { EnemyId, TowerId } from '../../config/gameData';

export const enemySpriteKeys: Record<EnemyId, string> = {
  desertScarab: 'enemy-desert-scarab',
  sandRunner: 'enemy-sand-runner',
  cursedWarrior: 'enemy-cursed-warrior',
  mummifiedGuardian: 'enemy-mummified-guardian',
  scarabSwarm: 'enemy-scarab-swarm',
  sandPriest: 'enemy-sand-priest',
  obeliskGolem: 'enemy-obelisk-golem',
  sunDisc: 'enemy-sun-disc',
  royalChariot: 'enemy-royal-chariot',
  forgottenPharaoh: 'enemy-forgotten-pharaoh',
};

export const towerSpriteKeys: Record<TowerId, string> = {
  archer: 'tower-desert-archer',
  priest: 'tower-sun-priest',
  obelisk: 'tower-obelisk-engineer',
  scarab: 'tower-scarab-tamer',
  statue: 'tower-guardian-statue',
  catapult: 'tower-catapult-crew',
};

export const environmentSpriteKeys = {
  raStatue: 'env-ra-statue',
  brokenObelisk: 'env-broken-obelisk',
  buriedPyramid: 'env-buried-pyramid',
  palmGrove: 'env-palm-grove',
  scarabBurrow: 'env-scarab-burrow',
  sealedGate: 'env-sealed-gate',
  raisedTerrace: 'env-raised-terrace',
  glyphFloor: 'env-glyph-floor',
  sphinxHead: 'env-sphinx-head',
  chariotRuts: 'env-chariot-ruts',
  sandFloorTile: 'env-sand-floor-tile',
  templeFloorTile: 'env-temple-floor-tile',
  mountainRange: 'env-mountain-range',
  templeFacade: 'env-temple-facade',
  smallTemple: 'env-small-temple',
} as const;

const svgUrl = (svg: string): string => `data:image/svg+xml;base64,${btoa(svg)}`;

export const spriteManifest = [
  { key: enemySpriteKeys.desertScarab, url: svgUrl(desertScarabSvg) },
  { key: enemySpriteKeys.sandRunner, url: svgUrl(sandRunnerSvg) },
  { key: enemySpriteKeys.cursedWarrior, url: svgUrl(cursedWarriorSvg) },
  { key: enemySpriteKeys.mummifiedGuardian, url: svgUrl(mummifiedGuardianSvg) },
  { key: enemySpriteKeys.scarabSwarm, url: svgUrl(scarabSwarmSvg) },
  { key: enemySpriteKeys.sandPriest, url: svgUrl(sandPriestSvg) },
  { key: enemySpriteKeys.obeliskGolem, url: svgUrl(obeliskGolemSvg) },
  { key: enemySpriteKeys.sunDisc, url: svgUrl(sunDiscSvg) },
  { key: enemySpriteKeys.royalChariot, url: svgUrl(royalChariotSvg) },
  { key: enemySpriteKeys.forgottenPharaoh, url: svgUrl(forgottenPharaohSvg) },
  { key: towerSpriteKeys.archer, url: svgUrl(desertArcherSvg) },
  { key: towerSpriteKeys.priest, url: svgUrl(sunPriestSvg) },
  { key: towerSpriteKeys.obelisk, url: svgUrl(obeliskEngineerSvg) },
  { key: towerSpriteKeys.scarab, url: svgUrl(scarabTamerSvg) },
  { key: towerSpriteKeys.statue, url: svgUrl(guardianStatueSvg) },
  { key: towerSpriteKeys.catapult, url: svgUrl(catapultCrewSvg) },
  { key: environmentSpriteKeys.raStatue, url: svgUrl(raStatueSvg) },
  { key: environmentSpriteKeys.brokenObelisk, url: svgUrl(brokenObeliskSvg) },
  { key: environmentSpriteKeys.buriedPyramid, url: svgUrl(buriedPyramidSvg) },
  { key: environmentSpriteKeys.palmGrove, url: svgUrl(palmGroveSvg) },
  { key: environmentSpriteKeys.scarabBurrow, url: svgUrl(scarabBurrowSvg) },
  { key: environmentSpriteKeys.sealedGate, url: svgUrl(sealedGateSvg) },
  { key: environmentSpriteKeys.raisedTerrace, url: svgUrl(raisedTerraceSvg) },
  { key: environmentSpriteKeys.glyphFloor, url: svgUrl(glyphFloorSvg) },
  { key: environmentSpriteKeys.sphinxHead, url: svgUrl(sphinxHeadSvg) },
  { key: environmentSpriteKeys.chariotRuts, url: svgUrl(chariotRutsSvg) },
  { key: environmentSpriteKeys.sandFloorTile, url: svgUrl(sandFloorTileSvg) },
  { key: environmentSpriteKeys.templeFloorTile, url: svgUrl(templeFloorTileSvg) },
  { key: environmentSpriteKeys.mountainRange, url: svgUrl(mountainRangeSvg) },
  { key: environmentSpriteKeys.templeFacade, url: svgUrl(templeFacadeSvg) },
  { key: environmentSpriteKeys.smallTemple, url: svgUrl(smallTempleSvg) },
];
