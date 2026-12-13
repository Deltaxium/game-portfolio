import {
  appendLog,
  currentRoom,
  descend,
  derivePlayerStats,
  ensureRelicVault,
  grantLegendaryRelicForPuzzleChain,
  grantPowerUp,
  grantRelic,
  grantSpecificRelic,
  moveToRoom,
  revealRoomExits,
  worldBounds,
} from './state';
import type { EnemyInstance, FieldEffect, GameState, HazardInstance, HazardKind, Projectile, RoomNode, TutorialCard, Vector2 } from './state';
import { createRng } from './rng';

export type PlayerInputState = {
  thrust: Vector2;
  aim: Vector2;
  boost: boolean;
  dodge: boolean;
  fire: boolean;
  sonar: boolean;
  interact: boolean;
};

export type UpdateResult = {
  roomChanged: boolean;
  eventText?: string;
};

const PLAYER_RADIUS = 28;
const CORRIDOR_HALF_WIDTH = 82;
const CORRIDOR_TRIGGER_DEPTH = PLAYER_RADIUS + 10;
const CORRIDOR_MARGIN = 84;
const BASE_SPEED_LIMIT = 208;
const BOOST_SPEED_LIMIT = 355;

export function updateRun(state: GameState, input: PlayerInputState, deltaSeconds: number): UpdateResult {
  if (state.runOver) {
    return { roomChanged: false };
  }

  state.elapsed += deltaSeconds;
  const stats = derivePlayerStats(state);
  const player = state.player;
  player.sonarCooldown = Math.max(0, player.sonarCooldown - deltaSeconds);
  player.fireCooldown = Math.max(0, player.fireCooldown - deltaSeconds);
  player.boostCooldown = Math.max(0, (player.boostCooldown ?? 0) - deltaSeconds);
  player.dodgeCooldown = Math.max(0, (player.dodgeCooldown ?? 0) - deltaSeconds);
  player.invulnerable = Math.max(0, player.invulnerable - deltaSeconds);
  state.sonarPulse = Math.max(0, state.sonarPulse - deltaSeconds * 2.4);
  state.sonarRevealed = Math.max(0, state.sonarRevealed - deltaSeconds);
  state.hazards ??= [];

  if (state.tutorialDive?.active && state.tutorialDive.card?.gate) {
    player.velocity.x *= Math.pow(0.9, deltaSeconds * 60);
    player.velocity.y *= Math.pow(0.9, deltaSeconds * 60);
    return { roomChanged: false };
  }

  for (const powerUp of state.activePowerUps) {
    powerUp.remaining -= deltaSeconds;
  }
  state.activePowerUps = state.activePowerUps.filter((powerUp) => powerUp.remaining > 0);

  if (state.corridor) {
    return updateCorridorTraversal(state, input, deltaSeconds, stats);
  }

  updateFieldEffects(state, deltaSeconds);
  updateHazards(state, deltaSeconds);

  const thrustLength = Math.hypot(input.thrust.x, input.thrust.y);
  const normalizedThrust = thrustLength > 0
    ? { x: input.thrust.x / thrustLength, y: input.thrust.y / thrustLength }
    : { x: 0, y: 0 };
  const speedBeforeThrust = Math.hypot(player.velocity.x, player.velocity.y);
  const counterThrust = thrustLength > 0 && speedBeforeThrust > 30
    ? (player.velocity.x * normalizedThrust.x + player.velocity.y * normalizedThrust.y) / speedBeforeThrust < -0.32
    : false;
  const pressureStress = Math.max(0, (player.pressure - 58) / 42);
  const pressureHandling = Math.max(0.62, 1 - pressureStress * (0.26 - Math.min(0.2, stats.pressureHandling)));
  const canBoost = input.boost && player.boostCooldown <= 0 && player.energy >= 12 && thrustLength > 0;
  const facingVector = { x: Math.cos(player.rotation), y: Math.sin(player.rotation) };
  const canDodge = input.dodge && player.dodgeCooldown <= 0 && player.energy >= stats.dodgeCost;
  const boostTurnPenalty = player.boostCooldown > stats.boostCooldown - 0.24 ? 0.78 : 1;
  const thrustAcceleration = stats.acceleration * pressureHandling * (counterThrust ? 1.55 : 1);
  player.velocity.x += normalizedThrust.x * thrustAcceleration * deltaSeconds;
  player.velocity.y += normalizedThrust.y * thrustAcceleration * deltaSeconds;
  if (canBoost) {
    player.velocity.x += normalizedThrust.x * stats.boostImpulse * stats.boostMultiplier;
    player.velocity.y += normalizedThrust.y * stats.boostImpulse * stats.boostMultiplier;
    player.energy = Math.max(0, player.energy - 12);
    player.boostCooldown = stats.boostCooldown;
    player.noise = Math.min(100, player.noise + 16);
  }
  if (canDodge) {
    player.velocity.x += facingVector.x * stats.dodgeImpulse;
    player.velocity.y += facingVector.y * stats.dodgeImpulse;
    player.energy = Math.max(0, player.energy - stats.dodgeCost);
    player.dodgeCooldown = stats.dodgeCooldown;
    player.invulnerable = Math.max(player.invulnerable, 0.16 + Math.min(0.12, stats.echoDefense * 0.04));
    addFieldEffect(state, 'echo', player.position, 34 + stats.echoDefense * 8, 0.45, 1);
  }
  const roomCurrent = roomCurrentForce(state);
  const currentResistance = Math.max(0.25, 1 - stats.currentHandling);
  player.velocity.x += roomCurrent.x * currentResistance * deltaSeconds;
  player.velocity.y += roomCurrent.y * currentResistance * deltaSeconds;
  const effectiveDrag = Math.min(0.992, stats.drag + (counterThrust ? -0.018 : 0.008) - pressureStress * 0.012);
  player.velocity.x *= Math.pow(effectiveDrag, deltaSeconds * 60);
  player.velocity.y *= Math.pow(effectiveDrag, deltaSeconds * 60);

  const boostRecentlyFired = player.boostCooldown > stats.boostCooldown - 0.3 || player.dodgeCooldown > stats.dodgeCooldown - 0.22;
  const speedLimit = (boostRecentlyFired ? BOOST_SPEED_LIMIT : BASE_SPEED_LIMIT) * pressureHandling;
  const speed = Math.hypot(player.velocity.x, player.velocity.y);
  if (speed > speedLimit) {
    player.velocity.x = player.velocity.x / speed * speedLimit;
    player.velocity.y = player.velocity.y / speed * speedLimit;
  }

  player.position.x += player.velocity.x * deltaSeconds;
  player.position.y += player.velocity.y * deltaSeconds;
  keepInBounds(player.position, PLAYER_RADIUS);

  const targetRotation = Math.hypot(input.aim.x, input.aim.y) > 0.1
    ? Math.atan2(input.aim.y, input.aim.x)
    : speed > 8
      ? Math.atan2(player.velocity.y, player.velocity.x)
      : player.rotation;
  const turnStep = stats.turnSpeed * pressureHandling * boostTurnPenalty * deltaSeconds;
  player.rotation = rotateToward(player.rotation, targetRotation, turnStep);

  if (canBoost || canDodge) {
    advanceTutorial(state, 2);
    recordPuzzleAction(state, 'boost');
  }

  if (input.boost && player.boostCooldown > stats.boostCooldown - 0.35) {
    player.energy = Math.max(0, player.energy - stats.boostCostPerSecond * deltaSeconds);
    player.noise = Math.min(100, player.noise + 50 * deltaSeconds);
    if (stats.smokeTrail > 0) {
      addFieldEffect(state, 'smoke', player.position, 40 + stats.smokeTrail * 6, 1.1, 0.7 + stats.smokeTrail * 0.08);
    }
    if (state.relics.some((relic) => relic.definition.id === 'icebound-monarch-core')) {
      addFieldEffect(state, 'ice', player.position, 38 + stats.stillnessCharge * 8, 1.6, 1.1);
    }
    if (state.relics.some((relic) => relic.definition.id === 'green-widow-core')) {
      addFieldEffect(state, 'kelp', player.position, 34 + stats.entanglePower * 8, 1.4, 1.05);
    }
  } else {
    player.energy = Math.min(player.maxEnergy, player.energy + 13 * deltaSeconds);
    player.noise = Math.max(0, player.noise - 28 * deltaSeconds);
  }
  if (!canBoost && thrustLength === 0 && speed < 8) {
    recordPuzzleAction(state, 'still');
  }
  if (thrustLength > 0 && speed > 36) {
    recordPuzzleAction(state, 'navigate');
  }

  const holdingStill = thrustLength === 0 && speed < 14;
  const oxygenDrain = stats.oxygenDrain * (currentRoom(state).cleared ? 0.72 : 1);
  player.oxygen = Math.max(0, player.oxygen - oxygenDrain * deltaSeconds);
  if (player.oxygen < 32) {
    const oxygenStress = (32 - player.oxygen) / 32;
    player.velocity.x *= Math.pow(0.99 - oxygenStress * 0.015, deltaSeconds * 60);
    player.velocity.y *= Math.pow(0.99 - oxygenStress * 0.015, deltaSeconds * 60);
    player.energy = Math.max(0, player.energy - oxygenStress * 3.2 * deltaSeconds);
    if (player.oxygen < 12 && player.energy > 22) {
      player.energy -= 18 * deltaSeconds;
      player.oxygen = Math.min(18, player.oxygen + 7.5 * deltaSeconds);
    }
  }

  if (holdingStill && player.pressure > 16) {
    player.pressure = Math.max(0, player.pressure - (5.6 + stats.pressureWarning * 0.9) * deltaSeconds);
    player.noise = Math.max(0, player.noise - 20 * deltaSeconds);
  } else {
    const pressureMotion = canBoost ? 1.72 : thrustLength > 0 ? 1.22 : 0.72;
    player.pressure = Math.min(100, player.pressure + stats.pressureGain * pressureMotion * deltaSeconds * 0.13);
  }
  if (player.pressure > 62) {
    const pressureStress = (player.pressure - 62) / 38;
    player.velocity.x *= Math.pow(0.988 - pressureStress * 0.016, deltaSeconds * 60);
    player.velocity.y *= Math.pow(0.988 - pressureStress * 0.016, deltaSeconds * 60);
    player.energy = Math.max(0, player.energy - pressureStress * 4.4 * deltaSeconds);
  }
  if (stats.heatAura > 0) {
    for (const enemy of state.enemies) {
      if (distance(enemy.position, player.position) < 76 + stats.heatAura * 14) {
        enemy.hull -= stats.heatAura * 0.45 * deltaSeconds;
        enemy.attackCooldown += 0.03 * deltaSeconds;
      }
    }
  }
  if (player.pressure > 90) {
    damagePlayer(state, (player.pressure - 89) * 0.016 * deltaSeconds, 'Pressure rupture strains the hull. Hold still to vent ballast.');
  }
  if (player.oxygen <= 0) {
    damagePlayer(state, 7 * deltaSeconds, 'Oxygen failure. Find spores, clear rooms, or conserve energy for the scrubber.');
  }

  if (input.sonar && player.sonarCooldown <= 0 && player.energy >= stats.sonarCost) {
    player.energy -= stats.sonarCost;
    player.sonarCooldown = 2.6;
    state.sonarPulse = 1;
    state.sonarRevealed = 4.2;
    for (const enemy of state.enemies) {
      enemy.hidden = false;
      if (enemy.definition.role === 'ambusher' || enemy.definition.role === 'distorter') {
        enemy.attackCooldown += 0.45;
      }
    }
    for (const room of state.rooms) {
      if (room.hidden && distanceRooms(room, currentRoom(state)) <= 1) {
        room.discovered = true;
      }
    }
    appendLog(state, 'Sonar pulse rolls through the abyss. Something answers late.', 'info');
    advanceTutorial(state, 3);
    if (stats.sonarStun > 0) {
      for (const enemy of state.enemies) {
        enemy.attackCooldown += 0.25 + stats.sonarStun;
      }
    }
    recordPuzzleAction(state, 'sonar');
  }

  if (input.fire && player.fireCooldown <= 0) {
    firePlayerProjectile(state, input.aim, stats.weaponDamage);
    player.fireCooldown = stats.fireDelay;
    player.noise = Math.min(100, player.noise + 18);
    advanceTutorial(state, 4);
    recordPuzzleAction(state, 'fire');
  }

  updateEnemies(state, deltaSeconds);
  updateProjectiles(state, deltaSeconds);
  resolveContactDamage(state, deltaSeconds);

  const room = currentRoom(state);
  if (!room.cleared && state.enemies.length === 0 && !state.activePuzzle && !tutorialRoomClearBlocked(state, room)) {
    room.cleared = true;
    state.hazards = [];
    state.portalOpen = room.descentPortal;
    revealRoomExits(state, room);
    rewardRoomClear(state);
    appendLog(
      state,
      room.descentPortal
        ? 'The descent signal resolves. A portal opens in the silt.'
        : room.type === 'boss'
          ? 'The boss sinks below sonar range. Follow the mapped descent signal.'
          : 'Room clear. New passages answer the sonar map.',
      'reward',
    );
  }

  if (input.interact) {
    const roomChanged = handleInteraction(state);
    return { roomChanged };
  }

  const corridorStarted = handleCorridorEntry(state, input.thrust);
  if (corridorStarted) {
    return { roomChanged: true };
  }

  if (player.hull <= 0) {
    endRun(state, false);
  }

  updateTutorialDive(state, input);
  return { roomChanged: false };
}

function recordPuzzleAction(state: GameState, action: 'sonar' | 'boost' | 'fire' | 'still' | 'navigate'): void {
  const puzzle = state.activePuzzle;
  if (!puzzle || puzzle.completed || puzzle.roomId !== state.currentRoomId) {
    return;
  }
  const expected = puzzle.requiredActions[puzzle.progress];
  if (action !== expected) {
    return;
  }
  puzzle.progress += 1;
  appendLog(state, `${puzzle.name}: ${puzzle.progress}/${puzzle.requiredActions.length} seals answered.`, 'info');
  if (puzzle.progress < puzzle.requiredActions.length) {
    return;
  }

  puzzle.completed = true;
  const room = currentRoom(state);
  room.cleared = true;
  state.hazards = [];
  state.discoveredPuzzleSteps.push(`${puzzle.biome}-${state.tier}-${state.floor}-${puzzle.name}`);
  for (const relic of state.relics) {
    relic.xp += 25;
    if (relic.xp >= relic.level * 60 && relic.level < 5) {
      relic.xp = 0;
      relic.level += 1;
      appendLog(state, `${relic.definition.name} rises to level ${relic.level}.`, 'reward');
    }
  }
  ensureRelicVault(state);
  grantPowerUp(state, createRng(state.seed + state.depth * 409 + puzzle.name.length));
  grantLegendaryRelicForPuzzleChain(state);
  state.portalOpen = room.descentPortal;
  revealRoomExits(state, room);
  state.activePuzzle = undefined;
  appendLog(state, `${puzzle.name} solved. The room exhales and the map stabilizes.`, 'reward');
}

function firePlayerProjectile(state: GameState, aim: Vector2, damage: number): void {
  const length = Math.hypot(aim.x, aim.y) || 1;
  const direction = { x: aim.x / length, y: aim.y / length };
  const projectile: Projectile = {
    id: `player-shot-${state.elapsed}-${state.projectiles.length}`,
    owner: 'player',
    position: {
      x: state.player.position.x + direction.x * 28,
      y: state.player.position.y + direction.y * 28,
    },
    velocity: { x: direction.x * 390, y: direction.y * 390 },
    damage,
    ttl: 1.3,
    radius: 5,
  };
  state.projectiles.push(projectile);
}

function fireEnemyProjectile(
  state: GameState,
  enemy: EnemyInstance,
  angleOffset = 0,
  speed = 220,
  damageScale = 1,
  radius = enemy.elite ? 8 : 6,
  options: Partial<Pick<Projectile, 'curve' | 'fieldOnExpire'>> = {},
): void {
  const toPlayer = {
    x: state.player.position.x - enemy.position.x,
    y: state.player.position.y - enemy.position.y,
  };
  const baseAngle = Math.atan2(toPlayer.y, toPlayer.x) + angleOffset;
  const direction = { x: Math.cos(baseAngle), y: Math.sin(baseAngle) };
  state.projectiles.push({
    id: `enemy-shot-${enemy.id}-${state.elapsed}-${angleOffset}`,
    owner: 'enemy',
    position: {
      x: enemy.position.x + direction.x * (enemy.boss ? 48 : 22),
      y: enemy.position.y + direction.y * (enemy.boss ? 48 : 22),
    },
    velocity: { x: direction.x * speed, y: direction.y * speed },
    damage: enemy.definition.damage * damageScale,
    ttl: enemy.boss ? 2.8 : 2.35,
    radius,
    ...options,
  });
}

