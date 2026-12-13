import Phaser from 'phaser';
import BaseScene from './BaseScene.js';
import { preloadSprites, createPlayerSprite } from '../assets/sprites.js';
import {
  createMonsterAnimator, createPlayerAnimator, faceSprite, flashActor, selectPlayerAnimation,
} from '../systems/actorAnimation.js';
import { migrateDreamState } from '../systems/dream.js';
import { saveAuto } from '../systems/save.js';
import { journeyElevationAscii, journeyLevel } from '../config/levelOneJourneyMap.js';
import { labelStyle, palette, textStyle, titleStyle } from '../ui/drawing.js';

const PLAYER_SPEED = 280;
const JUMP_SPEED = 520;
const JUMP_CUT_VELOCITY = -170;
const COYOTE_MS = 115;
const JUMP_BUFFER_MS = 135;
const DASH_MS = 185;
const DASH_SPEED = 670;
const MANIPULATE_RANGE = 190;
const REVEAL_CHANNEL_MS = 920;
const MOON_CHANNEL_MS = 1180;
const ENEMY_FALL_Y = journeyLevel.height - 60;

const enemySizes = {
  faceless: [52, 72],
  hand: [68, 68],
  mask: [56, 72],
  eyes: [76, 62],
};

const materialFallback = {
  'sleeping-valley': 0x71d2ad,
  'broken-ridge': 0x8e9ec7,
  'moon-chasm': 0x9cb5df,
  'faceless-garden': 0x6f385f,
  'memory-hollow': 0x6fb0c6,
  'forgotten-orchard': 0x6eb48c,
  'silent-pond': 0x6fb0c6,
  'windflower-rise': 0xa78ad8,
  'garden-summit': 0x9b335f,
  'last-meadow': 0xaeb9dc,
};

const platformVisualProfiles = {
  reveal: {
    sleeping: 'flower-bridge',
    orchard: 'root-lattice',
    pond: 'flower-bridge',
    wind: 'petal-platform',
    summit: 'root-lattice',
    default: 'flower-bridge',
  },
  moon: {
    default: 'moon-bridge',
  },
  petal: {
    default: 'petal-platform',
  },
  moving: {
    default: 'root-lattice',
  },
  solid: {
    orchard: 'root-lattice',
    corrupt: 'faceless-garden',
    default: null,
  },
};

function roomForX(x) {
  return journeyLevel.rooms.find((room) => x >= room.start && x < room.end) || journeyLevel.rooms.at(-1);
}

export default class MeadowJourneyLevelScene extends BaseScene {
  constructor() {
    super('MeadowJourneyLevelScene');
  }

  init(data = {}) {
    this.state = migrateDreamState(data.state);
    this.state.location = 'meadow-level';
    this.state.activeLevelId = journeyLevel.id;
    this.state.health = 100;
    this.state.lucid = 100;
    this.memoryCollected = false;
    this.finalMemoryCollected = false;
    this.levelComplete = false;
    this.dying = false;
    this.activatedGroups = new Set();
    this.playerFacing = 1;
    this.lastGroundedAt = 0;
    this.jumpBufferedUntil = 0;
    this.canDash = true;
    this.channelAnchor = null;
    this.channelProgress = 0;
    this.channelParticlesAt = 0;
    this.channelStartedAt = 0;
  }

  preload() {
    preloadSprites(this);
  }

  create() {
    super.create();
    this.physics.world.setBounds(0, 0, journeyLevel.width, journeyLevel.height);
    this.drawWorld();
    this.createPlatforms();
    this.createHazards();
    this.createAnchors();
    this.createCollectibles();
    this.createEnemies();
    this.createGates();
    this.createPlayer();
    this.createInput();
    this.createHud();
    this.cameras.main.setBounds(0, 0, journeyLevel.width, journeyLevel.height);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.cameras.main.setDeadzone(260, 150);
    saveAuto(this.state);
    this.events.once('shutdown', () => {
      if (this.hud) this.hud.innerHTML = '';
    });
  }

  drawWorld() {
    const width = journeyLevel.width;
    const height = journeyLevel.height;
    this.add.rectangle(width / 2, height / 2, width, height, 0x071022).setDepth(-30);
    this.add.rectangle(width / 2, height - 420, width, 840, 0x16243a, 0.44).setDepth(-29);
    this.drawContinuousDreamBackdrop();
    this.drawGeneratedParallax();
    this.createBackgroundEnvironmentPieces();
    this.add.circle(11180, 190, 180, 0xdce6ff, 0.28).setDepth(-27);
    this.add.circle(11180, 190, 290, 0xb9c7ff, 0.07).setDepth(-28);

    journeyLevel.rooms.forEach((room, index) => {
      const center = (room.start + room.end) / 2;
      const roomWidth = room.end - room.start;
      this.add.ellipse(center, height * 0.55, roomWidth * 1.28, height * 1.08, room.bgTint || room.tint, 0.032).setDepth(-26);
      this.add.ellipse(center + roomWidth * 0.16, height * 0.38, roomWidth * 0.9, height * 0.52, room.tint, 0.024).setDepth(-25.8);
      this.drawBackgroundBand(room, index);
    });
    this.createTerrainMasses();

    for (let i = 0; i < 440; i += 1) {
      const star = this.add.circle(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(20, height - 360),
        Phaser.Math.FloatBetween(0.7, 2.2),
        i % 5 === 0 ? 0xf4cef8 : 0xcbefff,
        Phaser.Math.FloatBetween(0.05, 0.32),
      ).setDepth(-25);
      this.tweens.add({
        targets: star,
        alpha: Phaser.Math.FloatBetween(0.05, 0.38),
        duration: Phaser.Math.Between(2200, 5800),
        yoyo: true,
        repeat: -1,
      });
    }

    journeyLevel.decor.forEach((decor) => {
      const sprite = this.add.image(decor.x, decor.y, `env-${decor.key}`)
        .setDepth(decor.depth)
        .setScale(decor.scale)
        .setAlpha(0.76);
      this.tweens.add({
        targets: sprite,
        y: decor.y - Phaser.Math.Between(4, 12),
        angle: Phaser.Math.FloatBetween(-1.2, 1.2),
        duration: Phaser.Math.Between(2800, 5200),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      });
    });
    this.createRoomAccents();
    this.createForegroundOccluders();
    this.createMovingMist();
  }

  drawContinuousDreamBackdrop() {
    const width = journeyLevel.width;
    const height = journeyLevel.height;
    const sky = this.add.graphics().setDepth(-29.7);
    const bands = [
      [0, 0x071022, 0.55],
      [0.2, 0x0b1634, 0.42],
      [0.42, 0x14264a, 0.34],
      [0.68, 0x1a2f48, 0.28],
    ];
    bands.forEach(([start, color, alpha], index) => {
      sky.fillStyle(color, alpha);
      sky.fillRect(0, height * start, width, height * (0.32 - index * 0.035));
    });

    const far = this.add.graphics().setDepth(-24.5);
    const ridgeY = 850;
    far.fillStyle(0x0a1424, 0.35);
    far.beginPath();
    far.moveTo(0, height);
    for (let x = 0; x <= width; x += 180) {
      const y = ridgeY
        + Math.sin(x * 0.0011) * 70
        + Math.sin(x * 0.0037) * 34
        - (x > 12300 && x < 14900 ? 130 : 0)
        - (x > 16000 ? 210 : 0);
      far.lineTo(x, y);
    }
    far.lineTo(width, height);
    far.closePath();
    far.fillPath();

    for (let x = 320; x < width; x += 620) {
      const room = roomForX(x);
      const towerHeight = Phaser.Math.Between(100, 280);
      const baseY = 820 + Math.sin(x * 0.002) * 80 - (room.id.includes('windflower') ? 190 : 0);
      const color = room.id.includes('garden') ? 0x1a0a20 : room.id.includes('pond') ? 0x0a1f2e : 0x101d30;
      far.fillStyle(color, 0.18);
      far.fillRect(x, baseY - towerHeight, Phaser.Math.Between(38, 92), towerHeight);
      far.fillStyle(room.tint, 0.08);
      far.fillCircle(x + 28, baseY - towerHeight - 18, Phaser.Math.Between(22, 58));
    }

    const mist = this.add.graphics().setDepth(-23.8);
    for (let x = -300; x < width + 300; x += 360) {
      const room = roomForX(Math.max(0, x));
      mist.fillStyle(room.bgTint || room.tint, 0.08);
      mist.fillEllipse(x, 600 + Math.sin(x * 0.0018) * 90, 520, 82);
      mist.fillStyle(0xbfd8ff, 0.035);
      mist.fillEllipse(x + 160, 470 + Math.cos(x * 0.0014) * 70, 380, 56);
    }
  }

