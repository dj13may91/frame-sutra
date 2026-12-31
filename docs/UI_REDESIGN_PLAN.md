# Frame Sutra — UI Redesign & Automatic Metadata/PDF Sync Plan

**Status:** Draft for 5-Iteration 22-Persona Free-Model Review  
**Date:** December 31, 2026  
**Live App Baseline:** `src/pages/HomePage.tsx`, `CatalogPage.tsx`, `ChapterHubPage.tsx`, `LessonPlayerPage.tsx`, `OnboardingDialog.tsx`, `AccountPage.tsx`, `src/data/seed.ts`

---

## 1. Current Problems Identified (User Feedback + Live Audit)

1. **Bloated Landing Page (`HomePage.tsx`):**
   - Currently has 5 heavy marketing/brochure sections (2-column Bento Hero + CoordinatePlotPreview, Today's Plan/Weak Spots, 3-Column Feature Strip, Explore Chapters Grid, Quick Concept Check, Free Forever vs Optional Test Pack).
   - Forces students to scroll past marketing cards instead of immediately seeing **Class → Subject → Chapters → Lessons**.
2. **4 Clicks to Play a Lesson (High Drop-Off Risk):**
   - Current flow: `Home` → (1) click `Browse Chapters` or `Start Ch 1` → (2) click `Open Chapter` → (3) click a lesson in `ChapterHubPage` → (4) click Play on the YouTube facade in `LessonPlayerPage`.
   - Students arriving from YouTube (`@framesutrastudy`) expect playback in **1–2 taps**, not 4.
3. **Critical Study Panels Collapsed by Default (`LessonPlayerPage.tsx`):**
   - `showAllTimestamps` defaults to `false` (hiding all timestamps beyond the first 4 behind a "Show more" toggle).
   - `queueOpen` defaults to `false` (hiding the chapter's lesson list behind a collapsed drawer).
   - Both the **lesson list** and **timestamp list** are the most critical navigation tools for students and teachers and must be **always expanded**.
4. **Stale Metadata & Hardcoded Outdated PDF Links (`src/data/seed.ts`):**
   - UI still references `@motionpadhai` instead of `@framesutrastudy`.
   - `seed.ts` only publishes Ch 1 + partial Ch 2 and lists Ch 3 as *"Geometry of Lines, Angles & Symmetry (Upcoming)"*, whereas live YouTube `@framesutrastudy` already has **30 public playlists and 40 unique public videos** including Ch 1 (full), Ch 2 (L01–L10 + One-Shot), Ch 3 (*The World of Numbers*, L01–L10), and One-Shots for Ch 5, Ch 9, Ch 10, Ch 11, Ch 12, Ch 13, Ch 14, plus Class 10 Maths Ch 1–10 playlists.
   - PDF links in `RESOURCES` are hardcoded to old individual Google Drive file URLs, whereas the live YouTube video descriptions now contain updated **Google Drive folder links** (and updated file links) per chapter.
5. **Theme Discoverability (Signup + Settings):**
   - Default warm-paper light theme works well, and Dark/System/Light exists in `AccountPage` → Settings, but students do not discover it at signup/onboarding.

---

## 2. Proposed Redesign & Architecture

### A. Streamlined Landing Page: Interactive Study Launcher (≤ 2 Clicks to Play)
- Replace the bloated 5-section brochure on `/` with a focused **Study Launcher**:
  1. **Compact Top Strip (Above the Fold):**
     - Returning users: 1-click **Resume `<Lesson>`** pill + streak badge.
     - First-time users: concise 1-line value prop (`Visual NCERT Maths & Science in Hinglish · Free Videos & PDFs`) + instant search (`⌘K`).
  2. **Unified Inline Hierarchy Selector (Class → Subject → Chapter → Lesson):**
     - **Row 1 (Class + Subject pills):** `[Class 9] [Class 10]` + `[Maths] [Science]` — pre-selected to the student's class (default `Class 9 · Maths`), so **0 clicks** are needed for the majority of visitors.
     - **Row 2 (Live Chapters rail/accordion):** Compact chapter selector showing all live published chapters (Ch 1, Ch 2, Ch 3, Ch 5, Ch 9–14 One-Shots) with progress badges and **1-click "Play L01" / "One-Shot" / "PDFs"** actions right on the card.
     - **Row 3 (Always-Expanded Lesson List for Selected Chapter):** Clicking a chapter immediately reveals its full lesson list right below (or side-by-side on desktop) — clicking any lesson goes straight to `/watch/:slug?autoplay=1` and **starts playing immediately** (eliminating the extra facade click when coming from an intentional lesson click).
     - **Result:** **1 click** to play any lesson in the default chapter, **2 clicks** to switch chapter and play any lesson.
  3. **Move Secondary Brochure Sections Off the Landing Fold:**
     - Move "Free Forever vs Optional Test Pack" and "How Frame Sutra Works" to `/parents` and `/about` (linked cleanly from the footer/nav), keeping `/` 100% focused on studying.

### B. Always-Expanded Lesson List & Timestamps (`LessonPlayerPage.tsx`)
- **Desktop Layout (2-column split):**
  - **Left (65%):** Video Player (auto-activates immediately on lesson navigation, no extra facade tap required) + compact action bar (Complete & Next, Free Chapter PDFs button, Dark/Light quick toggle) + **Always-Expanded Timestamp List** directly below the video (every timestamp visible, NCERT exercise badges highlighted, 1-click seek).
  - **Right (35% sticky sidebar):** **Always-Expanded Chapter Lesson List** (all lessons L01…L10 + One-Shot visible with completion ticks, durations, and active highlight) + compact tab switch for personal Timestamp Notes & Chapter PDFs.
- **Mobile Layout (390px):**
  - Sticky top video player (16:9) → immediately below: **Always-Expanded Timestamps** (scrollable/clean compact rows with NCERT exercise pills) followed by **Always-Expanded Chapter Lesson List** (no hidden `queueOpen=false` or `showAllTimestamps=false` toggles).

### C. Automatic Metadata & PDF Link Sync (Zero Hardcoded Stale Links)
- **Single Source of Truth (`src/data/catalog.generated.json` + automated sync):**
  1. Add a repeatable sync script (`scripts/sync_catalog_from_youtube.py`) that uses YouTube Data API v3 (`@framesutrastudy`) to pull:
     - Public playlists & chapters (Class 9 & Class 10),
     - Public video IDs, titles, durations, and parsed timestamp chapters (`chapters_json`) from video descriptions,
     - **Canonical Google Drive folder/file PDF links** directly from each chapter's video descriptions (preferring the latest updated folder/file URLs).
  2. **Automatic Refresh:**
     - Run `sync_catalog_from_youtube.py` via a scheduled GitHub Action (daily / on-demand workflow_dispatch) that commits updated `src/data/catalog.generated.json` (or serves `/api/catalog` with in-memory TTL cache in `server.js` when YouTube/Drive credentials are configured, falling back seamlessly to `catalog.generated.json`).
  3. **Smart Drive Folder & File Handling in `PdfViewerDialog.tsx`:**
     - Support both direct Drive file preview (`/file/d/{id}/preview`) AND Drive folder links (`/drive/folders/{id}` → clean "Open Chapter PDFs Folder" card + embedded folder grid/list preview) so changing a PDF inside a Drive folder **automatically reflects in the UI with zero code changes**!
  4. Update brand handle from `@motionpadhai` → `@framesutrastudy` across `App.tsx`, `seed.ts`, and `TrustPage.tsx`.

### D. Theme Preference at Signup/Onboarding + Settings
- Add a visual **Appearance / Theme picker** (`Paper Light (Default)` · `Night Slate (Dark)` · `Match Device`) directly inside `OnboardingDialog.tsx` (shown on first signup / "Personalise study plan") with a live instant preview as they tap, plus a clear note: *"You can change this anytime in Profile → Settings."*
- Keep the explicit Theme selector in `AccountPage.tsx` (`?tab=settings`) AND add a clear **Settings** entry in the header/profile menu so students always know where to find it.
