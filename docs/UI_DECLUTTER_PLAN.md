# UI Declutter Plan (Agreed Scope)

> **Status:** Agreed — plan only, no code changes started yet.  
> **Source feedback:** [`docs/UI_DECLUTTER.md`](./UI_DECLUTTER.md) (audited on `8ac6ca1` at 390×844, signed out) and review commit `74dde49`.  
> **Codebase verified against:** `main` (`54d6be3`, includes PR #2 watch history/auto-complete and PR #3 chapter-driven mind maps for Ch 1 & Ch 2).

**North star:** A class 8–10 student can reach **Start**, **Notes**, and **Test** in one tap. Screen count (~3 phone screens at 390×844) is a rough guide, not a rigid rule that hides useful content.

---

## Fix First (Trust / Bugs)

- **Fake WhatsApp placeholder on About page (`src/pages/TrustPage.tsx:122`):**  
  Links to `https://wa.me/910000000000` labeled `"WhatsApp support (placeholder)"`. Remove it or replace with a real number first (in PR 0 or as the first commit of PR 1).
- **Confirm `support@framesutra.in` receives mail** (referenced on `HomePage.tsx` and `TrustPage.tsx`).

---

## Agreed Changes

### P0 — Do First

#### 1. Chapter Hub (`src/pages/ChapterHubPage.tsx`, `src/components/PracticeDesk.tsx`)
- **Structure:** 3 tabs: **Lessons** (default), **Notes**, **Test**.
  - **Keep active tab in the URL** (`?tab=notes`, `?tab=test`) so Back, refresh, and shared links work.
- **Header card:** Title, one progress bar, one **Start L01 / Resume** primary button.
- **Remove:**
  - The 3 Watched / Practised / Tested triad boxes in the header.
  - The "0 of 6 concepts mastered" block row.
  - The dead **"Upload handwritten sheet"** ("Coming soon") card.
  - The empty **"15-min fix list"** state.
  - The duplicate test CTA (`PracticeDesk` "Solve in app" and `SpecimenPaywall` both sell the same test — keep one).
- **Delete the empty `PracticeDesk.tsx` shell:** Do not keep a wrapper component for a single button. Render the **fix list** inside the **Test** tab only when `toFix.length > 0`.
- **Move:**
  - Lesson path (`SubwaySpine`) to the top of **Lessons**.
  - `FoldedMindMap` (Ch 1 & Ch 2) + free/paid PDFs into **Notes**.
  - Test pack (`SpecimenPaywall`) into **Test**.
- **Keep quietly (out of the hero):**
  - **Learn / Revise toggle:** Inside **Lessons**.
  - **Print chapter kit:** Subtle action inside **Notes**.
  - **How this was checked:** Quiet link/button keeping `VerificationDrawer` accessible.

#### 2. Home (`src/pages/HomePage.tsx` + new `src/pages/ParentsPage.tsx`)
- **Signed-out view (`STATE A`) — keep:**
  - Headline + short value line
  - **Try free chapter** CTA
  - Class picker (`Class 9` / `Class 10`)
  - 10-second inline sample question
  - **One compact price & trust strip** (e.g., *"All videos free · Optional ₹79 chapter tests · NCERT 2025–26"*) + subtle link to **For parents**
- **Remove from Home top / signed-out page:**
  - Student / Parent toggle
  - Maths / Science guide toggle
  - Large `DeskAvatar` vignette card in the hero
  - `study-loop` strip
- **Move to `/parents` (`ParentsPage.tsx`):**
  - Pricing comparison table (Free vs ₹79/chapter)
  - Sample weekly parent snapshot
  - "Why Frame Sutra is different" proof rows
  - FAQ (`<details>`)
  - Trust/refund/contact links
- **Keep returning/signed-in view (`STATE B`):**
  - Hide the empty "Weak spots to fix" placeholder until a test is taken.
- **Routing / nav:** Add `/parents` route in `src/App.tsx` and link from the compact Home strip + footer.

---

### P1 — Next Pass

#### 3. Lesson Player (`src/pages/LessonPlayerPage.tsx`, `src/components/YouTubePlayer.tsx`)
- **Order:** Video player → title + short metadata → **Mark complete & next** → **Timestamps**.
- **Timestamps:** Keep **visible** by default (jumping to the exact moment is a core feature). Show the first **4**, then a **"Show all"** toggle, with the currently active timestamp always visible.
- **Collapse by default:** Chapter lesson list (`queueOpen = false` on mobile; currently defaults to `true` at line 72).
- **Remove:**
  - Duplicate top `Prev / Next` button row (keep the `← Ch 01` back link and **Mark complete & next** below the video).
  - Always-visible "If the embedded player doesn't load on restricted networks…" fallback bar.
- **Prerequisite before hiding fallback text:** Add **`onError` + a load timeout** in `YouTubePlayer.tsx` (a blocked network may never fire `onError`) so restricted networks still get the **Open on YouTube** link.

#### 4. Tests (`src/pages/TestsPage.tsx`, `src/components/SpecimenPaywall.tsx`)
- **List view (`/tests`):**
  - Explain the ₹79 price and pack contents **once** at the top.
  - Render one compact card per chapter: chapter name, price (or Unlocked badge), and **Try free question** / **Start test** button linking to `/tests/:packSlug`.
- **Detail view (`/tests/:packSlug`):**
  - Keep the full `SpecimenPaywall` (embedded sample question + unlock dialog).

#### 5. Profile (`src/pages/AccountPage.tsx`)
- **Signed out:** Show the simple card (**Sign in with Google** + **Start Chapter 1**) **only when nothing is saved on the device** (no `watchHistory`, `lessonNotes`, `completedLessonIds`, or `attempts`). Guests with local data saved via `StudyContext.tsx` (`watchHistory` and `lessonNotes` persist for `uid = null`) still see the Progress view with a gentle sign-in prompt.
- **Always 3 fixed tabs:** **Progress**, **Tests**, **Settings** (never add a 4th tab dynamically — shifting tab bars confuse students).
  - **Notes:** Collapsible section inside **Progress**, showing the count (e.g., `My Notes (3)`).
  - **Packs & PDFs:** Folded into **Tests**.
  - **Deep links:** Map legacy `?tab=attempts` / `?tab=packs` / `?tab=pdfs` → `tests`, and `?tab=notes` → `progress`.
  - **Hide until there is data:** Streak pill, grace days copy, badges grid, parent report, and weak topics section.

#### 6. Classes (`src/pages/CatalogPage.tsx`, `src/components/Header.tsx`)
- **Filters:** Replace the 3 filter rows (Class, Subject, Availability) with one **Class 9 / Class 10** switch (hide the Subject filter until Science ships; label Class 10 "Coming soon" or hide the switch until Class 10 chapters appear).
- **Search / `⌘K`:**
  - Remove the duplicate `Search lessons (⌘K)` button on `CatalogPage` (search is already in the header).
  - Hide `⌘K` keyboard shortcut hints on mobile/narrow viewports.
- **Coming soon chapters:** Group unpublished chapters into one compact list below published chapters (keeping `Notify me`).

---

### P2 — Words & Visual Calm

Keep exact NCERT maths terms where students search for them; only replace internal/jargon UI copy:

| File | Current | Replace with |
|---|---|---|
| `src/data/seed.ts:1418` | `Chapter 1 · Coordinates Mastery Pack` | `Chapter 1 · Coordinates Test Pack` |
| `src/data/seed.ts:1419` | `Deterministic auto-scored test + worked solution PDFs + remediation timestamps` | `Test with instant score + worked solution PDFs + video links for mistakes` |
| `src/components/FoldedMindMap.tsx:83` | `Tactile Folded Revision Sheet` | `Revision sheet` |
| `src/components/FoldedMindMap.tsx:154,189` | `Recall Mode` | `Hide answers` |
| `src/data/seed.ts:339` | `Practice & Test / Free PDFs Dock` | `Free PDFs` (or `Practice, test & free PDFs`) |
| `src/data/mindmaps/ch-01.json:54` | `Mirror Reflections & Invariance` | Keep NCERT-clear wording (or review shortening carefully) |

**Button hierarchy & box nesting:**
- Keep **one** primary green (`btn-primary`) button per screen.
  - Demote Header's **Sign in** button from `btn-primary` to a secondary/outline style (free learning requires no login).
  - Audit `HomePage`, `ChapterHubPage`, and `TestsPage` so inline actions (e.g., `Check answer`) use standard buttons rather than `btn-primary`.
- Flatten redundant nested card containers (`surface-card` inside `surface-paper`) and trim decorative pills/chips.

---

## Proposed PR Breakdown & Gate

0. **PR 0 — Trust fix (can be first commit of PR 1):**
   - Remove/replace fake `wa.me/910000000000` placeholder in `src/pages/TrustPage.tsx`.
   - Verify `support@framesutra.in` receives mail.
1. **PR 1 — P0: Chapter Hub & Home**
   - `src/pages/ChapterHubPage.tsx` (3 URL-synced tabs), delete empty `src/components/PracticeDesk.tsx` shell (non-empty fix list moves into Test tab)
   - `src/pages/HomePage.tsx` (compact price & trust strip), new `src/pages/ParentsPage.tsx`, `src/App.tsx` route + footer link
2. **User check gate (after PR 1, before PR 2):**
   - 3 students of class 8–10 can start a lesson and find the test without help.
3. **PR 2 — P1: Lesson, Tests, Profile, Classes**
   - `src/pages/LessonPlayerPage.tsx` (timestamps visible: first 4 + "Show all" + active one always visible; lesson list collapsed; no dup Prev/Next), `src/components/YouTubePlayer.tsx` (`onError` + load timeout fallback)
   - `src/pages/TestsPage.tsx` (compact list cards; detail view stays on `/tests/:packSlug`)
   - `src/pages/AccountPage.tsx` (minimal signed-out card only when no local data; fixed 3 tabs with collapsible Notes count in Progress)
   - `src/pages/CatalogPage.tsx` (single switch / Class 10 "Coming soon", grouped "Coming soon", no mobile `⌘K`)
4. **PR 3 — P2: Copy & Visual Calm**
   - Plain-language jargon swaps above (keeping NCERT math terms)
   - Single `btn-primary` per screen pass (`src/components/Header.tsx` + page actions)
   - Final 390×844 walkthrough confirming **Start**, **Notes**, and **Test** are each 1 tap away.

---

## Done When
- **Start**, **Notes**, and **Test** are each reachable in 1 tap.
- Home and Chapter Hub are roughly ~3 phone screens or less at 390×844.
- 3 students of class 8–10 can start a lesson and find the test without help (checked after PR 1).