function updateFieldEffects(state: GameState, deltaSeconds: number): void {
  if (currentRoom(state).type !== 'boss') {
    state.fieldEffects = [];
    return;
  }
  for (const effect of state.fieldEffects) {
    effect.ttl -= deltaSeconds;
    const bossOwned = effect.id.startsWith('boss-');
    if (bossOwned && distance(effect.position, state.player.position) < effect.radius) {
      if (effect.kind === 'heat' || effect.kind === 'pressure' || effect.kind === 'weak-point') {
        damagePlayer(state, effect.strength * 1.4 * deltaSeconds, 'Boss arena pressure tears at the hull.');
      }
      if (effect.kind === 'kelp' || effect.kind === 'ice' || effect.kind === 'fog' || effect.kind === 'coral') {
        state.player.velocity.x *= Math.pow(0.9, deltaSeconds * 60);
        state.player.velocity.y *= Math.pow(0.9, deltaSeconds * 60);
      }
      if (effect.kind === 'machine-plate') {
        state.player.energy = Math.max(0, state.player.energy - effect.strength * 0.85 * deltaSeconds);
      }
    }
    for (const enemy of state.enemies) {
      const d = distance(effect.position, enemy.position);
      if (d > effect.radius) {
        continue;
      }
      if (effect.kind === 'heat' || effect.kind === 'weak-point' || effect.kind === 'pressure') {
        enemy.hull -= effect.strength * deltaSeconds;
      }
      if (effect.kind === 'infestation' || effect.kind === 'kelp' || effect.kind === 'ice' || effect.kind === 'fog' || effect.kind === 'smoke') {
        enemy.velocity.x *= Math.pow(0.78, deltaSeconds * 60);
        enemy.velocity.y *= Math.pow(0.78, deltaSeconds * 60);
      }
      if (effect.kind === 'coral') {
        enemy.attackCooldown += 0.05 * deltaSeconds;
      }
    }
    if (effect.kind === 'infestation' && effect.ttl > 0 && distance(effect.position, state.player.position) < effect.radius * 0.6) {
      state.player.oxygen = Math.min(state.player.maxOxygen, state.player.oxygen + effect.strength * 0.25 * deltaSeconds);
    }
    if (effect.kind === 'machine-plate' && effect.ttl > 0) {
      state.projectiles = state.projectiles.filter((projectile) => {
        if (projectile.owner !== 'enemy') return true;
        const blocked = distance(projectile.position, state.player.position) < effect.radius;
        if (blocked) state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + 1.5);
        return !blocked;
      });
    }
  }
  state.fieldEffects = state.fieldEffects.filter((effect) => effect.ttl > 0);
}

function updateHazards(state: GameState, deltaSeconds: number): void {
  const stats = derivePlayerStats(state);
  const player = state.player;
  const hazardMitigation = Math.max(0.32, 1 - stats.hazardResistance - stats.terrainArmor * 0.035);
  const thermalMitigation = Math.max(0.24, hazardMitigation * (1 - Math.min(0.55, stats.heatResistance)));
  const freezeMitigation = Math.max(0.28, hazardMitigation * (1 - Math.min(0.5, stats.freezeResistance)));
  const infectionMitigation = Math.max(0.28, hazardMitigation * (1 - Math.min(0.5, stats.infectionResistance)));
  const pressureMitigation = Math.max(0.28, hazardMitigation * (1 - Math.min(0.5, stats.pressureHandling + stats.pressureWarning * 0.04)));
  const sonarHandling = Math.min(0.62, stats.sporeVision * 0.04 + stats.darknessHandling * 0.08 + stats.sonarStun * 0.05);
  for (const hazard of state.hazards) {
    hazard.phase += hazard.pulseRate * deltaSeconds;
    if (hazard.ttl !== undefined) hazard.ttl -= deltaSeconds;
    hazard.cooldown = Math.max(0, (hazard.cooldown ?? 0) - deltaSeconds);

    const d = distance(hazard.position, player.position);
    const active = hazardActive(hazard);
    const inCore = d <= hazard.radius;
    const near = d <= hazard.radius * 1.35;
    const falloff = inCore ? Math.max(0.28, 1 - d / Math.max(1, hazard.radius)) : 0;
    const direction = normalizedVector(player.position.x - hazard.position.x, player.position.y - hazard.position.y);

    if (near && isMineHazard(hazard) && active && (hazard.cooldown ?? 0) <= 0) {
      detonateMine(state, hazard, 'proximity');
      continue;
    }

    if (!inCore) {
      applyHazardEnemyEffects(state, hazard, deltaSeconds, active);
      continue;
    }

    switch (hazard.kind) {
      case 'pressure-crack':
        player.pressure = Math.min(100, player.pressure + (4.2 + hazard.intensity) * falloff * pressureMitigation * deltaSeconds);
        if (active) {
          player.velocity.x += direction.x * 110 * falloff * deltaSeconds;
          player.velocity.y += direction.y * 110 * falloff * deltaSeconds;
          damagePlayer(state, hazard.damage * pressureMitigation * deltaSeconds, 'Pressure crack burst hammers the hull.');
        }
        break;
      case 'dead-current':
        player.velocity.x *= Math.pow(0.78 + stats.currentHandling * 0.08, deltaSeconds * 60);
        player.velocity.y *= Math.pow(0.78 + stats.currentHandling * 0.08, deltaSeconds * 60);
        player.dodgeCooldown = Math.max(player.dodgeCooldown, 0.06);
        break;
      case 'sonar-fog':
      case 'ash-storm':
      case 'echo-distortion':
      case 'echo-maze':
      case 'spore-burst':
        state.sonarRevealed = Math.max(0, state.sonarRevealed - (1.1 - sonarHandling) * falloff * deltaSeconds);
        player.noise = Math.min(100, player.noise + 3.5 * falloff * deltaSeconds);
        if (hazard.kind === 'spore-burst') player.oxygen = Math.max(0, player.oxygen - 2.4 * infectionMitigation * falloff * deltaSeconds);
        break;
      case 'strong-current':
      case 'conveyor':
        player.velocity.x += (hazard.direction?.x ?? 1) * (78 + hazard.intensity * 22) * (1 - Math.min(0.68, stats.currentHandling)) * deltaSeconds;
        player.velocity.y += (hazard.direction?.y ?? 0) * (78 + hazard.intensity * 22) * (1 - Math.min(0.68, stats.currentHandling)) * deltaSeconds;
        break;
      case 'light-beam':
        state.sonarRevealed = Math.max(state.sonarRevealed, 0.18);
        player.noise = Math.min(100, player.noise + 2.5 * deltaSeconds);
        for (const enemy of state.enemies) {
          if (distance(hazard.position, enemy.position) <= hazard.radius && enemy.hidden) enemy.hidden = false;
          if (distance(hazard.position, enemy.position) <= hazard.radius && (enemy.definition.role === 'ambusher' || enemy.definition.role === 'distorter')) {
            enemy.attackCooldown += 0.08 * deltaSeconds;
          }
        }
        break;
      case 'magma-vent':
        if (active) {
          damagePlayer(state, hazard.damage * falloff * thermalMitigation * deltaSeconds, 'Thermal vent wash burns across the outer hull.');
          player.pressure = Math.min(100, player.pressure + 8.5 * falloff * deltaSeconds);
          player.velocity.x += direction.x * 95 * falloff * deltaSeconds;
          player.velocity.y += direction.y * 95 * falloff * deltaSeconds;
        }
        break;
      case 'steam-jet':
        if (active) {
          player.velocity.x += direction.x * 220 * falloff * deltaSeconds;
          player.velocity.y += direction.y * 220 * falloff * deltaSeconds;
          state.sonarRevealed = Math.max(0, state.sonarRevealed - 0.8 * deltaSeconds);
          damagePlayer(state, hazard.damage * thermalMitigation * deltaSeconds, 'Steam jet slams the submarine sideways.');
        }
        break;
      case 'kelp-wall':
      case 'living-wall':
        player.velocity.x *= Math.pow(0.82, deltaSeconds * 60);
        player.velocity.y *= Math.pow(0.82, deltaSeconds * 60);
        player.energy = Math.max(0, player.energy - 4.2 * falloff * deltaSeconds);
        if (active) damagePlayer(state, hazard.damage * hazardMitigation * deltaSeconds, 'Living terrain scrapes and binds the submarine.');
        break;
      case 'spore-cloud':
        player.oxygen = Math.max(0, player.oxygen - (4.8 + hazard.intensity) * falloff * deltaSeconds);
        state.sonarRevealed = Math.max(0, state.sonarRevealed - 0.55 * falloff * deltaSeconds);
        if (active) damagePlayer(state, hazard.damage * infectionMitigation * deltaSeconds, 'Toxic spores clog the scrubbers.');
        break;
      case 'undertow':
      case 'turbine':
        player.velocity.x -= direction.x * (hazard.kind === 'turbine' ? 185 : 115) * falloff * deltaSeconds;
        player.velocity.y -= direction.y * (hazard.kind === 'turbine' ? 185 : 115) * falloff * deltaSeconds;
        if (active && d < hazard.radius * 0.42) damagePlayer(state, hazard.damage * hazardMitigation * deltaSeconds, hazard.kind === 'turbine' ? 'Turbine blades chew the current around the hull.' : 'Undertow pins the submarine in a falling current.');
        break;
      case 'coral-spikes':
      case 'shifting-coral':
      case 'reef-tunnel':
        player.velocity.x *= Math.pow(0.9, deltaSeconds * 60);
        player.velocity.y *= Math.pow(0.9, deltaSeconds * 60);
        damagePlayer(state, hazard.damage * Math.min(1.4, Math.hypot(player.velocity.x, player.velocity.y) / 210) * hazardMitigation * deltaSeconds, 'Coral teeth grind along the hull.');
        break;
      case 'ice-sheet':
        player.velocity.x *= Math.pow(0.965, deltaSeconds * 60);
        player.velocity.y *= Math.pow(0.965, deltaSeconds * 60);
        player.rotation += Math.sin(hazard.phase) * 0.018 * (1 - Math.min(0.7, stats.freezeResistance));
        break;
      case 'freeze-fog':
      case 'ice-collapse':
        player.velocity.x *= Math.pow(0.88, deltaSeconds * 60);
        player.velocity.y *= Math.pow(0.88, deltaSeconds * 60);
        player.energy = Math.max(0, player.energy - 3.8 * falloff * deltaSeconds);
        player.fireCooldown += (hazard.kind === 'freeze-fog' ? 0.018 : 0.006) * freezeMitigation * deltaSeconds;
        if (active) {
          player.boostCooldown = Math.max(player.boostCooldown, 0.12);
          if (hazard.kind === 'ice-collapse') damagePlayer(state, hazard.damage * freezeMitigation * deltaSeconds, 'Cracking ice pressure bites into the plating.');
        }
        break;
      case 'power-grid':
        if (active) {
          damagePlayer(state, hazard.damage * hazardMitigation * deltaSeconds, 'Faulty power arcs short across the hull.');
          player.energy = Math.max(0, player.energy - 8 * falloff * deltaSeconds);
          player.invulnerable = Math.max(0, player.invulnerable - 0.05);
        }
        break;
      case 'gravity-distortion':
      case 'space-tear':
        player.velocity.x += Math.sin(state.elapsed * 2.1 + hazard.phase) * 95 * falloff * deltaSeconds;
        player.velocity.y += Math.cos(state.elapsed * 1.8 + hazard.phase) * 95 * falloff * deltaSeconds;
        player.dodgeCooldown = Math.max(player.dodgeCooldown, 0.04);
        if (hazard.kind === 'space-tear') player.pressure = Math.min(100, player.pressure + 2.4 * pressureMitigation * falloff * deltaSeconds);
        break;
      case 'pressure-implosion':
        player.pressure = Math.min(100, player.pressure + 3.4 * pressureMitigation * falloff * deltaSeconds);
        if (active) {
          player.velocity.x -= direction.x * 180 * falloff * deltaSeconds;
          player.velocity.y -= direction.y * 180 * falloff * deltaSeconds;
          damagePlayer(state, hazard.damage * pressureMitigation * deltaSeconds, 'Delayed pressure implosion folds inward.');
        }
        break;
      case 'darkness-zone':
      case 'silent-pocket':
      case 'corruption-storm':
      case 'abyssal-eye':
      case 'void-rift':
      case 'parasite-pool':
        state.sonarRevealed = Math.max(0, state.sonarRevealed - (1.8 - sonarHandling) * falloff * deltaSeconds);
        player.noise = Math.min(100, player.noise + 6 * falloff * deltaSeconds);
        if (hazard.kind === 'corruption-storm' || hazard.kind === 'abyssal-eye' || hazard.kind === 'void-rift' || hazard.kind === 'parasite-pool') {
          player.corruption = Math.min(100, player.corruption + 1.7 * infectionMitigation * falloff * deltaSeconds);
        }
        if (active && hazard.kind !== 'silent-pocket') damagePlayer(state, hazard.damage * infectionMitigation * deltaSeconds, 'Hostile terrain bleeds through the cabin instruments.');
        break;
      default:
        break;
    }

    applyHazardEnemyEffects(state, hazard, deltaSeconds, active);
  }
  state.hazards = state.hazards.filter((hazard) => hazard.ttl === undefined || hazard.ttl > 0);
}

function applyHazardEnemyEffects(state: GameState, hazard: HazardInstance, deltaSeconds: number, active: boolean): void {
  for (const enemy of state.enemies) {
    const d = distance(hazard.position, enemy.position);
    if (d > hazard.radius) continue;
    if (isMineHazard(hazard) && active && d < hazard.radius * 0.78 && (hazard.cooldown ?? 0) <= 0) {
      detonateMine(state, hazard, 'enemy');
      continue;
    }
    if (hazard.kind === 'conveyor' || hazard.kind === 'strong-current') {
      enemy.velocity.x += (hazard.direction?.x ?? 1) * 42 * deltaSeconds;
      enemy.velocity.y += (hazard.direction?.y ?? 0) * 42 * deltaSeconds;
    }
    if (hazard.kind === 'undertow' || hazard.kind === 'turbine') {
      const pull = normalizedVector(hazard.position.x - enemy.position.x, hazard.position.y - enemy.position.y);
      enemy.velocity.x += pull.x * 56 * deltaSeconds;
      enemy.velocity.y += pull.y * 56 * deltaSeconds;
    }
    if (hazard.kind === 'kelp-wall' || hazard.kind === 'ice-sheet' || hazard.kind === 'freeze-fog' || hazard.kind === 'living-wall' || hazard.kind === 'coral-spikes' || hazard.kind === 'shifting-coral' || hazard.kind === 'reef-tunnel') {
      enemy.velocity.x *= Math.pow(0.88, deltaSeconds * 60);
      enemy.velocity.y *= Math.pow(0.88, deltaSeconds * 60);
    }
    if (hazard.kind === 'light-beam' && (enemy.definition.role === 'ambusher' || enemy.definition.role === 'distorter')) {
      enemy.hidden = false;
      enemy.attackCooldown += 0.08 * deltaSeconds;
    }
    if ((hazard.kind === 'sonar-fog' || hazard.kind === 'darkness-zone' || hazard.kind === 'echo-distortion') && enemy.definition.role === 'distorter') {
      enemy.attackCooldown -= 0.12 * deltaSeconds;
    }
    if ((hazard.kind === 'spore-cloud' || hazard.kind === 'parasite-pool' || hazard.kind === 'spore-burst') && (enemy.definition.role === 'parasite' || enemy.definition.role === 'drainer')) {
      enemy.hull = Math.min(enemy.maxHull, enemy.hull + 0.6 * deltaSeconds);
    }
    if (hazard.kind === 'dead-current' && (enemy.definition.role === 'tank' || enemy.definition.behavior === 'warden')) {
      enemy.attackCooldown -= 0.08 * deltaSeconds;
    }
    if (active && damagingHazardForEnemy(hazard)) {
      enemy.hull -= hazard.damage * 0.2 * deltaSeconds;
    }
  }
}

function hazardActive(hazard: HazardInstance): boolean {
  if (
    hazard.kind === 'kelp-wall'
    || hazard.kind === 'conveyor'
    || hazard.kind === 'strong-current'
    || hazard.kind === 'coral-spikes'
    || hazard.kind === 'reef-tunnel'
    || hazard.kind === 'living-wall'
    || hazard.kind === 'dead-current'
  ) {
    return true;
  }
  if (isMineHazard(hazard)) return (hazard.cooldown ?? 0) <= 0;
  return Math.sin(hazard.phase) > -0.18;
}