  createTerrainMasses() {
    (journeyLevel.terrainBands || []).forEach((band) => {
      const room = journeyLevel.rooms.find((item) => item.id === band.roomId) || roomForX(band.points[0][0]);
      const bottomY = journeyLevel.height + 120;
      const terrain = this.add.graphics().setDepth(0);
      terrain.fillStyle(band.fill, Math.min(band.alpha ?? 0.88, 0.16));
      terrain.beginPath();
      terrain.moveTo(band.points[0][0], band.points[0][1]);
      band.points.slice(1).forEach(([x, y]) => terrain.lineTo(x, y));
      terrain.lineTo(band.points.at(-1)[0], bottomY);
      terrain.lineTo(band.points[0][0], bottomY);
      terrain.closePath();
      terrain.fillPath();

      terrain.lineStyle(5, band.edge || room.tint, 0.34);
      terrain.beginPath();
      terrain.moveTo(band.points[0][0], band.points[0][1] - 3);
      band.points.slice(1).forEach(([x, y]) => terrain.lineTo(x, y - 3));
      terrain.strokePath();

      const shadow = this.add.graphics().setDepth(0.1);
      shadow.lineStyle(12, band.rootTint || 0x07101d, 0.18);
      for (let i = 0; i < band.points.length - 1; i += 1) {
        const [x1, y1] = band.points[i];
        const [x2, y2] = band.points[i + 1];
        const dx = x2 - x1;
        const dy = y2 - y1;
        const distance = Math.max(1, Math.hypot(dx, dy));
        const steps = Math.max(1, Math.floor(distance / 170));
        for (let step = 0; step < steps; step += 1) {
          const t = step / steps;
          const x = x1 + dx * t;
          const y = y1 + dy * t;
          shadow.beginPath();
          shadow.moveTo(x + 22, y + 24);
          shadow.lineTo(x + 72, y + 78 + Math.sin((x + step) * 0.018) * 16);
          shadow.lineTo(x + 138, y + 48 + Math.cos((x + step) * 0.014) * 14);
          shadow.strokePath();
        }
      }

      this.createTerrainDirtSprites(band, room);
      this.placeTerrainSprites(band, room);
    });
  }

  createTerrainDirtSprites(band, room) {
    const ledgeKey = room.id.includes('broken') || room.id.includes('chasm')
      ? 'env-moonlit-hill-dirt-ridge'
      : 'env-moonlit-hill-dirt-flat';
    const cliffKey = 'env-moonlit-hill-dirt-cliff';
    const capKeys = ['env-moonlit-hill-dirt-left-cap', 'env-moonlit-hill-dirt-right-cap'];
    const texture = this.textures.get(ledgeKey);
    const source = texture?.source?.[0];
    if (!source) return;

    const sourceWidth = source.width || 512;
    const sourceHeight = source.height || 256;
    const faceHeight = room.id.includes('broken') || room.id.includes('chasm') ? 150 : 165;
    const scale = faceHeight / sourceHeight;
    const chunkWidth = sourceWidth * scale;

    for (let i = 0; i < band.points.length - 1; i += 1) {
      const [x1, y1] = band.points[i];
      const [x2, y2] = band.points[i + 1];
      const dx = x2 - x1;
      const dy = y2 - y1;

      if (Math.abs(dy) <= 8 && Math.abs(dx) >= 90) {
        const start = Math.min(x1, x2);
        const end = Math.max(x1, x2);
        const topY = (y1 + y2) / 2 - 10;
        for (let x = start; x < end; x += chunkWidth) {
          const visibleWidth = Math.min(chunkWidth, end - x);
          const face = this.add.image(x, topY, ledgeKey)
            .setOrigin(0, 0)
            .setScale(scale)
            .setDepth(0.55)
            .setAlpha(room.id.includes('garden') ? 0.58 : 0.88)
            .setTint(room.id.includes('broken') ? 0xcfe8ff : room.tint);
          face.setCrop(0, 0, Math.max(1, Math.floor(visibleWidth / scale)), sourceHeight);
        }
        if (end - start > 180) {
          capKeys.forEach((capKey, capIndex) => {
            const cap = this.add.image(capIndex === 0 ? start - 8 : end + 8, topY + 6, capKey)
              .setOrigin(capIndex === 0 ? 0 : 1, 0)
              .setDisplaySize(190, faceHeight * 0.92)
              .setDepth(0.62)
              .setAlpha(0.76)
              .setTint(room.id.includes('broken') ? 0xcfe8ff : room.tint);
            if (capIndex === 1) cap.setFlipX(true);
          });
        }
      } else if (Math.abs(dx) <= 16 && Math.abs(dy) >= 50) {
        const highY = Math.min(y1, y2);
        const lowY = Math.max(y1, y2);
        const root = this.add.image(x1 + (i % 2 ? 18 : -18), (highY + lowY) / 2, cliffKey)
          .setOrigin(0.5)
          .setDisplaySize(170, Math.min(310, lowY - highY + 86))
          .setDepth(0.72)
          .setTint(room.id.includes('broken') ? 0xcfe8ff : room.tint)
          .setAlpha(0.68);
        if (i % 2) root.setFlipX(true);
      }
    }
  }

  placeTerrainSprites(band, room) {
    const edgeKey = `env-${band.edgeAsset || 'meadow-edge'}`;
    const rootKey = `env-${band.rootAsset || 'hanging-roots'}`;
    for (let i = 0; i < band.points.length - 1; i += 1) {
      const [x1, y1] = band.points[i];
      const [x2, y2] = band.points[i + 1];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const distance = Math.max(1, Math.hypot(dx, dy));
      const angle = Phaser.Math.RadToDeg(Math.atan2(dy, dx));
      const count = Math.max(1, Math.floor(distance / 210));
      const terraceRoom = band.roomId === 'sleeping-valley' || band.roomId === 'broken-ridge';
      for (let step = 0; step < count; step += 1) {
        const t = (step + 0.5) / count;
        const x = x1 + dx * t;
        const y = y1 + dy * t;
        const edge = this.add.image(x, y + 26, edgeKey)
          .setOrigin(0.5, 1)
          .setScale(0.28 + ((step + i) % 3) * 0.025)
          .setAngle(terraceRoom ? 0 : angle * 0.22)
          .setDepth(1.25)
          .setTint(room.tint)
          .setAlpha(0.7);
        if ((step + i) % 2) edge.setFlipX(true);

        if ((step + i) % 2 === 0) {
          const root = this.add.image(x + Phaser.Math.Between(-42, 42), y + 86, rootKey)
            .setOrigin(0.5, 0)
            .setScale(0.22 + (i % 3) * 0.025)
            .setDepth(0.9)
            .setTint(band.rootTint || 0xffffff)
            .setAlpha(0.44);
          if ((step + i) % 4 === 0) root.setFlipX(true);
        }

        if (band.roomId === 'sleeping-valley' || band.roomId === 'memory-hollow') {
          const tuft = this.add.image(x + Phaser.Math.Between(-36, 36), y - 4, 'env-grass-tuft')
            .setOrigin(0.5, 1)
            .setScale(0.2 + ((step + i) % 2) * 0.04)
            .setDepth(2.4)
            .setTint(room.tint)
            .setAlpha(0.72);
          this.tweens.add({
            targets: tuft,
            angle: Phaser.Math.FloatBetween(-1.5, 1.5),
            y: tuft.y - 3,
            duration: 1800 + ((step + i) % 5) * 220,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.inOut',
          });
        }
      }
    }
  }

