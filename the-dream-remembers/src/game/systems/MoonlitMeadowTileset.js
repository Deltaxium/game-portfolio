import Phaser from 'phaser';

const DEPTHS = {
  bgSky: -30,
  bgStars: -26,
  bgMoon: -24,
  bgHills: -20,
  bgMist: -14,
  gameplayTerrain: 1,
  hiddenPlatforms: 1.7,
  hazards: 2.8,
  interactables: 5.6,
  foregroundDecor: 24,
  uiLabels: 70,
};

function createLayer(scene, name, depth, scrollFactor = 1) {
  const layer = scene.add.container(0, 0).setDepth(depth).setName(name);
  layer.setScrollFactor(scrollFactor);
  return layer;
}

function addMotion(scene, target, {
  motion = 'sway', phase = 0, amount = 1, track = true,
} = {}) {
  target.baseX = target.x;
  target.baseY = target.y;
  target.baseScaleX = target.scaleX || 1;
  target.baseScaleY = target.scaleY || 1;
  target.motion = motion;
  target.motionPhase = phase;
  target.motionAmount = amount;
  if (track && scene.environmentSprites) scene.environmentSprites.push(target);
  return target;
}

function addGlowFlower(scene, parent, x, y, scale = 1, color = 0xf6d0ff) {
  const glow = scene.add.circle(x, y, 10 * scale, color, 0.12);
  glow.baseAlpha = 0.12;
  const petals = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = i * Math.PI / 3;
    const petal = scene.add.ellipse(
      x + Math.cos(angle) * 8 * scale,
      y + Math.sin(angle) * 4 * scale,
      10 * scale,
      5 * scale,
      color,
      0.72,
    ).setRotation(angle);
    petal.baseAlpha = 0.72;
    petals.push(petal);
  }
  const core = scene.add.circle(x, y, 3 * scale, 0xeef8cf, 0.9);
  core.baseAlpha = 0.9;
  parent.add([glow, ...petals, core]);
  return [glow, ...petals, core];
}

