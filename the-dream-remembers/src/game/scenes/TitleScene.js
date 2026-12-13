import Phaser from 'phaser';
import BaseScene from './BaseScene.js';
import {
  createGameState, deleteAuto, deleteSave, loadAuto, loadSlot, saveInfo, SAVE_SLOTS,
} from '../systems/save.js';
import { realms } from '../config/realms.js';
import { button, labelStyle, palette, panel, textStyle, titleStyle } from '../ui/drawing.js';
import { preloadSprites, createPlayerSprite } from '../assets/sprites.js';
import { ensurePlayerAnimations } from '../systems/actorAnimation.js';

export default class TitleScene extends BaseScene {
  constructor() {
    super('TitleScene');
  }

  preload() {
    preloadSprites(this);
  }

  create() {
    super.create();
    this.refreshSaves();
    this.selectedSlot = this.autoInfo ? 'auto' : SAVE_SLOTS.find((slot) => this.slotInfos[slot - 1]) || 1;
    this.menuIndex = 0;
    this.mainMenuItems = [];
    this.mainMenuButtons = [];
    this.drawTitle();
    this.input.keyboard.on('keydown-W', () => this.moveMainMenu(-1));
    this.input.keyboard.on('keydown-UP', () => this.moveMainMenu(-1));
    this.input.keyboard.on('keydown-S', () => this.moveMainMenu(1));
    this.input.keyboard.on('keydown-DOWN', () => this.moveMainMenu(1));
    this.input.keyboard.on('keydown-ENTER', () => this.activateMainMenu());
    this.input.keyboard.on('keydown-SPACE', () => this.activateMainMenu());
    this.input.keyboard.on('keydown-ESC', () => !this.optionsState && this.closeModal());
  }

  refreshSaves() {
    this.autoInfo = saveInfo(loadAuto());
    this.slotInfos = SAVE_SLOTS.map((slot) => saveInfo(loadSlot(slot), slot));
  }

  drawTitle() {
    this.children.removeAll(true);
    const width = this.scale.width;
    const height = this.scale.height;
    this.cameras.main.setBackgroundColor('#05040a');
    this.drawBackdrop(width, height);
    this.add.text(640, 82, 'T H E   D R E A M', titleStyle(58, '#f3edff'))
      .setOrigin(0.5).setStroke('#080511', 8).setDepth(20);
    this.add.text(640, 143, 'R E M E M B E R S', titleStyle(47, '#9edfeb'))
      .setOrigin(0.5).setStroke('#080511', 6).setDepth(20);
    this.add.text(640, 196, 'Every nightmare is a memory refusing to stay buried.', textStyle(13, '#c7bcd8')).setOrigin(0.5).setDepth(20);

    const items = [
      { label: 'New Game', action: () => this.openTutorialPrompt(), enabled: true },
      { label: 'Continue', action: () => this.openContinue(), enabled: Boolean(this.autoInfo) },
      { label: 'Load Save', action: () => this.openLoad(), enabled: this.hasSaves() },
      { label: 'Options', action: () => this.openOptions(), enabled: true },
    ];
    this.mainMenuItems = items;
    this.mainMenuButtons = [];
    if (!items[this.menuIndex]?.enabled) this.menuIndex = items.findIndex((item) => item.enabled);
    if (this.menuIndex < 0) this.menuIndex = 0;
    panel(this, 448, 235, 384, 292, 0.92, 20);
    this.add.text(480, 264, 'Enter the Dream', titleStyle(27)).setDepth(23);
    items.forEach((item, index) => {
      const [bg, text] = button(this, 480, 314 + index * 50, 320, item.label, item.action, {
        enabled: item.enabled,
        primary: index === this.menuIndex,
        depth: 24,
      });
      this.mainMenuButtons.push({ bg, text, item });
      if (item.enabled) {
        bg.on('pointerover', () => {
          this.menuIndex = index;
          this.updateMainMenuSelection();
        });
        bg.on('pointerout', () => this.updateMainMenuSelection());
      }
    });
    this.updateMainMenuSelection();
  }

  moveMainMenu(direction) {
    if (this.optionsState || this.modalObjects.length || !this.mainMenuItems.length) return;
    const enabledItems = this.mainMenuItems.filter((item) => item.enabled);
    if (!enabledItems.length) return;
    let next = this.menuIndex;
    for (let attempts = 0; attempts < this.mainMenuItems.length; attempts += 1) {
      next = Phaser.Math.Wrap(next + direction, 0, this.mainMenuItems.length);
      if (this.mainMenuItems[next]?.enabled) break;
    }
    if (next === this.menuIndex) return;
    this.menuIndex = next;
    this.updateMainMenuSelection();
    this.playTone(280, 0.04, 0.025);
  }