function detonateMine(state: GameState, hazard: HazardInstance, source: 'projectile' | 'proximity' | 'enemy' | 'chain', visited = new Set<string>()): void {
  if (!isMineHazard(hazard) || visited.has(hazard.id) || hazard.ttl === 0) return;
  visited.add(hazard.id);
  const stats = derivePlayerStats(state);
  const blastRadius = hazard.radius * (hazard.kind === 'chain-mine' ? 2.45 : 2.1);
  const collisionMitigation = Math.max(0.28, 1 - stats.hazardResistance - stats.collisionResistance * 0.08 - stats.terrainArmor * 0.025);
  const playerDistance = distance(hazard.position, state.player.position);
  if (playerDistance <= blastRadius) {
    const falloff = 1 - playerDistance / blastRadius;
    const away = normalizedVector(state.player.position.x - hazard.position.x, state.player.position.y - hazard.position.y);
    damagePlayer(state, hazard.damage * (0.38 + falloff * 0.82) * collisionMitigation, mineBlastMessage(hazard));
    state.player.velocity.x += away.x * (185 + falloff * 170);
    state.player.velocity.y += away.y * (185 + falloff * 170);
    applyMineBiomeStatus(state, hazard, falloff);
  }
  for (const enemy of state.enemies) {
    const enemyDistance = distance(hazard.position, enemy.position);
    if (enemyDistance > blastRadius) continue;
    const falloff = 1 - enemyDistance / blastRadius;
    enemy.hull -= hazard.damage * (1.25 + falloff * 2.1);
    const away = normalizedVector(enemy.position.x - hazard.position.x, enemy.position.y - hazard.position.y);
    enemy.velocity.x += away.x * (90 + falloff * 130);
    enemy.velocity.y += away.y * (90 + falloff * 130);
    enemy.hidden = false;
  }
  for (const other of state.hazards) {
    if (other === hazard || !isMineHazard(other) || visited.has(other.id)) continue;
    if (distance(hazard.position, other.position) <= blastRadius + other.radius * 0.8) {
      detonateMine(state, other, 'chain', visited);
    }
  }
  const aftershock = mineAftershockKind(state, hazard);
  if (aftershock) {
    spawnTransientHazard(state, aftershock, hazard.position, blastRadius * 0.58, Math.max(0.8, hazard.damage * 0.18), 1.7, hazard.bossOwned);
  }
  hazard.ttl = 0;
  hazard.cooldown = 999;
  if (source !== 'chain') appendLog(state, 'Abyssal mine detonation ripples through the room.', 'warning');
}

function mineAftershockKind(state: GameState, hazard: HazardInstance): HazardKind | undefined {
  if (hazard.kind === 'spore-mine' || state.biome.id === 'flesh-reef') return 'spore-burst';
  if (hazard.kind === 'void-mine' || state.biome.id === 'pressure-veil' || state.biome.id === 'hollow-trench') return 'space-tear';
  if (state.biome.id === 'thermal-scar') return 'magma-vent';
  if (state.biome.id === 'frozen-deep') return 'ice-collapse';
  if (state.biome.id === 'blackwater-abyss') return 'echo-distortion';
  return 'pressure-crack';
}

function applyMineBiomeStatus(state: GameState, hazard: HazardInstance, falloff: number): void {
  if (hazard.kind === 'spore-mine' || state.biome.id === 'flesh-reef') {
    state.player.oxygen = Math.max(0, state.player.oxygen - 7 * falloff);
    state.player.corruption = Math.min(100, state.player.corruption + 2.5 * falloff);
  } else if (hazard.kind === 'void-mine' || state.biome.id === 'pressure-veil') {
    state.player.pressure = Math.min(100, state.player.pressure + 9 * falloff);
  } else if (state.biome.id === 'hollow-trench') {
    state.player.corruption = Math.min(100, state.player.corruption + 4 * falloff);
  } else if (state.biome.id === 'frozen-deep') {
    state.player.boostCooldown = Math.max(state.player.boostCooldown, 0.55 * falloff);
  } else if (state.biome.id === 'blackwater-abyss') {
    state.sonarRevealed = Math.max(0, state.sonarRevealed - 1.4 * falloff);
  } else if (state.biome.id === 'thermal-scar') {
    state.player.pressure = Math.min(100, state.player.pressure + 5 * falloff);
  }
}

function mineBlastMessage(hazard: HazardInstance): string {
  if (hazard.kind === 'spore-mine') return 'Spore mine bursts through the scrubbers.';
  if (hazard.kind === 'void-mine') return 'Void mine distorts the hull seams.';
  if (hazard.kind === 'chain-mine') return 'Linked mine charge snaps through the water.';
  return 'Abyssal mine explosion hammers the submarine.';
}

function spawnTransientHazard(
  state: GameState,
  kind: HazardKind,
  position: Vector2,
  radius: number,
  damage: number,
  ttl: number,
  bossOwned = false,
): void {
  state.hazards.push({
    id: `transient-${kind}-${state.elapsed}-${state.hazards.length}`,
    kind,
    position: { ...position },
    radius,
    damage,
    phase: 0,
    pulseRate: 1.7,
    intensity: 1.1,
    ttl,
    cooldown: 0,
    direction: normalizedVector(Math.sin(state.elapsed), Math.cos(state.elapsed * 0.8)),
    bossOwned,
  });
}

function isMineHazard(hazard: HazardInstance): boolean {
  return hazard.kind === 'mine'
    || hazard.kind === 'drift-mine'
    || hazard.kind === 'chain-mine'
    || hazard.kind === 'spore-mine'
    || hazard.kind === 'void-mine';
}

function damagingHazardForEnemy(hazard: HazardInstance): boolean {
  return hazard.kind === 'magma-vent'
    || hazard.kind === 'steam-jet'
    || hazard.kind === 'pressure-crack'
    || hazard.kind === 'pressure-implosion'
    || hazard.kind === 'ice-collapse'
    || hazard.kind === 'power-grid'
    || hazard.kind === 'turbine'
    || hazard.kind === 'corruption-storm'
    || hazard.kind === 'space-tear';
}

function updateEnemies(state: GameState, deltaSeconds: number): void {
  const player = state.player;
  const stats = derivePlayerStats(state);
  for (const enemy of state.enemies) {
    enemy.attackCooldown -= deltaSeconds;
    enemy.dashCooldown -= deltaSeconds;
    enemy.specialCooldown = Math.max(0, (enemy.specialCooldown ?? 0) - deltaSeconds);
    if (enemy.bossArenaCooldown !== undefined) {
      enemy.bossArenaCooldown -= deltaSeconds;
    }
    enemy.dashCharge = Math.max(0, enemy.dashCharge - deltaSeconds);
    const toPlayer = {
      x: player.position.x - enemy.position.x,
      y: player.position.y - enemy.position.y,
    };
    const distance = Math.hypot(toPlayer.x, toPlayer.y) || 1;
    const direction = { x: toPlayer.x / distance, y: toPlayer.y / distance };
    const flank = { x: -direction.y, y: direction.x };
    const noiseAggro = player.noise > 35 && enemy.definition.behavior === 'soundHunter';
    const floodlightAggro = stats.stealth < 0 && distance < stats.visibilityRadius;
    const fieldSlow = fieldSlowAt(state, enemy.position);
    const phaseSpeed = enemy.boss ? 0.78 + enemy.phase * 0.16 : 1;
    let dashing = enemy.dashCharge > 0;
    const speed = enemy.definition.speed
      * (enemy.elite ? 1.22 : 1.08)
      * (noiseAggro ? 2.05 - stats.stealth : 1)
      * (floodlightAggro ? 1.18 : 1)
      * phaseSpeed
      * (dashing ? 2.65 : 1)
      * fieldSlow;

    let desired = direction;
    if (shouldStartDash(enemy, distance)) {
      enemy.dashCharge = enemy.elite || enemy.boss ? 0.46 : 0.34;
      enemy.dashCooldown = dashCooldownFor(enemy);
      enemy.hidden = false;
      dashing = true;
      enemy.velocity.x += direction.x * (enemy.elite ? 250 : 190);
      enemy.velocity.y += direction.y * (enemy.elite ? 250 : 190);
    }
    if (dashing) {
      desired = {
        x: direction.x * 3.4 + flank.x * Math.sin(state.elapsed * 18 + enemy.position.x) * 0.22,
        y: direction.y * 3.4 + flank.y * Math.cos(state.elapsed * 18 + enemy.position.y) * 0.22,
      };
    }
    if (!dashing && enemy.definition.behavior === 'flank') {
      desired = {
        x: direction.x * 0.58 + flank.x * Math.sin(state.elapsed * 1.7 + enemy.position.x) * 0.82,
        y: direction.y * 0.58 + flank.y * Math.sin(state.elapsed * 1.7 + enemy.position.y) * 0.82,
      };
    }
    if (!dashing && enemy.definition.behavior === 'swarm') {
      desired = {
        x: direction.x + flank.x * Math.sin(state.elapsed * 4 + enemy.position.x) * 0.42,
        y: direction.y + flank.y * Math.sin(state.elapsed * 4 + enemy.position.y) * 0.42,
      };
    }
    if (enemy.definition.behavior === 'ambush') {
      desired = {
        x: direction.x * (dashing ? 3.5 : 0.28) + flank.x * Math.sin(state.elapsed * 2.4 + enemy.position.x) * 0.82,
        y: direction.y * (dashing ? 3.5 : 0.28) + flank.y * Math.cos(state.elapsed * 2.4 + enemy.position.y) * 0.82,
      };
    }
    if (!dashing && enemy.definition.behavior === 'leech' && distance < 180) {
      desired = {
        x: direction.x * 1.45 + flank.x * Math.sin(state.elapsed * 5 + enemy.position.y) * 0.45,
        y: direction.y * 1.45 + flank.y * Math.sin(state.elapsed * 5 + enemy.position.x) * 0.45,
      };
    }
    if (!dashing && enemy.definition.behavior === 'ranged') {
      desired = rangedEnemyDesiredMovement(state, enemy, direction, flank, distance);
    }
    if (!dashing && enemy.definition.behavior === 'warden' && distance < 100) {
      desired = { x: flank.x * 0.4, y: flank.y * 0.4 };
    }
    if (enemy.definition.behavior === 'blink' && enemy.attackCooldown < -0.2) {
      enemy.position.x = clamp(player.position.x - direction.x * (130 + Math.sin(state.elapsed) * 40), 60, worldBounds.width - 60);
      enemy.position.y = clamp(player.position.y - direction.y * (90 + Math.cos(state.elapsed) * 50), 60, worldBounds.height - 60);
      enemy.attackCooldown = 2.3;
      enemy.dashCharge = 0.28;
      enemy.dashCooldown = 1.55;
    }
    desired = applyEnemySpecialMovement(state, enemy, desired, direction, flank, distance, deltaSeconds);
    if (enemy.boss) {
      desired = bossDesiredMovement(state, enemy, desired, direction, flank, distance);
      updateBossArenaRule(state, enemy, direction, flank, distance);
    }
    applyEnemySpecialAction(state, enemy, direction, flank, distance, deltaSeconds);

    if (enemy.definition.role === 'controller' && !enemy.boss && enemy.attackCooldown <= 0 && distance < 330) {
      addFieldEffect(
        state,
        controllerFieldKind(state),
        {
          x: enemy.position.x + direction.x * Math.min(130, distance * 0.55),
          y: enemy.position.y + direction.y * Math.min(130, distance * 0.55),
        },
        enemy.elite ? 62 : 46,
        enemy.elite ? 4.2 : 3.2,
        enemy.elite ? 1.7 : 1.15,
      );
      enemy.attackCooldown = enemy.elite ? 1.55 : 2.15;
    }

    const desiredLength = Math.hypot(desired.x, desired.y) || 1;
    enemy.velocity.x += desired.x / desiredLength * speed * 2.75 * deltaSeconds;
    enemy.velocity.y += desired.y / desiredLength * speed * 2.75 * deltaSeconds;
    enemy.velocity.x *= Math.pow(0.925, deltaSeconds * 60);
    enemy.velocity.y *= Math.pow(0.925, deltaSeconds * 60);
    enemy.position.x += enemy.velocity.x * deltaSeconds;
    enemy.position.y += enemy.velocity.y * deltaSeconds;
    keepInBounds(enemy.position, enemy.boss ? 58 : 18);

    const canShootProjectiles = enemy.boss || enemy.definition.behavior === 'ranged';
    if (canShootProjectiles && distance < 680) {
      if (enemy.projectileTelegraph !== undefined) {
        enemy.projectileTelegraph = Math.max(0, enemy.projectileTelegraph - deltaSeconds);
      }
      if (enemy.attackCooldown <= 0 && enemy.projectileTelegraph === undefined) {
        enemy.projectileTelegraph = enemy.boss ? 0.52 : enemy.elite ? 0.38 : 0.28;
        addFieldEffect(state, 'echo', enemy.position, enemy.boss ? 76 : enemy.elite ? 54 : 42, enemy.projectileTelegraph, 1);
      } else if (enemy.attackCooldown <= 0 && enemy.projectileTelegraph !== undefined && enemy.projectileTelegraph <= 0) {
        fireEnemyPattern(state, enemy, distance);
        enemy.projectileTelegraph = undefined;
      }
    } else {
      enemy.projectileTelegraph = undefined;
    }

    if (enemy.boss) {
      const healthRatio = enemy.hull / enemy.maxHull;
      const nextPhase = healthRatio < 0.34 ? 2 : healthRatio < 0.67 ? 1 : 0;
      if (nextPhase > enemy.phase) {
        enemy.phase = nextPhase;
        appendLog(state, `${enemy.boss.name}: ${enemy.boss.phases[nextPhase]}.`, 'danger');
        triggerBossPhase(state, enemy);
      }
    }
  }
}

function rangedEnemyDesiredMovement(
  state: GameState,
  enemy: EnemyInstance,
  direction: Vector2,
  flank: Vector2,
  distanceToPlayer: number,
): Vector2 {
  const idealRange = enemy.elite ? 350 : 310;
  const retreatRange = enemy.elite ? 250 : 220;
  const advanceRange = enemy.elite ? 450 : 410;
  const strafeSign = Math.sin(state.elapsed * 1.8 + enemy.position.x * 0.017 + enemy.position.y * 0.011) >= 0 ? 1 : -1;

  if (distanceToPlayer < retreatRange) {
    return {
      x: -direction.x * 1.15 + flank.x * strafeSign * 0.35,
      y: -direction.y * 1.15 + flank.y * strafeSign * 0.35,
    };
  }
  if (distanceToPlayer > advanceRange) {
    return {
      x: direction.x * 0.62 + flank.x * strafeSign * 0.38,
      y: direction.y * 0.62 + flank.y * strafeSign * 0.38,
    };
  }
  const rangeCorrection = (distanceToPlayer - idealRange) / idealRange;
  return {
    x: direction.x * Math.max(-0.42, Math.min(0.42, rangeCorrection)) + flank.x * strafeSign * 0.82,
    y: direction.y * Math.max(-0.42, Math.min(0.42, rangeCorrection)) + flank.y * strafeSign * 0.82,
  };
}

function shouldStartDash(enemy: EnemyInstance, distanceToPlayer: number): boolean {
  if (enemy.dashCooldown > 0 || enemy.dashCharge > 0) {
    return false;
  }
  if (enemy.boss) {
    return distanceToPlayer > 150 && distanceToPlayer < 430;
  }
  if (enemy.definition.behavior === 'ambush') {
    return distanceToPlayer > 90 && distanceToPlayer < 360;
  }
  if (enemy.definition.behavior === 'flank' || enemy.definition.behavior === 'soundHunter' || enemy.definition.behavior === 'leech') {
    return distanceToPlayer > 120 && distanceToPlayer < 300;
  }
  if (enemy.definition.behavior === 'swarm') {
    return distanceToPlayer > 80 && distanceToPlayer < 230 && enemy.elite;
  }
  return false;
}

function dashCooldownFor(enemy: EnemyInstance): number {
  if (enemy.boss) return 2.4;
  if (enemy.elite) return 1.45;
  if (enemy.definition.behavior === 'ambush') return 1.75;
  if (enemy.definition.behavior === 'leech') return 1.35;
  return 1.9;
}

