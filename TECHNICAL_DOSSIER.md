# Technical Dossier: The Daily Circuit

---

## 1. Project Identity & Deployment

- **Project Name (`package.json`):** `the-daily-circuit` (`version: 0.0.0`, `"type": "module"`)
- **Document Title (`index.html`):** `The Daily Circuit — AI News, In Context`
- **Git Remote (`git remote -v`):**
  - `origin`: `https://github.com/RaunakxShrivastva/The_Daily_Circuit.git` (fetch & push)
- **Vercel / Deployment Config (`vercel.json`):**
  - Configured as a Single-Page Application (SPA) rewrite routing all non-static routes to `/index.html`, while excluding static asset directories and root files:
    ```json
    {
      "rewrites": [
        {
          "source": "/((?!assets/|images/|photos/|fonts/|editions/|audio/|favicon.svg|hero-loop.mp4|icons.svg).*)",
          "destination": "/index.html"
        }
      ]
    }
    ```
- **Live URL:** No deployed production Vercel URL is hardcoded in the repository files; local development runs on `http://localhost:5173/`.

---

## 2. Directory Structure

```text
.
├── .github/
│   └── workflows/
│       └── daily-press.yml
├── pipeline/
│   └── publish.py
├── public/
│   ├── audio/
│   │   └── daily_digest.mp3
│   ├── editions/
│   │   ├── 2026-11-24.json
│   │   └── latest.json
│   ├── fonts/
│   │   ├── BodoniModa-italic-400_900.woff2
│   │   ├── BodoniModa-normal-400_900.woff2
│   │   ├── IBMPlexMono-italic-400.woff2
│   │   ├── IBMPlexMono-normal-400.woff2
│   │   ├── IBMPlexMono-normal-500.woff2
│   │   ├── IBMPlexMono-normal-600.woff2
│   │   ├── Newsreader-italic-200_800.woff2
│   │   └── Newsreader-normal-200_800.woff2
│   ├── images/
│   │   ├── intro_bg.jpg
│   │   ├── main_bg.jpg
│   │   ├── open-peeps-sheet.avif
│   │   └── philosophers_laptop.jpg
│   ├── photos/
│   │   ├── abstract.jpg, ai.jpg, code.jpg, cyber.jpg, data.jpg,
│   │   └── lab.jpg, lead.jpg, network.jpg, robot.jpg, server.jpg, space.jpg, team.jpg
│   ├── sounds/
│   │   └── sound.ogg
│   ├── favicon.svg
│   ├── hero-loop.mp4
│   ├── icons.svg
│   ├── inky-avatar.svg
│   └── linear.webp
└── src/
    ├── assets/
    │   ├── hero.png, react.svg, vite.svg
    ├── components/
    │   ├── chat/
    │   │   └── InkyLiquidGlassChat.tsx
    │   ├── footer/
    │   │   └── EditorialCurtainFooter.tsx
    │   ├── home/
    │   │   └── HomePageStage.tsx
    │   ├── motion/
    │   │   ├── CinematicIntroOverlay.tsx
    │   │   ├── CursorAssemblyEngine.tsx
    │   │   ├── GhostTerminalStage.tsx
    │   │   ├── GlobalIntelligenceCore3D.tsx
    │   │   ├── IncidentReplayStage.tsx
    │   │   ├── MobileSatelliteStage.tsx
    │   │   ├── PromptDuelStage.tsx
    │   │   ├── ScrollCircuitPath.tsx
    │   │   ├── SiliconExplorerStage.tsx
    │   │   ├── TelegraphTicker.tsx
    │   │   └── WaxSealManuscriptUnroll.tsx
    │   ├── navigation/
    │   │   └── LiquidGlassNavbar.tsx
    │   ├── ui/
    │   │   ├── cloud-shader.tsx
    │   │   ├── keyboard.tsx
    │   │   └── macbook-scroll.tsx
    │   ├── Desk.tsx
    │   ├── FeaturedReel.tsx
    │   ├── FiniteBroadsheet.tsx
    │   ├── Footer.tsx
    │   ├── Hero.tsx
    │   ├── IPhoneDuoStage.tsx
    │   ├── LiquidGlassScreen.tsx
    │   ├── MacbookScrollDemo.tsx
    │   ├── MirandaNewspaper.tsx
    │   ├── Navbar.tsx
    │   ├── NewsletterCTA.tsx
    │   ├── Newspaper.tsx
    │   ├── Pages.tsx
    │   ├── Realistic3DDesk.tsx
    │   ├── StoriesGrid.tsx
    │   └── StoryReader.tsx
    ├── data/
    │   ├── edition.ts
    │   └── types.ts
    ├── hooks/
    │   ├── useReducedMotion.ts
    │   └── useReveals.ts
    ├── lib/
    │   ├── api.ts
    │   ├── ask.ts
    │   ├── groq.ts
    │   ├── math.ts
    │   ├── scroll.ts
    │   ├── utils.ts
    │   ├── youtube.ts
    │   └── zapier.ts
    ├── styles/
    │   ├── botpress-newspaper.css
    │   ├── finite.css
    │   ├── fonts.css
    │   ├── globals.css
    │   ├── Hero.css
    │   ├── iphone-duo.css
    │   ├── miranda.css
    │   ├── Navbar.css
    │   ├── newsprint.css
    │   ├── pages.css
    │   └── site.css
    ├── App.css
    ├── App.tsx
    ├── index.css
    └── main.tsx
```

