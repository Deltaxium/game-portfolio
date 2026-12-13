export const palette = {
  void: 0x05040a,
  panel: 0x111021,
  panelLight: 0x211d38,
  ink: 0x080711,
  pale: 0xe8e0f4,
  muted: 0xa99dbd,
  lucid: 0x8de7f2,
  violet: 0xa071cf,
  rose: 0xd65c82,
  gold: 0xe6c98c,
};

export const titleStyle = (size = 34, color = '#eee7fa') => ({
  fontFamily: 'Georgia, "Times New Roman", serif',
  fontSize: `${size}px`,
  fontStyle: 'bold',
  color,
  letterSpacing: 2,
});

export const textStyle = (size = 13, color = '#c9bfd9') => ({
  fontFamily: '"Trebuchet MS", Arial, sans-serif',
  fontSize: `${size}px`,
  color,
  letterSpacing: 0.5,
  lineSpacing: 5,
});

export const labelStyle = (size = 11, color = '#e9e2f4') => ({
  fontFamily: '"Trebuchet MS", Arial, sans-serif',
  fontSize: `${size}px`,
  fontStyle: 'bold',
  color,
  letterSpacing: 1.4,
});

export function panel(scene, x, y, width, height, alpha = 0.96, depth = 100) {
  scene.add.rectangle(x + 8, y + 10, width, height, palette.void, 0.5).setOrigin(0).setDepth(depth);
  const bg = scene.add.rectangle(x, y, width, height, palette.panel, alpha).setOrigin(0).setDepth(depth + 1);
  bg.setStrokeStyle(1, palette.pale, 0.3);
  scene.add.rectangle(x + 12, y + 12, width - 24, height - 24, 0, 0)
    .setOrigin(0).setStrokeStyle(1, palette.violet, 0.18).setDepth(depth + 2);
  return bg;
}

export function button(scene, x, y, width, label, onClick, options = {}) {
  const { enabled = true, primary = false, key = '', depth = 110 } = options;
  const base = primary ? palette.violet : palette.panelLight;
  const bg = scene.add.rectangle(x, y, width, 42, enabled ? base : palette.ink, enabled ? 0.94 : 0.72)
    .setOrigin(0).setDepth(depth).setStrokeStyle(1, enabled ? palette.pale : palette.muted, enabled ? 0.4 : 0.16);
  const text = scene.add.text(x + 16, y + 13, label.toUpperCase(), labelStyle(11, enabled ? '#eee7fa' : '#70677f')).setDepth(depth + 1);
  const shortcut = key
    ? scene.add.text(x + width - 18, y + 13, `(${key})`, labelStyle(10, enabled ? '#aeeaf1' : '#625b70')).setOrigin(1, 0).setDepth(depth + 1)
    : null;
  if (enabled) {
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerover', () => bg.setFillStyle(palette.lucid, 0.72));
    bg.on('pointerout', () => bg.setFillStyle(base, 0.94));
    bg.on('pointerdown', () => {
      scene.playTone(420, 0.05);
      onClick();
    });
  }
  return [bg, text, shortcut].filter(Boolean);
}
