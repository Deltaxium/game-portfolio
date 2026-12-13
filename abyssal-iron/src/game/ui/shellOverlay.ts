import { appendLog, currentRoom, derivePlayerStats, ensureRelicVault, worldBounds } from '../systems/state';
import type { GameState, RoomNode } from '../systems/state';
import { isExitAvailableForTraversal } from '../systems/runSystems';
import { relics as relicDefinitions } from '../config/designData';

export function mountShellOverlay(root: HTMLElement): void {
  root.replaceChildren();

  const panel = document.createElement('aside');
  panel.className = 'hud-panel';
  panel.innerHTML = `
    <div class="hud-title">
      <p class="project-label">Abyssal Iron</p>
      <h1>Abyss Nav</h1>
    </div>
    <div class="gauge-list" data-gauges></div>
    <div class="minimap" data-minimap></div>
    <div class="hud-section" data-relics></div>
    <div class="hud-section" data-intel></div>
    <div class="hud-section" data-powerups></div>
    <div class="hud-section" data-run></div>
    <div class="message-log" data-log></div>
    <div class="control-strip">WASD drift | Space dodge | Mouse fire | Q sonar | E descend</div>
    <div class="abyss-textbox" data-textbox aria-live="polite">
      <div class="textbox-tail"></div>
      <div class="textbox-chrome">
        <div class="textbox-heading">
          <span data-textbox-speaker>Abyss Log</span>
          <strong data-textbox-code>000</strong>
        </div>
        <p data-textbox-body></p>
      </div>
    </div>
  `;
  const combatStatus = document.createElement('div');
  combatStatus.className = 'combat-status';
  combatStatus.dataset.combatStatus = '';
  const relicVault = document.createElement('div');
  relicVault.className = 'relic-vault-overlay';
  relicVault.dataset.relicVaultOverlay = '';
  const tutorialCard = document.createElement('div');
  tutorialCard.className = 'tutorial-card-overlay';
  tutorialCard.dataset.tutorialCard = '';
  root.append(panel, combatStatus, relicVault, tutorialCard);
  setupItemTooltip(root);
}

export function renderHud(root: HTMLElement | undefined, state: GameState): void {
  latestHudState = state;
  if (!root) {
    return;
  }
  if (!root.querySelector('[data-gauges]')) {
    mountShellOverlay(root);
  }

  const gauges = root.querySelector<HTMLElement>('[data-gauges]');
  const minimap = root.querySelector<HTMLElement>('[data-minimap]');
  const relics = root.querySelector<HTMLElement>('[data-relics]');
  const powerups = root.querySelector<HTMLElement>('[data-powerups]');
  const intel = root.querySelector<HTMLElement>('[data-intel]');
  const run = root.querySelector<HTMLElement>('[data-run]');
  const log = root.querySelector<HTMLElement>('[data-log]');
  const textbox = root.querySelector<HTMLElement>('[data-textbox]');
  const combatStatus = root.querySelector<HTMLElement>('[data-combat-status]');
  const relicVaultOverlay = root.querySelector<HTMLElement>('[data-relic-vault-overlay]');
  const tutorialCard = root.querySelector<HTMLElement>('[data-tutorial-card]');
  if (!gauges || !minimap || !relics || !powerups || !intel || !run || !log || !textbox || !combatStatus || !relicVaultOverlay || !tutorialCard) {
    return;
  }

  const stats = derivePlayerStats(state);
  gauges.innerHTML = [
    gauge('Oxygen', state.player.oxygen, state.player.maxOxygen, 'oxygen'),
    gauge('Pressure', state.player.pressure, 100, 'pressure'),
    gauge('Noise', state.player.noise, 100, 'noise'),
  ].join('');
  renderCombatStatus(combatStatus, state);

  const bounds = mapBounds(state.rooms);
  const playerMapPosition = mapPlayerPosition(state, bounds);
  const mapSize = floorMapSize(bounds);
  minimap.innerHTML = `
    <div class="section-heading">
      <span>${state.tutorialDive?.active ? 'Tutorial Dive' : state.biome.name}</span>
      <strong>${state.tier}-${state.floor}</strong>
    </div>
    <div class="map-grid floor-map" style="--map-cols:${mapSize.cols};--map-rows:${mapSize.rows};--map-x:${playerMapPosition.x}%;--map-y:${playerMapPosition.y}%">
      ${floorMapCells(state, bounds)}
      <span class="map-player" style="--map-x:${playerMapPosition.x}%;--map-y:${playerMapPosition.y}%" aria-label="Player position"></span>
    </div>
    <p class="microcopy">${state.activePuzzle ? `${state.activePuzzle.name}: ${state.activePuzzle.progress}/${state.activePuzzle.requiredActions.length}` : state.portalOpen ? 'Descent well sounding.' : 'Find the far descent signal.'}</p>
  `;

  const relicsHtml = `
    <div class="section-heading"><span>Relics</span><strong>${state.relics.length}/5</strong></div>
    ${state.relics.map((relic, index) => `
      <button class="relic-row ${relic.definition.rarity} ${index === selectedRelicSlot ? 'selected' : ''}" type="button" data-relic-slot="${index}" aria-label="Open relic vault at ${escapeHtml(relic.definition.name)}">
        <span class="relic-mark item-badge ${relicGlyphClass(relic.definition.id)}" data-item-kind="relic" data-item-id="${relic.definition.id}">${relicSymbol(relic.definition.symbol)}</span>
        <span class="relic-name">${relic.definition.name}</span>
        <strong>Lv ${relic.level}</strong>
      </button>
    `).join('')}
  `;
  if (relics.dataset.renderedHtml !== relicsHtml) {
    relics.innerHTML = relicsHtml;
    relics.dataset.renderedHtml = relicsHtml;
  }

  const powerupsHtml = `
    <div class="section-heading"><span>Power-Ups</span><strong>${state.activePowerUps.length}</strong></div>
    ${state.activePowerUps.length === 0 ? '<p class="microcopy">No active power-ups.</p>' : `
      <div class="power-grid">
        ${state.activePowerUps.map((powerUp) => `
          <span class="power-chip">
            <span class="power-mark item-badge powerup-badge" data-item-kind="powerup" data-item-id="${powerUp.definition.id}" aria-label="${escapeHtml(powerUp.definition.name)} icon">${powerUpSymbol(powerUp.definition.symbol, powerUp.definition.name)}</span>
            <span>${Math.ceil(powerUp.remaining)}s</span>
          </span>
        `).join('')}
      </div>
    `}
  `;
  if (powerups.dataset.renderedHtml !== powerupsHtml) {
    powerups.innerHTML = powerupsHtml;
    powerups.dataset.renderedHtml = powerupsHtml;
  }

  const selected = state.enemies.find((enemy) => enemy.id === state.selectedEnemyId) ?? state.enemies[0];
  const room = currentRoom(state);
  intel.innerHTML = `
    <div class="section-heading"><span>Field Intel</span><strong>${room.type}</strong></div>
    ${selected ? `
      <p class="intel-name">${selected.boss?.name ?? selected.definition.name}</p>
      <p class="microcopy">${selected.definition.role} | ${selected.definition.pressure}</p>
      <p class="microcopy">${selected.boss ? selected.boss.phases[selected.phase] : selected.definition.behavior}</p>
    ` : `
      <p class="intel-name">${state.portalOpen ? 'Descent well active' : 'No hostile signatures'}</p>
      <p class="microcopy">Sonar radius ${Math.round(stats.sonarRadius)}m. Visibility ${Math.round(stats.visibilityRadius)}m.</p>
    `}
  `;

  run.innerHTML = state.deathStats ? `
    <div class="section-heading"><span>${state.victory ? 'Ending' : 'Wreck Log'}</span><strong>${state.deathStats.depth}</strong></div>
    <p class="intel-name">${state.ending ?? state.deathStats.biome}</p>
    <p class="microcopy">${state.deathStats.bossesDefeated} bosses | ${state.deathStats.enemiesKilled} enemies | ${state.deathStats.samplesEarned} samples</p>
  ` : `
    <div class="section-heading"><span>${state.tutorialDive?.active ? 'Tutorial Dive' : 'Dive Brief'}</span><strong>${state.tutorialDive?.active ? `${Math.min(state.tutorialDive.step + 1, 14)}/14` : `${state.tutorialPhase}/7`}</strong></div>
    ${tutorialBrief(state)}
    <p class="microcopy">Codex ${state.codex.relics.length + state.codex.enemies.length + state.codex.bosses.length} | Samples ${state.metaProgression.abyssalSamples}</p>
  `;

  log.innerHTML = state.messageLog.map((entry) => `<p class="${entry.tone} ${entry.rarity ? `rarity-${entry.rarity}` : ''}">${entry.text}</p>`).join('');
  renderTextBox(textbox, state);
  renderRelicVaultOverlay(relicVaultOverlay, state);
  renderTutorialCard(tutorialCard, state);
}