---

## 3. Exact Tech Stack

### Frontend (`package.json`)
- **Core Runtime & Build:**
  - `react`: `^19.3.1`
  - `react-dom`: `^19.3.1`
  - `vite`: `^8.3.6` (`@vitejs/plugin-react`: `^6.1.2`)
  - `typescript`: `~7.0.2`
  - `oxlint`: `^1.90.0`
- **Styling:**
  - `tailwindcss`: `^4.3.5` (`@tailwindcss/vite`: `^4.3.5`, plus Tailwind CDN config in `index.html`)
  - `clsx`: `^2.1.1`
  - `tailwind-merge`: `^3.7.1`
- **Animation, 3D & Physics:**
  - `motion`: `^14.14.0` (Framer Motion / `motion/react` for `MacbookScroll` and transitions)
  - `gsap`: `^3.15.1`
  - `lenis`: `^1.3.28`
  - `three`: `^0.187.0` (`@types/three`: `^0.187.0`)
  - `react-pageflip`: `^2.0.3`
  - `canvas-confetti`: `^1.9.4` (`@types/canvas-confetti`: `^1.9.0`)
- **Icons:**
  - `lucide-react`: `^1.79.0`
  - `@tabler/icons-react`: `^3.53.0`

### Backend / Pipeline (`pipeline/publish.py`)
- No `requirements.txt` exists in the repository; Python dependencies are installed directly in GitHub Actions (`daily-press.yml`) with Python `3.12`:
  - `google-genai` (`from google import genai`, `from google.genai import types`)
  - `requests`
  - Standard library: `os`, `time`, `json`, `datetime`

---

## 4. Implemented UI Modules & Features

### Core Shell & View Orchestration
- **`src/App.tsx`**: Root application shell. Defaults `viewMode` to `"3d"` (supports `?mode=2d` / `?mode=3d` URL query params and runtime toggling via navbar). Renders `CinematicIntroOverlay`, `CursorAssemblyEngine`, mouse-tracking ambient desk lamp spotlight, `LiquidGlassNavbar`, `InkyMascot`, `InkyLiquidGlassChat`, and `MirandaNewspaper`. Hides the fixed botanical background (`main_bg.jpg`) in 3D mode.
- **`src/components/MirandaNewspaper.tsx`**: Primary experience controller.
  - Fetches `/editions/latest.json` (and live signals via `src/lib/api.ts`) with fallback to static `EDITION` (`src/data/edition.ts`).
  - **3D Mode (`viewMode === '3d'`)**: Hides `HomePageStage`, `ScrollCircuitPath`, and the 2D `miranda-sheet` wrapper; renders a `280vh` sticky scroll runway driving `IPhoneDuoStage`, followed by `#page-08` (`MacbookScrollDemo`) and `EditorialCurtainFooter`.
  - **2D Mode (`viewMode === 'miranda'`)**: Renders `HomePageStage`, `ScrollCircuitPath`, `WaxSealManuscriptUnroll`, floating left page rail (`01`–`08`), `MobileSatelliteStage`, full 8-page broadsheet sections with category filters (`All`, `LLMs`, `Open Source`, `Engineering`) and magnetic hover preview thumbnails, plus `StoryReader` modal.

