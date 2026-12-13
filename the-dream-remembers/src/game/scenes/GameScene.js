import Phaser from 'phaser';
import BaseScene from './BaseScene.js';
import { anchors, checkpoints, enemies, fragments, gravityZones, hazards, platforms } from '../config/levelData.js';
import { REALM_WIDTH, realmAt, realms, WORLD_HEIGHT } from '../config/realms.js';
import { loadSlot, saveAuto, saveInfo, saveSlot, SAVE_SLOTS } from '../systems/save.js';
import { DREAM_ACTIONS, dominantHabit, migrateDreamState, recordHabit, spendLucidity } from '../systems/dream.js';
import { button, labelStyle, palette, panel, textStyle, titleStyle } from '../ui/drawing.js';
import { preloadSprites, createPlayerSprite } from '../assets/sprites.js';
import {
  createMonsterAnimator, createPlayerAnimator, faceSprite, flashActor, selectPlayerAnimation,
} from '../systems/actorAnimation.js';
import {
  createDreamTree,
  createFloatingFlowerPlatform,
  createGroundBank,
  createSpikeThorns,
  setFloatingFlowerPlatformRevealed,
} from '../systems/MoonlitMeadowTileset.js';

const WORLD_WIDTH = REALM_WIDTH * realms.length;
const PLAYER_SPEED = 280;
const JUMP_SPEED = 510;

