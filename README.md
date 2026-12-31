# Starfall · Isles of Aster

An original single-player action RPG for browsers with WebGL 2. The short adventure takes place on one island. The floating citadel and distant islands are scenery.

## Play

Open the bundled HTML file in your browser. Everything is embedded. Use the gold marker to find the first shrine. Defeat its guardians and approach the crystal to awaken it. Repeat at the other two shrines and defeat the Crown Warden.

Switch heroes and use different elements within six seconds to double the damage of the second elemental hit. Aria uses fire, Kael freezes enemies and Lumi heals the party. Dodge when the ground turns red. Collect cyan crystals and use the bag to upgrade damage.

| Action | Keyboard or mouse |
| --- | --- |
| Walk, look, zoom | WASD, drag or arrow keys, mouse wheel |
| Attack | Click or hold J |
| Elemental skill, burst | E, Q |
| Aria, Kael, Lumi | 1, 2, 3 |
| Jump, toggle glider in air | Space |
| Dodge | Shift |
| Interact, drink tonic | F, R |
| Map, bag, journal | M, B, T |
| Controls, settings | H, Esc |

On touchscreens, use the left joystick, drag the view and tap the portraits or action icons. Graphics settings include a performance mode. Progress at completed shrines, inventory and upgrades are stored in local browser storage when available. Different browsers and origins have separate saves.

## Develop

Use Node.js 22 or newer and Python 3. Run `npm ci`, `npm run build`, then `npm start`. The server serves the single self-contained file in `dist/` on port 3000. Rebuild after changes.

Run `npm test` with Chromium installed. Set the CHROMIUM environment variable if the executable is outside /usr/bin/chromium. The browser tests use a fixed simulation clock and skip drawing to verify the quest and controls independently of frame rate.

- `world.js` builds the terrain, scenery and lighting.
- `hero.js` creates and animates the heroes.
- `shapes.js` contains mesh builders and static geometry batching.
- `hud.js` and `style.css` define the overlay, icons and map.
- `game.js` runs the simulation, combat, quest, controls and saves.

Three.js is MIT licensed. Alegreya and Nunito Sans are distributed under the SIL Open Font License. The bundled game embeds license notices. The character portrait sheet and sky were generated for this game.
