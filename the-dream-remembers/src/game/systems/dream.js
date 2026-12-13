import Phaser from 'phaser';

export const DREAM_ACTIONS = {
  pull: { label: 'PULL', color: 0x63c9ea, cost: 9, instability: 9 },
  push: { label: 'PUSH', color: 0xe76572, cost: 9, instability: 9 },
  reveal: { label: 'REVEAL', color: 0xf4f2ec, cost: 7, instability: 7 },
  gravity: { label: 'TILT', color: 0x9d6dde, cost: 14, instability: 15 },
  stitch: { label: 'STITCH', color: 0xe8c66f, cost: 15, instability: 13 },
  echo: { label: 'ECHO', color: 0x9edfd0, cost: 18, instability: 16 },
  perspective: { label: 'REFLECT', color: 0xb7c8e8, cost: 12, instability: 11 },
  cut: { label: 'CUT', color: 0xe29d63, cost: 8, instability: 10 },
  paint: { label: 'PAINT', color: 0x78b8c8, cost: 10, instability: 8 },
  calm: { label: 'CALM', color: 0x8fd6ae, cost: 6, instability: -20 },
};

export function migrateDreamState(state) {
  const next = state || {};
  next.version = 2;
  next.lucid = next.lucid ?? 100;
  next.fragments = next.fragments || [];
  next.instability = Array.isArray(next.instability)
    ? [...next.instability, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, 8)
    : Array(8).fill(0);
  next.habits = {
    dash: 0,
    wall: 0,
    lucid: 0,
    grapple: 0,
    ...(next.habits || {}),
  };
  next.memoryChoices = next.memoryChoices || {};
  next.completedLevels = next.completedLevels || [];
  next.activeLevelId = next.activeLevelId || null;
  next.levelProgress = next.levelProgress || {};
  next.memoryPetals = next.memoryPetals || [];
  next.worldOneComplete = Boolean(next.worldOneComplete || next.completedLevels.includes('meadow-05'));
  next.location = next.location || 'hub';
  next.hubSpawn = next.hubSpawn || { x: 170, y: 580 };
  next.checkpoint = next.checkpoint || { x: 80, y: 530 };
  next.meadowDeaths = next.meadowDeaths || 0;
  next.meadowFlowersRevealed = Boolean(next.meadowFlowersRevealed);
  next.meadowMoonPulled = Boolean(next.meadowMoonPulled);
  next.meadowMonsterDefeated = Boolean(next.meadowMonsterDefeated);
  next.meadowMemoryFound = Boolean(next.meadowMemoryFound || next.fragments.includes('meadow'));
  if (next.tutorial && !next.tutorialProgress) {
    next.tutorialProgress = {
      moved: false,
      jumped: false,
      dashed: false,
      perceived: false,
      manipulated: false,
      complete: false,
    };
  }
  delete next.abilities;
  delete next.corruption;
  return next;
}

export function spendLucidity(state, action, realmIndex) {
  const rule = DREAM_ACTIONS[action];
  if (!rule) return false;
  const resistance = 1 + Math.min(0.5, (state.habits.lucid || 0) / 180);
  const cost = Math.ceil(rule.cost * resistance);
  if (state.lucid < cost) return false;
  state.lucid = Phaser.Math.Clamp(state.lucid - cost, 0, 100);
  state.instability[realmIndex] = Phaser.Math.Clamp(
    state.instability[realmIndex] + rule.instability,
    0,
    100,
  );
  return true;
}

export function dominantHabit(habits) {
  return Object.entries(habits).sort((a, b) => b[1] - a[1])[0]?.[0] || 'lucid';
}

export function recordHabit(state, habit, amount = 1) {
  state.habits[habit] = (state.habits[habit] || 0) + amount;
}
