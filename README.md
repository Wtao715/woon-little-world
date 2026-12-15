# Woon's Little World

An interactive portfolio for **Woon Wen Tao**: a small floating island, built as a 3D miniature diorama. Visitors turn it, zoom in, and click buildings to open each section. A little cartoon character who stands in for Woon lives on the island: it goes about its day on its own, and visitors can click the ground to send it walking.

Built with React + TypeScript + Vite and plain CSS. The 3D island uses [three.js](https://threejs.org/) through [React Three Fiber](https://r3f.docs.pmnd.rs/) and a few [Drei](https://drei.docs.pmnd.rs/) helpers. Everything is drawn in code: there are no 3D model or texture files to download. Devices that cannot show 3D get the original hand-drawn 2D island instead. There is no backend and no animation, router or state library.

```bash
npm install
npm run dev       # local dev server
npm run build     # type-check + production build → dist/
npm run preview   # serve the production build
```

## The places

| Place | Content |
|---|---|
| My Home | Introduction, education, achievements |
| Dev Studio | Eternity Recruitment internship + Recruitment Management System |
| Security Lab | VeriqURL (FYP), URL anatomy explorer, ISC2 CC |
| BookNest | Mini Online Bookstore team project + interactive order journey |
| Automation Office | Excel / business automation (placeholder: details pending) |
| Skill Garden | Skills by category, each linked to the projects that use it |
| Mailbox | Email, phone, GitHub, LinkedIn, resume |

Every place has its own URL (`#/booknest`, `#/skill-garden?skill=react`, …), so deep links, refresh and the browser Back button work.

## Editing content

All text lives in `src/data/`:

- `profile.ts`: summary, education, achievements, contact details. `background` is a placeholder (`pending: true`).
- `projects.ts`: project cards. `excelAutomation` holds the Automation Office case study (problem, workflow steps, result).
- `architecture.ts`: the Architecture Explorer for the Recruitment Management System (Dev Studio): layers, backend modules, connections, request and auth flows, and the stack. Every line must trace to the resume or a confirmed fact; the file header lists what is deliberately left out.
- `skills.ts`: skill beds; `usedIn` links each skill to project ids.
- `locations.ts`: place names, taglines and accent colours (and positions on the 2D map).
- `dayNight.ts`: the day & night schedule (when Dawn, Morning, Daytime, Golden Hour and Night start, in Malaysia time), the look of the island at moments through the day, and the shooting-star timing. See [Day & night](#day--night).

Placeholders (currently only the Home background) render with a dashed **"Details pending"** tag. Remove the flag or replace the text when the content is ready.

## How the 3D island works

`src/App.tsx` decides which island to show. The panel, menu, routes and content are shared by both, and the island is the only part that changes.

- **3D (default):** `src/world3d/World3D.tsx` is loaded as a separate download *after* the page appears, while a "Building the island…" message shows.
- **2D:** `src/world/` is used instead when the browser has no usable WebGL, when the 3D view crashes or loses its graphics context, or when the URL has `?view=2d` (handy for comparing).

Inside `src/world3d/`:

| File | What it does |
|---|---|
| `layout.ts` | **Where each place stands**: its angle round the island, distance from the centre, pad size, clickable box, label height, and the camera view used when it opens. |
| `terrain.ts` | The island's shape. `heightAt(x, z)` gives the ground height anywhere, so buildings and trees sit exactly on the grass. Also the lake, river, waterfall and lighthouse positions. |
| `Island.tsx`, `Water.tsx`, `paths.ts` | Grass top and rocky underside, water (a small custom shader), and the path loop. |
| `buildings/*.tsx` | One file per building, built from simple shapes. |
| `parts.ts`, `materials.ts` | Shape helpers (`box`, `block`, `cyl`, `extrude`, `lathe`…) and the shared colour palette. |
| `Nature.tsx`, `Landmarks.tsx`, `Ambient3D.tsx` | Trees, shrubs, rocks and lamps; lighthouse, bridge and benches; clouds, floating rocks and birds. |
| `scenery.ts` | Where the trees, shrubs, rocks, flowers, lamps and benches stand. Shared by the drawing and by the character, so what it walks round always matches the screen. |
| `Character.tsx`, `avatar/` | The little character and its code-built figure (see [The little character](#the-little-character)). |
| `Lighting.tsx` | Sky light, the sun (or moon) and its soft shadows, reflections and fog, following the time of day. |
| `SkyBackdrop.tsx`, `ShootingStars.tsx` | The painted sky behind the island: sun, moon, stars and the occasional shooting star at night. |
| `CameraRig.tsx` | Turning, zoom limits, flying to a place and keeping it clear of the panel. |
| `PlaceAnchor.tsx`, `Labels.tsx`, `ControlsHud.tsx` | Click/hover on buildings, the floating name buttons, and the on-screen view controls. |

### Common changes

- **Move a building or change how it is framed when opened:** edit its entry in `layout.ts`. `angle` and `r` place it; `view.dist`, `view.lookY` and `view.polar` set the camera when it opens. The dev server updates the page as you save.
- **Change a building's look:** edit its file in `buildings/`. Each part names a material from `materials.ts`, then a size and position. Parts that share a material are merged into one piece, so adding detail stays cheap.
- **Change colours:** `materials.ts` for buildings, the `C` palette at the top of `Island.tsx` for grass and cliffs, and `leafTones` in `scenery.ts` for trees.
- **More or fewer trees:** the counts in `scatter()` in `scenery.ts`. Placement is seeded, so the island looks the same on every visit. The character walks round whatever is there, with no extra work.
- **Change the time-of-day look or schedule:** `src/data/dayNight.ts` (see below).

## Day & night

The island follows the time in Malaysia (`Asia/Kuala_Lumpur`, UTC+8), whatever the visitor's own time zone. The time comes from the browser's clock and time-zone data: no location, no network request, no API key.

- `src/data/dayNight.ts` holds the five periods and about ten keyframes (sky, light, water, windows, sun, moon and stars). The look is blended continuously between keyframes, so it changes gradually rather than switching. The 08:30 keyframe is the island's original look.
- `src/env/` turns the time into that look (`interpolate.ts`), keeps the clock (`store.ts`: a timer aligned to each minute, paused in a hidden tab) and publishes the sky colours to CSS (`applyCss.ts`). The 3D scene reads the values in its animation loops, so a change never re-renders it.
- The **time control** in the top bar shows the Malaysia time and period. Its menu previews any period for a while (**Return to Auto** goes back); a preview is not saved, so a reload always follows the real time.
- The sky is painted behind the transparent 3D canvas (the camera always looks down, so a real 3D sky would never show). The island is drawn in front of it, so the sun, moon, stars and shooting stars can never cover a building or a label. Shooting stars appear only at Night, every 25 to 50 seconds at random, and never with reduced motion.
- The 2D map follows the same time with its sea colour and a light tint.

In development only, `?myt=21:00` in the address pins the Malaysia time, and `window.__wlwEnv` offers test hooks (`setPreview('night')`, `shootingStar()`…). Both are removed from production builds.

## The little character

A small cartoon figure who stands in for Woon: fluffy middle-part hair (black at the roots, smoky silver-grey through the lengths), round glasses, a white jacket with a dark collar, dark loose trousers and white sneakers. It is drawn in code like the rest of the island.

- **On its own,** it goes about its day all over the island. It sits on benches and porch steps, works on a laptop by the Dev Studio and the Automation Office, looks up into trees, watches the lake, the garden beds and the views from the edge, lies on the grass, stretches, and waves at front doors. Each next step is a weighted random choice that favours a pleasant walk and places it has not been to lately, so there is no fixed route.
- **It follows the time of day,** including a previewed period. At dawn it stretches outside home and takes a first walk; in the daytime it works and drops by the doors; at golden hour it prefers benches, the lake and the views; at night it stays near home, sits on the porch step and watches the stars. These are tendencies, not a timetable.
- **The visitor always comes first.** Click or tap the ground and it walks there at once, standing up first if it is sitting. A ring marks the spot, and a click on the water sends it to the nearest point on the shore. Opening a place, by any route, sends it to that front door. With a place open, a click on the ground only closes it, as before. After being sent somewhere it waits 12 to 20 seconds, then carries on by itself.
- **It never walks through things.** It goes round buildings, trees, lamps, rocks, benches and water, keeps away from the edge, and crosses the river by the footbridge. It prefers the footpath but cuts across the grass when that is much shorter.
- **The camera is never moved by the character**: it stays entirely the visitor's. The character never blocks a click on a building, and it is decorative only: the 3D canvas is hidden from screen readers, and keyboard users open places as before.
- **With reduced motion** it does not wander and stands still; when sent somewhere, it appears there at once, as camera moves do.
- The 2D island has no character. Buildings have no interiors yet.

| File | What it does |
|---|---|
| `src/character/footprints.ts` | What the character must walk round, measured from the code that draws each building and from `scenery.ts`. |
| `src/character/nav.ts` | The walk grid (cells of 0.15 units) and route finding: A\*, then straightened and slightly rounded. |
| `src/character/places.ts` | The places worth walking to: where to stand, which way to face and what it may do there. |
| `src/character/brain.ts` | What to do next when nobody has asked: the weighted choice and the time-of-day preferences. |
| `src/character/controller.ts` | The one place that decides what the character is doing: the visitor's commands, its own plans, walking, sitting and standing. |
| `src/world3d/Character.tsx` | Shows it: advances the controller each frame, places the figure and draws the marker ring. |
| `src/world3d/avatar/` | The figure (`CodeAvatar.ts`), its hair (`hair.ts`) and its poses and animations (`poses.ts`), behind a small interface (`rig.ts`). |

### Common changes

- **Change its routine:** `APPEAL` in `brain.ts` sets how much each activity appeals in each period, and `DWELL` how long each one lasts.
- **Add a place for it to go:** add it in `places.ts` with where to stand, which way to face and what it may do there.
- **Change its look:** `COLORS` at the top of `avatar/CodeAvatar.ts`, and the shapes below it. The hair is in `avatar/hair.ts`: `HAIR_TONES` for its colours, and `LOCKS` for each lock's path, width, volume, flip and colour (from black to silver).
- **Swap in a rigged 3D model later:** write a second figure that implements `CharacterRig` from `avatar/rig.ts`, for example a GLB played with Drei's `useAnimations`. Navigation and behaviour stay as they are. Front doors are already recorded as places, ready for an "enter" step if buildings ever get interiors.

## Resume PDF

The private resume in `reference/` is **never** bundled (`reference/` is git-ignored and nothing in `src/` imports it).

To enable the **Download resume** button, put the version you are happy to publish at:

```
public/Woon-Wen-Tao-Resume.pdf
```

The path is configured in `src/config.ts`. Until that file exists, the button falls back to a pre-filled email request.

## Accessibility & motion

- Each place has a real name button floating above its building. <kbd>Tab</kbd> moves through them in tour order and turns the island to face the focused place. <kbd>Enter</kbd> opens it and <kbd>Esc</kbd> closes it.
- With nothing open, the arrow keys turn and tilt the island and <kbd>+</kbd>/<kbd>−</kbd> zoom. The buttons in the corner do the same, and the cube button resets the view.
- The panel is a dialog that traps focus, then returns focus to the place when it closes.
- `prefers-reduced-motion` stops the idle turning and ambient animation, and makes camera moves instant. Time-of-day changes then apply at once, stars do not twinkle and there are no shooting stars. The character stays put unless it is sent somewhere, and then appears there at once.
- On phones, drag to turn, pinch to zoom, tap a building, or tap the ground to send the character walking. The **Explore** menu lists every place as plain text navigation.
- The time control is a button with a full spoken label (time, period, Auto or Preview); its menu uses radio buttons, closes with <kbd>Esc</kbd> and returns focus to the button, and preview changes are announced politely.

## Performance

- The 3D code is about 300 KB gzipped, of which the character is about 19 KB. The rest of the site is about 100 KB and appears first.
- No images or models are downloaded: shapes are generated in code, and colours come from shared materials.
- Trees, shrubs and flowers are drawn with instancing (many copies in one draw call). Each building is merged into one mesh per material.
- Quality adapts automatically. Slower devices get a lower resolution and, if needed, no shadows. Phones start one step lower.
- On phones the island stops redrawing while the information sheet covers it.
- Day & night costs almost nothing per frame: the lights, fog, water and window materials are updated only when the time of day changes (no new lights, no new shaders), and the sky, stars and shooting stars are plain CSS behind the canvas.
- The character is one mesh (one draw call, plus one for its shadow), posed on the CPU each frame, and it uses the same shader as the ground, so it adds no new shader. Its walk grid is built in small slices while the browser is idle, and a route usually takes about a millisecond to find on a desktop.
- The first visit compiles the GPU shaders, which takes a second or two on some Windows machines. Later visits use the browser's shader cache.

### Checking it yourself

In `npm run dev` only, the browser console has `window.__wlw`, which is used by automated tests:

- `__wlw.stats()`: draw calls, triangles and shader count for the last frame.
- `__wlw.view()` / `__wlw.setView(azimuth, polar, distance)`: read or jump the camera.
- `__wlw.screenPos(id)` / `__wlw.pick(x, y)`: where a place is on screen, and what a click at a point would hit.
- `__wlwChar.state()`: where the character is and what it is doing. `__wlwChar.moveTo(x, z)` and `__wlwChar.visit(id)` send it somewhere, `__wlwChar.setAutonomy(false)` stops it wandering, and `__wlwChar.timeScale(n)` speeds it up for testing.
- `?navdebug` in the address draws the character's walk grid, the places it may go to and its current route.

Production builds strip these hooks out.