function fireEnemyPattern(state: GameState, enemy: EnemyInstance, distanceToPlayer: number): void {
  enemy.hidden = false;
  if (enemy.boss) {
    fireBossPattern(state, enemy, distanceToPlayer);
    return;
  }

  if (fireSpecialEnemyPattern(state, enemy, distanceToPlayer)) {
    return;
  }

  if (enemy.definition.behavior === 'warden') {
    fireEnemyProjectile(state, enemy, 0, 160, 1.35, enemy.elite ? 12 : 10);
    if (enemy.elite && distanceToPlayer < 430) {
      fireEnemyProjectile(state, enemy, -0.22, 150, 0.65, 7);
      fireEnemyProjectile(state, enemy, 0.22, 150, 0.65, 7);
    }
    enemy.attackCooldown = enemy.elite ? 1.05 : 1.35;
    return;
  }

  const spread = enemy.elite ? 0.28 : 0.18;
  fireEnemyProjectile(state, enemy, 0, enemy.elite ? 255 : 225, 0.82, enemy.elite ? 8 : 6);
  fireEnemyProjectile(state, enemy, -spread, enemy.elite ? 235 : 210, 0.58, 5);
  fireEnemyProjectile(state, enemy, spread, enemy.elite ? 235 : 210, 0.58, 5);
  enemy.attackCooldown = enemy.elite ? 0.9 : 1.15;
}

function applyEnemySpecialMovement(
  state: GameState,
  enemy: EnemyInstance,
  desired: Vector2,
  direction: Vector2,
  flank: Vector2,
  distanceToPlayer: number,
  deltaSeconds: number,
): Vector2 {
  const special = enemy.definition.special;
  if (special === 'motionless-invisible-prowler') {
    enemy.hidden = Math.hypot(enemy.velocity.x, enemy.velocity.y) < 18 && state.sonarRevealed <= 0;
  }
  if (special === 'sonar-only-drifter') {
    enemy.hidden = state.sonarRevealed <= 0;
  }
  if (special === 'terrain-disguise-burst' || special === 'wall-edge-ambusher') {
    enemy.hidden = state.sonarRevealed <= 0 && distanceToPlayer > 115;
  }
  if (special === 'outside-vision-breach') {
    enemy.hidden = state.sonarRevealed <= 0 && distanceToPlayer > 210;
    if (distanceToPlayer > 250) {
      return { x: desired.x * 0.15 + flank.x * 1.2, y: desired.y * 0.15 + flank.y * 1.2 };
    }
  }
  if (special === 'pass-behind-stalker') {
    return { x: -direction.x * 0.12 + flank.x * 1.15, y: -direction.y * 0.12 + flank.y * 1.15 };
  }
  if (special === 'straight-line-jouster') {
    return enemy.dashCharge > 0
      ? { x: direction.x * 4.4, y: direction.y * 4.4 }
      : { x: direction.x * 0.12 + flank.x * Math.sign(Math.sin(state.elapsed * 2.8 + enemy.position.x)) * 0.35, y: direction.y * 0.12 + flank.y * Math.sign(Math.sin(state.elapsed * 2.8 + enemy.position.y)) * 0.35 };
  }
  if (special === 'velocity-predictor') {
    const predicted = {
      x: state.player.position.x + state.player.velocity.x * 0.45 - enemy.position.x,
      y: state.player.position.y + state.player.velocity.y * 0.45 - enemy.position.y,
    };
    const length = Math.hypot(predicted.x, predicted.y) || 1;
    return { x: predicted.x / length * 0.9 + flank.x * 0.35, y: predicted.y / length * 0.9 + flank.y * 0.35 };
  }
  if (special === 'surround-before-close' && distanceToPlayer > 95) {
    return { x: direction.x * 0.28 + flank.x * 1.35, y: direction.y * 0.28 + flank.y * 1.35 };
  }
  if (special === 'kelp-cover-pounce' && fieldSlowAt(state, enemy.position) < 1) {
    return { x: direction.x * 2.1, y: direction.y * 2.1 };
  }
  if (special === 'corridor-turn-blocker') {
    return { x: direction.x * 0.35 + flank.x * Math.sign(Math.sin(state.elapsed * 3.1)) * 1.25, y: direction.y * 0.35 + flank.y * Math.sign(Math.sin(state.elapsed * 3.1)) * 1.25 };
  }
  if (special === 'drone-formation-crossfire') {
    const formationOffset = Math.sin(state.elapsed * 2 + enemy.position.x) > 0 ? 1 : -1;
    return { x: direction.x * 0.32 + flank.x * formationOffset, y: direction.y * 0.32 + flank.y * formationOffset };
  }
  if (special === 'edge-pounce-crawler') {
    const nearEdge = enemy.position.x < 120 || enemy.position.x > worldBounds.width - 120 || enemy.position.y < 100 || enemy.position.y > worldBounds.height - 100;
    return nearEdge ? { x: direction.x * 1.8, y: direction.y * 1.8 } : { x: desired.x + flank.x * 0.65, y: desired.y + flank.y * 0.65 };
  }
  if (special === 'adaptive-kite-punisher' && Math.hypot(state.player.velocity.x, state.player.velocity.y) > 160) {
    return { x: direction.x * 1.65 + flank.x * 0.2, y: direction.y * 1.65 + flank.y * 0.2 };
  }
  if (special === 'grinder-cone-contact' && distanceToPlayer < 160) {
    return { x: direction.x * 1.25, y: direction.y * 1.25 };
  }
  if (special === 'glow-bait-system-slow' && distanceToPlayer > 160) {
    return { x: desired.x * 0.35, y: desired.y * 0.35 };
  }
  if (special === 'lure-flash-ambush' && distanceToPlayer < 170) {
    enemy.velocity.x += direction.x * 34 * deltaSeconds;
    enemy.velocity.y += direction.y * 34 * deltaSeconds;
  }
  if ((special === 'chain-lunge-window' || special === 'boost-punish-charge') && enemy.dashCharge > 0) {
    enemy.velocity.x += direction.x * 52 * deltaSeconds;
    enemy.velocity.y += direction.y * 52 * deltaSeconds;
  }
  return desired;
}

function applyEnemySpecialAction(
  state: GameState,
  enemy: EnemyInstance,
  direction: Vector2,
  flank: Vector2,
  distanceToPlayer: number,
  deltaSeconds: number,
): void {
  const special = enemy.definition.special;
  if (!special) return;
  const specialReady = (enemy.specialCooldown ?? 0) <= 0;

  if (special === 'damage-vent-heat' && enemy.hull < enemy.maxHull * 0.55 && specialReady) {
    addFieldEffect(state, 'heat', enemy.position, 86, 3.2, 1.6);
    enemy.specialCooldown = 2.4;
  }
  if (special === 'burning-trail-hunter' && Math.hypot(enemy.velocity.x, enemy.velocity.y) > 80) {
    addFieldEffect(state, 'heat', enemy.position, 34, 0.9, 0.7);
  }
  if (special === 'paradox-serpent' || special === 'delayed-trail-memory') {
    addFieldEffect(state, 'pressure', { ...enemy.position }, 30, 1.2, 0.7);
  }
  if (special === 'turn-slow-freeze-beam' && distanceToPlayer < 320 && specialReady) {
    addFieldEffect(state, 'ice', state.player.position, 66, 2.1, 1.4);
    state.player.velocity.x *= 0.72;
    state.player.velocity.y *= 0.72;
    enemy.specialCooldown = 3.1;
  }
  if (special === 'glow-bait-system-slow' && distanceToPlayer < 135) {
    state.player.energy = Math.max(0, state.player.energy - 4.2 * deltaSeconds);
    state.player.fireCooldown += 0.08 * deltaSeconds;
  }
  if (special === 'noise-fed-gnawer' && state.player.noise > 35) {
    enemy.velocity.x += direction.x * (state.player.noise * 0.32) * deltaSeconds;
    enemy.velocity.y += direction.y * (state.player.noise * 0.32) * deltaSeconds;
  }
  if (special === 'boost-punish-charge' && state.player.boostCooldown > 0.42 && specialReady) {
    enemy.velocity.x += direction.x * 240;
    enemy.velocity.y += direction.y * 240;
    enemy.specialCooldown = 2.4;
  }
  if (special === 'afterimage-blink' && specialReady) {
    addFieldEffect(state, 'echo', enemy.position, 72, 1.4, 0.9);
    enemy.specialCooldown = 2.6;
  }
  if (special === 'burrow-eruption-line' && specialReady) {
    addFieldEffect(state, 'heat', { x: enemy.position.x + direction.x * 140, y: enemy.position.y + direction.y * 140 }, 54, 2.3, 1.25);
    enemy.hidden = distanceToPlayer > 125 && state.sonarRevealed <= 0;
    enemy.specialCooldown = 2.9;
  }
  if (special === 'chain-lunge-window' && specialReady) {
    enemy.dashCharge = Math.max(enemy.dashCharge, 0.32);
    enemy.dashCooldown = 1.15;
    enemy.specialCooldown = 2.15;
  }
  if (special === 'rhythm-teleport' && specialReady) {
    enemy.position.x = clamp(state.player.position.x - direction.x * 150 + flank.x * 90, 70, worldBounds.width - 70);
    enemy.position.y = clamp(state.player.position.y - direction.y * 115 + flank.y * 70, 70, worldBounds.height - 70);
    enemy.dashCharge = 0.22;
    enemy.specialCooldown = 3.0;
  }
  if (special === 'blind-spot-vanisher' && specialReady) {
    enemy.hidden = state.sonarRevealed <= 0;
    enemy.position.x = clamp(state.player.position.x - direction.x * 165, 70, worldBounds.width - 70);
    enemy.position.y = clamp(state.player.position.y - direction.y * 125, 70, worldBounds.height - 70);
    enemy.specialCooldown = 3.4;
  }
  if (special === 'drone-formation-crossfire' && specialReady) {
    fireEnemyProjectile(state, enemy, -0.42, 205, 0.45, 6);
    fireEnemyProjectile(state, enemy, 0.42, 205, 0.45, 6);
    enemy.specialCooldown = 2.6;
  }
  if (special === 'sonar-vulnerable-wraith' && state.sonarRevealed > 0) {
    enemy.hull -= 2.2 * deltaSeconds;
    enemy.attackCooldown += 0.12 * deltaSeconds;
  }
  if (special === 'light-devouring-tank' && specialReady) {
    state.sonarRevealed = Math.max(0, state.sonarRevealed - 0.8);
    addFieldEffect(state, 'fog', enemy.position, 112, 3.4, 1.35);
    enemy.specialCooldown = 3.4;
  }
  if (special === 'temporary-rule-corruption' && specialReady) {
    state.player.corruption = Math.min(100, state.player.corruption + 2.8);
    state.player.sonarCooldown += 0.35;
    addFieldEffect(state, 'weak-point', state.player.position, 78, 2.2, 1.1);
    enemy.specialCooldown = 4.2;
  }
  if (special === 'false-route-siren' && specialReady) {
    addFieldEffect(state, 'pressure', { x: state.player.position.x + flank.x * 110, y: state.player.position.y + flank.y * 110 }, 72, 2.5, 1.2);
    enemy.specialCooldown = 3.6;
  }
  if (special === 'vine-tether-pull' && distanceToPlayer < 260 && specialReady) {
    state.player.velocity.x -= direction.x * 95;
    state.player.velocity.y -= direction.y * 95;
    addFieldEffect(state, 'kelp', state.player.position, 58, 2.4, 1.3);
    enemy.specialCooldown = 2.8;
  }
  if (special === 'current-strip-weaver' && specialReady) {
    addFieldEffect(state, 'echo', { x: enemy.position.x - direction.x * 45, y: enemy.position.y - direction.y * 45 }, 54, 2.6, 0.9);
    state.player.velocity.x += flank.x * 38;
    state.player.velocity.y += flank.y * 38;
    enemy.specialCooldown = 2.2;
  }
  if (special === 'expanding-spore-rings' && specialReady) {
    addFieldEffect(state, 'kelp', enemy.position, 86, 3.8, 1.25);
    enemy.specialCooldown = 3.0;
  }
  if (special === 'permanent-heat-corruptor' && specialReady) {
    addFieldEffect(state, 'heat', { x: enemy.position.x + direction.x * 95, y: enemy.position.y + direction.y * 95 }, 78, 7.5, 1.1);
    enemy.specialCooldown = 2.8;
  }
  if (special === 'expanding-ice-prison' && specialReady) {
    addFieldEffect(state, 'ice', state.player.position, 90, 3.6, 1.45);
    enemy.specialCooldown = 3.4;
  }
  if (special === 'growing-infection-seeds' && specialReady) {
    addFieldEffect(state, 'infestation', { x: enemy.position.x + flank.x * 65, y: enemy.position.y + flank.y * 65 }, 62, 5.2, 1.25);
    enemy.specialCooldown = 3.0;
  }
  if (special === 'living-wall-manipulator' && specialReady) {
    addFieldEffect(state, 'infestation', { x: worldBounds.width / 2, y: enemy.position.y }, 110, 4.5, 1.4);
    enemy.specialCooldown = 4.2;
  }
  if (special === 'hold-still-pressure-wave' && specialReady) {
    addFieldEffect(state, 'pressure', enemy.position, 112, 2.8, 1.45);
    if (Math.hypot(state.player.velocity.x, state.player.velocity.y) > 35) {
      state.player.pressure = Math.min(100, state.player.pressure + 4.2);
    }
    enemy.specialCooldown = 3.2;
  }
  if (special === 'direct-energy-drain' && distanceToPlayer < 155) {
    state.player.energy = Math.max(0, state.player.energy - 8 * deltaSeconds);
  }
  if (special === 'hive-shepherd' || special === 'parasite-buffer-summoner') {
    for (const ally of state.enemies) {
      if (ally !== enemy && ally.definition.role === 'parasite' && distance(ally.position, enemy.position) < 220) {
        ally.attackCooldown = Math.max(0, ally.attackCooldown - 0.22 * deltaSeconds);
      }
    }
  }
}

function fireSpecialEnemyPattern(state: GameState, enemy: EnemyInstance, distanceToPlayer: number): boolean {
  switch (enemy.definition.special) {
    case 'solar-flash-washout':
      addFieldEffect(state, 'sunlight', state.player.position, 92, 2.2, 1.4);
      fireEnemyProjectile(state, enemy, 0, 185, 0.65, 9, { fieldOnExpire: 'sunlight' });
      enemy.attackCooldown = 1.35;
      return true;
    case 'slow-heat-orb':
      fireEnemyProjectile(state, enemy, 0, 105, 0.7, 13, { fieldOnExpire: 'heat' });
      enemy.attackCooldown = 1.45;
      return true;
    case 'multi-head-vine-lanes':
      for (const angle of [-0.62, 0, 0.62]) fireEnemyProjectile(state, enemy, angle, 175, 0.62, 8, { fieldOnExpire: 'kelp' });
      enemy.attackCooldown = 1.25;
      return true;
    case 'false-sonar-decoys':
      fireEnemyProjectile(state, enemy, 0, 170, 0.75, 8, { fieldOnExpire: 'fog' });
      fireEnemyProjectile(state, enemy, -0.5, 135, 0, 7);
      fireEnemyProjectile(state, enemy, 0.5, 135, 0, 7);
      enemy.attackCooldown = 1.25;
      return true;
    case 'charged-corridor-sniper':
      fireEnemyProjectile(state, enemy, 0, 330, 1.15, 6);
      enemy.attackCooldown = distanceToPlayer < 260 ? 1.2 : 1.55;
      return true;
    case 'coral-field-arranger':
      addFieldEffect(state, 'coral', state.player.position, 72, 3.6, 1.3);
      fireEnemyProjectile(state, enemy, -0.28, 195, 0.6, 7, { fieldOnExpire: 'coral' });
      fireEnemyProjectile(state, enemy, 0.28, 195, 0.6, 7, { fieldOnExpire: 'coral' });
      enemy.attackCooldown = 1.35;
      return true;
    case 'actual-mine-layer':
      state.projectiles.push({
        id: `mine-layer-${enemy.id}-${state.elapsed}`,
        owner: 'enemy',
        position: { ...enemy.position },
        velocity: { x: 0, y: 0 },
        damage: enemy.definition.damage * 0.85,
        ttl: 4.2,
        radius: 11,
        fieldOnExpire: 'machine-plate',
      });
      enemy.attackCooldown = 1.7;
      return true;
    case 'alternating-weapon-modes': {
      const wide = Math.floor(state.elapsed) % 2 === 0;
      for (const angle of wide ? [-0.48, 0, 0.48] : [-0.18, 0.18]) fireEnemyProjectile(state, enemy, angle, wide ? 210 : 285, wide ? 0.6 : 0.9, wide ? 7 : 9);
      enemy.attackCooldown = wide ? 1.05 : 1.25;
      return true;
    }
    case 'delayed-echo-strike':
      fireEnemyProjectile(state, enemy, 0, 130, 0.55, 8, { curve: 0.85, fieldOnExpire: 'pressure' });
      enemy.attackCooldown = 1.25;
      return true;
    default:
      return false;
  }
}

