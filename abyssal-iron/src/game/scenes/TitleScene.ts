import Phaser from 'phaser';
import { biomeOrder, biomes } from '../config/designData';
import type { BiomeId } from '../config/designData';
import { deleteSave, formatSaveAge, getAllSaveInfos, getSaveInfo, hasAnySave, loadRun } from '../systems/save';
import type { SaveInfo, SaveSlot } from '../systems/save';
import { createInitialGameState } from '../systems/state';

const WIDTH = 1800;
const HEIGHT = 1000;
const titleColors = {
  ink: 0x02070b,
  panel: 0x082231,
  brass: 0xf3cf68,
  cyan: 0x8df5ff,
  mint: 0x8ff5b2,
  red: 0xff4d55,
  steel: 0x315565,
};

export class TitleScene extends Phaser.Scene {
  private previewIndex = 0;
  private titleObjects: Phaser.GameObjects.GameObject[] = [];
  private promptObjects: Phaser.GameObjects.GameObject[] = [];
  private promptEnterAction?: () => void;
  private promptNoAction?: () => void;
  private kelpBands: Phaser.GameObjects.Container[] = [];
  private selectedLoadSlot: SaveSlot = 'auto';

  constructor() {
    super('TitleScene');
  }

  create(): void {
    document.body.classList.add('title-mode');
    document.querySelector<HTMLElement>('#ui-root')?.classList.add('title-hidden');
    requestAnimationFrame(() => this.scale.refresh());
    this.selectDefaultLoadSlot();
    this.input.keyboard?.on('keydown-ENTER', () => this.promptObjects.length ? this.promptEnterAction?.() : this.openTutorialPrompt());
    this.input.keyboard?.on('keydown-SPACE', () => this.promptObjects.length ? undefined : this.openTutorialPrompt());
    this.input.keyboard?.on('keydown-Y', () => this.promptObjects.length ? this.promptEnterAction?.() : undefined);
    this.input.keyboard?.on('keydown-N', () => this.promptObjects.length ? this.promptNoAction?.() : this.openTutorialPrompt());
    this.input.keyboard?.on('keydown-C', () => this.continueAuto());
    this.input.keyboard?.on('keydown-L', () => this.openLoadPrompt());
    this.input.keyboard?.on('keydown-RIGHT', () => this.cycleBiome(1));
    this.input.keyboard?.on('keydown-D', () => this.cycleBiome(1));
    this.input.keyboard?.on('keydown-LEFT', () => this.cycleBiome(-1));
    this.input.keyboard?.on('keydown-A', () => this.cycleBiome(-1));
    this.input.keyboard?.on('keydown-O', () => this.openOptionsPrompt());
    this.input.keyboard?.on('keydown-ONE', () => this.selectLoadSlot('auto'));
    this.input.keyboard?.on('keydown-TWO', () => this.selectLoadSlot(1));
    this.input.keyboard?.on('keydown-THREE', () => this.selectLoadSlot(2));
    this.input.keyboard?.on('keydown-FOUR', () => this.selectLoadSlot(3));
    this.input.keyboard?.on('keydown-DELETE', () => this.deleteSelectedSlot());
    this.input.keyboard?.on('keydown-BACKSPACE', () => this.deleteSelectedSlot());
    this.input.keyboard?.on('keydown-ESC', () => this.clearPrompt());
    this.draw();
  }

  update(time: number): void {
    const t = time * 0.001;
    this.kelpBands.forEach((band, index) => {
      band.x = Math.sin(t * 0.8 + index) * 10;
      band.y = band.getData('baseY') + Math.sin(t * 0.65 + index * 0.7) * 6;
      band.alpha = 0.72 + Math.sin(t + index) * 0.08;
    });
  }

  private cycleBiome(delta: number): void {
    this.previewIndex = Phaser.Math.Wrap(this.previewIndex + delta, 0, biomeOrder.length);
    this.draw();
  }

  private startRun(): void {
    this.clearPrompt();
    document.body.classList.remove('title-mode');
    document.querySelector<HTMLElement>('#ui-root')?.classList.remove('title-hidden');
    this.scene.start('ShellScene', { biomeIndex: this.previewIndex });
  }

