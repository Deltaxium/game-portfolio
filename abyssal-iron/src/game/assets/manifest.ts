import { bosses, enemies } from '../config/designData';
import { enemySpriteSpec } from '../phaser/view/sprites/enemySpriteCatalog';

export type AssetManifest = {
  images: Record<string, string>;
  spriteSheets: Record<string, { path: string; frameWidth: number; frameHeight: number }>;
  audio: Record<string, string>;
  data: Record<string, string>;
};

const enemySpriteUrls = import.meta.glob<string>('./sprites/enemies/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
});

const bossSpriteUrls = import.meta.glob<string>('./sprites/bosses/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
});

const backgroundUrls = import.meta.glob<string>('./backgrounds/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
});

const enemyDefinitionsById = new Map(enemies.map((enemy) => [enemy.id, enemy]));

const enemySpriteEntries: Array<[string, { path: string; frameWidth: number; frameHeight: number }]> = [];

for (const [path, url] of Object.entries(enemySpriteUrls)) {
  const id = path.split('/').pop()?.replace('.png', '') ?? '';
  const definition = enemyDefinitionsById.get(id);
  if (!definition) continue;
  const spec = enemySpriteSpec(definition);
  enemySpriteEntries.push([`enemy:${id}`, { path: url, frameWidth: spec.frameSize, frameHeight: spec.frameSize }]);
}

const enemySpriteSheets = Object.fromEntries(enemySpriteEntries);

const bossDefinitionsById = new Map(bosses.map((boss) => [boss.id, boss]));

const bossSpriteSheets = Object.fromEntries(
  Object.entries(bossSpriteUrls).flatMap(([path, url]) => {
    const id = path.split('/').pop()?.replace('.png', '') ?? '';
    return bossDefinitionsById.has(id) ? [[`boss:${id}`, { path: url, frameWidth: 96, frameHeight: 96 }]] : [];
  }),
);

const backgroundImages = Object.fromEntries(
  Object.entries(backgroundUrls).map(([path, url]) => {
    const id = path.split('/').pop()?.replace('.png', '') ?? 'unknown';
    return [`background:${id}`, url];
  }),
);

export const assetManifest: AssetManifest = {
  images: backgroundImages,
  spriteSheets: { ...enemySpriteSheets, ...bossSpriteSheets },
  audio: {},
  data: {},
};
