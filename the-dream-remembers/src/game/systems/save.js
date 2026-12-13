import { migrateDreamState } from './dream.js';

const PREFIX = 'dreamscapeSave';
export const SAVE_SLOTS = [1, 2, 3];
const safeRead = (key) => {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
};

const safeWrite = (key, data) => {
  try { localStorage.setItem(key, JSON.stringify(data)); return data; } catch { return null; }
};

export function createGameState(tutorial = true) {
  return {
    version: 2,
    savedAt: Date.now(),
    tutorial,
    tutorialProgress: tutorial ? {
      moved: false,
      jumped: false,
      dashed: false,
      perceived: false,
      manipulated: false,
      complete: false,
    } : null,
    checkpoint: { x: 80, y: 530 },
    location: 'hub',
    hubSpawn: { x: 170, y: 580 },
    realmIndex: 0,
    health: 100,
    lucid: 100,
    fragments: [],
    instability: Array(8).fill(0),
    habits: { dash: 0, wall: 0, lucid: 0, grapple: 0 },
    memoryChoices: {},
    completedLevels: [],
    activeLevelId: null,
    levelProgress: {},
    memoryPetals: [],
    worldOneComplete: false,
    meadowFlowersRevealed: false,
    meadowMoonPulled: false,
    meadowMonsterDefeated: false,
    meadowMemoryFound: false,
    meadowDeaths: 0,
  };
}

export function saveAuto(state) {
  return safeWrite(`${PREFIX}:auto`, { ...state, savedAt: Date.now() });
}

export function saveSlot(slot, state) {
  return safeWrite(`${PREFIX}:${slot}`, { ...state, savedAt: Date.now() });
}

export function loadAuto() {
  const state = safeRead(`${PREFIX}:auto`);
  return state ? migrateDreamState(state) : null;
}
export function loadSlot(slot) {
  const state = safeRead(`${PREFIX}:${slot}`);
  return state ? migrateDreamState(state) : null;
}
export function deleteSave(slot) { localStorage.removeItem(`${PREFIX}:${slot}`); }
export function deleteAuto() { localStorage.removeItem(`${PREFIX}:auto`); }

export function saveInfo(state, slot = 'auto') {
  if (!state) return null;
  return {
    slot,
    realm: state.realmIndex ?? 0,
    health: Math.round(state.health ?? 100),
    instability: Math.round(state.instability?.[state.realmIndex ?? 0] ?? 0),
    fragments: state.fragments?.length ?? 0,
    savedAt: state.savedAt ?? 0,
  };
}