  drawGeneratedParallax() {
    if (journeyLevel.parallax.continuous) {
      const bg = journeyLevel.parallax.continuous;
      const scale = bg.displayHeight / bg.sourceHeight;
      this.add.image(bg.x ?? 0, bg.y, `env-${bg.imageKey}`)
        .setOrigin(0, 0)
        .setScale(scale)
        .setScrollFactor(0.1, 0.08)
        .setDepth(-28.8)
        .setAlpha(bg.alpha ?? 0.22);
    }

    const plates = journeyLevel.parallax.plates || [journeyLevel.parallax];
    plates.forEach((plate, plateIndex) => {
      const key = `env-${plate.imageKey}`;
      const scale = plate.displayHeight / plate.sourceHeight;
      const plateWidth = plate.sourceWidth * scale;
      const fadeWidth = plate.fadeWidth || 900;
      const drawStart = Math.max(0, plate.start - fadeWidth);
      const drawEnd = Math.min(journeyLevel.width, plate.end + fadeWidth);
      journeyLevel.parallax.scrollFactors.forEach((factor, layerIndex) => {
        const y = plate.y + layerIndex * 38;
        const alpha = ([0.18, 0.09][layerIndex] || 0.06) * (plate.alpha ?? 1);
        const tint = [0x8fb2da, 0xc4d7f7, 0xffffff][layerIndex] || 0xffffff;
        const anchoredX = Phaser.Math.Linear(drawStart, drawEnd - plateWidth, plate.anchor ?? 0.5)
          - layerIndex * 70;
        const x = Phaser.Math.Clamp(anchoredX, drawStart, Math.max(drawStart, drawEnd - plateWidth));
        const visibleWidth = Math.min(plateWidth, drawEnd - x);
        if (visibleWidth <= 0) return;
        const image = this.add.image(x, y, key)
          .setOrigin(0, 0)
          .setScale(scale)
          .setScrollFactor(factor, 0.08 + factor * 0.2)
          .setDepth(-29 + layerIndex + plateIndex * 0.01)
          .setAlpha(alpha)
          .setTint(tint);
        image.setCrop(0, 0, Math.floor(visibleWidth / scale), plate.sourceHeight);
      });
    });

    this.drawFullLevelProceduralParallax();

    (journeyLevel.parallax.blendZones || []).forEach((zone) => {
      const room = roomForX(zone.x);
      for (let i = 0; i < 4; i += 1) {
        this.add.ellipse(
          zone.x + Phaser.Math.Between(-zone.width / 2, zone.width / 2),
          300 + i * 135,
          zone.width * Phaser.Math.FloatBetween(0.9, 1.45),
          Phaser.Math.Between(72, 150),
          room.tint,
          0.026,
        ).setDepth(-22);
      }
    });
  }

  drawFullLevelProceduralParallax() {
    const width = journeyLevel.width;
    const height = journeyLevel.height;
    const ranges = [
      { step: 420, depth: -27.8, y: 760, amplitude: 62, color: 0x0c1729, alpha: 0.32, scroll: 0.14 },
      { step: 330, depth: -26.8, y: 890, amplitude: 48, color: 0x102139, alpha: 0.28, scroll: 0.22 },
      { step: 260, depth: -21.5, y: 1040, amplitude: 34, color: 0x132b36, alpha: 0.2, scroll: 0.34 },
    ];

    ranges.forEach((range, layerIndex) => {
      const ridge = this.add.graphics().setDepth(range.depth).setScrollFactor(range.scroll, 0.1 + range.scroll * 0.16);
      ridge.fillStyle(range.color, range.alpha);
      ridge.beginPath();
      ridge.moveTo(0, height);
      for (let x = 0; x <= width + range.step; x += range.step) {
        const room = roomForX(Math.min(x, width - 1));
        const climbLift = room.id.includes('windflower') ? 160 : room.id.includes('last') ? 235 : 0;
        const corruptionDrop = room.id.includes('garden') ? 42 : 0;
        const y = range.y
          + Math.sin(x * 0.0018 + layerIndex) * range.amplitude
          + Math.cos(x * 0.004 + layerIndex * 0.7) * range.amplitude * 0.42
          - climbLift
          + corruptionDrop;
        ridge.lineTo(x, y);
      }
      ridge.lineTo(width, height);
      ridge.closePath();
      ridge.fillPath();
    });

    journeyLevel.rooms.forEach((room, index) => {
      const width = room.end - room.start;
      const center = (room.start + room.end) / 2;
      const silhouettes = this.add.graphics().setDepth(-22.5).setScrollFactor(0.32, 0.16);
      silhouettes.fillStyle(room.tint, room.id.includes('garden') ? 0.095 : 0.06);
      for (let x = room.start + 120; x < room.end; x += room.id.includes('windflower') ? 190 : 260) {
        const stemHeight = room.id.includes('windflower') ? 360 + (x % 5) * 24 : 130 + ((x + index) % 7) * 25;
        const base = room.id.includes('last') ? 570 : 930 - (index % 4) * 34;
        silhouettes.fillRect(x, base - stemHeight, 14 + (index % 3) * 4, stemHeight);
        silhouettes.fillEllipse(x + 8, base - stemHeight - 14, 96 + (index % 4) * 18, 34 + (index % 2) * 16);
      }
      this.add.ellipse(center, 720 - (index % 3) * 40, width * 0.68, 120, room.bgTint || room.tint, 0.045)
        .setDepth(-22.8)
        .setScrollFactor(0.26, 0.14);
    });
  }

  createBackgroundEnvironmentPieces() {
    const pieces = [
      ['forge-room1-dream-tree', 1010, 700, 0.4, 'sleeping-valley', -21.8, 0.22],
      ['root-overhang', 820, 940, 0.42, 'sleeping-valley', -2.2, 0.34],
      ['foreground-branch', 1110, 780, 0.46, 'sleeping-valley', -2.1, 0.3],
      ['hanging-roots', 1320, 760, 0.34, 'sleeping-valley', -2, 0.28],
      ['forge-room2-distant-arch', 3140, 660, 0.38, 'broken-ridge', -21.8, 0.24],
      ['ravine-arch', 4300, 850, 0.36, 'moon-chasm', -21.6, 0.24],
      ['moonbeam-particles', 5000, 430, 0.6, 'moon-chasm', -21.7, 0.18],
      ['faceless-garden', 6180, 760, 0.4, 'faceless-garden', -21.6, 0.22],
      ['corrupt-root-accent', 7040, 820, 0.48, 'faceless-garden', -21.4, 0.2],
      ['dream-moth', 8200, 690, 0.38, 'memory-hollow', -21.5, 0.2],
      ['hanging-roots', 8880, 720, 0.46, 'memory-hollow', -21.5, 0.22],
      ['orchard-crown', 9660, 575, 0.52, 'forgotten-orchard', -21.4, 0.22],
      ['root-overhang', 10340, 790, 0.44, 'forgotten-orchard', -21.5, 0.22],
      ['moon-reed', 11140, 1030, 0.44, 'silent-pond', -21.3, 0.22],
      ['pond-ripple', 11780, 1150, 0.52, 'silent-pond', -21.2, 0.18],
      ['windflower', 12940, 760, 0.58, 'windflower-rise', -21.7, 0.22],
      ['windflower', 13960, 420, 0.76, 'windflower-rise', -21.7, 0.24],
      ['faceless-garden', 15180, 430, 0.48, 'garden-summit', -21.4, 0.2],
      ['corrupt-eye-flower', 15860, 560, 0.38, 'garden-summit', -21.2, 0.22],
      ['last-meadow-fracture', 17180, 295, 0.48, 'last-meadow', -21.5, 0.22],
      ['forge-moonflower-arch', 17980, 150, 0.32, 'last-meadow', -21.6, 0.18],
    ];

    pieces.forEach(([key, x, y, scale, roomId, depth, alpha], index) => {
      const room = journeyLevel.rooms.find((item) => item.id === roomId) || roomForX(x);
      const sprite = this.add.image(x, y, `env-${key}`)
        .setScale(scale)
        .setDepth(depth)
        .setAlpha(alpha)
        .setTint(room.tint)
        .setScrollFactor(0.22 + (index % 3) * 0.035, 0.12);
      if (index % 2) sprite.setFlipX(true);
    });
  }

  drawBackgroundBand(room, index) {
    const low = 1160 - (index % 3) * 55;
    for (let x = room.start + 140; x < room.end; x += 220) {
      const height = Phaser.Math.Between(90, 230);
      const alpha = room.id.includes('garden') ? 0.18 : 0.11;
      this.add.ellipse(x, low - height, Phaser.Math.Between(140, 260), Phaser.Math.Between(24, 50), room.tint, alpha)
        .setDepth(-20);
      this.add.line(x, low, 0, 0, Phaser.Math.Between(-26, 26), -height, room.tint, alpha)
        .setLineWidth(Phaser.Math.Between(4, 11)).setDepth(-19);
    }
  }