function gauge(label: string, value: number, max: number, tone: string): string {
  const percent = Math.max(0, Math.min(100, value / max * 100));
  return `
    <div class="gauge ${tone}">
      <div class="gauge-label"><span>${label}</span><strong>${Math.round(value)}</strong></div>
      <div class="gauge-track"><span style="width:${percent}%"></span></div>
    </div>
  `;
}

function renderCombatStatus(element: HTMLElement, state: GameState): void {
  const gameRoot = document.querySelector<HTMLElement>('.game-root');
  const rect = gameRoot?.getBoundingClientRect();
  if (rect) {
    element.style.left = `${Math.round(rect.left + 28)}px`;
    element.style.top = `${Math.round(rect.top + 28)}px`;
  }
  const boss = state.enemies.find((enemy) => enemy.boss);
  element.innerHTML = `
    ${combatGauge('Hull', state.player.hull, state.player.maxHull, 'hull')}
    ${combatGauge('Energy', state.player.energy, state.player.maxEnergy, 'energy')}
    ${boss?.boss ? bossStatus(boss, state) : ''}
  `;
}

function combatGauge(label: string, value: number, max: number, tone: string): string {
  const percent = Math.max(0, Math.min(100, value / max * 100));
  return `
    <div class="combat-gauge ${tone}">
      <div class="combat-gauge-label"><span>${label}</span><strong>${Math.round(value)}</strong></div>
      <div class="combat-gauge-track"><span style="width:${percent}%"></span></div>
    </div>
  `;
}

function bossStatus(enemy: NonNullable<GameState['enemies'][number]>, state: GameState): string {
  if (!enemy.boss) return '';
  const health = Math.max(0, enemy.hull / enemy.maxHull);
  const next = enemy.phase === 0 ? '67%' : enemy.phase === 1 ? '34%' : 'final';
  const phaseName = enemy.boss.phases[enemy.phase] ?? enemy.boss.phases.at(-1) ?? 'enraged';
  return `
    <div class="combat-gauge boss-phase">
      <div class="combat-gauge-label"><span>${escapeHtml(enemy.boss.name)}</span><strong>${Math.round(health * 100)}%</strong></div>
      <div class="combat-gauge-track"><span style="width:${health * 100}%"></span></div>
      <div class="boss-phase-copy">
        <span>Phase ${enemy.phase + 1}: ${escapeHtml(phaseName)}</span>
        <small>${escapeHtml(bossDangerTag(state.biome.id))} | Next ${next}</small>
      </div>
    </div>
  `;
}

