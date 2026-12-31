# Frame Sutra — Post-Deploy Go/No-Go Review (16 User Personas + 6 Professionals)

**Date:** 2026-12-31 17:06 UTC  
**Evidence:** 2 live deployment screenshots (`image.png`, `image_2.png`)  
**Panels:** 16 User Personas (8 Students, 4 Teachers, 4 Parents) + 6 Professionals (Social, Content, Canva, Figma, Google UX, Creative Dir)

---

# Go/No-Go Review: Q3 Curriculum UI Overhaul

**Status:** **GO** (with mandatory refinements)
**Reviewers:** 22 (16 Users, 6 Design/Product Professionals)

---

### 1. Vote Tally
| Fix | YES | YES_WITH_CHANGES | NO | Verdict |
| :--- | :---: | :---: | :---: | :--- |
| **A: PDF Metadata/Sync** | 19 | 3 | 0 | **GO** |
| **B: Chapter-Lesson Link** | 16 | 6 | 0 | **GO** |
| **C: Bite-sized Framing** | 17 | 5 | 0 | **GO** |

---

### 2. Panel A: User Demands (Students, Teachers, Parents)
*   **Trust & Accuracy:** Stale metadata (e.g., "Euclidean axioms" in Number Theory) is a "trust-killer." All summaries must be auto-validated against the active NCERT curriculum.
*   **Clutter Reduction:** The "4-button PDF mess" is the #1 source of anxiety. Users demand a single, unified "Free Study Kit" button.
*   **Mobile-First Flow:** On mobile, tapping a chapter must trigger an immediate, smooth scroll to the associated lesson list without requiring manual navigation.
*   **Psychological Safety:** "15 videos" is intimidating. Framing them as "Quick 8-12 min lessons" is essential to prevent student panic.

### 3. Panel B: Professional Refinements (Design/Product)
*   **Token Hygiene:** Eliminate "pill soup." Use a consistent, high-contrast purple pill style for metadata and a semantic `surface-active` token for the sticky panel.
*   **Accessibility:** All new labels must meet a **4.5:1 contrast ratio** (WCAG compliance) to ensure readability on low-end budget Android devices.
*   **Visual Hierarchy:** The sticky panel must use a soft, warm-gray left-accent border to anchor it to the active chapter, avoiding the "floating card" effect.
*   **Editorial Tone:** Replace technical jargon with brand-aligned, inviting micro-copy (e.g., "Quick 10-min lessons").

---

### 4. Merged Code-Change Blueprint

#### **Fix A: PDF & Metadata Cleanup**
*   [ ] **Purge:** Remove all legacy individual PDF buttons. Replace with a single, high-contrast "Free Study Kit" button.
*   [ ] **Sync:** Hard-code a validation script to ensure chapter summaries (e.g., Ch 03) match the current NCERT title.
*   [ ] **Logic:** Update the `lesson_counter` to display `[x/y]` only for active, published content; remove "15 videos" placeholders if the lesson list is empty.

#### **Fix B: Master-Detail Sticky Layout**
*   [ ] **Desktop:** Implement `position: sticky` on the right-hand lesson panel with a `top: 20px` offset.
*   [ ] **Visual Anchor:** Apply a `border-left: 4px solid var(--warm-gray-300)` to the active lesson panel to connect it visually to the selected chapter row.
*   [ ] **Mobile:** Implement an `onClick` event that triggers `element.scrollIntoView({ behavior: 'smooth' })` to the lesson list container immediately upon chapter selection.

#### **Fix C: Bite-Sized Framing**
*   [ ] **Copy:** Update all headers from "Bite-sized classroom lessons" to "Quick 10-min lessons."
*   [ ] **Badging:** Implement a consistent "One-Shot" purple pill style for time-estimate badges.
*   [ ] **Accessibility:** Run a contrast check on all new badges; ensure text color is `#FFFFFF` against the brand-purple background.
*   [ ] **Micro-copy:** Add a sub-header under the lesson list: *"Watching one video at a time is the best way to learn."*

---
**Execution Note:** *All changes must be verified against the design system's `surface-active` token before deployment to staging.*

---

## 5. Free-Tier Model Execution Audit
- **Successful Free-Tier Calls:** 7 / 7
- **Synthesizer:** `gemini-3.1-flash-lite`

| Pass | Model | Status | Latency (ms) |
|---|---|---|---:|
| `panelA_students_toppers` | `gemini-3-flash-preview` | `rate_limited_429` | 199 |
| `panelA_students_toppers` | `gemini-3.5-flash-lite` | `ok` | 3173 |
| `panelA_students_struggling` | `gemini-3.5-flash-lite` | `ok` | 3321 |
| `panelA_teachers` | `gemini-3.1-flash-lite` | `http_503` | 836 |
| `panelA_teachers` | `gemini-3.5-flash-lite` | `ok` | 4701 |
| `panelA_parents` | `gemini-3.5-flash-lite` | `ok` | 5022 |
| `panelB_pros_brand_design` | `gemini-3.5-flash-lite` | `http_503` | 1019 |
| `panelB_pros_brand_design` | `gemini-3.6-flash` | `error` | 45055 |
| `panelB_pros_brand_design` | `gemini-3.8-flash` | `http_503` | 43735 |
| `panelB_pros_brand_design` | `gemma-4-26b-a4b-it` | `error` | 45055 |
| `panelB_pros_brand_design` | `gemma-4-31b-it` | `http_503` | 14154 |
| `panelB_pros_brand_design` | `gemini-3.1-flash-lite` | `ok` | 2455 |
| `panelB_pros_systems_ux` | `gemini-3-flash-preview` | `rate_limited_429` | 72 |
| `panelB_pros_systems_ux` | `gemini-3.5-flash-lite` | `http_503` | 1263 |
| `panelB_pros_systems_ux` | `gemini-3.1-flash-lite` | `ok` | 2730 |
| `gate_synthesis` | `gemini-3.1-flash-lite` | `ok` | 3063 |
