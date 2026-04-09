# whatever-drawing-app

A real-time drawing tool that sends drawings to an AI image model (fal.ai) and generates new images from them.

## Stack
- **Next.js** — React framework (pages/app router, API routes)
- **fal.ai** — AI image generation from drawing input

## Project goal
Users draw on a canvas in real time. The drawing is sent to a fal.ai image model, which generates a new image based on the sketch.

## Code style
- Keep code simple and easy to follow — the developer is learning
- Prefer clear, readable code over clever or abstract solutions
- Small focused components — one responsibility per file
- No premature abstractions — don't generalize until there's a clear repeating pattern
- Functional React components only
- Avoid unnecessary comments, but do add short explanations when logic isn't obvious

## Things to avoid
- Don't over-engineer — if something can be done simply, do it simply
- Don't add features or refactor code beyond what was asked
- Don't introduce complex state management before it's needed