function bossDesiredMovement(
  state: GameState,
  enemy: EnemyInstance,
  desired: Vector2,
  direction: Vector2,
  flank: Vector2,
  distanceToPlayer: number,
): Vector2 {
  const phase = enemy.phase + 1;
  if (state.biome.id === 'sunlit-shallows') {
    return {
      x: direction.x * 0.62 + flank.x * Math.sin(state.elapsed * (1.4 + phase * 0.25)) * 1.1,
      y: direction.y * 0.62 + flank.y * Math.cos(state.elapsed * (1.4 + phase * 0.25)) * 1.1,
    };
  }
  if (state.biome.id === 'kelp-graveyards') {
    return distanceToPlayer < 190 ? { x: -direction.x * 0.35 + flank.x * 0.65, y: -direction.y * 0.35 + flank.y * 0.65 } : desired;
  }
  if (state.biome.id === 'thermal-scar') {
    return {
      x: direction.x * (distanceToPlayer > 260 ? 1.15 : 0.35) + flank.x * Math.sin(state.elapsed * 2.2) * 0.55,
      y: direction.y * (distanceToPlayer > 260 ? 1.15 : 0.35) + flank.y * Math.sin(state.elapsed * 2.2) * 0.55,
    };
  }
  if (state.biome.id === 'blackwater-abyss' || state.biome.id === 'hollow-trench') {
    enemy.hidden = state.sonarRevealed <= 0 && distanceToPlayer > 180;
    return {
      x: desired.x + flank.x * Math.sin(state.elapsed * 2.7 + enemy.phase) * 0.55,
      y: desired.y + flank.y * Math.cos(state.elapsed * 2.7 + enemy.phase) * 0.55,
    };
  }
  if (state.biome.id === 'coral-catacombs' || state.biome.id === 'machine-grave') {
    return {
      x: direction.x * 0.42 + flank.x * Math.sign(Math.sin(state.elapsed * (1.2 + phase * 0.2))) * 0.9,
      y: direction.y * 0.42 + flank.y * Math.sign(Math.cos(state.elapsed * (1.2 + phase * 0.2))) * 0.9,
    };
  }
  if (state.biome.id === 'frozen-deep') {
    return { x: desired.x * 0.74, y: desired.y * 0.74 };
  }
  if (state.biome.id === 'pressure-veil') {
    return {
      x: desired.x + Math.sin(state.elapsed * 1.6 + enemy.phase) * 0.65,
      y: desired.y + Math.cos(state.elapsed * 1.25 + enemy.phase) * 0.65,
    };
  }
  return desired;
}

function updateBossArenaRule(
  state: GameState,
  enemy: EnemyInstance,
  direction: Vector2,
  flank: Vector2,
  distanceToPlayer: number,
): void {
  if (!enemy.boss || enemy.bossArenaCooldown && enemy.bossArenaCooldown > 0) {
    return;
  }
  const phase = enemy.phase + 1;
  enemy.bossArenaCooldown = Math.max(1.25, 3.2 - enemy.phase * 0.45);
  const ahead = {
    x: enemy.position.x + direction.x * Math.min(260, Math.max(120, distanceToPlayer * 0.55)),
    y: enemy.position.y + direction.y * Math.min(260, Math.max(120, distanceToPlayer * 0.55)),
  };
  if (state.biome.id === 'sunlit-shallows') {
    addFieldEffect(state, 'sunlight', ahead, 100 + phase * 22, 3.2, 1.2 + phase * 0.35);
    state.player.velocity.x += direction.x * (22 + phase * 8);
    state.player.velocity.y += direction.y * (22 + phase * 8);
    return;
  }
  if (state.biome.id === 'kelp-graveyards') {
    addFieldEffect(state, 'kelp', ahead, 92 + phase * 28, 4.8, 1.4 + phase * 0.28);
    spawnBossHazard(state, enemy, 'kelp-wall', ahead, 0.72);
    return;
  }
  if (state.biome.id === 'thermal-scar') {
    addFieldEffect(state, 'heat', ahead, 88 + phase * 24, 3.8, 1.8 + phase * 0.35);
    spawnBossHazard(state, enemy, phase >= 2 ? 'pressure-crack' : 'magma-vent', ahead, 0.8);
    state.player.pressure = Math.min(100, state.player.pressure + 0.9 + phase * 0.35);
    return;
  }
  if (state.biome.id === 'blackwater-abyss') {
    addFieldEffect(state, 'fog', state.player.position, 120 + phase * 25, 3.2, 1.5 + phase * 0.25);
    state.sonarRevealed = Math.max(0, state.sonarRevealed - 0.45);
    return;
  }
  if (state.biome.id === 'coral-catacombs') {
    addFieldEffect(state, 'coral', ahead, 82 + phase * 18, 4.2, 1.3 + phase * 0.2);
    addFieldEffect(state, 'coral', { x: ahead.x + flank.x * 130, y: ahead.y + flank.y * 130 }, 58 + phase * 14, 3.6, 1.1);
    spawnBossHazard(state, enemy, 'shifting-coral', { x: ahead.x + flank.x * 80, y: ahead.y + flank.y * 80 }, 0.68);
    return;
  }
  if (state.biome.id === 'frozen-deep') {
    addFieldEffect(state, 'ice', ahead, 100 + phase * 26, 4.4, 1.45 + phase * 0.24);
    spawnBossHazard(state, enemy, 'freeze-fog', ahead, 0.7);
    state.player.velocity.x *= 0.96;
    state.player.velocity.y *= 0.96;
    return;
  }
  if (state.biome.id === 'machine-grave') {
    addFieldEffect(state, 'machine-plate', ahead, 72 + phase * 20, 4.5, 1.2 + phase * 0.25);
    spawnBossMine(state, enemy, ahead, 0.75 + phase * 0.12);
    spawnBossHazard(state, enemy, phase >= 2 ? 'turbine' : 'mine', ahead, 0.75);
    return;
  }
  if (state.biome.id === 'flesh-reef') {
    addFieldEffect(state, 'infestation', ahead, 96 + phase * 24, 5.2, 1.35 + phase * 0.25);
    spawnBossHazard(state, enemy, 'living-wall', ahead, 0.7);
    return;
  }
  if (state.biome.id === 'pressure-veil') {
    addFieldEffect(state, 'pressure', ahead, 92 + phase * 22, 3.5, 1.35 + phase * 0.3);
    spawnBossHazard(state, enemy, 'pressure-implosion', ahead, 0.74);
    state.player.velocity.x += Math.sin(state.elapsed * 2.4) * (20 + phase * 8);
    state.player.velocity.y += Math.cos(state.elapsed * 2.1) * (20 + phase * 8);
    return;
  }
  if (state.biome.id === 'hollow-trench') {
    addFieldEffect(state, 'weak-point', ahead, 86 + phase * 24, 3.4, 1.7 + phase * 0.32);
    spawnBossHazard(state, enemy, 'corruption-storm', ahead, 0.75);
    state.player.corruption = Math.min(100, state.player.corruption + 0.55 + phase * 0.25);
  }
}

function fireBossPattern(state: GameState, enemy: EnemyInstance, distanceToPlayer: number): void {
  const phase = enemy.phase;
  fireBossSpecificPattern(state, enemy, phase, distanceToPlayer);
  if (state.biome.id === 'sunlit-shallows') {
    for (const angle of [-0.38, -0.16, 0.16, 0.38]) {
      fireEnemyProjectile(state, enemy, angle, 245 + phase * 30, 0.62 + phase * 0.08, 7 + phase);
    }
    addFieldEffect(state, 'sunlight', enemy.position, 80 + phase * 22, 1.6, 1.1);
    enemy.attackCooldown = 0.82;
    return;
  }
  if (state.biome.id === 'kelp-graveyards') {
    for (const angle of [-0.52, 0, 0.52]) {
      fireEnemyProjectile(state, enemy, angle, 190 + phase * 24, 0.68 + phase * 0.08, 8 + phase, { fieldOnExpire: 'kelp' });
    }
    enemy.attackCooldown = 0.95;
    return;
  }
  if (state.biome.id === 'thermal-scar') {
    for (const angle of [-0.26, 0.26]) {
      fireEnemyProjectile(state, enemy, angle, 180 + phase * 25, 0.92 + phase * 0.1, 11 + phase, { fieldOnExpire: 'heat' });
    }
    enemy.attackCooldown = 1.05;
    return;
  }
  if (state.biome.id === 'blackwater-abyss') {
    fireEnemyProjectile(state, enemy, 0, 150 + phase * 20, 0.95 + phase * 0.08, 9 + phase, { fieldOnExpire: 'fog' });
    fireEnemyProjectile(state, enemy, -0.44, 120, 0, 7);
    fireEnemyProjectile(state, enemy, 0.44, 120, 0, 7);
    enemy.attackCooldown = 1.0;
    return;
  }
  if (state.biome.id === 'coral-catacombs') {
    for (const angle of [-0.62, -0.24, 0.24, 0.62]) {
      fireEnemyProjectile(state, enemy, angle, 230 + phase * 24, 0.58 + phase * 0.08, 7 + phase, { fieldOnExpire: 'coral' });
    }
    enemy.attackCooldown = 0.9;
    return;
  }
  if (state.biome.id === 'frozen-deep') {
    for (const angle of [-0.22, 0, 0.22]) {
      fireEnemyProjectile(state, enemy, angle, 215 + phase * 18, 0.62 + phase * 0.08, 8 + phase, { fieldOnExpire: 'ice' });
    }
    enemy.attackCooldown = 1.0;
    return;
  }
  if (state.biome.id === 'machine-grave') {
    fireEnemyProjectile(state, enemy, 0, 260 + phase * 25, 0.75 + phase * 0.08, 7 + phase);
    for (const offset of [-0.42, 0.42]) {
      const point = {
        x: enemy.position.x + Math.cos(Math.atan2(state.player.position.y - enemy.position.y, state.player.position.x - enemy.position.x) + offset) * 150,
        y: enemy.position.y + Math.sin(Math.atan2(state.player.position.y - enemy.position.y, state.player.position.x - enemy.position.x) + offset) * 150,
      };
      spawnBossMine(state, enemy, point, 0.82 + phase * 0.1);
    }
    enemy.attackCooldown = 1.05;
    return;
  }
  if (state.biome.id === 'flesh-reef') {
    for (const angle of [-0.32, 0, 0.32]) {
      fireEnemyProjectile(state, enemy, angle, 165 + phase * 20, 0.72 + phase * 0.08, 10 + phase, { fieldOnExpire: 'infestation' });
    }
    enemy.attackCooldown = 0.98;
    return;
  }
  if (state.biome.id === 'pressure-veil') {
    for (const angle of [-0.34, 0, 0.34]) {
      fireEnemyProjectile(state, enemy, angle, 220 + phase * 26, 0.68 + phase * 0.08, 8 + phase, {
        curve: angle < 0 ? -1.1 - phase * 0.25 : 1.1 + phase * 0.25,
        fieldOnExpire: 'pressure',
      });
    }
    enemy.attackCooldown = 0.88;
    return;
  }
  if (state.biome.id === 'hollow-trench') {
    const spread = distanceToPlayer < 260 ? 0.58 : 0.34;
    fireEnemyProjectile(state, enemy, 0, 245 + phase * 26, 0.9 + phase * 0.1, 8 + phase, { fieldOnExpire: 'weak-point' });
    for (const angle of [-spread, spread, spread * 1.6]) {
      fireEnemyProjectile(state, enemy, angle, 180, 0, 7);
    }
    enemy.attackCooldown = 0.9;
    return;
  }

  const spread = phase >= 2 ? 0.52 : phase >= 1 ? 0.38 : 0.24;
  const shots = phase >= 2 ? [-spread, -spread * 0.5, 0, spread * 0.5, spread] : [-spread, 0, spread];
  for (const angle of shots) {
    fireEnemyProjectile(state, enemy, angle, 225 + phase * 35, 0.55 + phase * 0.08, 7 + phase);
  }
  enemy.attackCooldown = 0.78;
}

