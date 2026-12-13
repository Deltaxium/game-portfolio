import Phaser from 'phaser';
import BaseScene from './BaseScene.js';
import { preloadSprites, createPlayerSprite } from '../assets/sprites.js';
import {
  createMonsterAnimator, createPlayerAnimator, faceSprite, flashActor, selectPlayerAnimation,
} from '../systems/actorAnimation.js';
import { worldOneLevelById, worldOneLevelByLocation } from '../config/worldOneLevels.js';
import { migrateDreamState } from '../systems/dream.js';
import { saveAuto } from '../systems/save.js';
import { labelStyle, palette, textStyle, titleStyle } from '../ui/drawing.js';

const PLAYER_SPEED = 280;
const JUMP_SPEED = 510;

const enemySizes = {
  faceless: [52, 72],
  hand: [68, 68],
  mask: [56, 72],
  eyes: [76, 62],
  predator: [88, 68],
  reflection: [52, 76],
};

export default class WorldOneLevelScene extends BaseScene {
  constructor() {
    super('WorldOneLevelScene');
  }

  init(data) {
    this.state = migrateDreamState(data.state);
    this.level = worldOneLevelById(data.levelId || this.state.activeLevelId)
      || worldOneLevelByLocation(this.state.location);
    if (!this.level) throw new Error('WorldOneLevelScene requires a valid World 1 level.');
    this.state.location = this.level.location;
    this.state.activeLevelId = this.level.id;
    this.state.health = 100;
    this.state.lucid = 100;
    this.savedProgress = this.state.levelProgress?.[this.level.id] || {};
    this.levelComplete = false;
    this.dying = false;
    this.deathsThisRun = 0;
    this.puzzleProgress = [...(this.savedProgress.puzzleProgress || [])];
    this.puzzleSolvedKeys = new Set(this.savedProgress.puzzleSolvedKeys || []);
    this.puzzleComplete = Boolean(this.savedProgress.puzzleComplete);
    this.arenaCleared = Boolean(this.savedProgress.arenaCleared);
    this.memoryFound = Boolean(this.savedProgress.memoryFound);
  }

  preload() {
    preloadSprites(this);
  }

  create() {
    super.create();
    this.physics.world.setBounds(0, 0, this.level.width, 720);
    this.drawWorld();
    this.createLevelObjects();
    this.createEnemies();
    this.createPlayer();
    this.createInput();
    this.createHud();
    this.cameras.main.setBounds(0, 0, this.level.width, 720);
    this.cameras.main.startFollow(this.player, true, 0.085, 0.085);
    this.cameras.main.setDeadzone(250, 130);
    this.showRoomTitle(this.level.title.toUpperCase(), this.level.subtitle);
    if (this.arenaCleared) {
      this.arenaGate.body.enable = false;
      this.arenaGate.setVisible(false);
      this.arenaGateLabel.setVisible(false);
    }
    if (this.memoryFound) this.memory.destroy();
    saveAuto(this.state);
    this.events.once('shutdown', () => {
      this.projectileTimers?.forEach((timer) => timer?.remove(false));
      this.projectileTimers = [];
      if (this.hud) this.hud.innerHTML = '';
    });
  }

  drawWorld() {
    const { colors, width } = this.level;
    this.add.rectangle(width / 2, 360, width, 720, colors.sky).setDepth(-20);
    this.add.rectangle(width / 2, 510, width, 420, colors.haze, 0.14).setDepth(-19);
    this.add.circle(width * 0.56, 150, 108, colors.accent, 0.38).setDepth(-17);
    for (let i = 0; i < Math.ceil(width / 35); i += 1) {
      this.add.circle(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(20, 440),
        Phaser.Math.FloatBetween(0.6, 2),
        colors.accent,
        Phaser.Math.FloatBetween(0.05, 0.34),
      ).setDepth(-18);
    }
    for (let x = 0; x < width; x += 54) {
      this.add.line(x, 645, 0, 0, Phaser.Math.Between(-12, 12), -Phaser.Math.Between(55, 175), colors.accent, 0.18)
        .setLineWidth(3).setDepth(-4);
    }
    this.createLevelScenery();
    this.level.rooms.forEach(([x, text]) => {
      this.add.text(x, 105, text, labelStyle(10, Phaser.Display.Color.IntegerToColor(colors.accent).rgba))
        .setOrigin(0.5).setAlpha(0.48);
    });
  }

  createLevelScenery() {
    if (this.level.id === 'meadow-02') {
      this.createOrchardScenery();
      return;
    }
    if (this.level.id === 'meadow-03') {
      this.createGlasswaterScenery();
      return;
    }
    if (this.level.id === 'meadow-04') this.createLongShadowScenery();
  }

  createOrchardScenery() {
    const { colors, width } = this.level;
    for (let x = 360; x < width; x += 720) {
      this.add.image(x, 618, 'env-orchard-crown').setScale(0.36).setDepth(-6).setAlpha(0.22).setTint(colors.accent);
      this.add.image(x + 190, 635, 'env-root-overhang').setScale(0.34).setDepth(-3).setAlpha(0.32).setTint(0x8fd6ae);
      this.add.line(x - 210, 530, 0, 0, 450, Phaser.Math.Between(-32, 28), colors.accent, 0.24).setLineWidth(7).setDepth(-5);
      this.add.line(x - 150, 575, 0, 0, 380, Phaser.Math.Between(-22, 22), 0x8fd6ae, 0.18).setLineWidth(5).setDepth(-4);
      [x - 110, x + 30, x + 170].forEach((fruitX, index) => {
        const fruit = this.add.circle(fruitX, 520 + index * 28, 11, index % 2 ? 0xe8c66f : 0x63c9ea, 0.3).setDepth(-3);
        this.tweens.add({ targets: fruit, alpha: 0.55, scale: 1.18, duration: 1200 + index * 160, yoyo: true, repeat: -1 });
      });
    }
    [
      [430, 565, 0x8fd6ae, 'LOW'],
      [500, 490, 0xe8c66f, 'MID'],
      [650, 565, 0x63c9ea, 'HIGH'],
      [10040, 580, 0xe8c66f, 'HUSH'],
      [16080, 535, 0x9edfd0, 'TRUE'],
    ].forEach(([x, y, tint, label]) => {
      this.add.circle(x, y - 72, 42, tint, 0.045).setDepth(-4);
      this.add.text(x, y - 96, label, labelStyle(8, Phaser.Display.Color.IntegerToColor(tint).rgba))
        .setOrigin(0.5).setAlpha(0.24).setDepth(-3);
    });
  }

