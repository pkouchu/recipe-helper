# Recipe Helper

**Live:** https://recipe-helper-seven.vercel.app

[![CI](https://github.com/pkouchu/recipe-helper/actions/workflows/ci.yml/badge.svg)](https://github.com/pkouchu/recipe-helper/actions/workflows/ci.yml)

A personal meal-planning tool inspired by the TV show *Chopped*. At the start of the week I open the fridge, take stock of what's in there, and type it all in — Claude Haiku comes back with 3 complete recipe cards built around those ingredients. It saves me from cycling through the same handful of meals I already know, and means fewer trips to the store for ingredients I don't need.

## Why This Exists

Built as a QA portfolio project to demonstrate Senior/Lead QA engineering skills in a codebase I actually use. The constraints my day job places on sharing work mean I need cleanroom projects that showcase the same techniques — Playwright framework architecture, TypeScript, streaming API patterns, and CI/CD pipeline design — applied to something real.

This project specifically demonstrates **streaming API testing**, which the wine-pairing-assistant does not: intercepting a streaming text response in Playwright, mocking it with controlled NDJSON payloads, and asserting on progressively rendered UI state.

## How It Works

1. Add ingredients as chips (press Enter or comma after each one)
2. Click **Get Recipes**
3. Claude Haiku streams back 3 recipe cards in NDJSON format — one JSON object per line
4. Cards appear sequentially as each recipe arrives (~1–2 seconds apart)

The app avoids adding extra ingredients beyond common pantry staples (salt, pepper, oil, butter, water).

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14, App Router, TypeScript strict |
| AI | Claude Haiku 4.5 (`claude-haiku-4-5`), streaming |
| Styling | Tailwind CSS |
| Unit tests | Vitest |
| E2E + API tests | Playwright |
| CI | GitHub Actions (3-shard parallel Playwright) |
| Deploy | Vercel |

## Test Suite

26 tests across three layers:

- **10 Vitest unit tests** — prompt builder and stream builder (injected Anthropic client, no network)
- **3 Playwright API tests** — input validation via `APIRequestContext` (empty/missing/non-array ingredients → 400)
- **13 Playwright E2E tests** — chip input behavior, recipe card rendering, skeleton loading state, error paths, stream abort

### Would these tests catch a real bug?

Pull requests also run [would-it-catch](https://github.com/pkouchu/would-it-catch), which alters the API responses on purpose and fails if no test notices. Its first run caught 15 of 20 breaks: the tests only read the first recipe card, so wrong recipes on cards two and three went unnoticed. The suite now checks every card and catches all 20.

No `ANTHROPIC_API_KEY` needed in CI — all Anthropic calls are intercepted by `page.route()` mocks.

## Running Locally

```bash
npm install
npx playwright install chromium
```

Create a `.env.local` file:

```
ANTHROPIC_API_KEY=your_key_here
```

Then:

```bash
npm run dev          # start dev server
npm run test:unit    # Vitest unit tests
npm run test:e2e     # Playwright tests (starts dev server automatically)
npm run typecheck    # TypeScript check
npm run lint         # ESLint
```

## Project Structure

```
src/
├── app/
│   ├── api/recipes/route.ts   # POST handler — streams Haiku response
│   └── page.tsx               # Main page with streaming client logic
├── components/
│   ├── IngredientChipInput.tsx
│   └── RecipeCard.tsx         # Skeleton + populated states
├── lib/
│   ├── anthropic.ts           # Client factory
│   ├── prompt.ts              # System prompt + user message builder
│   └── recipe-stream.ts       # Stream builder (injectable client)
└── types/
    └── recipe.ts              # Shared TypeScript types
tests/
├── pages/RecipePage.ts        # Playwright Page Object Model
├── e2e/recipes.spec.ts        # E2E tests
└── api/recipes.spec.ts        # API validation tests
```
