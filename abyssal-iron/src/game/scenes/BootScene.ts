import Phaser from 'phaser';
import { assetManifest } from '../assets/manifest';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload(): void {
    for (const [key, path] of Object.entries(assetManifest.images)) {
      this.load.image(key, path);
    }

    for (const [key, sheet] of Object.entries(assetManifest.spriteSheets)) {
      this.load.spritesheet(key, sheet.path, {
        frameWidth: sheet.frameWidth,
        frameHeight: sheet.frameHeight,
      });
    }

    for (const [key, path] of Object.entries(assetManifest.audio)) {
      this.load.audio(key, path);
    }

    for (const [key, path] of Object.entries(assetManifest.data)) {
      this.load.json(key, path);
    }
  }

  create(): void {
    this.scene.start('TitleScene');
  }
}