  createRoomAccents() {
    const accents = [
      ['grass-tuft', 240, 1060, 0.34, 'sleeping-valley'], ['clover-mushroom-patch', 980, 970, 0.38, 'sleeping-valley'],
      ['fallen-dream-lantern', 2300, 940, 0.42, 'broken-ridge'], ['broken-stair-chunk', 3420, 820, 0.36, 'broken-ridge'],
      ['moonbeam-particles', 4550, 830, 0.5, 'moon-chasm'], ['ravine-arch', 5300, 760, 0.46, 'moon-chasm'],
      ['corrupt-eye-flower', 6240, 940, 0.34, 'faceless-garden'], ['corrupt-root-accent', 7480, 900, 0.4, 'faceless-garden'],
      ['resting-flower', 8040, 980, 0.4, 'memory-hollow'], ['clover-mushroom-patch', 8460, 1030, 0.36, 'memory-hollow'],
      ['root-overhang', 9300, 900, 0.44, 'forgotten-orchard'], ['orchard-crown', 9860, 620, 0.5, 'forgotten-orchard'],
      ['moon-reed', 11060, 1080, 0.42, 'silent-pond'], ['pond-ripple', 11480, 1190, 0.48, 'silent-pond'],
      ['wind-gust', 13080, 840, 0.46, 'windflower-rise'], ['windflower', 13920, 520, 0.56, 'windflower-rise'],
      ['corrupt-root-accent', 15060, 704, 0.5, 'garden-summit'], ['corrupt-eye-flower', 15820, 610, 0.4, 'garden-summit'],
      ['moonbeam-particles', 17080, 450, 0.54, 'last-meadow'], ['last-meadow-fracture', 18100, 330, 0.5, 'last-meadow'],
    ];
    accents.forEach(([key, x, y, scale, roomId], index) => {
      const room = journeyLevel.rooms.find((item) => item.id === roomId);
      const sprite = this.add.image(x, y, `env-${key}`).setScale(scale).setDepth(8).setAlpha(0.72);
      if (room) sprite.setTint(room.tint);
      this.tweens.add({
        targets: sprite,
        y: y - Phaser.Math.Between(3, 11),
        angle: Phaser.Math.FloatBetween(-1.8, 1.8),
        alpha: 0.56 + (index % 3) * 0.08,
        duration: 1800 + (index % 5) * 420,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      });
      if (['resting-flower', 'moonbeam-particles', 'wind-gust'].includes(key)) {
        this.add.circle(x, y - 18, 82, room?.tint || 0xcdf8ff, 0.08).setDepth(7);
      }
    });
  }

  createForegroundOccluders() {
    const foregrounds = [
      ['foreground-branch', 420, 1070, 0.64], ['forge-foreground-reeds', 1280, 850, 0.48],
      ['hanging-vine', 6200, 770, 0.52], ['foreground-branch', 7620, 950, 0.58],
      ['hanging-roots', 8840, 950, 0.56], ['foreground-branch', 10360, 850, 0.54],
      ['moon-reed', 11180, 1180, 0.54], ['forge-foreground-reeds', 12180, 990, 0.48],
      ['windflower', 12640, 1030, 0.62], ['hanging-vine', 15180, 620, 0.5],
      ['corrupt-root-accent', 15900, 650, 0.54], ['foreground-branch', 17760, 360, 0.5],
    ];
    foregrounds.forEach(([key, x, y, scale], index) => {
      const sprite = this.add.image(x, y, `env-${key}`)
        .setScale(scale)
        .setDepth(32)
        .setAlpha(index % 2 ? 0.38 : 0.48);
      this.tweens.add({
        targets: sprite,
        x: x + Phaser.Math.Between(-10, 10),
        angle: Phaser.Math.FloatBetween(-1.4, 1.4),
        duration: 2600 + index * 170,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      });
    });
  }

  createMovingMist() {
    journeyLevel.rooms.forEach((room, index) => {
      for (let i = 0; i < 3; i += 1) {
        const mist = this.add.ellipse(
          Phaser.Math.Between(room.start + 120, room.end - 120),
          360 + ((index + i) % 5) * 118,
          Phaser.Math.Between(220, 420),
          Phaser.Math.Between(28, 58),
          room.tint,
          0.055,
        ).setDepth(-12);
        this.tweens.add({
          targets: mist,
          x: mist.x + Phaser.Math.Between(90, 220),
          alpha: 0.02,
          duration: Phaser.Math.Between(6000, 11000),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.inOut',
        });
      }
    });
  }

  createPlatforms() {
    this.solids = this.physics.add.staticGroup();
    this.platformsByGroup = new Map();
    this.movingPlatforms = [];
    this.petalPlatforms = [];

    journeyLevel.platforms.forEach((def) => {
      const room = journeyLevel.rooms.find((item) => item.id === def.roomId) || roomForX(def.x);
      const body = this.add.rectangle(def.x + def.width / 2, def.y + def.height / 2, def.width, def.height, materialFallback[def.roomId], 0.08)
        .setDepth(1);
      this.physics.add.existing(body, true);
      body.journeyDef = def;
      body.room = room;
      body.homeY = body.y;
      this.solids.add(body);
      this.createFloorVisual(def, room, body);
      if (def.type === 'reveal' || def.type === 'moon') this.createDreamPlatformGhost(def, room, body);
      if (def.group) {
        if (!this.platformsByGroup.has(def.group)) this.platformsByGroup.set(def.group, []);
        this.platformsByGroup.get(def.group).push(body);
      }
      if (def.type === 'reveal' || def.type === 'moon') this.setPlatformEnabled(body, false);
      if (def.type === 'moving') this.startMovingPlatform(body);
      if (def.type === 'petal') this.startPetalPlatform(body);
    });
  }

  createFloorVisual(def, room, platform) {
    const profile = platformVisualProfiles[def.type] || platformVisualProfiles.solid;
    const roomVariant = room.id.includes('orchard') ? 'orchard'
      : room.id.includes('pond') ? 'pond'
        : room.id.includes('windflower') ? 'wind'
          : room.id.includes('garden') || room.id.includes('summit') ? 'corrupt'
            : room.id.includes('sleeping') ? 'sleeping'
              : null;
    const overrideKey = profile?.[roomVariant] || profile?.default;
    const textureKey = `env-${overrideKey || room.floorKey}`;
    const visuals = [];
    const texture = this.textures.get(textureKey);
    const sourceWidth = texture?.source?.[0]?.width || 256;
    const sourceHeight = texture?.source?.[0]?.height || 128;
    const targetHeight = overrideKey
      ? Math.max(def.type === 'moon' ? 46 : 58, def.height + (def.type === 'petal' ? 42 : 48))
      : Math.max(52, def.height + 54);
    const scale = targetHeight / sourceHeight;
    const chunkWidth = sourceWidth * scale;
    const count = Math.ceil(def.width / chunkWidth) + 1;
    for (let i = 0; i < count; i += 1) {
      const chunkX = def.x + i * chunkWidth;
      const visibleWidth = Math.min(chunkWidth, def.x + def.width - chunkX);
      if (visibleWidth <= 0) continue;
      const chunk = this.add.image(chunkX, def.y + def.height + 4, textureKey)
        .setOrigin(0, 1)
        .setScale(scale)
        .setDepth(def.type === 'moon' ? 4 : def.type === 'reveal' ? 5 : 2)
        .setTint(def.type === 'moon' ? 0xdbe8ff : def.type === 'petal' ? 0xffd6f2 : room.tint)
        .setAlpha(def.type === 'moon' || def.type === 'reveal' ? 0.92 : 0.96);
      const cropWidth = Math.max(1, Math.floor(visibleWidth / scale));
      chunk.setCrop(0, 0, cropWidth, sourceHeight);
      visuals.push(chunk);
    }
    platform.visuals = visuals;
    platform.bloom = this.add.ellipse(def.x + def.width / 2, def.y + 8, def.width, 22, def.type === 'moon' ? 0xdbe8ff : room.tint, 0.12)
      .setDepth(3)
      .setVisible(def.type !== 'solid');
    platform.buds = [];
    if (def.type === 'reveal' || def.type === 'moon') {
      const budCount = Math.max(2, Math.floor(def.width / 92));
      for (let i = 0; i < budCount; i += 1) {
        const budX = def.x + ((i + 0.5) / budCount) * def.width;
        const bud = this.add.image(budX, def.y + 10, def.type === 'moon' ? 'env-moonbeam-particles' : 'env-grass-tuft')
          .setOrigin(0.5, 1)
          .setScale(def.type === 'moon' ? 0.2 : 0.16)
          .setDepth(6)
          .setTint(def.type === 'moon' ? 0xdbe8ff : room.tint)
          .setAlpha(0)
          .setVisible(false);
        platform.buds.push(bud);
      }
    }
    if (def.type === 'reveal' || def.type === 'moon') {
      platform.visuals.forEach((visual) => visual.setVisible(false).setAlpha(0));
      platform.bloom.setVisible(false).setAlpha(0);
    }
  }

  createDreamPlatformGhost(def, room, platform) {
    const color = def.type === 'moon' ? 0xcfd8ff : room.tint;
    const ghost = this.add.graphics().setDepth(2.8).setAlpha(0.36);
    ghost.lineStyle(2, color, def.type === 'moon' ? 0.52 : 0.38);
    ghost.fillStyle(color, def.type === 'moon' ? 0.055 : 0.04);
    ghost.fillRoundedRect(def.x + 8, def.y + 4, def.width - 16, Math.max(10, def.height * 0.42), 8);
    ghost.strokeRoundedRect(def.x + 8, def.y + 4, def.width - 16, Math.max(10, def.height * 0.42), 8);
    for (let x = def.x + 34; x < def.x + def.width - 20; x += 46) {
      ghost.fillCircle(x, def.y + 11 + Math.sin(x * 0.03) * 4, def.type === 'moon' ? 3.5 : 2.5);
    }
    platform.ghost = ghost;
    this.tweens.add({
      targets: ghost,
      alpha: def.type === 'moon' ? 0.5 : 0.42,
      duration: 1600 + (def.x % 5) * 120,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });
  }

