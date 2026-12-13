import Phaser from 'phaser';
import { createSceneBridge } from '../systems/sceneBridge';
import { configureMainCamera } from '../ui/camera';
import {
  createInitialGameState,
  createRoomGraph,
  currentRoom,
  descend,
  derivePlayerStats,
  grantPowerUp,
  populateRoom,
  revealRoomExits,
  startBiomeFromTutorial,
  worldBounds,
} from '../systems/state';
import type { EnemyInstance, FieldEffect, GameState, HazardInstance, RoomNode, Vector2 } from '../systems/state';
import { exitAnchor, isExitAvailableForTraversal, updateRun } from '../systems/runSystems';
import type { PlayerInputState } from '../systems/runSystems';
import { createRng } from '../systems/rng';
import { renderHud } from '../ui/shellOverlay';
import { biomeOrder, biomes, relics as relicDefinitions } from '../config/designData';
import { formatSaveAge, getAllSaveInfos, hasAnySave, loadRun, saveRun } from '../systems/save';
import type { SaveInfo, SaveSlot } from '../systems/save';

const VIEWPORT = {
  x: 16,
  y: 9,
  width: worldBounds.width,
  height: worldBounds.height,
};

declare global {
  interface Window {
    __ABYSSAL_IRON__?: {
      getState: () => GameState;
      forceClearRoom: () => void;
      jumpToPortalRoom: () => void;
      jumpToPuzzleRoom: () => void;
      setBiome: (id: string) => boolean;
      populateCombatRoom: (id: string, tier?: number, hidden?: boolean) => boolean;
      jumpToRoom: (id: string) => boolean;
      clearEnemies: () => void;
      chooseTutorialExit: (id: string) => boolean;
      descend: () => void;
      equipRelic: (id: string, level?: number) => boolean;
      equipAllRelics: (level?: number) => number;
      grantPowerUp: () => string | undefined;
      getDerivedStats: () => ReturnType<typeof derivePlayerStats>;
    };
  }
}

