# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Source for jamiephan.net: a React 19 + TypeScript personal site rendered over a real-time Three.js solar system. Includes a hidden "explore the universe" mode (<kbd>Shift</kbd>+<kbd>Q</kbd>) with focus/zoom, free flight and WebXR (VR). Deployed to GitHub Pages.

## Commands

Tooling is [Vite+](https://viteplus.dev/) (`vp`), which wraps Vite/Rolldown, Oxlint, Oxfmt, the type checker and Vitest. Package manager is pnpm (version pinned in `package.json` → `devEngines`), Node 24 (`.node-version`). Vite/Vite+ versions are pinned via the catalog in `pnpm-workspace.yaml`.

```sh
pnpm dev                                    # dev server
pnpm check                                  # format check + lint + type check (vp check)
pnpm exec vp check --fix                    # apply formatting / autofixable lint
pnpm test                                   # all unit tests (vp test)
pnpm exec vp test src/scene/orbit.test.ts   # single test file
pnpm exec vp test -t "test name"            # filter by test name
pnpm build                                  # client build + SSR build + prerender into dist/
pnpm preview                                # serve the production build
```

CI (`.github/workflows/deploy.yml`) runs `vp check`, `vp test`, `vp run build` on every push/PR and deploys `dist/` to Pages on `main`.

## Conventions enforced by config (`vite.config.ts`)

- Import test APIs and Vite config helpers from `vite-plus` (e.g. `import { describe, it, expect } from "vite-plus/test"`), not `vitest`/`vite`. The `vite-plus/prefer-vite-plus-imports` lint rule errors otherwise.
- Lint is type-aware (with type checking) and includes `jsx-a11y`. Relative imports use explicit `.ts`/`.tsx` extensions.
- Tests live beside sources as `src/**/*.test.{ts,tsx}`. Pure-math scene modules have unit tests; rendering code generally doesn't.

## Architecture

**Rendering pipeline.** The page is prerendered at build time. `vp build` produces the client bundle, and `vp build --ssr src/entry-server.tsx --outDir dist-ssr` produces a renderer that uses `react-dom/static`. Then `scripts/prerender.ts`, run directly by Node, injects that HTML into `dist/index.html` at the `<!--app-html-->` placeholder, adds a Latin font preload and deletes `dist-ssr/`. `src/main.tsx` hydrates if `#root` has content and otherwise does a client render (dev). Anything rendered by `App` must be SSR-safe: no `window`/`document` access during render. `index.html` holds the SEO metadata and JSON-LD.

**Content vs. 3D.** `src/content.tsx` holds all page copy and project lists. `App.test.tsx` statically renders the app and checks a few rules: a single `h1`, a labelled section for every content section, only `https:`/`mailto:`/`#` links, and no emoji characters. Content changes must keep these passing.

**React ↔ Three.js boundary.** `components/SpaceBackground.tsx` lazily `import()`s `scene/SpaceScene.ts` after hydration, so three.js lives in its own chunk and never blocks content. A CSS gradient shows until the scene is ready, or permanently if WebGL2 is unavailable. The component exposes an imperative handle (`SpaceBackgroundHandle`: reset, focus, zoom, sun angle, roll, VR, speed subscription) that `App.tsx` and the explore UI call. It passes the `exploring`/`flying` props through to `SpaceScene.setExploring`/`setFlying`. The scene is created once, so callbacks from the scene go through refs.

**Keep UI-facing modules free of three.js.** `scene/bodies.ts` (the list of focusable bodies, `BodyId`) and `scene/units.ts` (world units → km/s and light-seconds; Earth radius = 4 units) deliberately don't import three, so UI components can use them without pulling in the 3D chunk. Follow that pattern for anything else the UI needs from the scene layer.

**Scene (`src/scene/`).** `SpaceScene.ts` is a framework-agnostic class that owns its canvas, renderer, listeners and render loop; `dispose()` releases everything. The supporting modules split by concern:

- `layout.ts`: planet positions relative to Earth at the origin. The Sun is a directional light along `SUN_DIRECTION`. Distances are compressed; sizes are to scale.
- `earthSystem.ts` (Earth + Moon), `solarSystem.ts` (other planets, asteroid belt, comet), `orbit.ts` (Kepler orbits).
- `sky.ts`: Milky Way panorama + starfield. Its group must stay centred on the camera.
- `scrollOrbit.ts`: camera swing around Earth driven by page scroll, with distinct landscape and portrait endings.
- `flight.ts` (free flight and obstacle avoidance), `xr.ts` (WebXR), `postprocessing.ts`.
- Procedural effects: `stars`, `nebula`, `nebulaClouds`, `galaxies`, `meteors`, `spaceDust`.

**Shaders.** `materials.ts` defines the custom shader materials (uniforms, render state). The GLSL lives in `shaders/*.{vert,frag}.glsl`, imported with `?raw`. Shared snippets in `shaders/chunks/` are prepended via `glsl(...)` from `shaders/chunks.ts`.

**Scroll-driven camera.** The camera follows the scroll position, so `main.tsx` strips the URL hash and forces scroll to the top on load. `hooks/useSmoothSnap.ts` handles section snapping.

**Texture levels of detail.** All image textures go through `SceneTextures` (`sceneTextures.ts`). Images are decoded to raw pixels in a worker (`imageDecoder.ts` / `imageDecoder.worker.ts`) and uploaded one per frame so swaps don't stall. Large GPU textures are reused via `texturePool.ts`. There are four tiers, matched by file name (`textures.ts` uses `import.meta.glob`):

1. `assets/textures/preview/`: low-res, loaded up front.
2. `assets/textures/`: full-res, swapped in on entering explore mode.
3. `assets/textures/hd/`: up to 8K, loaded only for the body that's large on screen (`hdTextures.ts`).
4. `public/textures/ultra/<name>/<col>-<row>.webp`: 16384×8192 maps cut into 1024² tiles (names listed in `ULTRA_MAPS` in `textures.ts`). When you fly low or zoom right in, `ultraTextures.ts` streams a window of tiles around the point being looked at. Shaders blend it over the normal map with `ultraTexture(...)` from `shaders/chunks/ultra.glsl`, and the material needs the matching `...ultraUniforms(name, texture)`.

Tiers 3 and 4 are registered only when `body` is passed in the load options. When adding a large texture, add a preview with the same file name, plus HD and ultra versions if it's a body's surface.

**Explore mode state.** `hooks/useExploreMode.ts` owns the explore/help/flight state and keyboard shortcuts (Shift+Q enter/help, R reset, Esc exit, F flight on desktop). Flight requests fullscreen, and leaving fullscreen ends flight.