  createGlasswaterScenery() {
    const { colors, width } = this.level;
    this.add.rectangle(width / 2, 620, width, 185, 0x75d8ff, 0.055).setDepth(-9);
    for (let x = 240; x < width; x += 920) {
      this.add.ellipse(x, 594 + Phaser.Math.Between(-16, 20), 520, 64, 0x75d8ff, 0.06).setDepth(-7);
      this.add.image(x + 160, 610, 'env-moon-reed').setScale(0.42).setDepth(-3).setAlpha(0.34).setTint(colors.accent);
      this.add.image(x - 120, 624, 'env-forge-foreground-reeds').setScale(0.34).setDepth(-2).setAlpha(0.22).setTint(colors.accent);
    }
    [
      [2260, 420, 460, 310, 0x9edfd0, 0.08],
      [6420, 365, 420, 360, 0x63c9ea, 0.09],
      [8740, 315, 480, 400, 0xe8c66f, 0.08],
      [12680, 355, 500, 360, 0x9edfd0, 0.09],
    ].forEach(([x, y, w, h, tint, alpha]) => {
      this.add.rectangle(x, y, w, h, tint, alpha * 0.58).setDepth(-8);
      this.add.line(x - w / 2 + 26, y + h / 2, 0, 0, w - 52, -h + 45, tint, alpha * 2).setLineWidth(2).setDepth(-7);
      for (let rib = -w / 2 + 70; rib < w / 2; rib += 90) {
        this.add.line(x + rib, y + h / 2, 0, 0, 0, -h + 60, tint, alpha * 1.35).setLineWidth(2).setDepth(-6);
      }
    });
    [
      [6670, 538, 0x63c9ea], [8740, 545, 0xe8c66f], [12680, 520, 0x9edfd0],
    ].forEach(([x, y, tint]) => {
      this.add.ellipse(x, y + 38, 290, 46, tint, 0.1).setDepth(-4);
      this.add.ellipse(x, y + 58, 420, 32, tint, 0.045).setDepth(-5);
    });
    [
      [3240, 610, 0.28], [6900, 575, 0.32], [10970, 598, 0.3], [15480, 540, 0.26],
    ].forEach(([x, y, scale]) => {
      this.add.image(x, y, 'env-forge-silent-pond-landmark').setScale(scale).setDepth(-6).setAlpha(0.18).setTint(colors.accent);
    });
  }

  createLongShadowScenery() {
    const { colors, width } = this.level;
    this.add.rectangle(width / 2, 650, width, 130, 0x05030a, 0.2).setDepth(-9);
    for (let x = 260; x < width; x += 740) {
      this.add.ellipse(x, 590, 460, 78, 0xf4f2ec, x < width * 0.32 ? 0.045 : 0.02).setDepth(-8);
      this.add.line(x - 130, 645, 0, 0, 360, -260, 0x08050d, 0.16).setLineWidth(18).setDepth(-6);
      this.add.image(x + 110, 625, 'env-fallen-dream-lantern').setScale(0.34).setDepth(-2).setAlpha(0.34).setTint(colors.accent);
    }
    [
      [980, 600, 0.34, 0xf4f2ec],
      [5200, 585, 0.4, 0xe8c66f],
      [9680, 552, 0.38, 0xe8c66f],
      [14140, 602, 0.42, 0xb7c8e8],
      [16380, 555, 0.46, 0xb7c8e8],
    ].forEach(([x, y, scale, tint]) => {
      this.add.image(x, y, 'env-forge-faceless-reprise-landmark').setScale(scale).setDepth(-6).setAlpha(0.2).setTint(tint);
      this.add.circle(x, y - 135, 118, tint, 0.055).setDepth(-7);
      this.add.rectangle(x, y + 18, 330, 26, tint, 0.055).setDepth(-5);
    });
    [
      [1700, 585, 0xf4f2ec], [7180, 545, 0xf4f2ec], [10740, 540, 0xe8c66f], [16180, 540, 0xb7c8e8],
    ].forEach(([x, y, tint]) => {
      this.add.ellipse(x, y + 20, 520, 72, tint, 0.07).setDepth(-4);
      this.add.line(x - 220, y + 52, 0, 0, 520, -Phaser.Math.Between(90, 180), 0x08050d, 0.2)
        .setLineWidth(14).setDepth(-3);
    });
    for (let x = 1400; x < width; x += 1600) {
      this.add.image(x, 675, 'env-corrupt-root-accent').setScale(0.46).setDepth(-1).setAlpha(0.4).setTint(0x08050d);
    }
  }

