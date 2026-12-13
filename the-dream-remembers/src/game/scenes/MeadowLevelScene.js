import Phaser from 'phaser';
import BaseScene from './BaseScene.js';
import { preloadSprites, createPlayerSprite } from '../assets/sprites.js';
import {
  createMonsterAnimator, createPlayerAnimator, faceSprite, flashActor, selectPlayerAnimation,
} from '../systems/actorAnimation.js';
import { migrateDreamState } from '../systems/dream.js';
import {
  createParallaxBackground,
  createRestingFlower,
  createRevealAnchor as createMeadowRevealAnchor,
  createSpikeThorns,
  setFloatingFlowerPlatformRevealed,
} from '../systems/MoonlitMeadowTileset.js';
import { saveAuto } from '../systems/save.js';
import { labelStyle, palette, textStyle, titleStyle } from '../ui/drawing.js';

const PLAYER_SPEED = 280;
const JUMP_SPEED = 510;
const COYOTE_MS = 150;
const JUMP_BUFFER_MS = 160;
const JUMP_CUT_VELOCITY = -210;
const OPENING_ROOM_END_X = 2040;

function createMeadowGauntlet() {
  const platforms = [
    // VI · Forgotten Orchard: lower root road plus a harder revealed canopy route.
    [4300, 640, 2460, 80, 'solid'],
    [4485, 535, 150, 18, 'hidden'], [4715, 490, 145, 18, 'hidden'], [4945, 445, 150, 18, 'hidden'],
    [5200, 400, 155, 18, 'flower'], [5485, 430, 170, 18, 'flower'], [5755, 475, 165, 18, 'flower'],
    [6000, 430, 180, 18, 'hidden'],

    // VII · Silent Pond: descend into the basin, cross moonlight, then climb out.
    [6760, 640, 2400, 80, 'solid'],
    [7060, 550, 190, 18, 'moon'], [7280, 530, 190, 18, 'moon'],
    [7500, 515, 190, 18, 'moon'], [7720, 550, 190, 18, 'moon'],
    [8260, 510, 170, 18, 'flower'], [8495, 465, 170, 18, 'flower'],

    // VIII · Windflower Rise: the level's true vertical ascent, then a controlled descent.
    [9160, 640, 2680, 80, 'solid'],
    [9440, 600, 165, 18, 'petal'], [9655, 535, 165, 18, 'petal'],
    [9875, 465, 165, 18, 'petal'], [10110, 405, 175, 18, 'hidden'], [10350, 460, 180, 18, 'flower'],
    [10680, 540, 170, 18, 'solid'], [11020, 500, 155, 18, 'petal'], [11265, 530, 155, 18, 'petal'],

    // IX · Faceless Garden Reprise: loop through shrine, roots, bridge, and ambush.
    [11840, 640, 2160, 80, 'solid'],
    [12035, 540, 180, 18, 'moon'], [12315, 485, 180, 18, 'flower'],
    [12600, 540, 185, 18, 'hidden'], [13080, 500, 200, 18, 'moon'],
    [13380, 525, 160, 18, 'petal'],

    // X · The Last Meadow: final loop using every learned traversal language.
    [14000, 640, 2400, 80, 'solid'], [14280, 555, 180, 18, 'flower'],
    [14500, 525, 180, 18, 'moon'], [14720, 480, 180, 18, 'hidden'],
    [14955, 505, 180, 18, 'petal'], [15185, 545, 180, 18, 'moon'],
  ];
  const hazards = [
  ];
  const rooms = [
    [5000, 'VI · FORGOTTEN ORCHARD'],
    [7540, 'VII · SILENT POND'],
    [10180, 'VIII · WINDFLOWER RISE'],
    [12640, 'IX · FACELESS GARDEN REPRISE'],
    [14920, 'X · THE LAST MEADOW'],
  ];
  const enemies = [
    { x: 6120, y: 565, type: 'faceless', health: 1 },
    { x: 8720, y: 565, type: 'hand', health: 1 },
    { x: 11980, y: 565, type: 'faceless', health: 1, requiredForGate: true },
    { x: 12480, y: 565, type: 'hand', health: 1, requiredForGate: true },
    { x: 13220, y: 565, type: 'mask', health: 1, requiredForGate: true },
    { x: 15470, y: 565, type: 'faceless', health: 1, requiredForGate: true },
    { x: 15620, y: 565, type: 'hand', health: 1, requiredForGate: true },
  ];
  const checkpoints = [
    { x: 6320, y: 540 },
    { x: 8840, y: 570 },
    { x: 11600, y: 570 },
    { x: 13720, y: 570 },
  ];
  const width = 16400;
  return {
    width,
    gateX: width - 760,
    memoryX: width - 470,
    exitX: width - 160,
    platforms: [...platforms, [width - 860, 640, 860, 80, 'solid']],
    hazards,
    rooms,
    enemies,
    checkpoints,
  };
}

const meadowGauntlet = createMeadowGauntlet();
const WORLD_WIDTH = meadowGauntlet.width;
const MEADOW_ARENA_GATE_X = meadowGauntlet.gateX;
const MEADOW_MEMORY_X = meadowGauntlet.memoryX;
const MEADOW_EXIT_X = meadowGauntlet.exitX;

const floorMaterialByMood = {
  sleeping: { key: 'floor-sleeping-meadow', scale: 0.27, yOffset: 40, alpha: 0.9, tint: 0xffffff },
  broken: { key: 'floor-broken-moonstone', scale: 0.25, yOffset: 50, alpha: 0.92, tint: 0xffffff },
  moon: { key: 'floor-pond-orchard-root', scale: 0.26, yOffset: 50, alpha: 0.86, tint: 0xcdf7ff },
  garden: { key: 'floor-corrupt-thorns', scale: 0.25, yOffset: 44, alpha: 0.72, tint: 0x8e7897 },
  memory: { key: 'floor-sleeping-meadow', scale: 0.26, yOffset: 38, alpha: 0.86, tint: 0xf4fff0 },
  orchard: { key: 'floor-pond-orchard-root', scale: 0.27, yOffset: 52, alpha: 0.9, tint: 0xe8d28d },
  pond: { key: 'floor-pond-orchard-root', scale: 0.27, yOffset: 52, alpha: 0.86, tint: 0xbfeaff },
  wind: { key: 'floor-sleeping-meadow', scale: 0.26, yOffset: 38, alpha: 0.84, tint: 0xd8f5d7 },
  corrupt: { key: 'floor-corrupt-thorns', scale: 0.3, yOffset: 52, alpha: 0.95, tint: 0xff6b9b },
  finale: { key: 'floor-broken-moonstone', scale: 0.26, yOffset: 52, alpha: 0.86, tint: 0xd9edf0 },
};

const levelOneRoomArt = [
  {
    id: 'sleeping-flowers', index: 'I', center: 640, start: 0, end: 1140,
    accent: 0xf6d0ff, secondary: 0xcffff2, terrain: 0x315f55, mood: 'sleeping',
    foreground: 'flowers', sky: 'halo',
  },
  {
    id: 'broken-step', index: 'II', center: 1460, start: 1140, end: 2040,
    accent: 0xd9edf0, secondary: 0xbfc7d8, terrain: 0x4a5661, mood: 'broken',
    foreground: 'rubble', sky: 'ruins',
  },
  {
    id: 'pull-the-moon', index: 'III', center: 2320, start: 2040, end: 3290,
    accent: 0x9fd7f0, secondary: 0xe9fff7, terrain: 0x355e6a, mood: 'moon',
    foreground: 'reeds', sky: 'moon',
  },
  {
    id: 'faceless-garden', index: 'IV', center: 2860, start: 2500, end: 3290,
    accent: 0xb28caf, secondary: 0x243047, terrain: 0x26334b, mood: 'garden',
    foreground: 'vines', sky: 'watching',
  },
  {
    id: 'field-kept', index: 'V', center: 3780, start: 3290, end: 4300,
    accent: 0xf7fff8, secondary: 0xf6d0ff, terrain: 0x506f62, mood: 'memory',
    foreground: 'flowers', sky: 'quiet',
  },
  {
    id: 'forgotten-orchard', index: 'VI', center: 5480, start: 4300, end: 6760,
    accent: 0xe8c66f, secondary: 0xbfe0d2, terrain: 0x31563e, mood: 'orchard',
    foreground: 'branches', sky: 'canopy',
  },
  {
    id: 'silent-pond', index: 'VII', center: 7900, start: 6760, end: 9160,
    accent: 0x90d8ef, secondary: 0xd9edf0, terrain: 0x244f5f, mood: 'pond',
    foreground: 'reeds', sky: 'mist',
  },
  {
    id: 'windflower-rise', index: 'VIII', center: 10380, start: 9160, end: 11840,
    accent: 0xd3f2d5, secondary: 0xf6d0ff, terrain: 0x4e6f5c, mood: 'wind',
    foreground: 'stems', sky: 'wind',
  },
  {
    id: 'faceless-reprise', index: 'IX', center: 12780, start: 11840, end: 14000,
    accent: 0xe76572, secondary: 0x35445f, terrain: 0x251b2b, mood: 'corrupt',
    foreground: 'vines', sky: 'corrupt',
  },
  {
    id: 'last-meadow', index: 'X', center: 15180, start: 14000, end: WORLD_WIDTH,
    accent: 0xd9edf0, secondary: 0xf7fff8, terrain: 0x5b6670, mood: 'finale',
    foreground: 'branches', sky: 'fracture',
  },
];

const platformDefs = [
  [0, 640, 2040, 80, 'solid'],
  [900, 540, 245, 18, 'flower'],
  [1115, 500, 205, 18, 'hidden'],
  [1335, 470, 205, 18, 'hidden'],
  [1545, 455, 220, 18, 'flower'],
  [1665, 585, 190, 18, 'solid'],
  [2050, 575, 225, 18, 'moon'],
  [2290, 545, 225, 18, 'moon'],
  [2465, 565, 225, 18, 'moon'],
  [2040, 640, 360, 80, 'solid'],
  [2660, 600, 150, 18, 'solid'],
  [2760, 640, 530, 80, 'solid'],
  [2680, 545, 165, 18, 'solid'],
  [2985, 505, 190, 18, 'solid'],
  [3060, 640, 230, 80, 'solid'],
  [3290, 640, 1010, 80, 'solid'],
  ...meadowGauntlet.platforms,
];

const hazardDefs = [
  [690, 620, 145, 42, { visualX: 762, visualY: 650, visualWidth: 145, tutorialOnly: true }],
  [1165, 620, 95, 42, { visualX: 1212, visualY: 650, visualWidth: 95, tutorialOnly: true }],
  ...meadowGauntlet.hazards,
];

export default class MeadowLevelScene extends BaseScene {
  constructor() {
    super('MeadowLevelScene');
  }

  init(data) {
    this.state = migrateDreamState(data.state);
    this.state.location = 'meadow-level';
    this.state.health = 100;
    this.state.lucid = 100;
    this.levelComplete = false;
    this.dying = false;
    this.flowersRevealed = false;
    this.moonPulled = false;
    this.memoryFound = false;
    this.arenaCleared = false;
    this.secretFound = false;
    this.fractureOpened = false;
    this.deathsThisRun = 0;
    this.activatedDreamGroups = new Set();
    this.lastGroundedAt = 0;
    this.jumpBufferedUntil = 0;
  }

  preload() {
    preloadSprites(this);
  }

