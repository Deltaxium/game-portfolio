export const PLAYER_POSES = {
  idle: { sx: 1, sy: 1, y: -18, angle: 0 },
  run: { sx: 1, sy: 1, y: -18, angle: -2 },
  crouch: { sx: 1, sy: 1, y: -15, angle: 0 },
  rise: { sx: 1, sy: 1, y: -22, angle: -2 },
  fall: { sx: 1, sy: 1, y: -16, angle: 1 },
  wall: { sx: 1, sy: 1, y: -18, angle: -3 },
  dash: { sx: 1, sy: 1, y: -18, angle: -4 },
  grapple: { sx: 1, sy: 1, y: -21, angle: -3 },
  swim: { sx: 1, sy: 1, y: -16, angle: 1 },
  hurt: { sx: 1, sy: 1, y: -19, angle: 5 },
  death: { sx: 1, sy: 1, y: -16, angle: 0 },
  channel: { sx: 1, sy: 1, y: -19, angle: 0 },
};

const PLAYER_FRAME_ANIMS = {
  idle: { frames: [0, 1, 2, 3, 4, 5, 6, 7], frameRate: 8, repeat: -1 },
  'idle-side': { texture: 'sprite-player-side-idle-sheet', frames: [0, 1, 2, 3, 4, 5, 6, 7], frameRate: 8, repeat: -1 },
  'idle-back': { texture: 'sprite-player-back-idle-sheet', frames: [0, 1, 2, 3, 4, 5, 6, 7], frameRate: 8, repeat: -1 },
  run: { frames: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19], frameRate: 12, repeat: -1 },
  'run-side': { texture: 'sprite-player-side-run-sheet', frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], frameRate: 15, repeat: -1 },
  'run-start-side': { texture: 'sprite-player-side-run-start-sheet', frames: [0, 1, 2, 3], frameRate: 14, repeat: 0 },
  'run-to-jump-side': { texture: 'sprite-player-side-run-to-jump-sheet', frames: [0, 1, 2, 3, 4], frameRate: 18, repeat: 0 },
  'rise-side': { texture: 'sprite-player-side-jump-sheet', frames: [0, 1, 2, 3, 4, 5], frameRate: 12, repeat: 0 },
  'rise-to-fall-side': { texture: 'sprite-player-side-rise-to-fall-sheet', frames: [0, 1, 2, 3, 4], frameRate: 14, repeat: 0 },
  'fall-side': { texture: 'sprite-player-side-fall-sheet', frames: [0, 1, 2, 3, 4, 5, 4, 3, 2, 1], frameRate: 12, repeat: -1 },
  'land-side': { texture: 'sprite-player-side-land-sheet', frames: [0, 1, 2, 3], frameRate: 16, repeat: 0 },
  'dash-side': { texture: 'sprite-player-side-dash-sheet', frames: [0, 1, 2, 3, 2, 1], frameRate: 18, repeat: -1 },
  'dash-up-diag': { texture: 'sprite-player-up-diag-dash-sheet', frames: [0, 1, 2, 3, 2, 1], frameRate: 18, repeat: -1 },
  'dash-up': { texture: 'sprite-player-up-dash-sheet', frames: [0, 1, 2, 3, 2, 1], frameRate: 18, repeat: -1 },
  'dash-down-diag': { texture: 'sprite-player-down-diag-dash-sheet', frames: [0, 1, 2, 3, 2, 1], frameRate: 18, repeat: -1 },
  'dash-down': { texture: 'sprite-player-down-dash-sheet', frames: [0, 1, 2, 3, 2, 1], frameRate: 18, repeat: -1 },
  'wall-side': { texture: 'sprite-player-side-wall-sheet', frames: [0, 1, 2, 3], frameRate: 10, repeat: -1 },
  'channel-side': { texture: 'sprite-player-side-channel-sheet', frames: [0, 1, 2, 3, 4, 5], frameRate: 12, repeat: 0 },
  'hurt-side': { texture: 'sprite-player-side-hurt-sheet', frames: [0, 1, 2, 3], frameRate: 14, repeat: 0 },
  'death-side': { texture: 'sprite-player-side-death-sheet', frames: [0, 1, 2, 3, 4, 5], frameRate: 8, repeat: 0 },
  'crouch-side': { texture: 'sprite-player-side-crouch-sheet', frames: [0, 1, 2, 3, 2, 1], frameRate: 8, repeat: -1 },
  crouch: { frames: [0], frameRate: 1, repeat: 0 },
  rise: { frames: [0], frameRate: 1, repeat: 0 },
  fall: { frames: [0], frameRate: 1, repeat: 0 },
  wall: { frames: [0], frameRate: 1, repeat: 0 },
  dash: { frames: [0], frameRate: 1, repeat: 0 },
  grapple: { frames: [0], frameRate: 1, repeat: 0 },
  swim: { frames: [0], frameRate: 1, repeat: 0 },
  hurt: { frames: [0], frameRate: 1, repeat: 0 },
  death: { frames: [0], frameRate: 1, repeat: 0 },
  channel: { frames: [0], frameRate: 1, repeat: 0 },
};

