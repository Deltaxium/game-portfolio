import {
  bossPhases,
  buildTileRules,
  difficulties,
  enemyData,
  type BuildTile,
  type DifficultyId,
  type EnemyData,
  type EnemyId,
  type LevelData,
  type Point,
  type TargetingMode,
  towerData,
  type TowerData,
  type TowerId,
  type TowerPathId,
  worldOneLevels,
} from '../config/gameData';
import Phaser from 'phaser';

export interface EnemyState {
  id: number;
  type: EnemyId;
  data: EnemyData;
  hp: number;
  maxHp: number;
  armor: number;
  path: Point[];
  segment: number;
  progress: number;
  x: number;
  y: number;
  speed: number;
  slowUntil: number;
  burnUntil: number;
  burnDps: number;
  armorBreakUntil: number;
  split: boolean;
  revived: boolean;
  phaseIndex: number;
  shieldUntil: number;
  markedUntil: number;
  heldUntil: number;
  stunnedUntil: number;
  cursedUntil: number;
}

export interface TowerState {
  id: number;
  type: TowerId;
  data: TowerData;
  tile: BuildTile;
  path?: TowerPathId;
  level: number;
  targeting: TargetingMode;
  cooldown: number;
  activeCooldown: number;
  activeUntil: number;
  shotCount: number;
  damage: number;
  attackRate: number;
  range: number;
  splash: number;
  pierce: number;
  crit: number;
  armorBreak: number;
  slow: number;
  burn: number;
  auraDamage: number;
  magic: boolean;
  targetsAir: boolean;
  blocker: boolean;
  blessed: boolean;
  lightLinks: number;
  sacredLinks: string[];
  auraFxCooldown: number;
}

export interface ProjectileEvent {
  from: Point;
  to: Point;
  color: number;
  radius: number;
  beam?: boolean;
  sourceTowerId?: number;
  targetEnemyId?: number;
  towerType?: TowerId;
  effect?: 'arrow' | 'sunArrow' | 'beam' | 'boulder' | 'fireJar' | 'scarab' | 'slam' | 'priestBolt' | 'blessing' | 'active' | 'summon';
  statuses?: Array<'mark' | 'slow' | 'hold' | 'stun' | 'burn' | 'armorBreak' | 'curse' | 'buff'>;
  splash?: number;
}

export interface FloatingText {
  text: string;
  x: number;
  y: number;
  color: number;
}

export interface GameEvent {
  type: 'hit' | 'kill' | 'leak' | 'build' | 'upgrade' | 'active' | 'phase' | 'wave' | 'win' | 'lose' | 'error';
  message: string;
}

export interface GameSnapshot {
  level: LevelData;
  difficulty: DifficultyId;
  gold: number;
  seal: number;
  maxSeal: number;
  wave: number;
  waveTotal: number;
  enemies: EnemyState[];
  towers: TowerState[];
  selectedTile?: BuildTile;
  selectedTower?: TowerState;
  selectedTowerType: TowerId;
  selectedPath: TowerPathId;
  speed: number;
  running: boolean;
  won: boolean;
  lost: boolean;
  unlockedTowers: TowerId[];
  meta: string[];
  log: string[];
  sacredLinks: string[];
}

export class TowerDefenseGame {
  readonly projectiles: ProjectileEvent[] = [];
  readonly texts: FloatingText[] = [];
  readonly events: GameEvent[] = [];

  private nextEnemyId = 1;
  private nextTowerId = 1;
  private selectedTileId?: string;
  private selectedTowerId?: number;
  private spawnQueue: Array<{ enemy: EnemyId; lane: number; at: number; waveIndex: number }> = [];
  private elapsed = 0;
  private waveActive = false;
  private waveIndex = 0;
  private wavesQueuedInBatch = 0;
  private earlyWaveQueued = false;
  private gold = 0;
  private seal = 0;
  private maxSeal = 0;
  private enemies: EnemyState[] = [];
  private towers: TowerState[] = [];
  private log: string[] = [];
  private unlockedTowers: TowerId[] = ['archer', 'priest'];
  private meta: string[] = ['Order of the Sun founded', 'World 1 unlocked'];
  private selectedTowerType: TowerId = 'archer';
  private selectedPath: TowerPathId = 'A';
  private running = false;
  private won = false;
  private lost = false;
  private speed = 1;
  private linksDirty = true;

  level: LevelData = worldOneLevels[0];
  difficulty: DifficultyId = 'normal';

  constructor() {
    this.startLevel(this.level.id, this.difficulty);
  }

  startLevel(levelId: string, difficulty: DifficultyId): void {
    const level = worldOneLevels.find((item) => item.id === levelId) ?? worldOneLevels[0];
    this.level = level;
    this.difficulty = difficulty;
    this.enemies = [];
    this.towers = [];
    this.spawnQueue = [];
    this.waveActive = false;
    this.waveIndex = 0;
    this.wavesQueuedInBatch = 0;
    this.earlyWaveQueued = false;
    this.elapsed = 0;
    this.gold = Math.floor(level.startingGold * difficulties[difficulty].gold);
    this.maxSeal = Math.max(1, Math.floor(level.seal * difficulties[difficulty].seal));
    this.seal = this.maxSeal;
    this.unlockedTowers = level.allowedTowers
      ? level.allowedTowers
      : Array.from(new Set(['archer', 'priest', ...level.unlocks]));
    if (!this.unlockedTowers.includes(this.selectedTowerType)) {
      this.selectedTowerType = this.unlockedTowers[0] ?? 'archer';
    }
    this.running = false;
    this.won = false;
    this.lost = false;
    this.selectedTileId = undefined;
    this.selectedTowerId = undefined;
    this.linksDirty = true;
    this.log = [
      `${level.name}: ${level.purpose}`,
      level.gimmick,
      difficulties[difficulty].extra,
    ];
    this.pushEvent('wave', `Studying map: ${level.name}`);
  }