### 3D Hardware & Broadsheet Modules
- **`src/components/IPhoneDuoStage.tsx`** (styled by `src/styles/iphone-duo.css`):
  - **Hardware Geometry**: `680px × 440px` unfolded dual-screen iPhone Duo assembly (`340px × 440px` halves) with titanium edge walls, rear camera pill, and Swiss-editorial OLED cover display when folded at `0°`.
  - **Scroll & Manual Unfolding**: Maps scroll runway progress (`0`–`0.24`) to unfold the device from `0°` to `180°` flat, then maps `0.24`–`0.96` across 4 spreads (8 pages). Also supports manual scrubbing (`0°`–`180°` slider) and `Fold Duo` / `Unfold Duo` button.
  - **8-Page Spring-Physics Book Engine**: 3 double-sided physical `.paper-sheet` leaves + base P1/P8 in light-mode warm archival newsprint (`#F5F0E4` background, `#151412` ink, SVG fractal noise texture) with center gutter crease shadows disabled for a seamless center joint.
  - **Interactions**: Pointer drag-to-peel on leaves, clickable corner dog-ears (`←` / `→`), Tahoe bottom liquid glass HUD (`P1–2`, `P3–4`, `P5–6`, `P7–8`), interactive Living Ink halftone `<canvas>` on Page 1, Python `BeamMoERouter` `Copy Code` button on Page 6, 2-question `Architecture Check` quiz + `STAMP EDITION COMPLETE` confetti/thud stamp + live 06:00 IST countdown on Page 8, Web Audio synthesized swish/click/thud effects, and an embedded eye-tracking Inky companion bubble.

### Navigation, Intro, Cursor & Audio Satellites
- **`src/components/navigation/LiquidGlassNavbar.tsx`**: Top-mounted MacBook Dynamic Notch capsule (`collapsed` digital clock state expanding into `idle` navigation, `search`, or `audio` modes). Includes `Home`, `2D Mode` / `3D Mode` toggle, `⌘K` search, and `60s` audio brief player.
- **`src/components/motion/CinematicIntroOverlay.tsx`**: 4.7-second multi-stage opening sequence (`hands` → `trace` → `stamp` → `unveil` → `done`), dismissible via `Escape`.
- **`src/components/motion/CursorAssemblyEngine.tsx`**: Multiplayer AI editor cursor simulation (`Typesetter`, `Grid-Architect`, `Signal-Curator`, `Repo-Scout`, `Ink-Shader`) with canvas trails and patrol notes once `introDone` is true.
- **`src/components/home/HomePageStage.tsx`**: Full-screen landing hero (2D mode) with mouse-parallax botanical background and CTA to scroll into the broadsheet.
- **`src/components/motion/WaxSealManuscriptUnroll.tsx`**: Scroll-reactive wax seal fracture and manuscript unroll transition in 2D mode.
- **`src/components/motion/ScrollCircuitPath.tsx`**: Full-page dynamic SVG Bézier circuit path with particle `<canvas>` and bottom-right scroll progress/velocity HUD (active in 2D mode only).
- **`src/components/motion/TelegraphTicker.tsx`**: Live scrolling wire ticker strip inside the 2D broadsheet.
- **`src/components/motion/MobileSatelliteStage.tsx`**: Docked collapsible audio player widget streaming `/audio/daily_digest.mp3` with animated waveform bars (2D mode).