  startMovingPlatform(platform) {
    this.movingPlatforms.push(platform);
    this.tweens.add({
      targets: platform,
      y: platform.homeY - 132,
      duration: 2100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
      onUpdate: () => {
        platform.body.updateFromGameObject();
        this.syncPlatformVisuals(platform);
      },
    });
  }

  startPetalPlatform(platform) {
    this.petalPlatforms.push(platform);
    const delay = Phaser.Math.Between(0, 600);
    this.tweens.add({
      targets: platform,
      y: platform.homeY - 18,
      angle: Phaser.Math.FloatBetween(-1.6, 1.6),
      duration: 1600,
      delay,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
      onUpdate: () => {
        platform.body.updateFromGameObject();
        this.syncPlatformVisuals(platform);
      },
    });
  }

  syncPlatformVisuals(platform) {
    const def = platform.journeyDef;
    const deltaY = platform.y - (def.y + def.height / 2);
    platform.visuals?.forEach((visual) => visual.setY(def.y + def.height + 4 + deltaY));
    platform.bloom?.setY(def.y + 8 + deltaY);
    platform.buds?.forEach((bud) => bud.setY(def.y + 10 + deltaY));
  }

  setPlatformEnabled(platform, enabled) {
    platform.body.enable = enabled;
    platform.visible = enabled;
    platform.visuals?.forEach((visual) => visual.setVisible(enabled));
    platform.bloom?.setVisible(enabled);
    platform.buds?.forEach((bud) => bud.setVisible(enabled));
    if (platform.ghost) platform.ghost.setVisible(!enabled);
    if (!enabled) return;
    this.playPlatformBloomSequence(platform);
  }

  playPlatformBloomSequence(platform) {
    platform.visuals?.forEach((visual, index) => {
      visual.setScale(visual.scaleX, Math.max(0.05, visual.scaleY * 0.55)).setAlpha(0);
      this.tweens.add({
        targets: visual,
        alpha: platform.journeyDef.type === 'moon' ? 0.82 : 0.96,
        scaleY: Math.abs(visual.scaleX),
        delay: 170 + index * 45,
        duration: 360 + index * 45,
        ease: 'Back.out',
      });
    });
    if (platform.bloom) {
      platform.bloom.setScale(0.18, 0.4).setAlpha(0.1);
      this.tweens.add({ targets: platform.bloom, scaleX: 1, scaleY: 1, alpha: 0.22, duration: 420, ease: 'Sine.out' });
    }
    platform.buds?.forEach((bud, index) => {
      bud.setVisible(true).setAlpha(0).setScale(bud.scaleX * 0.72);
      this.tweens.add({
        targets: bud,
        alpha: 0.72,
        scale: bud.scaleX * 1.65,
        y: bud.y - 14,
        delay: index * 55,
        duration: 240,
        yoyo: true,
        ease: 'Sine.out',
      });
    });
    this.drawBloomWeave(platform);
  }

  drawBloomWeave(platform) {
    const def = platform.journeyDef;
    if (def.type !== 'reveal' && def.type !== 'moon') return;
    const color = def.type === 'moon' ? 0xdbe8ff : 0xffb8ef;
    const weave = this.add.graphics().setDepth(5.5).setAlpha(0);
    weave.lineStyle(3, color, 0.58);
    const segments = 8;
    const top = def.y + 5;
    weave.beginPath();
    weave.moveTo(def.x + 12, top);
    for (let i = 1; i <= segments; i += 1) {
      const x = def.x + 12 + (def.width - 24) * (i / segments);
      const y = top + Math.sin(i * 1.7) * 12;
      weave.lineTo(x, y);
    }
    weave.strokePath();
    this.tweens.add({
      targets: weave,
      alpha: 0.58,
      duration: 180,
      yoyo: true,
      hold: 260,
      onComplete: () => weave.destroy(),
    });
  }

  createHazards() {
    this.hazards = this.physics.add.staticGroup();
    journeyLevel.hazards.forEach((def) => {
      const hazard = this.add.rectangle(def.x + def.width / 2, def.y + def.height / 2, def.width, def.height, 0x4d102c, 0.04)
        .setDepth(6);
      this.physics.add.existing(hazard, true);
      this.hazards.add(hazard);
      for (let x = def.x; x < def.x + def.width; x += 26) {
        const color = def.style === 'corrupt' ? 0xd72b7a : def.style === 'crystal' ? 0xa8d7ff : 0xb44792;
        this.add.triangle(x, def.y + def.height + 4, 0, 34, 13, 0, 26, 34, color, 0.76)
          .setDepth(7);
      }
    });
  }

  createAnchors() {
    this.anchors = journeyLevel.anchors.map((def) => {
      const key = def.kind === 'moon' ? 'env-dream-moon-shrine' : 'env-dream-reveal-shrine';
      const sprite = this.add.image(def.x, def.y - 30, key).setDisplaySize(108, 108).setDepth(10);
      const glow = this.add.circle(def.x, def.y - 28, 70, def.kind === 'moon' ? 0x9cd7ff : 0xf0c5ff, 0.1).setDepth(9);
      const text = this.add.text(def.x, def.y - 102, def.label, labelStyle(9, '#ecf6ff')).setOrigin(0.5).setAlpha(0.34).setDepth(11);
      this.tweens.add({ targets: glow, scale: 1.18, alpha: 0.2, duration: 1400, yoyo: true, repeat: -1 });
      return { ...def, sprite, glow, text };
    });
  }

  createCollectibles() {
    this.checkpoints = journeyLevel.checkpoints.map((def) => {
      const flower = this.add.image(def.x, def.y - 24, 'env-resting-flower').setDisplaySize(82, 82).setDepth(10);
      this.physics.add.existing(flower, true);
      flower.body.setCircle(34);
      this.add.text(def.x, def.y - 86, def.label, labelStyle(8, '#d7fff4')).setOrigin(0.5).setAlpha(0.5).setDepth(11);
      return { ...def, flower, activated: false };
    });

    this.memory = this.add.image(journeyLevel.memory.x, journeyLevel.memory.y, 'env-memory-flower').setDisplaySize(72, 72).setDepth(10);
    this.physics.add.existing(this.memory, true);
    this.memory.body.setCircle(34);
    this.secret = this.add.image(journeyLevel.secret.x, journeyLevel.secret.y, 'env-memory-flower').setDisplaySize(58, 58).setDepth(10);
    this.physics.add.existing(this.secret, true);
    this.secret.body.setCircle(28);
    this.finalMemory = this.add.image(journeyLevel.exit.x - 190, journeyLevel.exit.y + 18, 'env-memory-flower').setDisplaySize(70, 70).setDepth(10);
    this.physics.add.existing(this.finalMemory, true);
    this.finalMemory.body.setCircle(33);
    this.exit = this.add.image(journeyLevel.exit.x, journeyLevel.exit.y, 'env-exit-fracture').setDisplaySize(145, 145).setDepth(10);
    this.physics.add.existing(this.exit, true);
    this.exit.body.setCircle(64);
    this.exit.setAlpha(0.34);
  }

  createEnemies() {
    this.enemyGroup = this.physics.add.group({ allowGravity: true, collideWorldBounds: true });
    journeyLevel.enemies.forEach((def) => {
      const enemy = this.add.container(def.x, def.y).setDepth(16);
      const sprite = this.add.image(0, -22, `sprite-${def.type}`).setDisplaySize(...(enemySizes[def.type] || [56, 72]));
      enemy.add(sprite);
      this.physics.add.existing(enemy);
      enemy.body.setSize(42, 62).setOffset(-21, -52).setCollideWorldBounds(true);
      enemy.homeX = def.x;
      enemy.patrol = def.patrol;
      enemy.enemyType = def.type;
      enemy.roomId = def.roomId;
      enemy.health = def.type === 'hand' || def.type === 'eyes' ? 3 : 2;
      enemy.animator = createMonsterAnimator(this, enemy, sprite, def.type);
      enemy.body.setVelocityX(-55);
      this.enemyGroup.add(enemy);
    });
    this.physics.add.collider(this.enemyGroup, this.solids);
  }