  setDifficulty(difficulty: DifficultyId): void {
    this.startLevel(this.level.id, difficulty);
  }

  setTowerType(type: TowerId): void {
    if (this.unlockedTowers.includes(type)) {
      this.selectedTowerType = type;
      this.selectedTowerId = undefined;
      this.pushEvent('build', `${towerData[type].name} selected.`);
    }
  }

  setPath(path: TowerPathId): void {
    this.selectedPath = path;
  }

  setSpeed(speed: number): void {
    this.speed = speed;
  }

  selectTile(id?: string): void {
    this.selectedTileId = id;
    this.selectedTowerId = undefined;
  }

  selectTower(id?: number): void {
    this.selectedTowerId = id;
    this.selectedTileId = undefined;
  }

  buildOn(tileId: string): boolean {
    if (this.won || this.lost) {
      return false;
    }
    const tile = this.level.buildTiles.find((item) => item.id === tileId);
    if (!tile || this.towers.some((tower) => tower.tile.id === tileId)) {
      this.pushEvent('error', 'That foundation is already occupied.');
      return false;
    }
    const data = towerData[this.selectedTowerType];
    if (!data.allowedTiles.includes(tile.type)) {
      this.pushEvent('error', `${data.name} cannot stand on ${buildTileRules[tile.type].name}.`);
      return false;
    }
    if (this.gold < data.cost) {
      this.pushEvent('error', 'Not enough gold.');
      return false;
    }
    this.gold -= data.cost;
    const tower = this.createTower(data, tile);
    this.towers.push(tower);
    this.selectedTowerId = tower.id;
    this.selectedTileId = undefined;
    this.linksDirty = true;
    this.pushEvent('build', `${data.name} raised on ${buildTileRules[tile.type].name}.`);
    return true;
  }

  upgradeTower(path?: TowerPathId): boolean {
    const tower = this.selectedTower;
    if (!tower || tower.level >= 5) {
      return false;
    }
    const nextPath = tower.path ?? path ?? this.selectedPath;
    if (tower.path && tower.path !== nextPath) {
      this.pushEvent('error', 'This tower has already chosen another path.');
      return false;
    }
    const cost = this.upgradeCost(tower);
    if (this.gold < cost) {
      this.pushEvent('error', 'Not enough gold for that upgrade.');
      return false;
    }
    this.gold -= cost;
    tower.path = nextPath;
    tower.level += 1;
    this.applyUpgrade(tower);
    this.linksDirty = true;
    const step = tower.data.paths[nextPath].levels[tower.level - 1];
    this.pushEvent('upgrade', `${tower.data.name}: ${step.name}.`);
    return true;
  }

  cycleTargeting(): void {
    const tower = this.selectedTower;
    if (!tower) {
      return;
    }
    const modes: TargetingMode[] = ['first', 'last', 'strongest', 'weakest', 'closest', 'flying', 'healers', 'armored', 'fastest', 'boss', 'swarm'];
    const index = modes.indexOf(tower.targeting);
    tower.targeting = modes[(index + 1) % modes.length];
    this.pushEvent('upgrade', `${tower.data.name} targeting: ${tower.targeting}.`);
  }

  startWave(): void {
    if (this.won || this.lost) {
      return;
    }
    if (this.waveActive) {
      this.callNextWaveEarly();
      return;
    }
    if (this.waveIndex >= this.level.wavePlan.length) {
      return;
    }
    this.waveActive = true;
    this.running = true;
    this.wavesQueuedInBatch = 1;
    this.earlyWaveQueued = false;
    this.elapsed = 0;
    this.spawnQueue = [];
    this.queueWave(this.waveIndex, 0);
    this.pushEvent('wave', `Wave ${this.waveIndex + 1} begins.`);
  }

  private callNextWaveEarly(): void {
    if (this.earlyWaveQueued || this.waveIndex >= this.level.wavePlan.length - 1) {
      return;
    }
    this.waveIndex += 1;
    this.wavesQueuedInBatch += 1;
    this.earlyWaveQueued = true;
    const bonus = this.scaledGold(12 + Math.min(20, this.waveIndex * 2));
    this.gold += bonus;
    this.queueWave(this.waveIndex, this.elapsed + 0.5);
    this.pushEvent('wave', `Wave ${this.waveIndex + 1} called early (+${bonus} gold).`);
  }

  private queueWave(index: number, startAt: number): void {
    const wave = this.level.wavePlan[index];
    let cursor = 0;
    wave.forEach((group) => {
      const lane = group.lane ?? 0;
      cursor += group.delay ?? 0;
      for (let i = 0; i < group.count; i += 1) {
        this.spawnQueue.push({ enemy: group.enemy, lane, at: startAt + cursor + i * 0.55, waveIndex: index });
      }
      cursor += Math.min(4, group.count * 0.12);
    });
    if (this.difficulty === 'nightmare' && this.level.paths.length > 1) {
      this.spawnQueue.push({ enemy: 'sandRunner', lane: 1, at: startAt + 2.5, waveIndex: index });
      if (index > 6) {
        this.spawnQueue.push({ enemy: 'sandPriest', lane: 1, at: startAt + 5.5, waveIndex: index });
      }
    }
  }

  useActive(): void {
    const tower = this.selectedTower;
    if (!tower || tower.level < 5 || tower.activeCooldown > 0 || !tower.path) {
      return;
    }
    const active = tower.data.paths[tower.path].active;
    tower.activeCooldown = 28;
    tower.activeUntil = 6;
    this.resolveActive(tower, active);
    this.pushEvent('active', `${active} unleashed.`);
  }

  update(deltaSeconds: number): void {
    if (!this.running || this.won || this.lost) {
      return;
    }
    const dt = Math.min(0.05, deltaSeconds) * this.speed;
    this.elapsed += dt;
    this.spawnDueEnemies();
    this.updateSacredLinks();
    this.updateEnemies(dt);
    this.updateAuras(dt);
    this.updateTowers(dt);
    this.cleanupEnemies();
    this.checkWaveComplete();
  }