### Interactive Mascot, Chat, MacBook Subscription & Footer
- **`src/components/InkyMascot.tsx`**: Autonomous 60fps physics mascot with patrol, jumping, DOM card perching (`data-perch="true"`), drag/throw physics, dizzy/sleeping/celebrating states, Web Audio chirps, 3 themes (`obsidian`, `ink`, `riso`), and double-click command console (`summarize`, `top repo`, `signal ratio`, `backflip`, `nap`, or freeform `askGroq` queries).
- **`src/components/chat/InkyLiquidGlassChat.tsx`**: Apple Tahoe Liquid Glass chat drawer with procedurally drawn 512×512 canvas Inky avatar, light/dark glass theme toggle (`Sun`/`Moon`), quick-prompt cards (`60s Brief`, `Top GitHub Repo`, `Benchmark Deltas`), and live Groq LLM responses for custom questions.
- **`src/components/MacbookScrollDemo.tsx`**, **`src/components/ui/macbook-scroll.tsx`**, **`src/components/LiquidGlassScreen.tsx`**, **`src/components/ui/keyboard.tsx`**, **`src/components/ui/cloud-shader.tsx`**: Page 08 subscription stage featuring Framer Motion 3D MacBook lid opening, GLSL `CloudShader` backdrop inside `LiquidGlassScreen`, interactive on-screen mechanical `Keyboard` with Cherry MX audio, physical keyboard listener, email submission via `sendZapierSubscribe`, and confetti celebration.
- **`src/components/footer/EditorialCurtainFooter.tsx`**: Two-viewport closing sequence—a full-screen *"Zero Infinite Feeds"* curtain sign-off followed by `#editorial-footer` featuring an animated *Open Peeps* walking crowd sprite (`open-peeps-sheet.avif`), spotlight SVG wordmark (`THE DAILY CIRCUIT`), subscription form, sound toggle, and smooth back-to-top button.

### Other / Secondary Stage Components in `src/components/`
- **`src/components/StoryReader.tsx`**: Full-screen article reader modal for 2D stories with source citations and timeline inspection.
- **Additional / Standalone / Legacy Components**: `FiniteBroadsheet.tsx`, `Desk.tsx`, `Realistic3DDesk.tsx`, `Newspaper.tsx`, `Pages.tsx`, `Hero.tsx`, `Navbar.tsx`, `StoriesGrid.tsx`, `FeaturedReel.tsx`, `NewsletterCTA.tsx`, `Footer.tsx`, and motion widgets (`GhostTerminalStage.tsx`, `GlobalIntelligenceCore3D.tsx`, `IncidentReplayStage.tsx`, `PromptDuelStage.tsx`, `SiliconExplorerStage.tsx`).

---

## 5. AI Integrations & Automation

### 1. Botpress Webchat Status
- **Honest Implementation State:** No external Botpress Webchat `<script>` (`bpcontent.cloud` / `botpress.cloud`) is embedded in `index.html`, `src/main.tsx`, or any active component. Only a stylesheet (`src/styles/botpress-newspaper.css`) remains from an earlier iteration (`ba0e127`). Live chat was replaced in commit `ded0647` by the native React `InkyLiquidGlassChat` component.

### 2. Client-Side LLM Chat (`src/lib/groq.ts`)
- Used by `InkyLiquidGlassChat.tsx`, `InkyMascot.tsx`, and `Desk.tsx`.
- **Endpoint:** `https://api.groq.com/openai/v1/chat/completions`
- **Models:** Primary `"openai/gpt-oss-120b"` (`temperature: 0.3`, `max_tokens: 350`), falling back to `"qwen/qwen3.8-27b"`.
- **System Prompts:**
  - `groq.ts` default: *"You are Inky, the witty and brilliant AI assistant for The Daily Circuit newspaper created by Raunak Shrivastva. Provide crisp, direct, factual, and insightful engineering answers in 2-3 sentences max. Maintain high signal and zero filler."*
  - `InkyLiquidGlassChat.tsx` custom prompt: *"You are Inky the Press-Bot, the witty editorial AI mascot of The Daily Circuit newspaper (Edition #142). Answer concisely in 2-3 sentences with witty engineering charm: ${q}"*
  - Note: Quick-action prompts in `InkyLiquidGlassChat.tsx` (`60s` / `brief`, `github` / `repo`, `accuracy` / `delta` / `model` / `benchmark`) return hardcoded rich HTML cards before hitting Groq; custom queries call `askGroq()`.