const RUN_START_MS = 220;
const RUN_TO_RISE_BLEND_MS = 145;
const RISE_TO_FALL_BLEND_MS = 160;
const FALL_TO_GROUND_BLEND_MS = 165;

export function ensurePlayerAnimations(scene) {
  if (!scene?.anims) return;
  Object.entries(PLAYER_FRAME_ANIMS).forEach(([key, config]) => {
    if (scene.anims.exists(`player-${key}`)) return;
    const texture = config.texture || 'sprite-player-sheet';
    if (!scene.textures.exists(texture)) return;
    scene.anims.create({
      key: `player-${key}`,
      frames: config.frames.map((frame) => ({ key: texture, frame })),
      frameRate: config.frameRate,
      repeat: config.repeat,
    });
  });
}

function selectPlayerIdleView(scene) {
  const up = Boolean(scene.cursors?.up?.isDown || scene.keys?.up?.isDown);
  const down = Boolean(scene.cursors?.down?.isDown || scene.keys?.down?.isDown);
  if (up) return 'back';
  if (down && scene.allowFrontIdleView !== false) return 'front';
  return 'side';
}

function selectDashAnimation(scene, velocityX) {
  const dash = scene.playerDashDirection || { x: velocityX || scene.playerFacing || 1, y: 0 };
  const x = Number.isFinite(dash.x) ? dash.x : 0;
  const y = Number.isFinite(dash.y) ? dash.y : 0;
  const absX = Math.abs(x);
  const absY = Math.abs(y);
  if (absY > 0.62 && absX < 0.32) {
    return {
      key: y < 0 ? 'player-dash-up' : 'player-dash-down',
      flipX: false,
    };
  }
  if (absY > 0.36) {
    return {
      key: y < 0 ? 'player-dash-up-diag' : 'player-dash-down-diag',
      flipX: x < 0,
    };
  }
  return {
    key: 'player-dash-side',
    flipX: (x || velocityX || scene.playerFacing || 1) < 0,
  };
}

export const MONSTER_MOTION = {
  faceless: { pace: 0.008, bob: 3, sway: 5, squash: 0.035 },
  hand: { pace: 0.012, bob: 5, sway: 9, squash: 0.08 },
  mask: { pace: 0.006, bob: 7, sway: 4, squash: 0.03 },
  puppet: { pace: 0.014, bob: 4, sway: 11, squash: 0.07 },
  angel: { pace: 0.009, bob: 8, sway: 6, squash: 0.05 },
  eyes: { pace: 0.01, bob: 6, sway: 7, squash: 0.09 },
  predator: { pace: 0.018, bob: 3, sway: 4, squash: 0.11 },
  reflection: { pace: 0.01, bob: 4, sway: 8, squash: 0.04 },
  watcher: { pace: 0.007, bob: 7, sway: 5, squash: 0.06 },
};