  get selectedTower(): TowerState | undefined {
    return this.towers.find((tower) => tower.id === this.selectedTowerId);
  }

  get selectedTile(): BuildTile | undefined {
    return this.level.buildTiles.find((tile) => tile.id === this.selectedTileId);
  }

  getSnapshot(): GameSnapshot {
    this.updateSacredLinks();
    return {
      level: this.level,
      difficulty: this.difficulty,
      gold: this.gold,
      seal: this.seal,
      maxSeal: this.maxSeal,
      wave: this.waveIndex,
      waveTotal: this.level.wavePlan.length,
      enemies: this.enemies,
      towers: this.towers,
      selectedTile: this.selectedTile,
      selectedTower: this.selectedTower,
      selectedTowerType: this.selectedTowerType,
      selectedPath: this.selectedPath,
      speed: this.speed,
      running: this.running,
      won: this.won,
      lost: this.lost,
      unlockedTowers: this.unlockedTowers,
      meta: this.meta,
      log: this.log,
      sacredLinks: this.describeSacredLinks(),
    };
  }

  consumeEvents(): { projectiles: ProjectileEvent[]; texts: FloatingText[]; events: GameEvent[] } {
    const output = {
      projectiles: [...this.projectiles],
      texts: [...this.texts],
      events: [...this.events],
    };
    this.projectiles.length = 0;
    this.texts.length = 0;
    this.events.length = 0;
    return output;
  }

  upgradeCost(tower: TowerState): number {
    return Math.floor(tower.data.cost * (0.55 + tower.level * 0.42));
  }

  private scaledGold(baseGold: number): number {
    return Math.max(0, Math.floor(baseGold * difficulties[this.difficulty].gold));
  }

  private createTower(data: TowerData, tile: BuildTile): TowerState {
    const rangeBonus = tile.type === 'platform' ? 1.1 : tile.type === 'altar' ? 1.08 : 1;
    const speedBonus = tile.type === 'altar' ? 0.08 : 0;
    return {
      id: this.nextTowerId++,
      type: data.id,
      data,
      tile,
      level: 0,
      targeting: data.targetsAir ? 'first' : 'closest',
      cooldown: 0,
      activeCooldown: 0,
      activeUntil: 0,
      shotCount: 0,
      damage: data.damage,
      attackRate: data.attackRate + speedBonus,
      range: Math.round(data.range * rangeBonus),
      splash: data.splash,
      pierce: 0,
      crit: 0,
      armorBreak: 0,
      slow: data.blocker ? 0.08 : 0,
      burn: 0,
      auraDamage: 0,
      magic: data.magic,
      targetsAir: data.targetsAir,
      blocker: Boolean(data.blocker),
      blessed: false,
      lightLinks: 0,
      sacredLinks: [],
      auraFxCooldown: 0,
    };
  }

  private applyUpgrade(tower: TowerState): void {
    if (!tower.path) {
      return;
    }
    const step = tower.data.paths[tower.path].levels[tower.level - 1];
    tower.damage += step.damage ?? 0;
    tower.attackRate += step.speed ?? 0;
    tower.range += step.range ?? 0;
    tower.splash = Math.max(tower.splash, step.splash ?? 0);
    tower.pierce += step.pierce ?? 0;
    tower.crit += step.crit ?? 0;
    tower.armorBreak += step.armorBreak ?? 0;
    tower.slow += step.slow ?? 0;
    tower.burn += step.burn ?? 0;
    tower.auraDamage += step.auraDamage ?? 0;
    if (tower.type === 'priest' && tower.path === 'B' && tower.level >= 1) {
      tower.targetsAir = true;
      tower.attackRate = Math.max(tower.attackRate, 0.65);
    }
    if (tower.tile.type === 'altar') {
      tower.damage += Math.ceil((step.damage ?? 4) * 0.25);
      tower.range += 2;
    }
  }

  private spawnDueEnemies(): void {
    for (let i = this.spawnQueue.length - 1; i >= 0; i -= 1) {
      const item = this.spawnQueue[i];
      if (item.at <= this.elapsed) {
        this.spawnEnemy(item.enemy, item.lane, item.waveIndex);
        this.spawnQueue.splice(i, 1);
      }
    }
  }

  private spawnEnemy(type: EnemyId, lane: number, waveIndex = this.waveIndex): EnemyState {
    const data = enemyData[type];
    const difficulty = difficulties[this.difficulty];
    const path = data.flying && this.level.airPath ? this.level.airPath : this.level.paths[lane] ?? this.level.paths[0];
    const first = path[0];
    const hp = Math.floor(data.hp * difficulty.enemyHp * (1 + waveIndex * 0.035));
    const enemy: EnemyState = {
      id: this.nextEnemyId,
      type,
      data,
      hp,
      maxHp: hp,
      armor: data.armor,
      path,
      segment: 0,
      progress: 0,
      x: first.x,
      y: first.y,
      speed: data.speed * difficulty.enemySpeed,
      slowUntil: 0,
      burnUntil: 0,
      burnDps: 0,
      armorBreakUntil: 0,
      split: false,
      revived: false,
      phaseIndex: 0,
      shieldUntil: 0,
      markedUntil: 0,
      heldUntil: 0,
      stunnedUntil: 0,
      cursedUntil: 0,
    };
    this.nextEnemyId += 1;
    this.enemies.push(enemy);
    return enemy;
  }

