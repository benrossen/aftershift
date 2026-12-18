# Aftershift

**[Play Aftershift](https://benrossen.github.io/aftershift/)**

Aftershift is a single-player 3D racing game for phones and desktop browsers. Start with a Corvette Stingray Z51 and $85,000 in game money. Race for prize money, build a custom car or sign a teammate for a five-round season.

GitHub Pages serves the game from the `docs/` folder on the `main` branch.

## Release an update

1. Start a branch from the latest `main`. Edit the game in `docs/` and run the tests below. For changes to versioned files, update the corresponding cache keys in `docs/index.html`.
2. Open a pull request into `main`. Include the local test results and how to try the change. Run the checks again if the code changes. GitHub requires a pull request. The maintainer verifies the tests locally before merging.
3. Merge the reviewed version to approve release. GitHub Pages publishes the contents of `docs/` on `main` automatically. Check the [deployment result](https://github.com/benrossen/aftershift/actions) and start a race on the [live site](https://benrossen.github.io/aftershift/).

To roll back, use **Revert** on the merged pull request, test the resulting change locally, then review and merge the revert. The same publishing process restores the previous game.

## Run locally

Serve the contents of `docs` from one origin. For a local session, run `python3 -m http.server 8000 --directory docs` from the project root and open [localhost](http://localhost:8000/). The game requires WebGL 2. Web Audio is optional. All assets ship with the game, so there’s no build step, account setup or need for third-party requests.

## Pick a race

On **Race**, swipe across the poster, tap the side arrows or use the left and right arrow keys to change courses. Tap the venue name or circuit map to compare distances, turn counts and personal bests. Daytona International Speedway offers both the Tri-Oval and the Sports Car Course. Silverstone, Brands Hatch and Suzuka use their Grand Prix layouts.

Tap the car name to change cars in the **Garage**. Choose the lap count and difficulty before starting. Longer races pay more. Easy pays 80% of the standard purse and Hard pays 150%.

- **Quick Race** takes you straight to the grid against seven rivals.
- **Series** awards individual points across all five layouts. Wins break ties.
- **Franchise** combines your points with your teammate’s. Open **Team** to choose a team name and color, then recruit racers. Each signing costs a one-time fee. You can switch your active teammate between rounds.

In Series and Franchise, the selected course opens the calendar. Once you start, the schedule, lap count and difficulty stay fixed for that competition. Tap the course name to check the calendar. Championship prizes come after the fifth race.

## Driving

Slipstream a rival on the straight and brake when the **Brake** prompt appears. Side markers warn when another car draws alongside. The circuit map tracks all eight drivers, and the tachometer shows your gear and engine speed against the current engine’s rev limit.

- Steer with the left and right touch controls, A and D or the left and right keys.
- Brake with the right brake pad, S, Space or the down key.
- Automatic throttle and steering assistance default to on. Turn them off in Settings or the pause menu. For manual throttle, use Gas, W or the up key.
- Tap the camera icon or press C to switch between chase and hood views. Tap pause or press Escape or P to pause.
- Choose mph or km/h in **Settings**. The 0–60 mph reference time always uses mph.

Low sunlight casts long shadows across the track. Haze changes as you turn toward the sun, and a reflection map captured at race start lights the bodywork. **Auto** adjusts resolution to frame rate and can turn off shadows on slower devices. **Low** uses sky-only reflections, reduces scenery detail and disables real-time shadows. **High** increases sky and shadow resolution.

## Garage and driver

The nine cars are the Mazda MX-5 Miata, BMW M3 E30, Subaru Impreza WRX STI, Ford Mustang GT, Toyota GR Supra 3.0, Chevrolet Corvette Stingray, Porsche 911 GT3 RS, Ferrari F40 and Lamborghini Aventador SVJ.

In **Garage**, drag to rotate the car or tap a camera button. Open **Garage → Specs** to check the exact trim, engine ratings, gearbox, final drive, dimensions and tire sizes. For a modified car, the sheet also shows current power, top speed and weight above the stock figures.

**Test drive** in Garage or Factory lets you try a car or unfinished build against seven rivals for one lap on any course. The result leaves your balance, lap records and championships unchanged.

Open Driver to set a name and suit number. Start with one of six outfits, then pick a helmet design, visor, gloves, suit and accent colors. Drag to rotate your character in Portrait, Full suit or In car. Save driver applies one profile across the garage and every racing mode. The number on each car stays independent.

## Factory

Choose **Modify** for a car you own or **New car** for a separate build.

- Style controls the car name, number, paint, finish, glass and livery.
- Lights lets you pick headlight and taillight colors, beam settings and underglow. Bright and Dim only affect the preview. Brake lights turn red on track.
- Wheels covers rims, wheel and caliper colors and tires.
- Engine offers swaps, induction, tune, intake, camshafts, rev limit, gearing and weight reduction. Dyno compares estimated full-throttle power with the original engine across the rev range.
- Exhaust changes the tailpipes, sound, weight and power. Adjust tone and overrun for the sound you want. In Engine or Exhaust, set the preview throttle and tap Rev stock or Rev build. The same synthesis drives the sound on track.
- Setup adjusts the spoiler, suspension, brakes and tires. Sprint, Circuit and Speed presets change several parts together. Stock restores factory performance.

Reset reverts the draft to the setup you started with. Review shows what you owe before you confirm. Purchased parts stay with the individual car, even if you switch back to stock.

## Simulation and references

Each car uses one US-market configuration. Stock figures combine manufacturer data and road tests. The E30 M3 acceleration time, F40 test data and Corvette curb weight come from nearby model years. The Aventador’s rear drop gear is approximate. See [SPECS.md](SPECS.md) for the sources, conversions and assumptions behind each car.

The stock power curves pass through the published torque and power peaks. The game estimates the rest of each curve and targets reference 0–60 mph times on a clear, level straight. Road speed, gearing and tire size drive both the tachometer and the synthesized engine sound. Every car shifts automatically, including those modeled on manual transmissions. Steering assistance, grip, braking, slipstreaming and rival pace are tuned for play. The game estimates upgrade performance and sets its own prices.

The 3D cars, track layouts and surrounding scenery are original approximations. Circuit references are in [tracks.js](docs/js/tracks.js). Aftershift has no affiliation with the venues or manufacturers.

## Saved progress

Tap your name and balance in the top bar or open **Settings → Switch player**. Choose **New player** to start with a Corvette and $85,000. Each player has separate money, cars, driver, team, championships, records and settings. Change your name or helmet in **Driver**. Save any edits before switching.

Profiles stay in this browser on this device and site. Anyone using the same browser can choose any profile. A fresh tab with existing saves asks who’s racing. Reloading keeps the selected player in that tab. Use different profiles when playing in two tabs. Opening the game at another address starts a separate save.

Aftershift imports the previous single-player save on the same site as one profile and keeps the original save as a backup. Old showroom cars map to the current nine, with the Vega GT becoming the Corvette. Builds on a current chassis keep their paint and purchased parts, and the game recalculates their performance from the installed parts. Earlier custom cars without a matching chassis retain their original performance.

Unsaved drafts last only during the current session and may be replaced by selecting a different base car. Reloading mid-race retains the pre-race standings. Private browsing and clearing site data may remove progress.

## Validation

With Node 22 or later, run the following command from the project root. It checks the syntax of the browser scripts and runs every test, including a check that the site loads assets under `/aftershift/`.

```sh
node scripts/check-release.mjs
```

The suite checks circuits, race physics, garage models, driver visibility and animation, lighting, tailpipes, engine tuning, audio synthesis, career progress and saved builds. The suite includes `tests/specs.mjs` to check the stock car data, power curves, gear changes and acceleration targets.

## Attribution

- Three.js r180 under MIT. See `docs/assets/three-LICENSE.txt`.
- Anton by the Anton Project Authors, IBM Plex Mono by IBM, and Barlow and Barlow Condensed (including `narrow.ttf`) by Jeremy Tribby. The SIL Open Font License files are included in [docs/assets](docs/assets/).
- [Hilly Terrain 01 (Pure Sky)](https://polyhaven.com/a/hilly_terrain_01_puresky) by Sergej Majboroda and Jarod Guest, Poly Haven, CC0.
- [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) by Greg Zaal and Jarod Guest, Poly Haven, CC0.
- The venue panoramas and stock C8 Corvette menu key art are original generated illustrations. For other cars and custom builds, the menu renders the equipped 3D model and reuses that image while you browse courses. The game generates the car models, buildings, roadside scenery, road surfaces and engine sounds procedurally.