- **Local Rule-Based Fallback (`src/lib/ask.ts`):** Purely static keyword-matching dictionary (`what`, `who`, `how`, `why`, `number`, `source`, `evidence`, `when`) for story-level Q&A without calling an external LLM.

### 3. Gemini API Daily Edition Compiler (`pipeline/publish.py`)
- **Live Data Ingestion (`fetch_24h_signals`)**:
  - Hacker News Top Stories (`hacker-news.firebaseio.com/v0/topstories.json`, filtered to last 24h & score ≥ 60)
  - GitHub Trending AI Repos (`api.github.com/search/repositories?q=pushed:>{yesterday}+topic:ai`)
  - Hugging Face Trending Models (`huggingface.co/api/models?sort=trendingScore&direction=-1&limit=8`)
  - Hugging Face Daily Papers (`huggingface.co/api/daily_papers`)
  - Includes hardcoded baseline signals if external APIs fail.
- **Gemini Synthesis (`compile_daily_edition`)**:
  - Uses `google.genai.Client(api_key=api_key)` with `response_mime_type="application/json"` and `temperature=0.3`.
  - Iterates over `models_to_try`: `["gemini-3.5-flash", "gemini-3.7-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.8-flash"]` (2 attempts each).
  - **Actual Prompt Core:** *"You are the Editor-in-Chief of THE DAILY CIRCUIT, a finite 8-page tech & AI newspaper for engineers and CS students. Using ONLY the real 24-hour signals below, generate today's edition ({today_str}) in this EXACT JSON schema..."* enforcing 3 releases, 3 battles, 4 topRepos, 3 moves, and 3 papers in a grounded, zero-hype engineering tone.
  - **Fallback Mode:** If `GEMINI_API_KEY` / `GOOGLE_API_KEY` is absent or all model attempts fail, `generate_fallback_edition()` builds a deterministic 8-page JSON edition from the raw signals / defaults.

### 4. GitHub Actions Workflow (`.github/workflows/daily-press.yml`)
- **Schedule:** `cron: '30 0 * * *'` (daily at 00:30 UTC / 06:00 AM IST) + manual `workflow_dispatch`.
- **Permissions:** `contents: write`.
- **Steps:**
  1. `actions/checkout@v4`
  2. `actions/setup-python@v5` (Python `3.12`)
  3. `pip install google-genai requests`
  4. `python pipeline/publish.py` with `GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}` and `GOOGLE_API_KEY: ${{ secrets.GEMINI_API_KEY }}`
  5. `actions/setup-node@v4` (Node `22`) → `npm ci || npm install` → `npm run build`
  6. Commits and pushes `public/editions/` as `github-actions[bot]` with `[skip ci]`.

### 5. Newsletter Dispatch (`src/lib/zapier.ts`)
- Dispatches subscriber JSON (`email`, `source`, `edition`, `timestamp`, `signalRatio`, `subject`, `message`) via `fetch(..., { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, mode: "no-cors" })` to `VITE_GOOGLE_SHEET_URL` / `VITE_ZAPIER_WEBHOOK_URL` / `localStorage` or the configured Google Apps Script Web App fallback URL (`https://script.google.com/macros/s/AKfycbzRKLbV1JprSk5SpcLEuGNME_2sinhV-9gZZ-1inUQPAUemu1kQiPMD-pXv1oHwBs6r/exec`) to append rows to Google Sheets and trigger Gmail welcome emails.

---

## 6. Data & Storage Architecture

