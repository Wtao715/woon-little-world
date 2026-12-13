# Woon's Little World

An interactive portfolio for **Woon Wen Tao**: a small floating island, built as a 3D miniature diorama. Visitors turn it, zoom in, and click buildings to open each section.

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
| `Lighting.tsx` | Sky light, the sun (or moon) and its soft shadows, reflections and fog, following the time of day. |
| `SkyBackdrop.tsx`, `ShootingStars.tsx` | The painted sky behind the island: sun, moon, stars and the occasional shooting star at night. |
| `CameraRig.tsx` | Turning, zoom limits, flying to a place and keeping it clear of the panel. |
| `PlaceAnchor.tsx`, `Labels.tsx`, `ControlsHud.tsx` | Click/hover on buildings, the floating name buttons, and the on-screen view controls. |

### Common changes

- **Move a building or change how it is framed when opened:** edit its entry in `layout.ts`. `angle` and `r` place it; `view.dist`, `view.lookY` and `view.polar` set the camera when it opens. The dev server updates the page as you save.
- **Change a building's look:** edit its file in `buildings/`. Each part names a material from `materials.ts`, then a size and position. Parts that share a material are merged into one piece, so adding detail stays cheap.
- **Change colours:** `materials.ts` for buildings, the `C` palette at the top of `Island.tsx` for grass and cliffs, and `leafTones` in `Nature.tsx` for trees.
- **More or fewer trees:** the counts in `scatter()` in `Nature.tsx`. Placement is seeded, so the island looks the same on every visit.
- **Change the time-of-day look or schedule:** `src/data/dayNight.ts` (see below).

## Day & night

The island follows the time in Malaysia (`Asia/Kuala_Lumpur`, UTC+8), whatever the visitor's own time zone. The time comes from the browser's clock and time-zone data: no location, no network request, no API key.

- `src/data/dayNight.ts` holds the five periods and about ten keyframes (sky, light, water, windows, sun, moon and stars). The look is blended continuously between keyframes, so it changes gradually rather than switching. The 08:30 keyframe is the island's original look.
- `src/env/` turns the time into that look (`interpolate.ts`), keeps the clock (`store.ts`: a timer aligned to each minute, paused in a hidden tab) and publishes the sky colours to CSS (`applyCss.ts`). The 3D scene reads the values in its animation loops, so a change never re-renders it.
- The **time control** in the top bar shows the Malaysia time and period. Its menu previews any period for a while (**Return to Auto** goes back); a preview is not saved, so a reload always follows the real time.
- The sky is painted behind the transparent 3D canvas (the camera always looks down, so a real 3D sky would never show). The island is drawn in front of it, so the sun, moon, stars and shooting stars can never cover a building or a label. Shooting stars appear only at Night, every 25 to 50 seconds at random, and never with reduced motion.
- The 2D map follows the same time with its sea colour and a light tint.

In development only, `?myt=21:00` in the address pins the Malaysia time, and `window.__wlwEnv` offers test hooks (`setPreview('night')`, `shootingStar()`…). Both are removed from production builds.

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
- `prefers-reduced-motion` stops the idle turning and ambient animation, and makes camera moves instant. Time-of-day changes then apply at once, stars do not twinkle and there are no shooting stars.
- On phones, drag to turn, pinch to zoom and tap a building. The **Explore** menu lists every place as plain text navigation.
- The time control is a button with a full spoken label (time, period, Auto or Preview); its menu uses radio buttons, closes with <kbd>Esc</kbd> and returns focus to the button, and preview changes are announced politely.

## Performance

- The 3D code is about 280 KB gzipped. The rest of the site is about 90 KB and appears first.
- No images or models are downloaded: shapes are generated in code, and colours come from shared materials.
- Trees, shrubs and flowers are drawn with instancing (many copies in one draw call). Each building is merged into one mesh per material.
- Quality adapts automatically. Slower devices get a lower resolution and, if needed, no shadows. Phones start one step lower.
- On phones the island stops redrawing while the information sheet covers it.
- Day & night costs almost nothing per frame: the lights, fog, water and window materials are updated only when the time of day changes (no new lights, no new shaders), and the sky, stars and shooting stars are plain CSS behind the canvas.
- The first visit compiles the GPU shaders, which takes a second or two on some Windows machines. Later visits use the browser's shader cache.

### Checking it yourself

In `npm run dev` only, the browser console has `window.__wlw`, which is used by automated tests:

- `__wlw.stats()`: draw calls, triangles and shader count for the last frame.
- `__wlw.view()` / `__wlw.setView(azimuth, polar, distance)`: read or jump the camera.
- `__wlw.screenPos(id)` / `__wlw.pick(x, y)`: where a place is on screen, and what a click at a point would hit.

Production builds strip these hooks out.
