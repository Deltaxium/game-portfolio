import Phaser from 'phaser';
import { SunsealScene } from './game/scenes/SunsealScene';
import './styles.css';

const parent = document.querySelector<HTMLDivElement>('#game-root');

if (!parent) {
  throw new Error('Missing #game-root');
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent,
  width: 1280,
  height: 720,
  backgroundColor: '#20150f',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: {
    antialias: true,
    pixelArt: false,
  },
  scene: [SunsealScene],
});

(window as Window & { sunsealGame?: Phaser.Game }).sunsealGame = game;