  createGates() {
    this.gates = journeyLevel.gates.map((def) => {
      const gate = this.add.rectangle(
        def.x,
        def.y + def.height / 2,
        def.width,
        def.height,
        def.requiresMemory ? 0x2d1732 : 0xb95cab,
        def.requiresMemory ? 0.08 : 0.3,
      )
        .setDepth(13)
        .setStrokeStyle(def.requiresMemory ? 1 : 2, def.requiresMemory ? 0xd9f4ff : 0xffc8ee, def.requiresMemory ? 0.24 : 0.7);
      this.physics.add.existing(gate, true);
      gate.journeyDef = def;
      gate.open = false;
      this.solids.add(gate);
      gate.decor = def.requiresMemory ? this.createMemoryRootGateDecor(def) : [];
      gate.label = this.add.text(def.x - 26, def.y + def.height / 2, def.label, labelStyle(8, '#ffdff8'))
        .setOrigin(0.5)
        .setAngle(-90)
        .setDepth(14)
        .setAlpha(def.requiresMemory ? 0.48 : 0.72);
      return gate;
    });
  }

  createMemoryRootGateDecor(def) {
    const decor = [];
    for (let i = 0; i < 5; i += 1) {
      const y = def.y + 30 + i * (def.height - 60) / 4;
      const root = this.add.image(def.x + (i % 2 ? 18 : -14), y, 'env-hanging-roots')
        .setDepth(13.2)
        .setScale(0.22 + i * 0.018)
        .setTint(0xd9f4ff)
        .setAlpha(0.5)
        .setAngle(i % 2 ? -83 : 87);
      decor.push(root);
    }
    const flower = this.add.image(def.x - 2, def.y + def.height / 2, 'env-memory-flower')
      .setDepth(13.5)
      .setDisplaySize(46, 46)
      .setAlpha(0.64);
    decor.push(flower);
    return decor;
  }

  createPlayer() {
    this.respawnPoint = { ...journeyLevel.start };
    this.player = this.add.container(this.respawnPoint.x, this.respawnPoint.y).setDepth(20);
    this.playerGlow = this.add.ellipse(0, 2, 46, 78, palette.lucid, 0.08);
    this.playerSprite = createPlayerSprite(this, 0, -34).setDisplaySize(104, 104);
    this.player.add([this.playerGlow, this.playerSprite]);
    this.playerAnimator = createPlayerAnimator(this, this.playerSprite);
    this.physics.add.existing(this.player);
    this.player.body.setSize(28, 68).setOffset(-14, -45).setCollideWorldBounds(true);
    this.player.body.setMaxVelocity(760, 930).setDragX(1500);
    this.physics.add.collider(this.player, this.solids, this.onLand, null, this);
    this.physics.add.overlap(this.player, this.hazards, () => this.killPlayer('THE THORNS GREW TEETH'), null, this);
    this.physics.add.overlap(this.player, this.enemyGroup, (_player, enemy) => this.touchEnemy(enemy), null, this);
    this.physics.add.overlap(this.player, this.memory, () => this.collectFlower('memory'), null, this);
    this.physics.add.overlap(this.player, this.secret, () => this.collectFlower('secret'), null, this);
    this.physics.add.overlap(this.player, this.finalMemory, () => this.collectFlower('final'), null, this);
    this.checkpoints.forEach((checkpoint) => {
      this.physics.add.overlap(this.player, checkpoint.flower, () => this.activateCheckpoint(checkpoint), null, this);
    });
    this.physics.add.overlap(this.player, this.exit, () => this.completeLevel(), null, this);
  }

  createInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      left: 'A', right: 'D', up: 'W', down: 'S', jump: 'SPACE', lucid: 'Q', manipulate: 'E', dash: 'X',
    });
    this.input.keyboard.on('keydown-X', () => this.dash());
    this.input.keyboard.on('keydown-E', () => this.activateFocusedAnchor());
    this.input.keyboard.on('keydown-ESC', () => this.returnToHub());
  }

  createHud() {
    this.hud = document.getElementById('hud');
    this.promptText = this.add.text(640, 642, '', labelStyle(12, '#eaf7ff')).setOrigin(0.5).setScrollFactor(0).setDepth(100);
    this.profileText = this.add.text(32, 678, journeyElevationAscii.split('\n').slice(0, 4).join('  '), textStyle(9, '#8fbfd0'))
      .setScrollFactor(0).setDepth(100).setAlpha(0.42);
  }

  update(time, delta) {
    if (this.dying || this.levelComplete) return;
    this.updateMovement(time);
    this.updateAnchors(time, delta);
    this.updateEnemies(time);
    this.updateDashEnemyHits();
    this.updateGates();
    this.updateHud();
    if (this.enforcePlayerWorldBounds({ bottom: 'lethal', bottomPadding: 8 })) this.killPlayer('YOU FELL OUT OF THE DREAM');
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
    if (bufferedJump && (grounded || time - this.lastGroundedAt <= COYOTE_MS)) {
      this.jumpBufferedUntil = 0;
      this.lastGroundedAt = 0;
      body.setVelocityY(-JUMP_SPEED);
      this.playTone(270, 0.08);
    } else if (bufferedJump && againstWall) {
      this.jumpBufferedUntil = 0;
      body.setVelocityY(-JUMP_SPEED * 0.92);
      body.setVelocityX(body.blocked.left ? 370 : -370);
      this.playTone(350, 0.08);
    }
    if (jumpReleased && body.velocity.y < JUMP_CUT_VELOCITY) body.setVelocityY(JUMP_CUT_VELOCITY);
    this.playerFacing = left ? -1 : right ? 1 : this.playerFacing;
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
    const direction = new Phaser.Math.Vector2(horizontal || (vertical ? 0 : this.playerFacing), vertical).normalize();
    this.playerDashDirection = { x: direction.x, y: direction.y };
    this.canDash = false;
    this.isDashing = true;
    this.dashEndsAt = this.time.now + DASH_MS;
    this.player.body.setAllowGravity(false).setVelocity(direction.x * DASH_SPEED, direction.y * DASH_SPEED);
    this.playTone(540, 0.13, 0.05);
    this.scatterPetals(this.player.x, this.player.y, direction);
  }

  scatterPetals(x, y, direction = { x: 1, y: 0 }) {
    for (let i = 0; i < 9; i += 1) {
      const petal = this.add.ellipse(x, y + Phaser.Math.Between(-12, 22), Phaser.Math.Between(8, 16), Phaser.Math.Between(3, 6), i % 2 ? 0xf4d3ff : 0xcffff2, 0.58)
        .setDepth(18).setRotation(Phaser.Math.FloatBetween(-0.8, 0.8));
      this.tweens.add({
        targets: petal,
        x: x - direction.x * Phaser.Math.Between(55, 145) + Phaser.Math.Between(-24, 24),
        y: y - Phaser.Math.Between(18, 72),
        angle: Phaser.Math.Between(-220, 220),
        alpha: 0,
        scale: 0.25,
        duration: 520 + i * 35,
        ease: 'Sine.out',
        onComplete: () => petal.destroy(),
      });
    }
  }

  updateAnchors(time, _delta = 16.67) {
    this.lucidActive = this.keys.lucid.isDown && this.state.lucid > 0.1;
    const previousChannelAnchor = this.channelAnchor;
    this.focusedAnchor = this.anchors
      .filter((anchor) => !this.activatedGroups.has(anchor.group))
      .filter((anchor) => Phaser.Math.Distance.Between(this.player.x, this.player.y, anchor.x, anchor.y) < MANIPULATE_RANGE)
      .sort((a, b) => Math.abs(this.player.x - a.x) - Math.abs(this.player.x - b.x))[0];
    const lucidDelta = this.lucidActive ? -0.18 : 0.22;
    this.state.lucid = Phaser.Math.Clamp(this.state.lucid + lucidDelta, 0, 100);
    this.playerGlow.setAlpha(this.lucidActive ? 0.25 : 0.07);

    if (!this.lucidActive && this.channelAnchor && !this.activatedGroups.has(this.channelAnchor.group)) {
      this.fadePlatformPreview(this.channelAnchor.group);
      this.channelAnchor = null;
      this.channelProgress = 0;
    }
    if (this.lucidActive && this.focusedAnchor) {
      if (previousChannelAnchor && previousChannelAnchor !== this.focusedAnchor && !this.activatedGroups.has(previousChannelAnchor.group)) {
        this.fadePlatformPreview(previousChannelAnchor.group);
      }
      this.channelAnchor = this.focusedAnchor;
      this.channelProgress = 0.34;
      this.previewManipulatedPlatforms(this.focusedAnchor.group, this.focusedAnchor.kind, this.channelProgress);
    }

    this.anchors.forEach((anchor) => {
      const focused = anchor === this.focusedAnchor;
      const channelFocused = anchor === this.channelAnchor;
      const lucidFocus = focused && this.lucidActive;
      anchor.text.setAlpha(lucidFocus ? 0.95 : this.activatedGroups.has(anchor.group) ? 0.18 : focused ? 0.56 : 0.28);
      anchor.sprite.setTint(channelFocused && this.lucidActive ? 0xffffff : focused ? 0xf5fbff : anchor.kind === 'moon' ? 0xbad9ff : 0xffc8ee);
      anchor.glow.setAlpha(lucidFocus ? 0.38 : focused ? 0.22 : 0.1);
      anchor.glow.setScale(lucidFocus ? 1.2 : 1);
    });
  }

  activateFocusedAnchor() {
    if (this.dying || this.levelComplete) return;
    const focusedNow = this.anchors
      .filter((anchor) => !this.activatedGroups.has(anchor.group))
      .filter((anchor) => Phaser.Math.Distance.Between(this.player.x, this.player.y, anchor.x, anchor.y) < MANIPULATE_RANGE)
      .sort((a, b) => Math.abs(this.player.x - a.x) - Math.abs(this.player.x - b.x))[0];
    if (focusedNow) this.focusedAnchor = focusedNow;
    if (!this.keys.lucid.isDown || this.state.lucid <= 0.1 || !this.focusedAnchor) {
      this.showMessage('HOLD Q NEAR A DREAM ANCHOR', 650);
      return;
    }
    this.channelingUntil = this.time.now + 520;
    this.playPendantConnection(this.focusedAnchor);
    this.activateAnchor(this.focusedAnchor);
  }

  updateManipulationChannel(time, delta) {
    const anchor = this.focusedAnchor;
    const holding = this.keys.manipulate.isDown && anchor && !this.activatedGroups.has(anchor.group) && this.state.lucid > 0.1;
    if (!holding) {
      if (this.channelAnchor && !this.activatedGroups.has(this.channelAnchor.group)) this.fadePlatformPreview(this.channelAnchor.group);
      this.manipulationThread?.destroy();
      this.manipulationThread = null;
      this.channelAnchor = null;
      this.channelStartedAt = 0;
      this.channelProgress = Math.max(0, this.channelProgress - delta / 260);
      return;
    }

    if (this.channelAnchor !== anchor) {
      if (this.channelAnchor) this.fadePlatformPreview(this.channelAnchor.group);
      this.channelAnchor = anchor;
      this.channelProgress = 0;
      this.channelStartedAt = time;
      this.playTone(anchor.kind === 'moon' ? 190 : 240, 0.08, 0.035);
    }

    const duration = anchor.kind === 'moon' ? MOON_CHANNEL_MS : REVEAL_CHANNEL_MS;
    this.channelProgress = Phaser.Math.Clamp((time - this.channelStartedAt) / duration, 0, 1);
    this.previewManipulatedPlatforms(anchor.group, anchor.kind, this.channelProgress);
    this.drawManipulationThread(anchor, time);
    if (time > this.channelParticlesAt) {
      this.scatterDreamMotes(anchor, this.channelProgress);
      this.channelParticlesAt = time + 95;
    }

    if (this.channelProgress >= 1) this.activateAnchor(anchor);
  }

  playPendantConnection(anchor) {
    if (!anchor) return;
    const color = anchor.kind === 'moon' ? 0x9fd7f0 : 0xf6d0ff;
    const line = this.add.line(
      0,
      0,
      this.player.x,
      this.player.y + 14,
      anchor.x,
      anchor.y - 30,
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
        Phaser.Math.Linear(this.player.y + 14, anchor.y - 30, t) + Math.sin(i) * 16,
        3,
        color,
        0.72,
      ).setDepth(19);
      this.tweens.add({
        targets: mote,
        x: anchor.x,
        y: anchor.y - 30,
        alpha: 0,
        scale: 0.25,
        duration: 360 + i * 28,
        ease: 'Sine.in',
        onComplete: () => mote.destroy(),
      });
    }
  }

  previewManipulatedPlatforms(group, kind, progress) {
    const platforms = this.platformsByGroup.get(group) || [];
    platforms.forEach((platform, index) => {
      if (platform.body.enable) return;
      const alpha = Phaser.Math.Clamp(progress * 0.55 - index * 0.08, 0.04, kind === 'moon' ? 0.5 : 0.62);
      platform.visuals?.forEach((visual) => {
        visual.setVisible(true).setAlpha(alpha).setScale(visual.scaleX, Math.max(0.08, Math.abs(visual.scaleX) * (0.18 + progress * 0.44)));
      });
      platform.bloom?.setVisible(true).setAlpha(alpha * 0.45).setScale(0.4 + progress * 0.65, 0.45 + progress * 0.25);
      platform.buds?.forEach((bud, budIndex) => {
        bud.setVisible(true)
          .setAlpha(Phaser.Math.Clamp(progress * 0.7 - budIndex * 0.05, 0, 0.62))
          .setScale((kind === 'moon' ? 0.16 : 0.12) + progress * 0.12);
      });
    });
  }

  fadePlatformPreview(group) {
    const platforms = this.platformsByGroup.get(group) || [];
    platforms.forEach((platform) => {
      if (platform.body.enable) return;
      platform.visuals?.forEach((visual) => {
        this.tweens.add({
          targets: visual,
          alpha: 0,
          duration: 130,
          onComplete: () => visual.setVisible(false),
        });
      });
      if (platform.bloom) {
        this.tweens.add({
          targets: platform.bloom,
          alpha: 0,
          duration: 130,
          onComplete: () => platform.bloom.setVisible(false),
        });
      }
      platform.buds?.forEach((bud) => {
        this.tweens.add({
          targets: bud,
          alpha: 0,
          duration: 120,
          onComplete: () => bud.setVisible(false),
        });
      });
    });
  }

  drawManipulationThread(anchor, time) {
    this.manipulationThread?.destroy();
    const color = anchor.kind === 'moon' ? 0xbfdcff : 0xffc6f3;
    const thread = this.add.graphics().setDepth(19);
    thread.lineStyle(2 + this.channelProgress * 3, color, 0.2 + this.channelProgress * 0.42);
    thread.beginPath();
    const startX = this.player.x;
    const startY = this.player.y - 36;
    const midX = (this.player.x + anchor.x) / 2;
    const midY = (this.player.y + anchor.y) / 2 - 70 - Math.sin(time * 0.008) * 18;
    const endX = anchor.x;
    const endY = anchor.y - 34;
    thread.moveTo(startX, startY);
    for (let i = 1; i <= 14; i += 1) {
      const t = i / 14;
      const inv = 1 - t;
      const x = inv * inv * startX + 2 * inv * t * midX + t * t * endX;
      const y = inv * inv * startY + 2 * inv * t * midY + t * t * endY;
      thread.lineTo(x, y);
    }
    thread.strokePath();
    this.manipulationThread = thread;
  }

  scatterDreamMotes(anchor, progress) {
    const color = anchor.kind === 'moon' ? 0xd7ecff : 0xffd1f5;
    const count = progress > 0.65 ? 3 : 2;
    for (let i = 0; i < count; i += 1) {
      const startX = Phaser.Math.Linear(this.player.x, anchor.x, Phaser.Math.FloatBetween(0.2, 0.8));
      const startY = Phaser.Math.Linear(this.player.y - 30, anchor.y - 42, Phaser.Math.FloatBetween(0.2, 0.8));
      const mote = this.add.circle(startX, startY, Phaser.Math.FloatBetween(2, 5), color, 0.52).setDepth(20);
      this.tweens.add({
        targets: mote,
        x: anchor.x + Phaser.Math.Between(-22, 22),
        y: anchor.y - 38 + Phaser.Math.Between(-28, 22),
        alpha: 0,
        scale: 0.2,
        duration: 420,
        ease: 'Sine.out',
        onComplete: () => mote.destroy(),
      });
    }
  }

  activateAnchor(anchor) {
    if (!anchor || this.activatedGroups.has(anchor.group)) return;
    this.activatedGroups.add(anchor.group);
    this.channelAnchor = null;
    this.channelProgress = 0;
    this.channelStartedAt = 0;
    this.manipulationThread?.destroy();
    this.manipulationThread = null;
    const platforms = this.platformsByGroup.get(anchor.group) || [];
    platforms.forEach((platform, index) => {
      this.time.delayedCall(index * 110, () => this.setPlatformEnabled(platform, true));
    });
    this.scatterPetals(anchor.x, anchor.y - 40, { x: 0, y: -1 });
    this.playTone(anchor.kind === 'moon' ? 310 : 420, 0.18, 0.055);
  }

  updateEnemies(time) {
    this.enemyGroup.children.iterate((enemy) => {
      if (!enemy?.active || !enemy.body) return;
      if (enemy.y > ENEMY_FALL_Y) {
        enemy.destroy();
        return;
      }
      if (Math.abs(enemy.x - enemy.homeX) > enemy.patrol) {
        enemy.body.setVelocityX(enemy.x > enemy.homeX ? -55 : 55);
      }
      if (enemy.body.blocked.left) enemy.body.setVelocityX(55);
      if (enemy.body.blocked.right) enemy.body.setVelocityX(-55);
      enemy.animator?.set('stalk', time);
    });
  }

  updateGates() {
    this.gates?.forEach((gate) => {
      if (gate.open) return;
      const requiredRoomId = gate.journeyDef.requiresRoomId;
      const requiredGroup = gate.journeyDef.requiresGroup;
      const alive = requiredRoomId
        ? this.enemyGroup.children.entries.some((enemy) => (
          enemy.active && enemy.roomId === requiredRoomId && enemy.y <= ENEMY_FALL_Y
        ))
        : false;
      const groupReady = !requiredGroup || this.activatedGroups.has(requiredGroup);
      const memoryReady = !gate.journeyDef.requiresMemory || this.memoryCollected;
      if (alive || !groupReady || !memoryReady) return;
      gate.open = true;
      gate.body.enable = false;
      this.playTone(480, 0.14, 0.04);
      this.tweens.add({
        targets: [gate, gate.label, ...(gate.decor || [])],
        alpha: 0,
        scaleY: 0.08,
        duration: 460,
        ease: 'Sine.in',
        onComplete: () => {
          gate.setVisible(false);
          gate.label.setVisible(false);
        },
      });
    });
  }

  activateCheckpoint(checkpoint) {
    if (checkpoint.activated) return;
    checkpoint.activated = true;
    this.respawnPoint = { x: checkpoint.x, y: checkpoint.y - 40 };
    checkpoint.flower.setTint(0xffffff);
    this.tweens.add({ targets: checkpoint.flower, scale: 1.22, yoyo: true, duration: 220 });
    this.playTone(640, 0.16, 0.05);
  }

  updateHud() {
    const room = roomForX(this.player.x);
    if (this.channelAnchor) {
      this.promptText.setText('PRESS E - DREAM MANIPULATION');
    } else {
      this.promptText.setText(this.focusedAnchor ? `HOLD Q + PRESS E - ${this.focusedAnchor.label}` : '');
    }
    if (!this.hud) return;
    const health = Phaser.Math.Clamp(this.state.health ?? 0, 0, 100);
    const lucid = Phaser.Math.Clamp(this.state.lucid ?? 0, 0, 100);
    this.hud.innerHTML = `
      <div class="hud-card"><strong>The Moonlit Path</strong><span>${room.terrainVerb.toUpperCase()}</span></div>
      <div class="hud-card"><strong>Health</strong><span>${Math.round(health)}</span></div>
      <div class="hud-card"><strong>Lucid</strong><span>${Math.round(lucid)}</span></div>
    `;
  }

  onLand() {
    const grounded = this.player.body.blocked.down || this.player.body.touching.down;
    if (!grounded) return;
    this.canDash = true;
  }

  touchEnemy(enemy) {
    if (!enemy?.active || this.dying) return;
    if (this.isDashing) {
      this.killEnemyWithDash(enemy);
      return;
    }
    const falling = this.player.body.velocity.y > 160 && this.player.y < enemy.y - 10;
    if (falling) {
      enemy.health -= 1;
      this.player.body.setVelocityY(-320);
      flashActor(this, enemy, 0xffe5f3);
      this.playTone(620, 0.06);
      if (enemy.health <= 0) enemy.destroy();
      return;
    }
    this.state.health = Math.max(0, this.state.health - 18);
    this.player.body.setVelocity(enemy.x > this.player.x ? -300 : 300, -220);
    flashActor(this, this.player, 0xff88aa);
    if (this.state.health <= 0) this.killPlayer('THE GARDEN TOOK YOUR FACE');
  }

  updateDashEnemyHits() {
    if (!this.isDashing || this.dying) return;
    this.enemyGroup.children.iterate((enemy) => {
      if (!enemy?.active) return;
      const closeEnough = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y) < 74;
      const crossingX = Math.abs(this.player.x - enemy.x) < 64 && Math.abs(this.player.y - enemy.y) < 88;
      if (closeEnough || crossingX) this.killEnemyWithDash(enemy);
    });
  }

  killEnemyWithDash(enemy) {
    if (!enemy?.active || this.time.now < (enemy.dashKilledAt || 0)) return;
    enemy.dashKilledAt = this.time.now + 1000;
    this.player.body.setVelocityY(Math.min(this.player.body.velocity.y, -180));
    enemy.body?.setVelocity(Math.sign(enemy.x - this.player.x || 1) * 360, -260);
    flashActor(this, enemy, 0xffe5f3);
    this.playTone(90, 0.12);
    this.tweens.add({
      targets: enemy,
      alpha: 0,
      scale: 1.35,
      duration: 220,
      onComplete: () => enemy.destroy(),
    });
  }

  collectFlower(kind) {
    const target = kind === 'secret' ? this.secret : kind === 'final' ? this.finalMemory : this.memory;
    if (!target?.active) return;
    target.destroy();
    if (kind === 'secret') this.state.memoryPetals = [...new Set([...(this.state.memoryPetals || []), journeyLevel.secret.label])];
    else if (kind === 'final') {
      this.finalMemoryCollected = true;
      this.exit.setAlpha(0.96);
      this.state.fragments = [...new Set([...(this.state.fragments || []), 'meadow'])];
    } else {
      this.memoryCollected = true;
      this.state.fragments = [...new Set([...(this.state.fragments || []), 'meadow-journey-memory'])];
    }
    this.playTone(680, 0.18, 0.06);
    saveAuto(this.state);
  }

  killPlayer(message) {
    if (this.dying) return;
    this.dying = true;
    this.state.health = 100;
    const text = this.add.text(640, 300, message, titleStyle(24, '#ffd7e7')).setOrigin(0.5).setScrollFactor(0).setDepth(160);
    this.tweens.add({
      targets: text,
      alpha: 0,
      duration: 650,
      delay: 450,
      onComplete: () => {
        text.destroy();
        this.player.setPosition(this.respawnPoint.x, this.respawnPoint.y);
        this.player.body.setVelocity(0, 0);
        this.dying = false;
      },
    });
  }

  completeLevel() {
    if (this.levelComplete) return;
    const missingManipulations = (journeyLevel.requiredManipulationGroups || [])
      .filter((group) => !this.activatedGroups.has(group));
    if (missingManipulations.length) {
      this.playTone(120, 0.12, 0.04);
      const text = this.add.text(640, 300, 'THE DREAM HAS NOT FULLY ANSWERED', labelStyle(12, '#ffdff8'))
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(180);
      this.tweens.add({ targets: text, alpha: 0, duration: 700, delay: 620, onComplete: () => text.destroy() });
      return;
    }
    if (!this.finalMemoryCollected) {
      this.playTone(120, 0.12, 0.04);
      const text = this.add.text(640, 300, 'THE FRACTURE WAITS FOR THE LAST MEMORY', labelStyle(12, '#ffdff8'))
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(180);
      this.tweens.add({ targets: text, alpha: 0, duration: 620, delay: 540, onComplete: () => text.destroy() });
      return;
    }
    const finalEnemyAlive = this.enemyGroup.children.entries.some((enemy) => (
      enemy.active && enemy.roomId === 'last-meadow' && enemy.y <= ENEMY_FALL_Y
    ));
    if (finalEnemyAlive) {
      this.playTone(120, 0.12, 0.04);
      const text = this.add.text(640, 300, 'THE LAST MEADOW IS STILL WATCHING', labelStyle(12, '#ffdff8'))
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(180);
      this.tweens.add({ targets: text, alpha: 0, duration: 620, delay: 540, onComplete: () => text.destroy() });
      return;
    }
    this.levelComplete = true;
    this.state.completedLevels = [...new Set([...(this.state.completedLevels || []), journeyLevel.id])];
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
    const text = this.add.text(640, 314, 'THE LANDSCAPE REMEMBERS THE PATH', titleStyle(24, '#eef7ff'))
      .setOrigin(0.5).setScrollFactor(0).setDepth(180);
    this.tweens.add({
      targets: text,
      alpha: 0,
      duration: 900,
      delay: 1200,
      onComplete: () => this.returnToHub(),
    });
  }

  returnToHub() {
    this.scene.start('MeadowHubScene', { state: this.state });
  }
}
