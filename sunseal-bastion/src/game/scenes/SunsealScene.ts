import Phaser from 'phaser';
import {
  buildTileRules,
  difficulties,
  enemyData,
  palette,
  towerData,
  worldOneLevels,
  type BuildTile,
  type DifficultyId,
  type TowerId,
  type TowerPathId,
} from '../config/gameData';
import { enemySpriteKeys, environmentSpriteKeys, spriteManifest, towerSpriteKeys } from '../assets/sprites';
import { TowerDefenseGame, type EnemyState, type TowerState } from '../systems/towerDefense';

type ScreenMode = 'title' | 'game';
type MenuMode = 'none' | 'pause' | 'options' | 'load' | 'credits';
type TutorialAction = 'build' | 'wave' | 'upgrade' | 'targeting' | 'active' | 'tower' | 'path';

interface TutorialStep {
  title: string;
  text: string;
  cue: string;
  card: string;
  allowed: TutorialAction[];
  tower?: TowerId;
  tile?: string;
}

const saveKey = 'sunsealBastionSave';
const settingsKey = 'sunsealBastionSettings';

const playfield = {
  x: 258,
  y: 70,
  scaleX: 0.56,
  scaleY: 0.68,
  centerX: 640,
  centerY: 360,
  spreadX: 1,
  spreadY: 1,
};

export class SunsealScene extends Phaser.Scene {
  private sim = new TowerDefenseGame();
  private ground!: Phaser.GameObjects.Graphics;
  private decorationsLayer!: Phaser.GameObjects.Container;
  private paths!: Phaser.GameObjects.Graphics;
  private towersLayer!: Phaser.GameObjects.Container;
  private enemiesLayer!: Phaser.GameObjects.Container;
  private fx!: Phaser.GameObjects.Graphics;
  private rangeCircle!: Phaser.GameObjects.Graphics;
  private links!: Phaser.GameObjects.Graphics;
  private tutorialCardTitle?: Phaser.GameObjects.Text;
  private tutorialCardBody?: Phaser.GameObjects.Text;
  private hudRoot?: HTMLElement;
  private enemyViews = new Map<number, Phaser.GameObjects.Container>();
  private towerViews = new Map<number, Phaser.GameObjects.Container>();
  private lastHud = '';
  private lastHudRender = 0;
  private hoverTileId?: string;
  private hoveredLink?: string;
  private screenMode: ScreenMode = 'title';
  private menuMode: MenuMode = 'none';
  private optionsReturn: MenuMode = 'none';
  private settings = { music: 0.7, sfx: 0.8 };
  private tutorialStep = 0;
  private tutorialTargetingDone = false;
  private tutorialNotice = '';
  private lastGoldDisplay = 0;
  private readonly tutorialSteps: TutorialStep[] = [
    {
      title: 'Place the First Defender',
      text: 'Build a Desert Archer on the marked Ancient Platform.',
      cue: 'Click the glowing platform',
      card: 'Ancient Platform | Click to Build',
      allowed: ['tower', 'build'],
      tower: 'archer',
      tile: 'a',
    },
    {
      title: 'Begin the First Wave',
      text: 'Start the wave and watch enemies follow the road toward the Sacred Seal.',
      cue: 'Start wave',
      card: 'The road shows enemy movement',
      allowed: ['wave'],
    },
    {
      title: 'Hold the Road',
      text: 'Let the archer defeat the scarabs. The next lesson opens when the wave clears.',
      cue: 'Defeat scarabs',
      card: 'Scarab | Low HP',
      allowed: [],
    },
    {
      title: 'Choose an Upgrade',
      text: 'Upgrade the archer once to lock in a path and improve the tower.',
      cue: 'Upgrade available',
      card: 'Piercing Arrow | Hits 2 enemies',
      allowed: ['path', 'upgrade'],
    },
    {
      title: 'Add a Sun Priest',
      text: 'Build a Sun Priest on the marked Sun Altar to bless nearby towers.',
      cue: 'Build support',
      card: 'Sun Priest | Blesses towers',
      allowed: ['tower', 'build'],
      tower: 'priest',
      tile: 'b',
    },
    {
      title: 'Create a Sacred Link',
      text: 'Build an Obelisk Engineer inside the same range to create a working Sacred Link.',
      cue: 'Create link',
      card: 'Sacred Link | Solar Mark active',
      allowed: ['tower', 'build'],
      tower: 'obelisk',
      tile: 'c',
    },
    {
      title: 'Set Target Priority',
      text: 'Cycle targeting so the selected tower can respond to enemy roles.',
      cue: 'Cycle target',
      card: 'Targeting | Choose priority',
      allowed: ['targeting'],
    },
    {
      title: 'Counter Mixed Enemies',
      text: 'Start the second wave. Fast and armored enemies need the linked defense.',
      cue: 'Start trial',
      card: 'Sand Runner | Very Fast',
      allowed: ['wave'],
    },
    {
      title: 'Wait for the Drill to Clear',
      text: 'The next lesson opens after this wave is defeated.',
      cue: 'Clear wave',
      card: 'Armored enemies resist arrows',
      allowed: [],
    },
    {
      title: 'Build the Finisher',
      text: 'Build a Catapult Crew on the marked foundation for heavy impact damage.',
      cue: 'Build finisher',
      card: 'Catapult | Crushes groups',
      allowed: ['tower', 'build'],
      tower: 'catapult',
      tile: 'd',
    },
    {
      title: 'Prepare an Active Ability',
      text: 'Upgrade the Catapult Crew to Level 5. Only this upgrade action is available.',
      cue: 'Max upgrade',
      card: 'Level 5 unlocks active power',
      allowed: ['path', 'upgrade'],
    },
    {
      title: 'Use the Active Ability',
      text: 'Use Pyramid Breaker to learn Level 5 active timing.',
      cue: 'Use active',
      card: 'Pyramid Breaker | Massive hit',
      allowed: ['active'],
    },
    {
      title: 'Free Drill',
      text: 'All tutorial locks are lifted. Finish the remaining waves and complete training.',
      cue: 'Finish trial',
      card: 'All tools unlocked',
      allowed: ['wave', 'upgrade', 'targeting', 'active', 'tower', 'path', 'build'],
    },
  ];

  preload(): void {
    for (const asset of spriteManifest) {
      this.load.svg(asset.key, asset.url, { width: 128, height: 128 });
    }
  }

  constructor() {
    super('SunsealScene');
  }