  private startTutorialRun(): void {
    this.clearPrompt();
    document.body.classList.remove('title-mode');
    document.querySelector<HTMLElement>('#ui-root')?.classList.remove('title-hidden');
    this.scene.start('ShellScene', { state: createInitialGameState(Date.now() % 100000, { tutorialDive: true, startWithTideglass: false }) });
  }

  private openTutorialPrompt(): void {
    this.drawPrompt(
      'Play Tutorial?',
      'Start with Tutorial Dive: movement, gauges, sonar, hidden rooms, combat, relic drops, relic levels, and the vault.',
      [
        { label: 'Yes', action: () => this.startTutorialRun() },
        { label: 'No', action: () => this.openSkipConfirm() },
        { label: 'Back (Esc)', action: () => this.clearPrompt() },
      ],
      226,
    );
  }

  private openSkipConfirm(): void {
    this.drawPrompt(
      'Skip Tutorial?',
      'Are you sure? Skipping starts the normal descent and automatically fits Tideglass Lens.',
      [
        { label: 'Yes', action: () => this.startRun() },
        { label: 'No', action: () => this.openTutorialPrompt() },
      ],
      198,
    );
  }

  private continueAuto(): void {
    const state = loadRun('auto');
    if (!state) return;
    this.startLoadedRun(state);
  }

  private startLoadedRun(state: unknown): void {
    this.clearPrompt();
    document.body.classList.remove('title-mode');
    document.querySelector<HTMLElement>('#ui-root')?.classList.remove('title-hidden');
    this.scene.start('ShellScene', { state });
  }

  private draw(): void {
    this.titleObjects.forEach((object) => object.destroy());
    this.titleObjects = [];
    this.kelpBands = [];
    const biome = biomes[biomeOrder[this.previewIndex]];
    this.cameras.main.setBackgroundColor(biome.colors.water);
    this.captureTitleObjects(() => {
      this.drawLevelBackdrop(biome.id);
      this.drawFrame();
      this.drawSubmarineHero();
      this.drawLockup(biome.name);
      this.drawMenu();
    });
  }

  private captureTitleObjects(callback: () => void): void {
    const existing = new Set(this.children.list);
    callback();
    this.titleObjects = this.children.list.filter((object) => !existing.has(object));
  }

  private drawLevelBackdrop(biomeId: BiomeId): void {
    const biome = biomes[biomeId];
    const colors = biome.colors;
    this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, colors.water, 1);
    this.add.rectangle(WIDTH / 2, HEIGHT * 0.56, WIDTH, HEIGHT * 0.92, 0x010306, 0.32);
    this.add.rectangle(WIDTH / 2, HEIGHT * 0.78, WIDTH, HEIGHT * 0.36, colors.fog, 0.12);
    this.add.circle(WIDTH * 0.72, HEIGHT * 0.16, 76, colors.accent, 0.18);
    this.add.circle(WIDTH * 0.72, HEIGHT * 0.16, 34, colors.warning, 0.62);