export function createPlayerAnimator(scene, sprite) {
  let state = '';
  let previousState = '';
  let stateStarted = 0;
  const baseScaleX = Math.abs(sprite.scaleX);
  const baseScaleY = Math.abs(sprite.scaleY);
  ensurePlayerAnimations(scene);
  const canPlayFrameAnimations = Boolean(scene?.anims && sprite?.play && sprite.texture?.key === 'sprite-player-sheet');

  return {
    get state() { return state; },
    set(next, time, velocityX = 0) {
      if (!PLAYER_POSES[next]) next = 'idle';
      if (next !== state) {
        previousState = state;
        state = next;
        stateStarted = time;
      }
      const pose = PLAYER_POSES[state];
      const elapsed = time - stateStarted;
      const speed = Math.min(1, Math.abs(velocityX) / 280);
      let cycle = 0;
      let angle = pose.angle;
      let y = pose.y;
      let sx = pose.sx;
      let sy = pose.sy;

      if (state === 'idle') {
        cycle = Math.sin(elapsed * 0.003);
        y += cycle * 0.8;
      } else if (state === 'run') {
        cycle = Math.sin(elapsed * (0.018 + speed * 0.006));
        y += Math.abs(cycle) * 1.2;
        angle += cycle * 0.8;
      } else if (state === 'swim') {
        cycle = Math.sin(elapsed * 0.012);
        y += cycle * 2;
        angle += cycle * 2;
      } else if (state === 'grapple') {
        cycle = Math.sin(elapsed * 0.016);
        angle += cycle * 2;
        y += cycle * 2;
      } else if (state === 'wall') {
        cycle = Math.sin(elapsed * 0.024);
        y += cycle * 2;
      } else if (state === 'hurt') {
        angle += Math.sin(elapsed * 0.08) * 6;
      }

      sprite.setPosition(0, y);
      sprite.setScale(baseScaleX * sx, baseScaleY * sy);
      sprite.setAngle(angle);
      if (canPlayFrameAnimations) {
        let animationKey = `player-${state}`;
        const sideFacing = (scene.playerFacing ?? (velocityX ? Math.sign(velocityX) : sprite.flipX ? -1 : 1)) < 0;
        if (state === 'idle') {
          const idleView = selectPlayerIdleView(scene);
          animationKey = previousState === 'fall' && elapsed < FALL_TO_GROUND_BLEND_MS
            ? 'player-land-side'
            : idleView === 'back' ? 'player-idle-back' : idleView === 'side' ? 'player-idle-side' : 'player-idle';
          sprite.setFlipX(animationKey === 'player-land-side' || idleView === 'side'
            ? (scene.playerFacing ?? (sprite.flipX ? -1 : 1)) < 0
            : false);
        } else if (state === 'run') {
          animationKey = previousState === 'fall' && elapsed < FALL_TO_GROUND_BLEND_MS
            ? 'player-land-side'
            : elapsed < RUN_START_MS ? 'player-run-start-side' : 'player-run-side';
          sprite.setFlipX(sideFacing);
        } else if (state === 'rise') {
          animationKey = previousState === 'run' && elapsed < RUN_TO_RISE_BLEND_MS
            ? 'player-run-to-jump-side'
            : 'player-rise-side';
          sprite.setFlipX(sideFacing);
        } else if (state === 'fall') {
          animationKey = previousState === 'rise' && elapsed < RISE_TO_FALL_BLEND_MS
            ? 'player-rise-to-fall-side'
            : 'player-fall-side';
          sprite.setFlipX(sideFacing);
        } else if (state === 'dash') {
          const dashAnimation = selectDashAnimation(scene, velocityX);
          animationKey = dashAnimation.key;
          sprite.setFlipX(dashAnimation.flipX);
        } else if (state === 'wall') {
          animationKey = 'player-wall-side';
          sprite.setFlipX(sideFacing);
        } else if (state === 'channel' || state === 'grapple') {
          animationKey = 'player-channel-side';
          sprite.setFlipX((scene.playerFacing || 1) < 0);
        } else if (state === 'hurt') {
          animationKey = 'player-hurt-side';
          sprite.setFlipX((scene.playerFacing || 1) < 0);
        } else if (state === 'death') {
          animationKey = 'player-death-side';
          sprite.setFlipX((scene.playerFacing || 1) < 0);
        } else if (state === 'crouch') {
          animationKey = 'player-crouch-side';
          sprite.setFlipX((scene.playerFacing || 1) < 0);
        }
        if (!scene.anims.exists(animationKey)) animationKey = `player-${state}`;
        if (sprite.anims?.currentAnim?.key !== animationKey) sprite.play(animationKey, true);
      }
    },
  };
}