function bossDangerTag(biomeId: GameState['biome']['id']): string {
  if (biomeId === 'sunlit-shallows') return 'currents and flash lanes';
  if (biomeId === 'kelp-graveyards') return 'roots and closing space';
  if (biomeId === 'thermal-scar') return 'heat and pressure spikes';
  if (biomeId === 'blackwater-abyss') return 'darkness and false echoes';
  if (biomeId === 'coral-catacombs') return 'maze walls and ricochets';
  if (biomeId === 'frozen-deep') return 'ice fields and slow windows';
  if (biomeId === 'machine-grave') return 'mines and machine plates';
  if (biomeId === 'flesh-reef') return 'spores and infection zones';
  if (biomeId === 'pressure-veil') return 'bending shots and warped space';
  return 'corruption and false threats';
}

type MapBounds = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

function mapBounds(rooms: RoomNode[]): MapBounds {
  return rooms.reduce((bounds, room) => ({
    minX: Math.min(bounds.minX, room.x),
    maxX: Math.max(bounds.maxX, room.x),
    minY: Math.min(bounds.minY, room.y),
    maxY: Math.max(bounds.maxY, room.y),
  }), {
    minX: 0,
    maxX: 0,
    minY: 0,
    maxY: 0,
  });
}

function floorMapSize(bounds: MapBounds): { cols: number; rows: number } {
  return {
    cols: Math.max(1, (bounds.maxX - bounds.minX) * 2 + 1),
    rows: Math.max(1, (bounds.maxY - bounds.minY) * 2 + 1),
  };
}

function floorCellPosition(room: RoomNode, bounds: MapBounds): { col: number; row: number } {
  return {
    col: (room.x - bounds.minX) * 2 + 1,
    row: (room.y - bounds.minY) * 2 + 1,
  };
}

function floorMapCells(state: GameState, bounds: MapBounds): string {
  const byId = new Map(state.rooms.map((room) => [room.id, room]));
  const corridors = state.rooms.flatMap((room) => room.exits.map((exitId) => {
    const exit = byId.get(exitId);
    if (!exit || room.id > exit.id) return '';
    const from = floorCellPosition(room, bounds);
    const to = floorCellPosition(exit, bounds);
    const visible = shouldShowMapCorridor(state, room, exit);
    if (!visible) return '';
    const traversable = room.current && isExitAvailableForTraversal(state, room, exit)
      || exit.current && isExitAvailableForTraversal(state, exit, room);
    const orientation = from.col === to.col ? 'vertical' : 'horizontal';
    return `<span class="map-corridor ${orientation} ${traversable ? 'traversable' : 'visible'}" style="grid-column:${(from.col + to.col) / 2};grid-row:${(from.row + to.row) / 2}"></span>`;
  })).join('');
  const rooms = state.rooms
    .filter((room) => !room.hidden || room.discovered || room.current)
    .map((room) => roomCell(room, bounds))
    .join('');
  return `${corridors}${rooms}`;
}

function shouldShowMapCorridor(state: GameState, from: RoomNode, to: RoomNode): boolean {
  if (from.current) return isExitAvailableForTraversal(state, from, to);
  if (to.current) return isExitAvailableForTraversal(state, to, from);
  return (from.discovered || from.current) && (to.discovered || to.current) && !from.hidden && !to.hidden;
}

function roomCell(room: RoomNode, bounds: MapBounds): string {
  const visible = room.discovered || room.current;
  const position = floorCellPosition(room, bounds);
  const classes = [
    'map-room',
    visible ? 'visible' : 'unknown',
    room.current ? 'current' : '',
    room.cleared ? 'cleared' : '',
    room.hidden ? 'hidden' : '',
    room.descentPortal ? 'portal' : '',
    room.falseRoute ? 'false-route' : '',
    room.type,
  ].filter(Boolean).join(' ');
  const label = visible ? roomGlyph(room) : '?';
  return `<span class="${classes}" style="grid-column:${position.col};grid-row:${position.row}" title="${visible ? room.type : 'unknown'}">${label}</span>`;
}

function roomGlyph(room: RoomNode): string {
  if (room.descentPortal) return 'W';
  if (room.type === 'boss' || room.type === 'elite' || room.type === 'corruption') return '!';
  if (room.hidden) return '?';
  if (room.cleared) return '';
  return '';
}

function mapPlayerPosition(state: GameState, bounds: MapBounds): { x: number; y: number } {
  const size = floorMapSize(bounds);
  const toPercent = (col: number, row: number) => ({
    x: (col - 0.5) / size.cols * 100,
    y: (row - 0.5) / size.rows * 100,
  });
  if (state.corridor) {
    const from = state.rooms.find((room) => room.id === state.corridor?.fromRoomId);
    const to = state.rooms.find((room) => room.id === state.corridor?.toRoomId);
    if (from && to) {
      const fromCell = floorCellPosition(from, bounds);
      const toCell = floorCellPosition(to, bounds);
      const fromPos = toPercent(fromCell.col, fromCell.row);
      const toPos = toPercent(toCell.col, toCell.row);
      const progress = state.corridor.direction.x !== 0
        ? state.player.position.x / worldBounds.width
        : state.player.position.y / worldBounds.height;
      const adjusted = state.corridor.direction.x < 0 || state.corridor.direction.y < 0 ? 1 - progress : progress;
      return {
        x: fromPos.x + (toPos.x - fromPos.x) * adjusted,
        y: fromPos.y + (toPos.y - fromPos.y) * adjusted,
      };
    }
  }

  const room = currentRoom(state);
  const base = floorCellPosition(room, bounds);
  const cell = toPercent(base.col, base.row);
  return {
    x: cell.x + (state.player.position.x / worldBounds.width - 0.5) * (72 / Math.max(1, size.cols)),
    y: cell.y + (state.player.position.y / worldBounds.height - 0.5) * (72 / Math.max(1, size.rows)),
  };
}