export class ShellScene extends Phaser.Scene {
  private state!: GameState;
  private backgroundImage?: Phaser.GameObjects.Image;
  private graphics!: Phaser.GameObjects.Graphics;
  private bridge!: ReturnType<typeof createSceneBridge>;
  private keys!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    sonar: Phaser.Input.Keyboard.Key;
    interact: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
  };
  private uiRoot?: HTMLElement;
  private paused = false;
  private pauseObjects: Phaser.GameObjects.GameObject[] = [];
  private gameOverObjects: Phaser.GameObjects.GameObject[] = [];
  private gameOverShown = false;
  private gameOverMode: 'menu' | 'biomes' | null = null;
  private lastAutosaveDepth = 0;

  constructor() {
    super('ShellScene');
  }

  create(data?: { biomeIndex?: number; state?: GameState }): void {
    document.body.classList.remove('title-mode');
    document.querySelector<HTMLElement>('#ui-root')?.classList.remove('title-hidden');
    requestAnimationFrame(() => this.scale.refresh());
    this.state = data?.state ? data.state : createInitialGameState(Date.now() % 100000);
    if (!data?.state) this.applyStartingBiome(data?.biomeIndex);
    this.lastAutosaveDepth = this.state.depth;
    saveRun(this.state, 'auto');
    this.bridge = createSceneBridge(this.state);
    const { width, height } = this.scale;

    configureMainCamera(this.cameras.main, width, height);

    this.backgroundImage = this.add.image(VIEWPORT.x, VIEWPORT.y, this.backgroundKey()).setOrigin(0).setDisplaySize(VIEWPORT.width, VIEWPORT.height).setAlpha(0.66);
    this.graphics = this.add.graphics();
    this.uiRoot = document.querySelector<HTMLElement>('#ui-root') ?? undefined;
    this.keys = this.input.keyboard!.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      sonar: Phaser.Input.Keyboard.KeyCodes.Q,
      interact: Phaser.Input.Keyboard.KeyCodes.E,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
    }) as typeof this.keys;
    this.input.keyboard!.on('keydown-ESC', () => {
      if (this.state.runOver && this.gameOverMode === 'biomes') {
        this.drawGameOverPanel(true);
        return;
      }
      this.togglePause();
    });
    this.input.keyboard!.on('keydown-R', () => {
      if (this.state.runOver) this.restartRun();
    });
    this.input.keyboard!.on('keydown-B', () => {
      if (this.state.runOver) this.openGameOverBiomeSelect();
    });

    this.renderFrame();
    renderHud(this.uiRoot, this.bridge.getState());
    if (this.state.runOver) {
      this.drawGameOverPanel(true);
    }

    if (import.meta.env.DEV) {
      window.__ABYSSAL_IRON__ = {
        getState: () => this.state,
        forceClearRoom: () => {
          currentRoom(this.state).cleared = true;
          this.state.enemies = [];
          this.state.portalOpen = currentRoom(this.state).descentPortal;
        },
        jumpToPortalRoom: () => {
          const target = this.state.rooms.find((room) => room.descentPortal);
          if (!target) return;
          for (const room of this.state.rooms) {
            room.current = false;
            room.discovered = true;
          }
          target.current = true;
          target.discovered = true;
          this.state.currentRoomId = target.id;
          this.state.enemies = [];
          target.cleared = true;
          this.state.portalOpen = true;
        },
        jumpToPuzzleRoom: () => {
          let target = this.state.rooms.find((room) => room.type === 'puzzle');
          if (!target) {
            target = this.state.rooms.find((room) => !room.descentPortal && room.id !== this.state.currentRoomId);
            if (target) target.type = 'puzzle';
          }
          if (!target) return;
          for (const room of this.state.rooms) {
            room.current = false;
            room.discovered = true;
          }
          target.current = true;
          target.discovered = true;
          target.cleared = false;
          this.state.currentRoomId = target.id;
          this.state.enemies = [];
          populateRoom(this.state);
        },
        setBiome: (id: string) => {
          if (!biomeOrder.includes(id as (typeof biomeOrder)[number])) return false;
          this.state.biomeIndex = biomeOrder.indexOf(id as (typeof biomeOrder)[number]);
          this.state.biome = biomes[id as (typeof biomeOrder)[number]];
          this.state.rooms = this.state.rooms.map((room) => ({ ...room, biome: this.state.biome.id }));
          return true;
        },
        populateCombatRoom: (id: string, tier = 1, hidden = false) => {
          if (!biomeOrder.includes(id as (typeof biomeOrder)[number])) return false;
          this.state.biomeIndex = biomeOrder.indexOf(id as (typeof biomeOrder)[number]);
          this.state.biome = biomes[id as (typeof biomeOrder)[number]];
          this.state.tier = Phaser.Math.Clamp(tier, 1, 5);
          this.state.rooms = createRoomGraph(this.state.biome.id, this.state.tier, this.state.floor, createRng(this.state.seed + this.state.tier * 409));
          const target = this.state.rooms.find((room) => room.id !== 'room-0' && !room.descentPortal) ?? this.state.rooms[1];
          for (const room of this.state.rooms) {
            room.current = false;
            room.discovered = room.id === 'room-0' || room.id === target.id;
          }
          target.current = true;
          target.discovered = true;
          target.hidden = hidden;
          target.type = hidden ? 'hidden' : 'combat';
          target.cleared = false;
          this.state.currentRoomId = target.id;
          this.state.corridor = undefined;
          populateRoom(this.state, createRng(this.state.seed + this.state.tier * 613 + this.state.biomeIndex));
          return true;
        },
        jumpToRoom: (id: string) => {
          const target = this.state.rooms.find((room) => room.id === id);
          if (!target) return false;
          for (const room of this.state.rooms) {
            room.current = false;
          }
          target.current = true;
          target.discovered = true;
          this.state.currentRoomId = target.id;
          this.state.corridor = undefined;
          this.state.player.position = { x: worldBounds.width / 2, y: worldBounds.height / 2 };
          this.state.player.velocity = { x: 0, y: 0 };
          populateRoom(this.state, createRng(this.state.seed + Number(target.id.replace('room-', '')) * 733));
          return true;
        },
        clearEnemies: () => {
          for (const enemy of this.state.enemies) {
            enemy.hull = 0;
          }
        },
        chooseTutorialExit: (id: string) => {
          const target = this.state.rooms.find((room) => room.id === id);
          if (!target?.tutorialExitBiome) return false;
          startBiomeFromTutorial(this.state, target.tutorialExitBiome);
          return true;
        },
        descend: () => descend(this.state),
        grantPowerUp: () => {
          const before = this.state.activePowerUps.length;
          grantPowerUp(this.state, createRng(this.state.seed + this.state.elapsed * 1000 + before * 17));
          return this.state.activePowerUps.at(-1)?.definition.id;
        },
        equipRelic: (id: string, level = 5) => {
          const definition = relicDefinitions.find((relic) => relic.id === id);
          if (!definition) return false;
          const existing = this.state.relics.find((relic) => relic.definition.id === id);
          if (existing) {
            existing.level = Phaser.Math.Clamp(level, 1, 5);
            existing.xp = 0;
          } else {
            this.state.relics.push({
              definition,
              level: Phaser.Math.Clamp(level, 1, 5),
              xp: 0,
            });
          }
          if (!this.state.codex.relics.includes(id)) {
            this.state.codex.relics.push(id);
          }
          return true;
        },
        equipAllRelics: (level = 5) => {
          this.state.relics = relicDefinitions.map((definition) => ({
            definition,
            level: Phaser.Math.Clamp(level, 1, 5),
            xp: 0,
          }));
          this.state.codex.relics = relicDefinitions.map((definition) => definition.id);
          return this.state.relics.length;
        },
        getDerivedStats: () => derivePlayerStats(this.state),
      };
    }
  }

  private applyStartingBiome(biomeIndex: number | undefined): void {
    if (biomeIndex === undefined || biomeIndex <= 0 || biomeIndex >= biomeOrder.length) {
      return;
    }
    this.state.biomeIndex = biomeIndex;
    this.state.biome = biomes[biomeOrder[biomeIndex]];
    const rng = createRng(this.state.seed + biomeIndex * 997);
    this.state.rooms = createRoomGraph(this.state.biome.id, this.state.tier, this.state.floor, rng);
    const start = this.state.rooms[0];
    start.current = true;
    start.discovered = true;
    start.cleared = true;
    this.state.currentRoomId = start.id;
    revealRoomExits(this.state, start);
    populateRoom(this.state, rng);
  }

  update(_time: number, delta: number): void {
    if (this.paused) {
      renderHud(this.uiRoot, this.bridge.getState());
      return;
    }
    const input = this.readInput();
    const previousDepth = this.state.depth;
    updateRun(this.state, input, Math.min(0.05, delta / 1000));
    if (this.state.runOver && !this.gameOverShown) {
      this.drawGameOverPanel(true);
    }
    if (this.state.depth !== previousDepth || this.state.depth !== this.lastAutosaveDepth) {
      this.lastAutosaveDepth = this.state.depth;
      saveRun(this.state, 'auto');
    }
    this.renderFrame();
    this.drawPauseButtonHint();
    renderHud(this.uiRoot, this.bridge.getState());
  }

  private togglePause(): void {
    if (this.paused) {
      this.closePauseMenu();
    } else {
      this.openPauseMenu();
    }
  }

  private openPauseMenu(): void {
    if (this.state.runOver) return;
    this.paused = true;
    this.clearPauseObjects();
    const width = this.scale.width;
    const height = this.scale.height;
    this.tweens.pauseAll();
    this.pauseObjects.push(this.add.rectangle(width / 2, height / 2, width, height, 0x01070c, 0.62).setDepth(500).setInteractive());
    const x = width / 2 - 228;
    const y = height / 2 - 194;
    this.drawPausePanel(x, y, 456, 500);
    this.pauseObjects.push(this.add.text(width / 2, y + 58, 'PAUSED', {
      fontFamily: 'Verdana, Arial, Helvetica, sans-serif',
      fontSize: '44px',
      color: '#f7fbff',
      fontStyle: 'bold',
      stroke: '#010306',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(503));
    this.pauseObjects.push(this.add.text(width / 2, y + 104, `${this.state.biome.name} ${this.state.tier}-${this.state.floor}`, {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '15px',
      color: '#f3cf68',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(503));
    this.drawPauseButton(x + 58, y + 146, 340, 'Resume', () => this.closePauseMenu(), true);
    this.drawPauseButton(x + 58, y + 202, 340, 'Save Game', () => this.openSaveMenu(), false);
    this.drawPauseButton(x + 58, y + 258, 340, 'Load Game', () => this.openLoadMenu(), false);
    this.drawPauseButton(x + 58, y + 314, 340, 'Options', () => this.openOptionsMenu(), false);
    this.drawPauseButton(x + 58, y + 370, 340, 'Restart Run', () => this.restartRun(), false);
    this.drawPauseButton(x + 58, y + 426, 340, 'Main Menu', () => this.returnToTitle(), false);
    this.pauseObjects.push(this.add.text(width / 2, y + 476, 'Esc resumes. Save slots are stored in this browser.', {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '12px',
      color: '#b9f6d6',
      align: 'center',
    }).setOrigin(0.5).setDepth(503));
  }

  private drawPausePanel(x: number, y: number, width: number, height: number): void {
    this.pauseObjects.push(this.add.rectangle(x + 6, y + 7, width, height, 0x010306, 0.58).setOrigin(0).setDepth(501));
    this.pauseObjects.push(this.add.rectangle(x, y, width, height, 0x082231, 0.98).setOrigin(0).setDepth(502).setStrokeStyle(3, 0x8df5ff, 0.62));
    this.pauseObjects.push(this.add.rectangle(x + 10, y + 10, width - 20, 4, 0x8ff5b2, 0.38).setOrigin(0).setDepth(503));
    this.pauseObjects.push(this.add.rectangle(x + 5, y + 5, width - 10, height - 10, 0x000000, 0).setOrigin(0).setDepth(503).setStrokeStyle(1, 0xd8f7ff, 0.14));
  }

  private drawPauseButtonHint(): void {
    if (!this.graphics || this.state.runOver) return;
    const x = VIEWPORT.x + VIEWPORT.width - 104;
    const y = VIEWPORT.y + 18;
    this.graphics.fillStyle(0x03151d, 0.78);
    this.graphics.fillRoundedRect(x, y, 82, 30, 8);
    this.graphics.lineStyle(1, 0x8df5ff, 0.28);
    this.graphics.strokeRoundedRect(x, y, 82, 30, 8);
    this.graphics.fillStyle(0xf7fbff, 0.88);
    this.graphics.fillRect(x + 17, y + 8, 4, 14);
    this.graphics.fillRect(x + 26, y + 8, 4, 14);
    this.graphics.fillStyle(0x8df5ff, 0.82);
    this.graphics.fillRect(x + 43, y + 13, 28, 3);
  }

  private drawPauseButton(x: number, y: number, width: number, label: string, onClick: () => void, primary: boolean): void {
    const base = primary ? 0xf3cf68 : 0x1d6f7b;
    const hover = primary ? 0xffdd7d : 0x2b8c98;
    const textColor = primary ? '#071622' : '#f7fbff';
    const shadow = this.add.rectangle(x + 6, y + 7, width, 54, 0x000000, 0.38).setOrigin(0).setDepth(502);
    const button = this.add.rectangle(x, y, width, 54, base, 0.96).setOrigin(0).setDepth(503).setStrokeStyle(2, 0xe2f9ff, 0.42).setInteractive({ useHandCursor: true });
    const text = this.add.text(x + width / 2, y + 17, label, {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '18px',
      color: textColor,
      fontStyle: 'bold',
    }).setOrigin(0.5, 0).setDepth(504);
    button.on('pointerover', () => button.setFillStyle(hover, 0.98));
    button.on('pointerout', () => button.setFillStyle(base, 0.96));
    button.on('pointerdown', onClick);
    this.pauseObjects.push(shadow, button, text);
  }

  private closePauseMenu(): void {
    this.paused = false;
    this.clearPauseObjects();
    this.tweens.resumeAll();
  }

  private clearPauseObjects(): void {
    for (const object of this.pauseObjects) {
      object.destroy();
    }
    this.pauseObjects = [];
  }

  private restartRun(): void {
    this.state = createInitialGameState(Date.now() % 100000);
    this.lastAutosaveDepth = this.state.depth;
    saveRun(this.state, 'auto');
    this.bridge = createSceneBridge(this.state);
    this.clearGameOverObjects();
    this.gameOverShown = false;
    this.gameOverMode = null;
    this.closePauseMenu();
    this.renderFrame();
    renderHud(this.uiRoot, this.bridge.getState());
  }

  private drawGameOverPanel(clearExisting = false): void {
    if (clearExisting) this.clearGameOverObjects();
    if (!this.state.runOver) return;
    this.gameOverShown = true;
    this.gameOverMode = 'menu';
    const width = this.scale.width;
    const height = this.scale.height;
    const stats = this.state.deathStats;
    const title = this.state.victory ? 'Ending Reached' : 'Game Over!';
    const body = this.state.victory
      ? 'The submarine breaks the surface with impossible water still clinging to it.'
      : 'Hull integrity failed and the abyss recorded another wreck.';
    const x = width / 2 - 230;
    const y = height / 2 - 168;
    this.addGameOverObject(this.add.rectangle(width / 2, height / 2, width, height, 0x010306, 0.72).setDepth(650).setInteractive());
    this.addGameOverObject(this.add.rectangle(x + 8, y + 10, 460, 336, 0x010306, 0.58).setOrigin(0).setDepth(651));
    const panel = this.addGameOverObject(this.add.rectangle(x, y, 460, 336, 0x082231, 0.98).setOrigin(0).setDepth(652).setStrokeStyle(3, this.state.victory ? 0x8ff5b2 : 0xff4d55, 0.82));
    panel.setScale(0.92);
    this.tweens.add({ targets: panel, scale: 1, duration: 180, ease: 'Back.out' });
    this.addGameOverObject(this.add.rectangle(x + 14, y + 14, 432, 4, 0xf3cf68, 0.44).setOrigin(0).setDepth(653));
    this.addGameOverObject(this.add.text(x + 36, y + 42, title, {
      fontFamily: 'Georgia, serif',
      fontSize: '40px',
      color: '#f3cf68',
      fontStyle: 'bold',
    }).setDepth(654));
    this.addGameOverObject(this.add.text(x + 36, y + 98, body, {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '13px',
      color: '#b9f6d6',
      wordWrap: { width: 380 },
      lineSpacing: 3,
    }).setDepth(654));
    this.addGameOverObject(this.add.text(x + 36, y + 136, stats
      ? `${stats.biome} depth ${stats.depth} | ${stats.bossesDefeated} bosses | ${stats.enemiesKilled} kills | ${stats.samplesEarned} samples`
      : `${this.state.biome.name} ${this.state.tier}-${this.state.floor}`, {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '12px',
      color: '#8df5ff',
      wordWrap: { width: 380 },
    }).setDepth(654));
    this.drawGameOverButton(x + 36, y + 190, 392, 'Restart Run', 'R', () => this.restartRun(), true);
    this.drawGameOverButton(x + 36, y + 242, 392, 'Biomes', 'B', () => this.openGameOverBiomeSelect(), false);
  }

  private openGameOverBiomeSelect(): void {
    if (!this.state.runOver) return;
    this.clearGameOverObjects();
    this.gameOverShown = true;
    this.gameOverMode = 'biomes';
    const width = this.scale.width;
    const height = this.scale.height;
    const x = width / 2 - 480;
    const y = height / 2 - 310;
    this.addGameOverObject(this.add.rectangle(width / 2, height / 2, width, height, 0x010306, 0.74).setDepth(650).setInteractive());
    this.addGameOverObject(this.add.rectangle(x + 8, y + 10, 960, 620, 0x010306, 0.58).setOrigin(0).setDepth(651));
    this.addGameOverObject(this.add.rectangle(x, y, 960, 620, 0x082231, 0.98).setOrigin(0).setDepth(652).setStrokeStyle(3, 0x8df5ff, 0.82));
    this.addGameOverObject(this.add.rectangle(x + 24, y + 24, 912, 5, 0xf3cf68, 0.44).setOrigin(0).setDepth(653));
    this.addGameOverObject(this.add.text(x + 38, y + 52, 'Choose Biome', {
      fontFamily: 'Georgia, serif',
      fontSize: '36px',
      color: '#f3cf68',
      fontStyle: 'bold',
    }).setDepth(654));
    this.addGameOverObject(this.add.text(x + 38, y + 100, 'Start a new run in a different Abyssal Iron biome. Tutorial Dive is excluded from this list.', {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '13px',
      color: '#b9f6d6',
      wordWrap: { width: 840 },
    }).setDepth(654));
    biomeOrder.forEach((id, index) => {
      const biome = biomes[id];
      const col = index % 2;
      const row = Math.floor(index / 2);
      const bx = x + 38 + col * 445;
      const by = y + 144 + row * 78;
      const color = biome.colors.accent;
      const bg = this.addGameOverObject(this.add.rectangle(bx, by, 405, 58, 0x07131a, 0.9).setOrigin(0).setDepth(655).setStrokeStyle(2, color, 0.62));
      this.addGameOverObject(this.add.rectangle(bx + 28, by + 29, 34, 34, color, 0.36).setDepth(656).setStrokeStyle(1, color, 0.92));
      this.addGameOverObject(this.add.text(bx + 28, by + 22, biomeIcon(biome.name), {
        fontFamily: 'ui-monospace, monospace',
        fontSize: '10px',
        color: '#f7fbff',
        fontStyle: 'bold',
      }).setOrigin(0.5, 0).setDepth(657));
      this.addGameOverObject(this.add.text(bx + 58, by + 10, biome.name, {
        fontFamily: 'ui-monospace, monospace',
        fontSize: '13px',
        color: '#f7fbff',
        fontStyle: 'bold',
      }).setDepth(657));
      this.addGameOverObject(this.add.text(bx + 58, by + 31, biome.mood, {
        fontFamily: 'ui-monospace, monospace',
        fontSize: '10px',
        color: '#b9f6d6',
        wordWrap: { width: 310 },
      }).setDepth(657));
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerover', () => bg.setFillStyle(color, 0.72));
      bg.on('pointerout', () => bg.setFillStyle(0x07131a, 0.9));
      bg.on('pointerdown', () => this.startNewRunFromGameOver(index));
    });
    this.drawGameOverButton(x + 330, y + 548, 300, 'Back', 'Esc', () => this.drawGameOverPanel(true), false);
  }

  private startNewRunFromGameOver(biomeIndex: number): void {
    this.state = createInitialGameState(Date.now() % 100000, { biomeIndex, startWithTideglass: true });
    this.lastAutosaveDepth = this.state.depth;
    saveRun(this.state, 'auto');
    this.bridge = createSceneBridge(this.state);
    this.clearGameOverObjects();
    this.gameOverShown = false;
    this.gameOverMode = null;
    this.paused = false;
    this.renderFrame();
    renderHud(this.uiRoot, this.bridge.getState());
  }

  private drawGameOverButton(x: number, y: number, width: number, label: string, key: string, onClick: () => void, primary = false): void {
    const base = primary ? 0xf3cf68 : 0x1d6f7b;
    const hover = primary ? 0xffdd7d : 0x2b8c98;
    const textColor = primary ? '#071622' : '#f7fbff';
    this.addGameOverObject(this.add.rectangle(x + 4, y + 5, width, 40, 0x010306, 0.5).setOrigin(0).setDepth(655));
    const bg = this.addGameOverObject(this.add.rectangle(x, y, width, 40, base, 0.96).setOrigin(0).setDepth(656).setStrokeStyle(2, primary ? 0x071622 : 0xb9f6d6, primary ? 0.72 : 0.58));
    this.addGameOverObject(this.add.text(x + width / 2, y + 11, `${label} (${key})`, {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '13px',
      color: textColor,
      fontStyle: 'bold',
    }).setOrigin(0.5, 0).setDepth(657));
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerover', () => bg.setFillStyle(hover, 0.98));
    bg.on('pointerout', () => bg.setFillStyle(base, 0.96));
    bg.on('pointerdown', onClick);
  }

  private addGameOverObject<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.gameOverObjects.push(object);
    return object;
  }

  private clearGameOverObjects(): void {
    for (const object of this.gameOverObjects) {
      object.destroy();
    }
    this.gameOverObjects = [];
  }

  private openSaveMenu(): void {
    this.clearPauseObjects();
    const width = this.scale.width;
    const height = this.scale.height;
    this.paused = true;
    this.pauseObjects.push(this.add.rectangle(width / 2, height / 2, width, height, 0x01070c, 0.62).setDepth(500).setInteractive());
    const x = width / 2 - 270;
    const y = height / 2 - 206;
    this.drawPausePanel(x, y, 540, 412);
    this.pauseObjects.push(this.add.text(x + 40, y + 44, 'Save Game', {
      fontFamily: 'Verdana, Arial, Helvetica, sans-serif',
      fontSize: '34px',
      color: '#f7fbff',
      fontStyle: 'bold',
      stroke: '#010306',
      strokeThickness: 3,
    }).setDepth(503));
    (['auto', 1, 2, 3] as SaveSlot[]).forEach((slot, index) => {
      const label = slot === 'auto' ? 'Autosave' : `Slot ${slot}`;
      this.drawPauseButton(x + 54, y + 100 + index * 62, 432, `${label}: ${this.saveSummary(slot)}`, () => {
        saveRun(this.state, slot);
        saveRun(this.state, 'auto');
        this.openSaveMenu();
      }, slot === 'auto');
    });
    this.drawPauseButton(x + 54, y + 356, 432, 'Back', () => this.openPauseMenu(), false);
  }

  private openLoadMenu(): void {
    this.clearPauseObjects();
    const width = this.scale.width;
    const height = this.scale.height;
    this.paused = true;
    this.pauseObjects.push(this.add.rectangle(width / 2, height / 2, width, height, 0x01070c, 0.62).setDepth(500).setInteractive());
    const x = width / 2 - 290;
    const y = height / 2 - 236;
    this.drawPausePanel(x, y, 580, 472);
    this.pauseObjects.push(this.add.text(x + 40, y + 42, 'Load Game', {
      fontFamily: 'Verdana, Arial, Helvetica, sans-serif',
      fontSize: '34px',
      color: '#f7fbff',
      fontStyle: 'bold',
      stroke: '#010306',
      strokeThickness: 3,
    }).setDepth(503));
    if (!hasAnySave()) {
      this.pauseObjects.push(this.add.text(x + 54, y + 112, 'No saved dives found.', {
        fontFamily: 'ui-monospace, monospace',
        fontSize: '16px',
        color: '#b9f6d6',
      }).setDepth(503));
    }
    (['auto', 1, 2, 3] as SaveSlot[]).forEach((slot, index) => {
      const info = getAllSaveInfos().find((candidate) => candidate.slot === slot);
      this.drawPauseSaveRow(x + 54, y + 92 + index * 66, 472, slot, info);
    });
    this.drawPauseButton(x + 74, y + 396, 432, 'Back', () => this.openPauseMenu(), false);
  }

  private openOptionsMenu(): void {
    this.clearPauseObjects();
    const width = this.scale.width;
    const height = this.scale.height;
    this.paused = true;
    this.pauseObjects.push(this.add.rectangle(width / 2, height / 2, width, height, 0x01070c, 0.62).setDepth(500).setInteractive());
    const x = width / 2 - 230;
    const y = height / 2 - 154;
    this.drawPausePanel(x, y, 460, 308);
    this.pauseObjects.push(this.add.text(x + 40, y + 46, 'Options', {
      fontFamily: 'Verdana, Arial, Helvetica, sans-serif',
      fontSize: '34px',
      color: '#f7fbff',
      fontStyle: 'bold',
      stroke: '#010306',
      strokeThickness: 3,
    }).setDepth(503));
    this.pauseObjects.push(this.add.text(x + 42, y + 104, 'Abyssal Iron does not yet expose music or SFX sliders. This menu is wired as a stable pause surface so settings can be added without changing flow.', {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '15px',
      color: '#b9f6d6',
      wordWrap: { width: 374 },
      lineSpacing: 5,
    }).setDepth(503));
    this.drawPauseButton(x + 60, y + 226, 340, 'Back', () => this.openPauseMenu(), true);
  }

  private saveSummary(slot: SaveSlot): string {
    const info = getAllSaveInfos().find((candidate) => candidate.slot === slot);
    return info ? `${info.summary} ${formatSaveAge(info.savedAt)}` : 'Empty';
  }

  private drawPauseSaveRow(x: number, y: number, width: number, slot: SaveSlot, info: SaveInfo | undefined): void {
    const label = slot === 'auto' ? 'Autosave' : `Slot ${slot}`;
    const enabled = Boolean(info);
    const bg = this.add.rectangle(x, y, width, 54, enabled ? 0x1d6f7b : 0x263846, enabled ? 0.88 : 0.56)
      .setOrigin(0)
      .setDepth(503)
      .setStrokeStyle(2, enabled ? 0x8df5ff : 0x657987, enabled ? 0.46 : 0.28)
      .setInteractive({ useHandCursor: enabled });
    const title = this.add.text(x + 14, y + 8, label, {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '14px',
      color: enabled ? '#f7fbff' : '#8295a0',
      fontStyle: 'bold',
    }).setDepth(504);
    const detail = this.add.text(x + 14, y + 28, info ? `${info.summary} | ${formatSaveAge(info.savedAt)}` : 'Empty', {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '11px',
      color: enabled ? '#b9f6d6' : '#657987',
    }).setDepth(504);
    if (enabled) {
      bg.on('pointerover', () => bg.setFillStyle(0xff4d55, 0.9));
      bg.on('pointerout', () => bg.setFillStyle(0x1d6f7b, 0.88));
      bg.on('pointerdown', () => this.loadFromSlot(slot));
    }
    this.pauseObjects.push(bg, title, detail);
  }

  private loadFromSlot(slot: SaveSlot): void {
    const state = loadRun(slot);
    if (!state) return;
    this.state = state;
    this.lastAutosaveDepth = this.state.depth;
    saveRun(this.state, 'auto');
    this.bridge = createSceneBridge(this.state);
    this.paused = false;
    this.clearPauseObjects();
    this.tweens.resumeAll();
    this.renderFrame();
    renderHud(this.uiRoot, this.bridge.getState());
  }

  private returnToTitle(): void {
    this.clearPauseObjects();
    this.paused = false;
    document.body.classList.add('title-mode');
    document.querySelector<HTMLElement>('#ui-root')?.classList.add('title-hidden');
    this.scene.start('TitleScene');
  }

  private readInput(): PlayerInputState {
    const pointer = this.input.activePointer;
    const playerScreen = worldToScreen(this.state.player.position);
    const pointerWorld = screenToWorld({ x: pointer.x, y: pointer.y });
    const aim = {
      x: pointerWorld.x - this.state.player.position.x,
      y: pointerWorld.y - this.state.player.position.y,
    };

    if (Math.hypot(aim.x, aim.y) < 8) {
      aim.x = Math.cos(this.state.player.rotation);
      aim.y = Math.sin(this.state.player.rotation);
    }

    const left = this.keys.left.isDown || this.keys.a.isDown;
    const right = this.keys.right.isDown || this.keys.d.isDown;
    const up = this.keys.up.isDown || this.keys.w.isDown;
    const down = this.keys.down.isDown || this.keys.s.isDown;

    return {
      thrust: {
        x: Number(right) - Number(left),
        y: Number(down) - Number(up),
      },
      aim,
      boost: false,
      dodge: Phaser.Input.Keyboard.JustDown(this.keys.space),
      fire: pointer.isDown,
      sonar: Phaser.Input.Keyboard.JustDown(this.keys.sonar),
      interact: Phaser.Input.Keyboard.JustDown(this.keys.interact) || distance(pointerWorld, this.state.portalPosition) < 52 && distance({ x: pointer.x, y: pointer.y }, playerScreen) > 120 && pointer.primaryDown,
    };
  }

  private renderFrame(): void {
    const g = this.graphics;
    const state = this.state;
    const biome = state.biome;
    const room = currentRoom(state);
    const stats = derivePlayerStats(state);

    this.syncBackgroundImage();
    g.clear();
    g.fillStyle(0x05080b, 1);
    g.fillRect(0, 0, this.scale.width, this.scale.height);
    if (state.corridor) {
      this.drawCorridorScene(g);
      this.drawSubmarine(g, stats.visibilityRadius * 0.72);
      this.drawSonar(g);
      this.drawPressureOverlays(g);
      g.lineStyle(2, biome.colors.accent, 0.1);
      g.strokeRect(VIEWPORT.x, VIEWPORT.y, VIEWPORT.width, VIEWPORT.height);
      return;
    }
    this.drawAbyssBackdrop(g, room);
    this.drawRoomFrame(g, room);
    this.drawEnvironmentalStory(g, room);
    this.drawExits(g, room);
    this.drawPortal(g);
    this.drawHazards(g);
    this.drawFieldEffects(g);
    this.drawProjectiles(g);
    this.drawEnemies(g);
    this.drawSubmarine(g, stats.visibilityRadius);
    this.drawSonar(g);
    this.drawPressureOverlays(g);
    this.drawRunEndOverlay(g);
    g.lineStyle(2, biome.colors.accent, 0.1);
    g.strokeRect(VIEWPORT.x, VIEWPORT.y, VIEWPORT.width, VIEWPORT.height);
  }

  private drawAbyssBackdrop(g: Phaser.GameObjects.Graphics, room: RoomNode): void {
    const { colors } = this.state.biome;
    g.fillStyle(colors.water, this.hasBackgroundTexture() ? 0.46 : 0.95);
    g.fillRect(VIEWPORT.x, VIEWPORT.y, VIEWPORT.width, VIEWPORT.height);

    g.fillStyle(0x000000, 0.22 + this.state.depth * 0.007);
    g.fillRect(VIEWPORT.x, VIEWPORT.y, VIEWPORT.width, VIEWPORT.height);

    for (let index = 0; index < 80; index += 1) {
      const x = VIEWPORT.x + (index * 83 + this.state.depth * 17) % VIEWPORT.width;
      const y = VIEWPORT.y + (index * 47 + Math.sin(this.state.elapsed * 0.3 + index) * 22 + this.state.depth * 31) % VIEWPORT.height;
      const alpha = 0.05 + (index % 5) * 0.012;
      g.fillStyle(index % 7 === 0 ? colors.accent : 0xd8f7ff, alpha);
      g.fillCircle(x, y, index % 3 === 0 ? 2 : 1);
    }

    this.drawBiomeRoomDetails(g, room);

    if (room.type === 'corruption' || this.state.player.corruption > 35) {
      g.lineStyle(1, 0xff2d35, 0.18);
      for (let index = 0; index < 12; index += 1) {
        const y = VIEWPORT.y + ((index * 47 + this.state.elapsed * 22) % VIEWPORT.height);
        g.beginPath();
        g.moveTo(VIEWPORT.x, y);
        g.lineTo(VIEWPORT.x + VIEWPORT.width, y + Math.sin(index + this.state.elapsed) * 18);
        g.strokePath();
      }
    }
  }

  private drawBiomeRoomDetails(g: Phaser.GameObjects.Graphics, room: RoomNode): void {
    const { colors, id } = this.state.biome;
    const time = this.state.elapsed;
    const accent = colors.accent;
    const fog = colors.fog;
    const baseAlpha = room.type === 'boss' ? 0.44 : 0.3;

    g.lineStyle(3, accent, baseAlpha);
    g.fillStyle(fog, 0.12);

    if (id === 'sunlit-shallows' || id === 'coral-catacombs') {
      for (let index = 0; index < 11; index += 1) {
        const x = VIEWPORT.x + 60 + (index * 147) % (VIEWPORT.width - 120);
        const y = VIEWPORT.y + VIEWPORT.height - 34 - (index % 4) * 27;
        g.fillTriangle(x - 24, y + 20, x + Math.sin(time + index) * 8, y - 76 - (index % 3) * 24, x + 31, y + 18);
        g.strokeTriangle(x - 24, y + 20, x + Math.sin(time + index) * 8, y - 76 - (index % 3) * 24, x + 31, y + 18);
      }
      g.lineStyle(2, 0xf3cf68, 0.18);
      for (let index = 0; index < 5; index += 1) {
        const x = VIEWPORT.x + 180 + index * 220;
        g.lineBetween(x, VIEWPORT.y, x - 96, VIEWPORT.y + VIEWPORT.height);
      }
      return;
    }

    if (id === 'kelp-graveyards' || id === 'flesh-reef') {
      for (let index = 0; index < 18; index += 1) {
        const x = VIEWPORT.x + 28 + (index * 71) % (VIEWPORT.width - 56);
        const y = VIEWPORT.y + VIEWPORT.height;
        const lean = Math.sin(time * 1.1 + index) * 26;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + lean * 0.25, y - 95);
        g.lineTo(x + lean, y - 190 - (index % 4) * 22);
        g.strokePath();
      }
      g.fillStyle(id === 'flesh-reef' ? 0xff658d : accent, 0.18);
      for (let index = 0; index < 8; index += 1) {
        const x = VIEWPORT.x + 80 + index * 136;
        const y = VIEWPORT.y + 86 + Math.sin(time + index) * 18;
        g.fillEllipse(x, y, 34 + (index % 3) * 18, 18 + (index % 2) * 10);
      }
      return;
    }

    if (id === 'thermal-scar') {
      for (let index = 0; index < 9; index += 1) {
        const x = VIEWPORT.x + 70 + index * 132;
        const y = VIEWPORT.y + VIEWPORT.height - 36;
        g.fillStyle(0x33120e, 0.42);
        g.fillTriangle(x - 42, y, x + 8, y - 115 - (index % 3) * 32, x + 62, y);
        g.lineStyle(2, 0xff9348, 0.32 + Math.sin(time * 4 + index) * 0.1);
        g.lineBetween(x + 8, y - 105, x + 2, y - 20);
      }
      return;
    }

    if (id === 'frozen-deep') {
      g.lineStyle(2, 0xd8f7ff, 0.28);
      for (let index = 0; index < 13; index += 1) {
        const x = VIEWPORT.x + 40 + (index * 117) % (VIEWPORT.width - 80);
        const y = VIEWPORT.y + 50 + (index * 67) % (VIEWPORT.height - 100);
        g.strokePoints([
          new Phaser.Math.Vector2(x - 42, y),
          new Phaser.Math.Vector2(x - 8, y - 23),
          new Phaser.Math.Vector2(x + 36, y - 4),
          new Phaser.Math.Vector2(x + 4, y + 24),
        ], true);
      }
      return;
    }

    if (id === 'machine-grave') {
      for (let index = 0; index < 10; index += 1) {
        const x = VIEWPORT.x + 52 + index * 122;
        const y = VIEWPORT.y + VIEWPORT.height - 58 - (index % 4) * 44;
        g.fillStyle(0x1c1f1d, 0.58);
        g.fillRect(x - 44, y - 20, 92, 38);
        g.lineStyle(2, 0x9cff5d, 0.24 + (index % 2) * 0.14);
        g.strokeRect(x - 44, y - 20, 92, 38);
        g.lineBetween(x - 36, y, x + 36, y);
      }
      return;
    }

    if (id === 'pressure-veil' || id === 'blackwater-abyss' || id === 'hollow-trench') {
      for (let index = 0; index < 9; index += 1) {
        const x = VIEWPORT.x + 120 + (index * 181) % (VIEWPORT.width - 180);
        const y = VIEWPORT.y + 70 + (index * 89) % (VIEWPORT.height - 140);
        const radius = 34 + (index % 4) * 18 + Math.sin(time * 1.4 + index) * 8;
        g.lineStyle(2, id === 'hollow-trench' ? 0xff2d35 : accent, 0.18);
        g.strokeEllipse(x, y, radius * 1.8, radius);
        if (index % 3 === 0) {
          g.lineBetween(x - radius, y, x + radius, y + Math.sin(time + index) * 18);
        }
      }
    }
  }

  private syncBackgroundImage(): void {
    if (!this.backgroundImage) return;
    const key = this.backgroundKey();
    if (this.textures.exists(key) && this.backgroundImage.texture.key !== key) {
      this.backgroundImage.setTexture(key).setDisplaySize(VIEWPORT.width, VIEWPORT.height);
    }
    this.backgroundImage.setVisible(this.hasBackgroundTexture() && !this.state.corridor);
  }

  private hasBackgroundTexture(): boolean {
    return this.textures.exists(this.backgroundKey());
  }

  private backgroundKey(): string {
    return `background:${this.state.biome.id}`;
  }

  private drawCorridorScene(g: Phaser.GameObjects.Graphics): void {
    const corridor = this.state.corridor;
    if (!corridor) {
      return;
    }
    const colors = this.state.biome.colors;
    const horizontal = corridor.direction.x !== 0;
    const centerX = VIEWPORT.x + VIEWPORT.width / 2;
    const centerY = VIEWPORT.y + VIEWPORT.height / 2;
    const tunnelWidth = horizontal ? VIEWPORT.width : 210;
    const tunnelHeight = horizontal ? 210 : VIEWPORT.height;
    const tunnelX = horizontal ? VIEWPORT.x : centerX - tunnelWidth / 2;
    const tunnelY = horizontal ? centerY - tunnelHeight / 2 : VIEWPORT.y;
    const progress = horizontal
      ? this.state.player.position.x / worldBounds.width
      : this.state.player.position.y / worldBounds.height;

    g.fillStyle(0x010509, 1);
    g.fillRect(VIEWPORT.x, VIEWPORT.y, VIEWPORT.width, VIEWPORT.height);
    g.fillStyle(colors.water, 0.72);
    g.fillRoundedRect(tunnelX, tunnelY, tunnelWidth, tunnelHeight, 96);

    g.fillStyle(0x000000, 0.28);
    if (horizontal) {
      g.fillEllipse(VIEWPORT.x + progress * VIEWPORT.width, centerY, 640, 148);
    } else {
      g.fillEllipse(centerX, VIEWPORT.y + progress * VIEWPORT.height, 148, 640);
    }

    g.lineStyle(8, colors.fog, 0.22);
    const ribCount = 13;
    for (let index = 0; index < ribCount; index += 1) {
      const wave = Math.sin(this.state.elapsed * 1.8 + index) * 18;
      const t = index / (ribCount - 1);
      if (horizontal) {
        const x = VIEWPORT.x + t * VIEWPORT.width;
        g.beginPath();
        g.moveTo(x - 36, centerY - 96 + wave * 0.35);
        g.lineTo(x + wave, centerY - 70);
        g.lineTo(x + 34, centerY);
        g.lineTo(x - wave, centerY + 70);
        g.lineTo(x - 36, centerY + 96 - wave * 0.35);
        g.strokePath();
      } else {
        const y = VIEWPORT.y + t * VIEWPORT.height;
        g.beginPath();
        g.moveTo(centerX - 96 + wave * 0.35, y - 36);
        g.lineTo(centerX - 70, y + wave);
        g.lineTo(centerX, y + 34);
        g.lineTo(centerX + 70, y - wave);
        g.lineTo(centerX + 96 - wave * 0.35, y - 36);
        g.strokePath();
      }
    }

    g.lineStyle(3, colors.accent, 0.22);
    for (let index = 0; index < 9; index += 1) {
      const offset = Math.sin(this.state.elapsed * 2 + index) * 8;
      if (horizontal) {
        const y = centerY - 68 + index % 3 * 68;
        g.beginPath();
        g.moveTo(VIEWPORT.x + 24, y + offset);
        g.lineTo(VIEWPORT.x + VIEWPORT.width * 0.34, y - offset * 0.6);
        g.lineTo(VIEWPORT.x + VIEWPORT.width * 0.68, y + offset * 0.4);
        g.lineTo(VIEWPORT.x + VIEWPORT.width - 24, y - offset);
        g.strokePath();
      } else {
        const x = centerX - 68 + index % 3 * 68;
        g.beginPath();
        g.moveTo(x + offset, VIEWPORT.y + 24);
        g.lineTo(x - offset * 0.6, VIEWPORT.y + VIEWPORT.height * 0.34);
        g.lineTo(x + offset * 0.4, VIEWPORT.y + VIEWPORT.height * 0.68);
        g.lineTo(x - offset, VIEWPORT.y + VIEWPORT.height - 24);
        g.strokePath();
      }
    }

    g.fillStyle(0x000000, 0.36);
    if (horizontal) {
      g.fillRect(VIEWPORT.x, VIEWPORT.y, VIEWPORT.width, centerY - 122);
      g.fillRect(VIEWPORT.x, centerY + 122, VIEWPORT.width, VIEWPORT.height - (centerY + 122 - VIEWPORT.y));
    } else {
      g.fillRect(VIEWPORT.x, VIEWPORT.y, centerX - 122, VIEWPORT.height);
      g.fillRect(centerX + 122, VIEWPORT.y, VIEWPORT.width - (centerX + 122 - VIEWPORT.x), VIEWPORT.height);
    }

    g.lineStyle(2, colors.accent, 0.32);
    if (horizontal) {
      g.lineBetween(VIEWPORT.x + 28, centerY - 110, VIEWPORT.x + VIEWPORT.width - 28, centerY - 110);
      g.lineBetween(VIEWPORT.x + 28, centerY + 110, VIEWPORT.x + VIEWPORT.width - 28, centerY + 110);
    } else {
      g.lineBetween(centerX - 110, VIEWPORT.y + 28, centerX - 110, VIEWPORT.y + VIEWPORT.height - 28);
      g.lineBetween(centerX + 110, VIEWPORT.y + 28, centerX + 110, VIEWPORT.y + VIEWPORT.height - 28);
    }
  }

  private drawRoomFrame(g: Phaser.GameObjects.Graphics, room: RoomNode): void {
    const colors = this.state.biome.colors;
    g.fillStyle(0x000000, 0.1);
    g.fillRect(VIEWPORT.x, VIEWPORT.y, VIEWPORT.width, 34);
    g.fillRect(VIEWPORT.x, VIEWPORT.y + VIEWPORT.height - 34, VIEWPORT.width, 34);
    g.fillRect(VIEWPORT.x, VIEWPORT.y, 34, VIEWPORT.height);
    g.fillRect(VIEWPORT.x + VIEWPORT.width - 34, VIEWPORT.y, 34, VIEWPORT.height);
    g.lineStyle(4, colors.fog, 0.08);
    g.strokeRoundedRect(VIEWPORT.x + 8, VIEWPORT.y + 8, VIEWPORT.width - 16, VIEWPORT.height - 16, 22);

    if (room.type === 'hazard' || room.type === 'boss') {
      g.lineStyle(2, colors.warning, 0.35);
      for (let index = 0; index < 5; index += 1) {
        const x = VIEWPORT.x + 90 + index * 138;
        g.beginPath();
        g.moveTo(x, VIEWPORT.y + 60);
        g.lineTo(x + Math.sin(this.state.elapsed + index) * 28, VIEWPORT.y + VIEWPORT.height - 58);
        g.strokePath();
      }
    }
  }

  private drawEnvironmentalStory(g: Phaser.GameObjects.Graphics, room: RoomNode): void {
    const colors = this.state.biome.colors;
    g.fillStyle(colors.fog, 0.1);
    g.fillEllipse(VIEWPORT.x + 126, VIEWPORT.y + 86, 210, 34);
    g.fillEllipse(VIEWPORT.x + VIEWPORT.width - 180, VIEWPORT.y + VIEWPORT.height - 126, 260, 46);

    if (this.state.biome.id === 'sunlit-shallows') {
      g.lineStyle(4, 0xf3cf68, 0.16);
      for (let index = 0; index < 7; index += 1) {
        const x = VIEWPORT.x + 120 + index * 230;
        g.beginPath();
        g.moveTo(x, VIEWPORT.y + 38);
        g.lineTo(x - 54, VIEWPORT.y + VIEWPORT.height - 56);
        g.strokePath();
      }
      g.lineStyle(5, 0x7ee8d0, 0.18);
      for (let index = 0; index < 9; index += 1) {
        const x = VIEWPORT.x + 60 + index * 178;
        const y = VIEWPORT.y + VIEWPORT.height - 60 - (index % 3) * 34;
        g.strokeTriangle(x, y + 50, x + 34, y, x + 78, y + 48);
      }
    } else if (this.state.biome.id === 'kelp-graveyards') {
      g.lineStyle(5, 0x6a8f38, 0.34);
      for (let index = 0; index < 18; index += 1) {
        const baseX = VIEWPORT.x + 30 + index * 96;
        const baseY = VIEWPORT.y + VIEWPORT.height + 18;
        g.beginPath();
        g.moveTo(baseX, baseY);
        g.lineTo(baseX + Math.sin(this.state.elapsed + index) * 22, baseY - 142 - (index % 5) * 28);
        g.lineTo(baseX + Math.sin(this.state.elapsed * 0.7 + index) * 14, baseY - 212 - (index % 3) * 34);
        g.strokePath();
      }
      g.lineStyle(4, 0x8a6544, 0.28);
      g.strokeRect(VIEWPORT.x + 96, VIEWPORT.y + VIEWPORT.height - 146, 210, 70);
      g.strokeRect(VIEWPORT.x + VIEWPORT.width - 330, VIEWPORT.y + 102, 230, 86);
    } else if (this.state.biome.id === 'thermal-scar') {
      g.lineStyle(4, 0xff6a2a, 0.32);
      for (let index = 0; index < 11; index += 1) {
        const x = VIEWPORT.x + 72 + index * 158;
        const h = 74 + (index % 4) * 28;
        g.beginPath();
        g.moveTo(x - 24, VIEWPORT.y + VIEWPORT.height - 34);
        g.lineTo(x, VIEWPORT.y + VIEWPORT.height - h);
        g.lineTo(x + 26, VIEWPORT.y + VIEWPORT.height - 34);
        g.strokePath();
        g.fillStyle(0xff9348, 0.08 + Math.sin(this.state.elapsed * 2 + index) * 0.03);
        g.fillEllipse(x, VIEWPORT.y + VIEWPORT.height - h - 26, 74, 92);
      }
    } else if (this.state.biome.id === 'blackwater-abyss') {
      g.fillStyle(0x000000, 0.28);
      g.fillRect(VIEWPORT.x, VIEWPORT.y, VIEWPORT.width, VIEWPORT.height);
      g.fillStyle(0x02070c, 0.82);
      g.fillTriangle(VIEWPORT.x, VIEWPORT.y + VIEWPORT.height, VIEWPORT.x + 250, VIEWPORT.y + 180, VIEWPORT.x + 490, VIEWPORT.y + VIEWPORT.height);
      g.fillTriangle(VIEWPORT.x + VIEWPORT.width, VIEWPORT.y + VIEWPORT.height, VIEWPORT.x + VIEWPORT.width - 310, VIEWPORT.y + 130, VIEWPORT.x + VIEWPORT.width - 570, VIEWPORT.y + VIEWPORT.height);
      g.lineStyle(3, 0x45d6ff, 0.16);
      for (let index = 0; index < 6; index += 1) {
        const x = VIEWPORT.x + 210 + index * 260;
        g.beginPath();
        g.moveTo(x, VIEWPORT.y + 62);
        g.lineTo(x + Math.sin(this.state.elapsed + index) * 38, VIEWPORT.y + VIEWPORT.height - 84);
        g.strokePath();
        g.fillCircle(x + 12, VIEWPORT.y + 112 + (index % 3) * 82, 5);
      }
    } else if (this.state.biome.id === 'coral-catacombs') {
      g.lineStyle(6, colors.accent, 0.22);
      for (let index = 0; index < 10; index += 1) {
        const x = VIEWPORT.x + 54 + index * 170;
        const y = VIEWPORT.y + VIEWPORT.height - 64 - (index % 4) * 44;
        g.beginPath();
        g.moveTo(x, y + 60);
        g.lineTo(x + 22, y);
        g.lineTo(x + 58, y + 34);
        g.moveTo(x + 22, y + 8);
        g.lineTo(x - 24, y + 26);
        g.moveTo(x + 30, y + 22);
        g.lineTo(x + 12, y - 30);
        g.strokePath();
      }
    } else if (this.state.biome.id === 'frozen-deep') {
      g.lineStyle(2, 0xd8f7ff, 0.24);
      for (let index = 0; index < 14; index += 1) {
        const x = VIEWPORT.x + 40 + index * 126;
        const top = VIEWPORT.y + 42 + (index % 4) * 16;
        g.strokeTriangle(x, VIEWPORT.y + VIEWPORT.height - 24, x + 34, top, x + 72, VIEWPORT.y + VIEWPORT.height - 24);
        g.lineBetween(x + 34, top, x + 46, VIEWPORT.y + VIEWPORT.height - 82);
      }
    } else if (this.state.biome.id === 'flesh-reef') {
      g.fillStyle(0xff658d, 0.1 + Math.sin(this.state.elapsed * 2) * 0.035);
      for (let index = 0; index < 7; index += 1) {
        const x = VIEWPORT.x + 90 + index * 240;
        const y = VIEWPORT.y + VIEWPORT.height - 86 - (index % 3) * 190;
        g.fillEllipse(x, y, 190, 54);
        g.lineStyle(4, 0xb5ff68, 0.14);
        g.lineBetween(x - 74, y, x + 84, y + Math.sin(this.state.elapsed + index) * 36);
      }
    } else if (this.state.biome.id === 'pressure-veil') {
      g.lineStyle(3, 0xb889ff, 0.2);
      for (let index = 0; index < 9; index += 1) {
        const x = VIEWPORT.x + 120 + index * 180;
        const y = VIEWPORT.y + 100 + (index % 4) * 150;
        g.strokeEllipse(x, y, 120 + Math.sin(this.state.elapsed + index) * 14, 44);
        g.lineBetween(x - 72, y - 38, x + 72, y + 38);
      }
    } else if (this.state.biome.id === 'hollow-trench') {
      g.fillStyle(0x000000, 0.36);
      g.fillRect(VIEWPORT.x, VIEWPORT.y, VIEWPORT.width, VIEWPORT.height);
      g.lineStyle(4, 0xff2d35, 0.18);
      for (let index = 0; index < 8; index += 1) {
        const x = VIEWPORT.x + 96 + index * 210;
        const y = VIEWPORT.y + 110 + (index % 3) * 210;
        g.strokeTriangle(x, y + 110, x + 36, y, x + 84, y + 118);
        g.strokeCircle(x + 44, y + 64, 18 + Math.sin(this.state.elapsed * 1.6 + index) * 4);
      }
      g.lineStyle(3, 0xf7f7ff, 0.11);
      g.strokeCircle(VIEWPORT.x + VIEWPORT.width * 0.72, VIEWPORT.y + VIEWPORT.height * 0.42, 134 + Math.sin(this.state.elapsed) * 12);
    }

    if (room.type === 'machine' || this.state.biome.id === 'machine-grave') {
      g.lineStyle(5, 0x6d6a5b, 0.32);
      g.strokeRect(VIEWPORT.x + 72, VIEWPORT.y + 70, 180, 88);
      g.strokeCircle(VIEWPORT.x + 162, VIEWPORT.y + 114, 32);
      g.lineStyle(7, 0x2a3531, 0.45);
      g.beginPath();
      g.moveTo(VIEWPORT.x + VIEWPORT.width - 190, VIEWPORT.y + 70);
      g.lineTo(VIEWPORT.x + VIEWPORT.width - 82, VIEWPORT.y + 160);
      g.lineTo(VIEWPORT.x + VIEWPORT.width - 170, VIEWPORT.y + 250);
      g.strokePath();
      g.lineStyle(3, 0x9cff5d, 0.16);
      for (let index = 0; index < 6; index += 1) {
        const x = VIEWPORT.x + 320 + index * 210;
        g.strokeRect(x, VIEWPORT.y + VIEWPORT.height - 132 - (index % 2) * 80, 96, 60);
        g.lineBetween(x, VIEWPORT.y + 96, x + 78, VIEWPORT.y + VIEWPORT.height - 74);
      }
    }

    if (room.type === 'lore' || room.type === 'event') {
      g.lineStyle(2, colors.accent, 0.28);
      g.strokeCircle(VIEWPORT.x + VIEWPORT.width / 2, VIEWPORT.y + VIEWPORT.height / 2, 60 + Math.sin(this.state.elapsed) * 5);
      g.fillStyle(0xffffff, 0.12);
      g.fillCircle(VIEWPORT.x + VIEWPORT.width / 2, VIEWPORT.y + VIEWPORT.height / 2, 9);
    }
  }

  private drawExits(g: Phaser.GameObjects.Graphics, room: RoomNode): void {
    const locked = this.state.enemies.length > 0 || !room.cleared;
    for (const exitId of room.exits) {
      const target = this.state.rooms.find((candidate) => candidate.id === exitId);
      if (!target || !isExitAvailableForTraversal(this.state, room, target)) {
        continue;
      }
      this.drawCorridorMouth(g, room, target, locked);
    }
  }

  private drawCorridorMouth(g: Phaser.GameObjects.Graphics, room: RoomNode, target: RoomNode, locked: boolean): void {
    const anchor = worldToScreen(exitAnchor(room, target));
    const dx = Math.sign(target.x - room.x);
    const dy = Math.sign(target.y - room.y);
    const color = target.hidden ? 0xb889ff : 0x8df5ff;
    const core = target.hidden ? 0x71f7ff : 0xb9f6d6;
    const pulse = Math.sin(this.state.elapsed * 3) * 0.5 + 0.5;
    const alpha = locked ? 0.12 : target.hidden ? 0.44 : 0.56;
    if (dx !== 0) {
      const edgeX = dx > 0 ? VIEWPORT.x + VIEWPORT.width - 14 : VIEWPORT.x + 14;
      g.fillStyle(0x01070c, locked ? 0.36 : 0.76);
      g.fillEllipse(edgeX, anchor.y, 170, 220);
      g.fillStyle(0x0b2630, locked ? 0.08 : 0.22 + pulse * 0.06);
      g.fillEllipse(edgeX + dx * 24, anchor.y, 128, 164);
      g.lineStyle(5, color, alpha);
      g.strokeEllipse(edgeX + dx * 18, anchor.y, 138, 178);
      for (let index = 0; index < 6; index += 1) {
        const lane = -62 + index * 25;
        const phase = (this.state.elapsed * 56 + index * 31) % 128;
        const startX = edgeX - dx * (76 - phase * 0.55);
        const endX = edgeX + dx * (16 + phase * 0.72);
        const wave = Math.sin(this.state.elapsed * 4 + index) * 10;
        g.lineStyle(index % 2 === 0 ? 3 : 2, index % 2 === 0 ? core : color, locked ? 0.08 : 0.18 + pulse * 0.16);
        g.beginPath();
        g.moveTo(startX, anchor.y + lane);
        g.lineTo(edgeX - dx * 22, anchor.y + lane * 0.64 + wave);
        g.lineTo(endX, anchor.y + lane * 0.36 - wave * 0.4);
        g.strokePath();
        if (!locked) {
          g.fillStyle(core, 0.24 + pulse * 0.18);
          g.fillCircle(edgeX - dx * (58 - phase * 0.9), anchor.y + lane * 0.52 + wave * 0.25, 3);
        }
      }
    } else {
      const edgeY = dy > 0 ? VIEWPORT.y + VIEWPORT.height - 14 : VIEWPORT.y + 14;
      g.fillStyle(0x01070c, locked ? 0.36 : 0.76);
      g.fillEllipse(anchor.x, edgeY, 220, 170);
      g.fillStyle(0x0b2630, locked ? 0.08 : 0.22 + pulse * 0.06);
      g.fillEllipse(anchor.x, edgeY + dy * 24, 164, 128);
      g.lineStyle(5, color, alpha);
      g.strokeEllipse(anchor.x, edgeY + dy * 18, 178, 138);
      for (let index = 0; index < 6; index += 1) {
        const lane = -62 + index * 25;
        const phase = (this.state.elapsed * 56 + index * 31) % 128;
        const startY = edgeY - dy * (76 - phase * 0.55);
        const endY = edgeY + dy * (16 + phase * 0.72);
        const wave = Math.sin(this.state.elapsed * 4 + index) * 10;
        g.lineStyle(index % 2 === 0 ? 3 : 2, index % 2 === 0 ? core : color, locked ? 0.08 : 0.18 + pulse * 0.16);
        g.beginPath();
        g.moveTo(anchor.x + lane, startY);
        g.lineTo(anchor.x + lane * 0.64 + wave, edgeY - dy * 22);
        g.lineTo(anchor.x + lane * 0.36 - wave * 0.4, endY);
        g.strokePath();
        if (!locked) {
          g.fillStyle(core, 0.24 + pulse * 0.18);
          g.fillCircle(anchor.x + lane * 0.52 + wave * 0.25, edgeY - dy * (58 - phase * 0.9), 3);
        }
      }
    }

    if (locked) {
      g.lineStyle(3, 0xff4d55, 0.24);
      g.lineBetween(anchor.x - 30, anchor.y - 30, anchor.x + 30, anchor.y + 30);
      g.lineBetween(anchor.x + 30, anchor.y - 30, anchor.x - 30, anchor.y + 30);
    }
  }

  private drawPortal(g: Phaser.GameObjects.Graphics): void {
    if (!this.state.portalOpen) {
      return;
    }
    const portal = worldToScreen(this.state.portalPosition);
    const pulse = Math.sin(this.state.elapsed * 3.2) * 0.5 + 0.5;
    const color = this.state.biome.colors.accent;
    const warn = this.state.biome.colors.warning;
    g.fillStyle(0x010306, 0.62);
    g.fillEllipse(portal.x, portal.y + 18, 132, 74);
    g.lineStyle(5, color, 0.34 + pulse * 0.18);
    g.strokeEllipse(portal.x, portal.y + 10, 116 + pulse * 12, 58 + pulse * 8);
    g.lineStyle(2, 0xd8f7ff, 0.22);
    g.strokeEllipse(portal.x, portal.y + 10, 82, 36);
    g.fillStyle(color, 0.14 + pulse * 0.1);
    g.fillEllipse(portal.x, portal.y + 10, 92, 44);
    g.lineStyle(3, warn, 0.42);
    g.beginPath();
    g.moveTo(portal.x - 44, portal.y - 26);
    g.lineTo(portal.x - 18, portal.y - 64 - pulse * 10);
    g.lineTo(portal.x + 18, portal.y - 64 - pulse * 10);
    g.lineTo(portal.x + 44, portal.y - 26);
    g.strokePath();
    g.fillStyle(0xf7fbff, 0.82);
    g.fillCircle(portal.x, portal.y - 48 - pulse * 8, 5);
    for (let index = 0; index < 7; index += 1) {
      const lane = -42 + index * 14;
      const y = portal.y + 20 + Math.sin(this.state.elapsed * 4 + index) * 5;
      g.lineStyle(2, index % 2 ? color : 0xd8f7ff, 0.16 + pulse * 0.1);
      g.lineBetween(portal.x + lane, y - 18, portal.x + lane * 0.4, y + 16);
    }
  }

  private drawFieldEffects(g: Phaser.GameObjects.Graphics): void {
    for (const effect of this.state.fieldEffects) {
      const p = worldToScreen(effect.position);
      const color = fieldEffectColor(effect);
      const alpha = Math.max(0.08, Math.min(0.36, effect.ttl / 8));
      g.fillStyle(color, alpha * 0.36);
      g.fillCircle(p.x, p.y, effect.radius);
      g.lineStyle(2, color, alpha);
      g.strokeCircle(p.x, p.y, effect.radius + Math.sin(this.state.elapsed * 4) * 4);
      if (effect.kind === 'coral' || effect.kind === 'machine-plate') {
        g.lineStyle(3, color, alpha * 0.8);
        g.strokeRoundedRect(p.x - effect.radius * 0.55, p.y - effect.radius * 0.35, effect.radius * 1.1, effect.radius * 0.7, 8);
      }
    }
  }

  private drawHazards(g: Phaser.GameObjects.Graphics): void {
    for (const hazard of this.state.hazards ?? []) {
      const p = worldToScreen(hazard.position);
      const active = hazardVisualActive(hazard);
      const pulse = Math.max(0, Math.sin(hazard.phase) * 0.5 + 0.5);
      const color = hazardColor(hazard);
      const alpha = active ? 0.2 + pulse * 0.16 : 0.08;
      const radius = hazard.radius * (active ? 0.96 + pulse * 0.08 : 0.9);
      g.fillStyle(color, alpha * 0.5);
      g.fillCircle(p.x, p.y, radius);
      g.lineStyle(active ? 3 : 2, color, active ? 0.5 + pulse * 0.24 : 0.24);

      if (hazard.kind === 'light-beam') {
        g.fillStyle(0xf3cf68, active ? 0.09 + pulse * 0.05 : 0.04);
        g.fillTriangle(p.x - radius * 0.36, p.y + radius * 0.78, p.x, p.y - radius * 0.92, p.x + radius * 0.36, p.y + radius * 0.78);
        g.lineStyle(2, color, 0.28 + pulse * 0.2);
        g.lineBetween(p.x, p.y - radius * 0.88, p.x, p.y + radius * 0.7);
        g.strokeCircle(p.x, p.y, radius * 0.42);
      } else if (hazard.kind === 'sonar-fog' || hazard.kind === 'ash-storm' || hazard.kind === 'darkness-zone' || hazard.kind === 'corruption-storm' || hazard.kind === 'echo-distortion' || hazard.kind === 'echo-maze' || hazard.kind === 'spore-cloud' || hazard.kind === 'spore-burst') {
        g.strokeCircle(p.x, p.y, radius);
        for (let ring = 0; ring < 4; ring += 1) {
          const ringRadius = radius * (0.28 + ring * 0.18) + Math.sin(this.state.elapsed * 2.4 + ring) * 5;
          g.lineStyle(2, color, (active ? 0.2 : 0.1) * (1 - ring * 0.14));
          g.strokeEllipse(p.x + Math.sin(ring) * 6, p.y + Math.cos(ring) * 5, ringRadius * 1.35, ringRadius * 0.62);
        }
      } else if (hazard.kind === 'power-grid') {
        g.strokeRoundedRect(p.x - radius * 0.74, p.y - radius * 0.42, radius * 1.48, radius * 0.84, 6);
        for (let index = -2; index <= 2; index += 1) {
          g.lineStyle(2, color, active ? 0.36 + pulse * 0.2 : 0.16);
          g.lineBetween(p.x - radius * 0.68, p.y + index * radius * 0.15, p.x + radius * 0.68, p.y - index * radius * 0.15);
        }
        g.fillStyle(0xf7fbff, active ? 0.7 : 0.26);
        g.fillCircle(p.x + Math.sin(this.state.elapsed * 9) * radius * 0.36, p.y, 4 + pulse * 3);
      } else if (hazard.kind === 'abyssal-eye') {
        g.fillStyle(0x010204, 0.72);
        g.fillEllipse(p.x, p.y, radius * 1.25, radius * 0.58);
        g.lineStyle(3, color, active ? 0.62 + pulse * 0.22 : 0.28);
        g.strokeEllipse(p.x, p.y, radius * 1.25, radius * 0.58);
        g.fillStyle(color, active ? 0.8 : 0.34);
        g.fillCircle(p.x, p.y, radius * 0.12 + pulse * 3);
        g.lineStyle(2, color, 0.22);
        g.lineBetween(p.x - radius * 0.5, p.y - radius * 0.18, p.x + radius * 0.46, p.y + radius * 0.16);
      } else if (hazard.kind === 'void-rift' || hazard.kind === 'space-tear' || hazard.kind === 'gravity-distortion') {
        g.lineStyle(4, color, active ? 0.56 + pulse * 0.22 : 0.22);
        g.beginPath();
        g.moveTo(p.x - radius * 0.16, p.y - radius * 0.72);
        g.lineTo(p.x + Math.sin(this.state.elapsed * 3) * radius * 0.2, p.y - radius * 0.28);
        g.lineTo(p.x - Math.cos(this.state.elapsed * 2) * radius * 0.16, p.y + radius * 0.18);
        g.lineTo(p.x + radius * 0.18, p.y + radius * 0.72);
        g.strokePath();
        g.strokeEllipse(p.x, p.y, radius * 0.9, radius * 0.36);
      } else if (hazard.kind === 'turbine' || hazard.kind === 'pressure-implosion' || hazard.kind === 'ice-collapse') {
        g.strokeRect(p.x - radius * 0.72, p.y - radius * 0.32, radius * 1.44, radius * 0.64);
        g.lineStyle(2, 0xf7fbff, active ? 0.28 : 0.12);
        g.lineBetween(p.x - radius * 0.72, p.y, p.x + radius * 0.72, p.y);
      } else if (hazard.kind === 'conveyor' || hazard.kind === 'strong-current' || hazard.kind === 'dead-current') {
        g.strokeRoundedRect(p.x - radius * 0.85, p.y - radius * 0.38, radius * 1.7, radius * 0.76, 10);
        const direction = hazard.direction ?? { x: 1, y: 0 };
        for (let index = -2; index <= 2; index += 1) {
          const offset = index * 28 + this.state.elapsed * 26 % 28;
          g.lineBetween(
            p.x - direction.y * 18 + direction.x * offset,
            p.y + direction.x * 18 + direction.y * offset,
            p.x + direction.x * (offset + 18),
            p.y + direction.y * (offset + 18),
          );
        }
      } else if (hazard.kind.includes('mine')) {
        g.strokeCircle(p.x, p.y, radius);
        g.fillStyle(color, active ? 0.84 : 0.28);
        g.fillCircle(p.x, p.y, 9 + pulse * 3);
        g.lineStyle(2, 0xf7fbff, active ? 0.38 : 0.16);
        for (let index = 0; index < 6; index += 1) {
          const angle = index / 6 * Math.PI * 2;
          g.lineBetween(p.x + Math.cos(angle) * 15, p.y + Math.sin(angle) * 15, p.x + Math.cos(angle) * 25, p.y + Math.sin(angle) * 25);
        }
      } else if (hazard.kind === 'magma-vent' || hazard.kind === 'steam-jet' || hazard.kind === 'pressure-crack') {
        g.strokeCircle(p.x, p.y, radius);
        g.lineStyle(3, color, active ? 0.5 : 0.18);
        for (let index = 0; index < 5; index += 1) {
          const x = p.x - 34 + index * 17;
          g.beginPath();
          g.moveTo(x, p.y + radius * 0.42);
          g.lineTo(x + Math.sin(this.state.elapsed * 3 + index) * 12, p.y - radius * 0.34);
          g.strokePath();
        }
      } else if (hazard.kind === 'coral-spikes' || hazard.kind === 'shifting-coral' || hazard.kind === 'reef-tunnel' || hazard.kind === 'kelp-wall' || hazard.kind === 'living-wall') {
        for (let index = 0; index < 7; index += 1) {
          const angle = index / 7 * Math.PI * 2 + this.state.elapsed * 0.2;
          g.lineBetween(p.x, p.y, p.x + Math.cos(angle) * radius * 0.82, p.y + Math.sin(angle) * radius * 0.52);
        }
      } else {
        g.strokeCircle(p.x, p.y, radius);
      }
    }
  }

  private drawProjectiles(g: Phaser.GameObjects.Graphics): void {
    for (const projectile of this.state.projectiles) {
      const p = worldToScreen(projectile.position);
      g.fillStyle(projectile.owner === 'player' ? 0x8df5ff : this.state.biome.colors.warning, 0.92);
      g.fillCircle(p.x, p.y, projectile.radius);
      g.lineStyle(1, projectile.owner === 'player' ? 0xc7f6ff : 0xffc07c, 0.35);
      g.strokeCircle(p.x, p.y, projectile.radius + 5);
    }
  }

  private drawEnemies(g: Phaser.GameObjects.Graphics): void {
    const stats = derivePlayerStats(this.state);
    for (const enemy of this.state.enemies) {
      const visible = !enemy.hidden || this.state.sonarRevealed > 0 || distance(enemy.position, this.state.player.position) < stats.visibilityRadius * 0.72;
      const p = worldToScreen(enemy.position);
      if (!visible) {
        g.lineStyle(2, this.state.biome.colors.accent, 0.16);
        g.strokeCircle(p.x, p.y, enemy.boss ? 34 : 14);
        continue;
      }
      this.drawEnemyTelegraph(g, enemy, p);
      this.drawEnemySilhouette(g, enemy, p);
      const width = enemy.boss ? 118 : enemy.elite ? 62 : 44;
      const health = Math.max(0, enemy.hull / enemy.maxHull);
      g.fillStyle(0x07090b, 0.8);
      g.fillRect(p.x - width / 2, p.y - (enemy.boss ? 66 : 34), width, 4);
      g.fillStyle(enemyGlowColor(this.state, enemy), 0.88);
      g.fillRect(p.x - width / 2, p.y - (enemy.boss ? 66 : 34), width * health, 4);
    }
  }

  private drawEnemyTelegraph(g: Phaser.GameObjects.Graphics, enemy: EnemyInstance, p: Vector2): void {
    const dangerous = enemy.boss || enemy.elite || enemy.definition.behavior === 'ranged' || enemy.definition.behavior === 'warden';
    if (!dangerous || enemy.attackCooldown > 0.55) {
      return;
    }
    const player = worldToScreen(this.state.player.position);
    const charge = Phaser.Math.Clamp(1 - enemy.attackCooldown / 0.55, 0, 1);
    const pulse = Math.sin(this.state.elapsed * 18) * 0.5 + 0.5;
    const color = enemy.boss ? 0xff4d55 : 0xf3cf68;
    g.lineStyle(enemy.boss ? 5 : 3, color, 0.18 + charge * 0.34);
    g.lineBetween(p.x, p.y, player.x, player.y);
    g.lineStyle(2, color, 0.38 + pulse * 0.24);
    g.strokeCircle(p.x, p.y, (enemy.boss ? 72 : 34) + charge * 18);
  }

  private drawEnemySilhouette(g: Phaser.GameObjects.Graphics, enemy: EnemyInstance, p: Vector2): void {
    const scale = enemy.boss ? 3.55 : enemy.elite ? 1.78 : 1.36;
    const facing = Math.atan2(
      enemy.velocity.y || this.state.player.position.y - enemy.position.y,
      enemy.velocity.x || this.state.player.position.x - enemy.position.x,
    );
    const glow = enemyGlowColor(this.state, enemy);
    const fill = enemyFillColor(this.state, enemy);
    const pulse = Math.sin(this.state.elapsed * (enemy.boss ? 2.4 : 5.2) + enemy.phase) * 0.5 + 0.5;
    const abyssCorrupt = this.state.biome.id === 'hollow-trench' || currentRoom(this.state).type === 'corruption';
    g.lineStyle(enemy.elite || enemy.boss ? 4 : 3, glow, enemy.boss ? 0.82 : 0.58);
    g.fillStyle(fill, 0.94);
    g.save();
    g.translateCanvas(p.x, p.y);
    g.rotateCanvas(facing);

    if (enemy.boss) {
      const mutant = 1 + enemy.phase * 0.12;
      g.fillStyle(fill, 0.96);
      g.beginPath();
      g.moveTo(58 * scale * mutant, 0);
      g.lineTo(34 * scale, -20 * scale);
      g.lineTo(4 * scale, -27 * scale);
      g.lineTo(-34 * scale, -22 * scale);
      g.lineTo(-60 * scale, -7 * scale);
      g.lineTo(-70 * scale, 0);
      g.lineTo(-60 * scale, 7 * scale);
      g.lineTo(-34 * scale, 22 * scale);
      g.lineTo(4 * scale, 27 * scale);
      g.lineTo(34 * scale, 20 * scale);
      g.closePath();
      g.fillPath();
      g.strokePath();

      g.lineStyle(3, abyssCorrupt ? 0xff2d35 : glow, 0.66 + pulse * 0.18);
      for (let index = 0; index < 6; index += 1) {
        const ribX = (-38 + index * 17) * scale;
        const height = (18 + (index % 2) * 8 + pulse * 5) * scale;
        g.lineBetween(ribX, -height, ribX + 10 * scale, height);
      }
      for (let index = 0; index < 5; index += 1) {
        const rootX = (-42 + index * 23) * scale;
        const wave = Math.sin(this.state.elapsed * 3 + index) * 8 * scale;
        g.beginPath();
        g.moveTo(rootX, -18 * scale);
        g.lineTo(rootX - 18 * scale, (-43 - index * 3) * scale + wave);
        g.moveTo(rootX, 18 * scale);
        g.lineTo(rootX - 18 * scale, (43 + index * 3) * scale - wave);
        g.strokePath();
      }
      g.fillStyle(abyssCorrupt ? 0xff2d35 : glow, 0.82);
      g.fillCircle(38 * scale, -7 * scale, 5.5 * scale);
      g.fillCircle(42 * scale, 7 * scale, 4.5 * scale);
      g.fillStyle(0x010204, 0.92);
      g.fillTriangle(59 * scale, 0, 32 * scale, -10 * scale, 31 * scale, 10 * scale);
      if (abyssCorrupt) {
        g.lineStyle(2, 0x000000, 0.82);
        g.strokeEllipse(0, 0, (132 + pulse * 18) * scale, (48 + pulse * 10) * scale);
        g.lineStyle(2, 0xff2d35, 0.45 + pulse * 0.22);
        g.lineBetween(-64 * scale, -29 * scale, 54 * scale, 24 * scale);
        g.lineBetween(-52 * scale, 31 * scale, 62 * scale, -18 * scale);
      }
      g.restore();
      return;
    }

    if (enemy.definition.role === 'swarm') {
      for (let index = 0; index < 6; index += 1) {
        const angle = this.state.elapsed * 9 + index * 1.37;
        const x = Math.cos(angle) * (10 + index % 3 * 4) * scale;
        const y = Math.sin(angle * 1.3) * (7 + index % 2 * 5) * scale;
        g.beginPath();
        g.moveTo(x + 14 * scale, y + Math.sin(angle) * 2 * scale);
        g.lineTo(x - 7 * scale, y - 8 * scale);
        g.lineTo(x - 3 * scale, y - 1 * scale);
        g.lineTo(x - 12 * scale, y + 7 * scale);
        g.closePath();
        g.fillPath();
        g.strokePath();
      }
      g.lineStyle(1, glow, 0.36 + pulse * 0.22);
      g.strokeEllipse(0, 0, 46 * scale, 28 * scale);
      g.restore();
      return;
    }

    if (enemy.definition.role === 'machine') {
      g.fillStyle(0x2e302b, 0.96);
      g.beginPath();
      g.moveTo(25 * scale, -4 * scale);
      g.lineTo(10 * scale, -18 * scale);
      g.lineTo(-24 * scale, -12 * scale);
      g.lineTo(-34 * scale, 7 * scale);
      g.lineTo(-10 * scale, 17 * scale);
      g.lineTo(20 * scale, 12 * scale);
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.fillStyle(0x7e5339, 0.82);
      g.fillCircle(-18 * scale, -8 * scale, 7 * scale);
      g.fillRect(-7 * scale, 8 * scale, 20 * scale, 5 * scale);
      g.lineStyle(2, 0xff9348, 0.42);
      g.lineBetween(-30 * scale, 8 * scale, -47 * scale, 22 * scale);
      g.lineBetween(7 * scale, -17 * scale, 18 * scale, -32 * scale);
      g.lineStyle(2, glow, 0.7);
      g.strokeCircle(12 * scale, -2 * scale, 6 * scale);
      g.fillStyle(glow, 0.72);
      g.fillCircle(13 * scale, -2 * scale, 2.8 * scale);
      g.restore();
      return;
    }

    if (enemy.definition.role === 'tank') {
      g.beginPath();
      g.moveTo(30 * scale, 0);
      g.lineTo(16 * scale, -20 * scale);
      g.lineTo(-22 * scale, -17 * scale);
      g.lineTo(-34 * scale, -4 * scale);
      g.lineTo(-34 * scale, 4 * scale);
      g.lineTo(-22 * scale, 17 * scale);
      g.lineTo(16 * scale, 20 * scale);
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.lineStyle(3, glow, 0.48);
      g.lineBetween(20 * scale, -14 * scale, 34 * scale, -27 * scale);
      g.lineBetween(20 * scale, 14 * scale, 34 * scale, 27 * scale);
      g.lineStyle(2, 0x080c0d, 0.68);
      for (let index = 0; index < 4; index += 1) {
        const x = (-18 + index * 10) * scale;
        g.lineBetween(x, -15 * scale, x + 6 * scale, 15 * scale);
      }
      g.fillStyle(glow, 0.7);
      g.fillCircle(16 * scale, -3 * scale, 4 * scale);
      g.restore();
      return;
    }

    if (enemy.definition.role === 'parasite' || enemy.definition.role === 'drainer') {
      g.fillEllipse(0, 0, 37 * scale, 18 * scale);
      g.fillStyle(0xff658d, this.state.biome.id === 'flesh-reef' ? 0.56 : 0.28);
      g.fillCircle(3 * scale, 1 * scale, 7 * scale);
      g.lineStyle(2, glow, 0.54);
      for (let index = 0; index < 7; index += 1) {
        const angle = index / 7 * Math.PI * 2 + this.state.elapsed * 1.8;
        const reach = (20 + index % 3 * 7) * scale;
        g.beginPath();
        g.moveTo(-5 * scale, 0);
        g.lineTo(Math.cos(angle) * reach, Math.sin(angle) * (reach * 0.72));
        g.strokePath();
      }
      g.fillStyle(glow, 0.8);
      g.fillCircle(15 * scale, -3 * scale, 3.2 * scale);
      g.restore();
      return;
    }

    if (enemy.definition.role === 'controller') {
      g.beginPath();
      g.moveTo(25 * scale, 0);
      g.lineTo(5 * scale, -20 * scale);
      g.lineTo(-30 * scale, -10 * scale);
      g.lineTo(-38 * scale, 0);
      g.lineTo(-30 * scale, 10 * scale);
      g.lineTo(5 * scale, 20 * scale);
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.lineStyle(2, glow, 0.42);
      for (let index = 0; index < 5; index += 1) {
        const offset = -15 * scale + index * 7.5 * scale;
        g.beginPath();
        g.moveTo(-8 * scale, offset);
        g.lineTo(-35 * scale - Math.sin(this.state.elapsed * 3 + index) * 9 * scale, offset + 13 * scale);
        g.strokePath();
      }
      g.strokeCircle(5 * scale, 0, (11 + pulse * 4) * scale);
      g.fillStyle(glow, 0.76);
      g.fillCircle(14 * scale, -2 * scale, 3.8 * scale);
      g.restore();
      return;
    }

    if (enemy.definition.role === 'ambusher' || enemy.definition.role === 'hunter' || enemy.definition.role === 'distorter') {
      if (enemy.definition.id === 'coral-mimic') {
        g.beginPath();
        g.moveTo(24 * scale, 0);
        g.lineTo(8 * scale, -18 * scale);
        g.lineTo(-8 * scale, -10 * scale);
        g.lineTo(-20 * scale, -20 * scale);
        g.lineTo(-15 * scale, -2 * scale);
        g.lineTo(-30 * scale, 7 * scale);
        g.lineTo(-7 * scale, 11 * scale);
        g.lineTo(8 * scale, 17 * scale);
        g.closePath();
        g.fillPath();
        g.strokePath();
        g.fillCircle(10 * scale, -2 * scale, 3.8 * scale);
        g.restore();
        return;
      }
      if (enemy.definition.role === 'ambusher') {
        g.beginPath();
        g.moveTo(48 * scale, 0);
        g.lineTo(24 * scale, -13 * scale);
        g.lineTo(-22 * scale, -11 * scale);
        g.lineTo(-48 * scale, -4 * scale);
        g.lineTo(-52 * scale, 4 * scale);
        g.lineTo(-22 * scale, 11 * scale);
        g.lineTo(24 * scale, 13 * scale);
        g.closePath();
        g.fillPath();
        g.strokePath();
        g.lineStyle(2, glow, 0.6);
        g.beginPath();
        g.moveTo(9 * scale, -8 * scale);
        g.lineTo(29 * scale, -25 * scale);
        g.moveTo(9 * scale, 8 * scale);
        g.lineTo(29 * scale, 25 * scale);
        g.moveTo(-30 * scale, 0);
        g.lineTo(-50 * scale, -18 * scale);
        g.moveTo(-30 * scale, 0);
        g.lineTo(-50 * scale, 18 * scale);
        g.strokePath();
        g.fillStyle(0x010204, 0.9);
        g.fillTriangle(48 * scale, 0, 27 * scale, -8 * scale, 27 * scale, 8 * scale);
        g.fillStyle(glow, 0.82);
        g.fillCircle(31 * scale, -27 * scale, 2.8 * scale);
        g.fillCircle(31 * scale, 27 * scale, 2.8 * scale);
        g.restore();
        return;
      }
      if (enemy.definition.role === 'hunter') {
        g.fillEllipse(0, 0, 70 * scale, 13 * scale);
        g.strokeEllipse(0, 0, 70 * scale, 13 * scale);
        g.fillTriangle(38 * scale, 0, 18 * scale, -13 * scale, 20 * scale, 13 * scale);
        g.lineStyle(2, glow, 0.48);
        g.beginPath();
        g.moveTo(-32 * scale, 0);
        g.lineTo(-55 * scale, -17 * scale);
        g.moveTo(-32 * scale, 0);
        g.lineTo(-55 * scale, 17 * scale);
        g.moveTo(-4 * scale, -7 * scale);
        g.lineTo(9 * scale, -22 * scale);
        g.moveTo(-4 * scale, 7 * scale);
        g.lineTo(9 * scale, 22 * scale);
        g.strokePath();
        g.fillStyle(glow, 0.8);
        g.fillCircle(25 * scale, -3 * scale, 3.8 * scale);
        g.restore();
        return;
      }
      g.fillStyle(abyssCorrupt ? 0x120206 : fill, 0.68 + pulse * 0.16);
      g.beginPath();
      g.moveTo(29 * scale, 0);
      g.lineTo(8 * scale, -18 * scale);
      g.lineTo(-22 * scale, -13 * scale);
      g.lineTo(-33 * scale, -2 * scale);
      g.lineTo(-19 * scale, 12 * scale);
      g.lineTo(5 * scale, 18 * scale);
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.lineStyle(2, abyssCorrupt ? 0xff2d35 : glow, 0.48 + pulse * 0.28);
      g.strokeEllipse(8 * scale + Math.sin(this.state.elapsed * 4) * 7 * scale, 0, 48 * scale, 28 * scale);
      g.lineBetween(-27 * scale, -15 * scale, 24 * scale, 14 * scale);
      g.lineBetween(-24 * scale, 16 * scale, 28 * scale, -10 * scale);
      g.fillStyle(abyssCorrupt ? 0xff2d35 : glow, 0.8);
      g.fillCircle(16 * scale, -3 * scale, 3.6 * scale);
      g.restore();
      return;
    }
    g.fillTriangle(26 * scale, 0, -15 * scale, -13 * scale, -12 * scale, 13 * scale);
    g.strokeTriangle(26 * scale, 0, -15 * scale, -13 * scale, -12 * scale, 13 * scale);
    g.fillCircle(14 * scale, -2 * scale, 3.5 * scale);
    g.restore();
  }

  private drawSubmarine(g: Phaser.GameObjects.Graphics, visibilityRadius: number): void {
    const player = this.state.player;
    const p = worldToScreen(player.position);
    const rotation = player.rotation;
    const color = relicHullColor(this.state);

    g.fillStyle(0x000000, 0.44);
    g.fillCircle(p.x, p.y, visibilityRadius);
    g.lineStyle(1, this.state.biome.colors.accent, 0.12);
    g.strokeCircle(p.x, p.y, visibilityRadius);

    g.save();
    g.translateCanvas(p.x, p.y);
    g.rotateCanvas(rotation);
    g.fillStyle(0x10181b, 0.95);
    g.fillEllipse(-21, -25, 46, 11);
    g.fillEllipse(-21, 25, 46, 11);
    g.fillStyle(0x2b3435, 0.94);
    g.fillTriangle(-44, -17, -67, -33, -55, -6);
    g.fillTriangle(-44, 17, -67, 33, -55, 6);
    g.fillStyle(color, 0.98);
    g.beginPath();
    g.moveTo(54, 0);
    g.lineTo(36, -16);
    g.lineTo(12, -23);
    g.lineTo(-34, -22);
    g.lineTo(-60, -12);
    g.lineTo(-66, 0);
    g.lineTo(-60, 12);
    g.lineTo(-34, 22);
    g.lineTo(12, 23);
    g.lineTo(36, 16);
    g.closePath();
    g.fillPath();
    g.lineStyle(4, 0x11191c, 0.98);
    g.strokePath();

    g.fillStyle(0x1e292c, 0.96);
    g.fillRoundedRect(-35, -27, 42, 7, 2);
    g.fillRoundedRect(-35, 20, 42, 7, 2);
    g.fillRoundedRect(-24, -31, 18, 62, 4);
    g.fillStyle(0x8a5a33, 0.58);
    g.fillRoundedRect(-48, -9, 11, 18, 3);
    g.fillRoundedRect(-4, -24, 11, 48, 3);

    g.lineStyle(2, 0x0a1013, 0.9);
    for (let index = 0; index < 6; index += 1) {
      const x = -43 + index * 15;
      g.lineBetween(x, -18, x + 8, 18);
    }
    g.lineStyle(1, 0x0c1214, 0.7);
    for (let index = 0; index < 9; index += 1) {
      const x = -45 + index * 11;
      g.strokeCircle(x, -16 + (index % 2) * 32, 1.8);
    }

    g.lineStyle(3, 0x263135, 0.92);
    g.beginPath();
    g.moveTo(-52, -4);
    g.lineTo(-22, -14);
    g.lineTo(12, -13);
    g.moveTo(-52, 5);
    g.lineTo(-19, 14);
    g.lineTo(15, 12);
    g.strokePath();

    g.fillStyle(0x0a1013, 0.82);
    g.fillTriangle(-10, 22, 30, 19, 8, 34);
    g.fillTriangle(-10, -22, 30, -19, 8, -34);
    g.fillStyle(0x93f4ff, 0.78);
    g.fillCircle(24, -6, 7);
    g.fillCircle(9, -8, 4);
    g.fillStyle(0xf3cf68, 0.76 + Math.sin(this.state.elapsed * 8) * 0.14);
    g.fillCircle(-38, 0, 3);

    g.lineStyle(2, 0x8df5ff, 0.62);
    g.strokeCircle(36, -10, 9);
    g.lineBetween(41, -10, 55, -15);
    g.lineStyle(3, this.state.biome.colors.accent, 0.74);
    g.beginPath();
    g.moveTo(49, -3);
    g.lineTo(72, -6);
    g.moveTo(49, 4);
    g.lineTo(72, 7);
    g.strokePath();
    this.drawSubmarineRelicAttachments(g);
    g.restore();
  }

  private drawSubmarineRelicAttachments(g: Phaser.GameObjects.Graphics): void {
    const hasRelic = (pattern: RegExp) => this.state.relics.some((relic) => pattern.test(relic.definition.id));
    if (hasRelic(/lens|lantern|signal|eye|crown|contract/)) {
      g.lineStyle(2, 0x8df5ff, 0.72);
      g.strokeCircle(27, -5, 12);
      g.lineBetween(39, -5, 55, -5);
    }
    if (hasRelic(/kelp|vine|widow|spore|leech|bloom|parasymbiotic/)) {
      g.lineStyle(3, 0x8ff5b2, 0.48);
      for (let index = 0; index < 3; index += 1) {
        g.beginPath();
        g.moveTo(-46, -8 + index * 8);
        g.lineTo(-72, -18 + index * 18 + Math.sin(this.state.elapsed * 3 + index) * 5);
        g.strokePath();
      }
    }
    if (hasRelic(/forge|furnace|injector|kiln|heart|engine|dynamo|capacitor|battery/)) {
      g.fillStyle(0xff9348, 0.72);
      g.fillCircle(-40, -15, 5);
      g.fillCircle(-40, 15, 5);
      g.lineStyle(2, 0xff6a2a, 0.45);
      g.lineBetween(-48, -18, -66, -25);
      g.lineBetween(-48, 18, -66, 25);
    }
    if (hasRelic(/plate|brace|anchor|ballast|stabilizer|hull|assembly/)) {
      g.lineStyle(3, 0x9cff5d, 0.45);
      g.strokeRoundedRect(-18, -24, 36, 48, 5);
    }
    if (hasRelic(/cryo|frost|ice|whiteout|pale/)) {
      g.lineStyle(2, 0xd8f7ff, 0.58);
      g.strokeTriangle(-8, -24, 6, -36, 18, -22);
      g.strokeTriangle(-8, 24, 6, 36, 18, 22);
    }
    if (hasRelic(/gauge|veil|paradox|hollow|abyss|trench/)) {
      g.lineStyle(2, 0xb889ff, 0.42);
      g.strokeEllipse(0, 0, 80 + Math.sin(this.state.elapsed * 4) * 5, 42);
    }
    if (this.state.relics.some((relic) => relic.definition.rarity === 'legendary' || relic.definition.rarity === 'mythic')) {
      g.lineStyle(2, this.state.biome.colors.accent, 0.48);
      g.strokeEllipse(0, 0, 84 + Math.sin(this.state.elapsed * 4) * 5, 42);
    }
  }

  private drawSonar(g: Phaser.GameObjects.Graphics): void {
    if (this.state.sonarPulse <= 0) {
      return;
    }
    const p = worldToScreen(this.state.player.position);
    const stats = derivePlayerStats(this.state);
    const radius = stats.sonarRadius * (1 - this.state.sonarPulse);
    g.lineStyle(3, 0x65e6ff, this.state.sonarPulse * 0.72);
    g.strokeCircle(p.x, p.y, radius);
    g.lineStyle(1, 0xc7f6ff, this.state.sonarPulse * 0.35);
    g.strokeCircle(p.x, p.y, radius * 0.62);
  }

  private drawPressureOverlays(g: Phaser.GameObjects.Graphics): void {
    const pressureAlpha = Math.max(0, (this.state.player.pressure - 55) / 100);
    if (pressureAlpha > 0) {
      g.lineStyle(2, this.state.biome.colors.warning, pressureAlpha);
      for (let index = 0; index < 5; index += 1) {
        g.strokeRoundedRect(
          VIEWPORT.x + 10 + index * 6,
          VIEWPORT.y + 10 + index * 4,
          VIEWPORT.width - 20 - index * 12,
          VIEWPORT.height - 20 - index * 8,
          18,
        );
      }
    }

    if (this.state.player.hull < this.state.player.maxHull * 0.35) {
      g.fillStyle(0xff2d35, 0.08 + Math.sin(this.state.elapsed * 10) * 0.03);
      g.fillRect(VIEWPORT.x, VIEWPORT.y, VIEWPORT.width, VIEWPORT.height);
    }
  }

  private drawRunEndOverlay(g: Phaser.GameObjects.Graphics): void {
    if (!this.state.runOver) {
      return;
    }
    g.fillStyle(0x010306, 0.72);
    g.fillRect(VIEWPORT.x, VIEWPORT.y, VIEWPORT.width, VIEWPORT.height);
    g.lineStyle(2, this.state.victory ? 0x8ff5b2 : 0xff4d55, 0.72);
    g.strokeRoundedRect(VIEWPORT.x + 190, VIEWPORT.y + 118, 380, 190, 8);
    g.fillStyle(0x07131a, 0.86);
    g.fillRoundedRect(VIEWPORT.x + 190, VIEWPORT.y + 118, 380, 190, 8);
  }
}

function worldToScreen(position: Vector2): Vector2 {
  return {
    x: VIEWPORT.x + position.x,
    y: VIEWPORT.y + position.y,
  };
}

function screenToWorld(position: Vector2): Vector2 {
  return {
    x: position.x - VIEWPORT.x,
    y: position.y - VIEWPORT.y,
  };
}

function biomeIcon(name: string): string {
  return name
    .split(/\s+/)
    .filter((word) => word.length > 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
    .slice(0, 3) || name.slice(0, 3).toUpperCase();
}

function distance(a: Vector2, b: Vector2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function enemyGlowColor(state: GameState, enemy: EnemyInstance): number {
  if (state.biome.id === 'hollow-trench') {
    return enemy.boss ? 0xf7f7ff : 0xff4d55;
  }
  if (state.biome.id === 'blackwater-abyss') {
    return enemy.boss ? 0xc7f6ff : 0x8df5ff;
  }
  return enemy.definition.glow;
}

function enemyFillColor(state: GameState, enemy: EnemyInstance): number {
  if (state.biome.id === 'hollow-trench') {
    return enemy.elite || enemy.boss ? 0x2a0b11 : 0x331018;
  }
  if (state.biome.id === 'blackwater-abyss') {
    return enemy.elite || enemy.boss ? 0x102f3d : 0x163747;
  }
  return enemy.definition.color;
}

function relicHullColor(state: GameState): number {
  const apexRelic = state.relics.find((relic) => relic.definition.rarity === 'mythic')
    ?? state.relics.find((relic) => relic.definition.rarity === 'legendary');
  if (!apexRelic) {
    return 0x6f7f82;
  }
  if (apexRelic.definition.biome === 'sunlit-shallows') return 0xbfa94a;
  if (apexRelic.definition.biome === 'thermal-scar') return 0xb64224;
  if (apexRelic.definition.biome === 'blackwater-abyss') return 0x182b42;
  if (apexRelic.definition.biome === 'frozen-deep') return 0xc9f7ff;
  if (apexRelic.definition.biome === 'flesh-reef') return 0x8f2846;
  if (apexRelic.definition.biome === 'machine-grave') return 0x7f8d72;
  if (apexRelic.definition.biome === 'kelp-graveyards') return 0x315d34;
  if (apexRelic.definition.biome === 'coral-catacombs') return 0xff8fa3;
  if (apexRelic.definition.biome === 'pressure-veil') return 0x6e58ad;
  if (apexRelic.definition.biome === 'hollow-trench') return 0x101010;
  return 0x6f7f82;
}

function fieldEffectColor(effect: FieldEffect): number {
  if (effect.kind === 'kelp') return 0x8ff5b2;
  if (effect.kind === 'fog') return 0xd8f7ff;
  if (effect.kind === 'coral') return 0xff8fa3;
  if (effect.kind === 'ice') return 0xc9f7ff;
  if (effect.kind === 'infestation') return 0xff658d;
  if (effect.kind === 'pressure') return 0xb889ff;
  if (effect.kind === 'heat') return 0xff9348;
  if (effect.kind === 'machine-plate') return 0x9cff5d;
  if (effect.kind === 'weak-point') return 0xff2d35;
  if (effect.kind === 'smoke') return 0x8a8f8d;
  if (effect.kind === 'sunlight') return 0xf3cf68;
  return 0x71f7ff;
}

function hazardColor(hazard: HazardInstance): number {
  if (hazard.kind === 'magma-vent' || hazard.kind === 'steam-jet' || hazard.kind === 'ash-storm') return 0xff6a2a;
  if (hazard.kind === 'kelp-wall' || hazard.kind === 'undertow' || hazard.kind === 'strong-current') return 0x8ff5b2;
  if (hazard.kind === 'spore-cloud' || hazard.kind === 'spore-burst' || hazard.kind === 'living-wall' || hazard.kind === 'parasite-pool' || hazard.kind === 'spore-mine') return 0xff658d;
  if (hazard.kind === 'coral-spikes' || hazard.kind === 'shifting-coral' || hazard.kind === 'reef-tunnel') return 0xff8fa3;
  if (hazard.kind === 'ice-sheet' || hazard.kind === 'freeze-fog' || hazard.kind === 'ice-collapse') return 0xc9f7ff;
  if (hazard.kind.includes('mine') || hazard.kind === 'turbine' || hazard.kind === 'conveyor' || hazard.kind === 'power-grid') return 0x9cff5d;
  if (hazard.kind === 'pressure-crack' || hazard.kind === 'pressure-implosion' || hazard.kind === 'gravity-distortion' || hazard.kind === 'space-tear') return 0xb889ff;
  if (hazard.kind === 'darkness-zone' || hazard.kind === 'corruption-storm' || hazard.kind === 'abyssal-eye' || hazard.kind === 'void-rift' || hazard.kind === 'void-mine') return 0xff2d35;
  if (hazard.kind === 'sonar-fog' || hazard.kind === 'echo-distortion' || hazard.kind === 'echo-maze' || hazard.kind === 'silent-pocket') return 0x8df5ff;
  if (hazard.kind === 'light-beam') return 0xf3cf68;
  return 0xffc07c;
}

function hazardVisualActive(hazard: HazardInstance): boolean {
  if (hazard.kind === 'kelp-wall' || hazard.kind === 'coral-spikes' || hazard.kind === 'reef-tunnel' || hazard.kind === 'conveyor' || hazard.kind === 'strong-current' || hazard.kind === 'dead-current' || hazard.kind === 'living-wall') {
    return true;
  }
  if (hazard.kind.includes('mine')) return (hazard.cooldown ?? 0) <= 0;
  return Math.sin(hazard.phase) > -0.18;
}