    for (let y = 130; y < HEIGHT - 86; y += 48) {
      this.add.line(WIDTH / 2, y, -760, Math.sin(y * 0.04) * 12, 760, Math.cos(y * 0.035) * 12, colors.fog, y % 96 === 0 ? 0.2 : 0.1).setLineWidth(y % 96 === 0 ? 3 : 1);
    }
    for (let index = 0; index < 13; index += 1) {
      const band = this.add.container(0, 190 + index * 52).setDepth(0.8);
      for (let x = -160; x < WIDTH + 220; x += 210) {
        band.add(this.add.ellipse(x + ((index * 61) % 150), 0, 128 + (index % 3) * 42, 10, index % 2 ? colors.fog : colors.accent, index % 2 ? 0.17 : 0.1));
      }
      band.setData('baseY', band.y);
      this.kelpBands.push(band);
    }
    this.drawBiomeForeground(biomeId, colors.accent, colors.fog, colors.warning);
  }

  private drawBiomeForeground(id: BiomeId, accent: number, fog: number, warning: number): void {
    if (id === 'kelp-graveyards' || id === 'flesh-reef') {
      for (let x = 84; x < WIDTH; x += 126) {
        const h = 170 + (x % 5) * 34;
        this.add.line(x, HEIGHT + 20, 0, 0, Math.sin(x) * 34, -h, accent, 0.34).setLineWidth(8);
        this.add.circle(x + 12, HEIGHT - h - 24, 18, warning, 0.12);
      }
      return;
    }
    if (id === 'thermal-scar' || id === 'machine-grave') {
      for (let x = 80; x < WIDTH; x += 145) {
        this.add.triangle(x, HEIGHT - 58, 0, 0, 44, -150 - (x % 4) * 28, 92, 0, fog, 0.34).setStrokeStyle(2, accent, 0.24);
      }
      return;
    }
    if (id === 'frozen-deep') {
      for (let x = 64; x < WIDTH; x += 112) {
        this.add.triangle(x, HEIGHT - 42, 0, 0, 36, -180 - (x % 3) * 44, 82, 0, fog, 0.24).setStrokeStyle(2, 0xd8f7ff, 0.3);
      }
      return;
    }
    if (id === 'blackwater-abyss' || id === 'hollow-trench' || id === 'pressure-veil') {
      this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x000000, 0.24);
      for (let index = 0; index < 9; index += 1) {
        const x = 120 + index * 195;
        this.add.line(x, 110, 0, 0, Math.sin(index) * 64, 790, accent, 0.16).setLineWidth(4);
        this.add.circle(x + 28, 250 + (index % 4) * 112, 7, warning, 0.28);
      }
      return;
    }
    for (const [x, y, w, h] of [[210, 744, 310, 64], [1140, 720, 420, 76], [1510, 782, 280, 52]]) {
      this.add.ellipse(x, y, w, h, fog, 0.2);
      this.add.ellipse(x + 28, y - 32, w * 0.62, h * 0.56, accent, 0.12);
    }
  }

  private drawFrame(): void {
    this.add.rectangle(WIDTH / 2, HEIGHT / 2, 1620, 860, 0x000000, 0).setStrokeStyle(5, titleColors.cyan, 0.72);
    this.add.rectangle(WIDTH / 2, HEIGHT / 2, 1568, 806, 0x000000, 0).setStrokeStyle(2, titleColors.mint, 0.28);
    this.add.rectangle(WIDTH / 2, 82, 1380, 9, titleColors.cyan, 0.78);
    this.add.rectangle(WIDTH / 2, 918, 1380, 9, titleColors.cyan, 0.78);
    for (const x of [118, 1682]) {
      this.add.rectangle(x, HEIGHT / 2, 22, 806, titleColors.ink, 0.9).setStrokeStyle(2, titleColors.steel, 0.85);
      for (let y = 132; y <= 868; y += 52) this.add.circle(x, y, 6, titleColors.brass, 0.76);
    }
  }

  private drawSubmarineHero(): void {
    const sub = this.add.container(WIDTH * 0.56, HEIGHT * 0.59).setDepth(5);
    const g = this.add.graphics();
    sub.add(g);
    g.fillStyle(0x010306, 0.3);
    g.fillEllipse(0, 178, 860, 76);
    g.fillStyle(0x102b35, 0.98);
    g.fillPoints([
      { x: -470, y: 0 }, { x: -330, y: -74 }, { x: 260, y: -80 }, { x: 500, y: -8 },
      { x: 420, y: 70 }, { x: -310, y: 88 },
    ], true);
    g.lineStyle(5, titleColors.cyan, 0.62);
    g.strokePoints([
      { x: -470, y: 0 }, { x: -330, y: -74 }, { x: 260, y: -80 }, { x: 500, y: -8 },
      { x: 420, y: 70 }, { x: -310, y: 88 },
    ], true);
    g.fillStyle(0x1d6f7b, 0.96);
    g.fillRoundedRect(-250, -112, 460, 74, 14);
    g.fillStyle(0x061018, 0.84);
    g.fillRoundedRect(-214, -94, 146, 34, 10);
    g.fillStyle(titleColors.brass, 0.9);
    for (let x = -28; x <= 166; x += 46) g.fillCircle(x, -76, 11);
    g.lineStyle(7, titleColors.steel, 0.9);
    g.lineBetween(-84, -110, -84, -242);
    g.lineStyle(4, titleColors.cyan, 0.52);
    g.lineBetween(-160, -216, 82, -216);
    g.fillStyle(0xd8f7ff, 0.8);
    g.fillTriangle(-76, -214, -76, -122, 122, -178);
    g.fillStyle(0x061018, 0.64);
    g.fillCircle(-350, 22, 52);
    g.fillCircle(350, 16, 64);
    g.lineStyle(4, titleColors.mint, 0.48);
    g.strokeCircle(-350, 22, 52);
    g.strokeCircle(350, 16, 64);
    g.fillStyle(titleColors.red, 0.72);
    g.fillTriangle(490, -8, 548, 16, 492, 42);
    sub.add(this.add.text(0, 54, 'ABYSSAL IRON', { fontFamily: 'ui-monospace, monospace', fontSize: '18px', color: '#f3cf68', fontStyle: 'bold' }).setOrigin(0.5));
    this.tweens.add({ targets: sub, y: sub.y + 8, angle: -0.35, duration: 2800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  private drawLockup(biomeName: string): void {
    this.add.text(WIDTH / 2, 160, 'ABYSSAL IRON', {
      fontFamily: 'Georgia, serif',
      fontSize: '76px',
      color: '#f7fbff',
    }).setOrigin(0.5).setStroke('#010306', 8).setDepth(12);
    this.add.text(WIDTH / 2, 224, 'A DEEP-SEA ROGUELITE DESCENT', {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '17px',
      color: '#8df5ff',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(12);
    this.add.rectangle(WIDTH / 2, 258, 460, 6, titleColors.brass, 0.88).setDepth(12);
    this.add.text(WIDTH / 2, 292, biomeName.toUpperCase(), {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '13px',
      color: '#e6faff',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(12);
  }

  private drawMenu(): void {
    const canContinue = Boolean(getSaveInfo('auto'));
    const canLoad = hasAnySave();
    const x = 214;
    const y = 360;
    this.drawPanel(x, y, 392, 348, 0.94);
    this.add.text(x + 30, y + 24, 'Dive Ledger', {
      fontFamily: 'Georgia, serif',
      fontSize: '30px',
      color: '#f7fbff',
    }).setDepth(23);
    this.add.text(x + 32, y + 60, canContinue ? 'Autosave found. Continue or start a new descent.' : 'Choose a descent background, then launch.', {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '12px',
      color: '#b9f6d6',
      fontStyle: 'bold',
    }).setDepth(23);
    this.drawButton(x + 30, y + 98, 332, 'New Descent', 'N', () => this.openTutorialPrompt(), true);
    this.drawButton(x + 30, y + 154, 332, 'Continue', 'C', () => this.continueAuto(), canContinue);
    this.drawButton(x + 30, y + 210, 332, 'Load Save', 'L', () => this.openLoadPrompt(), canLoad);
    this.drawButton(x + 30, y + 266, 332, 'Options', 'O', () => this.openOptionsPrompt(), true);
    this.add.text(WIDTH / 2, 946, 'Enter or Space starts. Esc closes prompts.', {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '13px',
      color: '#b9f6d6',
    }).setOrigin(0.5).setDepth(22);
  }

  private drawPanel(x: number, y: number, width: number, height: number, alpha = 0.96): Phaser.GameObjects.Rectangle {
    this.add.rectangle(x + 8, y + 10, width, height, titleColors.ink, 0.52).setOrigin(0).setDepth(19);
    const panel = this.add.rectangle(x, y, width, height, titleColors.panel, alpha).setOrigin(0).setDepth(20).setStrokeStyle(3, titleColors.cyan, 0.58);
    this.add.rectangle(x + 12, y + 12, width - 24, 4, titleColors.mint, 0.42).setOrigin(0).setDepth(21);
    return panel;
  }

  private drawButton(x: number, y: number, width: number, label: string, key: string, onClick: () => void, enabled: boolean, depth = 21): void {
    const tone = enabled ? titleColors.steel : 0x263846;
    this.add.rectangle(x + 5, y + 6, width, 44, titleColors.ink, 0.54).setOrigin(0).setDepth(depth);
    const bg = this.add.rectangle(x, y, width, 44, tone, enabled ? 0.96 : 0.62).setOrigin(0).setDepth(depth + 1).setStrokeStyle(2, enabled ? titleColors.mint : 0x657987, enabled ? 0.64 : 0.32);
    this.add.text(x + 18, y + 13, label, {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '15px',
      color: enabled ? '#e9fff5' : '#8295a0',
      fontStyle: 'bold',
    }).setDepth(depth + 2);
    this.add.text(x + width - 32, y + 13, `(${key})`, {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '13px',
      color: enabled ? '#f3cf68' : '#657987',
      fontStyle: 'bold',
    }).setOrigin(0.5, 0).setDepth(depth + 2);
    if (!enabled) return;
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerover', () => bg.setFillStyle(titleColors.red, 0.94));
    bg.on('pointerout', () => bg.setFillStyle(tone, 0.96));
    bg.on('pointerdown', onClick);
  }

  private openOptionsPrompt(): void {
    this.capturePrompt(() => {
      this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, titleColors.ink, 0.54).setDepth(200).setInteractive();
      this.drawPanel(WIDTH / 2 - 210, HEIGHT / 2 - 110, 420, 220, 0.98).setDepth(201);
      this.add.text(WIDTH / 2 - 176, HEIGHT / 2 - 74, 'Options', {
        fontFamily: 'Georgia, serif',
        fontSize: '30px',
        color: '#f7fbff',
      }).setDepth(202);
      this.add.text(WIDTH / 2 - 176, HEIGHT / 2 - 30, 'Options are ready for game settings. Audio is currently generated by the browser context only, so this panel acts as a stable menu surface like the reference games.', {
        fontFamily: 'ui-monospace, monospace',
        fontSize: '14px',
        color: '#b9f6d6',
        wordWrap: { width: 350 },
        lineSpacing: 5,
      }).setDepth(202);
      this.drawButton(WIDTH / 2 - 156, HEIGHT / 2 + 48, 312, 'Back', 'Esc', () => this.clearPrompt(), true, 202);
    });
  }

  private openLoadPrompt(): void {
    if (!hasAnySave()) return;
    this.capturePrompt(() => {
      this.promptEnterAction = () => this.loadSelectedSlot();
      this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, titleColors.ink, 0.54).setDepth(200).setInteractive();
      this.drawPanel(WIDTH / 2 - 270, HEIGHT / 2 - 204, 540, 408, 0.98).setDepth(201);
      this.add.text(WIDTH / 2 - 230, HEIGHT / 2 - 160, 'Load Save', {
        fontFamily: 'Georgia, serif',
        fontSize: '32px',
        color: '#f7fbff',
      }).setDepth(202);
      const infos = getAllSaveInfos();
      (['auto', 1, 2, 3] as SaveSlot[]).forEach((slot, index) => {
        const info = infos.find((candidate) => candidate.slot === slot);
        this.drawSaveRow(WIDTH / 2 - 230, HEIGHT / 2 - 104 + index * 62, 460, slot, info);
      });
      this.add.text(WIDTH / 2, HEIGHT / 2 + 168, 'Enter loads selected. Delete removes selected. Esc returns.', {
        fontFamily: 'ui-monospace, monospace',
        fontSize: '12px',
        color: '#b9f6d6',
      }).setOrigin(0.5).setDepth(202);
    });
  }

  private drawPrompt(
    title: string,
    body: string,
    options: { label: string; action: () => void }[],
    height = 198,
  ): void {
    this.capturePrompt(() => {
      this.promptEnterAction = options[0]?.action;
      this.promptNoAction = options[1]?.action;
      this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, titleColors.ink, 0.54).setDepth(200).setInteractive();
      this.drawPanel(WIDTH / 2 - 244, HEIGHT / 2 - height / 2, 488, height, 0.98).setDepth(201);
      this.add.text(WIDTH / 2 - 204, HEIGHT / 2 - height / 2 + 34, title, {
        fontFamily: 'Georgia, serif',
        fontSize: '32px',
        color: '#f7fbff',
      }).setDepth(202);
      this.add.text(WIDTH / 2 - 204, HEIGHT / 2 - height / 2 + 82, body, {
        fontFamily: 'ui-monospace, monospace',
        fontSize: '13px',
        color: '#b9f6d6',
        wordWrap: { width: 408 },
        lineSpacing: 5,
      }).setDepth(202);
      const buttonWidth = options.length >= 3 ? 128 : 150;
      const gap = options.length >= 3 ? 14 : 24;
      const totalWidth = options.length * buttonWidth + (options.length - 1) * gap;
      const startX = WIDTH / 2 - totalWidth / 2;
      options.forEach((option, index) => {
        this.drawButton(startX + index * (buttonWidth + gap), HEIGHT / 2 + height / 2 - 62, buttonWidth, option.label, index === 0 ? 'Y' : index === 1 ? 'N' : 'Esc', option.action, true, 202);
      });
    });
  }

  private drawSaveRow(x: number, y: number, width: number, slot: SaveSlot, info: SaveInfo | undefined): void {
    const selected = this.selectedLoadSlot === slot;
    const enabled = Boolean(info);
    const bg = this.add.rectangle(x, y, width, 50, selected ? titleColors.brass : enabled ? titleColors.steel : 0x263846, enabled ? 0.92 : 0.58)
      .setOrigin(0)
      .setDepth(203)
      .setStrokeStyle(2, selected ? titleColors.ink : titleColors.cyan, selected ? 0.78 : 0.28);
    bg.setInteractive({ useHandCursor: enabled });
    bg.on('pointerdown', () => {
      this.selectedLoadSlot = slot;
      if (enabled) this.loadSelectedSlot();
      else this.openLoadPrompt();
    });
    const label = slot === 'auto' ? 'Autosave (1)' : `Slot ${slot} (${Number(slot) + 1})`;
    this.add.text(x + 14, y + 8, label, {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '13px',
      color: selected ? '#071622' : enabled ? '#e9fff5' : '#8295a0',
      fontStyle: 'bold',
    }).setDepth(204);
    this.add.text(x + 14, y + 28, info ? `${info.summary} | ${formatSaveAge(info.savedAt)}` : 'Empty', {
      fontFamily: 'ui-monospace, monospace',
      fontSize: '11px',
      color: selected ? '#17313b' : enabled ? '#b9f6d6' : '#657987',
    }).setDepth(204);
  }

  private selectDefaultLoadSlot(): void {
    this.selectedLoadSlot = getSaveInfo('auto') ? 'auto' : getAllSaveInfos()[0]?.slot ?? 'auto';
  }

  private selectLoadSlot(slot: SaveSlot): void {
    if (!this.promptObjects.length) return;
    this.selectedLoadSlot = slot;
    this.openLoadPrompt();
  }

  private loadSelectedSlot(): void {
    const state = loadRun(this.selectedLoadSlot);
    if (state) this.startLoadedRun(state);
  }

  private deleteSelectedSlot(): void {
    if (!this.promptObjects.length) return;
    deleteSave(this.selectedLoadSlot);
    this.selectDefaultLoadSlot();
    if (hasAnySave()) this.openLoadPrompt();
    else this.clearPrompt();
    this.draw();
  }

  private capturePrompt(callback: () => void): void {
    this.clearPrompt();
    const existing = new Set(this.children.list);
    callback();
    this.promptObjects = this.children.list.filter((object) => !existing.has(object));
  }

  private clearPrompt(): void {
    this.promptObjects.forEach((object) => object.destroy());
    this.promptObjects = [];
    this.promptEnterAction = undefined;
    this.promptNoAction = undefined;
  }
}
