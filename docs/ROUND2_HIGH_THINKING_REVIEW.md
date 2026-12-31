# Frame Sutra — Round 2 High-Thinking Review (16 Users + 6 Professionals)

# Decision Memo: UI/UX Refresh Strategy
**Status:** Approved for Implementation  
**Reviewer Cohort:** 22 (Students, Teachers, Parents, UX/Design Experts)

---

### 1. Verdict Table
| Feature | Decision | Impact |
| :--- | :--- | :--- |
| **Watch Lesson Label** | **YES** | Eliminates "click-and-hope" anxiety. |
| **Desktop Width** | **1280px** | Optimal breathing room; prevents truncation. |
| **Profile Dropdown** | **YES** | Consolidates navigation; removes "ghost" UI. |
| **Theme/Plan Visibility** | **YES** | Upgrades hidden controls to visible pill UI. |
| **Color Palette** | **YES** | Shifts to crisp Alabaster (#f8f8f6). |

---

### 2. Implementation Specifications

#### **A. Visual Foundation**
*   **Canvas Background:** `#f8f8f6` (Soft Warm Alabaster)
*   **Card Background:** `#ffffff` (Pure White)
*   **Rationale:** Eliminates the "muddy" yellow-beige tint of the previous #f5f2eb while retaining eye-comfort for long sessions.

#### **B. Layout Strategy**
*   **Max-Width:** `1280px`
*   **Constraint:** Do not introduce a 3rd-column widget. Use the extra horizontal space to allow the dual-column Chapter/Lesson lists to breathe.

#### **C. Component: Remediation Watch Button**
*   **Format:** `▷ Watch [LessonID]: [Title] · [Duration]`
*   **Example:** `▷ Watch L04: Distance Between Two Points · 06:04`
*   **Rationale:** Provides instant content confidence; critical for students and teachers verifying alignment before navigation.

#### **D. Component: Profile Dropdown & Navigation**
*   **Trigger:** Top-right profile avatar.
*   **Dropdown Items:**
    *   Study Plan Shortcuts
    *   Theme Switcher (Daylight / Night Slate / Graph Notebook)
    *   Account Settings
*   **Theme/Plan Visibility:** Move from "ghost" buttons to a visible **Pill Control** in the header for rapid mode-switching.

---

### 3. Key Rationale
*   **Cognitive Load Reduction:** The consensus across all panels (especially students and parents) is that "ghost" UI elements and ambiguous buttons create friction. Surfacing full context on buttons and consolidating navigation into a standard dropdown builds trust and usability.
*   **Professionalism & Clarity:** The shift to Alabaster (#f8f8f6) is universally supported by the design experts and teachers. It provides a cleaner, more modern aesthetic that improves whiteboard projection quality and reduces visual fatigue.
*   **The "Goldilocks" Width:** 1280px is the unanimous choice for the desktop container. It is wide enough to prevent title truncation and cramped layouts, but narrow enough to avoid the "distraction-heavy" clutter associated with 3rd-column widgets.

---

## Free-Tier High-Thinking Model Audit

| Pass | Model | Thinking | Thought Tokens | Status | Latency (ms) |
|---|---|---|---:|---|---:|
| `r2_panelA_students_toppers` | `gemini-3.5-flash-lite` | `high` | 1399 | `ok` | 5287 |
| `r2_panelA_students_struggling` | `gemini-3.1-flash-lite` | `high` | 0 | `http_503` | 2230 |
| `r2_panelA_students_struggling` | `gemini-3-flash-preview` | `high` | 0 | `rate_limited_429` | 88 |
| `r2_panelA_students_struggling` | `gemini-3.5-flash-lite` | `high` | 0 | `http_503` | 1605 |
| `r2_panelA_students_struggling` | `gemini-3.6-flash` | `high` | 1892 | `ok` | 11746 |
| `r2_panelA_teachers` | `gemini-3.6-flash` | `high` | 0 | `error` | 60071 |
| `r2_panelA_teachers` | `gemini-3.8-flash` | `high` | 0 | `error` | 60070 |
| `r2_panelA_teachers` | `gemma-4-26b-a4b-it` | `high` | 0 | `http_503` | 1526 |
| `r2_panelA_teachers` | `gemini-3.5-flash-lite` | `high` | 1295 | `ok` | 6253 |
| `r2_panelA_parents` | `gemini-3.1-flash-lite` | `high` | 1210 | `ok` | 4739 |
| `r2_panelB_pros_brand_design` | `gemini-3-flash-preview` | `high` | 0 | `rate_limited_429` | 71 |
| `r2_panelB_pros_brand_design` | `gemini-3.5-flash-lite` | `high` | 1070 | `ok` | 6384 |
| `r2_panelB_pros_systems_ux` | `gemini-3.5-flash-lite` | `high` | 1074 | `ok` | 3369 |
| `r2_synthesis` | `gemini-3.1-flash-lite` | `high` | 1089 | `ok` | 6548 |
