# Abyssal Iron Game Layout

This mirrors the flatter Dustfall Trails structure.

- `assets/`: asset manifests and future shipped media.
- `config/`: authored game data such as biomes, enemies, bosses, relics, and power-ups.
- `input/`: player action names and keyboard bindings.
- `maps/`: room graph and biome map generation data.
- `scenes/`: Phaser scene orchestration.
- `systems/`: simulation state, save data, RNG, and gameplay rules.
- `ui/`: DOM HUD/overlay rendering and Phaser view helpers.

Keep gameplay rules in `systems/`; scenes should translate input and draw the current state.