  createLevelObjects() {
    const { colors } = this.level;
    this.solids = this.physics.add.staticGroup();
    this.puzzlePlatforms = [];
    this.collapsePlatforms = [];
    this.blinkPlatforms = [];
    this.movingPlatforms = [];
    this.level.platforms.forEach(([x, y, width, height, type]) => {
      const alpha = type === 'solid' ? 0.012 : type === 'puzzle' ? 0.008 : 0.008;
      const platform = this.add.rectangle(x + width / 2, y + height / 2, width, height, colors.ground, alpha)
        .setStrokeStyle(1, colors.accent, 0).setDepth(1);
      this.physics.add.existing(platform, true);
      platform.platformType = type;
      platform.home = { x: platform.x, y: platform.y };
      this.solids.add(platform);
      this.createPlatformVisual(platform, { x, y, width, height, type });
      if (type === 'puzzle') {
        this.puzzlePlatforms.push(platform);
        this.setPlatformEnabled(platform, false);
      }
      if (type === 'collapse') {
        platform.collapseTimer = null;
        this.collapsePlatforms.push(platform);
      }
      if (type === 'blink') this.blinkPlatforms.push(platform);
      if (type === 'movingY') {
        this.movingPlatforms.push(platform);
        this.tweens.add({
          targets: platform,
          y: platform.y - 105,
          duration: Math.max(1400, 2200 - this.level.index * 120),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.inOut',
          onUpdate: () => {
            platform.body.updateFromGameObject();
            this.syncPlatformVisuals(platform);
          },
        });
      }
    });

    this.hazards = this.physics.add.staticGroup();
    this.level.hazards.forEach(([x, y, width, height]) => {
      const hazard = this.add.rectangle(x + width / 2, y, width, height, colors.hazard, 0.58).setDepth(2);
      this.physics.add.existing(hazard, true);
      this.hazards.add(hazard);
      for (let spike = 0; spike < width; spike += 20) {
        this.add.triangle(x + spike, y - 10, 0, 20, 10, 0, 20, 20, colors.hazard, 0.78).setDepth(3);
      }
    });

    this.anchorObjects = this.level.anchors.map((def) => this.createAnchor(def));
    this.checkpointObjects = this.level.checkpoints.map((def) => {
      const flower = this.add.circle(def.x, def.y, 12, 0xa9eff0, 0.7).setDepth(6);
      this.add.circle(def.x, def.y, 38, 0xa9eff0, 0.06).setDepth(5);
      this.add.text(def.x, def.y - 50, 'RESTING FLOWER', labelStyle(8, '#c9f3ef')).setOrigin(0.5).setDepth(6);
      return { ...def, flower };
    });

    this.arenaGate = this.add.rectangle(this.level.arena.gateX, 360, 18, 560, colors.accent, 0.28)
      .setStrokeStyle(2, colors.accent, 0.72).setDepth(8);
    this.physics.add.existing(this.arenaGate, true);
    this.solids.add(this.arenaGate);
    this.arenaGateLabel = this.add.text(this.level.arena.gateX - 25, 285, 'THE DREAM DEMANDS SILENCE', labelStyle(8, '#dceee9'))
      .setOrigin(0.5).setAngle(-90).setDepth(8);

    this.memory = this.add.star(this.level.memory.x, this.level.memory.y, 6, 10, 24, 0xc3edf0, 0.86).setDepth(7);
    this.physics.add.existing(this.memory, true);
    this.memory.body.setCircle(24);
    this.tweens.add({
      targets: this.memory,
      angle: 360,
      y: this.level.memory.y - 18,
      duration: 2400,
      yoyo: true,
      repeat: -1,
    });

    this.exit = this.add.star(this.level.exit.x, this.level.exit.y, 8, 28, 62, 0xd9edf0, 0.18)
      .setStrokeStyle(4, 0xd9edf0, 0.76).setDepth(7);
    this.add.text(this.level.exit.x, this.level.exit.y - 88, 'RETURN TO THE MEADOW', labelStyle(9, '#d9edf0'))
      .setOrigin(0.5).setDepth(8);
    this.tweens.add({ targets: this.exit, angle: 360, scale: 1.1, duration: 2800, yoyo: true, repeat: -1 });
    if (this.puzzleComplete) this.puzzlePlatforms.forEach((platform) => this.setPlatformEnabled(platform, true));
  }

  createPlatformVisual(platform, def) {
    const [x, y, width, height, type] = [def.x, def.y, def.width, def.height, def.type];
    const materialTint = this.platformMaterialTint(type, x);
    const key = type === 'puzzle'
      ? 'env-moonlit-hill-dirt-flat'
      : type === 'collapse' || this.level.id === 'meadow-03' || this.level.id === 'meadow-04'
        ? 'env-moonlit-hill-dirt-ridge'
        : 'env-moonlit-hill-dirt-flat';
    const texture = this.textures.get(key);
    const source = texture?.source?.[0];
    const sourceWidth = source?.width || 320;
    const sourceHeight = source?.height || 180;
    const targetHeight = type === 'solid' ? Math.max(118, height + 86) : 82;
    const scale = targetHeight / sourceHeight;
    const chunkWidth = sourceWidth * scale;
    const visualGutter = type === 'solid' ? 42 : 28;
    const visualX = x - visualGutter;
    const visualWidth = width + visualGutter * 2;
    const visuals = [];
    for (let offset = 0; offset < visualWidth; offset += chunkWidth) {
      const visibleWidth = Math.min(chunkWidth, visualWidth - offset);
      const visual = this.add.image(visualX + offset, y + height + 14, key)
        .setOrigin(0, 1)
        .setScale(scale)
        .setDepth(type === 'solid' ? 1.3 : 2.6)
        .setTint(materialTint)
        .setAlpha(type === 'puzzle' ? 0.18 : type === 'blink' ? 0.62 : 0.88);
      visual.setCrop(0, 0, Math.max(1, Math.floor(visibleWidth / scale)), sourceHeight);
      visual.baseAlpha = visual.alpha;
      visuals.push(visual);
    }
    if (width > 180) {
      ['env-moonlit-hill-dirt-left-cap', 'env-moonlit-hill-dirt-right-cap'].forEach((capKey, index) => {
        const cap = this.add.image(index === 0 ? x - 18 : x + width + 18, y + height + 14, capKey)
          .setOrigin(index === 0 ? 0 : 1, 1)
          .setDisplaySize(type === 'solid' ? 168 : 92, targetHeight * (type === 'solid' ? 0.92 : 0.78))
          .setDepth(type === 'solid' ? 1.35 : 2.65)
          .setTint(materialTint)
          .setAlpha(type === 'puzzle' ? 0.16 : type === 'blink' ? 0.52 : 0.72);
        if (index === 1) cap.setFlipX(true);
        cap.baseAlpha = cap.alpha;
        visuals.push(cap);
      });
    }
    visuals.forEach((visual) => {
      visual.offsetX = visual.x - platform.x;
      visual.offsetY = visual.y - platform.y;
    });
    visuals.push(...this.addPlatformMaterialCues(platform, def, materialTint));
    platform.visuals = visuals;
  }