  activateMainMenu() {
    if (this.optionsState || this.modalObjects.length) return;
    const item = this.mainMenuItems[this.menuIndex];
    if (!item?.enabled) return;
    this.playTone(420, 0.05);
    item.action();
  }

  updateMainMenuSelection() {
    this.mainMenuButtons.forEach(({ bg, text, item }, index) => {
      if (!bg?.active || !text?.active) return;
      const selected = index === this.menuIndex && item.enabled;
      const fill = item.enabled ? (selected ? palette.violet : palette.panelLight) : palette.ink;
      const alpha = item.enabled ? (selected ? 0.98 : 0.84) : 0.72;
      bg.setFillStyle(fill, alpha);
      bg.setStrokeStyle(1, item.enabled ? (selected ? palette.lucid : palette.pale) : palette.muted, item.enabled ? (selected ? 0.95 : 0.24) : 0.16);
      text.setColor(item.enabled ? (selected ? '#ffffff' : '#d9d0e8') : '#70677f');
    });
  }

  drawBackdrop(width, height) {
    this.add.rectangle(width / 2, height / 2, width, height, 0x080714);
    const moon = this.add.circle(950, 180, 112, 0xc6d9e2, 0.8).setDepth(1);
    this.add.circle(920, 155, 92, 0x7771a0, 0.28).setDepth(2);
    this.tweens.add({ targets: moon, alpha: 0.58, duration: 3400, yoyo: true, repeat: -1 });
    for (let i = 0; i < 90; i += 1) {
      const star = this.add.circle(
        Phaser.Math.Between(0, width), Phaser.Math.Between(20, 490),
        Phaser.Math.FloatBetween(0.7, 2.1), i % 8 === 0 ? 0xa4ebf1 : 0xd9ceeb,
        Phaser.Math.FloatBetween(0.14, 0.62),
      );
      this.tweens.add({ targets: star, alpha: 0.05, duration: Phaser.Math.Between(1200, 3600), yoyo: true, repeat: -1 });
    }
    const layers = [
      [610, 520, 1460, 280, 0x17152c, 0.96],
      [520, 590, 1450, 240, 0x100e20, 1],
      [640, 680, 1500, 190, 0x080711, 1],
    ];
    layers.forEach(([x, y, w, h, color, alpha]) => {
      this.add.ellipse(x, y, w, h, color, alpha).setDepth(3);
    });
    for (let x = 70; x < 1230; x += 110) {
      const heightScale = 90 + (x % 240);
      this.add.rectangle(x, 550 - heightScale / 2, 15, heightScale, 0x0b0a17, 0.96).setDepth(4);
      this.add.ellipse(x, 430 - heightScale / 3, 100, 180, 0x0c0a19, 0.94).setDepth(4);
    }
    const dreamerGlow = this.add.ellipse(1004, 606, 142, 34, 0x8ad6ff, 0.16).setDepth(5);
    this.add.ellipse(1004, 618, 126, 26, 0x05040a, 0.5).setDepth(5);
    ensurePlayerAnimations(this);
    const dreamer = createPlayerSprite(this, 1004, 525).setDisplaySize(176, 176).setDepth(8);
    dreamer.play('player-idle');
    this.tweens.add({
      targets: dreamer,
      y: 516,
      duration: 2800,
      ease: 'Sine.inOut',
      yoyo: true,
      repeat: -1,
    });
    this.tweens.add({
      targets: dreamerGlow,
      alpha: 0.27,
      scaleX: 1.08,
      duration: 2800,
      ease: 'Sine.inOut',
      yoyo: true,
      repeat: -1,
    });
    for (let i = 0; i < 18; i += 1) {
      const petal = this.add.ellipse(Phaser.Math.Between(0, width), Phaser.Math.Between(260, height), 8, 3, 0xa8e2dc, 0.25).setDepth(7);
      this.tweens.add({
        targets: petal, x: petal.x + Phaser.Math.Between(80, 220), y: petal.y + 70,
        angle: 180, duration: Phaser.Math.Between(5000, 9000), repeat: -1,
      });
    }
  }

  hasSaves() {
    return Boolean(this.autoInfo || this.slotInfos.some(Boolean));
  }

  openTutorialPrompt() {
    this.openPrompt('Begin with the Awakening?', 'Learn movement, dash, Lucid State, and dream manipulation before entering the Quiet Meadow hub.', [
      ['Start Tutorial', () => this.startNew(true), true],
      ['Skip to Meadow', () => this.startNew(false), false],
      ['Back', () => this.closeModal(), false],
    ]);
  }

