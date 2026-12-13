import Phaser from 'phaser';
import BaseScene from './BaseScene.js';
import { preloadSprites, createPlayerSprite } from '../assets/sprites.js';
import {
  createMonsterAnimator, createPlayerAnimator, faceSprite, flashActor, selectPlayerAnimation,
} from '../systems/actorAnimation.js';
import { worldOneBoss } from '../config/worldOneLevels.js';
import { migrateDreamState } from '../systems/dream.js';
import { saveAuto } from '../systems/save.js';
import { labelStyle, palette, textStyle, titleStyle } from '../ui/drawing.js';

const WORLD_WIDTH = 3100;
const PLAYER_SPEED = 280;
const JUMP_SPEED = 510;
const ANCHOR_ORDER = ['ROOT', 'MOON', 'HEART'];

export default class WorldOneBossScene extends BaseScene {
  constructor() {
    super('WorldOneBossScene');
  }

  init(data) {
    this.state = migrateDreamState(data.state);
    this.state.location = worldOneBoss.location;
    this.state.activeLevelId = worldOneBoss.id;
    this.state.health = 100;
    this.state.lucid = 100;
    this.bossHealth = worldOneBoss.health;
    this.bossPhase = 1;
    this.bossDefeated = false;
    this.bossExposedUntil = 0;
    this.bossInvulnerableUntil = 0;
    this.nextBossAttack = 0;
    this.levelComplete = false;
    this.memoryFound = false;
    this.dying = false;
    this.deathsThisRun = 0;
    this.successfulHits = 0;
    this.phaseTransitioning = false;
  }

  preload() {
    preloadSprites(this);
  }

