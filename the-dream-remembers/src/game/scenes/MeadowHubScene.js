import Phaser from 'phaser';
import BaseScene from './BaseScene.js';
import { preloadSprites, createPlayerSprite } from '../assets/sprites.js';
import { createPlayerAnimator, faceSprite, selectPlayerAnimation } from '../systems/actorAnimation.js';
import { migrateDreamState } from '../systems/dream.js';
import { saveAuto } from '../systems/save.js';
import { labelStyle, palette, textStyle, titleStyle } from '../ui/drawing.js';
import { worldOneLevels, worldOneBoss } from '../config/worldOneLevels.js';

const PLAYER_SPEED = 280;
const JUMP_SPEED = 510;
const HUB_WIDTH = 3200;
const hubLevels = [
  { index: 1, id: 'meadow-01', title: 'The Moonlit Path', location: 'meadow-level' },
  ...worldOneLevels,
  worldOneBoss,
];

const portalThemes = {
  'meadow-01': { color: 0xc77dff, accent: 0x8be9ff, bg: 0x182950, label: 'MOONLIT PATH' },
  'meadow-02': { color: 0xa9e4d0, accent: 0xe8c66f, bg: 0x173c3d, label: 'WHISPERING ORCHARD' },
  'meadow-03': { color: 0x75d8ff, accent: 0x9edfd0, bg: 0x123747, label: 'GLASSWATER' },
  'meadow-04': { color: 0xd4b7df, accent: 0xf4f2ec, bg: 0x160f25, label: 'LONG SHADOW' },
  'meadow-05': { color: 0xe3b4c6, accent: 0x8fd6ae, bg: 0x261020, label: 'HEART' },
};

export default class MeadowHubScene extends BaseScene {
  constructor() {
    super('MeadowHubScene');
  }

  init(data) {
    this.state = migrateDreamState(data.state);
    this.state.location = 'hub';
  }

  preload() {
    preloadSprites(this);
  }

  create() {
    super.create();
    this.cameras.main.setBackgroundColor('#101c32');
    this.physics.world.setBounds(0, 0, HUB_WIDTH, 720);
    this.drawHub();
    this.createPlayer();
    this.createInput();
    this.createHud();
    this.cameras.main.setBounds(0, 0, HUB_WIDTH, 720);
    this.cameras.main.startFollow(this.player, true, 0.09, 0.09);
    this.cameras.main.setDeadzone(280, 130);
    saveAuto(this.state);
    this.events.once('shutdown', () => {
      if (this.hud) this.hud.innerHTML = '';
    });
  }