  private updateEnemies(dt: number): void {
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) {
        continue;
      }
      if (enemy.burnUntil > 0) {
        enemy.burnUntil -= dt;
        this.damageEnemy(enemy, enemy.burnDps * dt, true, undefined);
      }
      enemy.slowUntil = Math.max(0, enemy.slowUntil - dt);
      enemy.armorBreakUntil = Math.max(0, enemy.armorBreakUntil - dt);
      enemy.shieldUntil = Math.max(0, enemy.shieldUntil - dt);
      enemy.markedUntil = Math.max(0, enemy.markedUntil - dt);
      enemy.heldUntil = Math.max(0, enemy.heldUntil - dt);
      enemy.stunnedUntil = Math.max(0, enemy.stunnedUntil - dt);
      enemy.cursedUntil = Math.max(0, enemy.cursedUntil - dt);
      if (enemy.data.boss) {
        this.updateBossPhase(enemy);
      }
      const controlMultiplier = enemy.stunnedUntil > 0 ? 0.08 : enemy.heldUntil > 0 ? 0.34 : enemy.slowUntil > 0 ? 0.58 : 1;
      const sprint = enemy.type === 'sandRunner' && Math.floor(this.elapsed) % 5 === 0 ? 1.5 : 1;
      const step = enemy.speed * controlMultiplier * sprint * dt;
      this.advanceEnemy(enemy, step);
      if (enemy.data.healer) {
        this.healNearby(enemy, dt);
      }
    }
  }

  private advanceEnemy(enemy: EnemyState, distance: number): void {
    while (distance > 0 && enemy.segment < enemy.path.length - 1) {
      const from = enemy.path[enemy.segment];
      const to = enemy.path[enemy.segment + 1];
      const length = Phaser.Math.Distance.Between(from.x, from.y, to.x, to.y);
      const remaining = length - enemy.progress;
      if (distance >= remaining) {
        enemy.segment += 1;
        enemy.progress = 0;
        distance -= remaining;
      } else {
        enemy.progress += distance;
        distance = 0;
      }
      const currentFrom = enemy.path[enemy.segment];
      const currentTo = enemy.path[Math.min(enemy.segment + 1, enemy.path.length - 1)];
      const currentLength = Math.max(1, Phaser.Math.Distance.Between(currentFrom.x, currentFrom.y, currentTo.x, currentTo.y));
      const t = enemy.progress / currentLength;
      enemy.x = Phaser.Math.Linear(currentFrom.x, currentTo.x, t);
      enemy.y = Phaser.Math.Linear(currentFrom.y, currentTo.y, t);
    }
    if (enemy.segment >= enemy.path.length - 1) {
      enemy.hp = 0;
      const damage = enemy.data.boss ? 8 : enemy.data.elite ? 3 : 1;
      this.seal = Math.max(0, this.seal - damage);
      this.pushText(`-${damage} seal`, 1120, 125, 0xff7866);
      this.pushEvent('leak', `${enemy.data.name} damaged the Sacred Seal.`);
      if (this.seal <= 0) {
        this.lost = true;
        this.running = false;
        this.pushEvent('lose', 'The Sacred Seal breaks. The curse spreads.');
      }
    }
  }

  private healNearby(source: EnemyState, dt: number): void {
    for (const enemy of this.enemies) {
      if (enemy.id === source.id || enemy.hp <= 0) {
        continue;
      }
      const distance = Phaser.Math.Distance.Between(source.x, source.y, enemy.x, enemy.y);
      if (distance <= 95) {
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + 14 * dt);
      }
    }
  }

  private updateBossPhase(enemy: EnemyState): void {
    const ratio = enemy.hp / enemy.maxHp;
    const nextIndex = ratio <= bossPhases[1].threshold ? 2 : ratio <= bossPhases[0].threshold ? 1 : 0;
    if (nextIndex !== enemy.phaseIndex) {
      enemy.phaseIndex = nextIndex;
      enemy.shieldUntil = 3;
      this.pushEvent('phase', `${bossPhases[nextIndex].name}: ${bossPhases[nextIndex].text}`);
      if (nextIndex === 1) {
        this.pharaohSummon(enemy, 'sandPriest', 0);
        if (this.level.paths.length > 1) this.pharaohSummon(enemy, 'sandPriest', 1);
      }
      if (nextIndex === 2) {
        this.pharaohSummon(enemy, 'obeliskGolem', 0);
      }
    }
  }

  private pharaohSummon(pharaoh: EnemyState, type: EnemyId, lane: number): void {
    const summoned = this.spawnEnemy(type, lane, this.waveIndex);
    this.projectiles.push({
      from: { x: pharaoh.x, y: pharaoh.y - 34 },
      to: { x: summoned.x, y: summoned.y },
      color: type === 'obeliskGolem' ? 0xffdf72 : 0x7b4ac9,
      radius: type === 'obeliskGolem' ? 16 : 11,
      sourceTowerId: undefined,
      targetEnemyId: summoned.id,
      effect: 'summon',
      statuses: ['curse'],
      splash: type === 'obeliskGolem' ? 120 : 82,
    });
    this.pushText('SUMMON', summoned.x, summoned.y - 28, type === 'obeliskGolem' ? 0xffdf72 : 0xb99cff);
  }

  private updateSacredLinks(): void {
    if (!this.linksDirty) {
      return;
    }
    this.linksDirty = false;
    for (const tower of this.towers) {
      tower.blessed = false;
      tower.lightLinks = tower.tile.type === 'altar' && tower.type === 'obelisk' ? 1 : 0;
      tower.sacredLinks = [];
    }

    for (const tower of this.towers) {
      for (const other of this.towers) {
        if (tower.id === other.id) {
          continue;
        }
        const distance = Phaser.Math.Distance.Between(tower.tile.x, tower.tile.y, other.tile.x, other.tile.y);
        if (other.type === 'priest' && distance <= other.range + (other.tile.type === 'altar' ? 35 : 0)) {
          tower.blessed = true;
          tower.sacredLinks.push(this.blessingName(tower.type));
        }
        if (!this.towersShareRange(tower, other, distance)) {
          continue;
        }
        if (tower.type === 'obelisk' && other.type === 'obelisk') {
          tower.lightLinks += 1;
          tower.sacredLinks.push('Light Network');
        }
        if ((tower.type === 'archer' && other.type === 'obelisk') || (tower.type === 'obelisk' && other.type === 'archer')) {
          tower.sacredLinks.push('Solar Mark');
        }
        if ((tower.type === 'archer' && other.type === 'catapult') || (tower.type === 'catapult' && other.type === 'archer')) {
          tower.sacredLinks.push('Marked Impact');
        }
        if ((tower.type === 'scarab' && other.type === 'statue') || (tower.type === 'statue' && other.type === 'scarab')) {
          tower.sacredLinks.push('Hold and Crush');
        }
        if ((tower.type === 'catapult' && other.type === 'statue') || (tower.type === 'statue' && other.type === 'catapult')) {
          tower.sacredLinks.push('Breaker Combo');
        }
      }
      tower.sacredLinks = Array.from(new Set(tower.sacredLinks)).slice(0, 4);
    }
  }

  private towersShareRange(a: TowerState, b: TowerState, distance?: number): boolean {
    const range = distance ?? Phaser.Math.Distance.Between(a.tile.x, a.tile.y, b.tile.x, b.tile.y);
    return range <= Math.max(a.range, b.range);
  }

  private blessingName(type: TowerId): string {
    if (type === 'archer') return 'Sun-Blessed Arrows';
    if (type === 'obelisk') return 'Charged Beam';
    if (type === 'scarab') return 'Golden Swarm';
    if (type === 'statue') return 'Holy Sentinel';
    if (type === 'catapult') return 'Sunfire Crew';
    return 'Solar Benediction';
  }

  private describeSacredLinks(): string[] {
    return Array.from(new Set(this.towers.flatMap((tower) => tower.sacredLinks))).slice(0, 8);
  }

  private updateAuras(dt: number): void {
    for (const tower of this.towers) {
      tower.activeCooldown = Math.max(0, tower.activeCooldown - dt);
      tower.activeUntil = Math.max(0, tower.activeUntil - dt);
      tower.auraFxCooldown = Math.max(0, tower.auraFxCooldown - dt);
      if (tower.blocker) {
        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || enemy.data.flying) {
            continue;
          }
          const distance = Phaser.Math.Distance.Between(tower.tile.x, tower.tile.y, enemy.x, enemy.y);
          if (distance <= tower.range * 0.9) {
            enemy.slowUntil = Math.max(enemy.slowUntil, tower.type === 'statue' ? 0.55 : 0.35);
            if (tower.type === 'scarab') {
              enemy.heldUntil = Math.max(enemy.heldUntil, tower.blessed ? 1.35 : 0.85);
              const scarabDamage = 8 + tower.level * 4 + (tower.blessed ? 7 : 0);
              this.damageEnemy(enemy, scarabDamage * dt, tower.blessed, tower);
              if (tower.auraFxCooldown <= 0) {
                this.projectiles.push({
                  from: { x: tower.tile.x, y: tower.tile.y - 8 },
                  to: { x: enemy.x, y: enemy.y },
                  color: tower.blessed ? 0xffdf72 : 0x32d08a,
                  radius: 5,
                  sourceTowerId: tower.id,
                  targetEnemyId: enemy.id,
                  towerType: tower.type,
                  effect: 'scarab',
                  statuses: ['hold', 'slow'],
                });
                tower.auraFxCooldown = 0.55;
              }
            }
          }
        }
      }
      if (tower.type === 'priest' && tower.path !== 'B' && tower.auraFxCooldown <= 0) {
        for (const ally of this.towers) {
          if (ally.id === tower.id) continue;
          const distance = Phaser.Math.Distance.Between(tower.tile.x, tower.tile.y, ally.tile.x, ally.tile.y);
          if (distance <= tower.range + (tower.tile.type === 'altar' ? 35 : 0)) {
            this.projectiles.push({
              from: { x: tower.tile.x, y: tower.tile.y - 28 },
              to: { x: ally.tile.x, y: ally.tile.y - 22 },
              color: 0xffdf72,
              radius: 8,
              sourceTowerId: tower.id,
              targetEnemyId: undefined,
              towerType: tower.type,
              effect: 'blessing',
              statuses: ['buff'],
            });
          }
        }
        tower.auraFxCooldown = 1.15;
      }
      if (tower.auraDamage <= 0) {
        continue;
      }
      for (const enemy of this.enemies) {
        if (enemy.hp <= 0 || enemy.data.flying) {
          continue;
        }
        if (Phaser.Math.Distance.Between(tower.tile.x, tower.tile.y, enemy.x, enemy.y) <= tower.range * 0.65) {
          this.damageEnemy(enemy, tower.auraDamage * dt, true, tower);
          enemy.burnUntil = Math.max(enemy.burnUntil, 1.4);
          enemy.burnDps = Math.max(enemy.burnDps, tower.burn);
        }
      }
    }
  }

  private updateTowers(dt: number): void {
    for (const tower of this.towers) {
      const blessing = this.blessingBonus(tower);
      tower.cooldown = Math.max(0, tower.cooldown - dt);
      if (tower.data.support && tower.path !== 'B') {
        continue;
      }
      if (tower.cooldown > 0 || tower.attackRate <= 0) {
        continue;
      }
      const target = this.chooseTarget(tower);
      if (!target) {
        continue;
      }
      const activeBoost = tower.activeUntil > 0 ? 1.75 : 1;
      tower.cooldown = 1 / Math.max(0.05, (tower.attackRate + blessing.speed) * activeBoost);
      this.fireTower(tower, target, blessing.damage);
    }
  }

  private blessingBonus(tower: TowerState): { speed: number; damage: number; range: number } {
    let speed = 0;
    let damage = 0;
    let range = 0;
    for (const priest of this.towers) {
      if (priest.id === tower.id || priest.type !== 'priest' || (priest.path && priest.path !== 'A')) {
        continue;
      }
      const distance = Phaser.Math.Distance.Between(priest.tile.x, priest.tile.y, tower.tile.x, tower.tile.y);
      const radius = priest.range + (priest.tile.type === 'altar' ? 35 : 0);
      if (distance <= radius) {
        speed += 0.06 + priest.level * 0.025 + (priest.activeUntil > 0 ? 0.25 : 0);
        damage += priest.level * 2 + (priest.activeUntil > 0 ? 12 : 0);
        range += priest.level >= 2 ? 12 : 0;
        if (tower.type === 'obelisk') speed += 0.08;
        if (tower.type === 'statue') speed += 0.06;
        if (tower.type === 'scarab') damage += 4 + priest.level;
        if (tower.type === 'archer') damage += 2 + priest.level;
      }
    }
    tower.range += range > 0 ? 0 : 0;
    return { speed, damage, range };
  }

  private chooseTarget(tower: TowerState): EnemyState | undefined {
    const candidates = this.enemies.filter((enemy) => {
      if (enemy.hp <= 0) return false;
      if (enemy.data.flying && !tower.targetsAir) return false;
      const range = tower.range + this.blessingBonus(tower).range;
      return Phaser.Math.Distance.Between(tower.tile.x, tower.tile.y, enemy.x, enemy.y) <= range;
    });
    if (candidates.length === 0) {
      return undefined;
    }
    const scoreProgress = (enemy: EnemyState) => enemy.segment * 10000 + enemy.progress;
    const byDistance = (enemy: EnemyState) => Phaser.Math.Distance.Between(tower.tile.x, tower.tile.y, enemy.x, enemy.y);
    const preferred = candidates.filter((enemy) => {
      if (tower.targeting === 'flying') return enemy.data.flying;
      if (tower.targeting === 'healers') return enemy.data.healer;
      if (tower.targeting === 'armored') return enemy.armor >= 4;
      if (tower.targeting === 'fastest') return enemy.speed >= 55;
      if (tower.targeting === 'boss') return enemy.data.boss;
      if (tower.targeting === 'swarm') return enemy.data.swarm;
      return true;
    });
    const pool = preferred.length > 0 ? preferred : candidates;
    if (tower.targeting === 'last') return pool.sort((a, b) => scoreProgress(a) - scoreProgress(b))[0];
    if (tower.targeting === 'strongest' || tower.targeting === 'boss') return pool.sort((a, b) => b.hp - a.hp)[0];
    if (tower.targeting === 'weakest') return pool.sort((a, b) => a.hp - b.hp)[0];
    if (tower.targeting === 'closest') return pool.sort((a, b) => byDistance(a) - byDistance(b))[0];
    if (tower.targeting === 'fastest') return pool.sort((a, b) => b.speed - a.speed)[0];
    return pool.sort((a, b) => scoreProgress(b) - scoreProgress(a))[0];
  }

  private fireTower(tower: TowerState, target: EnemyState, bonusDamage: number): void {
    tower.shotCount += 1;
    const statuses: ProjectileEvent['statuses'] = [];
    if (tower.type === 'archer' && tower.shotCount % Math.max(3, 5 - Math.min(2, tower.level)) === 0) {
      target.markedUntil = Math.max(target.markedUntil, 5.5);
      target.cursedUntil = Math.max(target.cursedUntil, 1.8);
      statuses.push('mark', 'curse');
      this.pushText('HORUS', target.x, target.y - 32, 0xffdf72);
    }
    const crit = tower.crit > 0 && (tower.shotCount % 5 === 0 || Math.random() < tower.crit);
    const markBonus = target.markedUntil > 0 && tower.type === 'obelisk' ? 1.24 : target.markedUntil > 0 && tower.type === 'catapult' ? 1.22 : 1;
    const controlBonus = tower.type === 'catapult' && (target.heldUntil > 0 || target.stunnedUntil > 0 || target.slowUntil > 0 || target.cursedUntil > 0) ? 1.28 : 1;
    const groupBonus = tower.type === 'catapult' && this.nearbyEnemies(target, 82, 6).length >= 3 ? 1.14 : 1;
    const networkBonus = tower.type === 'obelisk' ? 1 + tower.lightLinks * 0.08 : 1;
    const damage = (tower.damage + bonusDamage) * (crit ? 1.8 : 1) * markBonus * controlBonus * groupBonus * networkBonus;
    this.projectiles.push({
      from: { x: tower.tile.x, y: tower.tile.y - 22 },
      to: { x: target.x, y: target.y },
      color: tower.magic ? 0xffdf72 : tower.type === 'catapult' ? 0xc46b34 : 0xf2dfaf,
      radius: tower.type === 'catapult' ? 7 : 4,
      beam: tower.type === 'obelisk',
      sourceTowerId: tower.id,
      targetEnemyId: target.id,
      towerType: tower.type,
      effect: this.projectileEffect(tower),
      statuses,
      splash: tower.splash,
    });
    const hitTargets = new Map<number, EnemyState>();
    [target, ...this.nearbyEnemies(target, tower.splash, tower.pierce + (tower.type === 'obelisk' ? tower.lightLinks : 0))].forEach((enemy) => hitTargets.set(enemy.id, enemy));
    if (tower.type === 'scarab') {
      this.nearbyEnemies(target, 72, 3 + tower.level).forEach((enemy) => hitTargets.set(enemy.id, enemy));
    }
    for (const enemy of hitTargets.values()) {
      this.damageEnemy(enemy, damage, tower.magic, tower);
      if (tower.slow > 0) {
        enemy.slowUntil = Math.max(enemy.slowUntil, 1.6 + tower.slow * 5);
        statuses.push('slow');
      }
      if (tower.type === 'statue') {
        enemy.stunnedUntil = Math.max(enemy.stunnedUntil, tower.blessed ? 1.15 : 0.75);
        enemy.cursedUntil = Math.max(enemy.cursedUntil, tower.path === 'B' ? 3 : 1.2);
        statuses.push('stun', 'curse');
      }
      if (tower.type === 'archer' && tower.blessed) {
        enemy.burnUntil = Math.max(enemy.burnUntil, 2.3);
        enemy.burnDps = Math.max(enemy.burnDps, 8 + tower.level * 2);
        statuses.push('burn');
      }
      if (tower.burn > 0) {
        enemy.burnUntil = Math.max(enemy.burnUntil, 2.8);
        enemy.burnDps = Math.max(enemy.burnDps, tower.burn);
        statuses.push('burn');
      }
      if (tower.armorBreak > 0) {
        enemy.armor = Math.max(0, enemy.armor - tower.armorBreak);
        enemy.armorBreakUntil = 3;
        statuses.push('armorBreak');
      }
    }
    if (crit) {
      this.pushText('CRIT', target.x, target.y - 24, 0xfff1a8);
    }
    if (markBonus > 1 || controlBonus > 1 || networkBonus > 1.08) {
      this.pushText('LINK', target.x, target.y - 40, 0x9fffe0);
    }
  }

  private projectileEffect(tower: TowerState): ProjectileEvent['effect'] {
    if (tower.type === 'archer') return tower.blessed || tower.burn > 0 ? 'sunArrow' : 'arrow';
    if (tower.type === 'obelisk') return 'beam';
    if (tower.type === 'scarab') return 'scarab';
    if (tower.type === 'statue') return 'slam';
    if (tower.type === 'catapult') return tower.burn > 0 || tower.path === 'B' ? 'fireJar' : 'boulder';
    return 'priestBolt';
  }

  private nearbyEnemies(target: EnemyState, radius: number, extra: number): EnemyState[] {
    if (radius <= 0 && extra <= 0) {
      return [];
    }
    return this.enemies
      .filter((enemy) => enemy.id !== target.id && enemy.hp > 0)
      .filter((enemy) => Phaser.Math.Distance.Between(target.x, target.y, enemy.x, enemy.y) <= Math.max(radius, 42))
      .slice(0, Math.max(extra, radius > 0 ? 5 : 0));
  }

  private damageEnemy(enemy: EnemyState, amount: number, magic: boolean, tower?: TowerState): void {
    if (enemy.hp <= 0) {
      return;
    }
    const heldCrush = tower?.type === 'statue' && enemy.heldUntil > 0 ? 1.35 : 1;
    const holyScarab = tower?.type === 'scarab' && tower.blessed ? 1.16 : 1;
    const armor = magic ? enemy.data.magicArmor : enemy.armor;
    const shield = enemy.shieldUntil > 0 ? 0.45 : 1;
    const mitigated = Math.max(1, amount * heldCrush * holyScarab - armor * (magic ? 1.4 : 2.2)) * shield;
    enemy.hp -= mitigated;
    if (tower && Math.random() < 0.16) {
      this.pushText(String(Math.floor(mitigated)), enemy.x, enemy.y - 18, magic ? 0xffdf72 : 0xf2dfaf);
    }
    if (enemy.hp <= 0) {
      this.killEnemy(enemy, tower);
    }
  }

  private killEnemy(enemy: EnemyState, tower?: TowerState): void {
    if (enemy.type === 'mummifiedGuardian' && !enemy.revived) {
      enemy.revived = true;
      enemy.hp = Math.floor(enemy.maxHp * 0.36);
      enemy.armor += 2;
      this.pushText('REVIVES', enemy.x, enemy.y - 28, 0xb99cff);
      return;
    }
    if (enemy.type === 'scarabSwarm' && !enemy.split) {
      enemy.split = true;
      for (let i = 0; i < 3; i += 1) {
        const child = this.cloneSplitEnemy(enemy, 'desertScarab', 0.55 + i * 0.08);
        this.enemies.push(child);
      }
      this.pushText('SPLIT', enemy.x, enemy.y - 28, 0xf2c14e);
    }
    if (enemy.type === 'royalChariot') {
      for (let i = 0; i < 2; i += 1) {
        this.enemies.push(this.cloneSplitEnemy(enemy, 'sandRunner', 0.75 + i * 0.12));
      }
      this.pushText('HORSES', enemy.x, enemy.y - 28, 0xffa35c);
    }
    const reward = this.scaledGold(enemy.data.gold);
    this.gold += reward;
    this.pushEvent('kill', `${tower?.data.name ?? 'The seal'} defeated ${enemy.data.name} (+${reward} gold).`);
    enemy.hp = 0;
  }

  private cloneSplitEnemy(source: EnemyState, type: EnemyId, speedScale: number): EnemyState {
    const data = enemyData[type];
    const waveScale = 1 + this.waveIndex * 0.035;
    const hp = Math.floor(data.hp * 0.65 * difficulties[this.difficulty].enemyHp * waveScale);
    const enemy: EnemyState = {
      id: this.nextEnemyId,
      type,
      data,
      hp,
      maxHp: hp,
      armor: data.armor,
      path: source.path,
      segment: source.segment,
      progress: source.progress,
      x: source.x + Phaser.Math.Between(-12, 12),
      y: source.y + Phaser.Math.Between(-12, 12),
      speed: data.speed * difficulties[this.difficulty].enemySpeed * speedScale,
      slowUntil: 0,
      burnUntil: 0,
      burnDps: 0,
      armorBreakUntil: 0,
      split: true,
      revived: false,
      phaseIndex: 0,
      shieldUntil: 0,
      markedUntil: 0,
      heldUntil: 0,
      stunnedUntil: 0,
      cursedUntil: 0,
    };
    this.nextEnemyId += 1;
    return enemy;
  }

  private resolveActive(tower: TowerState, active: string): void {
    if (active === "Sun's Judgment" || active === 'Solar Benediction' || active === 'Solar Network') {
      const targets = active === "Sun's Judgment"
        ? [tower]
        : this.towers.filter((item) => item.id === tower.id || Phaser.Math.Distance.Between(tower.tile.x, tower.tile.y, item.tile.x, item.tile.y) <= tower.range * 1.6);
      for (const ally of targets) {
        this.projectiles.push({
          from: { x: tower.tile.x, y: tower.tile.y - 34 },
          to: { x: ally.tile.x, y: ally.tile.y - 22 },
          color: 0xffdf72,
          radius: 12,
          sourceTowerId: tower.id,
          towerType: tower.type,
          effect: 'blessing',
          statuses: ['buff'],
        });
      }
      return;
    }
    if (active === 'Rain of Arrows' || active === 'Scarab Flood' || active === 'Solar Bombardment' || active === 'Pillars of the Sun') {
      for (const enemy of this.enemies.filter((item) => item.hp > 0).slice(0, 16)) {
        const isMagic = active === 'Pillars of the Sun';
        this.damageEnemy(enemy, active === 'Solar Bombardment' ? 130 : 90, isMagic, tower);
        enemy.slowUntil = Math.max(enemy.slowUntil, 2.2);
        this.projectiles.push({
          from: { x: tower.tile.x, y: tower.tile.y - 30 },
          to: { x: enemy.x, y: enemy.y },
          color: active === 'Scarab Flood' ? 0xffd166 : 0xffdf72,
          radius: 6,
          beam: active === 'Pillars of the Sun',
          sourceTowerId: tower.id,
          targetEnemyId: enemy.id,
          towerType: tower.type,
          effect: active === 'Scarab Flood' ? 'scarab' : active === 'Solar Bombardment' ? 'fireJar' : active === 'Rain of Arrows' ? 'sunArrow' : 'active',
          statuses: ['slow', active === 'Pillars of the Sun' ? 'burn' : 'curse'],
          splash: active === 'Solar Bombardment' ? 90 : 50,
        });
      }
      return;
    }
    if (active === 'Sunfire Lance') {
      for (const enemy of this.enemies.filter((item) => item.hp > 0 && Math.abs(item.y - tower.tile.y) < 130)) {
        this.damageEnemy(enemy, 220, true, tower);
        this.projectiles.push({
          from: { x: tower.tile.x, y: tower.tile.y - 30 },
          to: { x: enemy.x, y: enemy.y },
          color: 0xffdf72,
          radius: 9,
          beam: true,
          sourceTowerId: tower.id,
          targetEnemyId: enemy.id,
          towerType: tower.type,
          effect: 'beam',
          statuses: ['armorBreak', 'burn'],
          splash: 110,
        });
      }
      return;
    }
    if (active === 'Titan Emergence' || active === 'Colossus Stomp' || active === 'Stone Judgment') {
      for (const enemy of this.enemies.filter((item) => item.hp > 0 && !item.data.flying)) {
        const distance = Phaser.Math.Distance.Between(tower.tile.x, tower.tile.y, enemy.x, enemy.y);
        if (distance <= tower.range * 1.8) {
          this.damageEnemy(enemy, active === 'Titan Emergence' ? 150 : 110, false, tower);
          enemy.slowUntil = Math.max(enemy.slowUntil, active === 'Stone Judgment' ? 5 : 3);
          enemy.stunnedUntil = Math.max(enemy.stunnedUntil, active === 'Stone Judgment' || active === 'Colossus Stomp' ? 2.2 : 1.1);
          enemy.heldUntil = Math.max(enemy.heldUntil, active === 'Titan Emergence' ? 3.5 : enemy.heldUntil);
          this.projectiles.push({
            from: { x: tower.tile.x, y: tower.tile.y },
            to: { x: enemy.x, y: enemy.y },
            color: active === 'Titan Emergence' ? 0xffd166 : 0x9fffe0,
            radius: 12,
            sourceTowerId: tower.id,
            targetEnemyId: enemy.id,
            towerType: tower.type,
            effect: active === 'Titan Emergence' ? 'scarab' : 'slam',
            statuses: active === 'Titan Emergence' ? ['hold', 'slow'] : ['stun', 'slow'],
            splash: tower.range * 1.2,
          });
        }
      }
      return;
    }
    if (active === 'Pyramid Breaker') {
      const target = this.enemies.filter((enemy) => enemy.hp > 0).sort((a, b) => b.hp - a.hp)[0];
      if (target) {
        this.damageEnemy(target, 520, false, tower);
        this.projectiles.push({
          from: { x: tower.tile.x, y: tower.tile.y - 30 },
          to: { x: target.x, y: target.y },
          color: 0xc46b34,
          radius: 16,
          sourceTowerId: tower.id,
          targetEnemyId: target.id,
          towerType: tower.type,
          effect: 'boulder',
          statuses: ['armorBreak'],
          splash: 120,
        });
      }
    }
  }

  private cleanupEnemies(): void {
    this.enemies = this.enemies.filter((enemy) => enemy.hp > 0);
  }

  private checkWaveComplete(): void {
    if (!this.waveActive || this.spawnQueue.length > 0 || this.enemies.length > 0) {
      return;
    }
    this.waveActive = false;
    this.running = false;
    this.waveIndex += 1;
    const bonus = this.scaledGold(this.seal === this.maxSeal ? 32 : 18) * Math.max(1, this.wavesQueuedInBatch);
    this.gold += bonus;
    this.pushEvent('wave', `Wave cleared (+${bonus} gold).`);
    this.wavesQueuedInBatch = 0;
    this.earlyWaveQueued = false;
    if (this.waveIndex >= this.level.wavePlan.length) {
      this.won = true;
      this.running = false;
      this.meta = Array.from(new Set([...this.meta, `${this.level.name} cleared`, 'Veteran and Nightmare challenges available']));
      this.pushEvent('win', 'The Sacred Seal holds. The Order of the Sun prevails.');
    }
  }

  private pushText(text: string, x: number, y: number, color: number): void {
    this.texts.push({ text, x, y, color });
  }

  private pushEvent(type: GameEvent['type'], message: string): void {
    this.events.push({ type, message });
    this.log = [message, ...this.log].slice(0, 7);
  }
}