function relicSymbol(symbol: string): string {
  const cleaned = symbol
    .split(/\s+/)
    .filter((word) => word.length > 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
  return cleaned.slice(0, 2) || symbol.slice(0, 2).toUpperCase();
}

function relicGlyphClass(id: string): string {
  if (/lens|lantern|signal|eye|crown|contract/.test(id)) return 'relic-eye';
  if (/kelp|vine|widow|spore|leech|bloom|parasymbiotic/.test(id)) return 'relic-vine';
  if (/forge|furnace|injector|kiln|heart|engine|dynamo|capacitor|battery/.test(id)) return 'relic-reactor';
  if (/plate|brace|anchor|ballast|stabilizer|hull/.test(id)) return 'relic-plate';
  if (/cryo|frost|ice|whiteout|pale/.test(id)) return 'relic-ice';
  if (/gauge|veil|paradox|hollow|abyss|trench/.test(id)) return 'relic-eye';
  return 'relic-lens';
}

function relicVaultGrid(state: GameState): string {
  const vault = ensureRelicVault(state);
  const obtained = new Set([
    ...state.codex.relics,
    ...Object.keys(vault),
    ...state.relics.map((relic) => relic.definition.id),
  ]);
  const equipped = new Set(state.relics.map((relic) => relic.definition.id));
  return `
    ${relicDefinitions.map((definition) => {
      const unlocked = obtained.has(definition.id);
      const stored = vault[definition.id];
      const equippedRelic = state.relics.find((relic) => relic.definition.id === definition.id);
      const level = equippedRelic?.level ?? stored?.level ?? 1;
      return `
        <button class="vault-relic ${definition.rarity} ${unlocked ? 'unlocked' : 'locked'} ${equipped.has(definition.id) ? 'equipped' : ''}"
          type="button"
          data-vault-relic="${definition.id}"
          ${unlocked ? '' : 'disabled'}
          aria-label="${escapeHtml(definition.name)} ${unlocked ? 'available' : 'locked'}">
          <span class="relic-mark item-badge ${relicGlyphClass(definition.id)}" data-item-kind="relic" data-item-id="${definition.id}">${relicSymbol(definition.symbol)}</span>
          <span>${escapeHtml(definition.name)}</span>
          <strong>${unlocked ? `Lv ${level}` : 'LOCK'}</strong>
        </button>
      `;
    }).join('')}
  `;
}

function renderRelicVaultOverlay(overlay: HTMLElement, state: GameState): void {
  if (!canUseRelicVault(state)) {
    relicVaultOpen = false;
  }
  if (!relicVaultOpen) {
    overlay.classList.remove('visible');
    overlay.innerHTML = '';
    overlay.dataset.renderedHtml = '';
    return;
  }
  alignOverlayToGameWindow(overlay);
  const selected = state.relics[selectedRelicSlot] ?? state.relics[0];
  const selectedCopy = selected
    ? `${selected.definition.name} is the replacement slot. Choose an unlocked relic to equip or replace it.`
    : 'Choose an unlocked relic to equip. The submarine can carry five relics.';
  const vault = ensureRelicVault(state);
  const obtained = new Set([
    ...state.codex.relics,
    ...Object.keys(vault),
    ...state.relics.map((relic) => relic.definition.id),
  ]);
  const html = `
    <div class="relic-vault-backdrop" data-close-relic-vault></div>
    <section class="relic-vault-modal abyss-textbox visible info" role="dialog" aria-modal="true" aria-label="Relic Vault">
      <div class="textbox-tail"></div>
      <div class="textbox-chrome">
        <div class="textbox-heading">
          <span>Relic Vault</span>
          <strong>${state.relics.length}/5 equipped | ${obtained.size}/${relicDefinitions.length} found</strong>
        </div>
        <div class="relic-vault-copy">
          <p><span>${escapeHtml(selectedCopy)}</span></p>
          <button type="button" class="relic-vault-close" data-close-relic-vault aria-label="Close relic vault">Exit</button>
        </div>
        <div class="relic-vault-grid relic-vault-grid-large">
          ${relicVaultGrid(state)}
        </div>
      </div>
    </section>
  `;
  if (overlay.dataset.renderedHtml !== html) {
    overlay.innerHTML = html;
    overlay.dataset.renderedHtml = html;
  }
  overlay.classList.add('visible');
}

function renderTextBox(textbox: HTMLElement, state: GameState): void {
  alignTextBoxToGameWindow(textbox);
  const entry = state.messageLog[0];
  updateTooltipCatalog(textbox, state);
  if (!entry) {
    textbox.classList.remove('visible', 'warning', 'danger', 'reward', 'info');
    return;
  }
  if (textbox.dataset.messageId === String(entry.id)) {
    return;
  }
  textbox.dataset.messageId = String(entry.id);
  textbox.className = `abyss-textbox visible ${entry.tone}${entry.rarity ? ` rarity-${entry.rarity}` : ''}`;
  const speaker = textbox.querySelector<HTMLElement>('[data-textbox-speaker]');
  const code = textbox.querySelector<HTMLElement>('[data-textbox-code]');
  const body = textbox.querySelector<HTMLElement>('[data-textbox-body]');
  if (!speaker || !code || !body) {
    return;
  }
  speaker.textContent = textboxSpeaker(state, entry.tone);
  code.textContent = `${state.tier}-${state.floor}.${String(entry.id).padStart(3, '0')}`;
  body.style.setProperty('--chars', String(Math.max(12, entry.text.length)));
  body.innerHTML = `<span>${escapeHtml(entry.text)}</span>`;
}

function setupItemTooltip(panel: HTMLElement): void {
  let tooltip = document.querySelector<HTMLElement>('.item-tooltip');
  let hideTimer = 0;
  let activeBadge: HTMLElement | undefined;
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.className = 'item-tooltip';
    tooltip.hidden = true;
    document.body.appendChild(tooltip);
  }

  const hideTooltip = () => {
    if (!tooltip) return;
    window.clearTimeout(hideTimer);
    activeBadge = undefined;
    tooltip.classList.remove('visible');
    hideTimer = window.setTimeout(() => {
      if (tooltip && !tooltip.classList.contains('visible')) tooltip.hidden = true;
    }, 140);
  };

  const positionTooltip = (badge: HTMLElement) => {
    if (!tooltip || tooltip.hidden) return;
    const margin = 14;
    const badgeRect = badge.getBoundingClientRect();
    const rect = tooltip.getBoundingClientRect();
    const badgeCenter = badgeRect.left + badgeRect.width / 2;
    let x = Math.round(badgeCenter - 28);
    x = Math.max(margin, Math.min(window.innerWidth - rect.width - margin, x));
    let y = Math.round(badgeRect.bottom + 11);
    const above = y + rect.height + margin > window.innerHeight;
    if (above) {
      y = Math.round(badgeRect.top - rect.height - 11);
    }
    y = Math.max(margin, Math.min(window.innerHeight - rect.height - margin, y));
    tooltip.classList.toggle('above', above);
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
    tooltip.style.setProperty('--tail-x', `${Math.max(12, Math.min(rect.width - 22, badgeCenter - x - 8))}px`);
  };

  const showTooltip = (event: MouseEvent | PointerEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const badge = target.closest<HTMLElement>('.item-badge[data-item-id]');
    if (!badge || !panel.contains(badge) || !tooltip) return;
    const html = panelItemCatalog.get(badge.dataset.itemId ?? '');
    if (!html) return;
    window.clearTimeout(hideTimer);
    activeBadge = badge;
    tooltip.innerHTML = html;
    tooltip.hidden = false;
    tooltip.classList.remove('visible');
    positionTooltip(badge);
    window.requestAnimationFrame(() => {
      if (tooltip && activeBadge === badge) {
        positionTooltip(badge);
        tooltip.classList.add('visible');
      }
    });
  };
  const hideFromEvent = (event: MouseEvent | PointerEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !tooltip) return;
    const badge = target.closest<HTMLElement>('.item-badge[data-item-id]');
    if (!badge || badge !== activeBadge) return;
    if (event.relatedTarget instanceof Node && badge.contains(event.relatedTarget)) return;
    hideTooltip();
  };
  const syncHoverTarget = (event: MouseEvent | PointerEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) {
      hideTooltip();
      return;
    }
    const badge = target.closest<HTMLElement>('.item-badge[data-item-id]');
    if (!badge || !panel.contains(badge)) {
      if (activeBadge) hideTooltip();
      return;
    }
    if (badge !== activeBadge || tooltip?.hidden) {
      showTooltip(event);
      return;
    }
    positionTooltip(badge);
  };

  panel.addEventListener('mouseover', showTooltip);
  panel.addEventListener('pointerover', showTooltip);
  panel.addEventListener('mousemove', syncHoverTarget);
  panel.addEventListener('pointermove', syncHoverTarget);
  panel.addEventListener('mouseout', hideFromEvent);
  panel.addEventListener('pointerout', hideFromEvent);
  panel.addEventListener('mouseleave', hideTooltip);
  window.addEventListener('blur', hideTooltip);
  window.addEventListener('scroll', hideTooltip, { passive: true });
  panel.addEventListener('wheel', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const grid = target.closest<HTMLElement>('.relic-vault-grid-large');
    if (!grid) return;
    grid.scrollTop += event.deltaY;
    event.preventDefault();
  }, { passive: false });
  panel.addEventListener('click', handleRelicPanelClick);
}