function fireBossSpecificPattern(state: GameState, enemy: EnemyInstance, phase: number, distanceToPlayer: number): void {
  const pattern = enemy.boss?.patternId;
  if (!pattern) return;
  const center = { x: worldBounds.width / 2, y: worldBounds.height / 2 };
  const toPlayer = {
    x: state.player.position.x - enemy.position.x,
    y: state.player.position.y - enemy.position.y,
  };
  const angle = Math.atan2(toPlayer.y, toPlayer.x);
  const side = Math.sin(state.elapsed + phase) >= 0 ? 1 : -1;

  if (pattern === 'reef-tyrant') {
    fireEnemyProjectile(state, enemy, 0, 330 + phase * 28, 0.9, 13 + phase);
  } else if (pattern === 'twinmaw-current-lords') {
    fireEnemyProjectile(state, enemy, side * 0.72, 235, 0.55, 8, { fieldOnExpire: 'echo' });
  } else if (pattern === 'leviathan-fry-matriarch') {
    addFieldEffect(state, 'sunlight', { x: state.player.position.x - Math.cos(angle) * 80, y: state.player.position.y - Math.sin(angle) * 80 }, 52 + phase * 15, 2.4, 1.1);
  } else if (pattern === 'sunflare-devourer') {
    fireEnemyProjectile(state, enemy, -0.5, 130, 0, 9);
    fireEnemyProjectile(state, enemy, 0.5, 130, 0, 9);
  } else if (pattern === 'horizon-emperor') {
    state.player.velocity.x += Math.cos(angle) * (28 + phase * 9);
    state.player.velocity.y += Math.sin(angle) * (28 + phase * 9);
  } else if (pattern === 'drowned-harvester') {
    fireEnemyProjectile(state, enemy, side * 0.38, 210, 0.7, 10, { fieldOnExpire: 'kelp' });
  } else if (pattern === 'kelp-maw-twins') {
    addFieldEffect(state, 'kelp', { x: center.x + side * 150, y: center.y }, 72, 3.4, 1.25);
    spawnBossHazard(state, enemy, 'kelp-wall', { x: center.x + side * 185, y: center.y }, 0.72);
  } else if (pattern === 'cathedral-root') {
    state.player.oxygen = Math.max(0, state.player.oxygen - (1.8 + phase * 0.5));
    spawnBossHazard(state, enemy, 'spore-cloud', state.player.position, 0.62);
  } else if (pattern === 'leviathan-vinecoil') {
    addFieldEffect(state, 'kelp', center, 120 + phase * 25, 3.4, 1.45);
    spawnBossHazard(state, enemy, 'undertow', center, 0.78);
  } else if (pattern === 'grave-bloom') {
    addFieldEffect(state, 'kelp', state.player.position, 88 + phase * 22, 4.4, 1.55);
    spawnBossHazard(state, enemy, 'living-wall', state.player.position, 0.68);
  } else if (pattern === 'furnace-maw') {
    addFieldEffect(state, 'heat', state.player.position, 62 + phase * 12, 2.5, 1.35);
    spawnBossHazard(state, enemy, phase >= 1 ? 'pressure-crack' : 'magma-vent', state.player.position, 0.76);
  } else if (pattern === 'ash-cyclops') {
    fireEnemyProjectile(state, enemy, 0, 360, 1.05, 5 + phase);
    spawnBossHazard(state, enemy, 'steam-jet', { x: center.x + side * 130, y: center.y }, 0.68);
  } else if (pattern === 'molten-cathedral') {
    addFieldEffect(state, 'heat', center, 135, 4.2, 1.35);
    spawnBossHazard(state, enemy, 'pressure-crack', center, 0.82);
  } else if (pattern === 'searing-crown') {
    state.sonarRevealed = Math.max(0, state.sonarRevealed - 0.55);
    addFieldEffect(state, 'heat', enemy.position, 118, 2.6, 1.2);
  } else if (pattern === 'worldburn-leviathan') {
    state.player.pressure = Math.min(100, state.player.pressure + 3.2 + phase);
  } else if (pattern === 'blind-choir') {
    state.player.noise = Math.min(100, state.player.noise + 8 + phase * 3);
  } else if (pattern === 'abyss-watcher') {
    enemy.hidden = state.sonarRevealed <= 0;
    fireEnemyProjectile(state, enemy, side * 0.18, 250, 0.8, 8, { fieldOnExpire: 'fog' });
  } else if (pattern === 'hollow-organism') {
    addFieldEffect(state, 'fog', { x: state.player.position.x + side * 80, y: state.player.position.y }, 95, 3.1, 1.25);
  } else if (pattern === 'deepveil-monarch') {
    fireEnemyProjectile(state, enemy, -0.65, 120, 0, 8);
    fireEnemyProjectile(state, enemy, 0.65, 120, 0, 8);
  } else if (pattern === 'black-choir') {
    state.sonarRevealed = 0;
    addFieldEffect(state, 'fog', center, 160, 3.4, 1.7);
  } else if (pattern === 'reefback-matron') {
    addFieldEffect(state, 'coral', { x: state.player.position.x - Math.cos(angle) * 90, y: state.player.position.y - Math.sin(angle) * 90 }, 75, 3.3, 1.2);
    spawnBossHazard(state, enemy, 'coral-spikes', state.player.position, 0.62);
  } else if (pattern === 'maze-maw') {
    fireEnemyProjectile(state, enemy, Math.PI * 0.5 * side, 205, 0.72, 8, { fieldOnExpire: 'coral' });
  } else if (pattern === 'spiral-guardian') {
    for (const offset of [-1.1, 1.1]) fireEnemyProjectile(state, enemy, offset * side, 225, 0.45, 7, { curve: offset * 0.8 });
    spawnBossHazard(state, enemy, 'shifting-coral', { x: center.x + Math.cos(state.elapsed) * 180, y: center.y + Math.sin(state.elapsed) * 110 }, 0.65);
  } else if (pattern === 'limestone-serpent') {
    addFieldEffect(state, 'coral', center, 130 + phase * 20, 2.8, 1.35);
  } else if (pattern === 'catacomb-crownbeast') {
    addFieldEffect(state, 'coral', state.player.position, 92 + phase * 20, 3.8, 1.5);
  } else if (pattern === 'icebreaker-crown') {
    fireEnemyProjectile(state, enemy, 0, 310, 0.82, 10, { fieldOnExpire: 'ice' });
    spawnBossHazard(state, enemy, 'ice-collapse', state.player.position, 0.7);
  } else if (pattern === 'frostglass-twins') {
    fireEnemyProjectile(state, enemy, -0.38, 210, 0.58, 8, { fieldOnExpire: 'ice' });
    fireEnemyProjectile(state, enemy, 0.38, 210, 0.58, 8, { fieldOnExpire: 'ice' });
  } else if (pattern === 'pale-engine-husk-boss') {
    state.player.boostCooldown += 0.24 + phase * 0.08;
    spawnBossHazard(state, enemy, 'freeze-fog', { x: state.player.position.x + side * 70, y: state.player.position.y }, 0.66);
  } else if (pattern === 'cryo-monarch') {
    addFieldEffect(state, 'ice', { x: center.x + side * 165, y: center.y }, 105, 4.5, 1.45);
    spawnBossHazard(state, enemy, 'ice-sheet', { x: center.x + side * 165, y: center.y }, 0.74);
  } else if (pattern === 'absolute-zero-leviathan') {
    state.player.velocity.x *= 0.74;
    state.player.velocity.y *= 0.74;
    spawnBossHazard(state, enemy, 'ice-collapse', state.player.position, 0.64);
  } else if (pattern === 'iron-leviathan') {
    spawnBossMine(state, enemy, { x: state.player.position.x - Math.cos(angle) * 70, y: state.player.position.y - Math.sin(angle) * 70 }, 0.7);
    spawnBossHazard(state, enemy, 'mine', state.player.position, 0.62);
  } else if (pattern === 'factory-spine') {
    state.player.velocity.x += side * (42 + phase * 8);
    addFieldEffect(state, 'machine-plate', center, 130, 3.2, 1.25);
    spawnBossHazard(state, enemy, 'conveyor', center, 0.7);
  } else if (pattern === 'assembly-cathedral') {
    addFieldEffect(state, 'machine-plate', { x: state.player.position.x + side * 80, y: state.player.position.y }, 82, 3.6, 1.25);
    spawnBossHazard(state, enemy, 'turbine', { x: state.player.position.x + side * 80, y: state.player.position.y }, 0.66);
  } else if (pattern === 'forge-king') {
    fireEnemyProjectile(state, enemy, 0, distanceToPlayer < 260 ? 330 : 230, 0.9, 9);
  } else if (pattern === 'machine-choir') {
    for (const offset of [-0.7, 0, 0.7]) spawnBossMine(state, enemy, { x: center.x + Math.cos(angle + offset) * 145, y: center.y + Math.sin(angle + offset) * 95 }, 0.62);
  } else if (pattern === 'brood-cathedral') {
    addFieldEffect(state, 'infestation', enemy.position, 108, 4.6, 1.3);
    spawnBossHazard(state, enemy, 'spore-cloud', enemy.position, 0.68);
  } else if (pattern === 'flesh-regent') {
    enemy.hull = Math.min(enemy.maxHull, enemy.hull + 1.6 + phase * 0.6);
  } else if (pattern === 'organ-throne') {
    addFieldEffect(state, 'infestation', center, 145, 3.5, 1.45);
    spawnBossHazard(state, enemy, 'parasite-pool', center, 0.74);
  } else if (pattern === 'bloom-saint') {
    addFieldEffect(state, 'infestation', state.player.position, 88, 5.2, 1.45);
    spawnBossHazard(state, enemy, 'spore-burst', state.player.position, 0.7);
  } else if (pattern === 'leviathan-heart') {
    addFieldEffect(state, 'infestation', center, 175, 5.0, 1.65);
  } else if (pattern === 'pressure-warden') {
    addFieldEffect(state, 'pressure', state.player.position, 95, 2.8, 1.35);
  } else if (pattern === 'folded-maw') {
    fireEnemyProjectile(state, enemy, side * 0.44, 220, 0.7, 8, { curve: side * 1.5, fieldOnExpire: 'pressure' });
    spawnBossHazard(state, enemy, 'space-tear', { x: state.player.position.x - state.player.velocity.x * 0.25, y: state.player.position.y - state.player.velocity.y * 0.25 }, 0.7);
  } else if (pattern === 'veil-oracle') {
    fireEnemyProjectile(state, enemy, -0.55, 145, 0, 8);
    fireEnemyProjectile(state, enemy, 0.55, 145, 0, 8);
  } else if (pattern === 'bent-leviathan') {
    state.player.velocity.x += Math.sin(state.elapsed * 3) * 60;
    state.player.velocity.y += Math.cos(state.elapsed * 2.6) * 60;
    spawnBossHazard(state, enemy, 'gravity-distortion', center, 0.68);
  } else if (pattern === 'paradox-godform') {
    addFieldEffect(state, 'pressure', { x: state.player.position.x - state.player.velocity.x * 0.35, y: state.player.position.y - state.player.velocity.y * 0.35 }, 102, 3.6, 1.5);
    spawnBossHazard(state, enemy, 'pressure-implosion', { x: state.player.position.x - state.player.velocity.x * 0.35, y: state.player.position.y - state.player.velocity.y * 0.35 }, 0.74);
  } else if (pattern === 'hollow-witness') {
    addFieldEffect(state, 'weak-point', state.player.position, 75, 2.8, 1.35);
  } else if (pattern === 'deadlight-regent') {
    state.player.energy = Math.max(0, state.player.energy - 7 - phase * 2);
  } else if (pattern === 'trench-choir') {
    fireEnemyProjectile(state, enemy, side * 0.8, 160, 0, 7, { fieldOnExpire: 'weak-point' });
  } else if (pattern === 'drowned-star') {
    state.player.velocity.x += (center.x - state.player.position.x) * 0.035;
    state.player.velocity.y += (center.y - state.player.position.y) * 0.035;
    spawnBossHazard(state, enemy, 'gravity-distortion', center, 0.82);
  } else if (pattern === 'thing-below-all-water') {
    state.player.corruption = Math.min(100, state.player.corruption + 3.5 + phase);
    addFieldEffect(state, 'weak-point', center, 190, 4.4, 1.7);
    spawnBossHazard(state, enemy, 'void-rift', center, 0.9);
  }
}

function spawnBossMine(state: GameState, enemy: EnemyInstance, position: Vector2, damageScale: number): void {
  state.projectiles.push({
    id: `boss-mine-${enemy.id}-${state.elapsed}-${state.projectiles.length}`,
    owner: 'enemy',
    position: { ...position },
    velocity: { x: 0, y: 0 },
    damage: enemy.definition.damage * damageScale,
    ttl: 3.6,
    radius: 12 + enemy.phase * 2,
    fieldOnExpire: 'machine-plate',
  });
}

function spawnBossHazard(
  state: GameState,
  enemy: EnemyInstance,
  kind: HazardKind,
  position: Vector2,
  damageScale: number,
): void {
  state.hazards ??= [];
  const activeBossHazards = state.hazards.filter((hazard) => hazard.bossOwned && hazard.ttl !== undefined);
  if (activeBossHazards.length >= 7) {
    const oldest = activeBossHazards[0];
    state.hazards = state.hazards.filter((hazard) => hazard !== oldest);
  }
  const phase = enemy.phase + 1;
  state.hazards.push({
    id: `boss-hazard-${enemy.id}-${kind}-${state.elapsed}-${state.hazards.length}`,
    kind,
    position: {
      x: clamp(position.x, 72, worldBounds.width - 72),
      y: clamp(position.y, 72, worldBounds.height - 72),
    },
    radius: bossHazardRadius(kind) + phase * 9,
    damage: bossHazardDamage(kind) * damageScale * (1 + phase * 0.08),
    phase: kind.includes('mine') ? 0 : state.elapsed * 0.7,
    pulseRate: 0.82 + phase * 0.12,
    intensity: 1 + phase * 0.15,
    ttl: 5.2 + phase * 0.7,
    cooldown: kind.includes('mine') ? 0.65 : 0,
    direction: normalizedVector(Math.cos(state.elapsed + phase), Math.sin(state.elapsed * 0.7 + phase)),
    bossOwned: true,
  });
}

function bossHazardRadius(kind: HazardKind): number {
  if (kind.includes('mine')) return 44;
  if (kind === 'conveyor' || kind === 'strong-current') return 128;
  if (kind === 'sonar-fog' || kind === 'ash-storm' || kind === 'darkness-zone' || kind === 'corruption-storm') return 118;
  if (kind === 'pressure-implosion' || kind === 'space-tear' || kind === 'gravity-distortion') return 96;
  if (kind === 'magma-vent' || kind === 'steam-jet') return 70;
  if (kind === 'ice-sheet' || kind === 'freeze-fog' || kind === 'ice-collapse') return 86;
  if (kind === 'kelp-wall' || kind === 'living-wall' || kind === 'parasite-pool') return 84;
  if (kind === 'coral-spikes' || kind === 'shifting-coral' || kind === 'reef-tunnel') return 72;
  return 88;
}

function bossHazardDamage(kind: HazardKind): number {
  if (kind.includes('mine')) return 12.5;
  if (kind === 'turbine' || kind === 'pressure-implosion') return 7.6;
  if (kind === 'magma-vent' || kind === 'ice-collapse' || kind === 'power-grid') return 4.5;
  if (kind === 'coral-spikes' || kind === 'shifting-coral' || kind === 'space-tear') return 3.2;
  if (kind === 'spore-cloud' || kind === 'spore-burst' || kind === 'parasite-pool' || kind === 'corruption-storm') return 2.5;
  return 1.7;
}

function fieldSlowAt(state: GameState, position: Vector2): number {
  let slow = 1;
  for (const effect of state.fieldEffects) {
    if (!['kelp', 'fog', 'ice', 'infestation', 'coral'].includes(effect.kind)) continue;
    if (distance(effect.position, position) <= effect.radius) {
      slow *= Math.max(0.42, 1 - effect.strength * 0.08);
    }
  }
  return slow;
}

function triggerBossPhase(state: GameState, enemy: EnemyInstance): void {
  const phaseKind = bossFieldKind(state);
  state.fieldEffects.push({
    id: `boss-field-${enemy.id}-${enemy.phase}-${state.elapsed}`,
    kind: phaseKind,
    position: { ...enemy.position },
    radius: 95 + enemy.phase * 45,
    ttl: 5 + enemy.phase * 2,
    strength: 1.8 + enemy.phase,
  });
  const ringKind = state.biome.id === 'sunlit-shallows' ? 'sunlight'
    : state.biome.id === 'blackwater-abyss' ? 'fog'
      : state.biome.id === 'hollow-trench' ? 'weak-point'
        : phaseKind;
  for (let lane = 0; lane < 3 + enemy.phase; lane += 1) {
    const angle = lane / (3 + enemy.phase) * Math.PI * 2 + state.elapsed * 0.3;
    state.fieldEffects.push({
      id: `boss-arena-${enemy.id}-${enemy.phase}-${lane}-${state.elapsed}`,
      kind: ringKind,
      position: {
        x: worldBounds.width / 2 + Math.cos(angle) * (170 + enemy.phase * 72),
        y: worldBounds.height / 2 + Math.sin(angle) * (110 + enemy.phase * 48),
      },
      radius: 62 + enemy.phase * 20,
      ttl: 5.5 + enemy.phase * 1.5,
      strength: 1.2 + enemy.phase * 0.45,
    });
  }
  state.player.pressure = Math.min(100, state.player.pressure + 3 + enemy.phase * 2);
  state.player.corruption = Math.min(100, state.player.corruption + (state.biome.id === 'hollow-trench' ? 4 : 1));
  enemy.bossArenaCooldown = 0.35;
  const shots = 5 + enemy.phase * 3;
  for (let index = 0; index < shots; index += 1) {
    const angle = index / shots * Math.PI * 2 + state.elapsed;
    state.projectiles.push({
      id: `boss-ring-${enemy.id}-${enemy.phase}-${index}-${state.elapsed}`,
      owner: 'enemy',
      position: { ...enemy.position },
      velocity: { x: Math.cos(angle) * 170, y: Math.sin(angle) * 170 },
      damage: enemy.definition.damage * (0.45 + enemy.phase * 0.12),
      ttl: 2.4,
      radius: 7 + enemy.phase,
    });
  }
}

function bossFieldKind(state: GameState): FieldEffect['kind'] {
  if (state.biome.id === 'sunlit-shallows') return 'sunlight';
  if (state.biome.id === 'thermal-scar') return 'heat';
  if (state.biome.id === 'kelp-graveyards') return 'kelp';
  if (state.biome.id === 'coral-catacombs') return 'coral';
  if (state.biome.id === 'frozen-deep') return 'ice';
  if (state.biome.id === 'flesh-reef') return 'infestation';
  if (state.biome.id === 'pressure-veil') return 'pressure';
  if (state.biome.id === 'machine-grave') return 'machine-plate';
  if (state.biome.id === 'hollow-trench') return 'weak-point';
  return 'fog';
}

function controllerFieldKind(state: GameState): FieldEffect['kind'] {
  if (state.biome.id === 'kelp-graveyards') return 'kelp';
  if (state.biome.id === 'thermal-scar') return 'heat';
  if (state.biome.id === 'coral-catacombs') return 'coral';
  if (state.biome.id === 'frozen-deep') return 'ice';
  if (state.biome.id === 'flesh-reef') return 'infestation';
  if (state.biome.id === 'pressure-veil') return 'pressure';
  if (state.biome.id === 'machine-grave') return 'machine-plate';
  if (state.biome.id === 'hollow-trench') return 'weak-point';
  return 'fog';
}

