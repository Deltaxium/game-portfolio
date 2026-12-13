const KEY = 'dreamscapeAudioSettings';
const defaults = { music: 0.65, sfx: 0.8 };

export function getSettings() {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { ...defaults };
  }
}

export function saveSettings(settings) {
  const next = {
    music: Phaser.Math.Clamp(settings.music, 0, 1),
    sfx: Phaser.Math.Clamp(settings.sfx, 0, 1),
  };
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

import Phaser from 'phaser';