const panelItemCatalog = new Map<string, string>();
let latestHudState: GameState | undefined;
let selectedRelicSlot = 0;
let relicVaultOpen = false;

function handleRelicPanelClick(event: MouseEvent): void {
  const state = latestHudState;
  const target = event.target;
  if (!state || !(target instanceof Element)) return;
  if (target.closest('[data-tutorial-continue]')) {
    acknowledgeTutorialCard(state);
    return;
  }
  if (target.closest('[data-close-relic-vault]')) {
    relicVaultOpen = false;
    return;
  }
  const slot = target.closest<HTMLElement>('[data-relic-slot]');
  if (slot?.dataset.relicSlot !== undefined) {
    if (!canUseRelicVault(state)) {
      appendLog(state, 'The relic vault only unlocks in the safe room.', 'warning');
      return;
    }
    selectedRelicSlot = Number(slot.dataset.relicSlot) || 0;
    relicVaultOpen = true;
    if (state.tutorialDive?.active) {
      state.tutorialDive.vaultOpened = true;
    }
    return;
  }
  const button = target.closest<HTMLButtonElement>('[data-vault-relic]');
  if (!button || button.disabled || !relicVaultOpen) return;
  const relicId = button.dataset.vaultRelic;
  const definition = relicDefinitions.find((relic) => relic.id === relicId);
  if (!definition) return;
  const vault = ensureRelicVault(state);
  const stored = vault[definition.id];
  const obtained = Boolean(stored || state.codex.relics.includes(definition.id) || state.relics.some((relic) => relic.definition.id === definition.id));
  if (!obtained) return;
  const alreadyEquipped = state.relics.findIndex((relic) => relic.definition.id === definition.id);
  if (alreadyEquipped >= 0) {
    selectedRelicSlot = alreadyEquipped;
    appendLog(state, `${definition.name} is already fitted in relic slot ${alreadyEquipped + 1}.`, 'info', definition.rarity);
    return;
  }
  ensureRelicVault(state);
  const relic = {
    definition,
    level: stored?.level ?? 1,
    xp: stored?.xp ?? 0,
  };
  if (state.relics.length < 5) {
    state.relics.push(relic);
    selectedRelicSlot = state.relics.length - 1;
    appendLog(state, `${definition.name} equipped from the relic vault.`, 'reward', definition.rarity);
    return;
  }
  const index = Math.max(0, Math.min(state.relics.length - 1, selectedRelicSlot));
  const replaced = state.relics[index];
  vault[replaced.definition.id] = { level: replaced.level, xp: replaced.xp };
  state.relics.splice(index, 1, relic);
  selectedRelicSlot = index;
  appendLog(state, `${definition.name} replaces ${replaced.definition.name} from the relic vault.`, 'reward', definition.rarity);
}

