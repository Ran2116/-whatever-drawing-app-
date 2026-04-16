---
title: "feat: Add drawing canvas with freehand strokes and tool controls"
type: feat
status: active
date: 2026-04-09
origin: docs/brainstorms/2026-04-09-drawing-canvas-requirements.md
---

# feat: Add Drawing Canvas with Freehand Strokes and Tool Controls

## Overview

Build the drawing portion of the app from scratch: scaffold a Next.js project, create a canvas component that captures freehand strokes via pointer events and renders them using `perfect-freehand` for smooth tapered lines, add a toolbar with draw/erase toggle, brush size, and color picker, and wire everything into a single page. The canvas exposes a PNG export method for eventual fal.ai integration.

## Problem Frame

The repo has no code yet. The drawing canvas is the first and core user-facing feature — users sketch on a canvas and the drawing gets sent to a fal.ai image model. This plan covers the drawing input half of that loop. fal.ai integration is a follow-up plan.

## Requirements Trace

- R1. User can draw freehand strokes using mouse or touch/stylus (pointer events)
- R2. Strokes render with simulated pressure and taper via `perfect-freehand`
- R3. User can erase portions of their drawing
- R4. User can adjust brush size before drawing
- R5. User can change the stroke color
- R6. The canvas exports the current drawing as a PNG image
- R7. The canvas renders crisply on HiDPI/retina displays (devicePixelRatio scaling)

## Scope Boundaries

- No fal.ai API call in this plan — canvas exposes export interface only
- No undo/redo, shape tools, layers, text tool, or fill tool
- Canvas is fixed size (800×600) — no responsive resize in this build
- No persisted drawing state (page refresh clears canvas)

## Context & Research

### Relevant Code and Patterns

No existing code. All patterns established fresh in this plan.

### Institutional Learnings

No prior solutions in `docs/solutions/` (directory does not yet exist).

Notable `perfect-freehand` integration detail: `getStroke()` returns an array of `[x, y]` points outlining the stroke polygon — it does not produce canvas commands directly. The implementer must convert those points to a filled polygon on the Canvas 2D context using `beginPath()`, `moveTo()`, `lineTo()`, and `fill()`.

### External References

