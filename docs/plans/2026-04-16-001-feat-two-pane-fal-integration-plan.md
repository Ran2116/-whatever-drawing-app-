---
title: "feat: Two-pane layout with fal.ai image generation"
type: feat
status: completed
date: 2026-04-16
---

# feat: Two-pane layout with fal.ai image generation

## Overview

Split the single-column drawing app into a side-by-side two-pane layout. The left pane holds the existing toolbar and drawing canvas. The right pane displays the fal.ai-generated image produced from the user's sketch. This also wires up the full fal.ai API integration — from canvas export through server-side API call to displayed result.

## Problem Frame

The app currently has a drawing canvas with no visible AI output. Users draw but can only "export" to the console. The goal is to close the loop: draw on the left, see the AI-generated image on the right.

## Requirements Trace

- R1. Left pane contains the Toolbar and DrawingCanvas, unchanged in behavior
- R2. Right pane displays the fal.ai generated image after a generation is triggered
- R3. Right pane shows a placeholder state when no image has been generated yet
- R4. A "Generate" action sends the canvas drawing to fal.ai and populates the right pane
- R5. The fal.ai API key is kept server-side and never exposed to the browser
- R6. The canvas image is uploaded to fal.ai storage before the generation call (data URLs are not accepted directly)

## Scope Boundaries

- No streaming or real-time generation polling — single request/response only
- No prompt input field — generation uses a fixed default prompt for now
- No fal.ai model picker — one hardcoded model
- Canvas size is not made responsive as part of this plan

## Context & Research

### Relevant Code and Patterns

- `app/page.tsx` — owns all state, holds `canvasRef`, has stub `handleExport()` — this is the primary file to extend
- `components/DrawingCanvas.tsx` — exposes `getImageDataURL()` via `useImperativeHandle` — the export seam
- `components/Toolbar.tsx` — controlled component, props-only, add "Generate" button here or as sibling in page layout
- All layout uses inline `style` props — follow this pattern throughout
- All components are `"use client"` functional components

### Institutional Learnings

- Previous plan (`docs/plans/2026-04-09-001-feat-drawing-canvas-plan.md`) explicitly deferred fal.ai integration and noted: "fal.ai may require a hosted URL via `fal.storage.upload()` rather than a raw data URL" — treat this as a confirmed constraint

## Key Technical Decisions

- **API route for fal.ai:** A Next.js API route (`app/api/generate/route.ts`) proxies the fal.ai call. This keeps `FAL_KEY` server-side only and avoids exposing credentials to the browser.
- **Canvas upload before generation:** The canvas data URL must be converted to a `Blob` and uploaded to fal.ai storage via the SDK before the generation call. The resulting hosted URL is passed to the model as the image input.
- **fal.ai model:** Use `fal-ai/flux-2/klein` — the model at https://fal.ai/models/fal-ai/flux-2/klein/4b/edit, chosen by the user.
- **Generate button placement:** Add a "Generate" button directly in `page.tsx` below the canvas (not inside Toolbar) — Toolbar is for drawing controls only. This avoids expanding Toolbar's responsibility.
- **generatedImageUrl state:** Owned by `page.tsx` and passed as a prop to the new `GeneratedImage` component — consistent with the existing state ownership pattern.
- **Loading state:** A simple `isGenerating` boolean in `page.tsx` disables the Generate button and shows a "Generating…" label in the right pane while the API call is in flight.
- **Layout width:** The two-pane layout sits in a flex row. The canvas stays at 800px. The right pane matches 800px for symmetry. The page becomes wider — no responsive resizing in this plan.

## Open Questions

### Resolved During Planning

- *Do we need fal.ai storage upload?* Yes — confirmed by prior plan note. Data URLs are not accepted by fal.ai models directly.
- *Where does the Generate button live?* In `page.tsx` below the canvas/toolbar area, not inside Toolbar, to preserve Toolbar's single responsibility.

### Deferred to Implementation