function canUseRelicVault(state: GameState): boolean {
  const room = currentRoom(state);
  return (room.type === 'start' || Boolean(room.tutorialSafeRoom)) && room.current && !state.corridor && state.enemies.length === 0 && !state.runOver;
}

window.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && latestHudState?.tutorialDive?.card && !relicVaultOpen) {
    acknowledgeTutorialCard(latestHudState);
    event.preventDefault();
    return;
  }
  if (event.key === 'Escape' && relicVaultOpen) {
    relicVaultOpen = false;
  }
});

function acknowledgeTutorialCard(state: GameState): void {
  const card = state.tutorialDive?.card;
  if (!card || !state.tutorialDive) return;
  if (!state.tutorialDive.acknowledged.includes(card.id)) {
    state.tutorialDive.acknowledged.push(card.id);
  }
  state.tutorialDive.card = undefined;
}

function updateTooltipCatalog(_textbox: HTMLElement, state: GameState): void {
  panelItemCatalog.clear();
  const vault = ensureRelicVault(state);
  const obtained = new Set([
    ...state.codex.relics,
    ...Object.keys(vault),
    ...state.relics.map((relic) => relic.definition.id),
  ]);
  for (const definition of relicDefinitions) {
    const equipped = state.relics.find((relic) => relic.definition.id === definition.id);
    const stored = vault[definition.id];
    const unlocked = Boolean(equipped || stored || obtained.has(definition.id));
    const level = equipped?.level ?? stored?.level ?? 1;
    const xp = equipped?.xp ?? stored?.xp ?? 0;
    panelItemCatalog.set(definition.id, [
      `<strong>${escapeHtml(definition.name)}</strong>`,
      `<span>${escapeHtml(definition.rarity.toUpperCase())} relic</span>`,
      `<p class="${unlocked ? '' : 'locked-copy'}">${escapeHtml(unlocked ? relicOverview(definition.id, definition.effect, definition.buildIdentity) : 'Locked. Discover this relic to reveal its full function in the relic vault.')}</p>`,
      unlocked ? `<small>${equipped ? 'Equipped' : 'Obtained'} | Level ${level}${level < 5 ? ` | XP ${xp}/${level * 60}` : ''}</small>` : '<small class="locked-copy">Not obtained</small>',
      unlocked && definition.levelScaling?.[Math.max(0, Math.min(level - 1, definition.levelScaling.length - 1))]
        ? `<p>${escapeHtml(definition.levelScaling[Math.max(0, Math.min(level - 1, definition.levelScaling.length - 1))])}</p>`
        : '',
      unlocked && definition.levelScaling?.[definition.levelScaling.length - 1]
        ? `<small>Awakened: ${escapeHtml(definition.levelScaling[definition.levelScaling.length - 1])}</small>`
        : '',
      unlocked ? `<small>Source: ${escapeHtml(definition.sources?.[0] ?? definition.buildIdentity)}</small>` : `<small class="locked-copy">Source hidden</small>`,
      unlocked && definition.transformation ? `<small>Visual: ${escapeHtml(definition.transformation)}</small>` : '',
    ].filter(Boolean).join(''));
  }
  for (const relic of state.relics) {
    panelItemCatalog.set(relic.definition.id, panelItemCatalog.get(relic.definition.id) ?? '');
  }
  for (const powerUp of state.activePowerUps) {
    panelItemCatalog.set(powerUp.definition.id, [
      `<strong>${escapeHtml(powerUp.definition.name)}</strong>`,
      '<span>COMMON powerup</span>',
      `<p>${escapeHtml(powerUp.definition.effect)}</p>`,
      `<small>Active: ${Math.ceil(powerUp.remaining)}s remaining</small>`,
      powerUp.definition.tradeoff ? `<p>${escapeHtml(powerUp.definition.tradeoff)}</p>` : '',
      `<small>Source: ${escapeHtml(powerUp.definition.balance ?? 'Combat drop')}</small>`,
    ].join(''));
  }
}