export function createParallaxBackground(scene, { worldWidth = 1280 } = {}) {
  const bgSky = createLayer(scene, 'bgSky', DEPTHS.bgSky, 0);
  const bgStars = createLayer(scene, 'bgStars', DEPTHS.bgStars, 0.35);
  const bgMoon = createLayer(scene, 'bgMoon', DEPTHS.bgMoon, 0.48);
  const bgHills = createLayer(scene, 'bgHills', DEPTHS.bgHills, 0.7);
  const bgMist = createLayer(scene, 'bgMist', DEPTHS.bgMist, 0.88);
  const foregroundDecor = createLayer(scene, 'foregroundDecor', DEPTHS.foregroundDecor, 1.08);
  const uiLabels = createLayer(scene, 'uiLabels', DEPTHS.uiLabels, 0);

  bgSky.add([
    scene.add.rectangle(worldWidth / 2, 360, worldWidth, 720, 0x101a31, 1),
    scene.add.rectangle(worldWidth / 2, 150, worldWidth, 300, 0x060a1d, 0.55),
    scene.add.rectangle(worldWidth / 2, 520, worldWidth, 400, 0x243a58, 0.36),
  ]);

  const starCount = Math.max(130, Math.floor(worldWidth / 42));
  for (let i = 0; i < starCount; i += 1) {
    bgStars.add(scene.add.circle(
      Phaser.Math.Between(20, Math.max(40, worldWidth - 20)),
      Phaser.Math.Between(30, 420),
      Phaser.Math.FloatBetween(0.6, 1.9),
      i % 4 === 0 ? 0xf1f3ff : 0xaed7ef,
      Phaser.Math.FloatBetween(0.12, 0.54),
    ));
  }

  const moon = scene.add.circle(1130, 160, 112, 0xdce9f7, 0.55);
  const moonGlow = scene.add.circle(1130, 160, 165, 0xb9d8ff, 0.08);
  const moonShadowA = scene.add.circle(1096, 168, 28, 0x8aa5b6, 0.12);
  const moonShadowB = scene.add.circle(1174, 205, 22, 0x8aa5b6, 0.1);
  const moonCloud = scene.add.ellipse(1162, 188, 260, 22, 0x9eb5d7, 0.1);
  bgMoon.add([moonGlow, moon, moonShadowA, moonShadowB, moonCloud]);

  [
    [460, 530, 820, 230, 0x14213c, 0.56],
    [1130, 500, 1050, 280, 0x1c3151, 0.34],
    [1900, 520, 1200, 260, 0x172a47, 0.38],
  ].forEach(([x, y, width, height, color, alpha]) => {
    bgHills.add(scene.add.ellipse(x, y, width, height, color, alpha));
  });

  for (let x = 280; x < worldWidth - 120; x += 760) {
    const island = scene.add.ellipse(x, 300 + (x % 3) * 28, 330, 54, 0x24385d, 0.18);
    const underside = scene.add.triangle(x, island.y + 14, -90, 0, 90, 0, 0, 86, 0x101a31, 0.24);
    bgHills.add([island, underside]);
  }

  for (let x = 80; x < worldWidth - 80; x += 310) {
    bgMist.add(scene.add.ellipse(x, 560 + (x % 2) * 24, 440, 34, 0xc4f1de, 0.075));
  }

  const petalCount = Math.max(34, Math.floor(worldWidth / 120));
  for (let i = 0; i < petalCount; i += 1) {
    const petal = scene.add.ellipse(
      Phaser.Math.Between(60, Math.max(120, worldWidth - 80)),
      Phaser.Math.Between(250, 650),
      Phaser.Math.FloatBetween(7, 13),
      Phaser.Math.FloatBetween(2, 4),
      i % 2 ? 0xf2c9ff : 0xcaf7ef,
      Phaser.Math.FloatBetween(0.12, 0.3),
    ).setRotation(Phaser.Math.FloatBetween(-0.8, 0.8));
    bgMist.add(petal);
    scene.tweens.add({
      targets: petal,
      x: petal.x + Phaser.Math.Between(80, 220),
      y: petal.y - Phaser.Math.Between(35, 110),
      angle: Phaser.Math.Between(120, 300),
      alpha: Phaser.Math.FloatBetween(0.04, 0.2),
      duration: Phaser.Math.Between(5200, 9800),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });
  }

  const moteCount = Math.max(52, Math.floor(worldWidth / 90));
  for (let i = 0; i < moteCount; i += 1) {
    const mote = scene.add.circle(
      Phaser.Math.Between(0, worldWidth),
      Phaser.Math.Between(360, 670),
      Phaser.Math.FloatBetween(0.8, 2.4),
      i % 3 ? 0xbfe0d2 : 0xf4d3ff,
      Phaser.Math.FloatBetween(0.08, 0.28),
    );
    bgMist.add(mote);
    scene.tweens.add({
      targets: mote,
      y: mote.y - Phaser.Math.Between(70, 180),
      x: mote.x + Phaser.Math.Between(-30, 55),
      alpha: Phaser.Math.FloatBetween(0.04, 0.2),
      duration: Phaser.Math.Between(4200, 8800),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });
  }

  for (let x = 120; x < worldWidth - 80; x += 210) {
    const vine = scene.add.line(x, 0, 0, 0, Phaser.Math.Between(-16, 14), Phaser.Math.Between(90, 210), 0x9ebdb9, 0.22)
      .setLineWidth(2);
    const leaf = scene.add.ellipse(x + Phaser.Math.Between(-10, 18), Phaser.Math.Between(80, 210), 14, 6, 0xb6d8c8, 0.16)
      .setRotation(Phaser.Math.FloatBetween(-0.8, 0.8));
    foregroundDecor.add([vine, leaf]);
  }

  return {
    bgSky,
    bgStars,
    bgMoon,
    bgHills,
    bgMist,
    gameplayTerrain: createLayer(scene, 'gameplayTerrain', DEPTHS.gameplayTerrain),
    hiddenPlatforms: createLayer(scene, 'hiddenPlatforms', DEPTHS.hiddenPlatforms),
    hazards: createLayer(scene, 'hazards', DEPTHS.hazards),
    interactables: createLayer(scene, 'interactables', DEPTHS.interactables),
    foregroundDecor,
    uiLabels,
  };
}