- [`perfect-freehand` README](https://github.com/steveruizok/perfect-freehand) — `getStroke(points, options)` API and examples

## Key Technical Decisions

- **App Router (not Pages Router):** Modern Next.js convention. Canvas component needs `"use client"` — App Router makes the SSR/client boundary explicit and clear for a learner.
- **White canvas background on init:** `fillRect` with white on mount. Keeps exported PNG opaque and white, which is the expected input format for most image generation models. Avoids transparent-PNG ambiguity with fal.ai (see origin: `docs/brainstorms/2026-04-09-drawing-canvas-requirements.md`).
- **Eraser as white paint stroke:** Simplest correct implementation on a white-background canvas. No `globalCompositeOperation` juggling needed. Erase = draw in `#ffffff`.
- **`pointerup` on `window`, `pointermove` on canvas:** If the pointer leaves the canvas while drawing and is released, `pointerup` on the canvas element would never fire, leaving stroke state stuck. Listening on `window` finalizes the stroke correctly.
- **First `pointerId` tracked only:** When a second touch lands during a stroke, ignore it. Track `activePointerId` and filter all `pointermove`/`pointerup` events to that ID.
- **Real stylus pressure when available:** Pass `event.pressure` to `getStroke()` when it is non-zero (stylus). Fall back to `0.5` for mouse and touch (where browsers report a constant `0.5`). Zero cost improvement for stylus users.
- **`forwardRef` + `useImperativeHandle` for export:** Canvas export is an imperative operation — calling `toDataURL()` at a moment in time. The ref approach is idiomatic and avoids awkward prop drilling of a callback that fires on demand.
- **Fixed canvas size 800×600:** Avoids resize-destroys-content complexity in the initial build. Consistent export dimensions for fal.ai.

## Open Questions

### Resolved During Planning

- **App Router or Pages Router?** → App Router (see Key Technical Decisions)
- **Canvas background and eraser model?** → White fill on init, eraser paints white (see Key Technical Decisions)
- **Should `pointerup` listen on canvas or window?** → Window (see Key Technical Decisions)
- **Multi-touch handling?** → First `pointerId` only; subsequent touches ignored during active stroke
- **Real pressure or simulated?** → Real when `event.pressure > 0`, simulated (`0.5`) otherwise
- **Canvas dimensions?** → Fixed 800×600 in this build
- **Export interface?** → `forwardRef` + `useImperativeHandle` exposing `getImageDataURL(): string`

### Deferred to Implementation

- **fal.ai exact image format:** PNG data URL from `canvas.toDataURL('image/png')` is the starting point, but the fal.ai model may require a hosted URL via `fal.storage.upload()`. Confirm when building the fal.ai integration plan.
- **Default brush size and color:** Reasonable defaults are `size: 8`, `color: '#000000'` — fine-tune during implementation based on feel.
- **Eraser cursor visual:** A custom eraser cursor improves UX but is implementation detail. Start with the browser default cursor.

## High-Level Technical Design

> *This illustrates the intended approach and is directional guidance for review, not implementation specification. The implementing agent should treat it as context, not code to reproduce.*

**Rendering pipeline for a single stroke:**

```
Pointer events (down/move/up)
    → collect [x, y, pressure] points into currentStroke[]
    → getStroke(currentStroke, { size, thinning, smoothing, ... })
        → returns outline polygon [[x,y], ...]
    → canvas ctx: beginPath → moveTo → lineTo... → fill
    → on pointerup: currentStroke = [] (committed to canvas bitmap)
```

**Component tree:**

```
app/page.tsx
  ├── Toolbar (mode, brushSize, color)
  └── DrawingCanvas (ref, mode, brushSize, color)
        └── <canvas> element
```

**State ownership:**

- `mode`, `brushSize`, `color` live in `page.tsx` — passed as props to both Toolbar and DrawingCanvas
- `currentStroke` (in-progress point buffer) lives in DrawingCanvas — not React state, stored in a `useRef` to avoid re-renders on every pointer move
- Committed strokes are baked into the canvas bitmap and NOT kept in memory (consistent with no-undo scope boundary)

## Implementation Units

- [ ] **Unit 1: Scaffold Next.js project**

  **Goal:** Create a working Next.js app with TypeScript, App Router, and install `perfect-freehand`.

  **Requirements:** Prerequisite for all other units.

  **Dependencies:** None.

  **Files:**
  - Create: `package.json` (via `create-next-app`)
  - Create: `app/page.tsx`
  - Create: `app/layout.tsx`
  - Create: `app/globals.css`

  **Approach:**
  - Run `npx create-next-app@latest` with TypeScript and App Router. Skip Tailwind for now — plain CSS keeps it simpler for a learner.
  - Install `perfect-freehand` as a production dependency.
  - Strip the default `page.tsx` to a minimal shell — remove all placeholder content, keep just a wrapping `<main>`.
  - Confirm the dev server starts and the page loads before moving on.

  **Patterns to follow:**
  - CLAUDE.md: simple, learnable code; no premature abstractions

  **Test scenarios:**
  Test expectation: none — this is scaffolding. Verify the dev server starts and the default page renders without error.

  **Verification:**
  - `npm run dev` starts without errors
  - Browser shows a blank page at `localhost:3000`

---

- [ ] **Unit 2: DrawingCanvas component**

  **Goal:** A canvas component that captures freehand strokes via pointer events, renders them with `perfect-freehand`, handles HiDPI scaling, and exposes a PNG export method via ref.

  **Requirements:** R1, R2, R3, R6, R7

  **Dependencies:** Unit 1

  **Files:**
  - Create: `components/DrawingCanvas.tsx`

  **Approach:**
  - Mark `"use client"` at the top.
  - Use `forwardRef` + `useImperativeHandle` to expose `getImageDataURL(): string` on the ref.
  - On mount (`useEffect`): set canvas internal dimensions to `800 * devicePixelRatio` × `600 * devicePixelRatio`, set CSS dimensions to `800px × 600px`, call `ctx.scale(devicePixelRatio, devicePixelRatio)`, fill with white.
  - Store the in-progress stroke as a `useRef` array of `[x, y, pressure]` — not React state — so `pointermove` updates don't trigger re-renders.
  - `pointerdown` on canvas: set `activePointerId`, add first point.
  - `pointerdown` on canvas: set `activePointerId`; extract pressure as `event.pressure > 0 ? event.pressure : 0.5`; add `[x, y, pressure]` as the first point.
  - `pointermove` on canvas: if `event.pointerId === activePointerId`, extract pressure the same way, append point; re-render current stroke on top of the existing baked bitmap (do not clear the canvas — paint the in-progress polygon over the committed content).
  - `pointerup` on `window`: if `event.pointerId === activePointerId`, append final point, render, clear `currentStroke`, clear `activePointerId`.
  - Rendering one stroke: call `getStroke(points, options)`, convert resulting outline array to a canvas path, fill it. In draw mode: use the passed `color` prop. In erase mode: use `'#ffffff'`.
  - Props: `mode: 'draw' | 'erase'`, `brushSize: number`, `color: string`
  - Add `touch-action: none` style on the canvas element to prevent touch scroll conflict on mobile.
  - Clean up `window` event listener in the `useEffect` return.

  **Patterns to follow:**
  - `perfect-freehand` polygon-fill pattern: `getStroke()` returns `[x, y][]` outline — call `ctx.beginPath()`, `ctx.moveTo(pts[0])`, loop `ctx.lineTo(pt)`, close, fill.

  **Test scenarios:**
  - Happy path: Draw a stroke — a smooth tapered line appears on the canvas.
  - Happy path: Stroke taper is visible at start and end of each stroke.
  - Happy path: Drawing feels smooth with no visible lag during `pointermove`.
  - Edge case: `pointerdown` inside canvas, drag outside, release — stroke commits cleanly with no stuck state (next `pointerdown` starts a fresh stroke).
  - Edge case: Canvas is empty — `getImageDataURL()` returns a PNG data URL of a plain white canvas.
  - Edge case: Drawing on the canvas, then calling `getImageDataURL()` — the returned PNG matches what is visually displayed.
  - Edge case: On a HiDPI screen — strokes render crisply at full pixel density.
  - Edge case: Multi-touch during stroke — start a stroke with one pointer, place a second finger on the canvas while drawing, release the first pointer. Verify the second touch does not interrupt the stroke and the stroke commits cleanly when the first pointer is released.
  - Integration: Erase mode — strokes drawn in erase mode paint white, effectively erasing drawn content.

  **Verification:**
  - Freehand strokes with visible pressure taper appear on the canvas.
  - Releasing the pointer outside the canvas does not leave drawing stuck.
  - `getImageDataURL()` returns a valid `data:image/png;base64,...` string.
  - Strokes are sharp (not blurry) on a retina display.

---

- [ ] **Unit 3: Toolbar component**

  **Goal:** A horizontal toolbar row with draw/erase mode toggle, brush size slider, and stroke color picker.

  **Requirements:** R3, R4, R5

  **Dependencies:** Unit 1

  **Files:**
  - Create: `components/Toolbar.tsx`

  **Approach:**
  - Mark `"use client"` at the top.
  - Accept props: `mode`, `brushSize`, `color`, `onModeChange`, `onBrushSizeChange`, `onColorChange`.
  - Draw/erase toggle: two `<button>` elements. Active mode gets a visual highlight (a CSS class or inline style). Clicking the inactive one calls `onModeChange`.
  - Brush size: `<input type="range" min="2" max="40" value={brushSize}>`. Controlled input — `value` is passed from parent, `onChange` calls `onBrushSizeChange`. Label shows current value (e.g., "Size: 8").
  - Color: `<input type="color">`. `onChange` calls `onColorChange`.
  - Keep the layout simple: flex row, left-to-right, small gap between controls. Plain CSS, no library.

  **Patterns to follow:**
  - CLAUDE.md: small focused components, one responsibility per file, functional components

  **Test scenarios:**
  - Happy path: Clicking the Erase button activates erase mode (visual indicator changes).
  - Happy path: Clicking the Draw button after erase mode switches back to draw (visual indicator changes).
  - Happy path: Moving the size slider changes the displayed size value.
  - Happy path: Changing the color input changes the active color.

  **Verification:**
  - All three controls render and are interactive.
  - Mode, size, and color changes are reflected in the UI immediately.

---

- [ ] **Unit 4: Wire page — Toolbar + DrawingCanvas**

  **Goal:** Connect Toolbar and DrawingCanvas on the main page with shared state. User can change mode/size/color and see them reflected in drawing behavior. Verify the full drawing flow end-to-end.

  **Requirements:** R1–R7 (end-to-end verification)

  **Dependencies:** Units 2 and 3

  **Files:**
  - Modify: `app/page.tsx`

  **Approach:**
  - Add `"use client"` at the top.
  - Declare state: `mode` (default `'draw'`), `brushSize` (default `8`), `color` (default `'#000000'`).
  - Create `canvasRef` and attach to `DrawingCanvas`.
  - Render: `<Toolbar>` above `<DrawingCanvas>`, both inside a centered `<main>`.
  - No layout library — plain CSS flexbox column, canvas centered.
  - For now, the export button is optional (a simple `<button>` that calls `canvasRef.current?.getImageDataURL()` and logs to console is sufficient to verify the interface before fal.ai integration).

  **Patterns to follow:**
  - CLAUDE.md: no premature state management; `useState` in the page component is sufficient here

  **Test scenarios:**
  - Integration: Change brush size slider → draw a stroke → stroke is visibly thicker/thinner.
  - Integration: Change color picker → draw a stroke → stroke appears in the selected color.
  - Integration: Switch to erase mode → drag over a drawn area → drawn pixels are erased.
  - Integration: Draw several strokes, call export → `getImageDataURL()` returns a PNG that includes the drawn content.
  - Integration: Draw strokes, switch to erase, erase some content, export → exported PNG reflects the final canvas state (erased areas are white).

  **Verification:**
  - Full drawing flow works: draw, erase, resize, recolor.
  - Export returns a PNG matching the canvas contents.
  - Page layout is clean: toolbar above canvas, both centered.

## System-Wide Impact

- **Interaction graph:** None yet — this is the first feature. No callbacks, middleware, or observers to consider.
- **State lifecycle risks:** Committed strokes are baked into the canvas bitmap and not kept in memory. Page refresh destroys canvas content. This is intentional and consistent with the no-undo scope boundary.
- **API surface parity:** `getImageDataURL()` on the canvas ref is the integration seam for the upcoming fal.ai plan. Its signature should not change without updating the fal.ai integration.
- **Integration coverage:** The canvas export to fal.ai is explicitly out of scope. The seam is `canvasRef.current.getImageDataURL()` — verify this works before closing this plan.
- **Unchanged invariants:** Nothing else exists yet.

## Risks & Dependencies

| Risk | Mitigation |
|------|------------|
| fal.ai may require a hosted URL, not a data URL | Deferred to fal.ai integration plan. `getImageDataURL()` returns a data URL; upload step added later if needed. |
| `perfect-freehand` polygon-fill loop may be tricky for a learner | The README has a direct Canvas 2D example. Keep the fill function small and isolated. |
| Touch scroll conflict on mobile | Mitigated by `touch-action: none` on canvas element (addressed in Unit 2). |
| Canvas content destroyed on resize | Mitigated by fixed 800×600 size in this build. Resize handling is future work. |
| Eraser on transparent PNG export | Mitigated by white fill on canvas init. Export is always opaque white background. |

## Sources & References

- **Origin document:** [docs/brainstorms/2026-04-09-drawing-canvas-requirements.md](docs/brainstorms/2026-04-09-drawing-canvas-requirements.md)
- `perfect-freehand` package: `npm install perfect-freehand`
- Canvas 2D rendering API: [MDN Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
- HiDPI canvas pattern: multiply canvas element dimensions by `window.devicePixelRatio`, scale context by the same factor