function powerUpSymbol(symbol: string, name: string): string {
  const words = symbol.split(/\s+/).filter((word) => word.length > 3);
  const symbolCode = words.map((word) => word[0]?.toUpperCase() ?? '').join('').slice(0, 2);
  if (symbolCode.length > 0) return symbolCode;
  return name.split(/\s+/).map((word) => word[0]?.toUpperCase() ?? '').join('').slice(0, 2);
}

function relicOverview(id: string, effect: string, buildIdentity: string): string {
  const role = buildIdentity.replace(/\s+/g, ' ').trim();
  if (/hydrofoil|rudder|sailcloth|keel|fin|gyre|kicker|trim|wake|ballast|vector|crown/.test(id)) {
    return `${effect} Best for a ${role} route where movement, dodges, current control, and clean positioning decide fights.`;
  }
  if (/lens|lantern|compass|retina|resonance|organ|signal|cartographer|thread|brain|eye|choir/.test(id)) {
    return `${effect} Best for a ${role} route where sonar timing, hidden-room discovery, and enemy read windows matter.`;
  }
  if (/plate|armor|brace|shell|spine|jaw|scale|anchor|hooks|husk/.test(id)) {
    return `${effect} Best for a ${role} route that survives collisions, terrain pressure, and close-range mistakes.`;
  }
  if (/furnace|forge|reactor|teeth|core|heart|engine|pulse|cyclops|ember|worldburn/.test(id)) {
    return `${effect} Best for a ${role} route that turns risky firing windows, heat, or pressure into stronger offense.`;
  }
  if (/kelp|vine|widow|root|bloom|spore|parasymbiotic|hydra|sac/.test(id)) {
    return `${effect} Best for a ${role} route that controls space, slows enemies, and wins by shaping the room.`;
  }
  return `${effect} Best for a ${role} route.`;
}

function alignTextBoxToGameWindow(textbox: HTMLElement): void {
  const gameRoot = document.querySelector<HTMLElement>('.game-root');
  const rect = gameRoot?.getBoundingClientRect();
  if (!rect) {
    return;
  }
  textbox.style.left = `${Math.round(rect.left)}px`;
}

function alignOverlayToGameWindow(overlay: HTMLElement): void {
  const gameRoot = document.querySelector<HTMLElement>('.game-root');
  const rect = gameRoot?.getBoundingClientRect();
  if (!rect) {
    return;
  }
  overlay.style.setProperty('--game-left', `${Math.round(rect.left + 26)}px`);
  overlay.style.setProperty('--game-top', `${Math.round(rect.top + 26)}px`);
  overlay.style.setProperty('--game-width', `${Math.round(rect.width)}px`);
  overlay.style.setProperty('--game-height', `${Math.round(rect.height)}px`);
}

function textboxSpeaker(state: GameState, tone: GameState['messageLog'][number]['tone']): string {
  if (state.activePuzzle && !state.activePuzzle.completed) return 'Puzzle Relay';
  if (tone === 'danger') return 'Pressure Alarm';
  if (tone === 'warning') return 'Sonar Warning';
  if (tone === 'reward') return 'Salvage Relay';
  if (state.biome.id === 'hollow-trench') return 'Hollow Signal';
  if (state.biome.id === 'blackwater-abyss') return 'Abyss Echo';
  return 'Abyss Log';
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char] ?? char);
}

function tutorialBrief(state: GameState): string {
  if (state.tutorialDive?.active) {
    return tutorialDiveBrief(state);
  }
  if (state.corridor) {
    return `
      <p class="intel-name">Follow the open tunnel.</p>
      <p class="microcopy">Keep steering through the corridor until the next chamber resolves.</p>
    `;
  }
  if (state.enemies.length > 0) {
    return `
      <p class="intel-name">Clear hostiles to unlock exits.</p>
      <p class="microcopy">Move with WASD, dodge with Space, aim and fire with mouse. Q reveals hidden threats.</p>
    `;
  }
  if (state.activePuzzle) {
    return `
      <p class="intel-name">${escapeHtml(state.activePuzzle.name)}</p>
      <p class="microcopy">${escapeHtml(state.activePuzzle.hint)}</p>
    `;
  }
  if (state.portalOpen) {
    return `
      <p class="intel-name">Descent well active.</p>
      <p class="microcopy">Reach the sounding well and press E to dive to the next floor start.</p>
    `;
  }
  if (currentRoom(state).cleared) {
    return `
      <p class="intel-name">Room secure.</p>
      <p class="microcopy">Drive into an open tunnel mouth to enter the connected corridor.</p>
    `;
  }
  if (state.tutorialPhase <= 2) {
    return `
      <p class="intel-name">Get moving, then dodge.</p>
      <p class="microcopy">WASD adds thrust. Space dodges in your facing direction. Your sub drifts, so steer early.</p>
    `;
  }
  return `
    <p class="intel-name">Survive the floor.</p>
    <p class="microcopy">Protect oxygen and hull, collect rewards, then find the far descent signal.</p>
  `;
}