export default class GameScene extends BaseScene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    this.state = migrateDreamState(data.state);
  }

  preload() {
    preloadSprites(this);
  }

  create() {
    super.create();
    this.gamePaused = false;
    this.lucidActive = false;
    this.gravityInverted = false;
    this.canDash = true;
    this.isDashing = false;
    this.grappling = false;
    this.activeAnchor = null;
    this.echoRecording = [];
    this.echoObjects = [];
    this.lastEchoSample = 0;
    this.invulnerableUntil = 0;
    this.realmIndex = this.state.realmIndex || 0;
    this.lastRealmIndex = -1;
    this.revealUntil = 0;
    this.perspectiveUntil = 0;
    this.stitchedUntil = 0;
    this.lastLucidHabitTick = 0;
    this.lastWallHabitTick = 0;
    this.ruleObjects = {};
    this.tutorial = this.createTutorialState();
    this.drawWorld();
    this.createPhysics();
    this.createFinalBoss();
    this.createPlayer();
    this.createInput();
    this.createHud();
    this.startAmbience();
    this.cameras.main.setBounds(0, 0, REALM_WIDTH, WORLD_HEIGHT);
    this.cameras.main.startFollow(this.player, true, 0.085, 0.085);
    this.cameras.main.setDeadzone(250, 130);
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.input.keyboard.on('keydown-ESC', () => this.togglePause());
    this.events.once('shutdown', () => this.stopAmbience());
    this.showRealmCard(this.realmIndex);
    this.saveProgress(true);
  }

  drawWorld() {
    this.backgroundLayers = [];
    this.realmWorldLabels = [];
    realms.forEach((realm, index) => this.drawRealm(realm, index));
    this.add.rectangle(WORLD_WIDTH / 2, 705, WORLD_WIDTH, 30, 0x030208, 1).setDepth(-1);
  }

  drawRealm(realm, index) {
    const x = realm.start;
    this.add.rectangle(x, 0, REALM_WIDTH, 720, realm.sky, 1).setOrigin(0).setDepth(-20);
    this.add.rectangle(x, 330, REALM_WIDTH, 390, realm.haze, 0.12).setOrigin(0).setDepth(-19);
    for (let i = 0; i < 24; i += 1) {
      const star = this.add.circle(x + Phaser.Math.Between(30, REALM_WIDTH - 30), Phaser.Math.Between(20, 420),
        Phaser.Math.FloatBetween(0.7, 2.2), realm.accent, Phaser.Math.FloatBetween(0.12, 0.52)).setDepth(-18);
      this.tweens.add({ targets: star, alpha: 0.03, duration: Phaser.Math.Between(1300, 4200), yoyo: true, repeat: -1 });
    }
    if (index === 0) this.drawMeadow(x, realm);
    if (index === 1) this.drawCity(x, realm);
    if (index === 2) this.drawOcean(x, realm);
    if (index === 3) this.drawPuppets(x, realm);
    if (index === 4) this.drawCathedral(x, realm);
    if (index === 5) this.drawForest(x, realm);
    if (index === 6) this.drawMirrors(x, realm);
    if (index === 7) this.drawDeep(x, realm);
    const worldLabel = this.add.text(
      x + 54,
      76,
      index === 0 && this.tutorial?.active
        ? '00  THE AWAKENING'
        : `${String(index + 1).padStart(2, '0')}  ${realm.name.toUpperCase()}`,
      labelStyle(11, Phaser.Display.Color.IntegerToColor(realm.accent).rgba),
    ).setAlpha(0.34).setDepth(-5);
    this.realmWorldLabels[index] = worldLabel;
  }

  drawMeadow(x, realm) {
    this.ruleObjects.moon = this.add.circle(x + 1080, 150, 110, realm.accent, 0.62).setDepth(-17);
    this.add.circle(x + 1080, 150, 168, realm.accent, 0.08).setDepth(-18);
    createDreamTree(this, x + 206, 620).setScale(1.14);
    createDreamTree(this, x + 790, 638).setScale(0.86);
    this.createSleepingFlowerLandmark(x + 980, 610);
    this.drawSleepingFlowersUpperRoute(x, realm);
    for (let i = 0; i < 30; i += 1) {
      const gx = x + i * 55;
      this.add.line(gx, 645, 0, 0, Phaser.Math.Between(-12, 12), -Phaser.Math.Between(70, 180), realm.accent, 0.2).setLineWidth(3).setDepth(-4);
    }
    for (let i = 0; i < 18; i += 1) {
      const cx = x + 40 + i * 82;
      this.add.ellipse(cx, 647 + Math.sin(i * 1.8) * 7, 92, 22, 0xbfe0d2, 0.07).setDepth(-3);
      this.add.line(cx - 22, 650, 0, 0, Phaser.Math.Between(-18, 18), -Phaser.Math.Between(18, 42), 0xcdf7df, 0.18)
        .setLineWidth(2)
        .setDepth(-2);
    }
  }

  drawSleepingFlowersUpperRoute(x, realm) {
    const route = this.add.container(0, 0).setDepth(-4);
    route.add(this.add.line(x + 846, 590, 0, 0, 356, -158, 0xbff7e6, 0.16).setLineWidth(10));
    route.add(this.add.line(x + 1066, 434, 0, 0, 146, -30, 0xf7f2cd, 0.22).setLineWidth(5));
    route.add(this.add.ellipse(x + 1144, 424, 190, 44, 0xd9edf0, 0.055));
    for (let i = 0; i < 10; i += 1) {
      const px = x + 838 + i * 39;
      const py = 588 - i * 18 + Math.sin(i) * 6;
      route.add(this.add.circle(px, py, 11, i % 2 ? 0xf4c4ff : 0xbfe0d2, 0.09));
      route.add(this.add.circle(px, py, 3, i % 2 ? 0xf4c4ff : realm.accent, 0.48));
    }
    for (let i = 0; i < 5; i += 1) {
      const charmX = x + 940 + i * 58;
      route.add(this.add.line(charmX, 380 + i * 7, 0, 0, 0, 44, 0xd6c5ff, 0.18).setLineWidth(1));
      route.add(this.add.circle(charmX, 426 + i * 7, 5, i % 2 ? 0xf4c4ff : 0xbfe0d2, 0.38));
    }
    this.tweens.add({ targets: route, y: -7, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  createSleepingFlowerLandmark(x, y) {
    const landmark = this.add.container(x, y).setDepth(-2);
    const stem = this.add.line(-12, 16, 0, 0, 26, -158, 0x759c8c, 0.44).setLineWidth(12);
    const stemHighlight = this.add.line(-8, 8, 0, 0, 18, -150, 0xc8f8df, 0.2).setLineWidth(3);
    const glow = this.add.circle(34, -172, 108, 0xf4d0ff, 0.07);
    const petals = [];
    for (let i = 0; i < 9; i += 1) {
      const angle = -0.6 + i * 0.16;
      petals.push(this.add.ellipse(
        34 + Math.cos(angle) * 34,
        -174 + Math.sin(angle) * 22,
        84,
        24,
        i % 2 ? 0xf3c8ff : 0xcaf7ef,
        0.34,
      ).setRotation(angle));
    }
    const face = this.add.ellipse(30, -166, 48, 20, 0xf7f4df, 0.18);
    const lashA = this.add.line(18, -168, -10, 0, 10, 0, 0xf7f4df, 0.34).setLineWidth(2);
    const lashB = this.add.line(44, -168, -10, 0, 10, 0, 0xf7f4df, 0.34).setLineWidth(2);
    landmark.add([glow, stem, stemHighlight, ...petals, face, lashA, lashB]);
    this.tweens.add({ targets: landmark, y: y - 9, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tweens.add({ targets: glow, alpha: 0.13, scale: 1.08, duration: 1600, yoyo: true, repeat: -1 });
    return landmark;
  }

  drawCity(x, realm) {
    this.ruleObjects.cityWindows = [];
    for (let i = 0; i < 12; i += 1) {
      const bx = x + 40 + i * 130;
      const h = 180 + (i % 4) * 72;
      this.add.rectangle(bx, 640 - h, 100, h, 0x101225, 0.9).setOrigin(0).setDepth(-10);
      for (let wy = 0; wy < h - 40; wy += 45) {
        const window = this.add.rectangle(bx + 20 + (wy % 2) * 35, 670 - h + wy, 12, 20, realm.accent, 0.18).setOrigin(0).setDepth(-9);
        this.ruleObjects.cityWindows.push(window);
      }
    }
    this.add.line(x + 120, 190, 0, 0, 1280, 220, realm.accent, 0.22).setLineWidth(12).setDepth(-7);
  }

  drawOcean(x, realm) {
    this.ruleObjects.paintWaves = [];
    for (let i = 0; i < 8; i += 1) {
      const wave = this.add.ellipse(x + 100 + i * 210, 620 - (i % 2) * 18, 330, 100, realm.haze, 0.28).setDepth(-7);
      this.ruleObjects.paintWaves.push(wave);
      this.tweens.add({ targets: wave, y: wave.y - 14, x: wave.x + 18, duration: 2400 + i * 90, yoyo: true, repeat: -1 });
    }
    const whale = this.add.ellipse(x + 900, 230, 300, 72, 0x172a3a, 0.58).setDepth(-10);
    this.add.circle(x + 1015, 218, 5, realm.accent, 0.7).setDepth(-9);
    this.tweens.add({ targets: whale, y: 210, angle: 2, duration: 5000, yoyo: true, repeat: -1 });
  }

  drawPuppets(x, realm) {
    this.ruleObjects.puppetStrings = [];
    for (let i = 0; i < 7; i += 1) {
      const px = x + 130 + i * 205;
      const string = this.add.line(px, 0, 0, 0, 0, 330 + (i % 3) * 45, realm.accent, 0.28).setLineWidth(2).setDepth(-8);
      this.ruleObjects.puppetStrings.push(string);
      this.add.circle(px, 360 + (i % 3) * 45, 34, 0x0a0710, 0.9).setDepth(-7);
      this.add.rectangle(px, 430 + (i % 3) * 45, 24, 110, 0x0a0710, 0.9).setDepth(-7);
    }
    this.add.rectangle(x + 750, 80, 1450, 20, 0x5e1f35, 0.72).setDepth(-4);
  }

  drawCathedral(x, _realm) {
    for (let i = 0; i < 6; i += 1) {
      const ax = x + 80 + i * 260;
      this.add.rectangle(ax, 190, 70, 450, 0x181426, 0.85).setOrigin(0).setDepth(-10);
      this.add.arc(ax + 35, 190, 110, 180, 360, false, 0x181426, 0.85).setDepth(-10);
      this.add.circle(ax + 35, 290, 28, [0x9f638f, 0x628cad, 0xd0ad78][i % 3], 0.32).setDepth(-9);
    }
    this.add.polygon(x + 1100, 210, '0 0 80 30 90 150 30 190 -10 100', 0xd9cfb7, 0.12).setDepth(-8);
  }

  drawForest(x, realm) {
    for (let i = 0; i < 26; i += 1) {
      const tx = x + i * 62;
      const h = 210 + (i % 5) * 50;
      this.add.rectangle(tx, 650 - h, 15, h, 0x080508, 0.95).setDepth(-7);
      this.add.line(tx, 500 - h / 2, 0, 0, -55, -80, 0x080508, 1).setLineWidth(9).setDepth(-7);
      this.add.line(tx, 510 - h / 2, 0, 0, 58, -70, 0x080508, 1).setLineWidth(8).setDepth(-7);
      if (i % 4 === 0) {
        this.add.circle(tx - 12, 450 - h / 3, 4, 0xf05c62, 0.72).setDepth(-6);
        this.add.circle(tx + 12, 450 - h / 3, 4, 0xf05c62, 0.72).setDepth(-6);
      }
    }
    this.ruleObjects.redFog = this.add.rectangle(x + 750, 500, 1500, 350, realm.haze, 0.16).setDepth(-4);
  }

  drawMirrors(x, realm) {
    this.ruleObjects.mirrors = [];
    for (let i = 0; i < 7; i += 1) {
      const mx = x + 70 + i * 220;
      const mirror = this.add.ellipse(mx, 330, 150, 430, 0xbcc5de, 0.08).setDepth(-9).setStrokeStyle(5, realm.accent, 0.25);
      this.ruleObjects.mirrors.push(mirror);
      this.add.line(mx, 120, -40, 0, 45, 420, realm.accent, 0.12).setLineWidth(2).setDepth(-8);
    }
  }

  drawDeep(x, _realm) {
    const eye = this.add.ellipse(x + 1000, 190, 480, 210, 0xe0d5df, 0.12).setDepth(-10);
    this.add.circle(x + 1000, 190, 72, 0x9f315f, 0.36).setDepth(-9);
    this.add.circle(x + 1000, 190, 24, 0x020106, 0.9).setDepth(-8);
    this.tweens.add({ targets: eye, scaleY: 0.08, duration: 360, hold: 2800, yoyo: true, repeat: -1 });
    for (let i = 0; i < 12; i += 1) {
      this.add.ellipse(x + 120 + i * 125, 420 + (i % 3) * 60, 34, 120, 0xb8a4c2, 0.08).setDepth(-7);
    }
  }

  createPhysics() {
    this.solids = this.physics.add.staticGroup();
    this.hiddenPlatforms = [];
    this.fakePlatforms = [];
    this.perspectivePlatforms = [];
    this.dreamPlatforms = [];
    this.stitchPlatforms = [];
    this.moonPlatforms = [];
    this.tutorialPlatforms = [];
    platforms.forEach((def) => this.createPlatform(def));
    this.hazardGroup = this.physics.add.staticGroup();
    hazards.forEach((def) => {
      const inMeadow = def.x < REALM_WIDTH;
      const hazard = this.add.rectangle(def.x + def.w / 2, def.y, def.w, def.h, 0xb94365, inMeadow ? 0.02 : 0.58).setDepth(2);
      this.physics.add.existing(hazard, true);
      this.hazardGroup.add(hazard);
      if (inMeadow) {
        createSpikeThorns(this, def.x + def.w / 2, def.y - 2, def.w);
      } else {
        for (let spike = 0; spike < def.w; spike += 18) {
          this.add.triangle(def.x + spike, def.y - 8, 0, 16, 9, 0, 18, 16, 0xe0647e, 0.72).setDepth(3);
        }
      }
    });
    this.anchorObjects = anchors.map((def) => {
      const rule = DREAM_ACTIONS[def.action];
      const ring = this.add.circle(def.x, def.y, 17, 0x070510, 0.9).setStrokeStyle(4, rule.color, 0.88).setDepth(5);
      const core = this.add.circle(def.x, def.y, 5, rule.color, 0.95).setDepth(6);
      const glyph = this.add.text(def.x, def.y - 32, rule.label, labelStyle(7, '#eee8f6')).setOrigin(0.5).setDepth(6).setAlpha(0.4);
      this.tweens.add({ targets: ring, scale: 1.25, alpha: 0.5, duration: 1200, yoyo: true, repeat: -1 });
      return { ...def, rule, object: ring, core, glyph };
    });
    this.fragmentGroup = this.physics.add.staticGroup();
    fragments.forEach((def) => {
      if (this.state.fragments.includes(def.id)) return;
      const crystal = this.add.star(def.x, def.y, 6, 8, 19, 0xc3edf0, 0.78).setDepth(5);
      this.physics.add.existing(crystal, true);
      crystal.fragmentId = def.id;
      crystal.emotion = def.emotion;
      crystal.memory = def.memory;
      this.fragmentGroup.add(crystal);
      this.tweens.add({ targets: crystal, angle: 360, y: def.y - 12, duration: 2600, yoyo: true, repeat: -1 });
    });
    this.enemyGroup = this.physics.add.group({ allowGravity: true });
    enemies.forEach((def) => this.createEnemy(def));
    this.checkpointObjects = checkpoints.map((def) => {
      const flower = this.add.circle(def.x, def.y, 8, 0x9be5e7, 0.6).setDepth(4);
      this.add.circle(def.x, def.y, 28, 0x9be5e7, 0.05).setDepth(3);
      return { ...def, flower };
    });
    this.createMeadowLevel();
  }

  createPlatform(def) {
    const realm = realmAt(def.x);
    let color = realm.ground;
    let alpha = 0.96;
    if (def.type === 'hidden') { color = palette.lucid; alpha = 0.08; }
    if (def.type === 'fake') { color = realm.accent; alpha = 0.38; }
    if (def.type === 'dream') { color = 0x73b9ca; alpha = 0.62; }
    if (def.type === 'stitch') { color = 0xb990d6; alpha = 0.08; }
    if (def.type === 'perspective') { color = 0xd9e3ef; alpha = 0.08; }
    if (def.type === 'moon') { color = 0xd9edf0; alpha = 0.08; }
    if (def.type === 'tutorial') { color = palette.lucid; alpha = 0.08; }
    const inMeadow = def.x < REALM_WIDTH;
    const object = this.add.rectangle(def.x + def.w / 2, def.y + def.h / 2, def.w, def.h, color, inMeadow ? 0.01 : alpha).setDepth(1);
    object.setStrokeStyle(1, realm.accent, def.type === 'solid' ? 0.22 : 0.55);
    this.physics.add.existing(object, true);
    object.platformType = def.type;
    object.home = { x: object.x, y: object.y };
    if (inMeadow) this.createMeadowPlatformVisual(object, def);
    this.solids.add(object);
    if (def.type === 'hidden') this.hiddenPlatforms.push(object);
    if (def.type === 'fake') this.fakePlatforms.push(object);
    if (def.type === 'perspective') this.perspectivePlatforms.push(object);
    if (def.type === 'dream') this.dreamPlatforms.push(object);
    if (def.type === 'stitch') this.stitchPlatforms.push(object);
    if (def.type === 'moon') this.moonPlatforms.push(object);
    if (def.type === 'tutorial') this.tutorialPlatforms.push(object);
    if (['hidden', 'perspective', 'stitch', 'moon', 'tutorial'].includes(def.type)) this.setPlatformEnabled(object, false);
  }

  setPlatformEnabled(platform, enabled) {
    platform.body.enable = enabled;
    if (platform.meadowVisual) {
      platform.setAlpha(0.01);
      this.syncPlatformVisual(platform);
      setFloatingFlowerPlatformRevealed(this, platform.meadowVisual, enabled);
      if (platform.meadowVisual.meadowPlatformKind !== 'flower') platform.meadowVisual.setAlpha(enabled ? 1 : 0.12);
      return;
    }
    platform.setAlpha(enabled ? 0.7 : 0.07);
  }

  createMeadowPlatformVisual(platform, def) {
    const special = ['hidden', 'moon', 'tutorial'].includes(def.type);
    const visual = special
      ? createFloatingFlowerPlatform(this, platform.x, platform.y - def.h / 2 + 7, def.w, true)
      : createGroundBank(this, platform.x, platform.y - def.h / 2 + 4, def.w, { roomOne: true });
    platform.meadowVisual = visual;
    platform.meadowVisualOffsetY = special ? -def.h / 2 + 7 : -def.h / 2 + 4;
    if (def.type === 'solid') {
      visual.setAlpha(1);
    } else if (def.type === 'fake') {
      visual.setAlpha(0.48);
    } else if (def.type === 'dream') {
      visual.setAlpha(0.76);
    }
  }

  syncPlatformVisual(platform) {
    if (!platform.meadowVisual) return;
    platform.meadowVisual.setPosition(platform.x, platform.y + (platform.meadowVisualOffsetY || 0));
  }

  createEnemy(def) {
    const enemy = this.add.container(def.x, def.y).setDepth(6);
    const sizes = {
      faceless: [52, 72], hand: [68, 68], mask: [56, 72], puppet: [58, 78],
      angel: [74, 80], eyes: [76, 62], predator: [88, 68], reflection: [52, 76], watcher: [76, 64],
    };
    const [width, height] = sizes[def.type] || [58, 72];
    const sprite = this.add.image(0, 0, `sprite-${def.type}`).setDisplaySize(width, height);
    enemy.add(sprite);
    enemy.sprite = sprite;
    this.physics.add.existing(enemy);
    enemy.body.setSize(34, 58).setOffset(-17, -29).setCollideWorldBounds(true);
    enemy.body.setVelocityX(def.type === 'predator' ? -90 : -42);
    enemy.enemyType = def.type;
    enemy.levelId = def.levelId;
    enemy.required = Boolean(def.required);
    enemy.homeX = def.x;
    enemy.health = 2;
    enemy.animator = createMonsterAnimator(this, enemy, sprite, def.type);
    this.enemyGroup.add(enemy);
  }

  createMeadowLevel() {
    this.drawTutorialRooms();
    this.tutorialGates = [
      this.createTutorialGate(238, 'MOVE'),
      this.createTutorialGate(385, 'JUMP'),
      this.createTutorialGate(565, 'DASH'),
      this.createTutorialGate(710, 'REVEAL'),
    ];
    this.meadowGate = this.tutorialGates[3];
    this.tutorialDashTarget = this.add.ellipse(525, 445, 42, 70, 0x8de7f2, 0.12)
      .setDepth(7).setStrokeStyle(3, 0x8de7f2, 0.72);
    this.tutorialDashLabel = this.add.text(525, 392, 'DASH THROUGH', labelStyle(8, '#bff5fa'))
      .setOrigin(0.5).setDepth(8);
    this.tutorialBridgeGuide = this.add.line(660, 570, -44, 0, 44, 0, 0x9beadf, 0.12)
      .setLineWidth(5).setDepth(7);
    this.tutorialBridgeLabel = this.add.text(660, 536, 'REVEAL BRIDGE', labelStyle(8, '#c9f5ee'))
      .setOrigin(0.5).setDepth(8).setAlpha(0.35);
    this.tweens.add({
      targets: this.tutorialDashTarget,
      scale: 1.18,
      alpha: 0.32,
      duration: 900,
      yoyo: true,
      repeat: -1,
    });
    this.syncTutorialLevel();
    this.meadowBoundary = this.add.rectangle(1492, 360, 16, 720, 0x05040a, 0)
      .setDepth(2);
    this.physics.add.existing(this.meadowBoundary, true);
    this.solids.add(this.meadowBoundary);

    this.levelExit = this.add.star(1460, 530, 8, 18, 46, 0xd9edf0, 0.14)
      .setDepth(7).setStrokeStyle(3, 0xd9edf0, 0.7);
    this.levelExitLabel = this.add.text(1460, 465, 'DREAM FRACTURE', labelStyle(8, '#d9edf0'))
      .setOrigin(0.5).setDepth(8).setAlpha(0.35);
    this.tweens.add({
      targets: this.levelExit,
      angle: 360,
      scale: 1.12,
      duration: 2800,
      yoyo: true,
      repeat: -1,
    });
    this.levelComplete = Boolean(this.state.completedLevels?.includes('meadow-01'));
    if (this.state.meadowFlowersRevealed) {
      this.hiddenPlatforms.filter((platform) => platform.x < REALM_WIDTH).forEach((platform) => {
        platform.persistentEnabled = true;
        this.setPlatformEnabled(platform, true);
      });
    }
    if (this.state.meadowMoonPulled) {
      this.moonPlatforms.forEach((platform) => {
        platform.persistentEnabled = true;
        platform.y = platform.home.y - 24;
        this.setPlatformEnabled(platform, true);
        platform.body.updateFromGameObject();
      });
    }
  }

  drawTutorialRooms() {
    this.tutorialRoomLamps = [];
    this.tutorialRoomPanels = [];
    const rooms = [
      { key: 'moved', x: 119, w: 222, title: 'I  MOVE', command: 'A / D', tint: 0x99def1, y: 392 },
      { key: 'jumped', x: 312, w: 138, title: 'II  JUMP', command: 'SPACE / W', tint: 0xe6e4d4, y: 338 },
      { key: 'dashed', x: 482, w: 164, title: 'III  DASH', command: 'X', tint: 0x8de7f2, y: 384 },
      { key: 'perceived', x: 638, w: 126, title: 'IV  SIGHT', command: 'HOLD Q', tint: 0xd9edf0, y: 462 },
      { key: 'manipulated', x: 820, w: 210, title: 'V  REVEAL', command: 'Q + E', tint: 0x9beadf, y: 430 },
    ];

    rooms.forEach((room, index) => {
      const panelBase = this.add.rectangle(room.x, 498, room.w, 250, room.tint, 0.045)
        .setDepth(-7).setStrokeStyle(1, room.tint, 0.14);
      const floorGlow = this.add.ellipse(room.x, 632, room.w * 0.82, 42, room.tint, 0.08).setDepth(-4);
      const lamp = this.add.circle(room.x, room.y, 11, room.tint, 0.18)
        .setDepth(6).setStrokeStyle(2, room.tint, 0.5);
      const sign = this.add.text(room.x, room.y - 28, room.title, labelStyle(8, '#f2f7f6'))
        .setOrigin(0.5).setDepth(7).setAlpha(0.5);
      const command = this.add.text(room.x, room.y + 28, room.command, labelStyle(10, '#f6fbfb'))
        .setOrigin(0.5).setDepth(7).setAlpha(0.48);
      const rootKey = index % 2 === 0 ? 'env-root-lattice' : 'env-hanging-roots';
      const roots = this.add.image(room.x, 610, rootKey)
        .setDisplaySize(Math.max(96, room.w * 0.68), 84).setDepth(-2).setAlpha(0.14);
      this.tutorialRoomPanels.push({ ...room, panelBase, floorGlow, sign, command, roots });
      this.tutorialRoomLamps.push(lamp);
    });

    this.add.image(82, 610, 'env-dream-reveal-shrine').setDisplaySize(92, 112).setDepth(-1).setAlpha(0.5);
    this.add.image(330, 525, 'env-moonbeam-particles').setDisplaySize(116, 116).setDepth(4).setAlpha(0.38);
    this.add.image(525, 522, 'env-wind-gust').setDisplaySize(114, 74).setDepth(4).setAlpha(0.44);
    this.add.image(620, 512, 'env-dream-reveal-shrine').setDisplaySize(82, 104).setDepth(4).setAlpha(0.55);
    this.add.image(790, 625, 'env-flower-bridge').setDisplaySize(178, 78).setDepth(3).setAlpha(0.24);
  }

  createTutorialGate(x, label) {
    const gate = this.add.rectangle(x, 360, 16, 720, 0xbfe0d2, 0.2)
      .setDepth(8).setStrokeStyle(2, 0xdff8f3, 0.62);
    this.physics.add.existing(gate, true);
    this.solids.add(gate);
    gate.rootFrame = this.add.image(x, 514, 'env-root-lattice')
      .setDisplaySize(84, 260).setDepth(7).setAlpha(0.35).setTint(0xbfe0d2);
    gate.lock = this.add.circle(x, 510, 15, 0x05040a, 0.78)
      .setDepth(9).setStrokeStyle(2, 0xdff8f3, 0.78);
    gate.lockCore = this.add.circle(x, 510, 5, 0xdff8f3, 0.9).setDepth(10);
    gate.lessonLabel = this.add.text(x - 8, 150, label, labelStyle(8, '#dff8f3'))
      .setOrigin(0.5).setAngle(-90).setDepth(9);
    return gate;
  }

  setTutorialGate(index, open) {
    const gate = this.tutorialGates[index];
    if (!gate) return;
    gate.body.enable = !open;
    gate.setVisible(!open);
    gate.lessonLabel.setVisible(!open);
    gate.rootFrame?.setVisible(!open);
    gate.lock?.setVisible(!open);
    gate.lockCore?.setVisible(!open);
  }

  syncTutorialLevel() {
    if (!this.tutorial.active) {
      this.tutorialGates.forEach((_gate, index) => this.setTutorialGate(index, true));
      this.tutorialPlatforms.forEach((platform) => {
        platform.persistentEnabled = true;
        this.setPlatformEnabled(platform, true);
      });
      this.tutorialDashTarget.setVisible(false);
      this.tutorialDashLabel.setVisible(false);
      this.tutorialBridgeGuide?.setVisible(false);
      this.tutorialBridgeLabel?.setVisible(false);
      this.updateTutorialRoomProgress({ complete: true });
      return;
    }
    const progress = this.tutorial.progress;
    this.setTutorialGate(0, progress.moved);
    this.setTutorialGate(1, progress.jumped);
    this.setTutorialGate(2, progress.dashed);
    this.setTutorialGate(3, progress.manipulated);
    this.tutorialDashTarget.setVisible(progress.jumped && !progress.dashed);
    this.tutorialDashLabel.setVisible(progress.jumped && !progress.dashed);
    this.tutorialBridgeGuide?.setVisible(!progress.manipulated);
    this.tutorialBridgeGuide?.setAlpha(progress.perceived ? 0.5 : 0.12);
    this.tutorialBridgeLabel?.setVisible(!progress.manipulated);
    this.tutorialBridgeLabel?.setAlpha(progress.perceived ? 0.9 : 0.35);
    this.tutorialPlatforms.forEach((platform) => {
      const enabled = progress.manipulated;
      platform.persistentEnabled = enabled;
      this.setPlatformEnabled(platform, enabled);
    });
    this.updateTutorialRoomProgress(progress);
  }

  updateTutorialRoomProgress(progress) {
    const order = ['moved', 'jumped', 'dashed', 'perceived', 'manipulated'];
    const currentIndex = progress.complete ? -1 : order.findIndex((key) => !progress[key]);
    this.tutorialRoomLamps?.forEach((lamp, index) => {
      const complete = progress.complete || Boolean(progress[order[index]]);
      const current = index === currentIndex;
      lamp.setAlpha(complete ? 0.86 : current ? 0.55 : 0.18);
      lamp.setScale(complete ? 1.25 : current ? 1.05 : 0.84);
    });
    this.tutorialRoomPanels?.forEach((panel, index) => {
      const complete = progress.complete || Boolean(progress[order[index]]);
      const current = index === currentIndex;
      panel.panelBase.setAlpha(complete ? 0.09 : current ? 0.07 : 0.035);
      panel.floorGlow.setAlpha(complete ? 0.18 : current ? 0.12 : 0.05);
      panel.sign.setAlpha(complete ? 0.78 : current ? 0.68 : 0.34);
      panel.command.setAlpha(current ? 0.9 : complete ? 0.28 : 0.4);
      panel.roots.setAlpha(complete ? 0.08 : current ? 0.16 : 0.12);
    });
  }

  createPlayer() {
    const spawn = this.state.checkpoint || { x: 180, y: 530 };
    this.player = this.add.container(spawn.x, spawn.y).setDepth(20);
    this.playerGlow = this.add.ellipse(0, 2, 46, 76, palette.lucid, 0.08);
    this.playerSprite = createPlayerSprite(this, 0, -18).setDisplaySize(112, 112);
    this.player.add([this.playerGlow, this.playerSprite]);
    this.playerAnimator = createPlayerAnimator(this, this.playerSprite);
    this.physics.add.existing(this.player);
    this.player.body.setSize(28, 68).setOffset(-14, -45).setCollideWorldBounds(true);
    this.player.body.setMaxVelocity(720, 900).setDragX(1500);
    this.physics.add.collider(this.player, this.solids, this.onLand, null, this);
    this.physics.add.collider(this.enemyGroup, this.solids);
    this.physics.add.overlap(this.player, this.hazardGroup, () => this.hurtPlayer(18), null, this);
    this.physics.add.overlap(this.player, this.enemyGroup, (_player, enemy) => this.hitEnemyOrPlayer(enemy), null, this);
    this.physics.add.overlap(this.player, this.fragmentGroup, (_player, fragment) => this.collectFragment(fragment), null, this);
    this.physics.add.overlap(this.player, this.boss, () => this.hitBossOrPlayer(), null, this);
  }

  createInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      left: 'A', right: 'D', up: 'W', down: 'S', jump: 'SPACE',
      lucid: 'Q', manipulate: 'E', grapple: 'SHIFT', dash: 'X',
    });
    this.input.keyboard.on('keydown-E', () => this.activateLucidAnchor());
    this.input.keyboard.on('keydown-X', () => this.dash());
    this.input.keyboard.on('keydown-SHIFT', () => this.beginGrapple());
    this.input.keyboard.on('keyup-SHIFT', () => this.endGrapple());
  }

  update(time, delta) {
    if (this.gamePaused) return;
    this.updateRealm();
    this.updateLucid(delta);
    this.updateMovement(time);
    this.updateGrapple(delta);
    this.updateEnemies();
    this.updateBoss(time);
    this.updateInstability(delta);
    this.updateAnchorFocus();
    this.updateEchoRecording(time);
    this.updateHud();
    this.checkCheckpoints();
    this.updateTutorialLevel();
    this.updateMeadowLevel();
    if (this.enforcePlayerWorldBounds({ bottom: 'lethal' })) this.respawn();
  }

  updateMovement(time) {
    const body = this.player.body;
    const grounded = body.blocked.down || body.touching.down || (this.gravityInverted && body.blocked.up);
    const left = this.cursors.left.isDown || this.keys.left.isDown;
    const right = this.cursors.right.isDown || this.keys.right.isDown;
    const crouching = this.cursors.down.isDown || this.keys.down.isDown;
    if (!this.isDashing && !this.grappling) {
      if (left) body.setVelocityX(-PLAYER_SPEED);
      else if (right) body.setVelocityX(PLAYER_SPEED);
      else body.setVelocityX(0);
    }
    const facing = left ? -1 : right ? 1 : this.playerFacing || 1;
    this.playerFacing = facing;
    faceSprite(this.playerSprite, facing);
    this.player.setScale(1, crouching && grounded ? 0.88 : 1);
    if (crouching && grounded) body.setSize(28, 46).setOffset(-14, -23);
    else body.setSize(28, 68).setOffset(-14, -45);
    const jumpPressed = Phaser.Input.Keyboard.JustDown(this.keys.jump) || Phaser.Input.Keyboard.JustDown(this.cursors.up);
    const againstWall = body.blocked.left || body.blocked.right;
    if (againstWall && !grounded && body.velocity.y > 80) body.setVelocityY(110);
    if (againstWall && !grounded && time - this.lastWallHabitTick > 500) {
      recordHabit(this.state, 'wall');
      this.lastWallHabitTick = time;
    }
    if (jumpPressed && grounded) {
      body.setVelocityY(this.gravityInverted ? JUMP_SPEED : -JUMP_SPEED);
      if (this.tutorial.active && this.tutorial.progress.moved && !this.tutorial.progress.jumped
        && this.player.x > 238 && this.player.x < 385) {
        this.tutorialJumpStarted = true;
      }
      this.playTone(260, 0.09);
    } else if (jumpPressed && againstWall) {
      body.setVelocityY(this.gravityInverted ? JUMP_SPEED * 0.9 : -JUMP_SPEED * 0.9);
      body.setVelocityX(body.blocked.left ? 360 : -360);
      this.playTone(330, 0.08);
    }
    if (againstWall && !grounded && (this.keys.up.isDown || this.cursors.up.isDown) && Math.abs(body.velocity.y) < 150) {
      this.player.y -= 24;
      this.player.x += body.blocked.left ? 24 : -24;
      body.setVelocityY(this.gravityInverted ? 230 : -230);
    }
    if (grounded) this.canDash = true;
    this.playerGlow.setAlpha(this.lucidActive ? 0.25 : 0.06);
    this.player.rotation = Phaser.Math.Clamp(body.velocity.x / 3000, -0.08, 0.08);
    if (this.isDashing && time > this.dashEndsAt) {
      this.isDashing = false;
      body.setAllowGravity(true);
    }
    this.playerAnimator.set(selectPlayerAnimation(this, grounded, crouching, againstWall), time, body.velocity.x);
  }

  dash() {
    if (!this.canDash || this.gamePaused) return;
    const body = this.player.body;
    this.dashStartedAirborne = !(body.blocked.down || body.touching.down
      || (this.gravityInverted && body.blocked.up));
    const horizontal = (this.keys.left.isDown || this.cursors.left.isDown ? -1 : 0)
      + (this.keys.right.isDown || this.cursors.right.isDown ? 1 : 0);
    const vertical = (this.keys.up.isDown || this.cursors.up.isDown ? -1 : 0)
      + (this.keys.down.isDown || this.cursors.down.isDown ? 1 : 0);
    const direction = new Phaser.Math.Vector2(horizontal || (vertical ? 0 : this.playerFacing || 1), vertical).normalize();
    this.playerDashDirection = { x: direction.x, y: direction.y };
    if (direction.x) this.playerFacing = direction.x < 0 ? -1 : 1;
    this.canDash = false;
    recordHabit(this.state, 'dash');
    this.isDashing = true;
    this.dashEndsAt = this.time.now + 180;
    body.setAllowGravity(false).setVelocity(direction.x * 650, direction.y * 650);
    this.playTone(520, 0.13, 0.05);
    for (let i = 0; i < 8; i += 1) {
      const trail = this.add.ellipse(this.player.x - direction.x * i * 12, this.player.y - direction.y * i * 12, 22, 44, palette.lucid, 0.18).setDepth(10);
      this.tweens.add({ targets: trail, alpha: 0, scale: 0.3, duration: 260, onComplete: () => trail.destroy() });
    }
  }

  updateLucid(delta) {
    const active = this.keys.lucid.isDown && this.state.lucid > 0.2;
    if (active !== this.lucidActive) {
      this.lucidActive = active;
      this.hiddenPlatforms.forEach((platform) => {
        const inCurrentRealm = Math.floor(platform.x / REALM_WIDTH) === this.realmIndex;
        if (inCurrentRealm && !platform.body.enable) {
          if (platform.meadowVisual) {
            platform.setAlpha(0.01);
            setFloatingFlowerPlatformRevealed(this, platform.meadowVisual, false);
            platform.meadowVisual.setAlpha(active ? 0.68 : 1);
          } else {
            platform.setAlpha(active ? 0.28 : 0.07);
          }
        }
      });
      this.fakePlatforms.forEach((platform) => {
        const inCurrentRealm = Math.floor(platform.x / REALM_WIDTH) === this.realmIndex;
        if (inCurrentRealm) {
          if (platform.meadowVisual) {
            platform.setAlpha(0.01);
            platform.meadowVisual.setAlpha(active ? 0.1 : 0.48);
          } else {
            platform.setAlpha(active ? 0.08 : 0.38);
          }
        }
      });
      this.playTone(active ? 610 : 180, 0.11);
    }
    if (active) {
      this.state.lucid = Math.max(0, this.state.lucid - delta * 0.006);
      if (this.time.now - this.lastLucidHabitTick > 800) {
        recordHabit(this.state, 'lucid');
        this.lastLucidHabitTick = this.time.now;
      }
    } else {
      this.state.lucid = Math.min(100, this.state.lucid + delta * 0.011);
    }
    if (!active && this.time.now >= this.revealUntil) {
      this.hiddenPlatforms.forEach((platform) => {
        if (!platform.persistentEnabled) this.setPlatformEnabled(platform, false);
      });
    }
    if (this.time.now >= this.perspectiveUntil) {
      this.perspectivePlatforms.forEach((platform) => this.setPlatformEnabled(platform, false));
    }
    if (this.time.now >= this.stitchedUntil) {
      this.stitchPlatforms.forEach((platform) => this.setPlatformEnabled(platform, false));
    }
  }

  updateAnchorFocus() {
    const focused = this.getNearestAnchor();
    this.focusedAnchor = focused;
    this.anchorObjects.forEach((anchor) => {
      const visible = this.lucidActive || anchor === focused;
      anchor.object.setAlpha(visible ? 0.78 : 0.16);
      anchor.core.setAlpha(visible ? 1 : 0.2);
      anchor.glyph.setAlpha(anchor === focused && this.lucidActive ? 0.9 : 0.12);
    });
  }

  getNearestAnchor(maxDistance = 270) {
    return this.anchorObjects
      .filter((anchor) => Phaser.Math.Distance.Between(this.player.x, this.player.y, anchor.x, anchor.y) <= maxDistance)
      .sort((a, b) => Phaser.Math.Distance.Between(this.player.x, this.player.y, a.x, a.y)
        - Phaser.Math.Distance.Between(this.player.x, this.player.y, b.x, b.y))[0];
  }

  activateLucidAnchor() {
    if (this.gamePaused || !this.lucidActive) return;
    const anchor = this.getNearestAnchor();
    if (!anchor) {
      this.showMessage('NO DREAM ANCHOR IN REACH', 500);
      return;
    }
    if (!this.canActivateAnchor(anchor)) return;
    if (!spendLucidity(this.state, anchor.action, this.realmIndex)) {
      this.showMessage('NOT ENOUGH LUCIDITY', 650);
      return;
    }
    this.channelingUntil = this.time.now + 520;
    const actions = {
      pull: () => this.moveDreamMatter(-1, anchor),
      push: () => this.moveDreamMatter(1, anchor),
      reveal: () => this.revealDream(anchor),
      gravity: () => this.toggleGravity(anchor),
      stitch: () => this.stitchReality(anchor),
      echo: () => this.spawnEcho(),
      perspective: () => this.shiftPerspective(anchor),
      cut: () => this.cutStrings(anchor),
      paint: () => this.paintReality(anchor),
      calm: () => this.calmDream(anchor),
    };
    const succeeded = actions[anchor.action]?.();
    if (succeeded === false) return;
    if (anchor.tutorial && this.tutorial.active && this.tutorial.progress.perceived) {
      this.completeTutorialLesson('manipulated');
    }
    if (this.realmIndex === 7) this.bossExposedUntil = this.time.now + 2400;
    this.showMessage(`${anchor.rule.label} · ${anchor.subject.toUpperCase()}`, 700);
  }

  canActivateAnchor(anchor) {
    if (anchor.tutorial && this.tutorial.active && !this.tutorial.progress.perceived) {
      this.showMessage('FIRST HOLD Q UNTIL THE ANCHOR BECOMES CLEAR', 600);
      return false;
    }
    if (anchor.action === 'gravity') {
      const inZone = gravityZones.some((zone) => (
        this.player.x >= zone.x && this.player.x <= zone.x + zone.w
        && this.player.y >= zone.y && this.player.y <= zone.y + zone.h
      )) || Phaser.Math.Distance.Between(this.player.x, this.player.y, anchor.x, anchor.y) < 310;
      if (!inZone) {
        this.showMessage('THE ROOM WILL NOT TURN FROM HERE', 600);
        return false;
      }
    }
    if (anchor.action === 'echo' && this.echoRecording.length < 8) {
      this.showMessage('THE DREAM NEEDS A LONGER MEMORY OF YOUR PATH', 650);
      return false;
    }
    return true;
  }

  moveDreamMatter(direction, anchor) {
    if (anchor.subject.includes('moon') && this.ruleObjects.moon) {
      this.tweens.add({
        targets: this.ruleObjects.moon,
        x: direction < 0 ? this.player.x + 250 : 1080,
        y: direction < 0 ? 260 : 150,
        scale: direction < 0 ? 1.4 : 0.75,
        duration: 850,
        ease: 'Sine.inOut',
      });
      this.nearbyPlatforms(anchor, this.moonPlatforms, 520).forEach((platform) => {
        platform.persistentEnabled = true;
        this.setPlatformEnabled(platform, true);
        this.tweens.add({
          targets: platform,
          alpha: 0.82,
          y: platform.home.y - 24,
          duration: 700,
          ease: 'Sine.out',
          onUpdate: () => {
            platform.body.updateFromGameObject();
            this.syncPlatformVisual(platform);
          },
        });
      });
      if (anchor.levelId === 'meadow-01') this.state.meadowMoonPulled = true;
    }
    const target = this.dreamPlatforms
      .filter((platform) => Phaser.Math.Distance.Between(anchor.x, anchor.y, platform.x, platform.y) < 520)
      .sort((a, b) => Phaser.Math.Distance.Between(anchor.x, anchor.y, a.x, a.y)
        - Phaser.Math.Distance.Between(anchor.x, anchor.y, b.x, b.y))[0];
    if (target) {
      const toward = new Phaser.Math.Vector2(target.x - anchor.x, target.y - anchor.y).normalize();
      const amount = direction < 0 ? -120 : 120;
      target.x += toward.x * amount;
      target.y += toward.y * amount;
      target.body.updateFromGameObject();
    }
    if (direction > 0) {
      this.enemyGroup.children.each((enemy) => {
        if (Phaser.Math.Distance.Between(anchor.x, anchor.y, enemy.x, enemy.y) < 300) {
          enemy.body.setVelocityX(Math.sign(enemy.x - anchor.x) * 360);
        }
      });
    }
    this.playTone(direction < 0 ? 320 : 190, 0.16);
    return true;
  }

  revealDream(anchor) {
    this.revealUntil = this.time.now + 6500;
    const radius = anchor.tutorial ? 240 : 620;
    this.nearbyPlatforms(anchor, this.hiddenPlatforms, radius).forEach((platform) => {
      if (anchor.levelId === 'meadow-01') platform.persistentEnabled = true;
      this.setPlatformEnabled(platform, true);
    });
    this.nearbyPlatforms(anchor, this.fakePlatforms, radius).forEach((platform) => this.setPlatformEnabled(platform, false));
    if (anchor.tutorial) {
      this.tutorialPlatforms.forEach((platform) => {
        platform.persistentEnabled = true;
        this.setPlatformEnabled(platform, true);
      });
    }
    if (anchor.levelId === 'meadow-01') this.state.meadowFlowersRevealed = true;
    this.ruleObjects.cityWindows?.forEach((window, index) => {
      this.tweens.add({
        targets: window,
        alpha: 0.8,
        scale: 1.7,
        duration: 300 + index * 10,
        hold: 1600,
        yoyo: true,
      });
    });
    this.playTone(640, 0.18);
    return true;
  }

  nearbyPlatforms(anchor, platformsToFilter, radius) {
    return platformsToFilter.filter((platform) => (
      Phaser.Math.Distance.Between(anchor.x, anchor.y, platform.x, platform.y) <= radius
    ));
  }

  beginGrapple() {
    if (this.gamePaused) return;
    const anchor = this.anchorObjects
      .filter((item) => item.grapple && Phaser.Math.Distance.Between(this.player.x, this.player.y, item.x, item.y) < 430)
      .sort((a, b) => Phaser.Math.Distance.Between(this.player.x, this.player.y, a.x, a.y)
        - Phaser.Math.Distance.Between(this.player.x, this.player.y, b.x, b.y))[0];
    if (!anchor) {
      this.showMessage('NO THREADED ANCHOR IN REACH', 450);
      return;
    }
    this.grappling = true;
    recordHabit(this.state, 'grapple');
    this.activeAnchor = anchor;
    this.grappleLine = this.add.line(0, 0, this.player.x, this.player.y, anchor.x, anchor.y, palette.lucid, 0.75).setOrigin(0).setDepth(12).setLineWidth(2);
    this.playTone(740, 0.08);
  }

  updateGrapple(delta) {
    if (!this.grappling || !this.activeAnchor) return;
    const vector = new Phaser.Math.Vector2(this.activeAnchor.x - this.player.x, this.activeAnchor.y - this.player.y);
    const distance = vector.length();
    vector.normalize();
    const pull = Math.max(0, distance - 150) * 5.5;
    this.player.body.velocity.x += vector.x * pull * delta / 1000;
    this.player.body.velocity.y += vector.y * pull * delta / 1000;
    if (this.keys.left.isDown) this.player.body.velocity.x -= 9;
    if (this.keys.right.isDown) this.player.body.velocity.x += 9;
    this.grappleLine.setTo(this.player.x, this.player.y, this.activeAnchor.x, this.activeAnchor.y);
  }

  endGrapple() {
    this.grappling = false;
    this.activeAnchor = null;
    this.grappleLine?.destroy();
    this.grappleLine = null;
  }

  stitchReality(anchor) {
    this.stitchedUntil = this.time.now + 9000;
    this.nearbyPlatforms(anchor, this.stitchPlatforms, 700).forEach((platform) => this.setPlatformEnabled(platform, true));
    this.playTone(480, 0.2);
  }

  toggleGravity() {
    this.gravityInverted = !this.gravityInverted;
    this.physics.world.gravity.y = this.gravityInverted ? -1250 : 1250;
    this.player.body.setVelocityY(this.gravityInverted ? -180 : 180);
    this.cameras.main.rotateTo(this.gravityInverted ? Math.PI : 0, false, 700, 'Sine.easeInOut');
    this.playTone(110, 0.3, 0.05);
    return true;
  }

  shiftPerspective(anchor) {
    this.perspectiveUntil = this.time.now + 8500;
    this.nearbyPlatforms(anchor, this.perspectivePlatforms, 700).forEach((platform) => this.setPlatformEnabled(platform, true));
    this.ruleObjects.mirrors?.forEach((mirror, index) => {
      this.tweens.add({ targets: mirror, alpha: 0.34, scaleX: index % 2 ? -1 : 1, duration: 600 + index * 45 });
    });
    this.playTone(680, 0.12);
  }

  paintReality(anchor) {
    this.dreamPlatforms.forEach((platform) => {
      if (Phaser.Math.Distance.Between(anchor.x, anchor.y, platform.x, platform.y) < 650) {
        platform.setFillStyle(anchor.subject.includes('blue') ? 0x4b9ebc : 0x88bfd0, 0.88);
        platform.body.enable = true;
      }
    });
    this.ruleObjects.paintWaves?.forEach((wave, index) => {
      wave.setFillStyle(index % 2 ? 0x9e6f9c : 0x4e9cb4, 0.48);
      this.tweens.add({ targets: wave, scaleY: 1.35, duration: 500 + index * 30, yoyo: true });
    });
    this.playTone(410, 0.2);
  }

  cutStrings(anchor) {
    this.ruleObjects.puppetStrings?.forEach((string, index) => {
      this.tweens.add({ targets: string, alpha: 0, angle: index % 2 ? 18 : -18, duration: 450 + index * 45 });
    });
    this.enemyGroup.children.each((enemy) => {
      if (Phaser.Math.Distance.Between(anchor.x, anchor.y, enemy.x, enemy.y) < 440) {
        enemy.body.setVelocityY(-260);
        enemy.body.setVelocityX(Math.sign(enemy.x - anchor.x) * 220);
        enemy.health -= 1;
        if (enemy.health <= 0) enemy.destroy();
      }
    });
    this.fakePlatforms.forEach((platform) => {
      if (Math.floor(platform.x / REALM_WIDTH) === this.realmIndex) this.setPlatformEnabled(platform, false);
    });
    this.playTone(170, 0.14);
  }

  calmDream() {
    this.state.instability[this.realmIndex] = Math.max(0, this.state.instability[this.realmIndex] - 28);
    this.state.health = Math.min(100, this.state.health + 12);
    if (this.ruleObjects.redFog) this.tweens.add({ targets: this.ruleObjects.redFog, alpha: 0.03, duration: 900 });
    this.playTone(520, 0.3, 0.035);
  }

  updateEchoRecording(time) {
    if (time - this.lastEchoSample < 70) return;
    this.lastEchoSample = time;
    this.echoRecording.push({ x: this.player.x, y: this.player.y, scaleX: this.playerFacing || 1 });
    if (this.echoRecording.length > 50) this.echoRecording.shift();
  }

  spawnEcho() {
    if (this.gamePaused || this.echoRecording.length < 8) return;
    this.echoObjects.forEach((object) => object.destroy());
    this.echoObjects = [];
    const ghost = this.add.container(this.echoRecording[0].x, this.echoRecording[0].y).setDepth(15);
    ghost.add([
      this.add.ellipse(0, 0, 28, 54, palette.lucid, 0.18).setStrokeStyle(1, palette.lucid, 0.5),
      this.add.circle(0, -34, 12, palette.lucid, 0.16),
    ]);
    this.echoObjects.push(ghost);
    const path = [...this.echoRecording];
    let index = 0;
    const timer = this.time.addEvent({
      delay: 70, repeat: path.length - 1,
      callback: () => {
        const frame = path[index++];
        if (!frame || !ghost.active) return;
        ghost.setPosition(frame.x, frame.y).setScale(frame.scaleX, 1);
      },
    });
    this.echoObjects.push({ destroy: () => timer.destroy(), active: true });
    this.playTone(560, 0.22);
  }

  updateEnemies() {
    const dominant = dominantHabit(this.state.habits);
    const instability = this.state.instability[this.realmIndex];
    this.enemyGroup.children.each((enemy) => {
      if (!enemy.active) return;
      const range = enemy.enemyType === 'predator' && this.realmIndex === 5 ? 430 : 230;
      const dx = this.player.x - enemy.x;
      const adaptiveSpeed = dominant === 'dash' ? 32 : dominant === 'wall' ? 16 : 0;
      const attacking = Math.abs(dx) < range;
      if (attacking) enemy.body.setVelocityX(Math.sign(dx) * (enemy.enemyType === 'predator' ? 150 : 70) + Math.sign(dx) * adaptiveSpeed);
      else if (Math.abs(enemy.x - enemy.homeX) > 140) enemy.body.setVelocityX(Math.sign(enemy.homeX - enemy.x) * 45);
      if (dominant === 'wall' && this.player.y < enemy.y - 70 && enemy.body.blocked.down) {
        enemy.body.setVelocityY(-300);
      }
      if (dominant === 'lucid' && this.lucidActive && Math.abs(dx) < 300) {
        enemy.body.setVelocityX(-Math.sign(dx) * (90 + instability));
      }
      if (this.lucidActive) enemy.setScale(1.18).setAlpha(0.82);
      else enemy.setScale(1).setAlpha(1);
      faceSprite(enemy.sprite, enemy.body.velocity.x);
      enemy.animator?.set(enemy.animationState === 'hurt' ? 'hurt' : attacking ? 'attack' : 'stalk', this.time.now);
    });
  }

  hitEnemyOrPlayer(enemy) {
    if (this.isDashing) {
      if (this.time.now < (enemy.invulnerableUntil || 0)) return;
      enemy.invulnerableUntil = this.time.now + 320;
      enemy.health -= 1;
      enemy.body.setVelocity(Math.sign(enemy.x - this.player.x) * 320, -220);
      flashActor(this, enemy);
      this.playTone(90, 0.12);
      if (enemy.health <= 0) enemy.destroy();
      return;
    }
    this.hurtPlayer(enemy.enemyType === 'predator' ? 22 : 12);
  }

  hurtPlayer(amount) {
    if (this.time.now < this.invulnerableUntil) return;
    this.invulnerableUntil = this.time.now + 900;
    this.playerHurtUntil = this.time.now + 260;
    this.state.health = Math.max(0, this.state.health - amount);
    this.player.body.setVelocity(-Math.sign(this.player.body.velocity.x || 1) * 280, -300);
    this.cameras.main.shake(180, 0.012);
    this.player.setAlpha(0.35);
    this.time.delayedCall(180, () => this.player?.active && this.player.setAlpha(1));
    this.playTone(80, 0.18, 0.06);
    if (this.state.health <= 0) this.respawn();
  }

  collectFragment(fragment) {
    if (!fragment.active) return;
    this.state.fragments.push(fragment.fragmentId);
    this.state.lucid = 100;
    this.state.health = Math.min(100, this.state.health + 25);
    this.state.instability[this.realmIndex] = Math.max(0, this.state.instability[this.realmIndex] - 24);
    this.playTone(880, 0.35, 0.06);
    fragment.destroy();
    if (fragment.fragmentId === 'meadow') this.state.meadowMemoryFound = true;
    this.memoryPresentationUntil = this.time.now + 2600;
    this.showMemory(fragment.emotion, fragment.memory);
    this.saveProgress(true);
    if (this.state.fragments.length === 8) {
      this.bossAwake = true;
      this.showMessage('THE WATCHER HAS OPENED ITS EYE', 2600);
    }
  }

  createFinalBoss() {
    this.bossAwake = this.state.fragments.length >= 8;
    this.bossDefeated = Boolean(this.state.bossDefeated);
    this.bossHealth = this.state.bossHealth ?? 8;
    this.boss = this.add.container(11820, 500).setDepth(18).setVisible(!this.bossDefeated);
    this.bossAura = this.add.circle(0, 0, 92, 0xa63b70, 0.08);
    this.bossSprite = this.add.image(0, 0, 'sprite-watcher').setDisplaySize(150, 124);
    this.boss.add([this.bossAura, this.bossSprite]);
    this.physics.add.existing(this.boss);
    this.boss.body.setAllowGravity(false).setImmovable(true).setSize(130, 80).setOffset(-65, -40);
    this.boss.body.enable = !this.bossDefeated;
    this.bossProjectiles = this.physics.add.group({ allowGravity: false });
    this.lastBossAttack = 0;
  }

  updateBoss(time) {
    if (!this.bossAwake || this.bossDefeated || this.realmIndex !== 7) return;
    this.boss.y = 430 + Math.sin(time / 760) * 110;
    this.boss.body.updateFromGameObject();
    const instability = this.state.instability[7];
    this.bossAura.setScale(1 + Math.sin(time / 300) * 0.16).setAlpha(0.08 + instability / 600);
    this.bossSprite.setRotation(Phaser.Math.Clamp((this.player.y - this.boss.y) / 900, -0.12, 0.12));
    if (time - this.lastBossAttack > Math.max(650, 1500 - instability * 7)) {
      this.lastBossAttack = time;
      this.fireBossProjectile();
    }
    this.bossProjectiles.children.each((projectile) => {
      if (!projectile.active) return;
      if (Phaser.Math.Distance.Between(projectile.x, projectile.y, this.player.x, this.player.y) < 28) {
        this.hurtPlayer(16);
        projectile.destroy();
      } else if (projectile.x < 10500 || projectile.y < 0 || projectile.y > 720) {
        projectile.destroy();
      }
    });
    this.hiddenPlatforms.forEach((platform, index) => {
      if (platform.x < 10500) return;
      const stable = this.lucidActive || Math.sin(time / 520 + index) > -0.3;
      this.setPlatformEnabled(platform, stable);
    });
  }

  fireBossProjectile() {
    const projectile = this.add.circle(this.boss.x - 45, this.boss.y, 9, 0xe25d8d, 0.86).setDepth(17);
    this.physics.add.existing(projectile);
    projectile.body.setAllowGravity(false);
    const habit = dominantHabit(this.state.habits);
    const prediction = habit === 'dash' ? this.player.body.velocity.x * 0.34 : 0;
    const velocity = new Phaser.Math.Vector2(this.player.x + prediction - projectile.x, this.player.y - projectile.y)
      .normalize().scale(habit === 'dash' ? 310 : 250);
    projectile.body.setVelocity(velocity.x, velocity.y);
    this.bossProjectiles.add(projectile);
    this.playTone(72, 0.18, 0.045);
  }

  hitBossOrPlayer() {
    if (!this.bossAwake || this.bossDefeated || this.time.now < (this.bossInvulnerableUntil || 0)) return;
    if (!this.isDashing) {
      this.hurtPlayer(24);
      return;
    }
    if (this.time.now >= (this.bossExposedUntil || 0)) {
      this.showMessage('THE EYE IS SEALED · MANIPULATE AN ANCHOR', 650);
      this.player.body.setVelocityX(-520);
      return;
    }
    this.bossInvulnerableUntil = this.time.now + 420;
    this.bossHealth -= 1;
    this.state.bossHealth = this.bossHealth;
    this.cameras.main.shake(160, 0.018);
    this.boss.setAlpha(0.2);
    this.time.delayedCall(120, () => this.boss?.active && this.boss.setAlpha(1));
    this.player.body.setVelocityX(-520);
    this.playTone(58, 0.28, 0.07);
    this.showMessage(`THE WATCHER · ${this.bossHealth} / 8`, 500);
    if (this.bossHealth <= 0) this.defeatBoss();
  }

  defeatBoss() {
    this.bossDefeated = true;
    this.state.bossDefeated = true;
    this.boss.body.enable = false;
    this.bossProjectiles.clear(true, true);
    this.tweens.add({
      targets: this.boss,
      alpha: 0,
      scale: 2.4,
      duration: 1300,
      onComplete: () => {
        this.boss.setVisible(false);
        this.saveProgress();
        this.showEnding();
      },
    });
  }

  updateInstability(delta) {
    const current = this.state.instability[this.realmIndex];
    const passive = this.lucidActive ? 0.0012 : -0.0022;
    this.state.instability[this.realmIndex] = Phaser.Math.Clamp(current + delta * passive, 0, 100);
    const instability = this.state.instability[this.realmIndex];
    const distortion = instability / 100;
    this.cameras.main.setZoom(1 + Math.sin(this.time.now / 900) * distortion * 0.012);
    this.fakePlatforms.forEach((platform, index) => {
      if (!this.lucidActive && instability > 55) platform.setAlpha(0.2 + Math.sin(this.time.now / 180 + index) * 0.16);
    });
    this.applyBiomeInstability(instability);
    if (instability >= 100) this.respawn();
  }

  applyBiomeInstability(instability) {
    const pulse = Math.sin(this.time.now / Math.max(140, 520 - instability * 3.2));
    if (this.realmIndex === 0) {
      this.cameras.main.setLerp(0.085 + instability / 2500, 0.085);
    } else if (this.realmIndex === 1 && instability > 60 && pulse > 0.92 && !this.gravityInverted) {
      this.player.body.setVelocityY(-80);
    } else if (this.realmIndex === 2) {
      this.dreamPlatforms.forEach((platform, index) => {
        if (Math.floor(platform.x / REALM_WIDTH) !== this.realmIndex) return;
        platform.y = platform.home.y + Math.sin(this.time.now / 600 + index) * instability * 0.22;
        platform.body.updateFromGameObject();
      });
    } else if (this.realmIndex === 3) {
      this.fakePlatforms.forEach((platform) => platform.setAlpha(0.08 + instability / 180));
    } else if (this.realmIndex === 5 && instability > 45) {
      this.cameras.main.setAlpha(1 - Math.max(0, pulse) * instability / 600);
    } else {
      this.cameras.main.setAlpha(1);
    }
  }

  updateRealm() {
    const next = Math.min(realms.length - 1, Math.floor(this.player.x / REALM_WIDTH));
    if (next === this.realmIndex) return;
    this.realmIndex = next;
    this.state.realmIndex = next;
    this.updateAmbience();
    this.showDreamAdaptation();
    this.showRealmCard(next);
    this.saveProgress(false);
  }

  showDreamAdaptation() {
    const habit = dominantHabit(this.state.habits);
    const descriptions = {
      dash: 'THE DREAM HAS LEARNED TO ANTICIPATE YOUR DASH',
      wall: 'THE WALLS HAVE GROWN EYES',
      lucid: 'REALITY RESISTS YOUR ATTENTION',
      grapple: 'THE STRINGS HAVE BEGUN TO PULL BACK',
    };
    if (Math.max(...Object.values(this.state.habits)) < 4) return;
    this.showMessage(descriptions[habit], 1200);
    if (habit === 'wall') {
      for (let index = 0; index < 4; index += 1) {
        const x = this.realmIndex * REALM_WIDTH + 350 + index * 260;
        const eye = this.add.ellipse(x, 250 + (index % 2) * 120, 28, 14, 0xd8ccd8, 0.35).setDepth(4);
        this.add.circle(x, eye.y, 4, 0x8e3159, 0.7).setDepth(5);
      }
    }
  }

  checkCheckpoints() {
    const checkpoint = this.checkpointObjects[this.realmIndex];
    if (!checkpoint || Phaser.Math.Distance.Between(this.player.x, this.player.y, checkpoint.x, checkpoint.y) > 90) return;
    if (this.state.checkpoint.x === checkpoint.x) return;
    this.state.checkpoint = { x: checkpoint.x, y: checkpoint.y };
    checkpoint.flower.setFillStyle(0xe5fdff, 1);
    this.state.health = Math.min(100, this.state.health + 20);
    this.showMessage(checkpoint.restingPlace
      ? `${checkpoint.restingPlace.toUpperCase()} · THE DREAM REMEMBERS THIS PLACE`
      : 'THE DREAM REMEMBERS THIS PLACE', 1500);
    this.saveProgress(true);
  }

  respawn() {
    this.endGrapple();
    this.physics.world.gravity.y = 1250;
    this.gravityInverted = false;
    this.cameras.main.setRotation(0);
    this.state.health = 100;
    this.state.instability[this.realmIndex] = Math.max(0, this.state.instability[this.realmIndex] - 30);
    this.player.setPosition(this.state.checkpoint.x, this.state.checkpoint.y).setAlpha(1);
    this.player.body.setVelocity(0, 0).setAllowGravity(true);
    this.cameras.main.fadeIn(350, 5, 4, 10);
  }

  onLand() {
    if (!this.isDashing) this.canDash = true;
  }

  createHud() {
    this.hud = document.querySelector('#hud');
    this.updateHud();
  }

  startAmbience() {
    const context = this.sound.context;
    if (!context || this.ambientNodes) return;
    try {
      const master = context.createGain();
      const filter = context.createBiquadFilter();
      const low = context.createOscillator();
      const high = context.createOscillator();
      master.gain.value = 0.018 * this.settings.music;
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      low.type = 'sine';
      high.type = 'triangle';
      low.frequency.value = 55;
      high.frequency.value = 82.5;
      low.connect(filter);
      high.connect(filter);
      filter.connect(master);
      master.connect(context.destination);
      low.start();
      high.start();
      this.ambientNodes = { master, filter, low, high };
      this.updateAmbience();
    } catch {
      this.ambientNodes = null;
    }
  }

  updateAmbience() {
    if (!this.ambientNodes) return;
    const context = this.sound.context;
    const bases = [55, 51, 58, 46, 62, 43, 66, 36];
    const base = bases[this.realmIndex] || 55;
    this.ambientNodes.low.frequency.linearRampToValueAtTime(base, context.currentTime + 1.4);
    this.ambientNodes.high.frequency.linearRampToValueAtTime(base * (this.realmIndex >= 5 ? 1.41 : 1.5), context.currentTime + 1.4);
    this.ambientNodes.filter.frequency.linearRampToValueAtTime(380 + this.realmIndex * 34, context.currentTime + 1.2);
  }

  applyAudioSettings() {
    if (!this.ambientNodes) return;
    this.ambientNodes.master.gain.setTargetAtTime(0.018 * this.settings.music, this.sound.context.currentTime, 0.08);
  }

  stopAmbience() {
    if (!this.ambientNodes) return;
    const { master, filter, low, high } = this.ambientNodes;
    try {
      low.stop();
      high.stop();
      low.disconnect();
      high.disconnect();
      filter.disconnect();
      master.disconnect();
    } catch {
      // Nodes may already be stopped during browser teardown.
    }
    this.ambientNodes = null;
  }

  updateHud() {
    if (!this.hud) return;
    const realm = realms[this.realmIndex];
    const realmName = this.tutorial?.active ? 'The Awakening' : realm.name;
    const realmEmotion = this.tutorial?.active ? 'LEARNING THE DREAM' : realm.emotion;
    const health = Phaser.Math.Clamp(this.state.health ?? 0, 0, 100);
    const lucid = Phaser.Math.Clamp(this.state.lucid ?? 0, 0, 100);
    const instability = Phaser.Math.Clamp(this.state.instability[this.realmIndex] ?? 0, 0, 100);
    const anchor = this.focusedAnchor;
    this.hud.innerHTML = `
      <div class="hud-top">
        <div class="hud-row"><span>Health</span><div class="meter health"><i style="width:${health}%"></i></div></div>
        <div class="hud-row"><span>Lucid</span><div class="meter lucid"><i style="width:${lucid}%"></i></div></div>
        <div class="hud-row"><span>Instab.</span><div class="meter instability"><i style="width:${instability}%"></i></div></div>
      </div>
      <div class="realm"><strong>${realmName}</strong><span>${realmEmotion} · ${this.state.fragments.length}/8 memories</span></div>
      <div class="ability">${this.tutorial?.active ? 'Room tutorial: move, jump, air dash, lucid sight, reveal.'
    : `${realm.mechanic} · ${anchor && this.lucidActive ? `E: ${anchor.rule.label} ${anchor.subject}` : realm.prompt}`}</div>
      <div class="prompt">${this.getContextPrompt()}</div>
    `;
  }

  getContextPrompt() {
    if (this.realmIndex === 7 && this.bossAwake && !this.bossDefeated) {
      return `THE WATCHER · ${this.bossHealth}/8 · USE AN ANCHOR, THEN DASH THROUGH THE OPEN EYE`;
    }
    if (this.grappling) return 'THREAD ATTACHED · RELEASE SHIFT TO FLY';
    if (this.tutorial?.active) return this.getTutorialPrompt();
    if (this.realmIndex === 0 && !this.levelComplete) return this.getMeadowObjective();
    if (this.lucidActive && this.focusedAnchor) return `E · ${this.focusedAnchor.rule.label} ${this.focusedAnchor.subject.toUpperCase()}`;
    if (this.lucidActive) return 'LUCID STATE · FIND A COLORED DREAM ANCHOR';
    if (this.realmIndex === 3 && this.player.x < 4900) return 'THREADED ANCHORS · HOLD SHIFT TO GRAPPLE · RELEASE TO FLY';
    return 'Q + E · LUCID MANIPULATION  |  X · DASH  |  SHIFT · GRAPPLE  |  ESC · PAUSE';
  }

  createTutorialState() {
    if (!this.state.tutorial) return { active: false, progress: null };
    const defaults = {
      moved: false, jumped: false, dashed: false, perceived: false, manipulated: false, complete: false,
    };
    const progress = { ...defaults, ...(this.state.tutorialProgress || {}) };
    if (progress.manipulated) progress.complete = true;
    this.state.tutorialProgress = progress;
    return { active: !progress.complete, progress };
  }

  updateTutorialLevel() {
    if (!this.tutorial?.active) return;
    const progress = this.tutorial.progress;
    const body = this.player.body;
    const grounded = body.blocked.down || body.touching.down;
    if (!progress.moved && this.player.x >= 185) {
      this.completeTutorialLesson('moved');
      return;
    }
    if (progress.moved && !progress.jumped && this.tutorialJumpStarted && grounded
      && this.player.x >= 255 && this.player.x <= 367 && this.player.y < 570) {
      this.tutorialJumpStarted = false;
      this.completeTutorialLesson('jumped');
      return;
    }
    if (progress.jumped && !progress.dashed && this.isDashing && this.dashStartedAirborne && !grounded
      && Phaser.Math.Distance.Between(
        this.player.x, this.player.y, this.tutorialDashTarget.x, this.tutorialDashTarget.y,
      ) < 55) {
      this.completeTutorialLesson('dashed');
      return;
    }
    const tutorialAnchor = this.anchorObjects.find((anchor) => anchor.tutorial);
    if (progress.dashed && !progress.perceived && this.lucidActive && tutorialAnchor
      && Phaser.Math.Distance.Between(this.player.x, this.player.y, tutorialAnchor.x, tutorialAnchor.y) < 190) {
      this.completeTutorialLesson('perceived');
    }
  }

  completeTutorialLesson(action) {
    if (!this.tutorial?.active || !this.tutorial.progress || this.tutorial.progress[action]) return;
    const order = ['moved', 'jumped', 'dashed', 'perceived', 'manipulated'];
    const index = order.indexOf(action);
    if (index > 0 && !this.tutorial.progress[order[index - 1]]) return;
    this.tutorial.progress[action] = true;
    this.syncTutorialLevel();
    if (action === 'manipulated') {
      this.tutorial.progress.complete = true;
      this.tutorial.active = false;
      this.syncTutorialLevel();
      this.realmWorldLabels[0]?.setText('01  THE QUIET MEADOW');
      this.state.tutorialProgress = this.tutorial.progress;
      this.showMessage('AWAKENING COMPLETE · CROSS THE REVEALED BRIDGE', 1800);
      this.showRealmCard(0);
      this.saveProgress(true);
      return;
    }
    this.state.tutorialProgress = this.tutorial.progress;
    this.showMessage(`LESSON COMPLETE · ${action.toUpperCase()}`, 700);
    this.saveProgress(false);
  }

  getTutorialPrompt() {
    const progress = this.tutorial.progress;
    if (!progress.moved) return 'ROOM 1/5 · A/D OR ARROWS · WALK TO THE GATE';
    if (!progress.jumped) return 'ROOM 2/5 · SPACE OR W · JUMP ONTO THE RAISED LEDGE';
    if (!progress.dashed) return 'ROOM 3/5 · JUMP FIRST, THEN PRESS X THROUGH THE GLOWING TARGET';
    if (!progress.perceived) return 'ROOM 4/5 · HOLD Q NEAR THE PALE ANCHOR UNTIL IT CLEARS';
    return 'ROOM 5/5 · KEEP Q HELD, PRESS E, THEN CROSS THE REVEALED BRIDGE';
  }

  updateMeadowLevel() {
    if (this.realmIndex !== 0 || this.levelComplete || this.tutorial.active) return;
    const requiredEnemyAlive = this.enemyGroup.getChildren().some((enemy) => (
      enemy.active && enemy.levelId === 'meadow-01' && enemy.required
    ));
    this.state.meadowMonsterDefeated = !requiredEnemyAlive;
    const ready = this.state.meadowFlowersRevealed
      && this.state.meadowMoonPulled
      && this.state.meadowMonsterDefeated
      && this.state.meadowMemoryFound;
    this.levelExit.setFillStyle(ready ? 0xd9edf0 : 0xd9edf0, ready ? 0.72 : 0.14);
    this.levelExitLabel.setAlpha(ready ? 0.9 : 0.35);
    if (!ready || this.time.now < (this.memoryPresentationUntil || 0)
      || Phaser.Math.Distance.Between(this.player.x, this.player.y, 1460, 530) > 70) return;
    this.completeMeadowLevel();
  }

  getMeadowObjective() {
    if (this.levelComplete) return 'LEVEL COMPLETE · QUIET MEADOW: THE MOONLIT PATH';
    if (!this.state.meadowFlowersRevealed) return 'MEADOW PATH · HOLD Q + PRESS E TO REVEAL THE SLEEPING FLOWER STAIRS';
    if (!this.state.meadowMoonPulled) return 'MEADOW PATH · CLIMB THE FLOWERS, THEN PULL THE MOON BRIDGE WITH Q + E';
    if (!this.state.meadowMonsterDefeated) return 'MEADOW PATH · DASH THROUGH THE FACELESS TWICE';
    if (!this.state.meadowMemoryFound) return 'MEADOW PATH · RECOVER THE MEMORY AT THE FAR EDGE';
    return 'MEADOW PATH · ENTER THE DREAM FRACTURE';
  }

  completeMeadowLevel() {
    this.levelComplete = true;
    this.memoryObjects?.forEach((object) => object?.active && object.destroy());
    this.memoryObjects = null;
    this.state.completedLevels = [...new Set([...(this.state.completedLevels || []), 'meadow-01'])];
    this.player.body.setVelocity(0, 0);
    this.player.body.setAllowGravity(false);
    this.saveProgress(true);
    this.showMessage('LEVEL COMPLETE · QUIET MEADOW: THE MOONLIT PATH', 3000);
    this.cameras.main.flash(700, 210, 238, 240);
    this.time.delayedCall(1200, () => {
      this.player.setPosition(1400, 560);
      this.player.body.setAllowGravity(true);
    });
  }

  showRealmCard(index) {
    const realm = realms[index];
    const tutorialCard = index === 0 && this.tutorial?.active;
    this.realmCard?.destroy();
    this.realmSubtitle?.destroy();
    this.realmCard = this.add.text(640, 272, tutorialCard ? 'The Awakening' : realm.name, titleStyle(50))
      .setOrigin(0.5).setScrollFactor(0).setDepth(220).setAlpha(0);
    this.realmSubtitle = this.add.text(
      640, 330, tutorialCard ? 'The dream will not open until you understand it' : realm.subtitle,
      textStyle(13, '#bfb4d1'),
    ).setOrigin(0.5).setScrollFactor(0).setDepth(220).setAlpha(0);
    this.tweens.add({ targets: [this.realmCard, this.realmSubtitle], alpha: 1, duration: 650, hold: 1300, yoyo: true });
  }

  showMessage(copy, duration = 1200) {
    this.transientMessage?.destroy();
    const message = this.add.text(640, 410, copy, {
      ...labelStyle(12, '#d9f8fb'),
      align: 'center',
      wordWrap: { width: 660 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(230).setAlpha(0);
    this.transientMessage = message;
    this.tweens.add({
      targets: message,
      alpha: 1,
      y: 392,
      duration: 260,
      hold: duration,
      yoyo: true,
      onComplete: () => {
        if (this.transientMessage === message) this.transientMessage = null;
        message.destroy();
      },
    });
  }

  showMemory(emotion, memory) {
    const shade = this.add.rectangle(640, 360, 1280, 720, palette.void, 0.58)
      .setScrollFactor(0).setDepth(224).setInteractive();
    const title = this.add.text(640, 284, emotion.toUpperCase(), titleStyle(35, '#e7f9f7'))
      .setOrigin(0.5).setScrollFactor(0).setDepth(225);
    const body = this.add.text(640, 344, memory, {
      ...textStyle(14, '#d2c9df'),
      align: 'center',
      wordWrap: { width: 620 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(225);
    const count = this.add.text(640, 430, `MEMORY ${this.state.fragments.length} OF 8`, labelStyle(10, '#8ddce3'))
      .setOrigin(0.5).setScrollFactor(0).setDepth(225);
    this.memoryObjects = [shade, title, body, count];
    this.time.delayedCall(2600, () => {
      this.memoryObjects?.forEach((object) => object?.active && object.destroy());
      this.memoryObjects = null;
    });
  }

  togglePause() {
    if (this.optionsState) return;
    if (this.gamePaused) this.closePause();
    else this.openPause();
  }

  openPause() {
    this.gamePaused = true;
    this.physics.pause();
    this.tweens.pauseAll();
    this.endGrapple();
    this.drawPauseMenu();
  }

  closePause() {
    this.closeModal();
    this.gamePaused = false;
    this.physics.resume();
    this.tweens.resumeAll();
  }

  drawPauseMenu() {
    this.closeModal();
    const existing = new Set(this.children.list);
    this.add.rectangle(640, 360, 1280, 720, palette.void, 0.72).setScrollFactor(0).setDepth(300).setInteractive();
    panel(this, 430, 100, 420, 520, 0.99, 301).setScrollFactor(0);
    this.add.text(470, 136, 'Paused', titleStyle(40)).setScrollFactor(0).setDepth(304);
    this.add.text(470, 187, 'The dream waits, but it does not sleep.', textStyle(11)).setScrollFactor(0).setDepth(304);
    [
      ['Resume', () => this.closePause(), true],
      ['Save Game', () => this.openSaveSlots(), false],
      ['Load Game', () => this.openLoadSlots(), false],
      ['Options', () => this.openPauseOptions(), false],
      ['Main Menu', () => this.returnToTitle(), false],
    ].forEach(([label, action, primary], index) => {
      button(this, 470, 240 + index * 54, 340, label, action, { primary, depth: 305 }).forEach((object) => object.setScrollFactor(0));
    });
    this.captureModal(existing);
    this.modalObjects.forEach((object) => object.setScrollFactor?.(0));
  }

  openPauseOptions() {
    this.openOptions(() => this.drawPauseMenu());
    this.modalObjects.forEach((object) => object.setScrollFactor?.(0));
  }

  openSaveSlots() {
    this.drawSlotMenu('Save Game', 'Choose a memory to overwrite.', 'save');
  }

  openLoadSlots() {
    this.drawSlotMenu('Load Game', 'Choose a memory to resume.', 'load');
  }

  drawSlotMenu(title, subtitle, mode) {
    this.closeModal();
    const existing = new Set(this.children.list);
    this.add.rectangle(640, 360, 1280, 720, palette.void, 0.74).setScrollFactor(0).setDepth(300).setInteractive();
    panel(this, 350, 95, 580, 530, 0.99, 301).setScrollFactor(0);
    this.add.text(390, 130, title, titleStyle(36)).setScrollFactor(0).setDepth(304);
    this.add.text(390, 177, subtitle, textStyle(11)).setScrollFactor(0).setDepth(304);
    SAVE_SLOTS.forEach((slot, index) => {
      const state = loadSlot(slot);
      const info = saveInfo(state, slot);
      const enabled = mode === 'save' || Boolean(info);
      const row = this.add.rectangle(390, 225 + index * 88, 500, 70, enabled ? palette.panelLight : palette.ink, enabled ? 0.5 : 0.7)
        .setOrigin(0).setScrollFactor(0).setDepth(304).setStrokeStyle(1, palette.pale, enabled ? 0.2 : 0.08);
      this.add.text(408, 242 + index * 88, `SLOT ${slot}`, labelStyle(11, enabled ? '#eee7fa' : '#70677f')).setScrollFactor(0).setDepth(305);
      this.add.text(500, 239 + index * 88, info ? `${realms[info.realm].name}\n${info.fragments}/8 memories · ${info.instability}% instability` : 'Empty memory',
        textStyle(9, enabled ? '#c8bed7' : '#70677f')).setScrollFactor(0).setDepth(305);
      const action = () => mode === 'save' ? this.saveManual(slot) : this.loadManual(slot);
      button(this, 775, 239 + index * 88, 95, mode === 'save' ? (info ? 'Overwrite' : 'Save') : 'Load', action,
        { enabled, depth: 306 }).forEach((object) => object.setScrollFactor(0));
      if (enabled) row.setInteractive({ useHandCursor: true }).on('pointerdown', action);
    });
    button(this, 390, 535, 155, 'Back', () => this.drawPauseMenu(), { depth: 305 }).forEach((object) => object.setScrollFactor(0));
    button(this, 565, 535, 155, 'Resume', () => this.closePause(), { primary: true, depth: 305 }).forEach((object) => object.setScrollFactor(0));
    this.captureModal(existing);
    this.modalObjects.forEach((object) => object.setScrollFactor?.(0));
  }

  saveManual(slot) {
    this.syncState();
    saveSlot(slot, this.state);
    this.drawSlotMenu('Save Game', `Saved Slot ${slot}.`, 'save');
  }

  loadManual(slot) {
    const state = loadSlot(slot);
    if (!state) return;
    this.closeModal();
    this.scene.restart({ state });
  }

  syncState() {
    this.state.health = this.state.health ?? 100;
    this.state.lucid = this.state.lucid ?? 100;
    this.state.realmIndex = this.realmIndex;
  }

  saveProgress(show = false) {
    this.syncState();
    saveAuto(this.state);
    if (show) this.showMessage('AUTOSAVED', 450);
  }

  returnToTitle() {
    this.syncState();
    saveAuto(this.state);
    if (this.hud) this.hud.innerHTML = '';
    this.physics.world.gravity.y = 1250;
    this.scene.start('TitleScene');
  }

  showEnding() {
    this.openPause();
    this.closeModal();
    const existing = new Set(this.children.list);
    this.add.rectangle(640, 360, 1280, 720, 0x05030a, 0.9).setScrollFactor(0).setDepth(320).setInteractive();
    this.add.circle(640, 235, 95, 0xe8f7f6, 0.72).setScrollFactor(0).setDepth(321);
    this.add.text(640, 352, 'YOU REMEMBER WAKING', titleStyle(52)).setOrigin(0.5).setScrollFactor(0).setDepth(322);
    this.add.text(640, 420, 'Lucidity was never escape. It was choosing to remember and still wake.', textStyle(14, '#d1c6dd')).setOrigin(0.5).setScrollFactor(0).setDepth(322);
    button(this, 500, 492, 280, 'Return to Main Menu', () => this.returnToTitle(), { primary: true, depth: 323 })
      .forEach((object) => object.setScrollFactor(0));
    this.captureModal(existing);
  }
}
