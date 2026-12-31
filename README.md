# Starfall · Isles of Aster

An original, single-player 3D action RPG for WebGL 2 browsers. Awaken three shrines on Aster, then step through the portal at Sunwatch to challenge the Sunkeeper in the floating citadel.

![Aria and Sol looking toward the floating citadel from Dawn Meadow](docs/aster.jpg)

## Run the game

Install Node.js 22 or newer and Python 3. From the project folder, run

```sh
npm ci
npm start
```

Open [localhost:3000](http://localhost:3000). For offline play, run `npm run build` and open **dist/index.html**. The build embeds the game, music, images, fonts and license notices in one file. The root index.html is the build template.

## Your first expedition

- Follow the gold diamond to Windrise. Defeat the guardians, approach the shrine and press **F** to awaken it. The travel map unlocks a new destination at every shrine.
- Hit a marked enemy with a different element within six seconds to double the second elemental hit. Aria deals bonus fire damage. Kael freezes enemies. Lumi heals the party and pulls in nearby guardians.
- Red circles show incoming strikes. Dash just before impact to refill stamina and refresh the active skill. The Sunkeeper gains faster attacks and calls down multiple falling stars at half health.
- Look for five treasure chests and 17 sky crystals. Use crystals to improve party damage or brew tonics. Interact with a turquoise wind current to launch into a glide.
- After victory, use the portal again for a harder rematch. You can also return to the island to finish collecting treasure.

| Action | Keyboard or mouse |
| --- | --- |
| Move, look, zoom | WASD, drag or arrow keys, mouse wheel |
| Attack | Click or hold J |
| Elemental skill, burst | E, Q |
| Aria, Kael, Lumi | 1, 2, 3 |
| Jump, toggle glider in air | Space |
| Dodge | Shift |
| Focus enemy or face objective | C |
| Interact, drink tonic | F, R |
| Map and fast travel, bag, journal | M, B, T |
| Controls, settings | H, Esc |

On touchscreens use the left joystick, drag the view, and tap portraits and action icons. The settings menu includes music, effects, time of day, the companion, camera shake and performance mode. Music begins on interaction.

Awakened shrines, treasure, inventory, upgrades, settings and the Sun Court victory save in local browser storage when available. Reloading restores the party at the last shrine. Combat resets. Different browsers and website origins have separate saves.

## Development

Run `npm test` with Chromium installed. Set the CHROMIUM environment variable if the executable is outside /usr/bin/chromium. The browser tests exercise the simulation on a fixed clock with rendering skipped. They cover movement, combat, inventory, the three shrines, the Sunkeeper and rematch, travel, recovery and persistence.

- `world.js` and `atmosphere.js` build the terrain, scenery, lighting, sky and companion.
- `aster.js` contains the Sun Court, Sunkeeper model, treasure and wind currents.
- `hero.js` animates the party. `combat.js` renders elemental effects and enemy attack zones.
- `shapes.js` contains shared mesh builders, batching and spatial culling.
- `hud.js` and `style.css` define the overlay, icons and map.
- `game.js` runs the simulation, encounters, controls and saves.

Three.js is MIT licensed. Alegreya and Nunito Sans use the SIL Open Font License. The sky, portraits and instrumental soundtrack were generated for Starfall.
