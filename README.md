# VedaLearn — Frontend Web

Learn Nepal's local languages the way people actually speak them — starting
with **Nepali A1**, structured so Maithili, Nepal Bhasa (Newari), Tharu and
Tamang can be added as data, not new code.

## What's inside

- **Home** — streak flame, XP, daily-goal ring (10/20/30/50 XP), one big
  "Continue lesson" action, language picker, romanisation + audio settings.
- **Path** — A1 units 1–8 as a level map. Units 1 (Namaste!) and 2 (Numbers
  and money) are playable from the bundled seed; 3–8 show locked/coming soon.
  A unit unlocks when the previous unit's lessons are completed.
- **Lesson player** — word intro with audio, then one exercise per screen:
  listen-and-choose, match pairs, fill the blank, build-the-sentence (word
  tiles), choose-the-translation. Instant feedback with the correct answer,
  XP on completion, mini-dialogue at the end.
- **Flashcards** — spaced repetition (SM-2-lite: 1 → 3 → 7 → 16 → 35 days),
  tap to reveal, Know / Don't know (don't-know returns later in the session).
- **Phrasebook** — searchable real-life packs: greetings, market bargaining,
  bus/taxi, food & tea shop, festivals, emergency. Audio per phrase.
- **Progress** — XP-this-week chart, words known, accuracy, 28-day streak
  calendar, settings (daily goal, romanisation toggle, audio on/off).
- **Audio** — browser `speechSynthesis` with `ne-NP` (₹0, no audio files).
  Devanagari-first, large type, romanisation helper toggle for diaspora
  learners. Warm paper / deep green / marigold, mobile-first with bottom nav.

## Data: API with offline fallback

The app works **standalone/offline** on the bundled seed
(`src/data/nepali-a1-seed.json`) with progress in `localStorage`
(`vedalearn-progress-v1`). If `VITE_API_URL` is set, it tries the backend
first and falls back to the seed on any failure:

- `GET /languages/:code/units`, `GET /units/:id/lessons`, `GET /lessons/:id`
- `POST /lessons/:id/attempts` (score, XP) — fire-and-forget sync
- `POST /me/flashcards/:id/review` (`{ know }`) — fire-and-forget sync

Copy `.env.example` to `.env` and set `VITE_API_URL` to the deployed
vedaLearnBackendApi base URL (no trailing slash). Leave it unset for the
pure-offline build. The Home screen shows which mode you're in.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # node --test: streak/XP/unlock/SRS/search/seed-shape tests
npm run build    # production build into dist/
```

## Deploy (Vercel, $0)

`vercel.json` is included (Vite preset + SPA rewrite).

1. Vercel → **Add New Project** → import `DreaminProjects/vedaLearnFrontendWeb`.
2. Framework preset: **Vite** (auto-detected). No build settings to change.
3. (Optional) Environment variable `VITE_API_URL` = your Render API URL.
   Skip it to launch offline-first; add it later and redeploy to sync.
4. **Deploy**. Every push to `main` redeploys automatically.

The previous admin/course UI code is still in `src/` (pages, components,
api) but no longer wired into `main.jsx`; the local-language app is the
entry point. It can be revived behind a route later if needed.