  create(): void {
    this.hudRoot = document.querySelector<HTMLElement>('#hud-root') ?? undefined;
    this.ground = this.add.graphics();
    this.decorationsLayer = this.add.container(0, 0);
    this.paths = this.add.graphics();
    this.towersLayer = this.add.container(0, 0);
    this.enemiesLayer = this.add.container(0, 0);
    this.links = this.add.graphics();
    this.fx = this.add.graphics();
    this.rangeCircle = this.add.graphics();
    this.drawMap();
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.handlePointer(pointer));
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => this.handlePointerMove(pointer));
    this.input.keyboard?.on('keydown-SPACE', () => this.runTutorialAction('wave', () => this.sim.startWave()));
    this.input.keyboard?.on('keydown-A', () => this.runTutorialAction('active', () => this.sim.useActive()));
    this.input.keyboard?.on('keydown-U', () => this.runTutorialAction('upgrade', () => this.sim.upgradeTower()));
    this.input.keyboard?.on('keydown-T', () => this.runTutorialAction('targeting', () => {
      this.sim.cycleTargeting();
      this.tutorialTargetingDone = true;
    }));
    this.input.keyboard?.on('keydown-ESC', () => this.handleEscape());
    this.input.keyboard?.on('keydown-N', () => { if (this.screenMode === 'title') this.startNewGame(); });
    this.input.keyboard?.on('keydown-C', () => { if (this.screenMode === 'title') this.continueGame(); });
    this.input.keyboard?.on('keydown-L', () => { if (this.screenMode === 'title') this.openMenu('load'); });
    this.input.keyboard?.on('keydown-O', () => { if (this.screenMode === 'title') this.openOptions('none'); });
    this.input.keyboard?.on('keydown-ONE', () => this.sim.setSpeed(1));
    this.input.keyboard?.on('keydown-TWO', () => this.sim.setSpeed(2));
    this.input.keyboard?.on('keydown-THREE', () => this.sim.setSpeed(3));
    window.addEventListener('click', this.handleHudClick);
    window.addEventListener('input', this.handleHudInput);
    window.addEventListener('mouseover', this.handleHudHover);
    window.addEventListener('mouseout', this.handleHudHoverOut);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('click', this.handleHudClick));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('input', this.handleHudInput));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('mouseover', this.handleHudHover));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('mouseout', this.handleHudHoverOut));
    this.settings = this.loadSettings();
    this.renderHud(true);
  }

  update(_: number, delta: number): void {
    if (this.screenMode !== 'game' || this.menuMode === 'pause' || this.menuMode === 'options' || this.menuMode === 'load') {
      this.syncViews();
      this.consumeFx();
      this.advanceTutorial();
      this.renderHud();
      return;
    }
    this.sim.update(delta / 1000);
    this.syncViews();
    this.consumeFx();
    this.advanceTutorial();
    this.renderHud();
  }

  private drawMap(): void {
    const { level } = this.sim.getSnapshot();
    this.ground.clear();
    this.decorationsLayer.each((child: Phaser.GameObjects.GameObject) => this.tweens.killTweensOf(child));
    this.decorationsLayer.removeAll(true);
    this.drawBackdrop(level.id);
    this.drawMapDecorations(level.id);

    this.paths.clear();
    for (const path of level.paths) {
      this.drawPolyline(path, 50, 0x5a3824, 0.58);
      this.drawPolyline(path, 40, 0x8f6741, 1);
      this.drawPolyline(path, 24, 0xd0a35c, 1);
      this.drawRoadStones(path);
      this.drawPolyline(path, 4, 0xffe29b, 0.38);
    }
    if (level.airPath) {
      this.drawPolyline(level.airPath, 10, 0xffdf72, 0.25);
      this.drawPolyline(level.airPath, 2, 0xfff0a6, 0.8);
    }
    for (const tile of level.buildTiles) {
      this.drawTile(tile);
    }
    this.drawSeal();
  }

  private drawBackdrop(levelId: string): void {
    const oasisTint = levelId.includes('oasis') || levelId.includes('priest');
    const tombTint = levelId.includes('tomb') || levelId.includes('pharaoh');
    const golemTint = levelId.includes('golem') || levelId.includes('obelisk');
    this.ground.fillGradientStyle(
      tombTint ? 0x2a160f : 0x5b341c,
      golemTint ? 0x4a3524 : 0x6d3d20,
      oasisTint ? 0xb78d42 : 0xb67a32,
      tombTint ? 0x5d3922 : 0x9b642e,
      1,
    );
    this.ground.fillRect(0, 0, 1280, 720);

    this.ground.fillStyle(0x3a2418, 0.55);
    this.ground.fillTriangle(0, 185, 180, 70, 380, 185);
    this.ground.fillTriangle(250, 175, 430, 55, 640, 175);
    this.ground.fillTriangle(820, 155, 1040, 10, 1280, 155);

    this.ground.fillStyle(0x38261a, 0.64);
    this.ground.fillTriangle(928, 114, 1132, 114, 1030, -80);
    this.ground.fillTriangle(1045, 145, 1270, 145, 1160, -38);
    this.ground.fillStyle(0xc99542, 0.12);
    this.ground.fillTriangle(970, 112, 1085, 112, 1030, 0);

    this.ground.fillStyle(0xf2c14e, 0.16);
    for (let i = 0; i < 42; i += 1) {
      const x = (i * 97) % 1320;
      const y = 95 + ((i * 53) % 535);
      this.ground.fillEllipse(x, y, 155 + (i % 4) * 18, 18 + (i % 3) * 4);
    }

    this.ground.fillStyle(0x744923, 0.34);
    this.ground.fillRect(0, 622, 1280, 98);
    this.ground.lineStyle(3, 0xe0ad58, 0.16);
    for (let i = 0; i < 10; i += 1) {
      this.ground.lineBetween(i * 145 - 40, 640 + (i % 2) * 18, i * 145 + 120, 610 + (i % 3) * 20);
    }

    if (oasisTint) {
      this.ground.fillStyle(0x236c63, 0.78);
      this.ground.fillEllipse(180, 612, 230, 60);
      this.ground.fillStyle(0x8fdcc9, 0.22);
      this.ground.fillEllipse(178, 606, 150, 25);
    }
  }

  private drawMapDecorations(levelId: string): void {
    const { level } = this.sim.getSnapshot();
    type DecorationMotion = 'sway' | 'pulse' | 'breathe' | 'drift' | 'shimmer' | 'none';
    const distanceToPath = (x: number, y: number): number => {
      let best = Number.POSITIVE_INFINITY;
      const allPaths = level.airPath ? [...level.paths, level.airPath] : level.paths;
      for (const path of allPaths) {
        for (let i = 0; i < path.length - 1; i += 1) {
          best = Math.min(best, this.distanceToSegment(x, y, path[i], path[i + 1]));
        }
      }
      return best;
    };
    const placeDecoration = (
      key: string,
      x: number,
      y: number,
      width: number,
      height: number,
      motion: DecorationMotion = 'none',
      alpha = 1,
      clearance = 80,
    ) => {
      const p = this.toDisplay(x, y);
      const pathClearance = distanceToPath(x, y);
      const resolvedAlpha = pathClearance < clearance ? Math.min(alpha, 0.38 + (pathClearance / clearance) * 0.28) : alpha;
      const image = this.add.image(p.x, p.y, key).setDisplaySize(width, height).setAlpha(resolvedAlpha);
      this.decorationsLayer.add(image);
      if (motion === 'sway') {
        image.setOrigin(0.5, 0.92);
        this.tweens.add({
          targets: image,
          angle: { from: -1.8, to: 1.8 },
          duration: 2600 + Phaser.Math.Between(0, 600),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
      if (motion === 'pulse') {
        this.tweens.add({
          targets: image,
          alpha: { from: resolvedAlpha * 0.78, to: resolvedAlpha },
          scaleX: { from: image.scaleX * 0.985, to: image.scaleX * 1.015 },
          scaleY: { from: image.scaleY * 0.985, to: image.scaleY * 1.015 },
          duration: 1800 + Phaser.Math.Between(0, 500),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
      if (motion === 'breathe') {
        this.tweens.add({
          targets: image,
          scaleX: { from: image.scaleX * 0.98, to: image.scaleX * 1.03 },
          scaleY: { from: image.scaleY * 0.96, to: image.scaleY * 1.02 },
          duration: 1450 + Phaser.Math.Between(0, 500),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
      if (motion === 'drift') {
        this.tweens.add({
          targets: image,
          x: p.x + 9,
          alpha: { from: resolvedAlpha * 0.5, to: resolvedAlpha },
          duration: 3000 + Phaser.Math.Between(0, 700),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
      if (motion === 'shimmer') {
        this.tweens.add({
          targets: image,
          alpha: { from: resolvedAlpha * 0.72, to: resolvedAlpha },
          x: p.x + 8,
          duration: 5200 + Phaser.Math.Between(0, 900),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
      return image;
    };
    const placeFloor = (key: string, alpha: number) => {
      const tile = this.add.tileSprite(640, 360, 720, 410, key).setAlpha(alpha);
      this.decorationsLayer.add(tile);
      this.tweens.add({
        targets: tile,
        tilePositionX: 56,
        tilePositionY: 18,
        alpha: { from: alpha * 0.72, to: alpha },
        duration: 9000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    };
    const tombFloor = levelId.includes('tomb') || levelId.includes('pharaoh') || levelId.includes('obelisk') || levelId.includes('priest');
    placeFloor(tombFloor ? environmentSpriteKeys.templeFloorTile : environmentSpriteKeys.sandFloorTile, tombFloor ? 0.22 : 0.16);
    placeDecoration(environmentSpriteKeys.mountainRange, 300, 126, 310, 130, 'drift', 0.58, 0);
    placeDecoration(environmentSpriteKeys.mountainRange, 930, 110, 360, 150, 'drift', 0.64, 0);
    const drawObelisk = (x: number, y: number, height = 82, broken = false) => {
      placeDecoration(environmentSpriteKeys.brokenObelisk, x, y - height * 0.08, broken ? 74 : 66, height * 1.35, broken ? 'pulse' : 'none', broken ? 1 : 0.92, 95);
    };
    const drawBurrow = (x: number, y: number, scale = 1) => {
      placeDecoration(environmentSpriteKeys.scarabBurrow, x, y, 112 * scale, 74 * scale, 'breathe', 0.95, 76);
    };
    const drawPalm = (x: number, y: number) => {
      const p = this.toDisplay(x, y);
      this.ground.lineStyle(6, 0x5b341c, 0.9);
      this.ground.lineBetween(p.x, p.y + 34, p.x + 10, p.y - 28);
      this.ground.fillStyle(0x2d9f91, 0.72);
      for (let i = 0; i < 5; i += 1) {
        this.ground.fillEllipse(p.x + Math.cos(i * 1.25) * 22, p.y - 30 + Math.sin(i * 1.25) * 8, 48, 13);
      }
    };
    const drawRuts = (y: number) => {
      placeDecoration(environmentSpriteKeys.chariotRuts, 610, y + 10, 520, 96, 'drift', 0.45, 0);
    };
    const drawColumn = (x: number, y: number, fallen = false) => {
      const p = this.toDisplay(x, y);
      this.ground.fillStyle(0x8b8065, 0.92);
      if (fallen) {
        this.ground.fillRoundedRect(p.x - 48, p.y - 9, 96, 18, 5);
        this.ground.lineStyle(2, 0x3a2618, 0.38);
        this.ground.lineBetween(p.x - 28, p.y - 9, p.x - 28, p.y + 9);
        this.ground.lineBetween(p.x + 16, p.y - 9, p.x + 16, p.y + 9);
      } else {
        this.ground.fillRoundedRect(p.x - 10, p.y - 58, 20, 80, 4);
        this.ground.fillRect(p.x - 20, p.y - 62, 40, 10);
        this.ground.fillRect(p.x - 22, p.y + 18, 44, 10);
      }
    };
    const drawSphinxHead = (x: number, y: number, scale = 1) => {
      placeDecoration(environmentSpriteKeys.sphinxHead, x, y, 96 * scale, 78 * scale, 'none', 0.95, 100);
    };
    const drawPottery = (x: number, y: number) => {
      const p = this.toDisplay(x, y);
      this.ground.fillStyle(0x9b5630, 0.82);
      this.ground.fillEllipse(p.x, p.y, 22, 18);
      this.ground.fillRect(p.x - 8, p.y - 16, 16, 18);
      this.ground.fillStyle(0x5b341c, 0.9);
      this.ground.fillEllipse(p.x, p.y - 16, 16, 6);
    };
    const drawBanners = (x: number, y: number) => {
      const p = this.toDisplay(x, y);
      this.ground.lineStyle(3, 0x4a2a18, 0.9);
      this.ground.lineBetween(p.x, p.y - 58, p.x, p.y + 22);
      this.ground.fillStyle(0xb5452f, 0.72);
      this.ground.fillTriangle(p.x + 2, p.y - 56, p.x + 42, p.y - 44, p.x + 2, p.y - 26);
    };
    const drawArch = (x: number, y: number) => {
      const p = this.toDisplay(x, y);
      this.ground.lineStyle(9, 0x6e6657, 0.9);
      this.ground.strokeCircle(p.x, p.y, 44);
      this.ground.fillStyle(0x5b341c, 1);
      this.ground.fillRect(p.x - 53, p.y, 106, 55);
      this.ground.fillStyle(0x6e6657, 0.9);
      this.ground.fillRect(p.x - 55, p.y, 18, 60);
      this.ground.fillRect(p.x + 37, p.y, 18, 60);
    };
    const drawBones = (x: number, y: number) => {
      const p = this.toDisplay(x, y);
      this.ground.lineStyle(4, 0xd9c49b, 0.74);
      this.ground.lineBetween(p.x - 20, p.y - 4, p.x + 20, p.y + 5);
      this.ground.lineBetween(p.x - 16, p.y + 8, p.x + 16, p.y - 10);
      this.ground.fillStyle(0xd9c49b, 0.8);
      this.ground.fillCircle(p.x - 24, p.y - 6, 5);
      this.ground.fillCircle(p.x + 24, p.y + 7, 5);
    };
    const drawCart = (x: number, y: number) => {
      const p = this.toDisplay(x, y);
      this.ground.fillStyle(0x5b341c, 0.82);
      this.ground.fillRoundedRect(p.x - 38, p.y - 16, 76, 28, 5);
      this.ground.lineStyle(4, 0x2a1b12, 0.8);
      this.ground.strokeCircle(p.x - 24, p.y + 18, 12);
      this.ground.strokeCircle(p.x + 24, p.y + 18, 12);
      this.ground.lineBetween(p.x + 38, p.y - 8, p.x + 70, p.y - 26);
    };
    const drawDiscShrine = (x: number, y: number, scale = 1) => {
      const p = this.toDisplay(x, y);
      this.ground.fillStyle(0x4f493e, 0.9);
      this.ground.fillRect(p.x - 34 * scale, p.y + 12 * scale, 68 * scale, 14 * scale);
      this.ground.fillRect(p.x - 8 * scale, p.y - 48 * scale, 16 * scale, 60 * scale);
      this.ground.lineStyle(4, 0xffdf72, 0.72);
      this.ground.strokeCircle(p.x, p.y - 56 * scale, 24 * scale);
      this.ground.fillStyle(0xffdf72, 0.28);
      this.ground.fillCircle(p.x, p.y - 56 * scale, 18 * scale);
    };
    const drawCliff = (x: number, y: number, width: number, height: number) => {
      placeDecoration(environmentSpriteKeys.raisedTerrace, x, y, width, Math.max(height, 86), 'none', 0.76, 95);
    };
    const drawGlyphFloor = (x: number, y: number, width: number, height: number) => {
      placeDecoration(environmentSpriteKeys.glyphFloor, x, y, width, height, 'shimmer', 0.54, 0);
    };
    const drawGolemShard = (x: number, y: number, scale = 1) => {
      const p = this.toDisplay(x, y);
      this.ground.fillStyle(0x4f493e, 0.88);
      this.ground.fillPoints([
        new Phaser.Geom.Point(p.x - 30 * scale, p.y + 12 * scale),
        new Phaser.Geom.Point(p.x - 8 * scale, p.y - 24 * scale),
        new Phaser.Geom.Point(p.x + 28 * scale, p.y - 8 * scale),
        new Phaser.Geom.Point(p.x + 18 * scale, p.y + 22 * scale),
      ], true);
      this.ground.lineStyle(2, 0xffdf72, 0.24);
      this.ground.lineBetween(p.x - 8 * scale, p.y - 16 * scale, p.x + 12 * scale, p.y + 12 * scale);
    };
    const drawTempleGate = (x: number, y: number, width = 150, height = 95) => {
      placeDecoration(environmentSpriteKeys.sealedGate, x, y, width, height * 1.28, 'pulse', 0.88, 105);
    };
    const drawScarabTrail = (x: number, y: number, count = 6) => {
      for (let i = 0; i < count; i += 1) {
        const p = this.toDisplay(x + i * 18, y + Math.sin(i) * 12);
        this.ground.fillStyle(0x1d1410, 0.7);
        this.ground.fillEllipse(p.x, p.y, 11, 7);
        this.ground.fillStyle(0xffdf72, 0.38);
        this.ground.fillCircle(p.x + 3, p.y - 1, 1.5);
      }
    };
    const drawDustDevil = (x: number, y: number, scale = 1) => {
      const p = this.toDisplay(x, y);
      const dust = this.add.graphics();
      dust.lineStyle(3, 0xf2c14e, 0.18);
      dust.strokeEllipse(0, -18 * scale, 34 * scale, 12 * scale);
      dust.strokeEllipse(0, -4 * scale, 48 * scale, 14 * scale);
      dust.strokeEllipse(0, 12 * scale, 28 * scale, 9 * scale);
      dust.fillStyle(0xf2c14e, 0.1);
      dust.fillEllipse(0, 5 * scale, 52 * scale, 18 * scale);
      dust.setPosition(p.x, p.y);
      this.decorationsLayer.add(dust);
      this.tweens.add({
        targets: dust,
        x: p.x + 26 * scale,
        y: p.y - 5 * scale,
        angle: 9,
        alpha: { from: 0.35, to: 0.9 },
        duration: 4200 + Phaser.Math.Between(0, 900),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    };
    const drawScarabCrawl = (x: number, y: number, count = 4) => {
      const group = this.add.container(0, 0);
      for (let i = 0; i < count; i += 1) {
        const p = this.toDisplay(x + i * 14, y + Math.sin(i) * 5);
        const beetle = this.add.ellipse(p.x, p.y, 8, 5, 0x1d1410, 0.82);
        const eye = this.add.circle(p.x + 2, p.y - 1, 1.2, 0xffdf72, 0.58);
        group.add([beetle, eye]);
      }
      this.decorationsLayer.add(group);
      this.tweens.add({
        targets: group,
        x: 38,
        y: -6,
        duration: 3100 + Phaser.Math.Between(0, 700),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    };
    const drawRaStatue = (x: number, y: number, scale = 1) => {
      placeDecoration(environmentSpriteKeys.raStatue, x, y, 126 * scale, 126 * scale, 'pulse', 0.95, 115);
    };
    const drawBuriedPyramid = (x: number, y: number, scale = 1) => {
      placeDecoration(environmentSpriteKeys.buriedPyramid, x, y, 150 * scale, 100 * scale, 'none', 0.86, 100);
    };
    const drawPalmGrove = (x: number, y: number) => {
      placeDecoration(environmentSpriteKeys.palmGrove, x, y, 132, 116, 'sway', 0.92, 90);
    };
    const drawRepairObelisk = (x: number, y: number) => {
      placeDecoration(environmentSpriteKeys.brokenObelisk, x, y, 86, 118, 'pulse', 0.95, 105);
    };
    const drawSealedGate = (x: number, y: number, width = 120) => {
      placeDecoration(environmentSpriteKeys.sealedGate, x, y, width, 112, 'pulse', 0.9, 110);
    };
    const drawRaisedTerrace = (x: number, y: number, width: number, height: number) => {
      placeDecoration(environmentSpriteKeys.raisedTerrace, x, y, width, height * 1.3, 'none', 0.78, 95);
    };
    const drawSmallTemple = (x: number, y: number, scale = 1) => {
      placeDecoration(environmentSpriteKeys.smallTemple, x, y, 150 * scale, 122 * scale, 'pulse', 0.72, 125);
    };
    const drawTempleFacade = (x: number, y: number, scale = 1) => {
      placeDecoration(environmentSpriteKeys.templeFacade, x, y, 220 * scale, 146 * scale, 'pulse', 0.68, 140);
    };

    switch (levelId) {
      case 'order-of-the-sun-training':
        drawRaStatue(305, 155, 1.04);
        drawSmallTemple(270, 640, 0.84);
        drawTempleFacade(1015, 120, 0.58);
        drawDiscShrine(345, 465, 0.78);
        drawPalmGrove(160, 650);
        drawBurrow(1135, 630, 0.82);
        drawRepairObelisk(1105, 88);
        drawSphinxHead(915, 525, 0.82);
        drawColumn(435, 645, true);
        drawGlyphFloor(585, 650, 210, 56);
        drawBanners(840, 430);
        break;
      case 'road-to-the-first-seal':
        drawSmallTemple(655, 125, 0.86);
        drawRaisedTerrace(365, 155, 210, 64);
        drawArch(265, 565);
        drawSealedGate(1110, 235, 128);
        drawColumn(775, 220);
        drawColumn(845, 220);
        drawBuriedPyramid(990, 565, 0.72);
        drawPottery(975, 585);
        drawSphinxHead(1110, 520, 0.85);
        drawGlyphFloor(505, 205, 190, 58);
        break;
      case 'dunes-of-the-runners':
        drawCliff(355, 650, 380, 74);
        drawBuriedPyramid(445, 118, 0.72);
        drawBanners(330, 150);
        drawCart(520, 585);
        drawColumn(780, 120, true);
        drawSphinxHead(1015, 555, 0.9);
        drawBones(890, 185);
        drawRuts(205);
        drawRuts(595);
        break;
      case 'broken-obelisk-road':
        drawRepairObelisk(155, 115);
        drawRepairObelisk(560, 625);
        drawObelisk(1015, 105, 112, false);
        drawDiscShrine(975, 350, 0.82);
        drawColumn(405, 610, true);
        drawGlyphFloor(640, 390, 260, 76);
        drawBanners(1090, 550);
        break;
      case 'scarab-burrow-crossing':
        drawBurrow(185, 210, 1.05);
        drawBurrow(560, 610, 1.18);
        drawBurrow(940, 250, 1.02);
        drawScarabTrail(225, 560, 10);
        drawSealedGate(1135, 145, 108);
        drawPottery(700, 210);
        drawSphinxHead(1090, 580, 0.75);
        drawBones(820, 185);
        drawColumn(430, 215, true);
        break;
      case 'shielded-tomb-march':
        drawTempleFacade(610, 120, 0.92);
        drawSealedGate(255, 130, 122);
        drawRaisedTerrace(610, 595, 230, 74);
        drawSphinxHead(700, 600, 1.05);
        drawColumn(1005, 125);
        drawColumn(1070, 130, true);
        drawBones(215, 535);
        drawBanners(1115, 330);
        drawGlyphFloor(565, 500, 185, 62);
        break;
      case 'oasis-of-sun-discs': {
        const p = this.toDisplay(605, 610);
        this.ground.fillStyle(0x236c63, 0.86);
        this.ground.fillEllipse(p.x, p.y, 310, 76);
        this.ground.fillStyle(0x8fdcc9, 0.24);
        this.ground.fillEllipse(p.x + 8, p.y - 5, 210, 30);
        drawPalmGrove(520, 565);
        drawPalmGrove(735, 610);
        drawDiscShrine(925, 215, 1.05);
        drawBuriedPyramid(1010, 585, 0.72);
        drawColumn(455, 175);
        drawPottery(265, 560);
        break;
      }
      case 'priest-procession':
        drawTempleFacade(640, 34, 0.68);
        drawSealedGate(115, 135, 108);
        drawBanners(210, 285);
        drawBanners(905, 185);
        drawColumn(455, 115);
        drawColumn(790, 610);
        drawGlyphFloor(620, 350, 300, 82);
        drawDiscShrine(1015, 500, 0.75);
        drawPottery(1110, 575);
        drawBones(970, 260);
        break;
      case 'royal-chariot-charge':
        drawRuts(180);
        drawRuts(620);
        drawRuts(400);
        drawCart(210, 205);
        drawCart(760, 610);
        drawBanners(390, 245);
        drawColumn(510, 610, true);
        drawPottery(1040, 255);
        drawBones(1120, 535);
        drawCliff(760, 655, 470, 78);
        break;
      case 'obelisk-golem-march':
        drawRepairObelisk(310, 130);
        drawRepairObelisk(890, 115);
        drawObelisk(1065, 235, 100, false);
        drawGolemShard(515, 625, 1);
        drawGolemShard(720, 625, 0.9);
        drawGolemShard(930, 620, 1.1);
        drawRaisedTerrace(680, 90, 210, 60);
        drawSphinxHead(1035, 585, 0.8);
        drawGlyphFloor(625, 320, 240, 70);
        break;
      case 'tomb-of-the-forgotten-pharaoh':
        drawTempleFacade(650, 28, 0.68);
        drawSealedGate(1145, 112, 160);
        drawRepairObelisk(170, 120);
        drawObelisk(1015, 105, 98, false);
        drawRepairObelisk(1165, 650);
        drawArch(735, 615);
        drawBanners(1005, 145);
        drawGolemShard(850, 535, 0.9);
        drawSphinxHead(470, 610, 0.8);
        drawGlyphFloor(640, 395, 330, 86);
        drawBuriedPyramid(485, 130, 0.78);
        drawBones(240, 200);
        break;
      default:
        drawPottery(650, 560);
        drawColumn(450, 220, true);
    }
    drawDustDevil(235, 505, 0.72);
    drawDustDevil(930, 225, 0.58);
    if (levelId.includes('scarab') || levelId.includes('training') || levelId.includes('pharaoh')) {
      drawScarabCrawl(215, 545, 5);
      drawScarabCrawl(900, 535, 4);
    }
  }

  private drawRoadStones(points: Array<{ x: number; y: number }>): void {
    this.paths.lineStyle(1, 0x5e3b24, 0.24);
    points.forEach((point, pointIndex) => {
      if (pointIndex === points.length - 1) return;
      const next = points[pointIndex + 1];
      const steps = Math.max(1, Math.floor(Phaser.Math.Distance.Between(point.x, point.y, next.x, next.y) / 108));
      for (let i = 0; i < steps; i += 1) {
        const t = (i + 0.5) / steps;
        const wx = Phaser.Math.Linear(point.x, next.x, t);
        const wy = Phaser.Math.Linear(point.y, next.y, t);
        const p = this.toDisplay(wx, wy);
        const w = 18 + ((i + pointIndex) % 3) * 8;
        const h = 7 + ((i + pointIndex) % 2) * 4;
        this.paths.fillStyle((i + pointIndex) % 2 === 0 ? 0xe0ad58 : 0x9d7040, 0.16);
        this.paths.fillRoundedRect(p.x - w / 2, p.y - h / 2, w, h, 3);
        if ((i + pointIndex) % 3 === 0) {
          this.paths.lineBetween(p.x - w / 2, p.y, p.x + w / 2, p.y - 2);
        }
      }
    });
  }

  private distanceToSegment(x: number, y: number, a: { x: number; y: number }, b: { x: number; y: number }): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSq = dx * dx + dy * dy;
    if (lengthSq === 0) {
      return Phaser.Math.Distance.Between(x, y, a.x, a.y);
    }
    const t = Phaser.Math.Clamp(((x - a.x) * dx + (y - a.y) * dy) / lengthSq, 0, 1);
    return Phaser.Math.Distance.Between(x, y, a.x + t * dx, a.y + t * dy);
  }

  private drawPolyline(points: Array<{ x: number; y: number }>, width: number, color: number, alpha: number): void {
    this.paths.lineStyle(width, color, alpha);
    this.paths.beginPath();
    points.forEach((point, index) => {
      const display = this.toDisplay(point.x, point.y);
      if (index === 0) this.paths.moveTo(display.x, display.y);
      else this.paths.lineTo(display.x, display.y);
    });
    this.paths.strokePath();
  }

  private drawTile(tile: BuildTile): void {
    const rule = buildTileRules[tile.type];
    const display = this.toDisplay(tile.x, tile.y);
    this.paths.fillStyle(0x140d0a, 0.28);
    this.paths.fillEllipse(display.x, display.y + 17, 56, 14);
    if (tile.type === 'altar') {
      this.paths.fillStyle(0x3b2415, 0.92);
      this.paths.fillCircle(display.x, display.y, 29);
      this.paths.lineStyle(4, 0xfff1a8, 0.9);
      this.paths.strokeCircle(display.x, display.y, 29);
      this.paths.lineStyle(2, 0xffdf72, 0.45);
      this.paths.strokeCircle(display.x, display.y, 19);
      for (let i = 0; i < 8; i += 1) {
        const angle = (Math.PI * 2 * i) / 8;
        this.paths.lineBetween(display.x + Math.cos(angle) * 16, display.y + Math.sin(angle) * 16, display.x + Math.cos(angle) * 25, display.y + Math.sin(angle) * 25);
      }
      this.paths.fillStyle(0xffdf72, 0.86);
      this.paths.fillCircle(display.x, display.y, 6);
      return;
    }
    if (tile.type === 'platform') {
      this.paths.fillStyle(0x5f503a, 0.94);
      this.paths.fillRoundedRect(display.x - 27, display.y - 21, 54, 42, 6);
      this.paths.fillStyle(rule.color, 0.92);
      this.paths.fillRoundedRect(display.x - 23, display.y - 25, 46, 36, 5);
      this.paths.lineStyle(3, 0x2a1b12, 0.88);
      this.paths.strokeRoundedRect(display.x - 23, display.y - 25, 46, 36, 5);
      this.paths.lineStyle(2, 0xffdf72, 0.22);
      this.paths.lineBetween(display.x - 16, display.y - 16, display.x + 16, display.y - 16);
      return;
    }
    if (tile.type === 'ruin') {
      this.paths.fillStyle(rule.color, 0.85);
      this.paths.fillPoints([
        new Phaser.Geom.Point(display.x - 24, display.y - 17),
        new Phaser.Geom.Point(display.x + 15, display.y - 20),
        new Phaser.Geom.Point(display.x + 24, display.y - 2),
        new Phaser.Geom.Point(display.x + 11, display.y + 20),
        new Phaser.Geom.Point(display.x - 22, display.y + 16),
      ], true);
      this.paths.lineStyle(3, 0x3a2618, 0.9);
      this.paths.strokePoints([
        new Phaser.Geom.Point(display.x - 24, display.y - 17),
        new Phaser.Geom.Point(display.x + 15, display.y - 20),
        new Phaser.Geom.Point(display.x + 24, display.y - 2),
        new Phaser.Geom.Point(display.x + 11, display.y + 20),
        new Phaser.Geom.Point(display.x - 22, display.y + 16),
      ], true);
      this.paths.lineStyle(2, 0x2a1b12, 0.42);
      this.paths.lineBetween(display.x - 10, display.y - 14, display.x + 8, display.y + 15);
      return;
    }
    this.paths.fillStyle(rule.color, 0.86);
    this.paths.lineStyle(3, tile.type === 'cracked' ? 0xffa35c : 0x3a2618, 1);
    this.paths.fillRoundedRect(display.x - 22, display.y - 18, 44, 36, 7);
    this.paths.strokeRoundedRect(display.x - 22, display.y - 18, 44, 36, 7);
    if (tile.type === 'cracked') {
      this.paths.lineStyle(2, 0x2a1b12, 0.55);
      this.paths.lineBetween(display.x - 8, display.y - 17, display.x + 2, display.y - 3);
      this.paths.lineBetween(display.x + 2, display.y - 3, display.x - 5, display.y + 16);
      this.paths.lineBetween(display.x + 2, display.y - 3, display.x + 18, display.y + 8);
    }
  }

  private drawSeal(): void {
    const { level } = this.sim.getSnapshot();
    const exits = level.paths.map((path) => path[path.length - 1]);
    const minY = Math.min(...exits.map((point) => point.y));
    const maxY = Math.max(...exits.map((point) => point.y));
    const height = Phaser.Math.Clamp(maxY - minY + 120, 128, 260);
    const y = Phaser.Math.Clamp((minY + maxY) / 2, 190, 500);
    const seal = this.toDisplay(1186, y);
    this.paths.fillStyle(0x140d0a, 0.38);
    this.paths.fillEllipse(seal.x, seal.y + height * 0.43, 160, 24);
    this.paths.fillStyle(0x2a1b12, 0.92);
    this.paths.fillRoundedRect(seal.x - 70, seal.y - height / 2, 140, height, 8);
    this.paths.fillStyle(0x5f503a, 0.92);
    this.paths.fillRect(seal.x - 84, seal.y - height / 2 + 10, 24, height - 10);
    this.paths.fillRect(seal.x + 60, seal.y - height / 2 + 10, 24, height - 10);
    this.paths.fillRect(seal.x - 88, seal.y - height / 2 - 8, 176, 28);
    this.paths.lineStyle(4, palette.sunHot, 0.72);
    this.paths.strokeRoundedRect(seal.x - 70, seal.y - height / 2, 140, height, 8);
    this.paths.lineStyle(2, 0xfff1a8, 0.35);
    this.paths.lineBetween(seal.x - 50, seal.y - height * 0.32, seal.x + 50, seal.y - height * 0.32);
    this.paths.lineBetween(seal.x - 50, seal.y + height * 0.32, seal.x + 50, seal.y + height * 0.32);
    this.paths.fillStyle(0xffdf72, 0.22);
    this.paths.fillCircle(seal.x, seal.y, 42);
    this.paths.lineStyle(3, palette.sunHot, 1);
    this.paths.strokeCircle(seal.x, seal.y, 31);
    this.paths.fillStyle(palette.sunHot, 1);
    this.paths.fillCircle(seal.x, seal.y, 18);
    this.paths.fillStyle(0x3b2415, 1);
    this.paths.fillCircle(seal.x, seal.y, 7);
  }

  private handlePointer(pointer: Phaser.Input.Pointer): void {
    if (this.screenMode !== 'game' || this.menuMode !== 'none') {
      return;
    }
    const snapshot = this.sim.getSnapshot();
    const world = this.fromDisplay(pointer.x, pointer.y);
    const tile = snapshot.level.buildTiles.find((item) => (
      Phaser.Math.Distance.Between(pointer.x, pointer.y, item.x, item.y) <= 42
      || Phaser.Math.Distance.Between(world.x, world.y, item.x, item.y) <= 42
    ));
    if (tile) {
      const existing = snapshot.towers.find((tower) => tower.tile.id === tile.id);
      if (existing) {
        this.sim.selectTower(existing.id);
      } else {
        if (!this.tutorialCanBuild(tile.id)) {
          this.tutorialBlocked();
          this.renderHud(true);
          return;
        }
        const step = this.currentTutorialStep();
        if (step?.tower) {
          this.sim.setTowerType(step.tower);
        }
        this.sim.selectTile(tile.id);
        this.sim.buildOn(tile.id);
        this.advanceTutorial();
      }
      return;
    }
    const tower = snapshot.towers.find((item) => (
      Phaser.Math.Distance.Between(pointer.x, pointer.y, item.tile.x, item.tile.y) <= 44
      || Phaser.Math.Distance.Between(world.x, world.y, item.tile.x, item.tile.y) <= 44
    ));
    if (tower) {
      this.sim.selectTower(tower.id);
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.screenMode !== 'game' || this.menuMode !== 'none') {
      this.hoverTileId = undefined;
      return;
    }
    const snapshot = this.sim.getSnapshot();
    const world = this.fromDisplay(pointer.x, pointer.y);
    const tile = snapshot.level.buildTiles.find((item) => (
      Phaser.Math.Distance.Between(pointer.x, pointer.y, item.x, item.y) <= 42
      || Phaser.Math.Distance.Between(world.x, world.y, item.x, item.y) <= 42
    ));
    if (!tile || snapshot.towers.some((tower) => tower.tile.id === tile.id)) {
      this.hoverTileId = undefined;
      return;
    }
    this.hoverTileId = tile.id;
  }

  private handleHudClick = (event: MouseEvent): void => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (!action) return;
    if (!this.tutorialAllowsHudAction(action)) {
      this.tutorialBlocked();
      this.renderHud(true);
      return;
    }
    if (action === 'new-game') this.startNewGame();
    if (action === 'continue') this.continueGame();
    if (action === 'load') this.openMenu('load');
    if (action === 'credits') this.openMenu('credits');
    if (action === 'title') this.returnToTitle();
    if (action === 'close-menu') this.closeMenu();
    if (action === 'options') this.openOptions(this.screenMode === 'game' ? 'pause' : 'none');
    if (action === 'pause') this.openMenu('pause');
    if (action === 'resume') this.resumeGame();
    if (action === 'restart') this.restartLevel();
    if (action === 'save') this.saveGame();
    if (action === 'save-slot') this.saveGame();
    if (action === 'load-save') this.continueGame();
    if (action === 'wave') this.sim.startWave();
    if (action === 'upgrade') this.sim.upgradeTower();
    if (action === 'targeting') {
      this.sim.cycleTargeting();
      this.tutorialTargetingDone = true;
    }
    if (action === 'active') this.sim.useActive();
    if (action === 'path-a') this.sim.setPath('A');
    if (action === 'path-b') this.sim.setPath('B');
    if (action.startsWith('tower:')) this.sim.setTowerType(action.replace('tower:', '') as TowerId);
    if (action.startsWith('level:')) {
      this.sim.startLevel(action.replace('level:', ''), this.sim.getSnapshot().difficulty);
      this.resetTutorialState();
      this.enemyViews.clear();
      this.towerViews.clear();
      this.enemiesLayer.removeAll(true);
      this.towersLayer.removeAll(true);
      this.drawMap();
      this.saveGame(false);
    }
    if (action.startsWith('difficulty:')) {
      this.sim.setDifficulty(action.replace('difficulty:', '') as DifficultyId);
      this.resetTutorialState();
      this.enemyViews.clear();
      this.towerViews.clear();
      this.enemiesLayer.removeAll(true);
      this.towersLayer.removeAll(true);
      this.drawMap();
      this.saveGame(false);
    }
    if (action.startsWith('speed:')) this.sim.setSpeed(Number(action.replace('speed:', '')));
    this.advanceTutorial();
    this.renderHud(true);
  };

  private handleHudInput = (event: Event): void => {
    const target = event.target as HTMLInputElement;
    if (!target.dataset.setting) {
      return;
    }
    const key = target.dataset.setting as 'music' | 'sfx';
    this.settings[key] = Number(target.value);
    localStorage.setItem(settingsKey, JSON.stringify(this.settings));
    this.renderHud(true);
  };

  private handleHudHover = (event: MouseEvent): void => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-link-name]');
    this.hoveredLink = target?.dataset.linkName;
  };

  private handleHudHoverOut = (event: MouseEvent): void => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-link-name]');
    if (target?.dataset.linkName === this.hoveredLink) {
      this.hoveredLink = undefined;
    }
  };

  private syncViews(): void {
    const snapshot = this.sim.getSnapshot();
    this.drawSacredLinks(snapshot.towers);
    const enemyIds = new Set(snapshot.enemies.map((enemy) => enemy.id));
    for (const [id, view] of this.enemyViews) {
      if (!enemyIds.has(id)) {
        view.destroy();
        this.enemyViews.delete(id);
      }
    }
    for (const enemy of snapshot.enemies) {
      let view = this.enemyViews.get(enemy.id);
      if (!view) {
        view = this.createEnemyView(enemy);
        this.enemyViews.set(enemy.id, view);
        this.enemiesLayer.add(view);
      }
      const display = this.toDisplay(enemy.x, enemy.y);
      const stagger = this.enemyVisualStagger(enemy);
      view.setPosition(display.x + stagger.x, display.y + stagger.y);
      this.updateEnemyView(view, enemy);
    }

    const towerIds = new Set(snapshot.towers.map((tower) => tower.id));
    for (const [id, view] of this.towerViews) {
      if (!towerIds.has(id)) {
        view.destroy();
        this.towerViews.delete(id);
      }
    }
    for (const tower of snapshot.towers) {
      let view = this.towerViews.get(tower.id);
      if (!view) {
        view = this.createTowerView(tower);
        this.towerViews.set(tower.id, view);
        this.towersLayer.add(view);
      }
      this.updateTowerView(view, tower, snapshot.towers);
    }
    this.rangeCircle.clear();
    this.hideTutorialCard();
    if (snapshot.selectedTower) {
      const tower = snapshot.selectedTower;
      const display = this.toDisplay(tower.tile.x, tower.tile.y);
      const linked = tower.sacredLinks.length > 0 || this.comboLinksForTower(tower, snapshot.towers).length > 0;
      this.rangeCircle.lineStyle(3, linked ? 0x9fffe0 : palette.sunHot, 0.48);
      this.rangeCircle.strokeCircle(display.x, display.y, tower.range * playfield.scaleX);
      this.rangeCircle.fillStyle(linked ? 0x9fffe0 : palette.sunHot, 0.05);
      this.rangeCircle.fillCircle(display.x, display.y, tower.range * playfield.scaleX);
    }
    const previewTile = this.hoverTileId
      ? snapshot.level.buildTiles.find((tile) => tile.id === this.hoverTileId)
      : undefined;
    if (previewTile && !snapshot.towers.some((tower) => tower.tile.id === previewTile.id) && this.canPreviewTowerOn(previewTile)) {
      const range = this.previewRange(snapshot.selectedTowerType, previewTile);
      const display = this.toDisplay(previewTile.x, previewTile.y);
      this.rangeCircle.lineStyle(2, 0xffdf72, 0.52);
      this.rangeCircle.strokeCircle(display.x, display.y, range * playfield.scaleX);
      this.rangeCircle.fillStyle(0xffdf72, 0.06);
      this.rangeCircle.fillCircle(display.x, display.y, range * playfield.scaleX);
    }
    const step = this.currentTutorialStep();
    if (step?.tile) {
      const tile = snapshot.level.buildTiles.find((item) => item.id === step.tile);
      if (tile) {
        const display = this.toDisplay(tile.x, tile.y);
        const pulse = Math.sin(this.time.now / 145) * 5;
        this.rangeCircle.lineStyle(5, 0xffdf72, 0.98);
        this.rangeCircle.strokeCircle(display.x, display.y, 46 + pulse);
        this.rangeCircle.fillStyle(0xffdf72, 0.08);
        this.rangeCircle.fillCircle(display.x, display.y, 52 + pulse);
        this.rangeCircle.lineStyle(2, 0x9fffe0, 0.88);
        this.rangeCircle.strokeRoundedRect(display.x - 38, display.y - 33, 76, 66, 12);
        this.drawTutorialCard(display.x, display.y - 68, step.card);
      }
    }
    if (this.isTutorialLevel()) {
      this.drawTutorialPathArrows(snapshot.level.paths[0]);
      this.drawTutorialHudCues(snapshot);
    }
  }

  private drawTutorialPathArrows(path?: Array<{ x: number; y: number }>): void {
    if (!path || this.tutorialStep > 2) return;
    const offset = (this.time.now / 360) % 1;
    this.rangeCircle.lineStyle(2, 0xfff1a8, 0.75);
    for (let segment = 0; segment < path.length - 1; segment += 1) {
      const start = path[segment];
      const end = path[segment + 1];
      const distance = Phaser.Math.Distance.Between(start.x, start.y, end.x, end.y);
      const steps = Math.max(1, Math.floor(distance / 145));
      for (let i = 0; i < steps; i += 1) {
        const t = (i + offset) / steps;
        if (t > 1) continue;
        const x = Phaser.Math.Linear(start.x, end.x, t);
        const y = Phaser.Math.Linear(start.y, end.y, t);
        const angle = Phaser.Math.Angle.Between(start.x, start.y, end.x, end.y);
        const p = this.toDisplay(x, y);
        const a = 11;
        this.rangeCircle.lineBetween(p.x, p.y, p.x - Math.cos(angle - 0.48) * a, p.y - Math.sin(angle - 0.48) * a);
        this.rangeCircle.lineBetween(p.x, p.y, p.x - Math.cos(angle + 0.48) * a, p.y - Math.sin(angle + 0.48) * a);
      }
    }
  }

  private drawTutorialCard(x: number, y: number, text: string): void {
    const [title, body] = text.split('|').map((part) => part.trim());
    const width = Math.max(130, Math.min(210, title.length * 9 + 36));
    this.rangeCircle.fillStyle(0x21150f, 0.9);
    this.rangeCircle.fillRoundedRect(x - width / 2, y - 30, width, body ? 50 : 34, 8);
    this.rangeCircle.lineStyle(2, 0xffdf72, 0.82);
    this.rangeCircle.strokeRoundedRect(x - width / 2, y - 30, width, body ? 50 : 34, 8);
    if (!this.tutorialCardTitle) {
      this.tutorialCardTitle = this.add.text(0, 0, '', {
        fontFamily: 'Georgia, serif',
        fontSize: '13px',
        color: '#ffdf72',
        stroke: '#21150f',
        strokeThickness: 3,
      }).setOrigin(0.5).setDepth(20);
      this.tutorialCardBody = this.add.text(0, 0, '', {
        fontFamily: 'Inter, sans-serif',
        fontSize: '11px',
        color: '#fff2c4',
        stroke: '#21150f',
        strokeThickness: 3,
      }).setOrigin(0.5).setDepth(20);
    }
    this.tutorialCardTitle.setText(title).setPosition(x, y - 21).setVisible(true);
    this.tutorialCardBody?.setText(body ?? '').setPosition(x, y - 3).setVisible(Boolean(body));
  }

  private hideTutorialCard(): void {
    this.tutorialCardTitle?.setVisible(false);
    this.tutorialCardBody?.setVisible(false);
  }

  private drawTutorialHudCues(snapshot: ReturnType<TowerDefenseGame['getSnapshot']>): void {
    if (this.tutorialStep === 3 || this.tutorialStep === 10) {
      const tower = snapshot.selectedTower;
      if (tower) {
        const p = this.toDisplay(tower.tile.x, tower.tile.y);
        this.rangeCircle.lineStyle(3, 0x9fffe0, 0.78);
        this.rangeCircle.strokeCircle(p.x, p.y, tower.range * playfield.scaleX);
      }
    }
    if (this.tutorialStep === 5 && snapshot.sacredLinks.length > 0) {
      const linked = snapshot.towers.filter((tower) => tower.sacredLinks.length > 0);
      linked.forEach((tower) => {
        const p = this.toDisplay(tower.tile.x, tower.tile.y);
        this.rangeCircle.lineStyle(3, 0xffdf72, 0.8);
        this.rangeCircle.strokeCircle(p.x, p.y, 34 + Math.sin(this.time.now / 130) * 4);
      });
    }
  }

  private createEnemyView(enemy: EnemyState): Phaser.GameObjects.Container {
    const shadow = this.add.ellipse(0, 18, enemy.data.boss ? 64 : 42, 12, 0x140d0a, 0.35);
    const sprite = this.add.image(0, 0, enemySpriteKeys[enemy.type]);
    const status = this.add.graphics();
    const bar = this.add.graphics();
    const name = this.add.text(0, -32, enemy.data.name, {
      fontFamily: 'Georgia, serif',
      fontSize: '10px',
      color: '#fff1bf',
      stroke: '#21150f',
      strokeThickness: 3,
    }).setOrigin(0.5);
    const display = this.toDisplay(enemy.x, enemy.y);
    const view = this.add.container(display.x, display.y, [shadow, status, sprite, bar, name]);
    name.setVisible(Boolean(enemy.data.elite || enemy.data.boss));
    view.setData('sprite', sprite);
    view.setData('bar', bar);
    view.setData('name', name);
    view.setData('status', status);
    return view;
  }

  private updateEnemyView(view: Phaser.GameObjects.Container, enemy: EnemyState): void {
    const sprite = view.getData('sprite') as Phaser.GameObjects.Image;
    const bar = view.getData('bar') as Phaser.GameObjects.Graphics;
    const status = view.getData('status') as Phaser.GameObjects.Graphics;
    const name = view.getData('name') as Phaser.GameObjects.Text;
    const size = enemy.data.boss ? 74 : enemy.type === 'royalChariot' ? 70 : enemy.data.elite ? 56 : enemy.data.flying ? 42 : 46;
    sprite.setTexture(enemySpriteKeys[enemy.type]);
    sprite.setDisplaySize(enemy.type === 'royalChariot' ? size * 1.25 : size, size);
    sprite.setAngle(enemy.data.flying ? Math.sin(this.time.now / 180) * 4 : 0);
    name.setVisible(Boolean(enemy.data.elite || enemy.data.boss));
    bar.clear();
    bar.fillStyle(0x21150f, 0.9);
    bar.fillRect(-24, -32, 48, 5);
    bar.fillStyle(enemy.shieldUntil > 0 ? 0xffdf72 : 0xc74135, 1);
    bar.fillRect(-24, -32, 48 * Math.max(0, enemy.hp / enemy.maxHp), 5);
    status.clear();
    if (enemy.markedUntil > 0) {
      status.lineStyle(2, 0xffdf72, 0.9);
      status.strokeCircle(0, -2, size * 0.42);
      status.lineBetween(-8, -18, 8, -18);
      status.lineBetween(0, -26, 0, -10);
    }
    if (enemy.heldUntil > 0) {
      status.lineStyle(2, 0x32d08a, 0.85);
      status.strokeEllipse(0, 16, size * 0.86, 12);
    }
    if (enemy.stunnedUntil > 0) {
      status.lineStyle(3, 0x9fffe0, 0.8);
      status.strokeCircle(0, -6, size * 0.5);
    }
  }

  private enemyVisualStagger(enemy: EnemyState): { x: number; y: number } {
    if (enemy.data.boss || enemy.type === 'royalChariot') {
      return { x: 0, y: 0 };
    }
    const lane = (enemy.id % 5) - 2;
    const row = enemy.id % 2 === 0 ? -1 : 1;
    return {
      x: lane * 5,
      y: row * 4 + Math.sin(this.time.now / 180 + enemy.id) * 1.5,
    };
  }

  private createTowerView(tower: TowerState): Phaser.GameObjects.Container {
    const shadow = this.add.ellipse(0, 24, tower.type === 'catapult' ? 64 : 48, 14, 0x140d0a, 0.36);
    const sprite = this.add.image(0, -12, towerSpriteKeys[tower.type]);
    const upgradeBadge = this.add.graphics();
    const label = this.add.text(0, 32, tower.data.name.replace(' ', '\n'), {
      fontFamily: 'Georgia, serif',
      fontSize: '10px',
      align: 'center',
      color: '#fff1bf',
      stroke: '#21150f',
      strokeThickness: 3,
    }).setOrigin(0.5, 0);
    const display = this.toDisplay(tower.tile.x, tower.tile.y);
    const view = this.add.container(display.x, display.y - 8, [shadow, sprite, upgradeBadge, label]);
    view.setData('sprite', sprite);
    view.setData('shadow', shadow);
    view.setData('badge', upgradeBadge);
    const size = tower.type === 'catapult' ? 64 : tower.type === 'obelisk' || tower.type === 'statue' ? 66 : 58;
    sprite.setDisplaySize(tower.type === 'catapult' ? size * 1.22 : size, size);
    upgradeBadge.fillStyle(0x21150f, 0.9);
    upgradeBadge.fillRoundedRect(-21, -52, 42, 14, 5);
    upgradeBadge.fillStyle(0xffdf72, 1);
    upgradeBadge.fillRect(-17, -48, (34 * tower.level) / 5, 5);
    upgradeBadge.setVisible(tower.level > 0);
    return view;
  }

  private updateTowerView(view: Phaser.GameObjects.Container, tower: TowerState, towers: TowerState[]): void {
    const badge = view.getData('badge') as Phaser.GameObjects.Graphics;
    const display = this.toDisplay(tower.tile.x, tower.tile.y);
    const links = this.comboLinksForTower(tower, towers);
    view.setPosition(display.x, display.y - 8);
    badge.clear();
    badge.fillStyle(0x21150f, 0.9);
    badge.fillRoundedRect(-24, -54, 48, 16, 5);
    badge.fillStyle(tower.blessed ? 0xffdf72 : tower.lightLinks > 0 ? 0x9fffe0 : 0xf2c14e, 1);
    badge.fillRect(-19, -49, (38 * tower.level) / 5, 5);
    if (tower.sacredLinks.length > 0 || links.length > 0) {
      badge.lineStyle(2, tower.blessed ? 0xffdf72 : 0x9fffe0, 0.9);
      badge.strokeCircle(0, -12, tower.type === 'catapult' ? 39 : 34);
    }
    badge.setVisible(tower.level > 0 || tower.sacredLinks.length > 0 || links.length > 0);
  }

  private drawSacredLinks(towers: TowerState[]): void {
    this.links.clear();
    const linked = towers.filter((tower) => tower.sacredLinks.length > 0);
    for (let i = 0; i < linked.length; i += 1) {
      for (let j = i + 1; j < linked.length; j += 1) {
        const a = linked[i];
        const b = linked[j];
        const shared = a.sacredLinks.some((name) => b.sacredLinks.includes(name));
        if (!shared || !this.towersShareRange(a, b)) {
          continue;
        }
        const start = this.toDisplay(a.tile.x, a.tile.y);
        const end = this.toDisplay(b.tile.x, b.tile.y);
        const highlighted = Boolean(this.hoveredLink && a.sacredLinks.includes(this.hoveredLink) && b.sacredLinks.includes(this.hoveredLink));
        this.links.lineStyle(highlighted ? 5 : 2, highlighted ? 0xfff1a8 : a.blessed || b.blessed ? 0xffdf72 : 0x9fffe0, highlighted ? 0.92 : 0.3);
        this.links.lineBetween(start.x, start.y, end.x, end.y);
        if (highlighted) {
          this.links.fillStyle(0xfff1a8, 0.32);
          this.links.fillCircle(start.x, start.y, 11);
          this.links.fillCircle(end.x, end.y, 11);
        }
      }
    }
  }

  private comboLinksForTower(tower: TowerState, towers: TowerState[]): string[] {
    const links = [...tower.sacredLinks];
    const ranged = towers.filter((item) => item.id !== tower.id && this.towersShareRange(tower, item));
    const types = new Set(ranged.map((item) => item.type));
    if ((tower.type === 'archer' && types.has('obelisk')) || (tower.type === 'obelisk' && types.has('archer'))) links.push('Solar Mark');
    if ((tower.type === 'archer' && types.has('catapult')) || (tower.type === 'catapult' && types.has('archer'))) links.push('Marked Impact');
    if ((tower.type === 'scarab' && types.has('statue')) || (tower.type === 'statue' && types.has('scarab'))) links.push('Hold and Crush');
    if ((tower.type === 'catapult' && types.has('statue')) || (tower.type === 'statue' && types.has('catapult'))) links.push('Breaker Combo');
    if (tower.type === 'obelisk' && types.has('obelisk')) links.push('Light Network');
    return Array.from(new Set(links));
  }

  private towersShareRange(a: TowerState, b: TowerState): boolean {
    return Phaser.Math.Distance.Between(a.tile.x, a.tile.y, b.tile.x, b.tile.y) <= Math.max(a.range, b.range);
  }

  private comboLinksForTowers(towers: TowerState[]): string[] {
    return Array.from(new Set(towers.flatMap((tower) => this.comboLinksForTower(tower, towers))));
  }

  private linkTooltip(name: string): string {
    const descriptions: Record<string, string> = {
      'Solar Mark': 'Archer Mark of Horus makes Obelisk beams deal +24% magic damage to marked enemies.',
      'Marked Impact': 'Archer-marked enemies take +22% Catapult impact damage.',
      'Hold and Crush': 'Scarab-held enemies take +35% Guardian Statue slam damage.',
      'Breaker Combo': 'Catapults deal +28% damage to slowed, held, stunned, or cursed enemies.',
      'Light Network': 'Each linked Obelisk adds +8% Obelisk beam damage and extends chain pressure.',
      'Sun-Blessed Arrows': 'Priest blessing adds damage and makes Archer shots burn for 8 plus 2 per Archer level DPS.',
      'Charged Beam': 'Priest blessing charges Obelisks faster: +8% extra attack speed before priest level bonuses.',
      'Golden Swarm': 'Priest blessing gives Scarabs +16% holy damage and longer holds.',
      'Holy Sentinel': 'Priest blessing makes Statues wake and slam faster with longer stun windows.',
      'Sunfire Crew': 'Priest blessing adds Catapult damage and makes finisher combos easier to trigger.',
      'Solar Benediction': 'Priest aura gives nearby towers +6% attack speed plus +2.5% per Priest level; active adds another +25%.',
    };
    return descriptions[name] ?? 'Sacred Link active while matching towers overlap ranges.';
  }

  private statusTooltip(status: string): string {
    const descriptions: Record<string, string> = {
      mark: 'Mark of Horus lasts 5.5s. Obelisks deal +24% and Catapults deal +22% to marked targets.',
      slow: 'Slow reduces enemy movement to 58% speed, a 42% movement penalty.',
      hold: 'Hold reduces enemy movement to 34% speed, a 66% movement penalty, and enables Hold and Crush.',
      stun: 'Stun nearly stops ground enemies at 8% speed, a 92% movement penalty.',
      burn: 'Burn deals damage over time; blessed Archer burn is 8 plus 2 per tower level DPS.',
      armorBreak: 'Armor Break strips armor before physical hits; each armor point removed prevents 2.2 physical damage mitigation.',
      curse: 'Curse marks combo vulnerability and lets Catapults trigger their +28% finisher bonus.',
      buff: 'Blessing buffs tower speed and damage; Priest active boosts nearby towers with another +25% speed burst.',
      shield: 'Boss shields reduce incoming damage to 45%, cutting 55% of damage during the shield window.',
    };
    return descriptions[status] ?? 'Temporary battlefield effect.';
  }

  private linkChips(names: string[]): string {
    return names.map((name) => `<span class="info-chip link-chip" data-link-name="${name}" data-tooltip="${this.linkTooltip(name)}">${name}</span>`).join('');
  }

  private statusChips(names: string[]): string {
    const labels: Record<string, string> = {
      mark: 'Marked',
      slow: 'Slowed',
      hold: 'Held',
      stun: 'Stunned',
      burn: 'Burning',
      armorBreak: 'Armor Break',
      curse: 'Cursed',
      buff: 'Blessed',
      shield: 'Shielded',
    };
    return names.map((name) => `<span class="info-chip status-chip status-${name}" data-tooltip="${this.statusTooltip(name)}">${labels[name] ?? name}</span>`).join('');
  }

  private activeStatuses(enemies: EnemyState[], towers: TowerState[]): string[] {
    const statuses = new Set<string>();
    for (const enemy of enemies) {
      if (enemy.markedUntil > 0) statuses.add('mark');
      if (enemy.slowUntil > 0) statuses.add('slow');
      if (enemy.heldUntil > 0) statuses.add('hold');
      if (enemy.stunnedUntil > 0) statuses.add('stun');
      if (enemy.burnUntil > 0) statuses.add('burn');
      if (enemy.armorBreakUntil > 0) statuses.add('armorBreak');
      if (enemy.cursedUntil > 0) statuses.add('curse');
      if (enemy.shieldUntil > 0) statuses.add('shield');
    }
    if (towers.some((tower) => tower.blessed || tower.activeUntil > 0)) {
      statuses.add('buff');
    }
    return Array.from(statuses);
  }

  private canPreviewTowerOn(tile: BuildTile): boolean {
    if (this.isTutorialLevel() && !this.tutorialCanBuild(tile.id)) {
      return false;
    }
    const tower = towerData[this.sim.getSnapshot().selectedTowerType];
    return tower.allowedTiles.includes(tile.type);
  }

  private previewRange(type: TowerId, tile: BuildTile): number {
    const rangeBonus = tile.type === 'platform' ? 1.1 : tile.type === 'altar' ? 1.08 : 1;
    return Math.round(towerData[type].range * rangeBonus);
  }

  private consumeFx(): void {
    const events = this.sim.consumeEvents();
    for (const projectile of events.projectiles) {
      this.animateTowerAttack(projectile.sourceTowerId, projectile.effect);
      this.drawAttackFx(projectile);
    }
    for (const text of events.texts) {
      const display = this.toDisplay(text.x, text.y);
      const label = this.add.text(display.x, display.y, text.text, {
        fontFamily: 'Georgia, serif',
        fontSize: '16px',
        color: `#${text.color.toString(16).padStart(6, '0')}`,
        stroke: '#21150f',
        strokeThickness: 3,
      }).setOrigin(0.5);
      this.tweens.add({ targets: label, y: display.y - 22, alpha: 0, duration: 700, onComplete: () => label.destroy() });
    }
    if (events.events.some((event) => event.type === 'phase')) {
      this.cameras.main.flash(450, 255, 216, 94);
    }
  }

  private animateTowerAttack(towerId?: number, effect?: string): void {
    if (!towerId) return;
    const view = this.towerViews.get(towerId);
    if (!view) return;
    const sprite = view.getData('sprite') as Phaser.GameObjects.Image;
    const shadow = view.getData('shadow') as Phaser.GameObjects.Ellipse;
    if (!sprite) return;
    this.tweens.killTweensOf(sprite);
    this.tweens.killTweensOf(shadow);
    if (effect === 'boulder' || effect === 'fireJar') {
      sprite.setAngle(-9);
      this.tweens.add({ targets: sprite, angle: 8, y: -18, duration: 90, yoyo: true, ease: 'Sine.easeOut' });
      this.tweens.add({ targets: shadow, scaleX: 1.18, duration: 90, yoyo: true });
      return;
    }
    if (effect === 'beam' || effect === 'active') {
      sprite.setScale(1.08);
      this.tweens.add({ targets: sprite, scaleX: 1, scaleY: 1, duration: 180, ease: 'Back.easeOut' });
      return;
    }
    if (effect === 'slam') {
      sprite.setY(-4);
      sprite.setScale(1.14, 0.88);
      this.tweens.add({ targets: sprite, y: -12, scaleX: 1, scaleY: 1, duration: 160, ease: 'Bounce.easeOut' });
      return;
    }
    if (effect === 'scarab') {
      this.tweens.add({ targets: sprite, x: 4, duration: 45, yoyo: true, repeat: 3 });
      return;
    }
    if (effect === 'blessing') {
      sprite.setTint(0xffdf72);
      this.tweens.add({ targets: sprite, scaleX: 1.1, scaleY: 1.1, duration: 160, yoyo: true, onComplete: () => sprite.clearTint() });
      return;
    }
    sprite.setX(-5);
    this.tweens.add({ targets: sprite, x: 0, duration: 130, ease: 'Back.easeOut' });
  }

  private drawAttackFx(projectile: {
    from: { x: number; y: number };
    to: { x: number; y: number };
    color: number;
    radius: number;
    beam?: boolean;
    effect?: string;
    statuses?: string[];
    splash?: number;
  }): void {
    const from = this.toDisplay(projectile.from.x, projectile.from.y);
    const to = this.toDisplay(projectile.to.x, projectile.to.y);
    const effect = projectile.effect ?? (projectile.beam ? 'beam' : 'arrow');
    if (effect === 'beam' || projectile.beam) {
      this.drawBeamFx(from, to, projectile.color, projectile.radius, projectile.splash ?? 0);
    } else if (effect === 'boulder' || effect === 'fireJar') {
      this.drawLobbedFx(from, to, projectile.color, effect === 'fireJar', projectile.splash ?? 64);
    } else if (effect === 'scarab') {
      this.drawScarabFx(from, to, projectile.color);
    } else if (effect === 'slam') {
      this.drawSlamFx(from, to, projectile.color, projectile.splash ?? 68);
    } else if (effect === 'blessing') {
      this.drawBlessingFx(from, to, projectile.color);
    } else if (effect === 'active') {
      this.drawActiveFx(from, to, projectile.color, projectile.splash ?? 80);
    } else if (effect === 'summon') {
      this.drawSummonFx(from, to, projectile.color, projectile.splash ?? 90);
    } else {
      this.drawArrowFx(from, to, projectile.color, effect === 'sunArrow');
    }
    this.drawImpactStatus(to, projectile.statuses ?? []);
  }

  private drawArrowFx(from: { x: number; y: number }, to: { x: number; y: number }, color: number, sunlit: boolean): void {
    const angle = Phaser.Math.Angle.Between(from.x, from.y, to.x, to.y);
    const trail = this.add.graphics();
    trail.lineStyle(sunlit ? 4 : 2, color, sunlit ? 0.65 : 0.45);
    trail.lineBetween(from.x, from.y, to.x, to.y);
    const arrow = this.add.triangle(from.x, from.y, 0, -5, 18, 0, 0, 5, color, 1).setRotation(angle);
    if (sunlit) {
      arrow.setBlendMode(Phaser.BlendModes.ADD);
    }
    this.tweens.add({ targets: arrow, x: to.x, y: to.y, duration: 220, ease: 'Quad.easeOut', onComplete: () => arrow.destroy() });
    this.tweens.add({ targets: trail, alpha: 0, duration: 260, onComplete: () => trail.destroy() });
  }

  private drawBeamFx(from: { x: number; y: number }, to: { x: number; y: number }, color: number, radius: number, splash: number): void {
    const beam = this.add.graphics();
    beam.lineStyle(8, color, 0.18);
    beam.lineBetween(from.x, from.y, to.x, to.y);
    beam.lineStyle(3, color, 0.95);
    beam.lineBetween(from.x, from.y, to.x, to.y);
    beam.fillStyle(color, 0.55);
    beam.fillCircle(to.x, to.y, Math.max(radius + 4, 10));
    if (splash > 0) {
      beam.lineStyle(2, color, 0.45);
      beam.strokeCircle(to.x, to.y, splash * playfield.scaleX);
    }
    this.tweens.add({ targets: beam, alpha: 0, duration: 310, onComplete: () => beam.destroy() });
  }

  private drawLobbedFx(from: { x: number; y: number }, to: { x: number; y: number }, color: number, fire: boolean, splash: number): void {
    const payload = this.add.circle(from.x, from.y, fire ? 7 : 9, color, 1);
    const shadow = this.add.ellipse(from.x, from.y + 18, 18, 5, 0x140d0a, 0.25);
    const start = { x: from.x, y: from.y };
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 520,
      ease: 'Sine.easeInOut',
      onUpdate: (tween) => {
        const t = tween.getValue() ?? 0;
        payload.x = Phaser.Math.Linear(from.x, to.x, t);
        payload.y = Phaser.Math.Linear(from.y, to.y, t) - Math.sin(t * Math.PI) * 76;
        shadow.x = payload.x;
        shadow.y = Phaser.Math.Linear(start.y + 18, to.y + 12, t);
        shadow.scaleX = 0.7 + t * 0.7;
      },
      onComplete: () => {
        payload.destroy();
        shadow.destroy();
        const burst = this.add.graphics();
        burst.fillStyle(fire ? 0xff6f3d : color, 0.22);
        burst.fillCircle(to.x, to.y, splash * playfield.scaleX);
        burst.lineStyle(4, fire ? 0xffdf72 : color, 0.85);
        burst.strokeCircle(to.x, to.y, splash * playfield.scaleX);
        if (fire) {
          burst.fillStyle(0xffdf72, 0.55);
          for (let i = 0; i < 7; i += 1) burst.fillCircle(to.x + Phaser.Math.Between(-24, 24), to.y + Phaser.Math.Between(-18, 18), Phaser.Math.Between(3, 7));
        }
        this.tweens.add({ targets: burst, alpha: 0, scaleX: 1.25, scaleY: 1.25, duration: 360, onComplete: () => burst.destroy() });
      },
    });
  }

  private drawScarabFx(from: { x: number; y: number }, to: { x: number; y: number }, color: number): void {
    const group: Phaser.GameObjects.GameObject[] = [];
    for (let i = 0; i < 7; i += 1) {
      const beetle = this.add.ellipse(from.x + Phaser.Math.Between(-10, 10), from.y + Phaser.Math.Between(-6, 8), 8, 5, color, 0.9);
      group.push(beetle);
      this.tweens.add({
        targets: beetle,
        x: to.x + Phaser.Math.Between(-16, 16),
        y: to.y + Phaser.Math.Between(4, 20),
        duration: 260 + i * 24,
        ease: 'Quad.easeOut',
        onComplete: () => beetle.destroy(),
      });
    }
    const ring = this.add.graphics();
    ring.lineStyle(3, color, 0.65);
    ring.strokeEllipse(to.x, to.y + 13, 54, 14);
    this.tweens.add({ targets: ring, alpha: 0, duration: 420, onComplete: () => ring.destroy() });
  }

  private drawSlamFx(from: { x: number; y: number }, to: { x: number; y: number }, color: number, splash: number): void {
    const shock = this.add.graphics();
    shock.lineStyle(5, color, 0.85);
    shock.strokeCircle(from.x, from.y + 10, 22);
    shock.lineStyle(3, color, 0.65);
    shock.lineBetween(from.x, from.y + 10, to.x, to.y + 8);
    shock.strokeCircle(to.x, to.y + 8, splash * playfield.scaleX);
    this.tweens.add({ targets: shock, alpha: 0, scaleX: 1.18, scaleY: 1.18, duration: 330, onComplete: () => shock.destroy() });
  }

  private drawBlessingFx(from: { x: number; y: number }, to: { x: number; y: number }, color: number): void {
    const beam = this.add.graphics();
    beam.lineStyle(3, color, 0.65);
    beam.lineBetween(from.x, from.y, to.x, to.y);
    beam.lineStyle(2, color, 0.8);
    beam.strokeCircle(to.x, to.y, 34);
    this.tweens.add({ targets: beam, alpha: 0, duration: 520, onComplete: () => beam.destroy() });
  }

  private drawActiveFx(from: { x: number; y: number }, to: { x: number; y: number }, color: number, splash: number): void {
    const strike = this.add.graphics();
    strike.lineStyle(6, color, 0.9);
    strike.lineBetween(to.x, Math.max(0, to.y - 150), to.x, to.y);
    strike.fillStyle(color, 0.42);
    strike.fillCircle(to.x, to.y, splash * playfield.scaleX);
    this.tweens.add({ targets: strike, alpha: 0, duration: 360, onComplete: () => strike.destroy() });
  }

  private drawSummonFx(from: { x: number; y: number }, to: { x: number; y: number }, color: number, splash: number): void {
    const glyph = this.add.graphics();
    glyph.lineStyle(4, color, 0.9);
    glyph.lineBetween(from.x, from.y, to.x, to.y);
    glyph.strokeCircle(to.x, to.y, splash * playfield.scaleX);
    glyph.strokeCircle(to.x, to.y, splash * playfield.scaleX * 0.58);
    glyph.lineBetween(to.x - 22, to.y, to.x + 22, to.y);
    glyph.lineBetween(to.x, to.y - 22, to.x, to.y + 22);
    glyph.fillStyle(color, 0.12);
    glyph.fillCircle(to.x, to.y, splash * playfield.scaleX);
    const warning = this.add.text(to.x, to.y - 52, 'SUMMONING', {
      fontFamily: 'Georgia, serif',
      fontSize: '13px',
      color: color === 0xffdf72 ? '#ffdf72' : '#d8b9ff',
      stroke: '#21150f',
      strokeThickness: 4,
    }).setOrigin(0.5);
    this.tweens.add({ targets: glyph, alpha: 0, scaleX: 1.22, scaleY: 1.22, duration: 720, onComplete: () => glyph.destroy() });
    this.tweens.add({ targets: warning, y: warning.y - 18, alpha: 0, duration: 760, onComplete: () => warning.destroy() });
  }

  private drawImpactStatus(to: { x: number; y: number }, statuses: string[]): void {
    const unique = Array.from(new Set(statuses));
    unique.forEach((status, index) => {
      const text = status === 'armorBreak' ? 'SHRED' : status.toUpperCase();
      const color = status === 'stun' ? '#9fffe0' : status === 'slow' || status === 'hold' ? '#32d08a' : status === 'burn' ? '#ff6f3d' : status === 'buff' ? '#ffdf72' : '#b99cff';
      const label = this.add.text(to.x, to.y - 36 - index * 13, text, {
        fontFamily: 'Georgia, serif',
        fontSize: '12px',
        color,
        stroke: '#21150f',
        strokeThickness: 3,
      }).setOrigin(0.5);
      this.tweens.add({ targets: label, y: label.y - 16, alpha: 0, duration: 620, onComplete: () => label.destroy() });
    });
  }

  private startNewGame(): void {
    this.screenMode = 'game';
    this.menuMode = 'none';
    this.sim.startLevel(worldOneLevels[0].id, 'normal');
    this.resetTutorialState();
    this.clearViews();
    this.drawMap();
    this.saveGame(false);
    this.renderHud(true);
  }

  private continueGame(): void {
    const save = this.loadSave();
    this.screenMode = 'game';
    this.menuMode = 'none';
    if (save) {
      this.sim.startLevel(save.levelId, save.difficulty);
    } else {
      this.sim.startLevel(worldOneLevels[0].id, 'normal');
    }
    this.resetTutorialState();
    this.clearViews();
    this.drawMap();
    this.renderHud(true);
  }

  private returnToTitle(): void {
    this.screenMode = 'title';
    this.menuMode = 'none';
    this.clearViews();
    this.drawMap();
    this.renderHud(true);
  }

  private restartLevel(): void {
    const snapshot = this.sim.getSnapshot();
    this.sim.startLevel(snapshot.level.id, snapshot.difficulty);
    this.resetTutorialState();
    this.menuMode = 'none';
    this.clearViews();
    this.drawMap();
    this.saveGame(false);
    this.renderHud(true);
  }

  private resumeGame(): void {
    this.menuMode = 'none';
    this.tweens.resumeAll();
    this.renderHud(true);
  }

  private openMenu(mode: MenuMode): void {
    this.menuMode = mode;
    if (mode === 'pause') {
      this.tweens.pauseAll();
    }
    this.renderHud(true);
  }

  private openOptions(returnTo: MenuMode): void {
    this.optionsReturn = returnTo;
    this.menuMode = 'options';
    this.renderHud(true);
  }

  private closeMenu(): void {
    if (this.menuMode === 'options') {
      this.menuMode = this.optionsReturn;
    } else {
      this.menuMode = 'none';
    }
    if (this.menuMode === 'none') {
      this.tweens.resumeAll();
    }
    this.renderHud(true);
  }

  private handleEscape(): void {
    if (this.screenMode === 'title') {
      if (this.menuMode !== 'none') this.closeMenu();
      return;
    }
    if (this.menuMode === 'none') {
      this.openMenu('pause');
      return;
    }
    if (this.menuMode === 'pause') {
      this.resumeGame();
      return;
    }
    this.closeMenu();
  }

  private clearViews(): void {
    this.hoverTileId = undefined;
    this.enemyViews.clear();
    this.towerViews.clear();
    this.enemiesLayer.removeAll(true);
    this.towersLayer.removeAll(true);
    this.rangeCircle.clear();
    this.links.clear();
    this.hideTutorialCard();
  }

  private saveGame(showLog = true): void {
    const snapshot = this.sim.getSnapshot();
    const payload = {
      levelId: snapshot.level.id,
      levelName: snapshot.level.name,
      difficulty: snapshot.difficulty,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(saveKey, JSON.stringify(payload));
    if (showLog) {
      this.renderHud(true);
    }
  }

  private loadSave(): { levelId: string; levelName: string; difficulty: DifficultyId; savedAt: string } | null {
    try {
      const raw = localStorage.getItem(saveKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { levelId: string; levelName: string; difficulty: DifficultyId; savedAt: string };
      if (!worldOneLevels.some((level) => level.id === parsed.levelId)) return null;
      if (!Object.keys(difficulties).includes(parsed.difficulty)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  private loadSettings(): { music: number; sfx: number } {
    try {
      const raw = localStorage.getItem(settingsKey);
      if (!raw) return { music: 0.7, sfx: 0.8 };
      const parsed = JSON.parse(raw) as { music?: number; sfx?: number };
      return {
        music: Math.max(0, Math.min(1, parsed.music ?? 0.7)),
        sfx: Math.max(0, Math.min(1, parsed.sfx ?? 0.8)),
      };
    } catch {
      return { music: 0.7, sfx: 0.8 };
    }
  }

  private resetTutorialState(): void {
    this.tutorialStep = 0;
    this.tutorialTargetingDone = false;
    this.tutorialNotice = '';
    this.lastGoldDisplay = 0;
    if (!this.isTutorialLevel()) {
      this.tutorialStep = this.tutorialSteps.length - 1;
    }
  }

  private isTutorialLevel(): boolean {
    return Boolean(this.sim.getSnapshot().level.tutorial);
  }

  private currentTutorialStep(): TutorialStep | undefined {
    if (!this.isTutorialLevel()) return undefined;
    return this.tutorialSteps[Math.min(this.tutorialStep, this.tutorialSteps.length - 1)];
  }

  private tutorialActionForHud(action: string): TutorialAction | undefined {
    if (action === 'wave') return 'wave';
    if (action === 'upgrade') return 'upgrade';
    if (action === 'targeting') return 'targeting';
    if (action === 'active') return 'active';
    if (action === 'path-a' || action === 'path-b') return 'path';
    if (action.startsWith('tower:')) return 'tower';
    return undefined;
  }

  private tutorialAllowsHudAction(action: string): boolean {
    if (this.screenMode !== 'game') return true;
    if (!this.isTutorialLevel()) return true;
    if (['pause', 'resume', 'restart', 'title', 'options', 'close-menu', 'save'].includes(action)) return true;
    if (action.startsWith('speed:')) return this.tutorialStep >= this.tutorialSteps.length - 1;
    if (action.startsWith('level:') || action.startsWith('difficulty:')) return this.tutorialStep >= this.tutorialSteps.length - 1;
    const step = this.currentTutorialStep();
    const tutorialAction = this.tutorialActionForHud(action);
    if (!step || !tutorialAction || !step.allowed.includes(tutorialAction)) return false;
    if (action.startsWith('tower:') && step.tower) {
      return action === `tower:${step.tower}`;
    }
    return true;
  }

  private tutorialCanBuild(tileId: string): boolean {
    if (!this.isTutorialLevel()) return true;
    const step = this.currentTutorialStep();
    return Boolean(step?.allowed.includes('build') && step.tile === tileId);
  }

  private tutorialBlocked(): void {
    const step = this.currentTutorialStep();
    if (step) {
      this.tutorialNotice = step.cue;
    }
  }

  private runTutorialAction(action: TutorialAction, task: () => void): void {
    if (this.isTutorialLevel()) {
      const step = this.currentTutorialStep();
      if (!step?.allowed.includes(action)) {
        this.tutorialBlocked();
        this.renderHud(true);
        return;
      }
    }
    task();
    this.advanceTutorial();
    this.renderHud(true);
  }

  private advanceTutorial(): void {
    if (!this.isTutorialLevel() || this.tutorialStep >= this.tutorialSteps.length - 1) return;
    const s = this.sim.getSnapshot();
    const towerOf = (type: TowerId) => s.towers.find((tower) => tower.type === type);
    let complete = false;
    if (this.tutorialStep === 0) complete = Boolean(towerOf('archer'));
    if (this.tutorialStep === 1) complete = s.running;
    if (this.tutorialStep === 2) complete = s.wave >= 1 && !s.running && s.enemies.length === 0;
    if (this.tutorialStep === 3) complete = (towerOf('archer')?.level ?? 0) >= 1;
    if (this.tutorialStep === 4) complete = Boolean(towerOf('priest'));
    if (this.tutorialStep === 5) complete = Boolean(towerOf('obelisk')) && s.sacredLinks.length > 0;
    if (this.tutorialStep === 6) complete = this.tutorialTargetingDone;
    if (this.tutorialStep === 7) complete = s.running;
    if (this.tutorialStep === 8) complete = s.wave >= 2 && !s.running && s.enemies.length === 0;
    if (this.tutorialStep === 9) complete = Boolean(towerOf('catapult'));
    if (this.tutorialStep === 10) complete = (towerOf('catapult')?.level ?? 0) >= 5;
    if (this.tutorialStep === 11) complete = (towerOf('catapult')?.activeCooldown ?? 0) > 0;
    if (complete) {
      this.tutorialStep += 1;
      this.tutorialNotice = '';
      if (this.tutorialStep === 6) {
        const obelisk = towerOf('obelisk');
        if (obelisk) this.sim.selectTower(obelisk.id);
      }
      if (this.tutorialStep === 10) {
        const catapult = towerOf('catapult');
        if (catapult) this.sim.selectTower(catapult.id);
      }
      this.renderHud(true);
    }
  }

  private tutorialProgressHtml(): string {
    const milestones = [
      ['Place Archer', 1],
      ['Start Wave', 2],
      ['Defeat Scarabs', 3],
      ['Upgrade Archer', 4],
      ['Build Priest', 5],
      ['Sacred Link', 6],
      ['Targeting', 7],
      ['Final Trial', 12],
    ];
    return milestones.map(([label, threshold]) => {
      const done = this.tutorialStep >= Number(threshold);
      return `<span class="${done ? 'done' : ''}">${done ? 'OK' : '--'} ${label}</span>`;
    }).join('');
  }

  private tutorialFocusClass(action: string): string {
    return this.isTutorialLevel() && this.tutorialAllowsHudAction(action) ? ' tutorial-focus' : '';
  }

  private renderHud(force = false): void {
    if (!this.hudRoot) return;
    if (!force && this.time.now - this.lastHudRender < 160) {
      return;
    }
    this.lastHudRender = this.time.now;
    const s = this.sim.getSnapshot();
    const saved = this.loadSave();
    const selected = s.selectedTower;
    const selectedLinks = selected ? this.comboLinksForTower(selected, s.towers) : [];
    const activeLinks = this.comboLinksForTowers(s.towers);
    const fieldStatuses = this.activeStatuses(s.enemies, s.towers);
    const tutorial = s.won ? undefined : this.currentTutorialStep();
    const inTraining = Boolean(tutorial);
    const goldChanged = this.lastGoldDisplay > 0 && this.lastGoldDisplay !== s.gold;
    const locked = (action: string) => this.tutorialAllowsHudAction(action) ? '' : 'disabled';
    const tutorialOverlay = tutorial ? `
      <section class="tutorial-panel">
        <div class="tutorial-progress">${this.tutorialProgressHtml()}</div>
        <p class="eyebrow">Training ${Math.min(this.tutorialStep + 1, this.tutorialSteps.length)}/${this.tutorialSteps.length}</p>
        <h2>${tutorial.cue}</h2>
        <p class="micro-card">${tutorial.card}</p>
        ${this.tutorialNotice ? `<p class="warn">${this.tutorialNotice}</p>` : ''}
      </section>
    ` : '';
    const towerIntro = inTraining
      ? `<p>${towerData[s.selectedTowerType].role}</p>`
      : `<p>${towerData[s.selectedTowerType].role}</p><p>${towerData[s.selectedTowerType].strengths}</p><p>${towerData[s.selectedTowerType].weaknesses}</p>`;
    const detail = selected
      ? `<h3>${selected.data.name}</h3><p>${selected.data.paths[selected.path ?? s.selectedPath].name} Lv.${selected.level}</p><p>${selected.data.role}</p><p>Range: ${selected.range}</p><p>Target: ${selected.targeting}</p>${selectedLinks.length > 0 ? `<h3>Sacred Links</h3><div class="chip-row">${this.linkChips(selectedLinks)}</div>` : ''}<button data-action="upgrade" class="${this.tutorialFocusClass('upgrade')}" ${locked('upgrade')}>Upgrade ${selected.level < 5 ? this.sim.upgradeCost(selected) + 'g' : 'Max'}</button><button data-action="targeting" class="${this.tutorialFocusClass('targeting')}" ${locked('targeting')}>Target</button><button data-action="active" class="${this.tutorialFocusClass('active')}" ${selected.level < 5 || selected.activeCooldown > 0 || locked('active') ? 'disabled' : ''}>Active</button>`
      : `<h3>${towerData[s.selectedTowerType].name}</h3>${towerIntro}<button data-action="path-a" class="${this.tutorialFocusClass('path-a')}" ${locked('path-a')}>${towerData[s.selectedTowerType].paths.A.name}</button><button data-action="path-b" class="${this.tutorialFocusClass('path-b')}" ${locked('path-b')}>${towerData[s.selectedTowerType].paths.B.name}</button>`;
    const gameHud = this.screenMode === 'game' ? `
      <section class="topbar">
        <strong>Sunseal Bastion</strong>
        <span class="${goldChanged ? 'gold-flash' : ''}">Gold ${s.gold}</span>
        <span>Seal ${s.seal}/${s.maxSeal}</span>
        <span>Wave ${Math.min(s.wave + 1, s.waveTotal)}/${s.waveTotal}</span>
        <button data-action="wave" class="${this.tutorialFocusClass('wave')}" ${locked('wave')}>${s.running ? (s.wave < s.waveTotal - 1 ? 'Call Next Wave' : 'Wave Running') : 'Start Wave'}</button>
        <button data-action="pause">Pause</button>
      </section>
      ${tutorialOverlay}
      <section class="side left">
        <h2>World 1</h2>
        <div class="level-list">
          ${(inTraining ? worldOneLevels.slice(0, 1) : worldOneLevels).map((level, index) => {
            const label = level.tutorial ? 'Training' : `1-${index}: ${level.name}`;
            return `<button data-action="level:${level.id}" class="${level.id === s.level.id ? 'on' : ''}" ${this.tutorialAllowsHudAction(`level:${level.id}`) ? '' : 'disabled'}>${label}</button>`;
          }).join('')}
        </div>
        <div class="difficulty ${inTraining ? 'hidden-during-training' : ''}">
          ${(Object.keys(difficulties) as DifficultyId[]).map((id) => `<button data-action="difficulty:${id}" class="${id === s.difficulty ? 'on' : ''}" ${locked(`difficulty:${id}`)}>${difficulties[id].name}</button>`).join('')}
        </div>
        <div class="tower-grid">
          ${(Object.keys(towerData) as TowerId[]).map((id) => `<button data-action="tower:${id}" class="${id === s.selectedTowerType ? 'on' : ''}${this.tutorialFocusClass(`tower:${id}`)}" ${s.unlockedTowers.includes(id) && this.tutorialAllowsHudAction(`tower:${id}`) ? '' : 'disabled'}>${towerData[id].name}</button>`).join('')}
        </div>
      </section>
      <section class="side right">
        ${detail}
        ${inTraining ? '' : `<h3>Next Threats</h3>
        <p>${s.level.previewEnemies.map((id) => enemyData[id].name).join(', ')}</p>
        <h3>Challenges</h3>
        <p>${s.level.challenges.join(' | ')}</p>
        ${activeLinks.length > 0 ? `<h3>Active Links</h3><div class="chip-row">${this.linkChips(activeLinks)}</div>` : ''}
        <h3>Field Effects</h3>
        <div class="chip-row">${this.statusChips(fieldStatuses.length > 0 ? fieldStatuses : ['mark', 'slow', 'hold', 'stun', 'burn', 'armorBreak'])}</div>`}
      </section>
      <section class="log">${s.log.map((line) => `<p>${line}</p>`).join('')}</section>
      <section class="speed"><button data-action="speed:1" class="${s.speed === 1 ? 'on' : ''}" ${locked('speed:1')}>1x</button><button data-action="speed:2" class="${s.speed === 2 ? 'on' : ''}" ${locked('speed:2')}>2x</button><button data-action="speed:3" class="${s.speed === 3 ? 'on' : ''}" ${locked('speed:3')}>3x</button></section>
      ${s.won || s.lost ? `<section class="result"><h2>${s.won ? 'Victory' : 'Defeat'}</h2><p>${s.won ? 'The Sacred Seal holds.' : 'The curse spreads from the broken seal.'}</p></section>` : ''}
    ` : '';
    const titleOverlay = this.screenMode === 'title' && this.menuMode === 'none' ? `
      <section class="title-screen">
        <div class="title-sun"></div>
        <div class="title-pyramids"></div>
        <div class="title-lockup">
          <p class="eyebrow">Order of the Sun</p>
          <h1>Sunseal Bastion</h1>
          <p>Defend sacred Egyptian seals from scarabs, cursed priests, royal chariots, Sun Discs, and the Forgotten Pharaoh.</p>
        </div>
        <div class="menu-panel">
          <h2>Temple Ledger</h2>
          <button data-action="new-game">New Game <span>N</span></button>
          <button data-action="continue" ${saved ? '' : 'disabled'}>Continue <span>C</span></button>
          <button data-action="load" ${saved ? '' : 'disabled'}>Load Save <span>L</span></button>
          <button data-action="options">Options <span>O</span></button>
          <button data-action="credits">Credits</button>
        </div>
      </section>
    ` : '';
    const pauseOverlay = this.screenMode === 'game' && this.menuMode === 'pause' ? `
      <section class="modal-screen">
        <div class="modal-panel pause-panel">
          <h2>Paused</h2>
          <p>Press Escape to resume the defense.</p>
          <button data-action="resume">Resume</button>
          <button data-action="options">Options</button>
          <button data-action="save">Save</button>
          <button data-action="restart">Restart Level</button>
          <button data-action="title">Back to Title</button>
        </div>
      </section>
    ` : '';
    const optionsOverlay = this.menuMode === 'options' ? `
      <section class="modal-screen">
        <div class="modal-panel options-panel">
          <h2>Options</h2>
          <p>Adjust audio preferences. Values are saved locally.</p>
          <label>Music Volume <strong>${Math.round(this.settings.music * 100)}%</strong><input type="range" min="0" max="1" step="0.05" value="${this.settings.music}" data-setting="music" /></label>
          <label>SFX Volume <strong>${Math.round(this.settings.sfx * 100)}%</strong><input type="range" min="0" max="1" step="0.05" value="${this.settings.sfx}" data-setting="sfx" /></label>
          <button data-action="close-menu">Close</button>
        </div>
      </section>
    ` : '';
    const loadOverlay = this.menuMode === 'load' ? `
      <section class="modal-screen">
        <div class="modal-panel load-panel">
          <h2>Load Save</h2>
          ${saved ? `<p>${saved.levelName} | ${difficulties[saved.difficulty].name}</p><p>Saved ${new Date(saved.savedAt).toLocaleString()}</p><button data-action="load-save">Load</button>` : '<p>No saved expedition found.</p>'}
          <button data-action="close-menu">Back</button>
        </div>
      </section>
    ` : '';
    const creditsOverlay = this.menuMode === 'credits' ? `
      <section class="modal-screen">
        <div class="modal-panel credits-panel">
          <h2>Credits</h2>
          <p>Sunseal Bastion: Ancient Egypt tower defense built with Phaser. Source code MIT; creative game IP All Rights Reserved.</p>
          <button data-action="close-menu">Back</button>
        </div>
      </section>
    ` : '';
    const html = `
      ${gameHud}
      ${titleOverlay}
      ${pauseOverlay}
      ${optionsOverlay}
      ${loadOverlay}
      ${creditsOverlay}
    `;
    if (force || html !== this.lastHud) {
      this.hudRoot.innerHTML = html;
      this.lastHud = html;
    }
    this.lastGoldDisplay = s.gold;
  }

  private toDisplay(x: number, y: number): { x: number; y: number } {
    const spreadX = playfield.centerX + (x - playfield.centerX) * playfield.spreadX;
    const spreadY = playfield.centerY + (y - playfield.centerY) * playfield.spreadY;
    return {
      x: playfield.x + spreadX * playfield.scaleX,
      y: playfield.y + spreadY * playfield.scaleY,
    };
  }

  private fromDisplay(x: number, y: number): { x: number; y: number } {
    const spreadX = (x - playfield.x) / playfield.scaleX;
    const spreadY = (y - playfield.y) / playfield.scaleY;
    return {
      x: playfield.centerX + (spreadX - playfield.centerX) / playfield.spreadX,
      y: playfield.centerY + (spreadY - playfield.centerY) / playfield.spreadY,
    };
  }

}