export function createDreamTree(scene, x, y) {
  const tree = scene.add.container(x, y).setDepth(-3);
  const trunk = scene.add.graphics();
  trunk.fillStyle(0x07091a, 0.5);
  trunk.fillPoints([
    new Phaser.Geom.Point(-82, 72),
    new Phaser.Geom.Point(-54, -24),
    new Phaser.Geom.Point(-68, -118),
    new Phaser.Geom.Point(-28, -236),
    new Phaser.Geom.Point(26, -270),
    new Phaser.Geom.Point(5, -142),
    new Phaser.Geom.Point(38, -46),
    new Phaser.Geom.Point(70, 72),
  ], true);
  trunk.lineStyle(5, 0x735bb1, 0.2);
  trunk.strokePoints([
    new Phaser.Geom.Point(-58, 64),
    new Phaser.Geom.Point(-38, -76),
    new Phaser.Geom.Point(14, -244),
  ]);
  tree.add(trunk);

  for (let i = 0; i < 10; i += 1) {
    const branchY = -224 + i * 19;
    const branchX = i % 2 ? -14 : 16;
    const branch = scene.add.line(
      branchX,
      branchY,
      0,
      0,
      Phaser.Math.Between(i % 2 ? -240 : -120, i % 2 ? -90 : 210),
      Phaser.Math.Between(-58, 38),
      0x08091a,
      0.46,
    ).setLineWidth(Phaser.Math.Between(5, 10));
    tree.add(branch);
  }
  for (let i = 0; i < 9; i += 1) {
    const charmX = Phaser.Math.Between(-96, 122);
    const charmY = Phaser.Math.Between(-180, -40);
    const string = scene.add.line(charmX, charmY - 34, 0, 0, 0, 48, 0xd6c5ff, 0.24).setLineWidth(1);
    const lantern = scene.add.circle(charmX, charmY + 18, 5, i % 2 ? 0xf4c4ff : 0xbfe0d2, 0.52);
    const glow = scene.add.circle(charmX, charmY + 18, 18, i % 2 ? 0xf4c4ff : 0xbfe0d2, 0.08);
    tree.add([string, glow, lantern]);
  }

  for (let i = 0; i < 10; i += 1) {
    const bulb = scene.add.circle(
      Phaser.Math.Between(-72, 86),
      Phaser.Math.Between(-205, 22),
      Phaser.Math.FloatBetween(4, 7),
      i % 2 ? 0xd9b7ff : 0xbfe0d2,
      0.28,
    );
    const glow = scene.add.circle(bulb.x, bulb.y, bulb.radius * 4, bulb.fillColor, 0.045);
    tree.add([glow, bulb]);
    scene.tweens.add({
      targets: [glow, bulb],
      alpha: `+=${i % 2 ? 0.06 : 0.1}`,
      duration: 1500 + i * 120,
      yoyo: true,
      repeat: -1,
    });
  }
  addMotion(scene, tree, { motion: 'sway', phase: 0.5, amount: 0.18 });
  return tree;
}

