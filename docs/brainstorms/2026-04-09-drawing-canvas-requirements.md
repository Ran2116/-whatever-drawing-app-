---
date: 2026-04-09
topic: drawing-canvas
---

# Drawing Canvas

## Problem Frame

The app has no UI yet. The drawing canvas is the core interaction — users sketch something, and that sketch gets sent to fal.ai to generate an image. The canvas needs to feel good to draw on and produce clean raster output for the AI model.

## Requirements

**Drawing Interaction**
- R1. User can draw freehand strokes on a canvas using mouse or touch/stylus input
- R2. Strokes render with simulated pressure and taper (smooth, natural-looking lines)
- R3. User can erase portions of their drawing
- R4. User can adjust brush size before drawing
- R5. User can change the stroke color

**Image Export**
- R6. The canvas exports the current drawing as a PNG image for sending to fal.ai
- R7. The canvas renders crisply on HiDPI/retina displays (device pixel ratio awareness required at canvas initialization)

## Success Criteria
- A user can sketch something recognizable on the canvas
- Drawing feels smooth and responsive with no visible lag
- The exported image faithfully represents what was drawn and is suitable as fal.ai input

## Scope Boundaries
- No shape tools (rectangle, ellipse, line)
- No undo/redo in this initial build
- No layers
- No text tool
- No fill tool

## Key Decisions
- **Plain HTML5 Canvas (not SVG, not a canvas library):** Keeps code simple, learnable, and makes image export trivial (`canvas.toDataURL()`). SVG-based approaches require an extra raster conversion step before sending to fal.ai.
- **perfect-freehand for stroke rendering:** Improves stroke quality (pressure simulation, tapered ends) with minimal added complexity. A better sketch produces a better fal.ai input image.

## Dependencies / Assumptions
- fal.ai accepts a base64-encoded PNG or image blob as drawing input (unverified — confirm when integrating)

## Outstanding Questions

### Deferred to Planning
- [Affects R1][Technical] Should pointer events or mouse events be used for input? (Pointer events are preferred for cross-device support including stylus)
- [Affects R6][Needs research] What exact image format and encoding does the fal.ai model expect? (PNG data URL, blob, or URL reference)

## Next Steps
-> `/ce:plan` for structured implementation planning