  drawHub() {
    this.add.rectangle(HUB_WIDTH / 2, 360, HUB_WIDTH, 720, 0x101b32).setDepth(-30);
    this.add.rectangle(HUB_WIDTH / 2, 500, HUB_WIDTH, 440, 0x7aa9a5, 0.1).setDepth(-29);
    this.add.circle(1030, 142, 118, 0xbfe0d2, 0.56).setDepth(-28);
    this.add.circle(1030, 142, 190, 0xbfe0d2, 0.055).setDepth(-29);
    this.add.image(940, 165, 'env-moonbeam-particles').setScale(0.82).setDepth(-27).setAlpha(0.14).setTint(0xbfe0d2);
    this.add.image(2460, 190, 'env-moonbeam-particles').setScale(0.72).setDepth(-27).setAlpha(0.08).setTint(0xe3b4c6);
    for (let i = 0; i < 70; i += 1) {
      this.add.circle(
        Phaser.Math.Between(20, HUB_WIDTH - 20),
        Phaser.Math.Between(20, 430),
        Phaser.Math.FloatBetween(0.6, 2),
        0xcce8df,
        Phaser.Math.FloatBetween(0.08, 0.4),
      ).setDepth(-17);
    }
    for (let x = 0; x < HUB_WIDTH; x += 52) {
      this.add.line(x, 645, 0, 0, Phaser.Math.Between(-10, 10), -Phaser.Math.Between(55, 150), 0xbfe0d2, 0.2)
        .setLineWidth(3).setDepth(-4);
    }
    this.drawDistantHubBiomes();
    this.solids = this.physics.add.staticGroup();
    const floor = this.add.rectangle(HUB_WIDTH / 2, 680, HUB_WIDTH, 80, 0x365c58).setDepth(1);
    this.physics.add.existing(floor, true);
    this.solids.add(floor);
    this.drawHubFloor();
    this.add.text(116, 70, 'THE QUIET\nMEADOW', titleStyle(36, '#e6f3ef'))
      .setDepth(4).setLineSpacing(-8);
    this.add.text(122, 154, 'A resting place between remembered paths.', textStyle(13, '#b9d4d0')).setDepth(4);
    this.add.image(300, 455, 'env-forge-room1-dream-tree').setScale(0.34).setDepth(-3).setAlpha(0.44).setTint(0xdff8ef);
    this.add.image(170, 640, 'env-grass-tuft').setScale(0.32).setDepth(3).setAlpha(0.68);
    this.add.image(470, 645, 'env-clover-mushroom-patch').setScale(0.28).setDepth(3).setAlpha(0.58);

    this.restingFlower = this.add.image(310, 598, 'env-resting-flower').setScale(0.34).setDepth(5).setAlpha(0.9);
    this.add.circle(310, 590, 58, 0xa9eff0, 0.07).setDepth(4);
    this.add.circle(310, 590, 18, 0xa9eff0, 0.2).setDepth(4);
    this.add.text(310, 535, 'RESTING FLOWER', labelStyle(9, '#c9f3ef')).setOrigin(0.5).setDepth(5);
    this.tweens.add({ targets: this.restingFlower, y: 588, alpha: 1, duration: 1900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.levelPortals = hubLevels.map((level, offset) => {
      const x = 760 + offset * 570;
      const prerequisite = offset === 0 ? null : hubLevels[offset - 1].id;
      const unlocked = !prerequisite || this.state.completedLevels?.includes(prerequisite);
      const complete = this.state.completedLevels?.includes(level.id);
      const theme = portalThemes[level.id];
      this.drawPortalAlcove(level, x, offset, unlocked, complete, theme);
      const portal = unlocked
        ? this.add.star(x, 542, 8, 40, 82, complete ? 0xbfe0d2 : theme.color, complete ? 0.58 : 0.42)
          .setStrokeStyle(4, complete ? 0xe2ffff : theme.accent, 0.82).setDepth(7)
        : this.add.ellipse(x, 545, 116, 190, 0x080711, 0.76)
          .setStrokeStyle(2, 0x9b91ae, 0.18).setDepth(3);
      if (unlocked) {
        this.add.circle(x, 545, 106, theme.color, complete ? 0.055 : 0.09).setDepth(5);
        this.add.circle(x, 545, 148, theme.accent, complete ? 0.025 : 0.04).setDepth(4);
      }
      const title = complete ? `${level.title.toUpperCase()} · COMPLETE` : level.title.toUpperCase();
      this.add.text(x, 400, unlocked ? title : `LEVEL ${level.index} · SLEEPING`, labelStyle(10, unlocked ? '#e5f8f5' : '#746b81'))
        .setOrigin(0.5).setDepth(8).setWordWrapWidth(320).setAlign('center');
      this.add.text(
        x,
        438,
        unlocked ? (complete ? 'Press E to replay' : 'Press E to enter') : `Complete Level ${level.index - 1}`,
        textStyle(10, unlocked ? '#b9d4d0' : '#746b81'),
      ).setOrigin(0.5).setDepth(8);
      if (unlocked) {
        this.tweens.add({ targets: portal, angle: 360, scale: 1.06, duration: 3000 + offset * 170, yoyo: true, repeat: -1 });
      }
      return { ...level, x, y: 545, portal, unlocked, complete };
    });
  }

  drawDistantHubBiomes() {
    hubLevels.forEach((level, offset) => {
      const x = 760 + offset * 570;
      const theme = portalThemes[level.id];
      this.add.rectangle(x, 506, 470, 250, theme.bg, 0.16).setDepth(-18);
      this.add.ellipse(x, 628, 470, 96, theme.color, 0.045).setDepth(-8);
      this.add.text(x, 260, theme.label, labelStyle(9, Phaser.Display.Color.IntegerToColor(theme.accent).rgba))
        .setOrigin(0.5).setAlpha(0.24).setDepth(-6);
    });
  }

  drawHubFloor() {
    for (let x = -80; x < HUB_WIDTH + 120; x += 290) {
      const bank = this.add.image(x, 736, 'env-meadow-bank').setOrigin(0, 1).setDisplaySize(340, 150).setDepth(1.2).setAlpha(0.9);
      bank.setTint(0x9edfd0);
      const edge = this.add.image(x + 12, 704, 'env-meadow-edge').setOrigin(0, 1).setDisplaySize(320, 64).setDepth(1.8).setAlpha(0.74);
      edge.setTint(0xc9f3ef);
    }
    for (let x = 95; x < HUB_WIDTH; x += 360) {
      this.add.image(x, 710, 'env-grass-tuft').setScale(0.2 + (x % 3) * 0.025).setDepth(2).setAlpha(0.55);
    }
  }

  drawPortalAlcove(level, x, offset, unlocked, complete, theme) {
    this.add.ellipse(x, 608, 300, 78, theme.color, unlocked ? 0.08 : 0.025).setDepth(3);
    this.add.rectangle(x, 600, 250, 12, complete ? 0xbfe0d2 : theme.accent, unlocked ? 0.28 : 0.08).setDepth(4);
    if (!unlocked) {
      this.add.image(x, 610, 'env-hanging-roots').setScale(0.38).setDepth(4).setAlpha(0.32).setTint(0x756a86);
      return;
    }
    if (level.id === 'meadow-01') {
      this.add.image(x - 72, 596, 'env-dream-reveal-shrine').setScale(0.34).setDepth(4).setAlpha(0.5).setTint(theme.accent);
      this.add.image(x + 88, 604, 'env-dream-moon-shrine').setScale(0.32).setDepth(4).setAlpha(0.46).setTint(theme.color);
    } else if (level.id === 'meadow-02') {
      this.add.image(x - 85, 612, 'env-orchard-crown').setScale(0.26).setDepth(4).setAlpha(0.56).setTint(theme.color);
      this.add.image(x + 92, 622, 'env-root-overhang').setScale(0.27).setDepth(4).setAlpha(0.48).setTint(theme.accent);
    } else if (level.id === 'meadow-03') {
      this.add.image(x - 90, 626, 'env-moon-reed').setScale(0.34).setDepth(4).setAlpha(0.52).setTint(theme.color);
      this.add.image(x + 82, 628, 'env-pond-ripple').setScale(0.34).setDepth(4).setAlpha(0.34).setTint(theme.accent);
    } else if (level.id === 'meadow-04') {
      this.add.image(x - 80, 622, 'env-fallen-dream-lantern').setScale(0.32).setDepth(4).setAlpha(0.5).setTint(theme.accent);
      this.add.image(x + 76, 628, 'env-corrupt-root-accent').setScale(0.25).setDepth(4).setAlpha(0.36).setTint(0x0b0713);
    } else {
      this.add.image(x - 74, 622, 'env-root-lattice').setScale(0.26).setDepth(4).setAlpha(0.46).setTint(theme.accent);
      this.add.image(x + 82, 620, 'env-memory-flower').setScale(0.3).setDepth(4).setAlpha(0.5).setTint(theme.color);
    }
    if (complete) {
      const petal = this.add.image(x, 486, 'env-memory-flower').setScale(0.19).setDepth(8).setAlpha(0.72).setTint(0xe6f3ef);
      this.tweens.add({ targets: petal, y: 474, angle: 8, duration: 1700 + offset * 120, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
  }

  createPlayer() {
    const spawn = this.state.hubSpawn || { x: 170, y: 580 };
    this.respawnPoint = { ...spawn };
    this.dying = false;
    this.player = this.add.container(spawn.x, spawn.y).setDepth(20);
    this.playerGlow = this.add.ellipse(0, 2, 46, 76, palette.lucid, 0.07);
    this.playerSprite = createPlayerSprite(this, 0, -18).setDisplaySize(112, 112);
    this.player.add([this.playerGlow, this.playerSprite]);
    this.playerAnimator = createPlayerAnimator(this, this.playerSprite);
    this.physics.add.existing(this.player);
    this.player.body.setSize(28, 68).setOffset(-14, -45).setCollideWorldBounds(true);
    this.player.body.setMaxVelocity(720, 900).setDragX(1500);
    this.physics.add.collider(this.player, this.solids);
  }

  createInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({ left: 'A', right: 'D', jump: 'SPACE', up: 'W', interact: 'E' });
    this.input.keyboard.on('keydown-E', () => this.tryEnterLevel());
    this.input.keyboard.on('keydown-ESC', () => this.returnToTitle());
  }

  update(time) {
    if (this.dying) return;
    const body = this.player.body;
    const grounded = body.blocked.down || body.touching.down;
    const left = this.cursors.left.isDown || this.keys.left.isDown;
    const right = this.cursors.right.isDown || this.keys.right.isDown;
    if (left) body.setVelocityX(-PLAYER_SPEED);
    else if (right) body.setVelocityX(PLAYER_SPEED);
    else body.setVelocityX(0);
    if (Phaser.Input.Keyboard.JustDown(this.keys.jump) || Phaser.Input.Keyboard.JustDown(this.keys.up)) {
      if (grounded) body.setVelocityY(-JUMP_SPEED);
    }
    this.playerFacing = left ? -1 : right ? 1 : this.playerFacing || 1;
    faceSprite(this.playerSprite, this.playerFacing);
    this.playerAnimator.set(selectPlayerAnimation(this, grounded, false, body.blocked.left || body.blocked.right), time, body.velocity.x);
    if (this.enforcePlayerWorldBounds({ bottom: 'lethal', bottomPadding: 8 })) {
      this.killPlayer('YOU FELL OUT OF THE MEADOW');
      return;
    }
    this.focusedPortal = this.levelPortals
      .filter((portal) => Phaser.Math.Distance.Between(this.player.x, this.player.y, portal.x, portal.y) < 145)
      .sort((a, b) => Math.abs(this.player.x - a.x) - Math.abs(this.player.x - b.x))[0];
    this.levelPortals.forEach((portal) => {
      if (portal.unlocked) portal.portal.setAlpha(portal === this.focusedPortal ? 0.9 : portal.complete ? 0.58 : 0.42);
    });
    this.updateHud();
  }

  tryEnterLevel() {
    if (!this.focusedPortal) return;
    if (!this.focusedPortal.unlocked) {
      this.playTone(110, 0.12);
      return;
    }
    this.state.hubSpawn = { x: this.focusedPortal.x - 80, y: 580 };
    this.state.location = this.focusedPortal.location;
    this.state.activeLevelId = this.focusedPortal.id;
    this.state.levelProgress = this.state.levelProgress || {};
    this.state.levelProgress[this.focusedPortal.id] = {};
    this.state.health = 100;
    this.state.lucid = 100;
    saveAuto(this.state);
    if (this.focusedPortal.index === 1) this.scene.start('MeadowJourneyLevelScene', { state: this.state });
    else if (this.focusedPortal.index === 5) this.scene.start('WorldOneBossScene', { state: this.state });
    else this.scene.start('WorldOneLevelScene', { state: this.state, levelId: this.focusedPortal.id });
  }

  createHud() {
    this.hud = document.querySelector('#hud');
    this.updateHud();
  }

  updateHud() {
    if (!this.hud) return;
    this.hud.innerHTML = `
      <div class="realm"><strong>The Quiet Meadow</strong><span>WORLD 1 HUB · ${hubLevels.filter((level) => this.state.completedLevels?.includes(level.id)).length}/5 LEVELS COMPLETE</span></div>
      <div class="ability">${this.state.worldOneComplete ? 'The meadow is awake. The road to the Sleeping City is open.' : 'Complete each remembered path to wake the next.'}</div>
      <div class="prompt">${this.focusedPortal
    ? this.focusedPortal.unlocked
      ? `E · ENTER LEVEL ${this.focusedPortal.index}: ${this.focusedPortal.title.toUpperCase()}`
      : `LEVEL ${this.focusedPortal.index} LOCKED · COMPLETE LEVEL ${this.focusedPortal.index - 1}`
    : 'A / D · EXPLORE  |  E · ENTER A PATH  |  ESC · MAIN MENU'}</div>
    `;
  }

  returnToTitle() {
    this.state.hubSpawn = { x: this.player.x, y: this.player.y };
    saveAuto(this.state);
    if (this.hud) this.hud.innerHTML = '';
    this.scene.start('TitleScene');
  }

  killPlayer(message) {
    if (this.dying) return;
    this.dying = true;
    this.player.body.setVelocity(0, 0);
    const text = this.add.text(640, 300, message, titleStyle(24, '#ffd7e7'))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(160);
    this.tweens.add({
      targets: text,
      alpha: 0,
      duration: 650,
      delay: 450,
      onComplete: () => {
        text.destroy();
        this.state.health = 100;
        this.player.setPosition(this.respawnPoint.x, this.respawnPoint.y);
        this.player.body.reset(this.respawnPoint.x, this.respawnPoint.y);
        this.player.body.setVelocity(0, 0);
        this.dying = false;
      },
    });
  }
}