export function createGroundBank(scene, x, y, width, { roomOne = false } = {}) {
  const bank = scene.add.container(x, y).setDepth(DEPTHS.gameplayTerrain);
  const ground = scene.add.graphics();
  const topPoints = [];
  const segments = Math.max(8, Math.ceil(width / 62));
  for (let step = 0; step <= segments; step += 1) {
    const px = -width / 2 + (width / segments) * step;
    const py = Math.sin((x + step * 41) * 0.021) * 4 + Math.cos(step * 1.7) * 2 + (step % 4 === 1 ? -3 : 1);
    topPoints.push(new Phaser.Geom.Point(px, py));
  }
  const bodyPoints = [
    ...topPoints,
    new Phaser.Geom.Point(width / 2 + 8, 42),
    new Phaser.Geom.Point(width / 2 - 14, 56),
    new Phaser.Geom.Point(width / 3, 49),
    new Phaser.Geom.Point(width / 5, 68),
    new Phaser.Geom.Point(0, 58),
    new Phaser.Geom.Point(-width / 5, 72),
    new Phaser.Geom.Point(-width / 3, 50),
    new Phaser.Geom.Point(-width / 2 + 16, 60),
    new Phaser.Geom.Point(-width / 2 - 8, 42),
  ];
  if (roomOne) {
    ground.fillStyle(0x244641, 0.38);
    for (let offset = -width / 2 + 24; offset < width / 2 - 12; offset += 58) {
      const clodWidth = Phaser.Math.Between(42, 78);
      const bottom = Phaser.Math.Between(34, 66);
      ground.fillPoints([
        new Phaser.Geom.Point(offset - clodWidth / 2, 10 + Math.sin(offset * 0.04) * 4),
        new Phaser.Geom.Point(offset + clodWidth / 2, 8 + Math.cos(offset * 0.03) * 5),
        new Phaser.Geom.Point(offset + clodWidth / 2 - Phaser.Math.Between(6, 18), bottom),
        new Phaser.Geom.Point(offset + Phaser.Math.Between(-8, 12), bottom + Phaser.Math.Between(4, 14)),
        new Phaser.Geom.Point(offset - clodWidth / 2 + Phaser.Math.Between(5, 16), bottom - Phaser.Math.Between(0, 14)),
      ], true);
    }
    ground.fillStyle(0x09151e, 0.16);
    for (let offset = -width / 2 + 30; offset < width / 2; offset += 82) {
      ground.fillEllipse(offset, 38 + Math.sin(offset * 0.04) * 10, 58, 20);
    }
  } else {
    ground.fillStyle(0x0a1122, 0.32);
    ground.fillPoints(bodyPoints, true);
  }
  const mossBand = [
    ...topPoints.map((point) => new Phaser.Geom.Point(point.x, point.y - 1)),
    ...topPoints.slice().reverse().map((point, index) => new Phaser.Geom.Point(
      point.x,
      point.y + 20 + Math.sin(index * 1.8) * 3,
    )),
  ];
  ground.fillStyle(0x6b9b8c, roomOne ? 0.74 : 0.34);
  ground.fillPoints(mossBand, true);
  ground.lineStyle(1, 0x26454b, roomOne ? 0.38 : 0.24);
  for (let offset = -width / 2 + 38; offset < width / 2 - 20; offset += 92) {
    ground.beginPath();
    ground.moveTo(offset, 28);
    ground.lineTo(offset + Phaser.Math.Between(-10, 10), 52);
    ground.strokePath();
  }
  ground.lineStyle(5, 0xc9fff0, roomOne ? 0.86 : 0.36);
  ground.strokePoints(topPoints);
  ground.lineStyle(1, 0xf2fff7, roomOne ? 0.4 : 0.16);
  ground.strokePoints(topPoints.map((point) => new Phaser.Geom.Point(point.x, point.y - 4)));
  bank.add(ground);

  for (let offset = -width / 2 + 34; offset < width / 2 - 8; offset += 58) {
    const blade = scene.add.line(offset, 0, 0, 0, Phaser.Math.Between(-8, 8), -Phaser.Math.Between(16, 34), 0xc9efd8, roomOne ? 0.62 : 0.42)
      .setLineWidth(1);
    const root = scene.add.line(offset + 15, 30, 0, 0, Phaser.Math.Between(-18, 18), Phaser.Math.Between(24, 70), 0x030713, roomOne ? 0.56 : 0.48)
      .setLineWidth(2);
    bank.add([blade, root]);
  }
  for (let offset = -width / 2 + 34; offset < width / 2 - 10; offset += 128) {
    addGlowFlower(scene, bank, offset, -6, 0.6, offset % 2 ? 0xf0c7ff : 0xbff7e6);
  }
  addMotion(scene, bank, { motion: 'still', track: false });
  return bank;
}

export function createFloatingFlowerPlatform(scene, x, y, width, hidden = true) {
  const platform = scene.add.container(x, y).setDepth(DEPTHS.hiddenPlatforms);
  platform.meadowPlatformKind = 'flower';
  platform.revealedState = !hidden;
  platform.bloomPieces = [];
  platform.ghostPieces = [];

  for (let offset = -width / 2; offset <= width / 2; offset += 18) {
    const curveY = Math.sin(offset * 0.044) * 6;
    const dot = scene.add.circle(offset, curveY, 2.2, 0xe9fff7, hidden ? 0.35 : 0.08);
    dot.baseAlpha = 0.35;
    platform.ghostPieces.push(dot);
    platform.add(dot);
  }
  for (let offset = -width / 2 + 20; offset < width / 2; offset += 44) {
    const ghostPetal = scene.add.ellipse(offset, -10, 18, 8, 0xf1d3ff, hidden ? 0.18 : 0.04)
      .setRotation(Math.sin(offset) * 0.35);
    ghostPetal.baseAlpha = 0.18;
    platform.ghostPieces.push(ghostPetal);
    platform.add(ghostPetal);
  }

  const vine = scene.add.graphics();
  vine.baseAlpha = 0.68;
  vine.lineStyle(4, 0xcdf7df, hidden ? 0.08 : 0.68);
  vine.beginPath();
  vine.moveTo(-width / 2 - 10, 2);
  for (let offset = -width / 2; offset <= width / 2; offset += 28) {
    vine.lineTo(offset, Math.sin(offset * 0.045) * 7);
  }
  vine.lineTo(width / 2 + 10, 2);
  vine.strokePath();
  platform.bloomPieces.push(vine);
  platform.add(vine);

  const padGlow = scene.add.ellipse(0, -2, width + 50, 42, 0xbff7e6, hidden ? 0.02 : 0.18);
  padGlow.baseAlpha = 0.18;
  platform.bloomPieces.push(padGlow);
  platform.addAt(padGlow, 0);

  for (let offset = -width / 2 + 20; offset < width / 2; offset += 42) {
    const pieces = addGlowFlower(scene, platform, offset, -8 + Math.sin(offset) * 2, 0.76, 0xf6d0ff);
    pieces.forEach((piece) => {
      piece.setAlpha(hidden ? 0.05 : piece.alpha);
      piece.setScale(hidden ? 0.35 : 1);
      platform.bloomPieces.push(piece);
    });
  }

  const edge = scene.add.line(0, -8, -width / 2 - 8, 0, width / 2 + 8, 0, 0xf8fff6, hidden ? 0.16 : 0.64)
    .setLineWidth(3);
  edge.baseAlpha = 0.72;
  platform.bloomPieces.push(edge);
  platform.add(edge);
  addMotion(scene, platform, { motion: 'bloom', phase: x * 0.01, amount: 0.02, track: false });
  return platform;
}

