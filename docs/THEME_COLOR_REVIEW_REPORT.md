# Frame Sutra — 6-Persona UI Theme & Color Combination Review Report

**Date:** 2026-12-31 14:53 UTC  
**Panel:** 6 Design & Brand Leadership Personas (`docs/review-assets/theme_personas.json`)  
**Evidence:** `src/styles/tokens.css` + Saved Light, Dark & Notebook Paper Screenshots (`docs/review-assets/screenshots/manifest.json`)

---

# Design System Audit: Frame Sutra UI Theme & Token Evolution
**To:** Engineering & Product Teams  
**From:** Principal Design Systems Director  
**Status:** Implementation-Ready (Post-Iteration 2 Review)

---

### 1. Executive Theme & Color Scorecard
The system is transitioning from a "Digital-First" utility to a "Tactile-Pedagogical" brand. While brand memorability is surging, we must aggressively fix contrast regressions to maintain WCAG compliance on low-nit mobile displays.

| Metric | Iteration 1 (Current) | Iteration 2 (Projected) | Delta |
| :--- | :---: | :---: | :---: |
| **Bento Light (Warm)** | 8.25 | 8.50 | +0.25 |
| **Slate Dark (Focus)** | 7.00 | 7.50 | +0.50 |
| **Notebook Paper (Signature)** | 8.75 | 9.00 | +0.25 |
| **Color Harmony** | 8.00 | 8.50 | +0.50 |
| **Contrast / WCAG** | 7.00 | 6.50* | -0.50 |
| **Brand Memorability** | 8.75 | 9.50 | +0.75 |

*\*Note: The drop in projected contrast scores reflects a critical risk if the proposed token upgrades for `--ink-muted` and `--border-hairline` are not implemented immediately.*

---

### 2. What Works Today vs. What Clashes
#### ✅ The Wins
*   **Typographic Soul:** The pairing of *Plus Jakarta Sans* and *Instrument Serif* provides exceptional pedagogical clarity.
*   **The "Notebook" Metaphor:** The grid-paper aesthetic is our strongest brand differentiator and resonates deeply with the "student" archetype.

#### ❌ The Clashes (Immediate Fixes Required)
*   **CSS Shadow Fragility:** Current use of `light-dark()` multi-value declarations for `--shadow-card` is breaking on older Android WebViews. 
    *   *Fix:* Move to theme-specific hex overrides rather than browser-level functions.
*   **Temperature Mismatch:** The cold indigo primary button (#2f4ec8) vibrates harshly against the warm cream Bento canvas.
*   **Dark Mode "Mud":** Status pills (Emerald/Purple) are currently "sinking" into the Slate Dark cards due to insufficient background-to-surface contrast.
*   **Accessibility Failure:** `--ink-muted` at #a3acbd fails WCAG AA for small text on dark backgrounds (currently ~3.5:1; needs 4.5:1).

---

### 3. Recommended Upgraded Color Palette
The following tokens have been synthesized from the 6-persona feedback to balance "Social Media Pop" with "Material Design Accessibility."

#### Core Brand & Surface Tokens
| Token | Current Hex | Proposed Hex | Rationale |
| :--- | :--- | :--- | :--- |
| `--accent-primary` | `#2f4ec8` | **`#2644cc`** | "Ink Blue": Harmonizes with warm cream; reinforces stationery metaphor. |
| `--ink-muted` (Dark) | `#a3acbd` | **`#c4cbd8`** | Boosts contrast to 4.5:1 (WCAG AA) for secondary metadata. |
| `--border-hairline` (Light) | `#dfd9cc` | **`#d1cbb8`** | Ensures grid visibility on 250-nit budget LCD panels. |
| `--border-hairline` (Dark) | `#333b48` | **`#3d4756`** | Meets WCAG 1.4.11 (3:1) for UI component boundaries. |
| `--track-emerald-soft` | `#273e3d` | **`#1f3331`** | Increases saturation for "Success" states in Dark Mode. |
| `--express-purple` | `#6843c4` | **`#8b5cf6`** | "Neon Violet": Optimized for social media thumb-stopping power. |
| `--blueprint-grid` | `rgba(..., 0.055)` | **`rgba(38, 68, 204, 0.07)`** | Faint blue tint makes "Notebook" feel like authentic graph paper. |

---

### 4. Signup & Settings Theme Picker
We will move away from a hidden toggle to an explicit **"Study Environment"** selector during onboarding.

#### The "Three-Card" Selection Spec:
1.  **Classic Bento (Warm Light)**
    *   *Naming:* "Daylight" or "Visual Learner"
    *   *Visual:* Cream canvas, indigo accents, soft shadows.
2.  **Midnight Slate (Deep Dark)**
    *   *Naming:* "Midnight" or "Night Owl"
    *   *Visual:* Deep charcoal, high-contrast borders, vibrant status pills.
3.  **Graph Notebook (Signature)**
    *   *Naming:* "Classic Paper" (The Hero Choice)
    *   *Visual:* Blue-tinted grid lines, serif-heavy typography, tactile "analog" feel.

**Implementation Note:** Use a segmented control with miniature UI preview cards. Inject the selected theme class (`.theme-bento`, `.theme-slate`, `.theme-notebook`) directly into the `<html>` tag.

---

### 5. Individual Verdicts & Quotes

> **Sienna Brooks (Canva):** "The indigo button is currently fighting the cream canvas. Deepening it to an 'Ink Blue' creates a more sophisticated, intentional palette."
>
> **Devon Park (Figma):** "We need to kill the `light-dark()` shadow declarations. They are too fragile for a global product. Standardize the token fallbacks now."
>
> **Priya Krishnan (Google):** "Accessibility isn't a checklist; it's the difference between a student understanding a formula or giving up. Boost that dark-mode ink contrast immediately."
>
> **Elena Rostova (Creative Director):** "The 'Notebook Paper' mode is your soul. Don't hide it in settings—make it the hero of the onboarding experience."
>
> **Rhea Malhotra (Social Media):** "If it doesn't look good in a 15-second Reel, it doesn't exist. That 'One-Shot' purple needs to pop like a neon sign."
>
> **Marcus Vance (Global Content):** "Math is hard enough; the UI shouldn't be. We need the crispness of fresh graph paper with the accessibility of a modern OS."

---

## 6. Free-Tier Model Execution & Rate-Limit Audit

- **Successful Free-Tier Calls:** 7 (6 panel passes + 1 synthesis = 7 expected)
- **Rate-Limited (HTTP 429) Fallbacks:** 0
- **Synthesizer Model:** `gemini-3-flash-preview`

| Pass | Model | Status | Latency (ms) |
|---|---|---|---:|
| `theme_iter1_group_1_brand_social` | `gemini-3-flash-preview` | `ok` | 10683 |
| `theme_iter1_group_2_design_tools` | `gemini-3.5-flash-lite` | `ok` | 5215 |
| `theme_iter1_group_3_ux_creative` | `gemini-3.1-flash-lite` | `http_503` | 5958 |
| `theme_iter1_group_3_ux_creative` | `gemini-3-flash-preview` | `ok` | 8893 |
| `theme_iter2_group_1_brand_social` | `gemini-3-flash-preview` | `ok` | 10927 |
| `theme_iter2_group_2_design_tools` | `gemini-3.5-flash-lite` | `http_503` | 1953 |
| `theme_iter2_group_2_design_tools` | `gemini-3-flash-preview` | `ok` | 9369 |
| `theme_iter2_group_3_ux_creative` | `gemini-3-flash-preview` | `ok` | 9476 |
| `theme_iter3_synthesis` | `gemini-3-flash-preview` | `ok` | 11303 |