  platformMaterialTint(type, x) {
    if (this.level.id === 'meadow-02') {
      if (type === 'puzzle') return 0x9edfd0;
      if (type === 'collapse') return 0x8fd6ae;
      if (type === 'movingY') return 0xe8c66f;
      return 0xa9e4d0;
    }
    if (this.level.id === 'meadow-03') {
      if (type === 'puzzle') return 0x9edfd0;
      if (type === 'blink') return 0x75d8ff;
      if (type === 'collapse') return 0x78b8c8;
      if (x > 7600 && x < 9300) return 0xe8c66f;
      return 0x9edbe0;
    }
    if (this.level.id === 'meadow-04') {
      if (type === 'puzzle') return 0xf4f2ec;
      if (type === 'collapse') return 0x2b203b;
      if (type === 'blink') return 0xb7c8e8;
      return 0xd4b7df;
    }
    return this.level.colors.accent;
  }

  addPlatformMaterialCues(platform, def, tint) {
    const [x, y, width, height, type] = [def.x, def.y, def.width, def.height, def.type];
    const cues = [];
    if (this.level.id === 'meadow-02' && (type === 'puzzle' || type === 'movingY')) {
      for (let branch = 30; branch < width; branch += 120) {
        cues.push(this.add.line(x + branch, y + height + 5, 0, 0, 82, -18, tint, 0.28).setLineWidth(4).setDepth(2.75));
      }
    }
    if (this.level.id === 'meadow-03') {
      cues.push(this.add.ellipse(x + width / 2, y + height + 8, width + 42, 22, tint, type === 'puzzle' ? 0.12 : 0.055).setDepth(2.5));
      if (type === 'blink') cues.push(this.add.rectangle(x + width / 2, y + height / 2, width + 14, height + 8, 0xffffff, 0.055).setDepth(2.4));
    }
    if (this.level.id === 'meadow-04') {
      if (type === 'collapse') cues.push(this.add.rectangle(x + width / 2, y + height + 7, width + 26, 10, 0x08050d, 0.34).setDepth(2.8));
      if (type === 'puzzle' || type === 'blink') cues.push(this.add.ellipse(x + width / 2, y + height + 10, width + 70, 24, tint, 0.09).setDepth(2.45));
    }
    cues.forEach((cue) => {
      cue.offsetX = cue.x - platform.x;
      cue.offsetY = cue.y - platform.y;
      cue.baseAlpha = cue.alpha;
    });
    return cues;
  }

  createAnchor(def) {
    const ring = this.add.circle(def.x, def.y, 20, 0x070510, 0.9)
      .setStrokeStyle(4, def.color, 0.88).setDepth(6);
    const core = this.add.circle(def.x, def.y, 6, def.color, 0.95).setDepth(7);
    const text = this.add.text(def.x, def.y - 36, def.label, labelStyle(8, '#eee8f6'))
      .setOrigin(0.5).setDepth(7).setAlpha(0.28);
    this.tweens.add({ targets: ring, scale: 1.2, alpha: 0.48, duration: 1100, yoyo: true, repeat: -1 });
    const canonicalKey = def.countsAs || def.key;
    const solved = this.puzzleSolvedKeys.has(canonicalKey) || this.puzzleProgress.includes(canonicalKey);
    return { ...def, ring, core, text, solved };
  }

  setPlatformEnabled(platform, enabled) {
    platform.body.enable = enabled;
    platform.setAlpha(enabled ? 0.012 : 0);
    platform.visuals?.forEach((visual) => {
      visual.setVisible(true).setAlpha(enabled ? visual.baseAlpha : Math.min(0.16, visual.baseAlpha * 0.32));
    });
  }

  syncPlatformVisuals(platform) {
    platform.visuals?.forEach((visual) => {
      visual.setPosition(platform.x + visual.offsetX, platform.y + visual.offsetY);
    });
  }

  createEnemies() {
    this.enemyGroup = this.physics.add.group({ allowGravity: true });
    this.projectiles = this.physics.add.group({ allowGravity: false });
    this.projectileTimers = [];
    if (!this.arenaCleared) this.spawnEnemies();
    this.physics.add.collider(this.enemyGroup, this.solids);
  }

  spawnEnemies() {
    this.level.enemies.forEach((def) => {
      const enemy = this.add.container(def.x, def.y).setDepth(10);
      const [width, height] = enemySizes[def.type] || enemySizes.faceless;
      const sprite = this.add.image(0, 0, `sprite-${def.type}`).setDisplaySize(width, height);
      enemy.add(sprite);
      enemy.sprite = sprite;
      this.physics.add.existing(enemy);
      enemy.body.setSize(def.type === 'predator' ? 54 : 36, 58).setOffset(def.type === 'predator' ? -27 : -18, -29);
      enemy.body.setCollideWorldBounds(true);
      enemy.enemyType = def.type;
      enemy.health = def.health;
      enemy.maxHealth = def.health;
      enemy.damage = def.damage;
      enemy.speed = def.speed;
      enemy.homeX = def.x;
      enemy.definition = def;
      enemy.nextAttack = this.time.now + 900 + Phaser.Math.Between(0, 600);
      enemy.animator = createMonsterAnimator(this, enemy, sprite, def.type);
      this.enemyGroup.add(enemy);
    });
  }