  create() {
    super.create();
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, 720);
    this.createRoomOneEnvironmentAnimations();
    this.drawWorld();
    this.createPlatforms();
    this.createDreamDetails();
    this.createEnemies();
    this.createPlayer();
    this.createInput();
    this.createHud();
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, 720);
    this.cameras.main.startFollow(this.player, true, 0.085, 0.085);
    this.cameras.main.setDeadzone(250, 130);
    this.showRoomTitle('THE MOONLIT PATH', 'Reveal · Traverse · Pull · Survive · Remember');
    saveAuto(this.state);
    this.events.once('shutdown', () => {
      if (this.hud) this.hud.innerHTML = '';
    });
  }

  drawWorld() {
    this.ambientWisps = [];
    this.swayLines = [];
    this.platformVisuals = [];
    this.anchorOrbitals = [];
    this.environmentSprites = [];
    this.foregroundReeds = [];
    this.revealBursts = [];
    this.moonbeamSetpieces = [];
    this.roomLightSources = [];
    this.watchingMotes = [];
    this.roomMistBands = [];
    this.meadowLayers = createParallaxBackground(this, { worldWidth: WORLD_WIDTH });
    this.roomOneBackgroundPlate = this.add.image(800, 360, 'env-forge-room1-background-plate')
      .setDisplaySize(1600, 720)
      .setDepth(-18.92)
      .setAlpha(0.3)
      .setScrollFactor(1);
    this.add.rectangle(WORLD_WIDTH / 2, 235, WORLD_WIDTH, 280, 0x101b34, 0.18).setDepth(-19.8);
    [
      [1200, 0x243858, 0.16, 520, 166],
      [4100, 0x20344f, 0.14, 760, 122],
      [7350, 0x203f55, 0.15, 640, 154],
      [10800, 0x263454, 0.14, 720, 132],
      [14400, 0x303657, 0.15, 680, 150],
    ].forEach(([x, color, alpha, width, height], index) => {
      const hill = this.add.ellipse(x, 515 - index % 2 * 32, width, height, color, alpha).setDepth(-19.4);
      hill.setScrollFactor(0.82);
    });
    [
      [900, 0x284b49, 0.12],
      [3600, 0x364060, 0.13],
      [6850, 0x234e4a, 0.12],
      [10450, 0x2c3c63, 0.13],
      [14500, 0x3d385c, 0.15],
      [17600, 0xc4ece8, 0.13],
    ].forEach(([x, color, alpha]) => {
      this.add.rectangle(x, 510, 2600, 420, color, alpha * 0.46).setDepth(-19);
    });
    this.add.rectangle(WORLD_WIDTH / 2, 510, WORLD_WIDTH, 420, 0x7aa9a5, 0.035).setDepth(-18.8);
    this.moon = this.add.circle(2250, 155, 120, 0xbfe0d2, 0.6).setDepth(-17);
    this.moonRings = [
      this.add.circle(2250, 155, 150, 0xd9edf0, 0.045).setStrokeStyle(2, 0xe9fff7, 0.12).setDepth(-17.2),
      this.add.circle(2220, 132, 34, 0x5f7978, 0.08).setDepth(-16.9),
      this.add.circle(2295, 190, 24, 0xf0fff9, 0.06).setDepth(-16.9),
      this.add.circle(2190, 205, 16, 0x1b303d, 0.08).setDepth(-16.9),
    ];
    this.moonRings.forEach((ring) => {
      ring.offsetX = ring.x - this.moon.x;
      ring.offsetY = ring.y - this.moon.y;
    });
    this.moonBloom = this.add.circle(2250, 155, 20, 0xe7fff6, 0).setDepth(-16.8);
    for (let i = 0; i < 18; i += 1) {
      const wisp = this.add.ellipse(
        Phaser.Math.Between(300, WORLD_WIDTH - 500),
        Phaser.Math.Between(115, 430),
        Phaser.Math.Between(120, 360),
        Phaser.Math.Between(12, 38),
        i % 2 ? 0xaed7ef : 0xbfe0d2,
        Phaser.Math.FloatBetween(0.025, 0.075),
      ).setDepth(-16).setScrollFactor(Phaser.Math.FloatBetween(0.72, 0.94));
      wisp.baseX = wisp.x;
      wisp.baseY = wisp.y;
      wisp.driftSpeed = Phaser.Math.FloatBetween(0.00035, 0.0007);
      wisp.driftWidth = Phaser.Math.Between(18, 64);
      this.ambientWisps.push(wisp);
    }
    for (let i = 0; i < 120; i += 1) {
      this.add.circle(
        Phaser.Math.Between(0, WORLD_WIDTH),
        Phaser.Math.Between(20, 440),
        Phaser.Math.FloatBetween(0.6, 2.1),
        0xd8eee8,
        Phaser.Math.FloatBetween(0.06, 0.42),
      ).setDepth(-18);
    }
    this.dreamStars = [];
    for (let i = 0; i < 34; i += 1) {
      const star = this.add.star(
        Phaser.Math.Between(4300, WORLD_WIDTH - 800),
        Phaser.Math.Between(70, 330),
        5,
        2,
        Phaser.Math.FloatBetween(5, 9),
        i % 3 === 0 ? 0xe8f8ef : 0xaed7ef,
        0.16,
      ).setDepth(-15);
      this.dreamStars.push(star);
      this.tweens.add({
        targets: star,
        y: star.y + Phaser.Math.Between(-30, 42),
        angle: Phaser.Math.Between(90, 240),
        alpha: Phaser.Math.FloatBetween(0.08, 0.38),
        duration: Phaser.Math.Between(3600, 7600),
        yoyo: true,
        repeat: -1,
      });
    }
    for (let x = 0; x < WORLD_WIDTH; x += 95) {
      const reed = this.add.line(x, 645, 0, 0, Phaser.Math.Between(-12, 12), -Phaser.Math.Between(60, 170), 0xbfe0d2, 0.14)
        .setLineWidth(2).setDepth(-4);
      reed.baseAngle = reed.angle;
      reed.swayPhase = x * 0.017;
      reed.swayAmount = Phaser.Math.FloatBetween(1.2, 3.8);
      this.swayLines.push(reed);
    }
    for (let x = OPENING_ROOM_END_X + 180; x < WORLD_WIDTH - 220; x += 420) {
      const grass = this.createEnvironmentSprite('grass-tuft', x + Phaser.Math.Between(-42, 42), 634, {
        width: Phaser.Math.Between(58, 92),
        height: Phaser.Math.Between(42, 66),
        depth: 0.7,
        alpha: Phaser.Math.FloatBetween(0.28, 0.46),
        motion: 'sway',
        phase: x * 0.013,
        amount: Phaser.Math.FloatBetween(1.4, 3.4),
      });
      if (Math.floor(x / 260) % 2) grass.setFlipX(true);
    }
    this.createSleepingFlowersSignature();
    this.createOpeningForegroundDepth();
    this.createOpeningUpperPathHints();
    this.createBrokenStepSignature();
    this.createLevelOneRoomLandmarks();
    this.createParallaxSetpieces();
    this.createLevelOneArtDirectorPass();
    this.roomLabels = [];
    [
      [420, 'I · SLEEPING FLOWERS'],
      [1220, 'II · THE BROKEN STEP'],
      [1840, 'III · PULL THE MOON'],
      [2820, 'IV · FACELESS GARDEN'],
      [3700, 'V · WHAT THE FIELD KEPT'],
      ...meadowGauntlet.rooms,
    ].forEach(([x, text], index) => {
      const y = 95 + (index % 2) * 26;
      const label = this.add.text(x, y, text, labelStyle(10, '#9ebdb9')).setOrigin(0.5).setAlpha(0.55);
      this.roomLabels.push(label);
    });
  }

  createPlatforms() {
    this.solids = this.physics.add.staticGroup();
    this.flowerPlatforms = [];
    this.moonPlatforms = [];
    this.petalPlatforms = [];
    platformDefs.forEach(([x, y, width, height, type]) => {
      const colors = {
        solid: 0x365c58,
        flower: 0xbfe0d2,
        moon: 0xd9edf0,
        petal: 0x9edbd1,
        hidden: 0x8fd5bf,
      };
      const platform = this.add.rectangle(x + width / 2, y + height / 2, width, height, colors[type], 0)
        .setStrokeStyle(1, 0xd4eee7, 0).setDepth(0.82);
      this.physics.add.existing(platform, true);
      platform.platformType = type;
      platform.dreamGroup = this.getPlatformDreamGroup(x, type);
      platform.home = { x: platform.x, y: platform.y };
      this.solids.add(platform);
      this.decoratePlatform(platform, type, width, height);
      if (type === 'flower') this.flowerPlatforms.push(platform);
      if (type === 'moon') this.moonPlatforms.push(platform);
      if (type === 'hidden') this.flowerPlatforms.push(platform);
      if (type === 'petal') {
        this.petalPlatforms.push(platform);
        platform.collapseTimer = null;
      }
      if (type === 'flower' || type === 'moon' || type === 'hidden') this.setPlatformEnabled(platform, false);
    });

    this.movingPlatform = this.add.rectangle(1468, 555, 105, 18, 0x86c8c0, 0)
      .setStrokeStyle(1, 0xd4eee7, 0).setDepth(2);
    this.physics.add.existing(this.movingPlatform, true);
    this.solids.add(this.movingPlatform);
    this.movingPlatformVisual = this.createUniformPlatformSprite('forge-room2-step-flower-platform', this.movingPlatform.x, this.movingPlatform.y + 19, 172, {
      depth: 2,
      alpha: 0.84,
      motion: 'still',
    });
    this.movingPlatformLip = this.add.line(this.movingPlatform.x, this.movingPlatform.y - 22, -46, 0, 46, 0, 0xf7fff8, 0.56)
      .setLineWidth(3).setDepth(2.25);
    this.tweens.add({
      targets: this.movingPlatform,
      x: 1485,
      y: 470,
      duration: 1700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
      onUpdate: () => {
        this.movingPlatform.body.updateFromGameObject();
        this.movingPlatformVisual.setPosition(this.movingPlatform.x, this.movingPlatform.y + 19);
        this.movingPlatformLip.setPosition(this.movingPlatform.x, this.movingPlatform.y - 22);
      },
    });

    this.hazards = this.physics.add.staticGroup();
    this.tutorialHazards = [];
    hazardDefs.forEach(([x, y, width, height, options = {}]) => {
      const visualX = options.visualX ?? x + width / 2;
      const visualY = options.visualY ?? y;
      const visualWidth = options.visualWidth ?? width;
      this.add.ellipse(visualX, visualY - 22, visualWidth + 38, 16, 0xf2b3b8, 0.14).setDepth(2.35);
      const hazard = this.add.rectangle(x + width / 2, y, width, height, 0xb94365, 0).setDepth(2);
      this.physics.add.existing(hazard, true);
      this.hazards.add(hazard);
      const thornVisual = createSpikeThorns(this, visualX, visualY, visualWidth);
      if (options.tutorialOnly) {
        hazard.tutorialOnly = true;
        hazard.thornVisual = thornVisual;
        this.tutorialHazards.push(hazard);
      }
    });

    this.revealAnchor = this.createAnchor(520, 620, 'REVEAL', 0xf4f2ec, 'reveal-start');
    this.add.ellipse(520, 622, 150, 54, 0x07101b, 0.28).setDepth(4.85);
    this.add.ellipse(520, 620, 116, 40, 0xe9fff7, 0.055).setDepth(4.9);
    this.moonAnchor = this.createAnchor(1760, 620, 'PULL', 0x63c9ea, 'moon-start');
    this.dreamAnchors = [
      this.revealAnchor,
      this.moonAnchor,
      this.createAnchor(4560, 620, 'REVEAL', 0xf4f2ec, 'reveal-orchard'),
      this.createAnchor(6940, 620, 'PULL', 0x63c9ea, 'moon-pond'),
      this.createAnchor(8170, 620, 'REVEAL', 0xf4f2ec, 'reveal-pond'),
      this.createAnchor(9280, 620, 'REVEAL', 0xf4f2ec, 'reveal-rise'),
      this.createAnchor(12080, 620, 'REVEAL', 0xf4f2ec, 'reveal-garden'),
      this.createAnchor(12820, 620, 'PULL', 0x63c9ea, 'moon-garden'),
      this.createAnchor(14120, 620, 'REVEAL', 0xf4f2ec, 'reveal-final'),
      this.createAnchor(14480, 620, 'PULL', 0x63c9ea, 'moon-final'),
    ];
    this.checkpointObjects = [
      { x: 1740, y: 585 },
      { x: 2860, y: 570 },
      { x: 4140, y: 570 },
      ...meadowGauntlet.checkpoints,
    ].map((checkpoint) => {
      const flower = createRestingFlower(this, checkpoint.x, checkpoint.y);
      this.add.text(checkpoint.x, checkpoint.y - 50, 'RESTING FLOWER', labelStyle(8, '#c9f3ef')).setOrigin(0.5).setDepth(6);
      return { ...checkpoint, flower };
    });

    this.arenaGate = this.add.rectangle(MEADOW_ARENA_GATE_X, 360, 18, 560, 0xc5e8df, 0.28)
      .setStrokeStyle(2, 0xe2f8f2, 0.7).setDepth(8);
    this.physics.add.existing(this.arenaGate, true);
    this.solids.add(this.arenaGate);
    this.arenaGateLabel = this.add.text(MEADOW_ARENA_GATE_X - 26, 285, 'THE FIELD WILL NOT RELEASE YOU', labelStyle(8, '#cce8df'))
      .setOrigin(0.5).setAngle(-90).setDepth(8);

    this.memory = this.add.image(MEADOW_MEMORY_X, 540, 'env-memory-flower')
      .setDisplaySize(112, 132)
      .setDepth(7);
    this.physics.add.existing(this.memory, true);
    this.memory.body.setCircle(48, -48, -48);
    this.tweens.add({
      targets: this.memory,
      angle: 360,
      y: 520,
      duration: 2400,
      yoyo: true,
      repeat: -1,
      onUpdate: () => this.memory?.body?.updateFromGameObject(),
    });

    this.exit = this.add.zone(MEADOW_EXIT_X, 540, 150, 170).setDepth(7);
    this.exitVisual = this.add.image(MEADOW_EXIT_X, 540, 'env-exit-fracture')
      .setDisplaySize(156, 168)
      .setAlpha(0.34)
      .setDepth(7);
    this.physics.add.existing(this.exit, true);
    this.add.text(MEADOW_EXIT_X, 452, 'RETURN TO THE MEADOW', labelStyle(9, '#d9edf0')).setOrigin(0.5).setDepth(8);
    this.tweens.add({ targets: this.exitVisual, angle: 360, scale: 1.1, duration: 2800, yoyo: true, repeat: -1 });
  }

  createParallaxSetpieces() {
    [
      [1180, 482, 380, 232, 0.16],
      [5070, 420, 520, 318, 0.28],
      [10340, 392, 470, 286, 0.18],
    ].forEach(([x, y, width, height, alpha], index) => {
      const crown = this.createEnvironmentSprite('orchard-crown', x, y, {
        width,
        height,
        depth: -9,
        alpha,
        motion: 'sway',
        phase: index,
        amount: 0.7,
      });
      crown.setScrollFactor(0.86);
    });
    [
      [2220, 448, 540, 330],
      [7460, 430, 760, 470],
      [14540, 430, 690, 420],
    ].forEach(([x, y, width, height], index) => {
      const arch = this.createEnvironmentSprite('ravine-arch', x, y, {
        width,
        height,
        depth: -10,
        alpha: index === 1 ? 0.3 : 0.14,
        motion: 'sway',
        phase: index * 0.7,
        amount: 0.4,
      });
      arch.setScrollFactor(index === 1 ? 0.9 : 0.76);
    });
    [
      [2820, 535, 420, 210, 0.18],
      [12640, 510, 560, 280, 0.28],
    ].forEach(([x, y, width, height, alpha], index) => {
      this.createEnvironmentSprite('faceless-garden', x, y, {
        width,
        height,
        depth: -1.5,
        alpha,
        motion: 'sway',
        phase: index,
        amount: 0.5,
      });
    });
    this.createEnvironmentSprite('last-meadow-fracture', 15080, 356, {
      width: 420,
      height: 280,
      depth: -2.5,
      alpha: 0.2,
      motion: 'bloom',
      phase: 0,
      amount: 0.018,
    });
  }

  createDreamDetails() {
    this.reactiveFlowers = [];
    for (let x = 180; x < WORLD_WIDTH - 300; x += 360) {
      const roomShift = x > 4300 ? Math.floor((x - 4300) / 2400) : 0;
      const color = x > MEADOW_MEMORY_X - 650 ? 0xd9edf0 : roomShift % 3 === 1 ? 0xb8e4ff : 0xbfe0d2;
      const flower = this.add.star(x, 622, 6, 4, 11, color, 0.12).setDepth(4).setScale(0.35);
      this.reactiveFlowers.push(flower);
    }
    this.butterflies = Array.from({ length: 14 }, (_, index) => {
      const wing = this.add.ellipse(650 + index * 38, 540 + (index % 3) * 18, 10, 4, 0xc6fff6, 0).setDepth(6);
      this.tweens.add({
        targets: wing,
        x: wing.x + Phaser.Math.Between(40, 160),
        y: wing.y - Phaser.Math.Between(20, 85),
        angle: 360,
        duration: Phaser.Math.Between(2400, 4200),
        yoyo: true,
        repeat: -1,
      });
      return wing;
    });
    this.fireflies = Array.from({ length: 34 }, (_, index) => {
      const x = Phaser.Math.Between(90, OPENING_ROOM_END_X - 120);
      const mote = this.add.circle(
        x,
        Phaser.Math.Between(360, 610),
        Phaser.Math.FloatBetween(1.4, 2.8),
        index % 4 ? 0xcffff2 : 0xf6d0ff,
        Phaser.Math.FloatBetween(0.18, 0.42),
      ).setDepth(5.4);
      mote.baseX = mote.x;
      mote.baseY = mote.y;
      mote.motionPhase = index * 0.73;
      mote.scatterUntil = 0;
      return mote;
    });
    this.dreamMoths = Array.from({ length: 9 }, (_, index) => this.createEnvironmentSprite('dream-moth', OPENING_ROOM_END_X + 360 + index * 1320, 430 + (index % 4) * 32, {
      width: 38 + (index % 3) * 8,
      height: 28 + (index % 3) * 6,
      depth: 5,
      alpha: 0.28,
      motion: 'flutter',
      phase: index * 0.9,
      amount: 10 + (index % 4) * 3,
    }));
    this.impossibleTrees = [
      this.createImpossibleTree(1180, 228, 130, true),
      this.createImpossibleTree(5200, 250, 160, false),
      this.createImpossibleTree(9100, 205, 190, true),
      this.createImpossibleTree(13200, 230, 175, false),
    ];
    this.createRoomLandmarks();
    this.distantWatchers = [3350, 7420, 11880, 15820].map((x, index) => {
      const body = this.add.ellipse(x, 500, 38, 88, 0x07101b, 0.22).setDepth(-2);
      const head = this.add.circle(x, 446, 18, 0xdde8ee, index === 0 ? 0.08 : 0.12).setDepth(-1);
      const eye = this.add.rectangle(x, 446, 24, 3, 0x162537, 0.42).setDepth(0);
      return [body, head, eye];
    }).flat();
    this.fractureLines = [];
    for (let i = 0; i < 9; i += 1) {
      const line = this.add.line(MEADOW_EXIT_X, 295, 0, 0, Phaser.Math.Between(-170, 170), Phaser.Math.Between(-110, 145), 0xd9edf0, 0)
        .setLineWidth(i % 3 === 0 ? 3 : 2).setDepth(5);
      this.fractureLines.push(line);
    }
    this.finalPetals = [];
    for (let i = 0; i < 44; i += 1) {
      const petal = this.add.ellipse(
        Phaser.Math.Between(MEADOW_MEMORY_X - 500, MEADOW_EXIT_X + 300),
        Phaser.Math.Between(500, 650),
        8,
        3,
        0xd9edf0,
        0,
      ).setDepth(6);
      this.finalPetals.push(petal);
    }
    this.secretMemory = this.add.image(6040, 430, 'env-memory-flower')
      .setDisplaySize(74, 88)
      .setTint(0xf1d37f)
      .setDepth(7);
    this.physics.add.existing(this.secretMemory, true);
    this.secretMemory.body.setCircle(30, -30, -30);
    this.createEnvironmentSprite('moonbeam-particles', 6040, 420, {
      width: 128,
      height: 118,
      depth: 6.7,
      alpha: 0.38,
      motion: 'bloom',
      amount: 0.02,
    });
    this.add.text(6040, 388, 'A HUM BENEATH THE ROOTS', labelStyle(8, '#e8c66f')).setOrigin(0.5).setDepth(8).setAlpha(0.45);
    this.tweens.add({
      targets: this.secretMemory,
      y: 410,
      angle: 360,
      duration: 2600,
      yoyo: true,
      repeat: -1,
      onUpdate: () => this.secretMemory?.body?.updateFromGameObject(),
    });
  }

  createRoomOneEnvironmentAnimations() {
    if (!this.textures.exists('env-forge-room1-ambient-animation')) return;
    [
      ['room1-reeds-sway', [0, 1, 2, 3], 5],
      ['room1-tree-branch-sway', [4, 5, 6, 7], 4],
      ['room1-resting-flower', [8, 9, 10, 11], 5],
      ['room1-dream-point', [12, 13, 14, 15], 5],
    ].forEach(([key, frames, frameRate]) => {
      if (this.anims.exists(key)) return;
      this.anims.create({
        key,
        frames: frames.map((frame) => ({ key: 'env-forge-room1-ambient-animation', frame })),
        frameRate,
        repeat: -1,
        yoyo: true,
      });
    });
  }

  createRoomLandmarks() {
    [
      [5200, 585, 520, 34, 0x9ed7bd, 0.08],
      [7540, 622, 820, 42, 0x90d8ef, 0.12],
      [10180, 575, 560, 28, 0xd3f2d5, 0.09],
      [12640, 604, 680, 36, 0x35445f, 0.24],
      [14920, 610, 640, 40, 0xd9edf0, 0.08],
    ].forEach(([x, y, width, height, color, alpha]) => {
      this.add.ellipse(x, y, width, height, color, alpha).setDepth(-3.5);
    });
    for (let x = 4850; x <= 6100; x += 210) {
      this.createEnvironmentSprite('windflower', x, 604, {
        width: 54,
        height: 54,
        depth: 0.8,
        alpha: 0.36,
        motion: 'bloom',
        phase: x * 0.01,
        amount: 0.045,
      });
    }
    [4700, 5350, 6000].forEach((x, index) => {
      this.createEnvironmentSprite('orchard-crown', x, 420 - index * 14, {
        width: 460,
        height: 280,
        depth: -1.8,
        alpha: 0.34,
        motion: 'sway',
        phase: index,
        amount: 1.1,
      });
    });
    for (let x = 7080; x <= 7900; x += 140) {
      this.createEnvironmentSprite('moon-reed', x, 606, {
        width: 36,
        height: 74,
        depth: 0.4,
        alpha: 0.32,
        motion: 'sway',
        phase: x * 0.014,
        amount: 3,
      });
    }
    [7060, 7275, 7490, 7715].forEach((x, index) => {
      const beam = this.add.rectangle(x + 92, 460, 96, 330, 0xd9edf0, 0.04)
        .setDepth(-1.8).setStrokeStyle(1, 0xe9fff7, 0.08);
      beam.baseAlpha = 0.04;
      beam.activeAlpha = 0.18;
      beam.setScale(0.55 + index * 0.08, 1);
      this.moonbeamSetpieces.push(beam);
    });
    for (let x = 9460; x <= 11320; x += 260) {
      this.add.ellipse(x, 592, 46, 14, 0xbfe0d2, 0.12).setDepth(0);
    }
    [9460, 10080, 10860].forEach((x, index) => {
      this.createEnvironmentSprite('hanging-roots', x, 318 + index * 20, {
        width: 160,
        height: 150,
        depth: -2,
        alpha: 0.26,
        motion: 'sway',
        phase: index,
        amount: 1.6,
      });
    });
    [9440, 9880, 10380, 10960].forEach((x, index) => {
      this.createEnvironmentSprite('windflower', x, 540 - index % 2 * 70, {
        width: 84,
        height: 84,
        depth: -0.6,
        alpha: 0.24,
        motion: 'bloom',
        phase: index * 0.7,
        amount: 0.035,
      });
    });
    [12100, 12480, 12980].forEach((x) => {
      this.add.ellipse(x, 568, 54, 94, 0x07101b, 0.1).setDepth(-1);
    });
    this.createEnvironmentSprite('faceless-garden', 12620, 498, {
      width: 680,
      height: 330,
      depth: -1.2,
      alpha: 0.32,
      motion: 'sway',
      phase: 0.5,
      amount: 0.45,
    });
    this.createEnvironmentSprite('last-meadow-fracture', 15020, 382, {
      width: 520,
      height: 350,
      depth: -1.6,
      alpha: 0.32,
      motion: 'bloom',
      phase: 1,
      amount: 0.022,
    });
    this.add.star(14920, 390, 8, 18, 58, 0xd9edf0, 0.08).setDepth(-2);
  }

  createSleepingFlowersSignature() {
    this.createOpeningMeadowBanks();
    this.sleepingFlowerTree = this.createEnvironmentSprite('forge-room1-dream-tree', 170, 478, {
      width: 436,
      height: 482,
      depth: -1,
      alpha: 0.92,
      motion: 'still',
    });
    this.sleepingFlowerTree.setName('sprite-forge-sleeping-flower-tree');
    this.sleepingFlowerBranchOverlay = this.createRoomOneAnimatedSprite('room1-tree-branch-sway', 250, 304, {
      width: 358,
      height: 210,
      depth: -0.82,
      alpha: 0.82,
      startFrame: 4,
    });
    this.sleepingFlowerBranchOverlay.setName('sprite-forge-sleeping-tree-branch-overlay');
    this.sleepingFlowerArch = this.createEnvironmentSprite('forge-moonflower-arch', 1088, 502, {
      width: 330,
      height: 230,
      depth: -1.18,
      alpha: 0.38,
      motion: 'still',
      phase: 0.3,
      amount: 0.008,
    });
    this.sleepingFlowerArch.setName('sprite-forge-moonflower-arch');
    this.sleepingFlowerLandmark = this.createEnvironmentSprite('windflower', 1090, 528, {
      width: 170,
      height: 230,
      depth: -0.58,
      alpha: 0.34,
      motion: 'bloom',
      phase: 0.4,
      amount: 0.018,
    });
    this.sleepingFlowerLandmark.setName('sprite-forge-sleeping-flower-landmark');
    for (let i = 0; i < 7; i += 1) {
      const sleeper = this.createEnvironmentSprite(i % 2 ? 'windflower' : 'grass-tuft', 886 + i * 54, 612 + Math.sin(i * 1.4) * 5, {
        width: i % 2 ? 42 : 52,
        height: i % 2 ? 58 : 42,
        depth: 1.42,
        alpha: 0.32,
        motion: 'sway',
        phase: i * 0.4,
        amount: 1.2,
      });
      if (i % 2) sleeper.setFlipX(true);
    }
    const anchorThread = this.add.line(382, 610, 0, 0, 210, 10, 0xcffff2, 0.18).setLineWidth(2).setDepth(4.7);
    anchorThread.setName('sleeping-tree-reveal-thread');
    const rootTrail = this.add.graphics().setDepth(-0.82);
    rootTrail.lineStyle(8, 0x07101b, 0.4);
    rootTrail.beginPath();
    rootTrail.moveTo(124, 618);
    rootTrail.lineTo(380, 628);
    rootTrail.lineTo(650, 602);
    rootTrail.lineTo(940, 548);
    rootTrail.strokePath();
    rootTrail.lineStyle(2, 0xcffff2, 0.26);
    rootTrail.beginPath();
    rootTrail.moveTo(150, 608);
    rootTrail.lineTo(390, 616);
    rootTrail.lineTo(660, 592);
    rootTrail.lineTo(930, 538);
    rootTrail.strokePath();
    for (let i = 0; i < 15; i += 1) {
      const mote = this.add.circle(190 + i * 54, 606 - Math.sin(i * 0.7) * 34, 2.5, i % 2 ? 0xf6d0ff : 0xcffff2, 0.22)
        .setDepth(-0.7);
      this.tweens.add({
        targets: mote,
        y: mote.y - 18,
        alpha: 0.46,
        duration: 1600 + i * 80,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      });
    }
  }

  createOpeningForegroundDepth() {
    const forgeReeds = this.createEnvironmentSprite('forge-foreground-reeds', 370, 676, {
      width: 760,
      height: 168,
      depth: 22.5,
      alpha: 0.22,
      motion: 'still',
      phase: 0,
      amount: 0.9,
    });
    forgeReeds.setScrollFactor(1.04);
    forgeReeds.reactiveGrass = true;
    this.foregroundReeds.push(forgeReeds);
    const forgeReedsB = this.createEnvironmentSprite('forge-foreground-reeds', 1590, 681, {
      width: 760,
      height: 168,
      depth: 22.5,
      alpha: 0.16,
      motion: 'still',
      phase: 1.3,
      amount: 0.7,
    });
    forgeReedsB.setScrollFactor(1.05);
    forgeReedsB.setFlipX(true);
    forgeReedsB.reactiveGrass = true;
    this.foregroundReeds.push(forgeReedsB);
    [
      [155, 674, 230, 176, 0.2, 1.04, false],
      [460, 678, 270, 190, 0.18, 1.05, true],
      [1295, 680, 260, 184, 0.16, 1.05, false],
      [1840, 682, 250, 176, 0.14, 1.06, true],
    ].forEach(([x, y, width, height, alpha, scroll, flip]) => {
      const reeds = this.createRoomOneAnimatedSprite('room1-reeds-sway', x, y, {
        width,
        height,
        depth: 23.2,
        alpha,
        startFrame: 0,
      });
      reeds.setScrollFactor(scroll);
      reeds.reactiveGrass = true;
      reeds.baseScaleX = reeds.scaleX;
      reeds.baseScaleY = reeds.scaleY;
      if (flip) reeds.setFlipX(true);
      this.foregroundReeds.push(reeds);
    });
  }

  createOpeningUpperPathHints() {
    [
      [790, 515, 230, 88, 0.28],
      [960, 454, 250, 96, 0.24],
      [1135, 392, 290, 112, 0.2],
    ].forEach(([x, y, width, height, alpha], index) => {
      const hint = this.createEnvironmentSprite('forge-upper-path-hint', x, y, {
        width,
        height,
        depth: -0.35,
        alpha,
        motion: 'still',
        phase: index * 0.8,
        amount: 0.018,
      });
      hint.setName('upper-path-flower-hint');
    });
    this.createEnvironmentSprite('forge-upper-path-hint', 1030, 456, {
      width: 360,
      height: 76,
      depth: -0.42,
      alpha: 0.28,
      motion: 'still',
      phase: 0.2,
      amount: 0.012,
    }).setName('sprite-forge-upper-path-hint');
  }

  createBrokenStepSignature() {
    const arch = this.createEnvironmentSprite('forge-room2-distant-arch', 1620, 470, {
      width: 760,
      height: 310,
      depth: -2.2,
      alpha: 0.34,
      motion: 'still',
    });
    arch.setName('sprite-forge-broken-step-distant-arch');
    const stair = this.createEnvironmentSprite('forge-room2-broken-stair', 1650, 486, {
      width: 520,
      height: 380,
      depth: -0.7,
      alpha: 0.62,
      motion: 'still',
    });
    stair.setName('sprite-forge-broken-step-stair');
    const bridge = this.createEnvironmentSprite('forge-room2-broken-bridge', 1445, 522, {
      width: 390,
      height: 106,
      depth: 1.35,
      alpha: 0.88,
      motion: 'still',
    });
    bridge.setName('sprite-forge-broken-step-bridge');
    const rubbleA = this.createEnvironmentSprite('forge-room2-rubble', 1210, 622, {
      width: 330,
      height: 90,
      depth: 1.62,
      alpha: 0.86,
      motion: 'still',
    });
    rubbleA.setName('sprite-forge-broken-step-rubble-a');
    const rubbleB = this.createEnvironmentSprite('forge-room2-rubble', 1870, 622, {
      width: 330,
      height: 90,
      depth: 1.62,
      alpha: 0.72,
      motion: 'still',
    });
    rubbleB.setFlipX(true);
    rubbleB.setName('sprite-forge-broken-step-rubble-b');
    this.add.line(1340, 606, 0, 0, 420, -84, 0xd9edf0, 0.16).setLineWidth(2).setDepth(-0.5);
    this.add.line(1470, 542, 0, 0, 260, -124, 0xf6d0ff, 0.11).setLineWidth(3).setDepth(-0.5);
  }

  createLevelOneRoomLandmarks() {
    [
      ['forge-pull-moon-landmark', 2240, 392, 420, 360, -2.45, 0.44, 0.88],
      ['forge-faceless-garden-landmark', 2875, 500, 520, 300, -1.85, 0.36, 0.94],
      ['forge-field-kept-landmark', 3770, 565, 690, 196, -1.7, 0.38, 0.95],
      ['forge-forgotten-orchard-landmark', 5250, 410, 640, 420, -2.15, 0.36, 0.86],
      ['forge-silent-pond-landmark', 7550, 610, 820, 230, -2.05, 0.42, 0.9],
      ['forge-windflower-rise-landmark', 10160, 430, 600, 520, -2.15, 0.34, 0.9],
      ['forge-faceless-reprise-landmark', 12650, 500, 610, 330, -1.75, 0.42, 0.95],
      ['forge-last-meadow-landmark', 15070, 405, 640, 450, -1.85, 0.46, 0.88],
    ].forEach(([key, x, y, width, height, depth, alpha, scroll], index) => {
      const landmark = this.createEnvironmentSprite(key, x, y, {
        width,
        height,
        depth,
        alpha,
        motion: 'still',
      });
      landmark.setScrollFactor(scroll);
      landmark.setName(`sprite-forge-level-one-landmark-${index}`);
    });
  }

  createLevelOneArtDirectorPass() {
    levelOneRoomArt.forEach((room, index) => {
      this.createRoomSkyStory(room, index);
      this.createRoomTerrainSilhouette(room, index);
      this.createRoomBackdropFill(room, index);
      this.createRoomBackgroundStory(room, index);
      this.createRoomForegroundLayers(room, index);
      this.createRoomLocalLights(room, index);
    });
  }

  createRoomSkyStory(room, index) {
    const span = room.end - room.start;
    const mistColor = room.sky === 'corrupt' ? 0x8a2e57 : room.secondary;
    for (let i = 0; i < 3; i += 1) {
      const mist = this.add.ellipse(
        room.start + span * (0.2 + i * 0.28),
        188 + i * 34 + (index % 2) * 18,
        Phaser.Math.Clamp(span * 0.34, 240, 560),
        28 + i * 7,
        mistColor,
        room.sky === 'corrupt' ? 0.055 : 0.04,
      ).setDepth(-16.4).setScrollFactor(0.68 + i * 0.08);
      mist.baseX = mist.x;
      mist.baseY = mist.y;
      mist.driftSpeed = 0.00028 + i * 0.00008;
      mist.driftWidth = 28 + i * 18;
      this.roomMistBands.push(mist);
    }
    if (room.sky === 'moon' || room.sky === 'fracture' || room.sky === 'halo') {
      const shaftCount = room.sky === 'fracture' ? 6 : 4;
      for (let i = 0; i < shaftCount; i += 1) {
        const shaft = this.add.rectangle(
          room.center - 220 + i * 130,
          345,
          34 + i * 8,
          430,
          0xd9edf0,
          room.sky === 'fracture' ? 0.055 : 0.04,
        ).setDepth(-13.4).setAngle(-10 + i * 3).setScrollFactor(0.78);
        shaft.baseAlpha = shaft.alpha;
        shaft.motionPhase = index + i * 0.6;
        this.roomLightSources.push(shaft);
      }
    }
    if (room.sky === 'wind') {
      for (let i = 0; i < 12; i += 1) {
        const streak = this.add.line(
          room.start + 90 + i * 210,
          190 + (i % 5) * 42,
          -72,
          0,
          92,
          -18,
          0xd3f2d5,
          0.11,
        ).setLineWidth(2).setDepth(-12).setScrollFactor(0.84);
        streak.baseX = streak.x;
        streak.baseY = streak.y;
        streak.motion = 'windLine';
        streak.motionPhase = i * 0.4;
        this.environmentSprites.push(streak);
      }
    }
    if (room.sky === 'watching' || room.sky === 'corrupt') {
      for (let i = 0; i < 6; i += 1) {
        const eye = this.add.ellipse(
          room.start + 160 + i * (span / 6),
          330 + (i % 3) * 42,
          34,
          10,
          room.sky === 'corrupt' ? 0xe76572 : 0xdde8ee,
          room.sky === 'corrupt' ? 0.16 : 0.08,
        ).setDepth(-2.2).setScrollFactor(0.92);
        eye.baseAlpha = eye.alpha;
        this.roomLightSources.push(eye);
      }
    }
  }

  createRoomTerrainSilhouette(room, index) {
    const topY = 635;
    const span = room.end - room.start;
    const mounds = room.id === 'silent-pond' ? 4 : 6;
    for (let i = 0; i < mounds; i += 1) {
      const x = room.start + 96 + (span - 192) * ((i + 0.35) / mounds);
      const key = (i + index) % 3 === 1 ? 'meadow-bank-b' : 'meadow-edge';
      const scale = key === 'meadow-edge' ? 0.62 : 0.58;
      const y = topY + (key === 'meadow-edge' ? 42 : 56) + ((i + index) % 3 === 0 ? -10 : 8);
      const mound = this.createEnvironmentSprite(key, x, y, {
        scale,
        depth: 1.06,
        alpha: room.mood === 'corrupt' ? 0.34 : 0.46,
        motion: 'sway',
        phase: x * 0.006,
        amount: 0.28,
      });
      mound.setTint(room.mood === 'corrupt' ? 0xd18aa2 : 0xffffff);
      if ((i + index) % 2) mound.setFlipX(true);
      this.platformVisuals.push(mound);
    }
    for (let x = room.start + 120; x < room.end - 80; x += 260 + (index % 3) * 38) {
      const root = this.createEnvironmentSprite((Math.floor(x / 260) + index) % 2 ? 'root-lattice' : 'meadow-edge', x, 672 + Math.sin(x * 0.01) * 6, {
        scale: 0.44 + (index % 3) * 0.03,
        depth: 1.14,
        alpha: room.mood === 'corrupt' ? 0.28 : 0.34,
        motion: 'sway',
        phase: x * 0.012,
        amount: 0.22,
      });
      root.setTint(room.mood === 'corrupt' ? 0x8f4a65 : 0xffffff);
      if ((Math.floor(x / 260) + index) % 2) root.setFlipX(true);
      this.platformVisuals.push(root);
      if ((Math.floor(x / 260) + index) % 2 === 0) {
        this.add.circle(x + Phaser.Math.Between(-38, 38), 621, Phaser.Math.Between(3, 7), room.accent, 0.2)
          .setDepth(1.5);
      }
    }
  }

  createRoomBackdropFill(room, index) {
    const span = room.end - room.start;
    const patterns = {
      sleeping: ['windflower', 'grass-tuft', 'hanging-roots'],
      broken: ['ravine-arch', 'broken-stair-chunk', 'fallen-dream-lantern'],
      moon: ['moon-reed', 'pond-ripple', 'moonbeam-particles'],
      garden: ['faceless-garden', 'hanging-vine', 'corrupt-eye-flower'],
      memory: ['clover-mushroom-patch', 'windflower', 'dream-moth'],
      orchard: ['orchard-crown', 'root-overhang', 'hanging-roots'],
      pond: ['moon-reed', 'pond-ripple', 'hanging-roots'],
      wind: ['windflower', 'wind-gust', 'hanging-roots'],
      corrupt: ['faceless-garden', 'corrupt-root-accent', 'corrupt-eye-flower'],
      finale: ['last-meadow-fracture', 'ravine-arch', 'moonbeam-particles'],
    };
    const keys = patterns[room.mood] || patterns.sleeping;
    const count = Math.max(3, Math.floor(span / 520));
    for (let i = 0; i < count; i += 1) {
      const key = keys[i % keys.length];
      const x = room.start + 180 + ((span - 360) * (i + 0.35)) / count;
      const scale = key.includes('landmark') ? 0.6 : key === 'pond-ripple' ? 0.9 : key === 'ravine-arch' || key === 'faceless-garden' || key === 'orchard-crown' ? 0.72 : 0.42;
      const y = key === 'pond-ripple' ? 620 : key === 'moonbeam-particles' || key === 'wind-gust' ? 390 : key === 'hanging-roots' || key === 'hanging-vine' ? 286 : 500 + (i % 3) * 24;
      const alpha = room.mood === 'corrupt' ? 0.24 : key === 'pond-ripple' ? 0.2 : 0.18 + (i % 2) * 0.05;
      const sprite = this.createEnvironmentSprite(key, x, y, {
        scale,
        depth: room.mood === 'corrupt' ? -1.05 : -1.35,
        alpha,
        motion: key === 'pond-ripple' || key === 'moonbeam-particles' || key === 'wind-gust' ? 'bloom' : 'sway',
        phase: index + i * 0.5,
        amount: room.mood === 'corrupt' ? 0.018 : 0.5,
      });
      sprite.setScrollFactor(0.9 + (i % 3) * 0.03);
      if (room.mood === 'corrupt') sprite.setTint(0xe76572);
      else if (room.mood === 'moon' || room.mood === 'pond') sprite.setTint(0xbfeaff);
      else if (room.mood === 'orchard') sprite.setTint(0xe8c66f);
      else if (room.mood === 'finale') sprite.setTint(0xd9edf0);
      if (i % 2) sprite.setFlipX(true);
    }
  }

  createRoomBackgroundStory(room, index) {
    if (room.mood === 'broken') {
      for (let i = 0; i < 5; i += 1) {
        this.add.rectangle(room.center - 330 + i * 160, 520 - i * 34, 118, 18, 0xbfc7d8, 0.14)
          .setAngle(i % 2 ? -8 : 6).setDepth(-1.4);
      }
      [room.center - 220, room.center + 125].forEach((x, chunkIndex) => {
        const chunk = this.createEnvironmentSprite('broken-stair-chunk', x, 570 - chunkIndex * 42, {
          width: 160,
          height: 122,
          depth: -0.95,
          alpha: 0.42,
          motion: 'still',
        });
        chunk.setAngle(chunkIndex ? -6 : 5);
      });
      this.createEnvironmentSprite('fallen-dream-lantern', room.center + 350, 612, {
        width: 92,
        height: 76,
        depth: 1.55,
        alpha: 0.58,
        motion: 'bloom',
        amount: 0.012,
      });
      this.add.line(room.center - 30, 426, -190, 92, 150, -68, 0xd9edf0, 0.12)
        .setLineWidth(7).setDepth(-1.6);
    } else if (room.mood === 'moon') {
      this.add.ellipse(room.center, 658, 860, 76, 0x90d8ef, 0.16).setDepth(-0.4);
      this.add.ellipse(room.center, 674, 720, 32, 0xd9edf0, 0.08).setDepth(0.2);
      this.createEnvironmentSprite('pond-ripple', room.center + 20, 638, {
        width: 500,
        height: 145,
        depth: 0.35,
        alpha: 0.28,
        motion: 'bloom',
        amount: 0.01,
      });
      this.createEnvironmentSprite('moonbeam-particles', room.center + 120, 370, {
        width: 210,
        height: 220,
        depth: -0.65,
        alpha: 0.34,
        motion: 'bloom',
        amount: 0.018,
      });
      for (let i = 0; i < 9; i += 1) {
        const star = this.add.star(room.center - 320 + i * 78, 420 + Math.sin(i) * 40, 5, 3, 10, 0xd9edf0, 0.2)
          .setDepth(-0.6);
        this.tweens.add({ targets: star, angle: 360, alpha: 0.45, duration: 1800 + i * 130, yoyo: true, repeat: -1 });
      }
    } else if (room.mood === 'garden') {
      for (let i = 0; i < 4; i += 1) {
        this.add.rectangle(room.center - 330 + i * 210, 554, 18, 140, 0x07101b, 0.24)
          .setDepth(-0.5);
        this.add.ellipse(room.center - 330 + i * 210, 484, 96, 34, 0xb28caf, 0.1)
          .setDepth(-0.45);
      }
      this.add.circle(room.center + 130, 575, 58, 0x9ebdb9, 0.08).setStrokeStyle(4, 0x9ebdb9, 0.16).setDepth(-0.4);
      this.createEnvironmentSprite('corrupt-eye-flower', room.center + 210, 585, {
        width: 116,
        height: 118,
        depth: 0.72,
        alpha: 0.42,
        motion: 'bloom',
        amount: 0.012,
      });
    } else if (room.mood === 'memory') {
      for (let x = room.start + 40; x < room.end; x += 34) {
        const sleeper = this.add.ellipse(x, 617 + Math.sin(x * 0.05) * 10, 26, 8, x % 3 ? 0xf6d0ff : 0xf7fff8, 0.22)
          .setRotation(Math.sin(x) * 0.45).setDepth(1.42);
        sleeper.baseAlpha = sleeper.alpha;
        this.roomLightSources.push(sleeper);
      }
      [room.start + 170, room.center + 70, room.end - 160].forEach((x, patchIndex) => {
        const patch = this.createEnvironmentSprite('clover-mushroom-patch', x, 616, {
          width: 98,
          height: 82,
          depth: 1.65,
          alpha: 0.48,
          motion: 'bloom',
          phase: patchIndex,
          amount: 0.014,
        });
        if (patchIndex % 2) patch.setFlipX(true);
      });
    } else if (room.mood === 'orchard') {
      [room.center - 620, room.center - 190, room.center + 260, room.center + 650].forEach((x, branchIndex) => {
        const branch = this.add.line(x, 270 + branchIndex * 18, -260, 0, 220, 58, 0x07101b, 0.34)
          .setLineWidth(14).setDepth(-1.15);
        branch.baseX = branch.x;
        branch.baseY = branch.y;
        branch.motion = 'sway';
        branch.motionAmount = 0.45;
        branch.motionPhase = branchIndex;
        this.environmentSprites.push(branch);
        for (let fruit = 0; fruit < 5; fruit += 1) {
          this.add.circle(x - 170 + fruit * 82, 330 + Math.sin(fruit) * 24, 8, branchIndex % 2 ? 0xe8c66f : 0xbfe0d2, 0.24)
            .setDepth(-0.9);
        }
      });
      this.add.rectangle(room.center + 500, 530, 46, 190, 0x8c6f4b, 0.14).setAngle(-12).setDepth(-0.8);
      [room.center - 410, room.center + 500].forEach((x, rootIndex) => {
        const root = this.createEnvironmentSprite('root-overhang', x, 608, {
          width: 210,
          height: 140,
          depth: 0.88,
          alpha: 0.38,
          motion: 'sway',
          phase: rootIndex * 0.5,
          amount: 0.28,
        });
        if (rootIndex) root.setFlipX(true);
      });
    } else if (room.mood === 'pond') {
      this.add.ellipse(room.center, 650, 1100, 124, 0x90d8ef, 0.18).setDepth(-0.5);
      this.add.ellipse(room.center, 680, 920, 46, 0xd9edf0, 0.1).setDepth(0.15);
      this.createEnvironmentSprite('pond-ripple', room.center, 635, {
        width: 720,
        height: 190,
        depth: 0.42,
        alpha: 0.34,
        motion: 'bloom',
        amount: 0.012,
      });
      for (let i = 0; i < 16; i += 1) {
        this.add.ellipse(room.center - 470 + i * 62, 626 + Math.sin(i) * 12, 34, 6, 0xf7fff8, 0.16)
          .setDepth(0.55);
      }
    } else if (room.mood === 'wind') {
      for (let i = 0; i < 9; i += 1) {
        const stem = this.add.line(room.center - 600 + i * 150, 658, 0, 0, Phaser.Math.Between(-40, 40), -Phaser.Math.Between(250, 520), 0xbfe0d2, 0.19)
          .setLineWidth(8).setDepth(-0.75);
        stem.baseX = stem.x;
        stem.baseY = stem.y;
        stem.motion = 'sway';
        stem.motionAmount = 0.9;
        stem.motionPhase = i * 0.4;
        this.environmentSprites.push(stem);
        this.add.ellipse(stem.x + Phaser.Math.Between(-30, 30), 230 + (i % 4) * 45, 130, 34, i % 2 ? 0xf6d0ff : 0xd3f2d5, 0.15)
          .setRotation(i * 0.2).setDepth(-0.65);
      }
      [room.center - 380, room.center + 120, room.center + 520].forEach((x, gustIndex) => {
        const gust = this.createEnvironmentSprite('wind-gust', x, 395 - gustIndex * 38, {
          width: 230,
          height: 145,
          depth: -0.45,
          alpha: 0.36,
          motion: 'windLine',
          phase: gustIndex * 0.5,
          amount: 8,
        });
        gust.setScrollFactor(0.95);
      });
    } else if (room.mood === 'corrupt') {
      for (let x = room.start + 100; x < room.end - 80; x += 180) {
        this.add.line(x, 646, 0, 0, Phaser.Math.Between(-80, 80), -Phaser.Math.Between(90, 170), 0x2b0714, 0.52)
          .setLineWidth(6).setDepth(0.78);
        this.add.ellipse(x + 18, 590, 42, 14, 0xe76572, 0.14).setDepth(1.25);
      }
      [room.start + 280, room.center, room.end - 260].forEach((x, eyeIndex) => {
        const eye = this.createEnvironmentSprite(eyeIndex === 1 ? 'corrupt-eye-flower' : 'corrupt-root-accent', x, 596, {
          width: eyeIndex === 1 ? 136 : 154,
          height: eyeIndex === 1 ? 134 : 128,
          depth: 1.35,
          alpha: eyeIndex === 1 ? 0.56 : 0.44,
          motion: 'bloom',
          phase: eyeIndex,
          amount: 0.016,
        });
        if (eyeIndex === 2) eye.setFlipX(true);
      });
    } else if (room.mood === 'finale') {
      for (let i = 0; i < 7; i += 1) {
        this.add.triangle(room.center - 380 + i * 124, 250 + (i % 3) * 36, 0, -42, 32, 48, -36, 30, 0xd9edf0, 0.12)
          .setDepth(-1.2).setAngle(Phaser.Math.Between(-24, 24));
      }
      this.add.circle(room.center - 80, 190, 94, 0xd9edf0, 0.08).setStrokeStyle(4, 0xf7fff8, 0.12).setDepth(-1.6);
      this.createEnvironmentSprite('exit-fracture', room.center + 160, 300, {
        width: 220,
        height: 245,
        depth: -0.9,
        alpha: 0.32,
        motion: 'bloom',
        amount: 0.016,
      });
    }
    if (index % 2 === 0) {
      this.add.ellipse(room.center + 340, 332, 360, 50, 0xbfe0d2, 0.045).setDepth(-5).setScrollFactor(0.78);
    }
  }

  createRoomForegroundLayers(room, index) {
    const span = room.end - room.start;
    const count = room.foreground === 'flowers' ? 9 : room.foreground === 'reeds' ? 12 : 7;
    for (let i = 0; i < count; i += 1) {
      const x = room.start + 70 + (span - 120) * ((i + 0.25) / count);
      const y = 674 + Math.sin(i * 1.7 + index) * 8;
      if (room.foreground === 'branches') {
        const branch = this.createEnvironmentSprite('foreground-branch', x, y - 108, {
          width: 210 + (i % 3) * 40,
          height: 92 + (i % 2) * 28,
          depth: 23.2,
          alpha: 0.22,
          motion: 'sway',
          phase: i,
          amount: 0.55,
        });
        branch.setScrollFactor(1.04);
        branch.baseX = branch.x;
        branch.baseY = branch.y;
        branch.reactiveGrass = true;
        if (i % 2) branch.setFlipX(true);
        this.foregroundReeds.push(branch);
      } else if (room.foreground === 'vines') {
        const vine = this.createEnvironmentSprite('hanging-vine', x, y - 180, {
          width: 86,
          height: 220 + (i % 3) * 44,
          depth: 23.6,
          alpha: room.mood === 'corrupt' ? 0.32 : 0.24,
          motion: 'sway',
          phase: i * 0.5,
          amount: 1.2,
        });
        vine.setScrollFactor(1.05);
        vine.baseX = vine.x;
        vine.baseY = vine.y;
        vine.reactiveGrass = true;
        if (i % 2) vine.setFlipX(true);
        this.foregroundReeds.push(vine);
      } else {
        const spriteKey = room.foreground === 'reeds' ? 'moon-reed' : room.foreground === 'stems' ? 'windflower' : 'grass-tuft';
        const plant = this.createEnvironmentSprite(spriteKey, x, y, {
          width: room.foreground === 'stems' ? 78 : 64,
          height: room.foreground === 'stems' ? 126 : 92,
          depth: 23.5,
          alpha: room.foreground === 'flowers' ? 0.18 : 0.22,
          motion: 'sway',
          phase: i * 0.4,
          amount: room.foreground === 'stems' ? 3.2 : 2.1,
        });
        plant.setScrollFactor(1.04 + (i % 3) * 0.012);
        plant.reactiveGrass = true;
        if (i % 2) plant.setFlipX(true);
        this.foregroundReeds.push(plant);
      }
    }
  }

  createRoomLocalLights(room, index) {
    const span = room.end - room.start;
    const lights = room.mood === 'memory' || room.mood === 'finale' ? 9 : 5;
    for (let i = 0; i < lights; i += 1) {
      const x = room.start + 100 + (span - 200) * ((i + 0.5) / lights);
      const y = 592 - (i % 3) * 26;
      const glow = this.add.circle(x, y, 30 + (i % 4) * 8, room.accent, room.mood === 'corrupt' ? 0.07 : 0.085)
        .setDepth(4.2);
      glow.baseAlpha = glow.alpha;
      glow.motionPhase = index * 0.8 + i;
      this.roomLightSources.push(glow);
      const mote = this.add.circle(x, y - 18, 3, room.secondary, 0.36).setDepth(5.2);
      mote.baseX = x;
      mote.baseY = y - 18;
      mote.homeX = x;
      mote.homeY = y - 18;
      mote.motionPhase = i * 0.9 + index;
      mote.roomCenter = room.center;
      this.watchingMotes.push(mote);
    }
  }

  createOpeningMeadowBanks() {
    const banks = [
      [170, 681, 'meadow-bank', 0.78, 0.52],
      [545, 660, 'meadow-bank-b', 0.72, 0.46],
      [1040, 691, 'meadow-edge', 0.78, 0.38],
      [1365, 657, 'meadow-bank-b', 0.74, 0.4],
      [1680, 666, 'meadow-bank', 0.7, 0.38],
      [1910, 686, 'meadow-edge', 0.72, 0.36],
    ];
    banks.forEach(([x, y, key, scale, alpha], index) => {
      const bank = this.createEnvironmentSprite(key, x, y, {
        scale,
        depth: 0.92,
        alpha,
        motion: 'sway',
        phase: index * 0.7,
        amount: 0.28,
      });
      if (index % 2) bank.setFlipX(true);
    });
    const rootLine = this.add.graphics().setDepth(1.05);
    rootLine.lineStyle(4, 0x08131c, 0.34);
    [
      [260, 642, 390, 628, 500, 664],
      [1130, 641, 1350, 612, 1660, 648],
      [1580, 644, 1810, 626, 2010, 657],
    ].forEach(([x1, y1, x2, y2, x3, y3]) => {
      rootLine.beginPath();
      rootLine.moveTo(x1, y1);
      rootLine.lineTo(x2, y2);
      rootLine.lineTo(x3, y3);
      rootLine.strokePath();
    });
  }

  createEnvironmentSprite(key, x, y, options = {}) {
    const sprite = this.add.image(x, y, `env-${key}`)
      .setDepth(options.depth ?? 0)
      .setAlpha(options.alpha ?? 0.5);
    if (options.width || options.height) sprite.setDisplaySize(options.width ?? sprite.displayWidth, options.height ?? sprite.displayHeight);
    else if (options.scale) sprite.setScale(options.scale);
    sprite.baseX = x;
    sprite.baseY = y;
    sprite.baseScaleX = sprite.scaleX;
    sprite.baseScaleY = sprite.scaleY;
    sprite.motion = options.motion || 'sway';
    sprite.motionPhase = options.phase || 0;
    sprite.motionAmount = options.amount ?? 2;
    this.environmentSprites.push(sprite);
    return sprite;
  }

  createRoomOneAnimatedSprite(animationKey, x, y, options = {}) {
    const sprite = this.add.sprite(x, y, 'env-forge-room1-ambient-animation', options.startFrame ?? 0)
      .setDepth(options.depth ?? 0)
      .setAlpha(options.alpha ?? 1);
    if (options.width || options.height) sprite.setDisplaySize(options.width ?? sprite.displayWidth, options.height ?? sprite.displayHeight);
    else if (options.scale) sprite.setScale(options.scale);
    sprite.baseX = x;
    sprite.baseY = y;
    sprite.baseScaleX = sprite.scaleX;
    sprite.baseScaleY = sprite.scaleY;
    sprite.motion = 'still';
    if (this.anims.exists(animationKey)) sprite.play(animationKey);
    this.environmentSprites.push(sprite);
    return sprite;
  }

  createImpossibleTree(x, y, height, inverted) {
    const trunk = this.add.line(x, y, 0, 0, 0, inverted ? height : -height, 0x9fbdb8, 0.18)
      .setLineWidth(8).setDepth(-3);
    const crown = this.add.ellipse(x, y + (inverted ? height : -height), 130, 72, 0x91c8bb, 0.1).setDepth(-4);
    const roots = [];
    for (let i = -2; i <= 2; i += 1) {
      roots.push(this.add.line(x, y, 0, 0, i * 26, inverted ? -44 : 44, 0xbfe0d2, 0.13).setLineWidth(3).setDepth(-2));
    }
    return [trunk, crown, ...roots];
  }

  getPlatformDreamGroup(x, type) {
    if (type === 'flower' || type === 'hidden') {
      if (x < 1550) return 'reveal-start';
      if (x >= 4300 && x < 6400) return 'reveal-orchard';
      if (x >= 6760 && x < 9160) return 'reveal-pond';
      if (x >= 9160 && x < 11840) return 'reveal-rise';
      if (x >= 11800 && x < 13700) return 'reveal-garden';
      if (x >= 14000) return 'reveal-final';
      return 'reveal-start';
    }
    if (type === 'moon') {
      if (x < 2500) return 'moon-start';
      if (x >= 6760 && x < 8900) return 'moon-pond';
      if (x >= 11800 && x < 13700) return 'moon-garden';
      if (x >= 14000) return 'moon-final';
      return 'moon-start';
    }
    return null;
  }

  getRoomArtAt(x) {
    return levelOneRoomArt.find((room) => x >= room.start && x < room.end)
      || levelOneRoomArt[levelOneRoomArt.length - 1];
  }

  createChunkedFloor(platform, width, height, trackVisual) {
    const room = this.getRoomArtAt(platform.x);
    const material = floorMaterialByMood[room.mood] || floorMaterialByMood.sleeping;
    const top = platform.y - height / 2;
    const keyA = material.key;
    const keyB = material.altKey || material.key;
    const frame = this.textures.getFrame(`env-${keyA}`);
    const chunkWidth = Math.max(120, (frame?.width || 320) * material.scale * 0.74);
    const start = platform.x - width / 2 + chunkWidth / 2 - 10;
    const end = platform.x + width / 2 - chunkWidth / 2 + 10;
    const chunkCount = Math.max(1, Math.ceil(width / chunkWidth));
    for (let i = 0; i < chunkCount; i += 1) {
      const x = chunkCount === 1 ? platform.x : Phaser.Math.Clamp(start + i * chunkWidth, start, end);
      const key = i % 3 === 1 ? keyB : keyA;
      const scale = key === keyB && keyB !== keyA ? material.scale * 0.82 : material.scale;
      const chunk = this.createEnvironmentSprite(key, x, top + material.yOffset + Math.sin((x + i) * 0.009) * 4, {
        scale,
        depth: room.mood === 'corrupt' ? 1.34 : 1.28,
        alpha: material.alpha,
        motion: room.mood === 'corrupt' ? 'bloom' : 'sway',
        phase: x * 0.004 + i * 0.6,
        amount: room.mood === 'corrupt' ? 0.012 : 0.2,
      });
      chunk.setTint(material.tint);
      if ((i + Math.floor(platform.x / 300)) % 2) chunk.setFlipX(true);
      trackVisual(chunk, material.alpha);
    }
    this.decorateFloorMaterial(platform, width, height, room, material, trackVisual);
  }

  decorateFloorMaterial(platform, width, height, room, material, trackVisual) {
    const top = platform.y - height / 2;
    const spacing = room.mood === 'corrupt' ? 150 : 190;
    for (let offset = -width / 2 + 72; offset < width / 2 - 20; offset += spacing) {
      let key = 'grass-tuft';
      let scale = 0.18;
      let alpha = 0.42;
      let yOffset = -8;
      let tint = material.tint;
      if (room.mood === 'broken') {
        key = 'broken-stair-chunk';
        scale = 0.24;
        alpha = 0.34;
        yOffset = 12;
      } else if (room.mood === 'moon' || room.mood === 'pond') {
        key = 'moon-reed';
        scale = 0.22;
        alpha = 0.36;
        yOffset = -18;
      } else if (room.mood === 'orchard') {
        key = 'root-overhang';
        scale = 0.28;
        alpha = 0.38;
        yOffset = 22;
      } else if (room.mood === 'wind') {
        key = 'windflower';
        scale = 0.24;
        alpha = 0.38;
        yOffset = -18;
      } else if (room.mood === 'corrupt' || room.mood === 'garden') {
        key = 'corrupt-root-accent';
        scale = 0.26;
        alpha = room.mood === 'corrupt' ? 0.56 : 0.34;
        yOffset = 8;
        tint = room.mood === 'corrupt' ? 0xff6b8e : 0x9b7cab;
      } else if (room.mood === 'finale') {
        key = 'last-meadow-fracture';
        scale = 0.22;
        alpha = 0.28;
        yOffset = 2;
      }
      const accent = this.createEnvironmentSprite(key, platform.x + offset, top + yOffset, {
        scale,
        depth: room.mood === 'corrupt' ? 1.58 : 1.5,
        alpha,
        motion: room.mood === 'corrupt' ? 'bloom' : 'sway',
        phase: (platform.x + offset) * 0.01,
        amount: room.mood === 'corrupt' ? 0.014 : 1.1,
      });
      accent.setTint(tint);
      if (Math.floor(offset / spacing) % 2) accent.setFlipX(true);
      trackVisual(accent, alpha);
    }
  }

  createUniformPlatformSprite(key, x, y, desiredWidth, options = {}) {
    const frame = this.textures.getFrame(`env-${key}`);
    const scale = options.scale ?? Phaser.Math.Clamp(desiredWidth / Math.max(1, frame?.width || desiredWidth), 0.18, 1.08);
    return this.createEnvironmentSprite(key, x, y, {
      scale,
      depth: options.depth,
      alpha: options.alpha,
      motion: options.motion,
      phase: options.phase,
      amount: options.amount,
    });
  }

  decoratePlatform(platform, type, width, height) {
    platform.visuals = [];
    const trackVisual = (visual, baseAlpha) => {
      visual.baseAlpha = baseAlpha;
      visual.baseY = visual.y;
      platform.visuals.push(visual);
      this.platformVisuals.push(visual);
      return visual;
    };
    if (type === 'solid') {
      this.createChunkedFloor(platform, width, height, trackVisual);
      if (platform.x < 4300) this.decorateSleepingFlowerBank(platform, width, height, trackVisual);
      if (platform.x >= OPENING_ROOM_END_X) {
        for (let offset = -width / 2 + 46; offset < width / 2; offset += 132) {
          const tuft = this.createEnvironmentSprite('grass-tuft', platform.x + offset, platform.y - height / 2 + 1, {
            width: 54,
            height: 40,
            depth: 1.18,
            alpha: 0.5,
            motion: 'sway',
            phase: (platform.x + offset) * 0.01,
            amount: 2,
          });
          trackVisual(tuft, 0.5);
        }
      }
      return;
    }
    if (type === 'flower' && platform.x < 1550) {
      const key = platform.x >= 980 ? 'forge-room2-step-flower-platform' : 'forge-flower-platform';
      trackVisual(this.createUniformPlatformSprite(key, platform.x, platform.y - height / 2 + 36, width + 78, {
        depth: 1.95,
        alpha: 0.7,
        motion: 'still',
        phase: platform.x * 0.01,
        amount: 0.018,
      }), 0.7);
      trackVisual(this.createSleepingFlowerPad(platform.x, platform.y - 10, width, true), 1);
    } else if (type === 'flower') {
      trackVisual(this.createUniformPlatformSprite('flower-bridge', platform.x, platform.y - height / 2 + 34, width + 70, {
        depth: 1.95,
        alpha: 0.82,
        motion: 'bloom',
        phase: platform.x * 0.01,
        amount: 0.018,
      }), 0.82);
      for (let offset = -width / 2 + 18; offset < width / 2; offset += 34) {
        const blossom = this.createEnvironmentSprite('windflower', platform.x + offset, platform.y - height / 2 - 10, {
          width: 24,
          height: 24,
          depth: 2,
          alpha: 0.34,
          motion: 'bloom',
          phase: (platform.x + offset) * 0.02,
          amount: 0.06,
        });
        blossom.swayPhase = (platform.x + offset) * 0.02;
        blossom.swayAmount = Phaser.Math.FloatBetween(0.6, 1.8);
        trackVisual(blossom, 0.34);
      }
    } else if (type === 'moon') {
      trackVisual(this.createUniformPlatformSprite('moon-bridge', platform.x, platform.y - height / 2 + 30, width + 56, {
        depth: 1.75,
        alpha: 0.44,
        motion: 'bloom',
        phase: platform.x * 0.01,
        amount: 0.025,
      }), 0.44);
    } else if (type === 'petal') {
      trackVisual(this.createUniformPlatformSprite('petal-platform', platform.x, platform.y - height / 2 + 28, width + 60, {
        depth: 1.78,
        alpha: 0.58,
        motion: 'bloom',
        phase: platform.x * 0.01,
        amount: 0.018,
      }), 0.58);
    } else if (type === 'hidden' && platform.x < 1550) {
      trackVisual(this.createUniformPlatformSprite('forge-flower-platform', platform.x, platform.y - height / 2 + 36, width + 78, {
        depth: 1.95,
        alpha: 0.66,
        motion: 'still',
        phase: platform.x * 0.01,
        amount: 0.018,
      }), 0.66);
      trackVisual(this.createSleepingFlowerPad(platform.x, platform.y - 10, width, true), 1);
    } else if (type === 'hidden') {
      trackVisual(this.createUniformPlatformSprite('root-lattice', platform.x, platform.y - height / 2 + 34, width + 70, {
        depth: 1.65,
        alpha: 0.5,
        motion: 'sway',
        phase: platform.x * 0.015,
        amount: 0.5,
      }), 0.5);
      trackVisual(this.createUniformPlatformSprite('hanging-roots', platform.x, platform.y - height / 2 + 44, width + 68, {
        depth: 1.25,
        alpha: 0.34,
        motion: 'sway',
        phase: platform.x * 0.02,
        amount: 0.9,
      }), 0.34);
    }
  }

  decorateSleepingFlowerBank(platform, width, height, trackVisual) {
    const top = platform.y - height / 2;
    for (let offset = -width / 2 + 28; offset < width / 2; offset += 72) {
      const tuft = this.createEnvironmentSprite('grass-tuft', platform.x + offset, top - 12 + Math.sin(offset * 0.06) * 3, {
        width: 44,
        height: 36,
        depth: 1.35,
        alpha: 0.42,
        motion: 'sway',
        phase: (platform.x + offset) * 0.01,
        amount: 1.1,
      });
      if (Math.floor(offset / 72) % 2) tuft.setFlipX(true);
      trackVisual(tuft, 0.42);
      if (Math.floor(offset) % 3 !== 0) {
        trackVisual(this.add.star(platform.x + offset, top - 8, 6, 3, 10, offset % 2 ? 0xf6d0ff : 0xbff7e6, 0.52)
          .setDepth(1.8), 0.52);
      }
    }
  }

  createSleepingFlowerPad(x, y, width, hidden = true) {
    const pad = this.add.container(x, y).setDepth(1.82);
    pad.meadowPlatformKind = 'flower';
    pad.revealedState = !hidden;
    pad.bloomPieces = [];
    pad.ghostPieces = [];
    const bridgeFrame = this.textures.getFrame('env-flower-bridge');
    const bridgeScale = Phaser.Math.Clamp((width + 74) / Math.max(1, bridgeFrame?.width || width + 74), 0.58, 0.92);
    const bridge = this.add.image(0, -5, 'env-flower-bridge')
      .setScale(bridgeScale)
      .setAlpha(hidden ? 0.14 : 0.92);
    bridge.baseAlpha = 0.92;
    pad.bloomPieces.push(bridge);
    pad.add(bridge);
    const glow = this.add.circle(0, -2, 24, 0xbff7e6, hidden ? 0.04 : 0.18);
    glow.setScale((width + 40) / 48, 0.55);
    glow.baseAlpha = 0.18;
    pad.bloomPieces.push(glow);
    pad.addAt(glow, 0);
    for (let offset = -width / 2 + 24; offset < width / 2; offset += 48) {
      const bud = this.createEnvironmentSprite('grass-tuft', x + offset, y - 22 + Math.sin(offset) * 2, {
        width: 28,
        height: 24,
        depth: 1.9,
        alpha: hidden ? 0.1 : 0.42,
        motion: 'sway',
        phase: (x + offset) * 0.02,
        amount: 0.8,
      });
      bud.setPosition(offset, -20 + Math.sin(offset) * 2);
      bud.baseX = bud.x;
      bud.baseY = bud.y;
      if (Math.floor(offset) % 2) bud.setFlipX(true);
      [bud].forEach((piece) => {
        piece.baseAlpha = 0.42;
        pad.bloomPieces.push(piece);
        pad.add(piece);
      });
    }
    for (let offset = -width / 2 + 10; offset <= width / 2; offset += 20) {
      const mote = this.add.circle(offset, Math.sin(offset * 0.05) * 7, 2.2, 0xe9fff7, hidden ? 0.42 : 0.08);
      mote.baseAlpha = 0.42;
      pad.ghostPieces.push(mote);
      pad.add(mote);
    }
    return pad;
  }

  createAnchor(x, y, label, color, group) {
    if (label === 'REVEAL' && group === 'reveal-start') createMeadowRevealAnchor(this, x, y);
    let shrine = null;
    if (group === 'reveal-start') {
      shrine = this.createRoomOneAnimatedSprite('room1-dream-point', x, y + 2, {
        width: 152,
        height: 152,
        depth: 5.35,
        alpha: 0.82,
        startFrame: 12,
      });
      shrine.setName('sprite-forge-dream-point-reveal-anchor');
    }
    const shrineKey = label === 'REVEAL' ? 'dream-reveal-shrine' : 'dream-moon-shrine';
    const shrineSprite = this.createEnvironmentSprite(shrineKey, x, y - 8, {
      width: label === 'REVEAL' ? 132 : 142,
      height: label === 'REVEAL' ? 142 : 134,
      depth: 5.28,
      alpha: group === 'reveal-start' ? 0.58 : 0.76,
      motion: 'bloom',
      phase: x * 0.003,
      amount: 0.015,
    });
    shrineSprite.setName(`sprite-forge-${group}-anchor-shrine`);
    const halo = this.add.circle(x, y, 38, color, 0.08).setStrokeStyle(1, color, 0.28).setDepth(5.8);
    const ring = this.add.circle(x, y, 20, 0x070510, 0.72).setStrokeStyle(4, color, 0.96).setDepth(6);
    const core = this.add.circle(x, y, 6, color, 0.95).setDepth(7);
    const text = this.add.text(x, y - 42, label, labelStyle(8, '#eee8f6')).setOrigin(0.5).setDepth(7).setAlpha(0.52);
    if (label === 'REVEAL') {
      this.add.star(x, y + 21, 7, 6, 24, 0xcff8d8, 0.14).setDepth(5);
      this.add.line(x, y + 44, 0, 0, 0, 46, 0xbfe0d2, 0.22).setLineWidth(3).setDepth(4);
    } else {
      this.add.circle(x - 8, y + 4, 27, 0x9fd7f0, 0.1).setDepth(5);
      this.add.circle(x + 8, y - 1, 27, 0x17243f, 0.72).setDepth(5.2);
    }
    const orbitals = [0, 1, 2].map((index) => {
      const dot = this.add.circle(x, y, 3 + index, color, 0.58 - index * 0.1).setDepth(7);
      dot.anchorX = x;
      dot.anchorY = y;
      dot.orbitRadius = 27 + index * 8;
      dot.orbitSpeed = 0.0012 + index * 0.00035;
      dot.orbitPhase = index * 2.1;
      this.anchorOrbitals.push(dot);
      return dot;
    });
    const glyph = this.add.line(x, y, -12, 0, 12, 0, color, 0.42).setLineWidth(2).setDepth(7);
    glyph.anchorX = x;
    glyph.anchorY = y;
    glyph.orbitSpeed = label === 'REVEAL' ? 0.05 : -0.035;
    this.anchorOrbitals.push(glyph);
    this.tweens.add({ targets: halo, scale: 1.18, alpha: 0.18, duration: 1200, yoyo: true, repeat: -1 });
    this.tweens.add({ targets: ring, scale: 1.2, alpha: 0.64, duration: 1100, yoyo: true, repeat: -1 });
    return {
      x, y, label, group, halo, ring, core, text, orbitals, glyph, shrine, shrineSprite,
    };
  }

  setPlatformEnabled(platform, enabled) {
    const wasEnabled = platform.body.enable;
    platform.body.enable = enabled;
    platform.setAlpha(0);
    platform.visuals?.forEach((visual) => {
      if (visual.meadowPlatformKind === 'flower') {
        setFloatingFlowerPlatformRevealed(this, visual, enabled);
        visual.setAlpha(enabled ? visual.baseAlpha : visual.baseAlpha * 0.48);
      } else {
        visual.setAlpha(enabled ? visual.baseAlpha : visual.baseAlpha * 0.36);
      }
    });
    if (enabled && !wasEnabled) this.spawnRevealBloom(platform);
  }

  spawnRevealBloom(platform) {
    if (!platform || platform.x > WORLD_WIDTH) return;
    const color = platform.platformType === 'moon' ? 0xcff8ff : 0xf6d0ff;
    const burst = this.add.container(platform.x, platform.y - 18).setDepth(6);
    this.revealBursts.push(burst);
    const ring = this.add.ellipse(0, 0, platform.width + 80, 48, color, 0.18)
      .setStrokeStyle(2, 0xf7fff8, 0.38);
    burst.add(ring);
    for (let i = 0; i < 10; i += 1) {
      const angle = (Math.PI * 2 * i) / 10;
      const petal = this.add.ellipse(0, 0, 16, 5, i % 2 ? 0xf6d0ff : 0xcffff2, 0.66)
        .setRotation(angle);
      burst.add(petal);
      this.tweens.add({
        targets: petal,
        x: Math.cos(angle) * Phaser.Math.Between(34, 76),
        y: Math.sin(angle) * Phaser.Math.Between(10, 26) - Phaser.Math.Between(6, 18),
        alpha: 0,
        scale: 0.35,
        duration: 520 + i * 18,
        ease: 'Sine.out',
      });
    }
    this.tweens.add({
      targets: ring,
      alpha: 0,
      scaleX: 1.18,
      scaleY: 1.8,
      duration: 560,
      ease: 'Sine.out',
      onComplete: () => {
        Phaser.Utils.Array.Remove(this.revealBursts, burst);
        burst.destroy();
      },
    });
  }

  activateDreamGroup(group, anchor) {
    if (this.activatedDreamGroups.has(group)) {
      this.showMessage('THE DREAM ALREADY REMEMBERS THIS SHAPE', 650);
      return;
    }
    this.activatedDreamGroups.add(group);
    if (group === 'reveal-start') this.flowersRevealed = true;
    if (group === 'moon-start') this.moonPulled = true;
    const platforms = [...this.flowerPlatforms, ...this.moonPlatforms]
      .filter((platform) => platform.dreamGroup === group);
    platforms.forEach((platform, index) => {
      this.time.delayedCall(index * 90, () => this.setPlatformEnabled(platform, true));
    });
    if (group.startsWith('reveal')) {
      this.wakeFlowers(anchor.x, 900);
      if (group === 'reveal-start') {
        this.tutorialHazards?.forEach((hazard, index) => {
          hazard.body.enable = false;
          if (hazard.thornVisual) {
            this.tweens.add({
              targets: hazard.thornVisual,
              alpha: 0.16,
              y: hazard.thornVisual.y + 18,
              duration: 420 + index * 80,
              ease: 'Sine.inOut',
            });
          }
        });
        this.tweens.add({
          targets: [this.sleepingFlowerLandmark, this.sleepingFlowerArch].filter(Boolean),
          scaleX: 1.08,
          scaleY: 1.1,
          alpha: 0.92,
          duration: 420,
          yoyo: true,
          ease: 'Back.out',
        });
        this.tweens.add({
          targets: this.moonBloom,
          x: anchor.x + 560,
          y: 220,
          scale: 7,
          alpha: 0.13,
          duration: 760,
          yoyo: true,
          ease: 'Sine.inOut',
        });
      }
      this.showMessage(group === 'reveal-final'
        ? 'REVEAL · A LAST LANDING ANSWERS'
        : 'REVEAL · HIDDEN ROOTS OPEN A ROUTE', 1000);
      this.playTone(640, 0.18);
    } else {
      this.tweens.add({ targets: this.moon, x: anchor.x + 280, y: 190, scale: 1.35, duration: 850, ease: 'Sine.inOut' });
      this.tweens.add({ targets: this.moonBloom, x: anchor.x + 280, y: 190, scale: 11, alpha: 0.16, duration: 1050, ease: 'Sine.inOut' });
      this.tweens.add({ targets: this.dreamStars, alpha: 0.42, duration: 900, yoyo: true });
      if (group === 'moon-pond') {
        this.moonbeamSetpieces.forEach((beam, index) => {
          this.tweens.add({
            targets: beam,
            alpha: beam.activeAlpha,
            scaleX: beam.scaleX * 1.35,
            duration: 520 + index * 90,
            yoyo: true,
            repeat: 1,
          });
        });
      }
      this.showMessage(group === 'moon-final'
        ? 'PULL · MOONLIGHT COMPLETES THE FINAL BRIDGE'
        : 'PULL · MOONLIGHT HARDENS INTO A BRIDGE', 1000);
      this.playTone(340, 0.2);
    }
  }

  createEnemies() {
    this.enemyGroup = this.physics.add.group({ allowGravity: true });
    [
      { x: 2825, y: 565, type: 'faceless', health: 1, requiredForGate: false },
      { x: 3090, y: 565, type: 'hand', health: 1, requiredForGate: false },
      ...meadowGauntlet.enemies,
    ].forEach((def) => {
      const enemy = this.add.container(def.x, def.y).setDepth(10);
      const size = def.type === 'hand' ? [68, 68] : [52, 72];
      const sprite = this.add.image(0, 0, `sprite-${def.type}`).setDisplaySize(...size);
      enemy.add(sprite);
      enemy.sprite = sprite;
      this.physics.add.existing(enemy);
      enemy.body.setSize(36, 58).setOffset(-18, -29).setCollideWorldBounds(true);
      enemy.body.setVelocityX(-40);
      enemy.enemyType = def.type;
      enemy.health = def.health;
      enemy.maxHealth = def.health;
      enemy.homeX = def.x;
      enemy.requiredForGate = def.requiredForGate ?? def.x >= 11840;
      enemy.animator = createMonsterAnimator(this, enemy, sprite, def.type);
      this.enemyGroup.add(enemy);
    });
    this.physics.add.collider(this.enemyGroup, this.solids);
  }

  createPlayer() {
    this.respawnPoint = { x: 120, y: 560 };
    this.player = this.add.container(this.respawnPoint.x, this.respawnPoint.y).setDepth(20);
    this.playerGlow = this.add.ellipse(0, 2, 46, 76, palette.lucid, 0.08);
    this.playerSprite = createPlayerSprite(this, 0, -34).setDisplaySize(104, 104);
    this.player.add([this.playerGlow, this.playerSprite]);
    this.playerAnimator = createPlayerAnimator(this, this.playerSprite);
    this.physics.add.existing(this.player);
    this.player.body.setSize(28, 68).setOffset(-14, -45).setCollideWorldBounds(true);
    this.player.body.setMaxVelocity(720, 900).setDragX(1500);
    this.physics.add.collider(this.player, this.solids, this.onLand, null, this);
    this.physics.add.overlap(this.player, this.hazards, () => this.killPlayer('THE THORNS REMEMBER'), null, this);
    this.physics.add.overlap(this.player, this.enemyGroup, (_player, enemy) => this.hitEnemyOrPlayer(enemy), null, this);
    this.physics.add.overlap(this.player, this.memory, () => this.collectMemory(), null, this);
    this.physics.add.overlap(this.player, this.secretMemory, () => this.collectSecretMemory(), null, this);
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
    this.updatePetals();
    this.updateDreamEscalation(time);
    this.updateProgress();
    this.updateHud();
    if (this.enforcePlayerWorldBounds({ bottom: 'lethal' })) this.killPlayer('YOU FELL OUT OF THE DREAM');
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
    const jumpReleased = Phaser.Input.Keyboard.JustUp(this.keys.jump) || Phaser.Input.Keyboard.JustUp(this.keys.up);
    if (grounded) this.lastGroundedAt = time;
    if (jumpPressed) this.jumpBufferedUntil = time + JUMP_BUFFER_MS;
    const bufferedJump = time <= this.jumpBufferedUntil;
    const canCoyoteJump = time - this.lastGroundedAt <= COYOTE_MS;
    if (bufferedJump && (grounded || canCoyoteJump)) {
      this.jumpBufferedUntil = 0;
      this.lastGroundedAt = 0;
      body.setVelocityY(-JUMP_SPEED);
      this.playTone(260, 0.08);
    } else if (bufferedJump && againstWall) {
      this.jumpBufferedUntil = 0;
      body.setVelocityY(-JUMP_SPEED * 0.92);
      body.setVelocityX(body.blocked.left ? 360 : -360);
      this.playTone(330, 0.08);
    }
    if (jumpReleased && body.velocity.y < JUMP_CUT_VELOCITY) body.setVelocityY(JUMP_CUT_VELOCITY);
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
      const trail = this.add.ellipse(this.player.x - direction.x * i * 13, this.player.y - direction.y * i * 13, 22, 44, palette.lucid, 0.18).setDepth(11);
      this.tweens.add({ targets: trail, alpha: 0, scale: 0.3, duration: 260, onComplete: () => trail.destroy() });
    }
    this.burstPetals(this.player.x, this.player.y + 18, direction);
  }

  burstPetals(x, y, direction = { x: 1, y: 0 }) {
    if (x > OPENING_ROOM_END_X + 360 && x < 4300) return;
    for (let i = 0; i < 8; i += 1) {
      const petal = this.add.ellipse(
        x - direction.x * Phaser.Math.Between(4, 22),
        y + Phaser.Math.Between(-12, 14),
        Phaser.Math.Between(8, 15),
        Phaser.Math.Between(3, 5),
        i % 2 ? 0xf6d0ff : 0xcffff2,
        0.58,
      ).setDepth(12).setRotation(Phaser.Math.FloatBetween(-0.8, 0.8));
      this.tweens.add({
        targets: petal,
        x: petal.x - direction.x * Phaser.Math.Between(45, 120) + Phaser.Math.Between(-18, 18),
        y: petal.y - Phaser.Math.Between(16, 60),
        angle: Phaser.Math.Between(-220, 220),
        alpha: 0,
        scale: 0.35,
        duration: 520 + i * 35,
        ease: 'Sine.out',
        onComplete: () => petal.destroy(),
      });
    }
  }

  updateLucid() {
    this.lucidActive = this.keys.lucid.isDown && this.state.lucid > 0.1;
    if (this.lucidActive) this.state.lucid = Math.max(0, this.state.lucid - 0.18);
    else this.state.lucid = Math.min(100, this.state.lucid + 0.22);
    this.playerGlow.setAlpha(this.lucidActive ? 0.25 : 0.06);
    this.focusedAnchor = this.dreamAnchors
      .filter((anchor) => this.isAnchorEligible(anchor))
      .filter((anchor) => Phaser.Math.Distance.Between(this.player.x, this.player.y, anchor.x, anchor.y) < 170)
      .sort((a, b) => Math.abs(this.player.x - a.x) - Math.abs(this.player.x - b.x))[0];
    this.dreamAnchors.forEach((anchor) => {
      const focused = anchor === this.focusedAnchor && this.lucidActive;
      const remembered = this.activatedDreamGroups.has(anchor.group);
      anchor.text.setAlpha(focused ? 0.95 : remembered ? 0.16 : 0.25);
      anchor.ring.setAlpha(focused ? 0.9 : remembered ? 0.18 : 0.35);
    });
  }

  activateFocusedObject() {
    if (this.dying || this.levelComplete) return;
    if (Phaser.Math.Distance.Between(this.player.x, this.player.y, this.exit.x, this.exit.y) < 650) {
      if (this.memoryFound && this.arenaCleared) this.completeLevel();
      else this.showMessage('THE PATH IS STILL HOLDING SOMETHING', 800);
      return;
    }
    const focusedNow = this.dreamAnchors
      .filter((anchor) => this.isAnchorEligible(anchor))
      .filter((anchor) => Phaser.Math.Distance.Between(this.player.x, this.player.y, anchor.x, anchor.y) < 190)
      .sort((a, b) => Math.abs(this.player.x - a.x) - Math.abs(this.player.x - b.x))[0];
    if (focusedNow) this.focusedAnchor = focusedNow;
    const lucidHeld = this.lucidActive || this.keys.lucid.isDown;
    if (!lucidHeld || !this.focusedAnchor) {
      this.showMessage('HOLD Q NEAR A DREAM ANCHOR', 650);
      return;
    }
    this.channelingUntil = this.time.now + 520;
    this.playPendantConnection(this.focusedAnchor);
    this.activateDreamGroup(this.focusedAnchor.group, this.focusedAnchor);
  }

  isAnchorEligible(anchor) {
    if (anchor.group === 'moon-start' && !this.flowersRevealed) return false;
    return true;
  }

  playPendantConnection(anchor) {
    if (!anchor) return;
    const color = anchor.label === 'PULL' ? 0x9fd7f0 : 0xf6d0ff;
    const line = this.add.line(
      0,
      0,
      this.player.x,
      this.player.y + 14,
      anchor.x,
      anchor.y,
      color,
      0.56,
    ).setOrigin(0).setDepth(18).setLineWidth(2);
    this.tweens.add({
      targets: line,
      alpha: 0,
      duration: 520,
      ease: 'Sine.out',
      onComplete: () => line.destroy(),
    });
    for (let i = 0; i < 8; i += 1) {
      const t = i / 7;
      const mote = this.add.circle(
        Phaser.Math.Linear(this.player.x, anchor.x, t),
        Phaser.Math.Linear(this.player.y + 14, anchor.y, t) + Math.sin(i) * 16,
        3,
        color,
        0.72,
      ).setDepth(19);
      this.tweens.add({
        targets: mote,
        x: anchor.x,
        y: anchor.y,
        alpha: 0,
        scale: 0.25,
        duration: 360 + i * 28,
        ease: 'Sine.in',
        onComplete: () => mote.destroy(),
      });
    }
  }

  updateEnemies(time) {
    this.enemyGroup.children.each((enemy) => {
      if (!enemy.active) return;
      const dx = this.player.x - enemy.x;
      const inRoom = Math.abs(this.player.x - enemy.homeX) < 560;
      const attacking = inRoom && Math.abs(dx) < 430;
      const speed = enemy.enemyType === 'hand' ? 92 : 76;
      if (attacking) enemy.body.setVelocityX(Math.sign(dx) * speed);
      else if (Math.abs(enemy.x - enemy.homeX) > 90) enemy.body.setVelocityX(Math.sign(enemy.homeX - enemy.x) * 45);
      if (enemy.enemyType === 'hand' && attacking && enemy.body.blocked.down && time > (enemy.nextLeap || 0)) {
        enemy.nextLeap = time + 1500;
        enemy.body.setVelocity(Math.sign(dx) * 170, -390);
      }
      faceSprite(enemy.sprite, enemy.body.velocity.x);
      enemy.animator.set(enemy.animationState === 'hurt' ? 'hurt' : attacking ? 'attack' : 'stalk', time);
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
    this.hurtPlayer(enemy.enemyType === 'hand' ? 14 : 10);
  }

  hurtPlayer(amount) {
    if (this.time.now < (this.invulnerableUntil || 0) || this.dying) return;
    this.invulnerableUntil = this.time.now + 950;
    this.playerHurtUntil = this.time.now + 260;
    this.state.health = Math.max(0, this.state.health - amount);
    this.player.body.setVelocity(-Math.sign(this.player.body.velocity.x || 1) * 320, -310);
    this.cameras.main.shake(180, 0.014);
    this.player.setAlpha(0.35);
    this.time.delayedCall(180, () => this.player?.active && this.player.setAlpha(1));
    this.playTone(78, 0.2, 0.06);
    if (this.state.health <= 0) this.killPlayer('THE NIGHTMARE TOOK HOLD');
  }

  updatePetals() {
    if (this.player.x < 3290) return;
    this.petalPlatforms.forEach((platform) => {
      if (!platform.body.enable || platform.collapseTimer) return;
      const standing = Math.abs(this.player.x - platform.x) < platform.width / 2
        && this.player.y < platform.y && platform.y - this.player.y < 70;
      if (!standing) return;
      platform.setFillStyle(0xe6c98c, 0.72);
      platform.collapseTimer = this.time.delayedCall(950, () => {
        this.setPlatformEnabled(platform, false);
        platform.collapseTimer = this.time.delayedCall(1250, () => {
          platform.setFillStyle(0x9edbd1, 0.82);
          this.setPlatformEnabled(platform, true);
          platform.collapseTimer = null;
        });
      });
    });
  }

  updateProgress() {
    this.checkpointObjects.forEach((checkpoint) => {
      if (checkpoint.x <= this.respawnPoint.x) return;
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, checkpoint.x, checkpoint.y) > 180) return;
      this.respawnPoint = { x: checkpoint.x, y: checkpoint.y + 32 };
      checkpoint.flower.setFillStyle(0xe5fdff, 1);
      this.state.health = 100;
      this.state.lucid = 100;
      this.showMessage('RESTING FLOWER · CHECKPOINT', 800);
      saveAuto(this.state);
    });
    const enemiesAlive = this.enemyGroup.getChildren().some((enemy) => enemy.active && enemy.requiredForGate);
    if (!enemiesAlive && !this.arenaCleared) {
      this.arenaCleared = true;
      this.arenaGate.body.enable = false;
      this.arenaGate.setVisible(false);
      this.arenaGateLabel.setVisible(false);
      this.distantWatchers.forEach((watcher, index) => {
        this.tweens.add({
          targets: watcher,
          alpha: index % 3 === 1 ? 0.28 : 0.04,
          duration: 900,
          yoyo: true,
          repeat: 1,
        });
      });
      this.showMessage('THE LAST MEADOW RELEASES YOU', 1000);
    }
    if (!this.memoryFound && Phaser.Math.Distance.Between(this.player.x, this.player.y, this.memory.x, this.memory.y) < 280) {
      this.collectMemory();
    }
    const exitReady = this.memoryFound && this.arenaCleared;
    this.exitVisual?.setAlpha(exitReady ? 0.82 : 0.34);
    this.exitVisual?.setTint(exitReady ? 0xffffff : 0x9fb4c8);
    if (exitReady
      && this.time.now > (this.exitAutoUnlockAt || 0)
      && (Phaser.Math.Distance.Between(this.player.x, this.player.y, this.exit.x, this.exit.y) < 650
        || this.player.x > this.exit.x - 700)) {
      this.completeLevel();
    }
  }

  collectMemory() {
    if (!this.memory?.active || this.memoryFound) return;
    this.memoryFound = true;
    this.exitAutoUnlockAt = this.time.now + 1400;
    this.state.health = 100;
    this.state.lucid = 100;
    this.memory.destroy();
    this.openFinalFracture();
    this.showMessage('MEMORY RECOVERED · THE LAST SUMMER EVENING', 1800);
    this.cameras.main.flash(420, 200, 235, 230);
    this.time.delayedCall(1800, () => {
      if (!this.levelComplete && this.memoryFound && this.arenaCleared && this.player.x > this.exit.x - 800) {
        this.completeLevel();
      }
    });
  }

  collectSecretMemory() {
    if (!this.secretMemory?.active || this.secretFound) return;
    this.secretFound = true;
    this.state.meadowSecretMemoryFound = true;
    this.secretMemory.destroy();
    this.showMessage('OPTIONAL MEMORY · THE ROOTS WERE HUMMING YOUR NAME', 1600);
    this.reactiveFlowers
      .filter((flower) => Math.abs(flower.x - 6040) < 900)
      .forEach((flower, index) => {
        this.tweens.add({
          targets: flower,
          alpha: 0.78,
          scale: 0.9,
          angle: 360,
          duration: 500 + index * 35,
          yoyo: true,
        });
      });
    this.playTone(720, 0.22, 0.045);
    saveAuto(this.state);
  }

  wakeFlowers(centerX = 900, radius = 950) {
    this.butterflies.forEach((butterfly, index) => {
      this.tweens.add({
        targets: butterfly,
        alpha: 0.72,
        scale: 1.2,
        duration: 280 + index * 45,
        yoyo: true,
        repeat: 2,
      });
    });
    this.reactiveFlowers
      .filter((flower) => Math.abs(flower.x - centerX) < radius)
      .forEach((flower, index) => {
        this.tweens.add({
          targets: flower,
          alpha: 0.84,
          scale: 1,
          angle: 360,
          duration: 560 + index * 35,
        });
      });
    if (centerX < OPENING_ROOM_END_X) {
      this.tweens.add({
        targets: this.sleepingFlowerLandmark,
        scaleX: 1.05,
        scaleY: 1.08,
        duration: 460,
        yoyo: true,
        ease: 'Back.out',
      });
    }
  }

  openFinalFracture() {
    if (this.fractureOpened) return;
    this.fractureOpened = true;
    this.fractureLines.forEach((line, index) => {
      this.tweens.add({
        targets: line,
        alpha: 0.18 + index * 0.035,
        scaleX: 1.15,
        scaleY: 1.15,
        duration: 700 + index * 60,
        yoyo: true,
        repeat: -1,
      });
    });
    this.finalPetals.forEach((petal, index) => {
      this.tweens.add({
        targets: petal,
        alpha: Phaser.Math.FloatBetween(0.35, 0.82),
        x: petal.x + Phaser.Math.Between(-120, 180),
        y: petal.y - Phaser.Math.Between(80, 220),
        angle: 240,
        duration: 1800 + index * 30,
        repeat: -1,
        yoyo: true,
      });
    });
    this.tweens.add({ targets: this.exitVisual, alpha: 0.92, scale: 1.28, duration: 850, yoyo: true, repeat: -1 });
  }

  updateDreamEscalation(time) {
    if (this.dying || this.levelComplete) return;
    const progress = Phaser.Math.Clamp(this.player.x / WORLD_WIDTH, 0, 1);
    this.moon.setScale(1 + progress * 0.32);
    this.moonRings?.forEach((ring, index) => {
      ring.setPosition(this.moon.x + ring.offsetX * this.moon.scaleX, this.moon.y + ring.offsetY * this.moon.scaleY);
      ring.setScale(this.moon.scaleX * (1 + Math.sin(time * 0.0007 + index) * 0.02));
    });
    this.ambientWisps?.forEach((wisp, index) => {
      wisp.x = wisp.baseX + Math.sin(time * wisp.driftSpeed + index) * wisp.driftWidth;
      wisp.y = wisp.baseY + Math.cos(time * wisp.driftSpeed * 0.7 + index) * 8;
    });
    this.roomMistBands?.forEach((mist, index) => {
      mist.x = mist.baseX + Math.sin(time * mist.driftSpeed + index * 0.9) * mist.driftWidth;
      mist.y = mist.baseY + Math.cos(time * mist.driftSpeed * 0.8 + index) * 5;
    });
    this.roomLightSources?.forEach((light, index) => {
      const phase = time * 0.0012 + (light.motionPhase ?? index);
      light.setAlpha((light.baseAlpha ?? light.alpha) + Math.sin(phase) * 0.025);
      if (light.radius) light.setScale(1 + Math.sin(phase * 0.8) * 0.045);
    });
    this.watchingMotes?.forEach((mote) => {
      const nearAnchor = this.focusedAnchor && Phaser.Math.Distance.Between(mote.x, mote.y, this.focusedAnchor.x, this.focusedAnchor.y) < 720;
      const nearPlayer = Phaser.Math.Distance.Between(mote.x, mote.y, this.player.x, this.player.y) < 150;
      const phase = time * 0.0018 + mote.motionPhase;
      const targetX = nearAnchor ? Phaser.Math.Linear(mote.homeX, this.focusedAnchor.x, 0.08) : mote.homeX;
      const targetY = nearAnchor ? Phaser.Math.Linear(mote.homeY, this.focusedAnchor.y, 0.08) : mote.homeY;
      mote.x = targetX + Math.sin(phase) * (nearPlayer ? 42 : 18);
      mote.y = targetY + Math.cos(phase * 0.7) * (nearPlayer ? 24 : 12) - (nearPlayer ? 14 : 0);
      mote.setAlpha((nearAnchor || nearPlayer) ? 0.62 : 0.24 + Math.sin(phase * 1.7) * 0.1);
    });
    this.swayLines?.forEach((line) => {
      line.setAngle((line.baseAngle || 0) + Math.sin(time * 0.0016 + line.swayPhase) * line.swayAmount);
    });
    this.anchorOrbitals?.forEach((piece) => {
      if (piece.orbitRadius) {
        const angle = time * piece.orbitSpeed + piece.orbitPhase;
        piece.setPosition(
          piece.anchorX + Math.cos(angle) * piece.orbitRadius,
          piece.anchorY + Math.sin(angle) * piece.orbitRadius * 0.62,
        );
      } else {
        piece.setPosition(piece.anchorX, piece.anchorY);
        piece.setAngle(time * piece.orbitSpeed);
      }
    });
    this.platformVisuals?.forEach((visual, index) => {
      if (visual.swayAmount) {
        visual.y = visual.baseY + Math.sin(time * 0.0014 + visual.swayPhase + index) * visual.swayAmount;
      }
    });
    this.environmentSprites?.forEach((sprite, index) => {
      if (sprite.motion === 'still') return;
      const phase = time * 0.0016 + sprite.motionPhase + index * 0.07;
      if (sprite.motion === 'windLine') {
        sprite.x = sprite.baseX + ((time * 0.028 + index * 31) % 240) - 120;
        sprite.y = sprite.baseY + Math.sin(phase) * 9;
        sprite.setAngle(-8 + Math.sin(phase * 0.8) * 3);
      } else if (sprite.motion === 'flutter') {
        sprite.x = sprite.baseX + Math.sin(phase * 1.7) * sprite.motionAmount;
        sprite.y = sprite.baseY + Math.cos(phase * 1.2) * sprite.motionAmount * 0.55;
        sprite.setScale(
          sprite.baseScaleX * (1 + Math.sin(phase * 4) * 0.08),
          sprite.baseScaleY * (1 - Math.sin(phase * 4) * 0.05),
        );
        sprite.setAngle(Math.sin(phase * 2.3) * 8);
      } else if (sprite.motion === 'bloom') {
        const pulse = 1 + Math.sin(phase) * sprite.motionAmount;
        sprite.setScale(sprite.baseScaleX * pulse, sprite.baseScaleY * pulse);
        sprite.setAngle(Math.sin(phase * 0.8) * 3);
      } else {
        sprite.x = sprite.baseX + Math.sin(phase) * sprite.motionAmount * 0.35;
        sprite.y = sprite.baseY + Math.cos(phase * 0.7) * sprite.motionAmount * 0.12;
        sprite.setAngle(Math.sin(phase) * sprite.motionAmount);
      }
    });
    this.fireflies?.forEach((mote) => {
      const nearPlayer = Phaser.Math.Distance.Between(mote.x, mote.y, this.player.x, this.player.y) < 110;
      if (nearPlayer) mote.scatterUntil = time + 900;
      const scattering = time < mote.scatterUntil;
      const phase = time * 0.002 + mote.motionPhase;
      const scatter = scattering ? Math.sign(mote.x - this.player.x || 1) * 36 : 0;
      mote.x = mote.baseX + Math.sin(phase) * 18 + scatter;
      mote.y = mote.baseY + Math.cos(phase * 0.73) * 12 - (scattering ? 18 : 0);
      mote.setAlpha(scattering ? 0.68 : 0.18 + Math.sin(phase * 2.4) * 0.16);
    });
    if ([...this.activatedDreamGroups].some((group) => group.startsWith('moon'))) this.moonBloom.setScale(8 + Math.sin(time / 700) * 0.7);
    this.roomLabels.forEach((label) => {
      const distance = Math.abs(label.x - this.player.x);
      label.setAlpha(distance < 540 ? 0.72 : 0.32);
    });
    this.reactiveFlowers.forEach((flower) => {
      if (flower.x < this.player.x - 60 && [...this.activatedDreamGroups].some((group) => group.startsWith('reveal'))) {
        const remembered = flower.x < this.player.x - 60;
        flower.setAlpha(Math.max(flower.alpha, remembered ? 0.42 : 0.34));
        flower.setScale(Math.max(flower.scaleX, remembered ? 0.68 : 0.55));
        flower.setAngle(Math.sin(time * 0.002 + flower.x * 0.01) * 10);
      }
    });
  }

  killPlayer(reason) {
    if (this.dying || this.levelComplete) return;
    this.dying = true;
    this.deathsThisRun += 1;
    this.state.meadowDeaths = (this.state.meadowDeaths || 0) + 1;
    this.state.health = 0;
    this.isDashing = false;
    this.player.body.setVelocity(0, 0).setAllowGravity(false).enable = false;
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
    this.disableTutorialHazards();
    this.player.setPosition(this.respawnPoint.x, this.respawnPoint.y).setAlpha(1);
    this.player.body.enable = true;
    this.player.body.setAllowGravity(true).setVelocity(0, 0);
    this.isDashing = false;
    this.canDash = true;
    this.dashEndsAt = 0;
    this.lastGroundedAt = this.time.now;
    this.jumpBufferedUntil = 0;
    this.petalPlatforms.forEach((platform) => {
      platform.collapseTimer?.remove(false);
      platform.collapseTimer = null;
      platform.setFillStyle(0x9edbd1, 0.82);
      this.setPlatformEnabled(platform, true);
    });
    this.deathText?.destroy();
    this.deathSubtext?.destroy();
    this.cameras.main.fadeIn(450, 8, 7, 16);
    this.invulnerableUntil = this.time.now + 700;
    this.dying = false;
    saveAuto(this.state);
  }

  disableTutorialHazards() {
    this.tutorialHazards?.forEach((hazard) => {
      if (hazard.body) hazard.body.enable = false;
      hazard.setVisible(false);
      hazard.thornVisual?.setAlpha(0);
      hazard.thornVisual?.setVisible(false);
    });
  }

  onLand() {
    if (this.time.now > (this.lastLandFxAt || 0) + 180) {
      this.lastLandFxAt = this.time.now;
      this.bendNearbyGrass();
      if (Math.abs(this.player.body.velocity.y) > 120) {
        this.burstPetals(this.player.x, this.player.y + 24, { x: -(this.playerFacing || 1), y: 0 });
      }
    }
    if (!this.isDashing && !this.canDash) {
      this.canDash = true;
      this.playerGlow.setAlpha(0.18);
      this.time.delayedCall(120, () => this.playerGlow?.setAlpha(this.lucidActive ? 0.25 : 0.06));
    } else if (!this.isDashing) {
      this.canDash = true;
    }
  }

  bendNearbyGrass() {
    const candidates = [
      ...(this.foregroundReeds || []),
      ...(this.environmentSprites || []).filter((sprite) => sprite.reactiveGrass),
    ];
    candidates
      .filter((sprite) => Math.abs(sprite.x - this.player.x) < 95 && Math.abs(sprite.y - this.player.y) < 150)
      .forEach((sprite) => {
        const direction = sprite.x < this.player.x ? -1 : 1;
        this.tweens.add({
          targets: sprite,
          angle: direction * Phaser.Math.Between(8, 16),
          scaleY: sprite.baseScaleY * 0.9,
          duration: 90,
          yoyo: true,
          ease: 'Sine.inOut',
        });
      });
  }

  completeLevel() {
    if (this.levelComplete) return;
    this.levelComplete = true;
    this.state.completedLevels = [...new Set([...(this.state.completedLevels || []), 'meadow-01'])];
    this.state.meadowFlowersRevealed = true;
    this.state.meadowMoonPulled = true;
    this.state.meadowMonsterDefeated = true;
    this.state.meadowMemoryFound = true;
    this.state.fragments = [...new Set([...(this.state.fragments || []), 'meadow'])];
    this.state.location = 'hub';
    this.state.hubSpawn = { x: 820, y: 580 };
    this.state.health = 100;
    this.state.lucid = 100;
    saveAuto(this.state);
    this.player.body.setVelocity(0, 0).setAllowGravity(false);
    this.showMessage('LEVEL COMPLETE · RETURNING TO THE QUIET MEADOW', 1800);
    this.cameras.main.flash(650, 210, 238, 240);
    this.scene.start('MeadowHubScene', { state: this.state });
  }

  abandonLevel() {
    if (this.dying || this.levelComplete) return;
    this.state.location = 'hub';
    this.state.hubSpawn = { x: 820, y: 580 };
    saveAuto(this.state);
    this.scene.start('MeadowHubScene', { state: this.state });
  }

  createHud() {
    this.hud = document.querySelector('#hud');
    this.updateHud();
  }

  updateHud() {
    if (!this.hud) return;
    const objective = this.getObjective();
    const health = Phaser.Math.Clamp(this.state.health ?? 0, 0, 100);
    const lucid = Phaser.Math.Clamp(this.state.lucid ?? 0, 0, 100);
    this.hud.innerHTML = `
      <div class="hud-top">
        <div class="hud-row"><span>Health</span><div class="meter health"><i style="width:${health}%"></i></div></div>
        <div class="hud-row"><span>Lucid</span><div class="meter lucid"><i style="width:${lucid}%"></i></div></div>
      </div>
      <div class="realm"><strong>The Moonlit Path</strong><span>QUIET MEADOW · DEATHS ${this.deathsThisRun}</span></div>
      <div class="ability">Q + E · Dream manipulation &nbsp; X · Lucid dash &nbsp; ESC · Return to hub</div>
      <div class="prompt">${objective}</div>
    `;
  }

  getObjective() {
    if (!this.flowersRevealed) return 'HOLD Q + PRESS E · REVEAL THE SLEEPING FLOWERS';
    if (!this.moonPulled) return 'CROSS THE BROKEN STEP · PULL THE MOON BRIDGE';
    if (this.player.x < 2500) return 'CROSS THE MOON BRIDGE · ENTER THE FACELESS GARDEN';
    if (this.player.x < 4300) return 'DASH THROUGH THE NIGHTMARES · REACH THE ORCHARD';
    if (this.player.x < 6760 && !this.activatedDreamGroups.has('reveal-orchard')) return 'REVEAL THE ORCHARD · CHOOSE THE UPPER MEMORY ROUTE';
    if (this.player.x < 9000 && !this.activatedDreamGroups.has('moon-pond')) return 'PULL THE SILENT POND · CROSS THE MOONLIT RAVINE';
    if (this.player.x < 11840) return 'CLIMB WINDFLOWER RISE · KEEP MOVING ON FALLING PETALS';
    if (this.player.x < 14000 && !this.activatedDreamGroups.has('moon-garden')) return 'PULL MOONLIGHT INTO THE FACELESS GARDEN';
    if (!this.activatedDreamGroups.has('reveal-final')) return 'REVEAL THE LAST MEADOW · BEGIN THE FINAL SEQUENCE';
    if (!this.activatedDreamGroups.has('moon-final')) return 'PULL THE LAST MOON BRIDGE · COMBINE EVERYTHING';
    if (!this.arenaCleared) return 'CLEAR THE LAST MEADOW · THE FINAL GATE IS LOCAL';
    if (!this.memoryFound) return 'CROSS THE FALLING PETALS · RECOVER THE MEMORY';
    return 'ENTER THE DREAM FRACTURE · RETURN TO THE HUB';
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
    const heading = this.add.text(640, 260, title, titleStyle(48)).setOrigin(0.5).setScrollFactor(0).setDepth(220).setAlpha(0);
    const sub = this.add.text(640, 322, subtitle, textStyle(12, '#c2d8d4')).setOrigin(0.5).setScrollFactor(0).setDepth(220).setAlpha(0);
    this.tweens.add({ targets: [heading, sub], alpha: 1, duration: 550, hold: 900, yoyo: true });
  }
}
