import Phaser from 'phaser';
import { getSettings, saveSettings } from '../systems/settings.js';
import { button, labelStyle, palette, panel, textStyle, titleStyle } from '../ui/drawing.js';

export default class BaseScene extends Phaser.Scene {
  create() {
    this.settings = getSettings();
    this.modalObjects = [];
    this.input.keyboard.on('keydown-UP', () => this.handleOptionsKey('up'));
    this.input.keyboard.on('keydown-DOWN', () => this.handleOptionsKey('down'));
    this.input.keyboard.on('keydown-LEFT', () => this.handleOptionsKey('left'));
    this.input.keyboard.on('keydown-RIGHT', () => this.handleOptionsKey('right'));
    this.input.keyboard.on('keydown-ENTER', () => this.handleOptionsKey('save'));
    this.events.once('shutdown', () => this.closeModal());
  }

  playTone(frequency = 240, duration = 0.08, gain = 0.035) {
    if (!this.sound.context || this.settings.sfx <= 0) return;
    const context = this.sound.context;
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(45, frequency * 0.62), context.currentTime + duration);
    volume.gain.setValueAtTime(gain * this.settings.sfx, context.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
    oscillator.connect(volume);
    volume.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
    oscillator.onended = () => {
      oscillator.disconnect();
      volume.disconnect();
    };
  }

  closeModal() {
    this.modalObjects?.forEach((object) => object?.active && object.destroy());
    this.modalObjects = [];
    this.optionsState = null;
  }

  captureModal(existing) {
    this.modalObjects = this.children.list.filter((object) => !existing.has(object));
  }

  openOptions(onClose = () => {}) {
    this.closeModal();
    this.optionsOnClose = onClose;
    this.optionsState = { selected: 0, values: { ...this.settings } };
    this.drawOptions();
  }

  drawOptions() {
    if (!this.optionsState) return;
    this.modalObjects.forEach((object) => object?.active && object.destroy());
    const existing = new Set(this.children.list);
    this.add.rectangle(640, 360, 1280, 720, palette.void, 0.72).setDepth(300).setInteractive();
    panel(this, 430, 150, 420, 420, 0.99, 301);
    this.add.text(470, 186, 'Options', titleStyle(38)).setDepth(304);
    this.add.text(470, 234, 'Adjust audio. Arrow keys also work.', textStyle(12)).setDepth(304);
    this.drawSlider(470, 290, 'MUSIC VOLUME', 'music', 0);
    this.drawSlider(470, 380, 'SFX VOLUME', 'sfx', 1);
    button(this, 470, 492, 150, 'Save', () => this.saveOptions(), { primary: true, depth: 305 });
    button(this, 650, 492, 150, 'Cancel', () => this.cancelOptions(), { depth: 305 });
    this.captureModal(existing);
  }

  drawSlider(x, y, label, key, index) {
    const selected = this.optionsState.selected === index;
    const value = this.optionsState.values[key];
    const hit = this.add.rectangle(x, y, 330, 65, selected ? palette.violet : palette.panelLight, selected ? 0.3 : 0.24)
      .setOrigin(0).setDepth(304).setStrokeStyle(1, selected ? palette.lucid : palette.pale, selected ? 0.8 : 0.18)
      .setInteractive({ useHandCursor: true });
    this.add.text(x + 14, y + 10, label, labelStyle(10)).setDepth(305);
    this.add.text(x + 316, y + 10, `${Math.round(value * 100)}%`, labelStyle(10, '#9ce8f2')).setOrigin(1, 0).setDepth(305);
    this.add.rectangle(x + 14, y + 42, 302, 7, palette.ink, 1).setOrigin(0).setDepth(305);
    this.add.rectangle(x + 14, y + 42, 302 * value, 7, palette.lucid, 0.9).setOrigin(0).setDepth(306);
    hit.on('pointerdown', (pointer) => {
      this.optionsState.selected = index;
      this.optionsState.values[key] = Phaser.Math.Clamp((pointer.x - x - 14) / 302, 0, 1);
      this.drawOptions();
    });
  }

  handleOptionsKey(action) {
    if (!this.optionsState) return;
    if (action === 'up' || action === 'down') {
      this.optionsState.selected = action === 'up' ? 0 : 1;
      this.drawOptions();
      return;
    }
    if (action === 'left' || action === 'right') {
      const key = this.optionsState.selected === 0 ? 'music' : 'sfx';
      const delta = action === 'left' ? -0.05 : 0.05;
      this.optionsState.values[key] = Phaser.Math.Clamp(this.optionsState.values[key] + delta, 0, 1);
      this.drawOptions();
      this.playTone(360, 0.04);
      return;
    }
    if (action === 'save') this.saveOptions();
  }

  saveOptions() {
    this.settings = saveSettings(this.optionsState.values);
    this.applyAudioSettings?.();
    this.closeModal();
    this.optionsOnClose?.();
  }

  cancelOptions() {
    this.closeModal();
    this.optionsOnClose?.();
  }

  enforcePlayerWorldBounds({ bottom = 'clamp', bottomPadding = 12, horizontalPadding = 18, topPadding = 0 } = {}) {
    if (!this.player?.body || !this.physics?.world?.bounds) return false;
    const bounds = this.physics.world.bounds;
    const body = this.player.body;
    const minX = bounds.left + horizontalPadding;
    const maxX = bounds.right - horizontalPadding;
    const minY = bounds.top + topPadding;
    const maxY = bounds.bottom - bottomPadding;
    let hitBottom = false;

    if (this.player.x < minX) {
      this.player.x = minX;
      body.reset(this.player.x, this.player.y);
      body.setVelocityX(Math.max(0, body.velocity.x));
    } else if (this.player.x > maxX) {
      this.player.x = maxX;
      body.reset(this.player.x, this.player.y);
      body.setVelocityX(Math.min(0, body.velocity.x));
    }

    if (this.player.y < minY) {
      this.player.y = minY;
      body.reset(this.player.x, this.player.y);
      body.setVelocityY(Math.max(0, body.velocity.y));
    } else if (this.player.y > maxY) {
      hitBottom = true;
      if (bottom === 'clamp') {
        this.player.y = maxY;
        body.reset(this.player.x, this.player.y);
        body.setVelocityY(Math.min(0, body.velocity.y));
      }
    }

    return hitBottom;
  }
}