function updateProjectiles(state: GameState, deltaSeconds: number): void {
  for (const projectile of state.projectiles) {
    for (const hazard of state.hazards) {
      const hazardDistance = distance(projectile.position, hazard.position);
      if (isMineHazard(hazard) && hazardDistance <= hazard.radius + projectile.radius && hazardActive(hazard)) {
        detonateMine(state, hazard, 'projectile');
        projectile.ttl = 0;
        break;
      }
      if (hazardDistance <= hazard.radius) {
        if (hazard.kind === 'strong-current' || hazard.kind === 'conveyor') {
          projectile.velocity.x += (hazard.direction?.x ?? 1) * 42 * deltaSeconds;
          projectile.velocity.y += (hazard.direction?.y ?? 0) * 42 * deltaSeconds;
        }
        if (hazard.kind === 'gravity-distortion' || hazard.kind === 'space-tear' || hazard.kind === 'void-rift') {
          const tangent = normalizedVector(-(projectile.position.y - hazard.position.y), projectile.position.x - hazard.position.x);
          projectile.velocity.x += tangent.x * 95 * deltaSeconds;
          projectile.velocity.y += tangent.y * 95 * deltaSeconds;
        }
        if (hazard.kind === 'ash-storm' || hazard.kind === 'sonar-fog' || hazard.kind === 'darkness-zone') {
          projectile.ttl -= 0.12 * deltaSeconds;
        }
      }
    }
    if (projectile.ttl <= 0) continue;
    if (projectile.curve) {
      const angle = projectile.curve * deltaSeconds;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const vx = projectile.velocity.x;
      const vy = projectile.velocity.y;
      projectile.velocity.x = vx * cos - vy * sin;
      projectile.velocity.y = vx * sin + vy * cos;
    }
    projectile.position.x += projectile.velocity.x * deltaSeconds;
    projectile.position.y += projectile.velocity.y * deltaSeconds;
    projectile.ttl -= deltaSeconds;

    if (projectile.owner === 'player') {
      for (const enemy of state.enemies) {
        const radius = enemy.boss ? 62 : enemy.elite ? 24 : 18;
        if (distance(projectile.position, enemy.position) <= radius + projectile.radius) {
          enemy.hull -= projectile.damage;
          enemy.hidden = false;
          projectile.ttl = 0;
          state.selectedEnemyId = enemy.id;
          if (state.activePowerUps.some((powerUp) => powerUp.definition.id === 'electric-torpedoes')) {
            for (const chained of state.enemies) {
              if (chained !== enemy && distance(chained.position, enemy.position) < 120) {
                chained.hull -= projectile.damage * 0.35;
                chained.hidden = false;
              }
            }
          }
          break;
        }
      }
    } else if (distance(projectile.position, state.player.position) <= PLAYER_RADIUS + projectile.radius) {
      if (projectile.damage > 0) {
        damagePlayer(state, projectile.damage, 'Enemy fire buckles the outer hull.');
      }
      projectile.ttl = 0;
    }
    if (projectile.ttl <= 0 && projectile.fieldOnExpire) {
      addFieldEffect(state, projectile.fieldOnExpire, projectile.position, projectile.radius * 5.2, 2.4, 1.1);
    }
  }

  const defeated = state.enemies.filter((enemy) => enemy.hull <= 0);
  if (defeated.length > 0) {
    for (const enemy of defeated) {
      state.enemiesKilled += 1;
      if (!state.codex.enemies.includes(enemy.definition.id)) {
        state.codex.enemies.push(enemy.definition.id);
      }
      state.player.scrap += enemy.elite || enemy.boss ? 8 : 2;
      applyKillRelicEffects(state, enemy);
      if (state.tutorialDive?.active && enemy.id === 'tutorial-lens-keeper' && !state.tutorialDive.relicGranted) {
        grantSpecificRelic(state, 'tideglass-lens', 'Tutorial hidden room');
        const lens = state.relics.find((relic) => relic.definition.id === 'tideglass-lens');
        if (lens) {
          lens.level = Math.max(lens.level, 2);
          lens.xp = 0;
          ensureRelicVault(state)['tideglass-lens'] = { level: lens.level, xp: lens.xp };
          appendLog(state, 'Tideglass Lens resonates to level 2. Relics gain XP from clears, kills, and duplicate drops.', 'reward', lens.definition.rarity);
        }
        state.tutorialDive.relicGranted = true;
        state.tutorialDive.step = Math.max(state.tutorialDive.step, 5);
      }
      for (const relic of state.relics) {
        relic.xp += enemy.boss ? 80 : enemy.elite ? 35 : 10;
        if (relic.xp >= relic.level * 60 && relic.level < 5) {
          relic.xp = 0;
          relic.level += 1;
          appendLog(state, `${relic.definition.name} reaches level ${relic.level}.`, 'reward');
        }
      }
      ensureRelicVault(state);
      const rng = createRng(state.seed + Math.floor(state.elapsed * 1000) + enemy.id.length);
      const dropRate = enemy.boss ? 1 : enemy.elite ? 0.3 : 0.08;
      if (rng.next() < dropRate) {
        grantPowerUp(state, rng);
      }
      if (enemy.boss) {
        if (state.tutorialDive?.active && enemy.id === 'tutorial-boss') {
          appendLog(state, 'Tutorial boss echo dispersed. Boss rooms use arena fields and phase pressure.', 'reward');
        } else if (enemy.boss.bossRelicId) {
          grantSpecificRelic(state, enemy.boss.bossRelicId, `${enemy.boss.name} defeated`);
        } else {
          grantRelic(state, rng);
        }
        state.bossesDefeated += 1;
        if (enemy.boss && !state.codex.bosses.includes(enemy.boss.id)) {
          state.codex.bosses.push(enemy.boss.id);
        }
      } else {
        const relicDropRate = enemy.elite ? 0.1 : 0.025;
        if (rng.next() < relicDropRate) {
          grantRelic(state, rng, enemy.definition.lootPool ?? []);
        }
      }
    }
    state.enemies = state.enemies.filter((enemy) => enemy.hull > 0);
  }

  state.projectiles = state.projectiles.filter((projectile) => (
    projectile.ttl > 0
    && projectile.position.x > -40
    && projectile.position.y > -40
    && projectile.position.x < worldBounds.width + 40
    && projectile.position.y < worldBounds.height + 40
  ));
}

function applyKillRelicEffects(state: GameState, enemy: EnemyInstance): void {
  const closeKill = distance(enemy.position, state.player.position) < 120;
  applyEnemyDeathSpecial(state, enemy);
  for (const relic of state.relics) {
    const level = relic.level;
    if (relic.definition.id === 'rustblood-dynamo' && enemy.definition.role === 'machine') {
      state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + 4 + level * 2);
    }
    if (relic.definition.id === 'deadlight-battery' && (state.biome.id === 'hollow-trench' || enemy.definition.role === 'distorter')) {
      state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + 3 + level * 2);
    }
    if (relic.definition.id === 'leechmother-spine' && closeKill) {
      state.player.oxygen = Math.min(state.player.maxOxygen, state.player.oxygen + 2 + level);
    }
    if (relic.definition.id === 'broodwake-organ' && closeKill) {
      state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + 3 + level);
    }
    if (relic.definition.id === 'drowned-bloom-sac') {
      state.player.hull = Math.min(state.player.maxHull, state.player.hull + 0.7 + level * 0.35);
      addFieldEffect(state, 'infestation', enemy.position, 32 + level * 6, 2.6, 0.7 + level * 0.08);
    }
    if (relic.definition.id === 'widowvine-heart' || relic.definition.id === 'green-widow-core') {
      addFieldEffect(state, 'kelp', enemy.position, 42 + level * 9, 4.5, 1.1 + level * 0.2);
    }
    if (relic.definition.id === 'hydra-spine-harness' || relic.definition.id === 'organ-pulse-node') {
      addFieldEffect(state, 'weak-point', enemy.position, 38 + level * 7, 2.8, 1.3 + level * 0.18);
    }
    if (relic.definition.id === 'twin-current-hearts') {
      addFieldEffect(state, 'echo', enemy.position, 40 + level * 8, 2.4, 0.8 + level * 0.12);
    }
    if (relic.definition.id === 'parasymbiotic-bloom') {
      addFieldEffect(state, 'infestation', enemy.position, 48 + level * 11, 5.5, 1.2 + level * 0.25);
    }
    if (relic.definition.id === 'icebound-monarch-core') {
      addFieldEffect(state, 'ice', enemy.position, 45 + level * 10, 5, 1.2 + level * 0.2);
    }
    if (relic.definition.id === 'worldburn-furnace') {
      addFieldEffect(state, 'heat', enemy.position, 42 + level * 8, 4, 2 + level * 0.4);
    }
    if (relic.definition.id === 'worldburn-heart' || relic.definition.id === 'crown-of-embers') {
      addFieldEffect(state, 'heat', enemy.position, 48 + level * 9, 3.5, 1.8 + level * 0.35);
    }
    if (relic.definition.id === 'assembly-heart') {
      addFieldEffect(state, 'machine-plate', state.player.position, 34 + level * 5, 2.5, 1 + level * 0.2);
    }
    if (relic.definition.id === 'grave-bloom-heart' || relic.definition.id === 'vinecoil-throne') {
      addFieldEffect(state, 'kelp', state.player.position, 45 + level * 9, 3.8, 1 + level * 0.16);
      state.player.hull = Math.min(state.player.maxHull, state.player.hull + level * 0.35);
    }
    if (relic.definition.id === 'choir-of-the-abyss' && state.sonarRevealed <= 0) {
      state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + 2 + level);
    }
    if (relic.definition.id === 'crownbeast-skull') {
      state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + 1.5 + level * 0.4);
    }
    if (relic.definition.id === 'trench-gods-eye') {
      addFieldEffect(state, 'weak-point', enemy.position, 58 + level * 8, 3.2, 2.2 + level * 0.45);
      state.player.oxygen = Math.max(0, state.player.oxygen - 0.8 * level);
    }
  }
}

function applyEnemyDeathSpecial(state: GameState, enemy: EnemyInstance): void {
  switch (enemy.definition.special) {
    case 'death-thorn-burst':
      for (const angle of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
        state.projectiles.push({
          id: `spine-burst-${enemy.id}-${angle}`,
          owner: 'enemy',
          position: { ...enemy.position },
          velocity: { x: Math.cos(angle) * 185, y: Math.sin(angle) * 185 },
          damage: enemy.definition.damage * 0.45,
          ttl: 0.9,
          radius: 5,
        });
      }
      break;
    case 'shatter-shell-burst':
      addFieldEffect(state, 'ice', enemy.position, 92, 2.6, 1.35);
      break;
    case 'death-spore-cloud':
      addFieldEffect(state, 'infestation', enemy.position, 84, 4.5, 1.25);
      break;
    case 'split-pack-rush':
      addFieldEffect(state, 'echo', enemy.position, 64, 1.6, 1.0);
      break;
    case 'sonar-distortion-breach':
      state.sonarRevealed = Math.max(0, state.sonarRevealed - 1.2);
      addFieldEffect(state, 'fog', enemy.position, 112, 3.5, 1.25);
      break;
    case 'cracking-ice-lanes':
      addFieldEffect(state, 'ice', enemy.position, 128, 3.4, 1.45);
      break;
    case 'living-kelp-maze':
      addFieldEffect(state, 'kelp', enemy.position, 128, 5.5, 1.6);
      break;
    default:
      break;
  }
}

function addFieldEffect(
  state: GameState,
  kind: FieldEffect['kind'],
  position: Vector2,
  radius: number,
  ttl: number,
  strength: number,
): void {
  if (currentRoom(state).type !== 'boss') {
    return;
  }
  state.fieldEffects.push({
    id: `${kind}-${state.elapsed}-${state.fieldEffects.length}`,
    kind,
    position: { ...position },
    radius,
    ttl,
    strength,
  });
}

function resolveContactDamage(state: GameState, deltaSeconds: number): void {
  for (const enemy of state.enemies) {
    const radius = enemy.boss ? 70 : enemy.elite ? 28 : 20;
    const overlap = PLAYER_RADIUS + radius - distance(state.player.position, enemy.position);
    if (overlap > 0) {
      const damage = enemy.definition.damage * (enemy.boss ? 1.4 : 0.8) * deltaSeconds;
      damagePlayer(state, damage, `${enemy.definition.name} scrapes across the hull.`);
      const away = {
        x: state.player.position.x - enemy.position.x,
        y: state.player.position.y - enemy.position.y,
      };
      const length = Math.hypot(away.x, away.y) || 1;
      state.player.velocity.x += away.x / length * 120 * deltaSeconds;
      state.player.velocity.y += away.y / length * 120 * deltaSeconds;
      if (enemy.definition.behavior === 'leech') {
        state.player.oxygen = Math.max(0, state.player.oxygen - 8 * deltaSeconds);
      }
      applyEnemyContactSpecial(state, enemy, deltaSeconds);
    }
  }
}

function applyEnemyContactSpecial(state: GameState, enemy: EnemyInstance, deltaSeconds: number): void {
  switch (enemy.definition.special) {
    case 'hull-oxygen-attach':
      state.player.oxygen = Math.max(0, state.player.oxygen - 10 * deltaSeconds);
      state.player.velocity.x *= Math.pow(0.94, deltaSeconds * 60);
      state.player.velocity.y *= Math.pow(0.94, deltaSeconds * 60);
      break;
    case 'oxygen-drain-detach':
      state.player.oxygen = Math.max(0, state.player.oxygen - 14 * deltaSeconds);
      enemy.velocity.x *= -0.7;
      enemy.velocity.y *= -0.7;
      break;
    case 'pressure-energy-leech':
      state.player.energy = Math.max(0, state.player.energy - 10 * deltaSeconds);
      state.player.pressure = Math.min(100, state.player.pressure + 3.2 * deltaSeconds);
      break;
    case 'direct-energy-drain':
      state.player.energy = Math.max(0, state.player.energy - 16 * deltaSeconds);
      break;
    case 'armored-front-crab':
    case 'armored-front-weak-rear':
      state.player.velocity.x *= Math.pow(0.86, deltaSeconds * 60);
      state.player.velocity.y *= Math.pow(0.86, deltaSeconds * 60);
      break;
    case 'grinder-cone-contact':
      damagePlayer(state, enemy.definition.damage * 0.55 * deltaSeconds, 'Grinder teeth bite into the hull.');
      break;
    case 'cracking-ice-lanes':
      addFieldEffect(state, 'ice', state.player.position, 52, 1.8, 1.2);
      break;
    default:
      break;
  }
}

function damagePlayer(state: GameState, amount: number, message: string): void {
  if (amount <= 0 || state.player.invulnerable > 0) {
    return;
  }
  const stats = derivePlayerStats(state);
  const hasThermalShield = state.activePowerUps.some((powerUp) => powerUp.definition.id === 'thermal-shielding');
  const adjusted = Math.max(
    0,
    amount
      * (hasThermalShield ? 0.68 : 1)
      * Math.max(0.28, 1 - stats.armor * 0.015)
      * Math.max(0.35, 1 - stats.collisionResistance * 0.05),
  );
  state.player.hull = Math.max(0, state.player.hull - adjusted);
  state.player.invulnerable = adjusted > 2 ? 0.12 : 0;
  if (adjusted > 5) {
    appendLog(state, message, 'danger');
  }
  if (state.player.hull <= 0) {
    endRun(state, false);
  }
}

function rewardRoomClear(state: GameState): void {
  state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + 16);
  state.player.oxygen = Math.min(state.player.maxOxygen, state.player.oxygen + 6);
}

function handleInteraction(state: GameState): boolean {
  if (state.portalOpen && distance(state.player.position, state.portalPosition) < 70) {
    descend(state);
    return true;
  }
  return false;
}