export function setFloatingFlowerPlatformRevealed(scene, visual, enabled) {
  if (!visual || visual.meadowPlatformKind !== 'flower' || visual.revealedState === enabled) return;
  visual.revealedState = enabled;
  visual.ghostPieces?.forEach((piece) => {
    if (!enabled) {
      scene.tweens.add({ targets: piece, alpha: piece.baseAlpha ?? 0.35, scale: 1, duration: 180 });
      return;
    }
    scene.tweens.add({
      targets: piece,
      alpha: 0.22,
      scale: 1.7,
      duration: 80,
      yoyo: true,
      ease: 'Sine.out',
      onComplete: () => {
        scene.tweens.add({ targets: piece, alpha: 0.06, scale: 1, duration: 160 });
      },
    });
  });
  visual.bloomPieces?.forEach((piece, index) => {
    if (!enabled) {
      scene.tweens.add({
        targets: piece,
        alpha: 0.06,
        scale: 0.35,
        duration: 180,
        ease: 'Sine.inOut',
      });
      return;
    }
    const bloomDelay = 70 + index * 26;
    piece.setScale(0.16);
    piece.setAlpha(0.02);
    scene.tweens.add({
      targets: piece,
      alpha: piece.baseAlpha ?? 0.72,
      scale: 0.58,
      duration: 95 + (index % 3) * 24,
      delay: bloomDelay,
      ease: 'Sine.out',
      onComplete: () => {
        scene.tweens.add({
          targets: piece,
          scale: 1.22,
          duration: 105,
          ease: 'Back.out',
          onComplete: () => {
            scene.tweens.add({
              targets: piece,
              scale: 1,
              duration: 110,
              ease: 'Sine.inOut',
            });
          },
        });
      },
    });
  });
}

