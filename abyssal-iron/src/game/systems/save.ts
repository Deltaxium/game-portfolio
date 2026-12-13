import type { GameState } from './state';

const AUTO_KEY = 'abyssal-iron:auto';
const SLOT_PREFIX = 'abyssal-iron:slot:';
const VERSION = 1;

export type SaveSlot = 'auto' | 1 | 2 | 3;

export type SaveInfo = {
  slot: SaveSlot;
  savedAt: number;
  version: number;
  summary: string;
  state: GameState;
};

function storage(): Storage | undefined {
  return typeof window === 'undefined' ? undefined : window.localStorage;
}

function keyForSlot(slot: SaveSlot): string {
  return slot === 'auto' ? AUTO_KEY : `${SLOT_PREFIX}${slot}`;
}

export function saveRun(state: GameState, slot: SaveSlot = 'auto'): SaveInfo | undefined {
  const target = storage();
  if (!target) return undefined;
  const info: SaveInfo = {
    slot,
    savedAt: Date.now(),
    version: VERSION,
    summary: `${state.biome.name} ${state.tier}-${state.floor} | Depth ${state.depth} | ${state.relics.length} relics`,
    state,
  };
  target.setItem(keyForSlot(slot), JSON.stringify(info));
  return info;
}

export function getSaveInfo(slot: SaveSlot): SaveInfo | undefined {
  const target = storage();
  if (!target) return undefined;
  const raw = target.getItem(keyForSlot(slot));
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as SaveInfo;
  } catch {
    return undefined;
  }
}

export function getAllSaveInfos(): SaveInfo[] {
  return (['auto', 1, 2, 3] as SaveSlot[])
    .map((slot) => getSaveInfo(slot))
    .filter((info): info is SaveInfo => Boolean(info));
}

export function hasAnySave(): boolean {
  return getAllSaveInfos().length > 0;
}

export function loadRun(slot: SaveSlot): GameState | undefined {
  return getSaveInfo(slot)?.state;
}

export function deleteSave(slot: SaveSlot): void {
  storage()?.removeItem(keyForSlot(slot));
}

export function formatSaveAge(savedAt: number): string {
  const seconds = Math.max(0, Math.round((Date.now() - savedAt) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  return `${hours}h ago`;
}