export function createMonsterAnimator(scene, enemy, sprite, type) {
  const profile = MONSTER_MOTION[type] || MONSTER_MOTION.faceless;
  const baseScaleX = Math.abs(sprite.scaleX);
  const baseScaleY = Math.abs(sprite.scaleY);
  const nightmareGlow = scene.add.ellipse(0, 4, sprite.displayWidth * 0.72, sprite.displayHeight * 0.72, 0xb94365, 0.08);
  enemy.addAt(nightmareGlow, 0);
  enemy.nightmareGlow = nightmareGlow;
  enemy.animationState = 'stalk';
  enemy.animationStarted = scene.time.now;

  return {
    set(next, time) {
      if (next !== enemy.animationState) {
        enemy.animationState = next;
        enemy.animationStarted = time;
      }
      const elapsed = time - enemy.animationStarted;
      const moving = Math.abs(enemy.body?.velocity.x || 0) > 15;
      const pace = next === 'attack' ? profile.pace * 1.8 : profile.pace;
      const cycle = Math.sin(elapsed * pace);
      const pulse = Math.sin(elapsed * pace * 0.5);
      const airborne = !(enemy.body?.blocked.down || enemy.body?.touching.down);
      const attack = next === 'attack' ? 1 : 0;

      sprite.y = cycle * profile.bob - attack * 2;
      sprite.angle = cycle * profile.sway + (airborne ? -5 : 0);
      sprite.scaleX = baseScaleX * (1 + Math.abs(cycle) * profile.squash + attack * 0.12);
      sprite.scaleY = baseScaleY * (1 - Math.abs(cycle) * profile.squash * 0.72 - attack * 0.08);
      if (!moving && !airborne) {
        sprite.scaleX = baseScaleX * (1 + pulse * profile.squash * 0.45);
        sprite.scaleY = baseScaleY * (1 - pulse * profile.squash * 0.35);
      }
      if (next === 'hurt') {
        sprite.angle = Math.sin(elapsed * 0.09) * 14;
        sprite.setTint(0xff91a9);
      } else {
        sprite.clearTint();
      }
      nightmareGlow
        .setScale(1 + Math.abs(pulse) * 0.22 + attack * 0.28)
        .setAlpha(0.05 + Math.abs(pulse) * 0.08 + attack * 0.1);
    },
  };
}

export function selectPlayerAnimation(scene, grounded, crouching, againstWall) {
  const body = scene.player.body;
  if (scene.time.now < (scene.playerHurtUntil || 0)) return 'hurt';
  if (scene.time.now < (scene.channelingUntil || 0)) return 'channel';
  if (scene.isDashing) return 'dash';
  if (scene.grappling) return 'grapple';
  if (scene.realmIndex === 2 && !grounded && scene.player.y > 430) return 'swim';
  if (crouching && grounded) return 'crouch';
  if (againstWall && !grounded) return 'wall';
  if (!grounded) return body.velocity.y < 0 ? 'rise' : 'fall';
  if (Math.abs(body.velocity.x) > 20) return 'run';
  return 'idle';
}

export function faceSprite(sprite, direction) {
  sprite.setFlipX(direction < 0);
}

export function flashActor(scene, actor, duration = 180) {
  actor.animationState = 'hurt';
  actor.animationStarted = scene.time.now;
  scene.time.delayedCall(duration, () => {
    if (actor?.active) actor.animationState = 'stalk';
  });
}