function updateCorridorTraversal(
  state: GameState,
  input: PlayerInputState,
  deltaSeconds: number,
  stats: ReturnType<typeof derivePlayerStats>,
): UpdateResult {
  const corridor = state.corridor;
  if (!corridor) {
    return { roomChanged: false };
  }

  const player = state.player;
  const axisInput = corridor.direction.x !== 0 ? input.thrust.x * corridor.direction.x : input.thrust.y * corridor.direction.y;
  const sideInput = corridor.direction.x !== 0 ? input.thrust.y : input.thrust.x;
  const forward = Math.max(-0.25, axisInput);
  const canBoost = input.boost && player.energy > 0 && forward > 0;
  const boostMultiplier = canBoost ? stats.boostMultiplier : 1;
  const corridorAcceleration = stats.acceleration * 2.2;
  const tunnelCurrent = 48;
  const tunnelDrift = 420;

  if (corridor.direction.x !== 0) {
    player.velocity.x += corridor.direction.x * (tunnelCurrent + forward * corridorAcceleration * boostMultiplier) * deltaSeconds;
    player.velocity.y += sideInput * corridorAcceleration * 0.62 * deltaSeconds;
    player.velocity.y *= Math.pow(0.92, deltaSeconds * 60);
  } else {
    player.velocity.y += corridor.direction.y * (tunnelCurrent + forward * corridorAcceleration * boostMultiplier) * deltaSeconds;
    player.velocity.x += sideInput * corridorAcceleration * 0.62 * deltaSeconds;
    player.velocity.x *= Math.pow(0.92, deltaSeconds * 60);
  }
  player.velocity.x *= Math.pow(stats.drag, deltaSeconds * 60);
  player.velocity.y *= Math.pow(stats.drag, deltaSeconds * 60);

  const speedLimit = canBoost ? BOOST_SPEED_LIMIT : BASE_SPEED_LIMIT;
  const speed = Math.hypot(player.velocity.x, player.velocity.y);
  if (speed > speedLimit) {
    player.velocity.x = player.velocity.x / speed * speedLimit;
    player.velocity.y = player.velocity.y / speed * speedLimit;
  }

  player.position.x += player.velocity.x * deltaSeconds;
  player.position.y += player.velocity.y * deltaSeconds;
  player.position.x += corridor.direction.x * tunnelDrift * deltaSeconds;
  player.position.y += corridor.direction.y * tunnelDrift * deltaSeconds;
  constrainToCorridor(player.position, corridor.direction);

  if (speed > 6) {
    player.rotation = Math.atan2(player.velocity.y, player.velocity.x);
  }
  if (canBoost) {
    player.energy = Math.max(0, player.energy - stats.boostCostPerSecond * deltaSeconds);
    player.noise = Math.min(100, player.noise + 34 * deltaSeconds);
    recordPuzzleAction(state, 'boost');
  } else {
    player.energy = Math.min(player.maxEnergy, player.energy + 10 * deltaSeconds);
    player.noise = Math.max(0, player.noise - 24 * deltaSeconds);
  }
  if (Math.abs(axisInput) > 0.1 || Math.abs(sideInput) > 0.1) {
    recordPuzzleAction(state, 'navigate');
  }

  player.oxygen = Math.max(0, player.oxygen - stats.oxygenDrain * 0.72 * deltaSeconds);
  if (input.sonar && player.sonarCooldown <= 0 && player.energy >= stats.sonarCost) {
    player.energy -= stats.sonarCost;
    player.sonarCooldown = 2.6;
    state.sonarPulse = 1;
    state.sonarRevealed = 4.2;
    appendLog(state, 'Sonar paints the tunnel ribs ahead.', 'info');
    recordPuzzleAction(state, 'sonar');
  }

  const reachedEnd = corridor.direction.x > 0
    ? player.position.x >= worldBounds.width / 2
    : corridor.direction.x < 0
      ? player.position.x <= worldBounds.width / 2
      : corridor.direction.y > 0
        ? player.position.y >= worldBounds.height / 2
        : player.position.y <= worldBounds.height / 2;
  if (!reachedEnd) {
    return { roomChanged: false };
  }

  moveToRoom(state, corridor.toRoomId, entryPositionForDirection(corridor.direction));
  return { roomChanged: true };
}

function handleCorridorEntry(state: GameState, thrust: Vector2): boolean {
  const room = currentRoom(state);
  if (!room.cleared || state.enemies.length > 0 || state.runOver) {
    return false;
  }

  const exit = availableExits(state, room)
    .find((candidate) => isInCorridorMouth(state.player.position, thrust, room, candidate));
  if (!exit) {
    return false;
  }

  const direction = exitDirection(room, exit);
  const enteringHiddenRoute = exit.hidden;
  if (enteringHiddenRoute) {
    exit.discovered = true;
    state.sonarRevealed = Math.max(state.sonarRevealed, 3.2);
  }
  state.corridor = {
    fromRoomId: room.id,
    toRoomId: exit.id,
    direction,
    startedAt: state.elapsed,
  };
  state.player.position = corridorStartForDirection(direction);
  state.player.velocity = {
    x: direction.x * 48,
    y: direction.y * 48,
  };
  appendLog(
    state,
    enteringHiddenRoute
      ? 'Hidden current locked. Follow the sonar-lit tunnel before it collapses.'
      : 'Open corridor. Follow the tunnel current into the next chamber.',
    enteringHiddenRoute ? 'warning' : 'info',
  );
  return true;
}

export function isExitAvailableForTraversal(state: GameState, room: RoomNode, candidate: RoomNode): boolean {
  return room.exits.includes(candidate.id)
    && (!candidate.hidden || candidate.discovered || state.sonarRevealed > 0)
    && (candidate.discovered || state.sonarRevealed > 0);
}

function availableExits(state: GameState, room: ReturnType<typeof currentRoom>): ReturnType<typeof currentRoom>[] {
  return room.exits
    .map((id) => state.rooms.find((candidate) => candidate.id === id))
    .filter((candidate): candidate is ReturnType<typeof currentRoom> => Boolean(candidate))
    .filter((candidate) => isExitAvailableForTraversal(state, room, candidate));
}

function isInCorridorMouth(position: Vector2, thrust: Vector2, from: { x: number; y: number }, to: { x: number; y: number }): boolean {
  const { x: dx, y: dy } = exitDirection(from, to);
  if (dx > 0) {
    return position.x >= worldBounds.width - CORRIDOR_TRIGGER_DEPTH
      && Math.abs(position.y - worldBounds.height / 2) <= CORRIDOR_HALF_WIDTH
      && thrust.x > 0;
  }
  if (dx < 0) {
    return position.x <= CORRIDOR_TRIGGER_DEPTH
      && Math.abs(position.y - worldBounds.height / 2) <= CORRIDOR_HALF_WIDTH
      && thrust.x < 0;
  }
  if (dy > 0) {
    return position.y >= worldBounds.height - CORRIDOR_TRIGGER_DEPTH
      && Math.abs(position.x - worldBounds.width / 2) <= CORRIDOR_HALF_WIDTH
      && thrust.y > 0;
  }
  return position.y <= CORRIDOR_TRIGGER_DEPTH
    && Math.abs(position.x - worldBounds.width / 2) <= CORRIDOR_HALF_WIDTH
    && thrust.y < 0;
}

function exitDirection(from: { x: number; y: number }, to: { x: number; y: number }): Vector2 {
  return {
    x: Math.sign(to.x - from.x),
    y: Math.sign(to.y - from.y),
  };
}

function corridorStartForDirection(direction: Vector2): Vector2 {
  if (direction.x > 0) return { x: CORRIDOR_MARGIN, y: worldBounds.height / 2 };
  if (direction.x < 0) return { x: worldBounds.width - CORRIDOR_MARGIN, y: worldBounds.height / 2 };
  if (direction.y > 0) return { x: worldBounds.width / 2, y: CORRIDOR_MARGIN };
  return { x: worldBounds.width / 2, y: worldBounds.height - CORRIDOR_MARGIN };
}

function entryPositionForDirection(direction: Vector2): Vector2 {
  if (direction.x > 0) return { x: PLAYER_RADIUS + 24, y: worldBounds.height / 2 };
  if (direction.x < 0) return { x: worldBounds.width - PLAYER_RADIUS - 24, y: worldBounds.height / 2 };
  if (direction.y > 0) return { x: worldBounds.width / 2, y: PLAYER_RADIUS + 24 };
  return { x: worldBounds.width / 2, y: worldBounds.height - PLAYER_RADIUS - 24 };
}

function constrainToCorridor(position: Vector2, direction: Vector2): void {
  if (direction.x !== 0) {
    position.x = clamp(position.x, CORRIDOR_MARGIN, worldBounds.width - CORRIDOR_MARGIN);
    position.y = clamp(position.y, worldBounds.height / 2 - CORRIDOR_HALF_WIDTH, worldBounds.height / 2 + CORRIDOR_HALF_WIDTH);
    return;
  }
  position.x = clamp(position.x, worldBounds.width / 2 - CORRIDOR_HALF_WIDTH, worldBounds.width / 2 + CORRIDOR_HALF_WIDTH);
  position.y = clamp(position.y, CORRIDOR_MARGIN, worldBounds.height - CORRIDOR_MARGIN);
}

function advanceTutorial(state: GameState, phase: number): void {
  if (state.tutorialComplete) {
    return;
  }
  if (state.tutorialPhase < phase) {
    state.tutorialPhase = phase;
  }
}

function updateTutorialDive(state: GameState, input: PlayerInputState): void {
  const tutorial = state.tutorialDive;
  if (!tutorial?.active) return;
  const room = currentRoom(state);
  const speed = Math.hypot(state.player.velocity.x, state.player.velocity.y);
  if (tutorial.card?.gate) {
    return;
  }
  if (tutorial.step <= 0 && !tutorialAcknowledged(state, 'gauges') && !tutorial.card) {
    showTutorialCard(
      state,
      'gauges',
      'Survival Gauges',
      'Hull is health. Oxygen drains with time. Pressure rises from stress and punishes movement when high. Energy is stamina for dodges and sonar.',
      'gauges',
      false,
    );
  }
  if (tutorial.step === 0 && (Math.hypot(input.thrust.x, input.thrust.y) > 0 || speed > 28)) {
    tutorial.step = 1;
    appendLog(state, 'Movement online. WASD or arrows add thrust; the submarine keeps drifting after input stops.', 'info');
    return;
  }
  if (tutorial.step <= 1 && room.id === 'room-1') {
    tutorial.step = 2;
    showTutorialCard(
      state,
      'combat-noise',
      'Combat, Noise, Stealth',
      'Fire with the mouse and dodge with Space. Shooting, dodging, and fast movement raise noise; quiet movement helps against ambushers and sonar-sensitive enemies.',
      'combat',
    );
    return;
  }
  if (tutorial.step <= 2 && room.id === 'room-1' && state.enemies.length > 0 && input.fire) {
    tutorial.step = 3;
    appendLog(state, 'Mouse fire raises noise and spends timing, but it is your safest answer to enemies.', 'info');
    return;
  }
  if (tutorial.step <= 3 && room.id === 'room-1' && room.cleared) {
    tutorial.step = 4;
    showTutorialCard(
      state,
      'map-hidden',
      'Sonar and Minimap',
      'Q sends a sonar ping that reveals hidden rooms and hidden enemies. The minimap marks current, cleared, hidden, boss, false, and exit-current rooms.',
      'map',
    );
    return;
  }
  if (tutorial.step <= 4 && room.id === 'room-2') {
    tutorial.step = 5;
    appendLog(state, 'Hidden rooms are optional and rare. Clear this one to secure its relic and reveal the onward route.', 'warning');
    return;
  }
  if (tutorial.step <= 5 && tutorial.relicGranted && room.id === 'room-3') {
    tutorial.step = 6;
    showTutorialCard(
      state,
      'relic-rarity',
      'Relic Rarity',
      'Relics range from common to rare, epic, legendary, and mythic. Hidden rooms, elites, bosses, event rewards, and long chains are where stronger relics usually appear.',
      'relic',
    );
    return;
  }
  if (tutorial.step <= 6 && tutorial.vaultOpened) {
    tutorial.step = 7;
    showTutorialCard(
      state,
      'vault',
      'Relic Vault',
      'Safe rooms let you inspect stored relics, fit a discovered relic, or swap your loadout. Duplicate relics and room XP raise relic levels.',
      'vault',
    );
    return;
  }
  if (tutorial.step <= 7 && room.id === 'room-4') {
    tutorial.step = 8;
    showTutorialCard(
      state,
      'hazards-status',
      'Hazards and Status',
      'Pulsing fields, mines, beams, fog, vents, ice, spores, and pressure cracks can damage, slow, drain energy, hide threats, or disrupt sonar. Read the pulse before crossing.',
      'hazard',
    );
    return;
  }
  if (tutorial.step <= 8 && room.id === 'room-5') {
    tutorial.step = 9;
    showTutorialCard(
      state,
      'room-types',
      'Room Types',
      'Oxygen rooms restore air. Treasure rooms give safe rewards. Merchant rooms trade scrap. Event rooms are risk-reward. Elite rooms guard harder enemies and better drops.',
      'rooms',
    );
    return;
  }
  if (tutorial.step <= 9 && room.id === 'room-6') {
    tutorial.step = 10;
    showTutorialCard(
      state,
      'false-corruption',
      'False Routes and Corruption',
      'False routes can look valid until entered. Corruption rises from warped routes and abyss effects; high corruption changes pressure, sound, and late-run outcomes.',
      'corruption',
    );
    return;
  }
  if (tutorial.step <= 10 && room.id === 'room-7') {
    tutorial.step = 11;
    showTutorialCard(
      state,
      'boss-fields',
      'Boss Rooms',
      'Boss rooms appear as floor-five trials in normal runs. Bosses phase as their hull drops, and the arena adds field effects that change movement and safe space.',
      'boss',
    );
    return;
  }
  if (tutorial.step <= 11 && room.id === 'room-7' && room.cleared) {
    tutorial.step = 12;
    showTutorialCard(
      state,
      'resources',
      'Scrap, Codex, Samples',
      'Kills award scrap for merchants. First discoveries fill the codex. When a run ends, depth, kills, bosses, and relic discovery convert into abyssal samples.',
      'resources',
    );
    return;
  }
  if (tutorial.step <= 12 && room.id === 'room-8') {
    tutorial.step = 13;
    appendLog(state, 'Tutorial Dive complete. Choose one of three currents to begin a tier 1 floor 1 biome.', 'reward');
  }
}

function tutorialAcknowledged(state: GameState, id: string): boolean {
  return Boolean(state.tutorialDive?.acknowledged.includes(id));
}

function tutorialRoomClearBlocked(state: GameState, room: RoomNode): boolean {
  return Boolean(state.tutorialDive?.active && room.id === 'room-4' && !tutorialAcknowledged(state, 'hazards-status'));
}

function showTutorialCard(
  state: GameState,
  id: string,
  title: string,
  body: string,
  visual: TutorialCard['visual'],
  gate = true,
): void {
  const tutorial = state.tutorialDive;
  if (!tutorial || tutorial.acknowledged.includes(id) || tutorial.card?.id === id) return;
  tutorial.card = { id, title, body, visual, gate };
  appendLog(state, title, 'info');
}

function endRun(state: GameState, victory: boolean): void {
  if (state.runOver) {
    return;
  }
  state.runOver = true;
  state.victory = victory;
  const samplesEarned = Math.max(1, Math.round(state.depth * 1.5 + state.bossesDefeated * 4 + state.codex.relics.length));
  state.metaProgression.abyssalSamples += samplesEarned;
  state.deathStats = {
    depth: state.depth,
    biome: state.biome.name,
    bossesDefeated: state.bossesDefeated,
    enemiesKilled: state.enemiesKilled,
    relicsFound: state.codex.relics.length,
    corruption: Math.round(state.player.corruption),
    samplesEarned,
  };
  state.ending = victory
    ? state.player.corruption > 70 ? 'corruption' : state.player.corruption > 40 ? 'abyss-acceptance' : 'escape'
    : undefined;
  appendLog(state, victory ? 'The submarine breaks the surface with impossible water still clinging to it.' : 'Hull integrity lost. The abyss records another wreck.', victory ? 'reward' : 'danger');
}

export function exitAnchor(from: { x: number; y: number }, to: { x: number; y: number }): Vector2 {
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  if (dx > 0) return { x: worldBounds.width - 28, y: worldBounds.height / 2 };
  if (dx < 0) return { x: 28, y: worldBounds.height / 2 };
  if (dy > 0) return { x: worldBounds.width / 2, y: worldBounds.height - 28 };
  return { x: worldBounds.width / 2, y: 28 };
}

function keepInBounds(position: Vector2, radius: number): void {
  position.x = clamp(position.x, radius, worldBounds.width - radius);
  position.y = clamp(position.y, radius, worldBounds.height - radius);
}

function roomCurrentForce(state: GameState): Vector2 {
  const room = currentRoom(state);
  const phase = state.elapsed * 0.72 + room.x * 1.9 + room.y * 2.3;
  let strength = room.type === 'hazard' ? 42 : room.type === 'corruption' ? 34 : room.type === 'boss' ? 26 : 14;
  if (state.biome.id === 'sunlit-shallows') strength += 12;
  if (state.biome.id === 'kelp-graveyards') strength += 18;
  if (state.biome.id === 'thermal-scar') strength += 24 + Math.sin(state.elapsed * 1.7) * 18;
  if (state.biome.id === 'coral-catacombs') strength += 16;
  if (state.biome.id === 'frozen-deep') strength -= 6;
  if (state.biome.id === 'machine-grave') strength += room.type === 'machine' ? 30 : 10;
  if (state.biome.id === 'pressure-veil') strength += 22 + Math.sin(state.elapsed * 2.1) * 18;
  if (state.biome.id === 'hollow-trench') strength += 20 + state.player.corruption * 0.18;
  return {
    x: Math.cos(phase) * strength,
    y: Math.sin(phase * 0.83) * strength,
  };
}

function rotateToward(current: number, target: number, maxStep: number): number {
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  if (Math.abs(delta) <= maxStep) {
    return target;
  }
  return current + Math.sign(delta) * maxStep;
}

function distance(a: Vector2, b: Vector2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function normalizedVector(x: number, y: number): Vector2 {
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length };
}

function distanceRooms(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
