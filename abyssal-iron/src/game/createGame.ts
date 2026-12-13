import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { ShellScene } from './scenes/ShellScene';
import { TitleScene } from './scenes/TitleScene';

const GAME_WIDTH = 1800;
const GAME_HEIGHT = 1000;

export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#0c0f11',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, TitleScene, ShellScene],
  });
}