- *Exact fal.ai model endpoint and input schema:* Verify the `fal-ai/flux-2/klein` input field names (`image_url`, `prompt`, etc.) from https://fal.ai/models/fal-ai/flux-2/klein/4b/edit at implementation time.
- *Error message display:* If the API call fails, how to surface the error to the user — defer to implementation (a simple inline message is fine).

## High-Level Technical Design

> *This illustrates the intended approach and is directional guidance for review, not implementation specification. The implementing agent should treat it as context, not code to reproduce.*

```
User clicks "Generate"
  → page.tsx calls canvasRef.current.getImageDataURL()
  → fetch POST /api/generate with { imageDataUrl }
    → route.ts: dataUrl → Blob → fal.storage.upload() → hostedUrl
    → route.ts: fal.run("fal-ai/flux-2/klein", { image_url: hostedUrl, prompt: "..." })
    → route.ts: return { imageUrl: result.images[0].url }
  → page.tsx: setGeneratedImageUrl(imageUrl)
  → GeneratedImage component renders <img src={generatedImageUrl} />
```

## Implementation Units

- [ ] **Unit 1: Two-pane layout and GeneratedImage component**

**Goal:** Restructure `page.tsx` to a side-by-side flex layout and add a `GeneratedImage` component for the right pane.

**Requirements:** R1, R2, R3

**Dependencies:** None

**Files:**
- Modify: `app/page.tsx`
- Create: `components/GeneratedImage.tsx`

**Approach:**
- In `page.tsx`, change `<main>` from a vertical flex column to a horizontal flex row (`flexDirection: "row"`, `alignItems: "flex-start"`, `gap: "32px"`)
- Left pane: a `<div>` with `flexDirection: "column"` wrapping `<Toolbar>` and `<DrawingCanvas>` — mirrors the current layout
- Right pane: a `<div>` of equal width (800px) containing `<GeneratedImage>`
- Add `generatedImageUrl` state (`string | null`, initial `null`) and `isGenerating` state (`boolean`, initial `false`) to `page.tsx`
- Pass `generatedImageUrl` and `isGenerating` as props to `GeneratedImage`
- `GeneratedImage` renders: an `<img>` when `generatedImageUrl` is set, a "Generating…" text when `isGenerating` is true, and a placeholder message ("Your generated image will appear here") otherwise
- Add a "Generate" button in the left pane below `<DrawingCanvas>`, disabled when `isGenerating` is true

**Patterns to follow:**
- `components/Toolbar.tsx` — controlled props-only component with inline styles
- Inline style pattern used throughout `page.tsx`

**Test scenarios:**
- Happy path: right pane shows placeholder on initial load
- Happy path: Generate button is visible and enabled when not generating
- Happy path: Generate button becomes disabled while `isGenerating` is true
- Happy path: right pane shows `<img>` when `generatedImageUrl` is a valid URL
- Edge case: `generatedImageUrl` set to null after being set — placeholder reappears

**Verification:**
- Page renders in two columns, canvas on left, right pane on right
- Right pane shows placeholder text by default
- Layout does not break at 1700px+ viewport width

---

- [ ] **Unit 2: fal.ai SDK setup and API route**

**Goal:** Install the fal.ai client SDK and create a Next.js API route that accepts a canvas image data URL, uploads it to fal.ai storage, runs the generation model, and returns the output image URL.

**Requirements:** R4, R5, R6

**Dependencies:** Unit 1 (state shape in page.tsx established)

**Files:**
- Modify: `package.json` (add `@fal-ai/client`)
- Create: `app/api/generate/route.ts`
- Create: `.env.local` (add `FAL_KEY=...` — not committed)
- Modify: `.gitignore` (verify `.env*` is already ignored — it is per current `.gitignore`)

**Approach:**
- Install `@fal-ai/client` via npm
- In `route.ts`: parse the incoming JSON body for `imageDataUrl`
- Convert the data URL to a `Buffer`/`Blob` (strip the `data:image/png;base64,` prefix, decode base64)
- Call `fal.storage.upload(blob)` to get a hosted URL
- Call `fal.run("fal-ai/flux-2/klein", { image_url: hostedUrl, prompt: "a detailed illustration based on this sketch" })` (or similar — verify exact field names at implementation)
- Return `{ imageUrl: result.images[0].url }` as JSON
- Configure `fal` with `fal.config({ credentials: process.env.FAL_KEY })`
- Route file uses `export async function POST(req: Request)` — standard Next.js App Router API route pattern

