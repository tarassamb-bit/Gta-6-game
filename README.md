<img src="assets/sun.svg" width="70" height="66" alt="">

# Costa Azul

Explore a coastal island on foot, in a car, or by helicopter. The most detailed area is the Palm Beach promenade. The start looks north along Ocean Drive, with Hotel Brisa on the left and Sol Pier on the right. Hold **D** from the starting spot to walk down the timber path to the water. Walkers may cross your path.

## Play locally

On this Mac, double-click [Play Costa Azul.command](Play%20Costa%20Azul.command) in Finder. It opens the running game or starts a local server for the last build. If the launcher starts the server, keep its Terminal window open while playing. After making changes to the game, rebuild with `npm run build` or use development mode below.

Use a WebGL 2 browser with hardware acceleration. Install the project dependencies with Node.js 22.12 or newer, then start the game.

```sh
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173/) or the local address printed by Vite. All game assets, fonts, and shaders load from the same server. To run an optimized build, use `npm run build` and then `npm run preview -- --port 5173` with the port free.

## Controls

| Key or gesture | Action |
| --- | --- |
| W A S D | Move, drive, or pilot |
| Drag or click the game | Look around or lock the pointer |
| Scroll | Zoom |
| Escape | Release the pointer or close a menu |
| Shift / C | Sprint / walk slowly |
| Space | Jump on foot or use the handbrake in a car |
| E | Use the nearby car, speak with a local, or investigate a discovery |
| R | Call the car or repair and recover the vehicle you are driving |
| M | Set a waypoint or fast travel |
| T | Set time, weather, wind, or graphics quality |
| H | Pause and show controls |
| B / F | Toggle sound / hide the HUD |

To fly, choose **Pier Helipad** on the map and press **E**. Hold **Shift** to climb or **Space** to descend. **E** returns you to the pad.

For the night view, open **T**, turn off the day-night cycle, set the clock near 20:00, and choose **Rain**. Adaptive graphics adjust to the laptop. High keeps reflections and shading enabled. Battery saver reduces rendering resolution and skips the more expensive effects.

Across the road from the starting car, walk through the open doors at **Café Marea** and press **E** at the counter to talk to Dani. Look for Vuelta Records next door. The record shop and Hotel Brisa have window displays, and their doors stay closed.

Hard hits buckle the bodywork and can knock down ordinary streetlights. Glancing blows let the car slide along a barrier. Dents stay on each car when you get out. Press **R** while driving to repair and reposition it. Reloading the game restores the streetlights.

Choose **Sierra Vista** on the map for the mountain overlook. The timber ramp follows the road up to the level viewing deck.

Talk to locals for clues to the five island secrets. Discoveries are saved in browser storage for this local address.

## Verification

Run the simulation, placement, and camera tests with `npm test`. For the browser checks, install the matching Playwright browsers and build the game first.

```sh
npx playwright-core install chromium webkit
npm run build
WEBKIT=1 npm run test:browser
node tests/vehicle-browser.mjs
```

The extra vehicle check starts a temporary development server to inspect the animated ankle joints, lamp collision and vehicle repair. The main browser tests use the production build and start a temporary preview. Set `GAME_URL=http://localhost:5173` to exercise a running server. Omit `WEBKIT=1` for Chromium alone. The tests check movement, driving, controls, weather, graphics changes, travel, flight, and browser errors.

See the [asset credits](public/credits.txt) and [license notices](public/licenses/) for the models, animation, scanned materials, environment maps, software, and fonts.

### Sierra Vista jump and Pinar Alto

Use **M** to visit Sierra Vista. The striped ramp is beside the lookout. Press **J** nearby to line up a car, then hold **W** straight through the chevrons. Press **J** again in the landing area to retry. Visit **Pinar Alto** on the map for the village market and fountain.

Road markers, rail sections, small pines and street furniture give way at different impact speeds. Heavy structures still stop the vehicle. **R** recovers and repairs the car. Reloading the game restores broken scenery.