The project uses a **zero-database, static JSON + client-side `localStorage` architecture**:
- **Primary Edition Store (`public/editions/latest.json` & `public/editions/2026-11-24.json`):**
  - Top-level keys:
    - `date` (`string`, e.g., `"2026-11-24"`)
    - `issueNumber` (`number`, e.g., `42`)
    - `editionTitle` (`string`, `"THE DAILY CIRCUIT"`)
    - `signalRatio` (`number`, e.g., `96.8`)
    - `pages` (`object`) containing 8 structured sections:
      1. `page1_front`: `headline`, `subheadline`, `leadBody[]`, `sixtySecondBrief[]`
      2. `page2_models`: `releases[]` (`name`, `lab`, `license`, `verifiedDelta`, `hypeCheck`)
      3. `page3_accuracy`: `battles[]` (`benchmark`, `modelA`, `modelB`, `delta`, `analysis`), `editorialTake`
      4. `page4_repos`: `topRepos[]` (`repo`, `stars24h`, `stack`, `whyItMatters`)
      5. `page5_boardroom`: `moves[]` (`company`, `leader`, `headline`, `impact`)
      6. `page6_research`: `papers[]` (`title`, `authors`, `arxivId`, `breakthrough`, `impactForEngineers`)
      7. `page7_builders`: `weekendBuild` (`title`, `stack[]`, `steps[]`), `conceptDecoded` (`term`, `plainEnglish`), `architectureTeardown` (`system`, `tradeoff`)
      8. `page8_signoff`: `quote` (`text`, `author`), `dailyPuzzle` (`question`, `options[]`, `answerIndex`, `explanation`), `signoffNotice`
- **Fallback & Auxiliary Data:**
  - `src/data/edition.ts` & `src/data/types.ts`: Static prototype `EDITION` object (`Story[]` with sources and timelines) used as fallback in `MirandaNewspaper.tsx`.
  - `src/lib/api.ts`: Client-side fetchers for live Hacker News, GitHub, and arXiv feeds in 2D mode.
  - `localStorage`: Persists `tdc_subscribed_email`, `tdc_sheet_url`, and `tdc_zapier_webhook_url`.

---

## 7. Recent Engineering History (`git log -n 15 --oneline`)

```text
94552c7 feat(3d-duo): implement complete 8-page spring paper flip iPhone Duo in light mode newsprint with zero crease and fix post-footer scroll
c1cedc5 feat: configure live Google Apps Script web app endpoint for instant email and sheet dispatch
6b565e0 feat: 100% free Google Sheets and Gmail instant email integration with Zapier fallback
94a296f feat: link Zapier AI webhook for instant email dispatch across all subscription touchpoints
b54e28b feat: integrate iPhone Duo 3D folding phone hosting The Daily Circuit broadsheet with fixed scroll pinning
3302f31 feat: sticky scroll-pinned 3D flipbook with clean background and header/footer removal
81b1d6d fix: pure 3d flipbook in 3d view without newspaper sheet wrapper and smooth scroll progression to macbook and footer
5438a84 feat: make curtain sign-off and editorial footer each occupy full viewport pages like homepage
ded0647 feat: add apple liquid glass inky chatbot and editorial curtain footer with adxy open peeps walking crowd animation
b580424 fix: unify 3d tactile broadsheet into single page flow with flipbook scroll and fix macbook keyboard overlap
ba0e127 feat: complete Botpress newspaper theme, Inky avatar logo, starter questions, pop-up bounce animation, and live Inky mascot interaction on chat open
a38efd8 fix: remove tailwind text, remove Aceternity logo, fit email input & all content in single screen without scroll, keep mechanical keyboard
b0cbf81 fix: restore official Aceternity MacbookScroll architecture without manual overrides
d9cf751 feat: restore 3D MacBook scroll animation with smooth emerging lid that locks upright without chop, docked mechanical keyboard
3164ddd feat: replace old subscribe box on Page 08 with unified LiquidGlassScreen and Keyboard, update content with real ink value prop, eliminate clipping
```

