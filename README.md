# Starfall · Isles of Aster

An original, single-player 3D action RPG for WebGL 2 browsers. Awaken the shrines of Aster and challenge the Sunkeeper in the floating citadel, or sail to Koyo to break the curse on a lake dragon. You can start either quest from a new save.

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

## The Bells of Koyo

![The cherry trees and lanterns of Lantern Quay](docs/koyo.jpg)

Press **V** or tap **Koyo** beside the minimap. Travel to Lantern Quay and speak to Rin under the gate. Her lightning attacks reach distant enemies. Once recruited, you can switch to her on either island.

1. Follow the gold marker to each bell. Fight the fox, then press **F** beside the bell to switch to the matching hero and cast their skill. You can also cast it yourself. Each bell heals the party and unlocks a fast travel point.
2. Cross the northern bridge into Mirror Lake. Jump just before the blue wave reaches you. Save a dash for the falling stars during high tide.
3. Free Nami to unlock **Tidewings** for the whole party. The new glider travels about 29% faster. Visit the lake again for a harder rematch.

![Rin facing Nami at Mirror Lake](docs/nami.jpg)

## Controls and combat

Keep less than 2.6 seconds between successful attacks to maintain a streak. Every fifth hit shortens the party’s elemental skill cooldowns by one second. A number beside a teammate’s portrait shows the seconds left until their skill is ready.

| Action | Keyboard or mouse |
| --- | --- |
| Move, look, zoom | WASD, drag or arrow keys, mouse wheel |
| Attack | Click or hold J |
| Elemental skill, burst | E, Q |
| Aria, Kael, Lumi, Rin | 1, 2, 3, 4 |
| Travel between islands | V |
| Jump, toggle glider in air | Space |
| Dodge | Shift |
| Focus enemy or face objective | C |
| Interact, drink tonic | F, R |
| Map and fast travel, bag, journal | M, B, T |
| Controls, settings | H, Esc |

On touchscreens use the left joystick, drag the view, pinch to zoom, and tap portraits and action icons. The settings menu includes music, effects, time of day, the companion, camera shake and performance mode. Music begins on interaction.

Both quest lines, companions, treasure, inventory, upgrades and settings save in local browser storage when available. Reloading restores the party at Dawn Meadow or the last awakened shrine in Aster, or at Lantern Quay in Koyo. Combat resets. Different browsers and website origins have separate saves.

## Development

Run `npm test` with Chromium installed. Set the CHROMIUM environment variable if the executable is outside /usr/bin/chromium. The browser tests exercise the simulation on a fixed clock with rendering skipped. They cover movement, combat, inventory, the three shrines, both boss fights, the bells, travel, touch zoom, Tidewings, recovery and loading pre-Koyo saves.

- `world.js` and `atmosphere.js` build the terrain, scenery, lighting, sky and companion.
- `aster.js` contains the Sun Court, Sunkeeper model, treasure and wind currents.
- `koyo.js` builds the village and bridges. `storm.js` animates the dragon, wave, fox masks and lightning.
- `hero.js` animates the party. `combat.js` renders elemental effects and enemy attack zones.
- `shapes.js` contains shared mesh builders, batching and spatial culling.
- `hud.js` and `style.css` define the overlay, icons and map.
- `game.js` runs the simulation, encounters, controls and saves.

Three.js is MIT licensed. Alegreya and Nunito Sans use the SIL Open Font License. The sky, portraits and instrumental soundtrack were generated for Starfall.
