# Frame Sutra — 48-Persona Micro-UX Review: Continue Watching & One-Shot Cards

> **Panel:** 48 personas across 8 cohorts (`thinkingLevel: "high"`) · **HTTP 429s:** `0`

# 48-Persona Micro-UX Synthesis: Continue Watching & One-Shot Cards

### 1. Exact Vote Tallies (Out of 48 Personas)
*   **Q1 (Play Action):** `PLAY_ON_THUMB` – **44/48** | `KEEP_RESUME_TEXT` – **4/48** (requested exclusively by Indian Parents for literal text clarity).
*   **Q2 (Time Cue):** `ONLY_TIME_LEFT` – **48/48 (Unanimous)**. Eradicates technical system noise ("Paused @ 00:12") in favor of goal-driven motivation ("1m left").
*   **Q3 (Metadata):** `CHIP_PLUS_CHAPTER_NAME` – **48/48 (Unanimous)**. Rejects robotic database codes (`Ch 01 · L08`) for human-readable chapter names.
*   **Chip Placement:** `above_title` – **36/48** | `top_left_of_thumb` – **12/48**.
*   **One-Shot Application:** **48/48 (`true`)**. Unanimous consensus to deploy this exact minimal pattern to One-Shot Express Revision cards.

---

### 2. Final Winning Card Blueprint
Both *Continue Watching* and *One-Shot Express Revision* cards share this streamlined, high-clarity hierarchy:

1.  **Thumbnail Area (16:9 / 1:1):**
    *   Subtle dark scrim (30% opacity) for visual depth.
    *   **Center:** High-affordance Play Icon (`PLAY_ON_THUMB`) housed in a frosted-glass pill.
    *   **Bottom-Right Overlay:** Minimalist duration badge (`ONLY_TIME_LEFT`, e.g., `1m left`).
2.  **Metadata Row (`above_title`):**
    *   Compact subject badge (e.g., `Maths · Grade 9`) establishing instant context.
3.  **Primary Title (Chapter Name):**
    *   Human-readable topic title in bold typography (e.g., `Chapter 1: Number Systems`).
4.  **Secondary Subtitle (Card Intent):**
    *   Action-oriented descriptor (e.g., `Practice, test & free PDFs` or `Rapid Revision Notes`).

---

### 3. WCAG & Accessibility Guardrails
*   **Descriptive Screen Readers (`aria-label`):** The entire interactive card wrapper must utilize an explicit aria label to prevent screen reader confusion:  
    `aria-label="Resume Chapter 1: Number Systems, 1 minute remaining"`
*   **Contrast Ratios:** All text elements and metadata chips must maintain a minimum **4.5:1** contrast ratio against their respective background fills.
*   **Touch Targets:** The central play trigger and card boundary must maintain a minimum interactive hit area of **48×48px** to support low-end mobile hardware and motor-accessibility needs.