function tutorialDiveBrief(state: GameState): string {
  const room = currentRoom(state);
  const step = state.tutorialDive?.step ?? 0;
  if (state.corridor) {
    return `
      <p class="intel-name">Follow the tutorial current.</p>
      <p class="microcopy">Stay in the tunnel flow until the next chamber resolves.</p>
    `;
  }
  if (step <= 0) {
    return `
      <p class="intel-name">Movement and gauges.</p>
      <p class="microcopy">WASD or arrows thrust. Hull is health, Oxygen drains over time, Pressure punishes stress, and Energy is stamina for sonar and dodges.</p>
    `;
  }
  if (room.id === 'room-1' && state.enemies.length > 0) {
    return `
      <p class="intel-name">Combat contact.</p>
      <p class="microcopy">Aim with the mouse, fire with the mouse button, and press Space to dodge in your facing direction.</p>
    `;
  }
  if (room.id === 'room-1') {
    return `
      <p class="intel-name">Find the hidden current.</p>
      <p class="microcopy">Press Q to sonar ping. Hidden rooms appear only when revealed, and connected rooms stay unknown until the hidden room is cleared.</p>
    `;
  }
  if (room.id === 'room-2') {
    return `
      <p class="intel-name">Hidden relic room.</p>
      <p class="microcopy">Defeat the scripted relic enemy. It drops Tideglass Lens, your first relic.</p>
    `;
  }
  if (room.id === 'room-3' && !state.tutorialDive?.vaultOpened) {
    return `
      <p class="intel-name">Relic vault safe room.</p>
      <p class="microcopy">Click a relic slot to open the vault. Relics are stored there, can be fitted from safe rooms, and level through XP or duplicate drops.</p>
    `;
  }
  if (room.id === 'room-3') {
    return `
      <p class="intel-name">Vault checked.</p>
      <p class="microcopy">Drive onward. The next rooms teach hazards, route lies, boss arenas, and run resources.</p>
    `;
  }
  if (room.id === 'room-4') {
    return `
      <p class="intel-name">Hazard chamber.</p>
      <p class="microcopy">Hazards pulse, pull, blind sonar, drain energy, or damage hull. Wait for gaps before crossing.</p>
    `;
  }
  if (room.id === 'room-5') {
    return `
      <p class="intel-name">Non-combat rooms.</p>
      <p class="microcopy">Oxygen, treasure, merchant, event, and elite rooms change the run without using puzzle or shrine rules.</p>
    `;
  }
  if (room.id === 'room-6') {
    return `
      <p class="intel-name">False route.</p>
      <p class="microcopy">The minimap can lie in corrupted water. Clear the guard and watch corruption.</p>
    `;
  }
  if (room.id === 'room-7') {
    return `
      <p class="intel-name">Boss field lesson.</p>
      <p class="microcopy">Defeat the training echo while respecting arena hazards and field effects.</p>
    `;
  }
  if (room.id === 'room-8') {
    return `
      <p class="intel-name">Choose your first biome.</p>
      <p class="microcopy">Upper current: Kelp Graveyards. Middle: Sunlit Shallows. Lower: Thermal Scar. Each starts at tier 1 floor 1.</p>
    `;
  }
  return `
    <p class="intel-name">Tutorial Dive.</p>
    <p class="microcopy">Follow the highlighted current and complete the current lesson.</p>
  `;
}

function renderTutorialCard(element: HTMLElement, state: GameState): void {
  const card = state.tutorialDive?.active ? state.tutorialDive.card : undefined;
  if (!card) {
    element.classList.remove('visible');
    element.innerHTML = '';
    return;
  }
  const html = `
    <section class="tutorial-card abyss-textbox ${escapeHtml(card.visual)}" role="dialog" aria-modal="true" aria-label="${escapeHtml(card.title)}">
      <div class="textbox-tail"></div>
      <div class="textbox-chrome">
        <div class="tutorial-card-visual ${escapeHtml(card.visual)}">${tutorialCardVisual(card.visual)}</div>
        <div class="tutorial-card-copy">
          <div class="textbox-heading">
            <span>Tutorial Dive</span>
            <strong>${escapeHtml(card.id.toUpperCase())}</strong>
          </div>
          <h2>${escapeHtml(card.title)}</h2>
          <p>${escapeHtml(card.body)}</p>
          <button type="button" class="tutorial-continue" data-tutorial-continue>Continue</button>
        </div>
      </div>
    </section>
  `;
  if (element.dataset.renderedHtml !== html) {
    element.innerHTML = html;
    element.dataset.renderedHtml = html;
  }
  element.classList.add('visible');
}

function tutorialCardVisual(visual: NonNullable<NonNullable<GameState['tutorialDive']>['card']>['visual']): string {
  if (visual === 'gauges') {
    return `
      <span class="mini-gauge hull"></span>
      <span class="mini-gauge oxygen"></span>
      <span class="mini-gauge pressure"></span>
      <span class="mini-gauge energy"></span>
    `;
  }
  if (visual === 'map') {
    return `
      <span class="mini-map-cell current"></span>
      <span class="mini-map-cell clear"></span>
      <span class="mini-map-cell hidden"></span>
      <span class="mini-map-cell boss"></span>
    `;
  }
  if (visual === 'relic' || visual === 'vault') {
    return `
      <span class="relic-mark item-badge ${relicGlyphClass('tideglass-lens')}">${relicSymbol('lens')}</span>
      <span class="rarity-stack"><i></i><i></i><i></i><i></i></span>
    `;
  }
  if (visual === 'hazard') {
    return `<span class="hazard-pulse"></span><span class="hazard-beam"></span>`;
  }
  if (visual === 'boss') {
    return `<span class="boss-core"></span><span class="boss-ring"></span>`;
  }
  if (visual === 'resources') {
    return `<span class="resource scrap">S</span><span class="resource codex">C</span><span class="resource sample">A</span>`;
  }
  if (visual === 'corruption') {
    return `<span class="corrupt-route"></span><span class="corrupt-eye"></span>`;
  }
  if (visual === 'rooms') {
    return `<span class="room-icon oxygen"></span><span class="room-icon treasure"></span><span class="room-icon merchant"></span><span class="room-icon elite"></span>`;
  }
  return `<span class="combat-dot"></span><span class="noise-wave"></span>`;
}
