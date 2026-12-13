import Phaser from 'phaser';
import './styles.css';
import TitleScene from './game/scenes/TitleScene.js';
import GameScene from './game/scenes/GameScene.js';
import MeadowHubScene from './game/scenes/MeadowHubScene.js';
import MeadowJourneyLevelScene from './game/scenes/MeadowJourneyLevelScene.js';
import WorldOneLevelScene from './game/scenes/WorldOneLevelScene.js';
import WorldOneBossScene from './game/scenes/WorldOneBossScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#05040a',
  pixelArt: false,
  antialias: true,
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 1250 },
      debug: false,
    },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: { powerPreference: 'high-performance' },
  input: { gamepad: true },
  scene: [TitleScene, MeadowHubScene, MeadowJourneyLevelScene, WorldOneLevelScene, WorldOneBossScene, GameScene],
};

window.theDreamRemembersGame = new Phaser.Game(config);
window.startJourneyLevel = (state = null) => {
  window.theDreamRemembersGame.scene.start('MeadowJourneyLevelScene', { state });
};

if (new URLSearchParams(window.location.search).get('journey') === '1') {
  window.setTimeout(() => window.startJourneyLevel(), 250);
}