export function createSpikeThorns(scene, x, y, width) {
  const thorns = scene.add.container(x, y - 18).setDepth(DEPTHS.hazards);
  const glow = scene.add.ellipse(0, -18, width + 58, 38, 0xff8ca4, 0.24);
  const poisonEdge = scene.add.line(0, -28, -width / 2 - 6, 0, width / 2 + 6, 0, 0xffc2da, 0.38)
    .setLineWidth(3);
  const baseShadow = scene.add.rectangle(0, 18, width + 34, 34, 0x07030b, 0.44);
  const base = scene.add.ellipse(0, 18, width + 18, 28, 0x170b1e, 0.8);
  const warningRim = scene.add.line(0, -62, -width / 2 + 6, 0, width / 2 - 6, 0, 0xffa4d5, 0.52)
    .setLineWidth(2);
  thorns.add([glow, baseShadow, base, poisonEdge]);
  const spriteKey = scene.textures.exists('env-forge-room1-dream-thorns')
    ? 'env-forge-room1-dream-thorns'
    : 'env-forge-dream-thorns';
  const hasThornSprite = scene.textures.exists(spriteKey);
  if (hasThornSprite) {
    const cluster = scene.add.image(0, -7, spriteKey)
      .setDisplaySize(width + 50, 106)
      .setAlpha(0.98);
    thorns.add(cluster);
  } else {
    for (let offset = -width / 2 + 8; offset < width / 2; offset += 18) {
      const height = Phaser.Math.Between(36, 58);
      const lean = Phaser.Math.Between(-6, 6);
      thorns.add(scene.add.triangle(offset, -18, lean, height, 8 + lean, 0, 16 + lean, height, 0xff7f9d, 0.94)
        .setStrokeStyle(1, 0xffc2da, 0.42));
    }
  }
  for (let offset = -width / 2 + 12; offset < width / 2; offset += hasThornSprite ? 36 : 28) {
    if (!hasThornSprite) {
      const tip = scene.add.triangle(
        offset,
        -46 + Math.sin(offset * 0.08) * 5,
        0,
        0,
        7,
        -Phaser.Math.Between(22, 34),
        15,
        0,
        0xff5ca1,
        0.78,
      ).setStrokeStyle(1, 0xffd1ec, 0.56);
      thorns.add(tip);
    }
    const mote = scene.add.circle(offset + 7, -58 + Math.sin(offset) * 4, 3, 0xffb0df, 0.42);
    thorns.add(mote);
  }
  if (hasThornSprite) thorns.add(warningRim);
  const tendrils = scene.add.graphics();
  tendrils.lineStyle(3, 0x4b1830, 0.55);
  for (let offset = -width / 2 + 18; offset < width / 2; offset += 42) {
    tendrils.beginPath();
    tendrils.moveTo(offset, 17);
    tendrils.lineTo(offset + Phaser.Math.Between(-22, 22), Phaser.Math.Between(28, 42));
    tendrils.lineTo(offset + Phaser.Math.Between(-36, 36), Phaser.Math.Between(46, 58));
    tendrils.strokePath();
  }
  thorns.add(tendrils);
  return thorns;
}

export function createRevealAnchor(scene, x, y) {
  const anchor = scene.add.container(x, y).setDepth(DEPTHS.interactables);
  const outer = scene.add.circle(0, 0, 46, 0xf4f2ec, 0.035).setStrokeStyle(1, 0xf4f2ec, 0.22);
  const mid = scene.add.circle(0, 0, 28, 0xf4f2ec, 0.02).setStrokeStyle(2, 0xf4f2ec, 0.34);
  const charmLine = scene.add.line(0, 52, 0, 0, 0, 78, 0xcff8d8, 0.24).setLineWidth(2);
  anchor.add([outer, mid, charmLine]);
  for (let i = 0; i < 7; i += 1) {
    const particle = scene.add.circle(
      Math.cos(i) * Phaser.Math.Between(32, 58),
      Math.sin(i * 1.7) * Phaser.Math.Between(16, 42),
      Phaser.Math.FloatBetween(1.4, 3.2),
      i % 2 ? 0xf4f2ec : 0xcff8d8,
      0.34,
    );
    anchor.add(particle);
  }
  scene.tweens.add({ targets: outer, angle: 360, duration: 4200, repeat: -1 });
  scene.tweens.add({ targets: mid, angle: -360, duration: 3100, repeat: -1 });
  return anchor;
}

export function createRestingFlower(scene, x, y) {
  const flower = scene.add.container(x, y).setDepth(6);
  const glow = scene.add.circle(0, 0, 48, 0xa9eff0, 0.08);
  if (scene.textures.exists('env-resting-flower')) {
    const sprite = scene.add.image(0, -10, 'env-resting-flower')
      .setDisplaySize(104, 118);
    flower.add([glow, sprite]);
    flower.sprite = sprite;
  } else if (scene.textures.exists('env-forge-room1-ambient-animation')) {
    const sprite = scene.add.sprite(0, -8, 'env-forge-room1-ambient-animation', 8)
      .setDisplaySize(112, 112);
    if (scene.anims.exists('room1-resting-flower')) sprite.play('room1-resting-flower');
    flower.add([glow, sprite]);
    flower.sprite = sprite;
  } else {
    const stem = scene.add.line(0, 34, 0, 0, 0, 64, 0xa9eff0, 0.28).setLineWidth(3);
    flower.add([glow, stem]);
    addGlowFlower(scene, flower, 0, 0, 1.55, 0xd8ffff);
  }
  flower.setFillStyle = (_color, alpha = 1) => {
    glow.setAlpha(Math.max(0.18, alpha * 0.24));
    flower.sprite?.setTint(0xe5fdff);
    return flower;
  };
  scene.tweens.add({ targets: glow, alpha: 0.18, scale: 1.22, duration: 1200, yoyo: true, repeat: -1 });
  scene.tweens.add({ targets: flower, y: y - 6, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  return flower;
}