**Key Milestones & Bug Fixes:**
- **MacBook Subscription Deck (`3164ddd`–`a38efd8`):** Replaced legacy subscribe box with `MacbookScroll` + `LiquidGlassScreen` + mechanical `Keyboard`, restored Aceternity scroll kinematics without manual overrides, and removed extra branding/clipping.
- **Liquid Glass Chat & Curtain Footer (`ba0e127`–`5438a84`):** Transitioned from Botpress styling to the native `InkyLiquidGlassChat` and added the full-viewport curtain sign-off + *Open Peeps* animated `EditorialCurtainFooter`.
- **3D iPhone Duo & Scroll Pinning (`b580424`–`94552c7`):** Replaced the initial 3D book wrapper with a dedicated `IPhoneDuoStage` scroll runway, resolved MacBook keyboard overlap, added spring-physics 8-page paper flipping inside the folding phone in light-mode newsprint texture, removed the center gutter crease shadow, and removed `ScrollCircuitPath` from 3D mode to eliminate post-footer scrolling.
- **Live Email Automation (`94a296f`–`c1cedc5`):** Wired all subscription inputs (`LiquidGlassScreen`, `MacbookScrollDemo`, `EditorialCurtainFooter`) to Google Apps Script (Sheets + Gmail) with Zapier webhook fallback.

---

## 8. Honest Current Limitations

1. **Static Hardcoded Content in 3D iPhone Duo (`IPhoneDuoStage.tsx`):** While `MirandaNewspaper.tsx` and `InkyMascot.tsx` fetch `/editions/latest.json`, the 8 pages rendered inside `IPhoneDuoStage.tsx` (Edition #143: Beam MoE 501B, benchmarks, GitHub repos, ArXiv papers, Python code snippet, and quiz) are currently hardcoded in JSX rather than dynamically hydrated from `latest.json`.
2. **Client-Side API Key Exposure (`src/lib/groq.ts`):** `askGroq()` executes directly from the browser with an XOR-obfuscated fallback key (`_K`) if `VITE_GROQ_API_KEY` is not set—suitable for a prototype, but insecure for production without a backend proxy.
3. **Rule-Based Chat Chips & Static Audio Asset:** In `InkyLiquidGlassChat.tsx`, quick-prompt buttons (`60s Brief`, `Top GitHub Repo`, `Benchmark Deltas`) return hardcoded JSX/HTML responses (referencing Issue #142) rather than querying live edition JSON. Similarly, `public/audio/daily_digest.mp3` is a static pre-recorded file rather than dynamically synthesized per daily edition.
4. **Fire-and-Forget Newsletter Delivery (`src/lib/zapier.ts`):** Uses `fetch(..., { mode: "no-cors" })` to bypass Google Apps Script CORS preflight restrictions; consequently, the frontend cannot read HTTP status codes or server error payloads from Apps Script and assumes success if the network request does not throw.
5. **Missing Python `requirements.txt` & Pipeline Date Drift:** Dependencies (`google-genai`, `requests`) are declared inline in `.github/workflows/daily-press.yml` rather than a `requirements.txt` file, and `public/editions/latest.json` currently reflects `2026-11-24` unless `pipeline/publish.py` is triggered manually or via cron with a valid `GEMINI_API_KEY`.
6. **Desktop-First Interactions:** Features such as `CursorAssemblyEngine` (multiplayer cursors), mouse-tracked desk lamp/wordmark spotlights, `MacbookScroll` + mechanical keyboard, and `680×440` dual-page spread readability are primarily optimized for desktop viewports, despite responsive CSS scaling.
7. **Legacy / Unused Code Surface:** Earlier iterations (`FiniteBroadsheet.tsx`, `Desk.tsx`, `Newspaper.tsx`, `Pages.tsx`, `botpress-newspaper.css`, and several unused `src/components/motion/*` stage files) remain in the repository alongside the active `MirandaNewspaper` / `IPhoneDuoStage` architecture.