**Patterns to follow:**
- Next.js App Router route handler pattern (verify in `node_modules/next/dist/docs/` per AGENTS.md guidance)
- No existing API routes to mirror — this is the first one

**Test scenarios:**
- Happy path: POST with valid imageDataUrl returns `{ imageUrl: "https://..." }`
- Error path: missing `imageDataUrl` in body → route returns 400
- Error path: fal.ai call fails → route returns 500 with error message
- Integration: the uploaded image URL is a valid fal.ai CDN URL accepted by the model

**Verification:**
- `curl -X POST /api/generate` with a test data URL returns a valid image URL
- `FAL_KEY` is not visible in browser network requests

---

- [ ] **Unit 3: Wire generate flow end-to-end**

**Goal:** Connect the Generate button in `page.tsx` to the API route and update the right pane with the result.

**Requirements:** R4, R2, R3

**Dependencies:** Unit 1, Unit 2

**Files:**
- Modify: `app/page.tsx`

**Approach:**
- Replace the stub `handleExport` with `handleGenerate`: an async function that sets `isGenerating: true`, gets the canvas data URL, POSTs to `/api/generate`, reads the `imageUrl` from the response, sets `generatedImageUrl`, and sets `isGenerating: false`
- Attach `handleGenerate` to the Generate button's `onClick`
- Handle errors: catch block sets `isGenerating: false` and optionally logs to console (simple error handling for now)
- The Generate button should call `handleGenerate` directly — no debouncing or throttling needed

**Patterns to follow:**
- Existing `handleExport` stub in `page.tsx` — extend it, don't add parallel patterns
- `canvasRef.current?.getImageDataURL()` — existing integration seam

**Test scenarios:**
- Happy path: clicking Generate calls the API, populates right pane with generated image
- Happy path: Generate button is disabled during the API call and re-enabled after
- Edge case: clicking Generate before drawing anything sends a blank canvas — acceptable, no special handling needed
- Error path: API call fails — button re-enables, no crash, error logged to console

**Verification:**
- Clicking Generate updates the right pane with a real fal.ai image
- UI does not freeze or crash during the API call
- `isGenerating` resets to `false` whether the call succeeds or fails

## System-Wide Impact

- **Interaction graph:** No new callbacks or middleware. The only new entry point is `app/api/generate/route.ts`.
- **Error propagation:** Errors from fal.ai surface as 500 responses from the API route; the client-side catch block handles them without crashing.
- **State lifecycle risks:** `isGenerating` must reset on both success and failure paths — a missed reset would permanently disable the Generate button.
- **Unchanged invariants:** `DrawingCanvas`, `Toolbar`, and their props interfaces are unchanged. The canvas drawing behavior is unaffected.

## Risks & Dependencies

| Risk | Mitigation |
|------|------------|
| `fal-ai/flux-2/klein` input schema differs from assumed | Verify field names from https://fal.ai/models/fal-ai/flux-2/klein/4b/edit before writing the route |
| fal.ai storage upload produces a URL the model doesn't accept | Test upload step independently before wiring the full flow |
| Canvas 800px width + right pane 800px makes the page very wide on smaller screens | Acceptable for now — scope boundary. Note for future responsive work |
| `FAL_KEY` accidentally committed | `.env*` is already in `.gitignore` — confirm before creating `.env.local` |

## Sources & References

- Origin plan: `docs/plans/2026-04-09-001-feat-drawing-canvas-plan.md`
- fal.ai client SDK: `@fal-ai/client` (verify latest version at install time)
- fal.ai model page: https://fal.ai/models/fal-ai/flux-2/klein/4b/edit
- DrawingCanvas integration seam: `components/DrawingCanvas.tsx` (`getImageDataURL()`)
- AGENTS.md: read `node_modules/next/dist/docs/` before writing Next.js-specific code