  createPlayer() {
    this.respawnPoint = this.savedProgress.checkpoint || { x: 120, y: 560 };
    this.player = this.add.container(this.respawnPoint.x, this.respawnPoint.y).setDepth(20);
    this.playerGlow = this.add.ellipse(0, 2, 46, 76, palette.lucid, 0.08);
    this.playerSprite = createPlayerSprite(this, 0, -18).setDisplaySize(112, 112);
    this.player.add([this.playerGlow, this.playerSprite]);
    this.playerAnimator = createPlayerAnimator(this, this.playerSprite);
    this.physics.add.existing(this.player);
    this.player.body.setSize(28, 68).setOffset(-14, -45).setCollideWorldBounds(true);
    this.player.body.setMaxVelocity(720, 900).setDragX(1500);
    this.physics.add.collider(this.player, this.solids, this.onLand, null, this);
    this.physics.add.overlap(this.player, this.hazards, () => this.killPlayer('THE GARDEN CLOSES OVER YOU'), null, this);
    this.physics.add.overlap(this.player, this.enemyGroup, (_player, enemy) => this.hitEnemyOrPlayer(enemy), null, this);
    this.physics.add.overlap(this.player, this.projectiles, (_player, projectile) => {
      const damage = projectile.damage || 18;
      projectile.destroy();
      this.hurtPlayer(damage);
    });
    this.physics.add.overlap(this.player, this.memory, () => this.collectMemory(), null, this);
  }

  createInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      left: 'A', right: 'D', up: 'W', down: 'S', jump: 'SPACE', lucid: 'Q', manipulate: 'E', dash: 'X',
    });
    this.input.keyboard.on('keydown-X', () => this.dash());
    this.input.keyboard.on('keydown-E', () => this.activateFocusedObject());
    this.input.keyboard.on('keydown-ESC', () => this.abandonLevel());
  }

  update(time) {
    if (this.dying || this.levelComplete) return;
    this.updateMovement(time);
    this.updateLucid();
    this.updateEnemies(time);
    this.updatePlatforms(time);
    this.updateProgress();
    this.updateProjectiles();
    this.updateHud();
    if (this.enforcePlayerWorldBounds({ bottom: 'lethal' })) this.killPlayer('YOU FELL BEYOND THE MEADOW');
  }

  updateMovement(time) {
    const body = this.player.body;
    const grounded = body.blocked.down || body.touching.down;
    const againstWall = body.blocked.left || body.blocked.right;
    const left = this.cursors.left.isDown || this.keys.left.isDown;
    const right = this.cursors.right.isDown || this.keys.right.isDown;
    if (!this.isDashing) {
      if (left) body.setVelocityX(-PLAYER_SPEED);
      else if (right) body.setVelocityX(PLAYER_SPEED);
      else body.setVelocityX(0);
    }
    const jumpPressed = Phaser.Input.Keyboard.JustDown(this.keys.jump) || Phaser.Input.Keyboard.JustDown(this.keys.up);
    if (jumpPressed && grounded) {
      body.setVelocityY(-JUMP_SPEED);
      this.playTone(260, 0.08);
    } else if (jumpPressed && againstWall) {
      body.setVelocityY(-JUMP_SPEED * 0.92);
      body.setVelocityX(body.blocked.left ? 360 : -360);
      this.playTone(330, 0.08);
    }
    this.playerFacing = left ? -1 : right ? 1 : this.playerFacing || 1;
    faceSprite(this.playerSprite, this.playerFacing);
    if (grounded) this.canDash = true;
    if (this.isDashing && time > this.dashEndsAt) {
      this.isDashing = false;
      body.setAllowGravity(true);
    }
    this.playerAnimator.set(selectPlayerAnimation(this, grounded, false, againstWall), time, body.velocity.x);
  }

  dash() {
    if (!this.canDash || this.dying || this.levelComplete) return;
    const horizontal = (this.keys.left.isDown || this.cursors.left.isDown ? -1 : 0)
      + (this.keys.right.isDown || this.cursors.right.isDown ? 1 : 0);
    const vertical = (this.keys.up.isDown || this.cursors.up.isDown ? -1 : 0)
      + (this.keys.down.isDown || this.cursors.down.isDown ? 1 : 0);
    const direction = new Phaser.Math.Vector2(horizontal || (vertical ? 0 : this.playerFacing || 1), vertical).normalize();
    this.playerDashDirection = { x: direction.x, y: direction.y };
    if (direction.x) this.playerFacing = direction.x < 0 ? -1 : 1;
    this.canDash = false;
    this.isDashing = true;
    this.dashEndsAt = this.time.now + 190;
    this.player.body.setAllowGravity(false).setVelocity(direction.x * 670, direction.y * 670);
    this.playTone(520, 0.13, 0.05);
    for (let i = 0; i < 7; i += 1) {
      const trail = this.add.ellipse(
        this.player.x - direction.x * i * 13,
        this.player.y - direction.y * i * 13,
        22,
        44,
        palette.lucid,
        0.18,
      ).setDepth(11);
      this.tweens.add({ targets: trail, alpha: 0, scale: 0.3, duration: 260, onComplete: () => trail.destroy() });
    }
  }

  updateLucid() {
    this.lucidActive = this.keys.lucid.isDown && this.state.lucid > 0.1;
    if (this.lucidActive) this.state.lucid = Math.max(0, this.state.lucid - 0.18);
    else this.state.lucid = Math.min(100, this.state.lucid + 0.22);
    this.playerGlow.setAlpha(this.lucidActive ? 0.25 : 0.06);
    this.focusedAnchor = this.anchorObjects
      .filter((anchor) => Phaser.Math.Distance.Between(this.player.x, this.player.y, anchor.x, anchor.y) < 175)
      .sort((a, b) => Math.abs(this.player.x - a.x) - Math.abs(this.player.x - b.x))[0];
    this.anchorObjects.forEach((anchor) => {
      const focused = anchor === this.focusedAnchor && this.lucidActive;
      anchor.text.setAlpha(anchor.solved ? 0.7 : focused ? 0.95 : 0.25);
      anchor.ring.setAlpha(anchor.solved ? 0.28 : focused ? 0.9 : 0.35);
      anchor.core.setAlpha(anchor.solved ? 0.35 : 1);
    });
  }

  activateFocusedObject() {
    if (this.dying || this.levelComplete) return;
    if (Phaser.Math.Distance.Between(this.player.x, this.player.y, this.exit.x, this.exit.y) < 110) {
      if (this.memoryFound && this.arenaCleared && this.puzzleComplete) this.completeLevel();
      else this.showMessage('THE PATH IS STILL HOLDING SOMETHING', 800);
      return;
    }
    if (!this.lucidActive || !this.focusedAnchor) {
      this.showMessage('HOLD Q NEAR A DREAM ANCHOR', 650);
      return;
    }
    this.channelingUntil = this.time.now + 520;
    this.solvePuzzleAnchor(this.focusedAnchor);
  }

  solvePuzzleAnchor(anchor) {
    const puzzle = this.level.puzzle;
    const key = anchor.countsAs || anchor.key;
    if (anchor.solved && puzzle.type !== 'sequence') return;
    if (puzzle.type === 'sequence') {
      const expected = puzzle.order[this.puzzleProgress.length];
      if (key !== expected) {
        this.puzzleProgress = [];
        this.anchorObjects.forEach((item) => { item.solved = false; });
        this.persistProgress();
        this.showMessage('THE ORCHARD FORGETS · BEGIN THE ECHO AGAIN', 900);
        this.playTone(120, 0.18);
        return;
      }
      anchor.solved = true;
      this.puzzleProgress.push(key);
      this.persistProgress();
      this.showMessage(`ECHO ${this.puzzleProgress.length}/${puzzle.order.length} · ${anchor.label}`, 700);
      if (this.puzzleProgress.length === puzzle.order.length) this.finishPuzzle('THE TRUE PATH ANSWERS');
      return;
    }
    if (puzzle.type === 'ingredients') {
      if (key === puzzle.final) {
        const ready = puzzle.ingredients.every((key) => this.puzzleSolvedKeys.has(key));
        if (!ready) {
          this.showMessage('THE BLOOM NEEDS BOTH REMEMBERED COLORS', 800);
          return;
        }
        anchor.solved = true;
        this.puzzleSolvedKeys.add(key);
        this.persistProgress();
        this.finishPuzzle('THE COLORS REMEMBER HOW TO BECOME A BRIDGE');
        return;
      }
      anchor.solved = true;
      this.puzzleSolvedKeys.add(key);
      this.persistProgress();
      this.showMessage(`${anchor.label} · HELD IN THE GLASS`, 700);
      return;
    }
    if (puzzle.type === 'chain') {
      const expected = puzzle.order[this.puzzleProgress.length];
      if (key !== expected) {
        this.showMessage(`THE NEXT LIGHT IS ${expected}`, 700);
        return;
      }
      anchor.solved = true;
      this.puzzleProgress.push(key);
      this.persistProgress();
      if (this.puzzleProgress.length === 1) {
        this.puzzlePlatforms.forEach((platform) => this.setPlatformEnabled(platform, true));
      }
      this.showMessage(`${anchor.label} · THE SHADOW RETREATS`, 700);
      if (this.puzzleProgress.length === puzzle.order.length) this.finishPuzzle('ALL THREE LIGHTS HOLD');
    }
  }

  finishPuzzle(message) {
    this.puzzleComplete = true;
    this.puzzlePlatforms.forEach((platform, index) => {
      this.time.delayedCall(index * 100, () => this.setPlatformEnabled(platform, true));
    });
    this.showMessage(message, 1100);
    this.playTone(660, 0.2);
    this.persistProgress(true);
  }

  updateEnemies(time) {
    const inArena = this.player.x >= this.level.arena.start - 100 && this.player.x <= this.level.arena.end + 100;
    this.enemyGroup.children.each((enemy) => {
      if (!enemy.active) return;
      const def = enemy.definition;
      const dx = this.player.x - enemy.x;
      const attacking = (inArena || def.roaming) && Math.abs(dx) < (def.ranged ? 620 : 460);
      if (def.turret) enemy.body.setVelocityX(0);
      else if (attacking) {
        let speed = enemy.speed;
        if (def.charger && time > enemy.nextAttack && Math.abs(dx) < 520) {
          enemy.nextAttack = time + 2200;
          speed *= 2.2;
          this.flashEnemyTelegraph(enemy, 0xe76572);
        }
        if (def.mirror) speed += Math.min(45, Math.abs(this.player.body.velocity.x) * 0.15);
        enemy.body.setVelocityX(Math.sign(dx) * speed);
      } else if (Math.abs(enemy.x - enemy.homeX) > 110) {
        enemy.body.setVelocityX(Math.sign(enemy.homeX - enemy.x) * 45);
      }
      if (def.leap && attacking && enemy.body.blocked.down && time > enemy.nextAttack) {
        enemy.nextAttack = time + 1800;
        enemy.body.setVelocity(Math.sign(dx) * 175, -390);
      }
      if (def.ranged && attacking && time > enemy.nextAttack) {
        enemy.nextAttack = time + (def.turret ? 2100 : 2500);
        this.telegraphProjectile(enemy);
      }
      faceSprite(enemy.sprite, enemy.body.velocity.x);
      enemy.animator.set(enemy.animationState === 'hurt' ? 'hurt' : attacking ? 'attack' : 'stalk', time);
    });
  }

  flashEnemyTelegraph(enemy, color) {
    const warning = this.add.circle(enemy.x, enemy.y, 46, color, 0.08).setStrokeStyle(3, color, 0.72).setDepth(9);
    this.tweens.add({ targets: warning, scale: 1.5, alpha: 0, duration: 650, onComplete: () => warning.destroy() });
  }

  telegraphProjectile(enemy) {
    this.flashEnemyTelegraph(enemy, this.level.colors.accent);
    const timer = this.time.delayedCall(520, () => {
      if (!enemy?.active || this.dying) return;
      const projectile = this.add.circle(enemy.x, enemy.y - 10, 9, this.level.colors.hazard, 0.9).setDepth(12);
      this.physics.add.existing(projectile);
      projectile.body.setAllowGravity(false);
      projectile.damage = Math.max(12, enemy.damage - 6);
      const velocity = new Phaser.Math.Vector2(this.player.x - projectile.x, this.player.y - projectile.y)
        .normalize().scale(this.level.index === 4 ? 245 : 220);
      projectile.body.setVelocity(velocity.x, velocity.y);
      this.projectiles.add(projectile);
      this.playTone(115, 0.12, 0.035);
    });
    this.projectileTimers.push(timer);
  }

  updateProjectiles() {
    this.projectiles.children.each((projectile) => {
      if (!projectile.active) return;
      if (projectile.x < this.cameras.main.scrollX - 200
        || projectile.x > this.cameras.main.scrollX + 1480
        || projectile.y < -60 || projectile.y > 760) {
        projectile.destroy();
      }
    });
  }

  hitEnemyOrPlayer(enemy) {
    if (!enemy.active || this.dying) return;
    if (this.isDashing) {
      if (this.time.now < (enemy.invulnerableUntil || 0)) return;
      enemy.invulnerableUntil = this.time.now + 340;
      enemy.health -= 1;
      enemy.body.setVelocity(Math.sign(enemy.x - this.player.x) * 340, -230);
      flashActor(this, enemy);
      this.playTone(90, 0.12);
      if (enemy.health <= 0) {
        this.tweens.add({
          targets: enemy,
          alpha: 0,
          scale: 1.6,
          duration: 260,
          onComplete: () => enemy.destroy(),
        });
      }
      return;
    }
    this.hurtPlayer(enemy.damage);
  }

  hurtPlayer(amount) {
    if (this.time.now < (this.invulnerableUntil || 0) || this.dying) return;
    this.invulnerableUntil = this.time.now + 1000;
    this.playerHurtUntil = this.time.now + 260;
    this.state.health = Math.max(0, this.state.health - amount);
    this.player.body.setVelocity(-Math.sign(this.player.body.velocity.x || 1) * 300, -300);
    this.cameras.main.shake(180, 0.014);
    this.player.setAlpha(0.35);
    this.time.delayedCall(180, () => this.player?.active && this.player.setAlpha(1));
    this.playTone(78, 0.2, 0.06);
    if (this.state.health <= 0) this.killPlayer('THE NIGHTMARE TOOK HOLD');
  }

  updatePlatforms(time) {
    this.blinkPlatforms.forEach((platform, index) => {
      const stable = this.lucidActive || Math.sin(time / Math.max(420, 720 - this.level.index * 55) + index * 1.7) > -0.2;
      this.setPlatformEnabled(platform, stable);
    });
    this.collapsePlatforms.forEach((platform) => {
      if (!platform.body.enable || platform.collapseTimer) return;
      const standing = Math.abs(this.player.x - platform.x) < platform.width / 2
        && this.player.y < platform.y && platform.y - this.player.y < 72;
      if (!standing) return;
      platform.setFillStyle(0xe6c98c, 0.04);
      platform.collapseTimer = this.time.delayedCall(Math.max(650, 900 - this.level.index * 55), () => {
        this.setPlatformEnabled(platform, false);
        platform.collapseTimer = this.time.delayedCall(1950, () => {
          platform.setFillStyle(this.level.colors.ground, 0.012);
          this.setPlatformEnabled(platform, true);
          platform.collapseTimer = null;
        });
      });
    });
  }

  updateProgress() {
    this.checkpointObjects.forEach((checkpoint) => {
      if (checkpoint.x <= this.respawnPoint.x) return;
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, checkpoint.x, checkpoint.y) > 100) return;
      this.respawnPoint = { x: checkpoint.x, y: checkpoint.y - 30 };
      checkpoint.flower.setFillStyle(0xe5fdff, 1);
      this.state.health = 100;
      this.state.lucid = 100;
      this.showMessage('RESTING FLOWER · CHECKPOINT', 800);
      this.persistProgress(true);
    });
    const enemiesAlive = this.enemyGroup.getChildren().some((enemy) => enemy.active);
    if (!enemiesAlive && !this.arenaCleared) {
      this.arenaCleared = true;
      this.arenaGate.body.enable = false;
      this.arenaGate.setVisible(false);
      this.arenaGateLabel.setVisible(false);
      this.projectiles.clear(true, true);
      this.showMessage('THE DREAM RELEASES THE PATH', 1000);
      this.persistProgress(true);
    }
    const exitReady = this.memoryFound && this.arenaCleared && this.puzzleComplete;
    this.exit.setFillStyle(0xd9edf0, exitReady ? 0.76 : 0.18);
  }

  collectMemory() {
    if (!this.memory?.active || this.memoryFound) return;
    this.memoryFound = true;
    this.state.health = 100;
    this.state.lucid = 100;
    this.memory.destroy();
    this.showMessage(`MEMORY PETAL · ${this.level.memory.label}`, 1800);
    this.cameras.main.flash(420, 200, 235, 230);
    this.persistProgress(true);
  }

  killPlayer(reason) {
    if (this.dying || this.levelComplete) return;
    this.dying = true;
    this.deathsThisRun += 1;
    this.state.meadowDeaths = (this.state.meadowDeaths || 0) + 1;
    this.state.health = 0;
    this.isDashing = false;
    this.player.body.setVelocity(0, 0).setAllowGravity(false).enable = false;
    this.projectiles.clear(true, true);
    this.playerAnimator?.set('death', this.time.now);
    this.cameras.main.shake(240, 0.018);
    this.deathText = this.add.text(640, 300, reason, titleStyle(36, '#f0dbe2'))
      .setOrigin(0.5).setScrollFactor(0).setDepth(300).setAlpha(0);
    this.deathSubtext = this.add.text(640, 352, 'THE DREAM REFORMS AT THE LAST RESTING FLOWER', labelStyle(10, '#c8b8ca'))
      .setOrigin(0.5).setScrollFactor(0).setDepth(300).setAlpha(0);
    this.tweens.add({ targets: [this.deathText, this.deathSubtext], alpha: 1, duration: 260 });
    this.cameras.main.fadeOut(650, 12, 7, 18);
    this.time.delayedCall(850, () => this.respawnPlayer());
  }

  respawnPlayer() {
    this.state.health = 100;
    this.state.lucid = 100;
    this.player.setPosition(this.respawnPoint.x, this.respawnPoint.y).setAlpha(1);
    this.player.body.enable = true;
    this.player.body.setAllowGravity(true).setVelocity(0, 0);
    this.collapsePlatforms.forEach((platform) => {
      platform.collapseTimer?.remove(false);
      platform.collapseTimer = null;
      platform.setFillStyle(this.level.colors.ground, 0.012);
      this.setPlatformEnabled(platform, true);
    });
    this.enemyGroup.clear(true, true);
    if (!this.arenaCleared) this.spawnEnemies();
    this.deathText?.destroy();
    this.deathSubtext?.destroy();
    this.cameras.main.fadeIn(450, 8, 7, 16);
    this.invulnerableUntil = this.time.now + 800;
    this.dying = false;
    this.persistProgress(true);
  }

  onLand() {
    if (!this.isDashing) this.canDash = true;
  }

  persistProgress(save = false) {
    this.state.levelProgress = this.state.levelProgress || {};
    this.state.levelProgress[this.level.id] = {
      checkpoint: { ...this.respawnPoint },
      puzzleProgress: [...this.puzzleProgress],
      puzzleSolvedKeys: [...this.puzzleSolvedKeys],
      puzzleComplete: this.puzzleComplete,
      arenaCleared: this.arenaCleared,
      memoryFound: this.memoryFound,
    };
    if (save) saveAuto(this.state);
  }

  completeLevel() {
    if (this.levelComplete) return;
    this.levelComplete = true;
    this.state.completedLevels = [...new Set([...(this.state.completedLevels || []), this.level.id])];
    this.state.memoryPetals = [...new Set([...(this.state.memoryPetals || []), this.level.id])];
    this.persistProgress();
    this.state.location = 'hub';
    this.state.activeLevelId = null;
    this.state.hubSpawn = { x: 600 + this.level.index * 440, y: 580 };
    this.state.health = 100;
    this.state.lucid = 100;
    saveAuto(this.state);
    this.player.body.setVelocity(0, 0).setAllowGravity(false);
    this.showMessage(`LEVEL ${this.level.index} COMPLETE · RETURNING TO THE QUIET MEADOW`, 1800);
    this.cameras.main.flash(650, 210, 238, 240);
    this.time.delayedCall(1700, () => this.scene.start('MeadowHubScene', { state: this.state }));
  }

  abandonLevel() {
    if (this.dying || this.levelComplete) return;
    this.state.location = 'hub';
    this.state.activeLevelId = null;
    saveAuto(this.state);
    this.scene.start('MeadowHubScene', { state: this.state });
  }

  createHud() {
    this.hud = document.querySelector('#hud');
    this.updateHud();
  }

  updateHud() {
    if (!this.hud) return;
    const health = Phaser.Math.Clamp(this.state.health ?? 0, 0, 100);
    const lucid = Phaser.Math.Clamp(this.state.lucid ?? 0, 0, 100);
    this.hud.innerHTML = `
      <div class="hud-top">
        <div class="hud-row"><span>Health</span><div class="meter health"><i style="width:${health}%"></i></div></div>
        <div class="hud-row"><span>Lucid</span><div class="meter lucid"><i style="width:${lucid}%"></i></div></div>
      </div>
      <div class="realm"><strong>${this.level.title}</strong><span>QUIET MEADOW · LEVEL ${this.level.index}/5 · DEATHS ${this.deathsThisRun}</span></div>
      <div class="ability">${this.level.mechanic} · Q + E manipulate · X dash · ESC hub</div>
      <div class="prompt">${this.getObjective()}</div>
    `;
  }

  getObjective() {
    if (!this.puzzleComplete) return this.getPuzzleObjective();
    if (!this.arenaCleared) return `LEVEL ${this.level.index} · CLEAR THE NIGHTMARES AHEAD`;
    if (!this.memoryFound) return `LEVEL ${this.level.index} · REACH THE MEMORY PETAL`;
    return 'PRESS E AT THE DREAM FRACTURE · RETURN TO THE HUB';
  }

  getPuzzleObjective() {
    const puzzle = this.level.puzzle;
    if (puzzle.type === 'sequence') {
      return `ECHO SEQUENCE ${this.puzzleProgress.length}/${puzzle.order.length} · ${this.level.prompt}`;
    }
    if (puzzle.type === 'ingredients') {
      const collected = puzzle.ingredients.filter((key) => this.puzzleSolvedKeys.has(key)).length;
      return `LIVING COLOR ${collected}/2 · ${this.level.prompt}`;
    }
    return `LIGHT CHAIN ${this.puzzleProgress.length}/${puzzle.order.length} · ${this.level.prompt}`;
  }

  showMessage(text, duration = 900) {
    this.message?.destroy();
    this.message = this.add.text(640, 392, text, labelStyle(11, '#e8f7f4'))
      .setOrigin(0.5).setScrollFactor(0).setDepth(250).setAlpha(0);
    this.tweens.add({
      targets: this.message,
      alpha: 1,
      duration: 180,
      hold: duration,
      yoyo: true,
      onComplete: () => this.message?.destroy(),
    });
  }

  showRoomTitle(title, subtitle) {
    const heading = this.add.text(640, 260, title, titleStyle(46)).setOrigin(0.5).setScrollFactor(0).setDepth(220).setAlpha(0);
    const sub = this.add.text(640, 322, subtitle, textStyle(12, '#c2d8d4'))
      .setOrigin(0.5).setScrollFactor(0).setDepth(220).setAlpha(0);
    this.tweens.add({ targets: [heading, sub], alpha: 1, duration: 550, hold: 900, yoyo: true });
  }
}