  openContinue() {
    if (!this.autoInfo) return;
    this.openPrompt('Continue autosave?', this.describeSave(this.autoInfo), [
      ['Continue', () => this.startSaved(loadAuto(), { fade: true }), true],
      ['No', () => this.closeModal(), false],
    ]);
  }

  openLoad() {
    if (!this.hasSaves()) return;
    this.closeModal();
    const existing = new Set(this.children.list);
    this.add.rectangle(640, 360, 1280, 720, palette.void, 0.72).setDepth(300).setInteractive();
    panel(this, 365, 92, 550, 540, 0.99, 301);
    this.add.text(405, 126, 'Load Save', titleStyle(34)).setDepth(304);
    this.add.text(405, 170, 'Choose a memory.', textStyle(11)).setDepth(304);
    const rows = [['auto', this.autoInfo], ...SAVE_SLOTS.map((slot) => [slot, this.slotInfos[slot - 1]])];
    rows.forEach(([slot, info], index) => this.drawSaveRow(405, 210 + index * 72, slot, info));
    button(this, 405, 548, 150, 'Load', () => this.loadSelected(), { primary: true, depth: 305 });
    button(this, 575, 548, 140, 'Delete', () => this.deleteSelected(), { depth: 305 });
    button(this, 735, 548, 140, 'Back', () => this.closeModal(), { depth: 305 });
    this.captureModal(existing);
  }

  drawSaveRow(x, y, slot, info) {
    const selected = this.selectedSlot === slot && info;
    const row = this.add.rectangle(x, y, 470, 58, selected ? palette.violet : palette.panelLight, selected ? 0.72 : 0.36)
      .setOrigin(0).setDepth(304).setStrokeStyle(1, selected ? palette.lucid : palette.pale, selected ? 0.8 : 0.15);
    const name = slot === 'auto' ? 'AUTOSAVE' : `SLOT ${slot}`;
    this.add.text(x + 14, y + 10, name, labelStyle(10, info ? '#eee7fa' : '#70677f')).setDepth(305);
    this.add.text(x + 132, y + 9, info ? this.describeSave(info) : 'Empty memory', textStyle(9, info ? '#c9bfd9' : '#70677f'))
      .setDepth(305).setWordWrapWidth(320);
    if (info) row.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      this.selectedSlot = slot;
      this.openLoad();
    });
  }

  describeSave(info) {
    const realm = realms[info.realm]?.name || realms[0].name;
    return `${realm} · ${info.fragments}/8 memories · ${info.instability}% instability`;
  }

  loadSelected() {
    const state = this.selectedSlot === 'auto' ? loadAuto() : loadSlot(this.selectedSlot);
    if (state) this.startSaved(state);
  }

  deleteSelected() {
    if (this.selectedSlot === 'auto') deleteAuto();
    else deleteSave(this.selectedSlot);
    this.refreshSaves();
    this.selectedSlot = this.autoInfo ? 'auto' : SAVE_SLOTS.find((slot) => this.slotInfos[slot - 1]) || 1;
    if (this.hasSaves()) this.openLoad();
    else {
      this.closeModal();
      this.drawTitle();
    }
  }

  openPrompt(title, body, items) {
    this.closeModal();
    const existing = new Set(this.children.list);
    this.add.rectangle(640, 360, 1280, 720, palette.void, 0.7).setDepth(300).setInteractive();
    panel(this, 430, 205, 420, 310, 0.99, 301);
    this.add.text(470, 240, title, titleStyle(31)).setDepth(304);
    this.add.text(470, 288, body, { ...textStyle(12), wordWrap: { width: 340 } }).setDepth(304);
    items.forEach(([label, action, primary], index) => {
      button(this, 470, 370 + index * 48, 340, label, action, { primary, depth: 305 });
    });
    this.captureModal(existing);
  }

  startNew(tutorial) {
    this.startSaved(createGameState(tutorial));
  }

  startSaved(state, { fade = false } = {}) {
    this.closeModal();
    const destination = state.tutorial && !state.tutorialProgress?.complete
      ? 'GameScene'
      : state.location === 'meadow-level'
        || state.location === 'meadow-journey-level'
      ? 'MeadowJourneyLevelScene'
      : state.location === 'world1-level-5'
        ? 'WorldOneBossScene'
        : /^world1-level-[234]$/.test(state.location)
        ? 'WorldOneLevelScene'
        : 'MeadowHubScene';
    if (fade) {
      this.cameras.main.fadeOut(240, 0, 0, 0, (_camera, progress) => {
        if (progress === 1) this.scene.start(destination, { state });
      });
      return;
    }
    this.scene.start(destination, { state });
  }
}