  create() {
    super.create();
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, 720);
    this.drawWorld();
    this.createArena();
    this.createBoss();
    this.createPlayer();
    this.createInput();
    this.createHud();
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, 720);
    this.cameras.main.startFollow(this.player, true, 0.085, 0.085);
    this.cameras.main.setDeadzone(250, 130);
    this.showRoomTitle(worldOneBoss.title.toUpperCase(), worldOneBoss.subtitle);
    saveAuto(this.state);
    this.events.once('shutdown', () => {
      this.attackTimers?.forEach((timer) => timer?.remove(false));
      this.attackTimers = [];
      if (this.hud) this.hud.innerHTML = '';
    });
  }

  drawWorld() {
    const { colors } = worldOneBoss;
    this.add.rectangle(WORLD_WIDTH / 2, 360, WORLD_WIDTH, 720, colors.sky).setDepth(-20);
    this.add.rectangle(WORLD_WIDTH / 2, 500, WORLD_WIDTH, 440, colors.haze, 0.16).setDepth(-19);
    this.add.circle(2360, 150, 150, colors.accent, 0.18).setDepth(-17);
    for (let i = 0; i < 100; i += 1) {
      this.add.circle(
        Phaser.Math.Between(0, WORLD_WIDTH),
        Phaser.Math.Between(20, 440),
        Phaser.Math.FloatBetween(0.6, 2.2),
        colors.accent,
        Phaser.Math.FloatBetween(0.05, 0.34),
      ).setDepth(-18);
    }
    for (let x = 0; x < WORLD_WIDTH; x += 48) {
      this.add.line(x, 650, 0, 0, Phaser.Math.Between(-18, 18), -Phaser.Math.Between(70, 210), colors.accent, 0.16)
        .setLineWidth(4).setDepth(-4);
    }
    [
      [760, 610, 'env-resting-flower', 0.92, 0xe5fdff],
      [1320, 620, 'env-root-lattice', 0.7, 0xf4f2ec],
      [1740, 365, 'env-moonbeam-particles', 0.86, 0x63c9ea],
      [2160, 620, 'env-memory-flower', 0.78, 0x8fd6ae],
      [2740, 545, 'env-corrupt-root-accent', 0.82, 0xe3b4c6],
    ].forEach(([x, y, key, scale, tint]) => {
      this.add.image(x, y, key).setScale(scale).setDepth(-3).setAlpha(0.22).setTint(tint);
    });
    [
      [1280, 560, 210, 92, 0xf4f2ec],
      [1740, 455, 190, 110, 0x63c9ea],
      [2160, 575, 230, 105, 0x8fd6ae],
    ].forEach(([x, y, w, h, tint]) => {
      this.add.ellipse(x, y, w, h, tint, 0.055).setDepth(-5);
    });
    this.add.rectangle(980, 560, 38, 210, colors.accent, 0.08).setDepth(-5);
    this.add.text(980, 438, 'ENTER THE HEART', labelStyle(8, '#eadce4')).setOrigin(0.5).setAlpha(0.28).setDepth(-3);
  }

  createArena() {
    const { colors } = worldOneBoss;
    this.solids = this.physics.add.staticGroup();
    [
      [0, 640, 980, 80],
      [1010, 640, 2090, 80],
      [1250, 500, 180, 18],
      [1640, 430, 180, 18],
      [2040, 520, 180, 18],
      [2450, 430, 180, 18],
    ].forEach(([x, y, width, height]) => {
      const platform = this.add.rectangle(x + width / 2, y + height / 2, width, height, colors.ground, 0.012)
        .setStrokeStyle(1, colors.accent, 0).setDepth(1);
      this.physics.add.existing(platform, true);
      this.solids.add(platform);
      this.createArenaPlatformVisual(platform, { x, y, width, height });
    });

    this.pit = this.add.rectangle(995, 695, 30, 30, colors.hazard, 0.78).setDepth(3);
    this.physics.add.existing(this.pit, true);
    this.hazards = this.physics.add.staticGroup();
    this.hazards.add(this.pit);

    this.checkpoint = this.add.circle(820, 585, 14, 0xe5fdff, 0.9).setDepth(6);
    this.add.circle(820, 585, 44, 0xe5fdff, 0.08).setDepth(5);
    this.add.text(820, 525, 'BOSS RESTING FLOWER', labelStyle(9, '#e0f5ef')).setOrigin(0.5).setDepth(6);

    this.anchorObjects = [
      this.createAnchor(1280, 555, 'ROOT', 'REVEAL ROOT', 0xf4f2ec),
      this.createAnchor(1740, 485, 'MOON', 'PULL MOON', 0x63c9ea),
      this.createAnchor(2160, 575, 'HEART', 'CALM HEART', 0x8fd6ae),
    ];
    this.anchorTerritories = [
      this.add.ellipse(1280, 594, 360, 120, 0xf4f2ec, 0.075).setDepth(4),
      this.add.ellipse(1740, 485, 320, 150, 0x63c9ea, 0.07).setDepth(4),
      this.add.ellipse(2160, 602, 390, 130, 0x8fd6ae, 0.075).setDepth(4),
    ];
    this.anchorTerritories.forEach((territory, index) => {
      territory.key = ANCHOR_ORDER[index];
      territory.baseAlpha = territory.alpha;
    });

    this.exit = this.add.star(2920, 545, 8, 28, 62, 0xd9edf0, 0.12)
      .setStrokeStyle(4, 0xd9edf0, 0.72).setDepth(7);
    this.exitLabel = this.add.text(2920, 455, 'WORLD 1 DREAM FRACTURE', labelStyle(9, '#d9edf0'))
      .setOrigin(0.5).setDepth(8).setAlpha(0.28);
    this.tweens.add({ targets: this.exit, angle: 360, scale: 1.1, duration: 2800, yoyo: true, repeat: -1 });

    this.projectiles = this.physics.add.group({ allowGravity: false });
    this.addGroup = this.physics.add.group({ allowGravity: true });
    this.attackTimers = [];
    this.physics.add.collider(this.addGroup, this.solids);
  }

  createArenaPlatformVisual(platform, def) {
    const { colors } = worldOneBoss;
    const key = def.height > 40 ? 'env-moonlit-hill-dirt-ridge' : 'env-moonlit-hill-dirt-flat';
    const texture = this.textures.get(key);
    const source = texture?.source?.[0];
    const sourceWidth = source?.width || 320;
    const sourceHeight = source?.height || 180;
    const targetHeight = def.height > 40 ? 142 : 86;
    const scale = targetHeight / sourceHeight;
    const chunkWidth = sourceWidth * scale;
    const visualGutter = def.height > 40 ? 42 : 28;
    const visualX = def.x - visualGutter;
    const visualWidth = def.width + visualGutter * 2;
    for (let offset = 0; offset < visualWidth; offset += chunkWidth) {
      const visibleWidth = Math.min(chunkWidth, visualWidth - offset);
      const visual = this.add.image(visualX + offset, def.y + def.height + 14, key)
        .setOrigin(0, 1)
        .setScale(scale)
        .setDepth(def.height > 40 ? 1.3 : 2.6)
        .setTint(colors.accent)
        .setAlpha(def.height > 40 ? 0.82 : 0.72);
      visual.setCrop(0, 0, Math.max(1, Math.floor(visibleWidth / scale)), sourceHeight);
    }
    if (def.width > 170) {
      ['env-moonlit-hill-dirt-left-cap', 'env-moonlit-hill-dirt-right-cap'].forEach((capKey, index) => {
        const cap = this.add.image(index === 0 ? def.x - 18 : def.x + def.width + 18, def.y + def.height + 14, capKey)
          .setOrigin(index === 0 ? 0 : 1, 1)
          .setDisplaySize(def.height > 40 ? 160 : 92, targetHeight * (def.height > 40 ? 0.92 : 0.78))
          .setDepth(def.height > 40 ? 1.35 : 2.65)
          .setTint(colors.accent)
          .setAlpha(def.height > 40 ? 0.7 : 0.58);
        if (index === 1) cap.setFlipX(true);
      });
    }
  }

  createAnchor(x, y, key, label, color) {
    const ring = this.add.circle(x, y, 23, 0x070510, 0.9).setStrokeStyle(4, color, 0.65).setDepth(6);
    const core = this.add.circle(x, y, 7, color, 0.85).setDepth(7);
    const text = this.add.text(x, y - 40, label, labelStyle(8, '#eee8f6')).setOrigin(0.5).setDepth(7).setAlpha(0.24);
    this.tweens.add({ targets: ring, scale: 1.2, alpha: 0.45, duration: 1050, yoyo: true, repeat: -1 });
    return { x, y, key, label, color, ring, core, text };
  }

  createBoss() {
    this.boss = this.add.container(2570, 390).setDepth(18);
    this.bossAura = this.add.circle(0, 0, 116, 0xb74068, 0.12);
    this.bossSprite = this.add.image(0, 0, 'sprite-watcher').setDisplaySize(190, 158);
    this.bossCrown = this.add.star(0, -86, 7, 24, 54, 0xe2bdca, 0.34).setStrokeStyle(2, 0xf4dce4, 0.55);
    this.boss.add([this.bossAura, this.bossSprite, this.bossCrown]);
    this.physics.add.existing(this.boss);
    this.boss.body.setAllowGravity(false).setImmovable(true).setSize(150, 105).setOffset(-75, -52);
  }

  createPlayer() {
    this.respawnPoint = { x: 820, y: 545 };
    this.player = this.add.container(140, 560).setDepth(20);
    this.playerGlow = this.add.ellipse(0, 2, 46, 76, palette.lucid, 0.08);
    this.playerSprite = createPlayerSprite(this, 0, -18).setDisplaySize(112, 112);
    this.player.add([this.playerGlow, this.playerSprite]);
    this.playerAnimator = createPlayerAnimator(this, this.playerSprite);
    this.physics.add.existing(this.player);
    this.player.body.setSize(28, 68).setOffset(-14, -45).setCollideWorldBounds(true);
    this.player.body.setMaxVelocity(720, 900).setDragX(1500);
    this.physics.add.collider(this.player, this.solids, this.onLand, null, this);
    this.physics.add.overlap(this.player, this.hazards, () => this.killPlayer('THE ROOTS DRAG YOU UNDER'), null, this);
    this.physics.add.overlap(this.player, this.projectiles, (_player, projectile) => {
      const damage = projectile.damage || 18;
      projectile.destroy();
      this.hurtPlayer(damage);
    });
    this.physics.add.overlap(this.player, this.addGroup, (_player, enemy) => this.hitAddOrPlayer(enemy), null, this);
    this.physics.add.overlap(this.player, this.boss, () => this.hitBossOrPlayer(), null, this);
  }

  createInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      left: 'A', right: 'D', up: 'W', down: 'S', jump: 'SPACE', lucid: 'Q', manipulate: 'E', dash: 'X',
    });
    this.input.keyboard.on('keydown-X', () => this.dash());
    this.input.keyboard.on('keydown-E', () => this.activateAnchorOrExit());
    this.input.keyboard.on('keydown-ESC', () => this.abandonLevel());
  }

  update(time) {
    if (this.dying || this.levelComplete) return;
    this.updateMovement(time);
    this.updateLucid();
    this.updateBoss(time);
    this.updateAdds(time);
    this.updateProjectiles();
    this.updateHud();
    if (this.player.x > 1040) this.bossAwake = true;
    if (this.enforcePlayerWorldBounds({ bottom: 'lethal' })) this.killPlayer('YOU FELL BENEATH THE HEART');
  }

  updateMovement(time) {
    const body = this.player.body;
    const grounded = body.blocked.down || body.touching.down;
    const againstWall = body.blocked.left || body.blocked.right;
    const left = this.cursors.left.isDown || this.keys.left.isDown;
    const right = this.cursors.right.isDown || this.keys.right.isDown;
    if (!this.isDashing) {
      if (left) body.setVelocityX(-PLAYER_SPEED);
      else if (right) body.setVelocityX(PLAYER_SPEED);
      else body.setVelocityX(0);
    }
    const jumpPressed = Phaser.Input.Keyboard.JustDown(this.keys.jump) || Phaser.Input.Keyboard.JustDown(this.keys.up);
    if (jumpPressed && grounded) body.setVelocityY(-JUMP_SPEED);
    else if (jumpPressed && againstWall) {
      body.setVelocityY(-JUMP_SPEED * 0.92);
      body.setVelocityX(body.blocked.left ? 360 : -360);
    }
    this.playerFacing = left ? -1 : right ? 1 : this.playerFacing || 1;
    faceSprite(this.playerSprite, this.playerFacing);
    if (grounded) this.canDash = true;
    if (this.isDashing && time > this.dashEndsAt) {
      this.isDashing = false;
      body.setAllowGravity(true);
    }
    this.playerAnimator.set(selectPlayerAnimation(this, grounded, false, againstWall), time, body.velocity.x);
  }

  dash() {
    if (!this.canDash || this.dying || this.levelComplete) return;
    const horizontal = (this.keys.left.isDown || this.cursors.left.isDown ? -1 : 0)
      + (this.keys.right.isDown || this.cursors.right.isDown ? 1 : 0);
    const vertical = (this.keys.up.isDown || this.cursors.up.isDown ? -1 : 0)
      + (this.keys.down.isDown || this.cursors.down.isDown ? 1 : 0);
    const direction = new Phaser.Math.Vector2(horizontal || (vertical ? 0 : this.playerFacing || 1), vertical).normalize();
    this.playerDashDirection = { x: direction.x, y: direction.y };
    if (direction.x) this.playerFacing = direction.x < 0 ? -1 : 1;
    this.canDash = false;
    this.isDashing = true;
    this.dashEndsAt = this.time.now + 190;
    this.player.body.setAllowGravity(false).setVelocity(direction.x * 670, direction.y * 670);
    this.playTone(520, 0.13, 0.05);
  }

  updateLucid() {
    this.lucidActive = this.keys.lucid.isDown && this.state.lucid > 0.1;
    if (this.lucidActive) this.state.lucid = Math.max(0, this.state.lucid - 0.18);
    else this.state.lucid = Math.min(100, this.state.lucid + 0.22);
    this.playerGlow.setAlpha(this.lucidActive ? 0.25 : 0.06);
    this.focusedAnchor = this.anchorObjects
      .filter((anchor) => Phaser.Math.Distance.Between(this.player.x, this.player.y, anchor.x, anchor.y) < 185)
      .sort((a, b) => Math.abs(this.player.x - a.x) - Math.abs(this.player.x - b.x))[0];
    const expected = ANCHOR_ORDER[this.successfulHits % ANCHOR_ORDER.length];
    this.anchorObjects.forEach((anchor) => {
      const correct = anchor.key === expected && !this.bossDefeated;
      anchor.ring.setStrokeStyle(correct ? 5 : 3, anchor.color, correct ? 0.95 : 0.32);
      anchor.text.setAlpha(correct ? 0.82 : anchor === this.focusedAnchor && this.lucidActive ? 0.72 : 0.2);
    });
    this.anchorTerritories?.forEach((territory) => {
      const correct = territory.key === expected && !this.bossDefeated;
      territory.setAlpha(correct ? 0.2 + Math.sin(this.time.now / 220) * 0.05 : territory.baseAlpha);
    });
  }

  activateAnchorOrExit() {
    if (this.bossDefeated && Phaser.Math.Distance.Between(this.player.x, this.player.y, this.exit.x, this.exit.y) < 115) {
      if (this.memoryFound) this.completeLevel();
      else this.showMessage('THE WARDEN LEFT A MEMORY BEHIND', 800);
      return;
    }
    if (!this.bossAwake || this.bossDefeated) return;
    if (!this.lucidActive || !this.focusedAnchor) {
      this.showMessage('HOLD Q NEAR THE GLOWING BOSS ANCHOR', 650);
      return;
    }
    const expected = ANCHOR_ORDER[this.successfulHits % ANCHOR_ORDER.length];
    if (this.focusedAnchor.key !== expected) {
      this.showMessage(`THE WARDEN RESISTS · SEEK ${expected}`, 700);
      return;
    }
    const travelAllowance = Math.max(0, this.boss.x - this.focusedAnchor.x) * 3.5;
    const exposure = Math.max(this.deathsThisRun >= 3 ? 4500 : 3600, travelAllowance);
    this.channelingUntil = this.time.now + 520;
    this.bossExposedUntil = this.time.now + exposure;
    this.nextBossAttack = this.bossExposedUntil + 1100;
    this.bossAura.setFillStyle(0xe7f7f2, 0.32);
    this.bossCrown.setFillStyle(0xf5f0db, 0.78);
    this.showMessage(`${this.focusedAnchor.label} · THE HEART OPENS`, 850);
    this.projectiles.clear(true, true);
    this.playTone(680, 0.25);
  }

  updateBoss(time) {
    if (!this.bossAwake || this.bossDefeated || this.phaseTransitioning) return;
    this.boss.y = 390 + Math.sin(time / Math.max(440, 760 - this.bossPhase * 90)) * 92;
    this.boss.body.updateFromGameObject();
    const exposed = time < this.bossExposedUntil;
    this.bossAura.setScale(1 + Math.sin(time / 260) * 0.14).setAlpha(exposed ? 0.34 : 0.1 + this.bossPhase * 0.03);
    this.bossSprite.setTint(exposed ? 0xdffcf5 : 0xffffff);
    if (!exposed && time > this.nextBossAttack) {
      const intervals = [0, 1750, 1450, 1200];
      this.nextBossAttack = time + intervals[this.bossPhase];
      if (this.bossPhase === 1) this.telegraphAimedOrb(1);
      else if (this.bossPhase === 2) this.telegraphAimedOrb(2);
      else if (this.successfulHits % 2) this.telegraphLaneSweep();
      else this.telegraphAimedOrb(2);
    }
  }

  telegraphAimedOrb(count) {
    const line = this.add.line(0, 0, this.boss.x, this.boss.y, this.player.x, this.player.y, 0xf0a0b8, 0.42)
      .setOrigin(0).setDepth(14).setLineWidth(2);
    this.tweens.add({ targets: line, alpha: 0, duration: 600, onComplete: () => line.destroy() });
    for (let index = 0; index < count; index += 1) {
      const timer = this.time.delayedCall(600 + index * 280, () => {
        if (this.dying || this.bossDefeated || this.time.now < this.bossExposedUntil) return;
        this.fireBossProjectile(index - (count - 1) / 2);
      });
      this.attackTimers.push(timer);
    }
  }

  fireBossProjectile(spread = 0) {
    const projectile = this.add.circle(this.boss.x - 55, this.boss.y, 10, worldOneBoss.colors.hazard, 0.92).setDepth(15);
    this.physics.add.existing(projectile);
    projectile.body.setAllowGravity(false);
    projectile.damage = [0, 16, 18, 20][this.bossPhase];
    const speed = [0, 230, 255, 275][this.bossPhase];
    const velocity = new Phaser.Math.Vector2(this.player.x - projectile.x, this.player.y - projectile.y)
      .normalize().rotate(spread * 0.16).scale(speed);
    projectile.body.setVelocity(velocity.x, velocity.y);
    this.projectiles.add(projectile);
    this.playTone(70, 0.16, 0.05);
  }

  telegraphLaneSweep() {
    const laneY = this.player.y > 500 ? 600 : 420;
    const warning = this.add.rectangle(2050, laneY, 1900, 90, worldOneBoss.colors.hazard, 0.12)
      .setStrokeStyle(3, worldOneBoss.colors.hazard, 0.66).setDepth(13);
    this.tweens.add({ targets: warning, alpha: 0.35, duration: 300, yoyo: true, repeat: 2 });
    const timer = this.time.delayedCall(900, () => {
      warning.destroy();
      if (this.dying || this.bossDefeated || this.time.now < this.bossExposedUntil) return;
      const sweep = this.add.rectangle(1120, laneY, 520, 70, worldOneBoss.colors.hazard, 0.8).setDepth(15);
      this.physics.add.existing(sweep);
      sweep.body.setAllowGravity(false).setVelocityX(720);
      sweep.damage = 30;
      this.projectiles.add(sweep);
    });
    this.attackTimers.push(timer);
  }

  updateProjectiles() {
    this.projectiles.children.each((projectile) => {
      if (!projectile.active) return;
      if (projectile.x < 900 || projectile.x > 3150 || projectile.y < -80 || projectile.y > 780) projectile.destroy();
    });
  }

  hitBossOrPlayer() {
    if (!this.bossAwake || this.bossDefeated || this.phaseTransitioning
      || this.time.now < this.bossInvulnerableUntil) return;
    if (!this.isDashing) {
      this.hurtPlayer(24);
      return;
    }
    if (this.time.now >= this.bossExposedUntil) {
      this.showMessage('THE HEART IS SEALED · USE THE GLOWING ANCHOR', 650);
      this.player.body.setVelocityX(-520);
      return;
    }
    this.bossInvulnerableUntil = this.time.now + 700;
    this.bossExposedUntil = 0;
    this.bossHealth -= 1;
    this.successfulHits += 1;
    this.projectiles.clear(true, true);
    if (this.deathsThisRun >= 2 || this.successfulHits % ANCHOR_ORDER.length === 0) this.addGroup.clear(true, true);
    this.player.body.setVelocityX(-520);
    this.cameras.main.shake(180, 0.02);
    this.boss.setAlpha(0.22);
    this.time.delayedCall(140, () => this.boss?.active && this.boss.setAlpha(1));
    this.playTone(55, 0.3, 0.075);
    this.showMessage(`${worldOneBoss.bossName} · ${this.bossHealth}/${worldOneBoss.health}`, 600);
    if (this.bossHealth <= 0) {
      this.defeatBoss();
      return;
    }
    const nextPhase = this.bossHealth <= 4 ? 3 : this.bossHealth <= 8 ? 2 : 1;
    if (nextPhase !== this.bossPhase) this.beginPhase(nextPhase);
    else this.nextBossAttack = this.time.now + 1100;
  }

  beginPhase(phase) {
    this.phaseTransitioning = true;
    this.bossPhase = phase;
    this.projectiles.clear(true, true);
    this.showMessage(`PHASE ${phase} · ${phase === 2 ? 'THE WARDEN ANTICIPATES' : 'THE MEADOW REMEMBERS'}`, 1400);
    this.cameras.main.flash(450, 170, 65, 95);
    this.spawnPhaseAdds(phase);
    this.time.delayedCall(1800, () => {
      this.phaseTransitioning = false;
      this.nextBossAttack = this.time.now + 900;
    });
  }

  spawnPhaseAdds(phase) {
    const defs = phase === 2
      ? [{ x: 1450, type: 'faceless', health: this.deathsThisRun >= 2 ? 1 : 2, damage: 22, speed: 82 }]
      : [
        { x: 1420, type: 'hand', health: this.deathsThisRun >= 2 ? 1 : 2, damage: 28, speed: 90, leap: true },
        { x: 1950, type: 'eyes', health: this.deathsThisRun >= 2 ? 1 : 2, damage: 18, speed: 0, ranged: true },
      ];
    defs.forEach((def) => {
      const enemy = this.add.container(def.x, 565).setDepth(10);
      const sizes = { faceless: [52, 72], hand: [68, 68], eyes: [76, 62] };
      const sprite = this.add.image(0, 0, `sprite-${def.type}`).setDisplaySize(...sizes[def.type]);
      enemy.add(sprite);
      enemy.sprite = sprite;
      this.physics.add.existing(enemy);
      enemy.body.setSize(36, 58).setOffset(-18, -29).setCollideWorldBounds(true);
      enemy.enemyType = def.type;
      enemy.health = def.health;
      enemy.damage = def.damage;
      enemy.speed = def.speed;
      enemy.definition = def;
      enemy.nextAttack = this.time.now + 1000;
      enemy.animator = createMonsterAnimator(this, enemy, sprite, def.type);
      this.addGroup.add(enemy);
    });
  }

  updateAdds(time) {
    this.addGroup.children.each((enemy) => {
      if (!enemy.active) return;
      const dx = this.player.x - enemy.x;
      if (enemy.definition.ranged) {
        enemy.body.setVelocityX(0);
        if (time > enemy.nextAttack) {
          enemy.nextAttack = time + 2400;
          this.telegraphAddShot(enemy);
        }
      } else {
        enemy.body.setVelocityX(Math.sign(dx) * enemy.speed);
        if (enemy.definition.leap && enemy.body.blocked.down && time > enemy.nextAttack) {
          enemy.nextAttack = time + 1800;
          enemy.body.setVelocity(Math.sign(dx) * 170, -380);
        }
      }
      faceSprite(enemy.sprite, enemy.body.velocity.x);
      enemy.animator.set(enemy.animationState === 'hurt' ? 'hurt' : 'attack', time);
    });
  }

  telegraphAddShot(enemy) {
    const warning = this.add.circle(enemy.x, enemy.y, 42, 0xe76572, 0.08).setStrokeStyle(3, 0xe76572, 0.72).setDepth(12);
    this.tweens.add({ targets: warning, scale: 1.5, alpha: 0, duration: 520, onComplete: () => warning.destroy() });
    const timer = this.time.delayedCall(520, () => {
      if (!enemy?.active || this.dying) return;
      const projectile = this.add.circle(enemy.x, enemy.y, 8, 0xe76572, 0.9).setDepth(14);
      this.physics.add.existing(projectile);
      projectile.body.setAllowGravity(false);
      projectile.damage = 14;
      const velocity = new Phaser.Math.Vector2(this.player.x - enemy.x, this.player.y - enemy.y).normalize().scale(220);
      projectile.body.setVelocity(velocity.x, velocity.y);
      this.projectiles.add(projectile);
    });
    this.attackTimers.push(timer);
  }

  hitAddOrPlayer(enemy) {
    if (!enemy.active || this.dying) return;
    if (this.isDashing) {
      if (this.time.now < (enemy.invulnerableUntil || 0)) return;
      enemy.invulnerableUntil = this.time.now + 340;
      enemy.health -= 1;
      flashActor(this, enemy);
      enemy.body.setVelocity(Math.sign(enemy.x - this.player.x) * 320, -220);
      if (enemy.health <= 0) enemy.destroy();
      return;
    }
    this.hurtPlayer(enemy.damage);
  }

  hurtPlayer(amount) {
    if (this.time.now < (this.invulnerableUntil || 0) || this.dying) return;
    this.invulnerableUntil = this.time.now + 1000;
    this.playerHurtUntil = this.time.now + 260;
    this.state.health = Math.max(0, this.state.health - amount);
    this.player.body.setVelocity(-Math.sign(this.player.body.velocity.x || 1) * 300, -300);
    this.cameras.main.shake(180, 0.014);
    this.playTone(78, 0.2, 0.06);
    if (this.state.health <= 0) this.killPlayer('THE WARDEN CLOSES ITS HAND');
  }

  defeatBoss() {
    this.bossDefeated = true;
    this.projectiles.clear(true, true);
    this.addGroup.clear(true, true);
    this.boss.body.enable = false;
    this.tweens.add({
      targets: this.boss,
      alpha: 0,
      scale: 2.4,
      duration: 1300,
      onComplete: () => this.boss.setVisible(false),
    });
    this.memory = this.add.star(2680, 515, 7, 12, 30, 0xf0d9e3, 0.9).setDepth(18);
    this.physics.add.existing(this.memory, true);
    this.physics.add.overlap(this.player, this.memory, () => this.collectBossMemory(), null, this);
    this.exit.setFillStyle(0xd9edf0, 0.74);
    this.exitLabel.setAlpha(0.9);
    this.showMessage('THE BRIAR WARDEN REMEMBERS HOW TO RELEASE YOU', 1800);
    this.cameras.main.flash(700, 230, 210, 220);
  }

  collectBossMemory() {
    if (!this.memory?.active || this.memoryFound) return;
    this.memoryFound = true;
    this.memory.destroy();
    this.state.health = 100;
    this.state.lucid = 100;
    this.showMessage('MEMORY PETAL · YOU WERE NEVER MEANT TO STAY ASLEEP', 1800);
  }

  killPlayer(reason) {
    if (this.dying || this.levelComplete) return;
    this.dying = true;
    this.deathsThisRun += 1;
    this.state.meadowDeaths = (this.state.meadowDeaths || 0) + 1;
    this.state.health = 0;
    this.isDashing = false;
    this.player.body.setVelocity(0, 0).setAllowGravity(false).enable = false;
    this.clearAttackTimers();
    this.projectiles.clear(true, true);
    this.addGroup.clear(true, true);
    this.playerAnimator?.set('death', this.time.now);
    this.cameras.main.shake(240, 0.018);
    this.deathText = this.add.text(640, 300, reason, titleStyle(36, '#f0dbe2'))
      .setOrigin(0.5).setScrollFactor(0).setDepth(300).setAlpha(0);
    this.deathSubtext = this.add.text(640, 352, 'THE BOSS RESTING FLOWER REMEMBERS YOU', labelStyle(10, '#c8b8ca'))
      .setOrigin(0.5).setScrollFactor(0).setDepth(300).setAlpha(0);
    this.tweens.add({ targets: [this.deathText, this.deathSubtext], alpha: 1, duration: 260 });
    this.cameras.main.fadeOut(650, 12, 7, 18);
    this.time.delayedCall(850, () => this.respawnPlayer());
  }

  respawnPlayer() {
    this.state.health = 100;
    this.state.lucid = 100;
    this.bossHealth = worldOneBoss.health;
    this.bossPhase = 1;
    this.successfulHits = 0;
    this.bossExposedUntil = 0;
    this.phaseTransitioning = false;
    this.bossDefeated = false;
    this.boss.setVisible(true).setAlpha(1).setScale(1);
    this.boss.body.enable = true;
    this.clearAttackTimers();
    this.player.setPosition(this.respawnPoint.x, this.respawnPoint.y).setAlpha(1);
    this.player.body.enable = true;
    this.player.body.setAllowGravity(true).setVelocity(0, 0);
    this.deathText?.destroy();
    this.deathSubtext?.destroy();
    this.cameras.main.fadeIn(450, 8, 7, 16);
    this.invulnerableUntil = this.time.now + 900;
    this.nextBossAttack = this.time.now + 1400;
    this.dying = false;
    saveAuto(this.state);
  }

  clearAttackTimers() {
    this.attackTimers?.forEach((timer) => timer?.remove(false));
    this.attackTimers = [];
  }

  onLand() {
    if (!this.isDashing) this.canDash = true;
  }

  completeLevel() {
    if (this.levelComplete) return;
    this.levelComplete = true;
    this.state.completedLevels = [...new Set([...(this.state.completedLevels || []), worldOneBoss.id])];
    this.state.memoryPetals = [...new Set([...(this.state.memoryPetals || []), worldOneBoss.id])];
    this.state.worldOneComplete = true;
    this.state.location = 'hub';
    this.state.activeLevelId = null;
    this.state.hubSpawn = { x: 2520, y: 580 };
    this.state.health = 100;
    this.state.lucid = 100;
    saveAuto(this.state);
    this.player.body.setVelocity(0, 0).setAllowGravity(false);
    this.showMessage('WORLD 1 COMPLETE · RETURNING TO THE QUIET MEADOW', 1900);
    this.time.delayedCall(1800, () => this.scene.start('MeadowHubScene', { state: this.state }));
  }

  abandonLevel() {
    if (this.dying || this.levelComplete) return;
    this.state.location = 'hub';
    this.state.activeLevelId = null;
    saveAuto(this.state);
    this.scene.start('MeadowHubScene', { state: this.state });
  }

  createHud() {
    this.hud = document.querySelector('#hud');
    this.updateHud();
  }

  updateHud() {
    if (!this.hud) return;
    const expected = ANCHOR_ORDER[this.successfulHits % ANCHOR_ORDER.length];
    const bossStatus = this.bossDefeated ? 'DEFEATED' : `${this.bossHealth}/${worldOneBoss.health} · PHASE ${this.bossPhase}`;
    const health = Phaser.Math.Clamp(this.state.health ?? 0, 0, 100);
    const lucid = Phaser.Math.Clamp(this.state.lucid ?? 0, 0, 100);
    const bossHealth = Phaser.Math.Clamp((this.bossHealth / worldOneBoss.health) * 100, 0, 100);
    this.hud.innerHTML = `
      <div class="hud-top">
        <div class="hud-row"><span>Health</span><div class="meter health"><i style="width:${health}%"></i></div></div>
        <div class="hud-row"><span>Lucid</span><div class="meter lucid"><i style="width:${lucid}%"></i></div></div>
        <div class="boss-meter"><span>${worldOneBoss.bossName}</span><i style="width:${bossHealth}%"></i></div>
      </div>
      <div class="realm"><strong>${worldOneBoss.title}</strong><span>${bossStatus} · DEATHS ${this.deathsThisRun}</span></div>
      <div class="ability">Boss rule · activate the glowing anchor, then dash through the open heart</div>
      <div class="prompt">${this.getObjective(expected)}</div>
    `;
  }

  getObjective(expected) {
    if (this.bossDefeated && !this.memoryFound) return 'RECOVER THE WARDEN MEMORY PETAL';
    if (this.bossDefeated) return 'PRESS E AT THE WORLD 1 DREAM FRACTURE';
    if (!this.bossAwake) return 'CROSS THE LAST RESTING FLOWER · ENTER THE HEART';
    if (this.time.now < this.bossExposedUntil) return 'THE HEART IS OPEN · DASH THROUGH THE BRIAR WARDEN';
    return `HOLD Q + E AT THE ${expected} ANCHOR · EXPOSE THE HEART`;
  }

  showMessage(text, duration = 900) {
    this.message?.destroy();
    this.message = this.add.text(640, 392, text, labelStyle(11, '#f2e3e9'))
      .setOrigin(0.5).setScrollFactor(0).setDepth(250).setAlpha(0);
    this.tweens.add({
      targets: this.message,
      alpha: 1,
      duration: 180,
      hold: duration,
      yoyo: true,
      onComplete: () => this.message?.destroy(),
    });
  }

  showRoomTitle(title, subtitle) {
    const heading = this.add.text(640, 255, title, titleStyle(44, '#f2dde5')).setOrigin(0.5).setScrollFactor(0).setDepth(220).setAlpha(0);
    const sub = this.add.text(640, 320, subtitle, textStyle(12, '#d4b7c2')).setOrigin(0.5).setScrollFactor(0).setDepth(220).setAlpha(0);
    this.tweens.add({ targets: [heading, sub], alpha: 1, duration: 550, hold: 1100, yoyo: true });
  }
}
