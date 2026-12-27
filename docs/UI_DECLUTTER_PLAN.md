# UI Declutter Plan (Draft for Review)

> **Status:** Draft — plan only, no code changes started yet.  
> **Source feedback:** [`docs/UI_DECLUTTER.md`](./UI_DECLUTTER.md) (audited on `8ac6ca1` at 390×844, signed out).  
> **Codebase verified against:** `main` (`54d6be3`, which includes PR #2 watch history/auto-complete and PR #3 chapter-driven mind maps for Ch 1 & Ch 2).

**North star:** A class 8–10 student should know what to tap within 5 seconds. Home and Chapter Hub should each fit in ~3 phone screens or less (390×844).

---

## Scope Decisions & Caveats

Items below reflect what we verified in the current code and where we recommend small adjustments so we declutter without losing useful functionality or stranding returning users.

### P0 — Do First

#### 1. Chapter Hub (`src/pages/ChapterHubPage.tsx`, `src/components/PracticeDesk.tsx`)
- **Structure:** Switch to 3 tabs: **Lessons** (default), **Notes**, **Test**.
- **Header card:** Keep chapter title, one progress bar, and one **Start L01 / Resume** primary button.
- **Remove:**
  - The 3 Watched / Practised / Tested triad boxes in the header.
  - The "0 of 6 concepts mastered" block row in `PracticeDesk.tsx`.
  - The dead **"Upload handwritten sheet"** ("Coming soon") card in `PracticeDesk.tsx`.
  - The empty **"15-min fix list"** state when there are no missed questions.
- **Move:**
  - Lesson path (`SubwaySpine`) to the top of **Lessons**.
  - `FoldedMindMap` (now rendered for both Ch 1 and Ch 2 after PR #3) + free/paid PDFs into **Notes**.
  - Test pack (`SpecimenPaywall`) into **Test**.
- **Keep (quietly, out of the hero):**
  - **Non-empty fix list:** Only render when a student has missed questions from a test (`toFix.length > 0`), inside **Test** or as a compact strip above **Lessons**.
  - **Learn / Revise toggle:** Inside the **Lessons** tab.
  - **Print chapter kit:** Subtle action inside **Notes**.
  - **How this was checked:** Quiet link/button at the bottom of the header or tab panel (keeps `VerificationDrawer` accessible).

#### 2. Home (`src/pages/HomePage.tsx` + new `src/pages/ParentsPage.tsx`)
- **Signed-out view (`STATE A`) — keep only:**
  - Headline + short value line
  - **Try free chapter** CTA
  - Class picker (`Class 9` / `Class 10`)
  - 10-second inline sample question
  - Subtle link to **For parents** (pricing, weekly snapshot, FAQ)
- **Remove from Home top / signed-out page:**
  - Student / Parent toggle
  - Maths / Science guide toggle
  - Large `DeskAvatar` vignette card in the hero
  - `study-loop` strip
- **Move to a new `/parents` page (`ParentsPage.tsx`):**
  - Pricing comparison table (Free vs ₹79/chapter)
  - Sample weekly parent snapshot
  - "Why Frame Sutra is different" proof rows
  - FAQ (`<details>`)
  - Trust/refund/contact links
- **Keep returning/signed-in view (`STATE B`):**
  - Already focused on Continue Watching, Today's Plan, and active chapter path.
  - Apply the same declutter rule: hide the empty "Weak spots to fix" placeholder until the student has taken a test.
- **Routing / nav:** Add `/parents` route in `src/App.tsx` and link it from the footer (and a quiet hero link on signed-out Home).

---

### P1 — Next Pass

#### 3. Lesson Player (`src/pages/LessonPlayerPage.tsx`, `src/components/YouTubePlayer.tsx`)
- **Order:** Video player → title + short metadata → **Mark complete & next**.
- **Remove:**
  - Duplicate top `Prev / Next` button row (keep the `← Ch 01` back link at the top and **Mark complete & next** below the video).
  - Always-visible "If the embedded player doesn't load on restricted networks…" fallback bar.
- **Prerequisite before hiding fallback text:**
  - `YouTubePlayer.tsx` currently has no `onError` handler or load timeout. Wire `onError` (and optionally a load timeout) so restricted networks still get the **Open on YouTube** escape hatch when playback fails.
- **Collapse by default:**
  - `queueOpen` (currently defaults to `true` at line 72) → collapsed on mobile.
  - Timestamps panel → collapsed/expandable by default instead of expanded list.

#### 4. Tests (`src/pages/TestsPage.tsx`, `src/components/SpecimenPaywall.tsx`)
- **List view (`/tests`):**
  - Explain the ₹79 price and pack contents **once** at the top.
  - Render one compact card per chapter: chapter name, price (or Unlocked badge), and **Try free question** / **Start test** button linking to `/tests/:packSlug`.
- **Detail view (`/tests/:packSlug`):**
  - Keep the full `SpecimenPaywall` (embedded sample question + unlock dialog) so nothing is lost when a student clicks into a specific pack.

#### 5. Profile (`src/pages/AccountPage.tsx`)
- **Signed out:** Short-circuit immediately to a clean card with **Sign in with Google** and **Start Chapter 1** only. No 5-tab shell, `0 day streak`, `2 grace days left`, librarian avatar card, empty badges, or parent report.
- **Signed in — cut 5 tabs to 3:** **Progress**, **Tests**, **Settings**.
  - **Preserve existing user data:** Fold **My Notes** into **Progress** (show only when `lessonNotes.length > 0`, or behind a compact toggle). Fold **Packs & PDFs** into **Tests**.
  - **Preserve deep links:** Map legacy `?tab=attempts` / `?tab=packs` / `?tab=pdfs` → `tests`, and `?tab=notes` → `progress`.
  - **Hide until there is data:** Streak pill, grace days copy, badges grid, parent report, and weak topics section.

#### 6. Classes (`src/pages/CatalogPage.tsx`, `src/components/Header.tsx`)
- **Filters:** Replace the 3 filter rows (Class, Subject, Availability) with a single **Class 9 / Class 10** switch (re-introduce Subject filter once Science has published chapters).
- **Search / `⌘K`:**
  - Remove the duplicate `Search lessons (⌘K)` button on `CatalogPage` (search is already in the header).
  - Hide `⌘K` keyboard shortcut hints on mobile/narrow viewports.
- **Coming soon chapters:** Group unpublished chapters into one compact list below published chapters (keeping the `Notify me` button accessible).

---

### P2 — Words & Visual Calm

Verified verbatim matches in the current repo:

| File | Current | Replace with |
|---|---|---|
| `src/data/seed.ts:1419` | `Deterministic auto-scored test + worked solution PDFs + remediation timestamps` | `Test with instant score + worked solution PDFs + video links for mistakes` |
| `src/components/FoldedMindMap.tsx:83` | `Tactile Folded Revision Sheet` | `Revision sheet` |
| `src/data/mindmaps/ch-01.json:54` | `Mirror Reflections & Invariance` | `Mirror reflections` |
| `src/data/seed.ts:339` | `Practice & Test / Free PDFs Dock` | `Free PDFs` (or `Practice, test & free PDFs`) |

**Button hierarchy & box nesting:**
- Keep **one** primary green (`btn-primary`) button per screen.
  - Demote Header's **Sign in** button from `btn-primary` to a quieter secondary/outline style so it doesn't compete with the page CTA on every route.
  - Audit `HomePage`, `ChapterHubPage`, and `TestsPage` so secondary/inline actions (e.g., `Check answer`) use standard buttons rather than `btn-primary`.
- Flatten redundant nested card containers (`surface-card` inside `surface-paper` where spacing/dividers suffice) and trim decorative pills/chips.

---

## Proposed PR Breakdown

1. **PR 1 — P0: Chapter Hub & Home**
   - `src/pages/ChapterHubPage.tsx`, `src/components/PracticeDesk.tsx`
   - `src/pages/HomePage.tsx`, new `src/pages/ParentsPage.tsx`, `src/App.tsx` route + footer link
2. **PR 2 — P1: Lesson, Tests, Profile, Classes**
   - `src/pages/LessonPlayerPage.tsx`, `src/components/YouTubePlayer.tsx` (`onError` fallback)
   - `src/pages/TestsPage.tsx` (compact list cards; detail view stays on `/tests/:packSlug`)
   - `src/pages/AccountPage.tsx` (signed-out fast path + 3 tabs with data & query-param preservation)
   - `src/pages/CatalogPage.tsx` (single class switch, grouped "Coming soon", no mobile `⌘K`)
3. **PR 3 — P2: Copy & Visual Calm**
   - Plain-language string replacements above
   - Single `btn-primary` per screen pass (`src/components/Header.tsx` + page actions)
   - Final 390×844 layout & scroll-depth check against the ≤ 3 phone screens goal

---

## Open Questions for Review

Before starting implementation, please confirm:

1. **Dedicated `/parents` page:** OK to move pricing, sample parent report, "Why different", and FAQ off Home into `/parents` (with a quiet link from Home + footer)?
2. **Non-empty data in P0/P1:** OK to keep the fix list (when non-empty), user notes, and unlocked PDFs tucked into the reduced tabs rather than deleting them?
3. **Header `Sign in` button:** OK to demote it from green (`btn-primary`) to an outline/secondary button so there is only one green button per screen?
4. **Lesson Player `YouTubePlayer` error handling:** OK to add `onError` detection in `YouTubePlayer.tsx` before hiding the "Open on YouTube" fallback text?
5. **Classes Subject filter:** OK to hide the Maths/Science filter until Class 9/10 Science chapters are published?

---

## Review Feedback (Claude, 28 Dec 2026)

Checked against `main` (`54d6be3`). Overall: **approve, with the changes below.**

### Change before coding
1. **Signed-out Profile would hide guest data.** Progress, watch history and notes are saved locally without sign-in. Show the simple sign-in card only when there is no local data; otherwise show the Progress view with a sign-in prompt. (`UI_DECLUTTER.md` suggested the simple card for everyone; that was wrong.)
2. **Placeholder WhatsApp number is in the code.** `TrustPage.tsx:122` links to `wa.me/910000000000`. Remove it or use a real number, in PR 1. Also confirm `support@framesutra.in` receives mail.
3. **Chapter Hub Test tab repeats itself.** `PracticeDesk` ("Solve in app") and `SpecimenPaywall` both sell the same test. Keep one.
4. **Keep tabs in the URL** (`?tab=notes`), so Back, refresh and shared links work.
5. **Do not hide timestamps fully.** Jumping to the exact moment is the main selling point. Show 3, then "Show all", with the current one always visible.

### Smaller points
- `seed.ts:1418`: "Coordinates Mastery Pack" → "Coordinates Test Pack".
- "Recall Mode" → "Hide answers".
- No Class 10 chapters appear on Classes today. Hide the class switch until they do, or label Class 10 "Coming soon".
- Add to "Done when": 3 students of class 8–10 can start a lesson and find the test without help. Try this after PR 1, before PR 2.

### Answers to open questions
1. `/parents` page: **Yes.** Keep one line with the ₹79 price and a parents link on Home.
2. Keep non-empty data in reduced tabs: **Yes**, including for guests.
3. Quieter header Sign in: **Yes.**
4. `onError` before hiding fallback: **Yes.** Add a load timeout too, since a blocked network may never fire `onError`.
5. Hide Subject filter: **Yes.**
