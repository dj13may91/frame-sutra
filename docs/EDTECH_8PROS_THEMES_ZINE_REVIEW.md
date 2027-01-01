# Frame Sutra — 8-Pro Review: Themes (Day vs Paper vs Dark), Graphic Zine, Clickable 3-Step Strip & For Parents Placement

# Executive Report: Consumer EdTech UI/UX Optimization

Synthesizing insights from 8 elite Consumer EdTech and Design leaders (Khan Academy, Duolingo, Apple, Linear, Coursera, Spotify, and Google NBU alumni), this report delivers decisive architectural recommendations for your platform.

---

### 1. Theme Differentiation (Q1)
**Diagnosis:** Day and Paper currently feel identical due to weak canvas deltas and sterile backgrounds. Paper must simulate physical parchment through warm undertones and grid lines, while Night mode must leverage OLED-first true darks over muddy grays.

| Theme | Canvas (`bg_canvas`) | Card (`bg_card`) | Primary Ink (`ink_primary`) | Accent (`accent_primary`) | Texture / Feel |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Day Clean** | `#F8FAFC` | `#FFFFFF` | `#0F172A` | `#2563EB` | Crisp, airy Apple-esque studio light; high-focus contrast. |
| **Paper Notebook** | `#F4F0EA` | `#FCFBF9` | `#1C1917` | `#1D4ED8` | Warm physical parchment with subtle 16px sepia grid & red margin rule. |
| **Night Midnight** | `#090D16` | `#111827` | `#F8FAFC` | `#3B82F6` | True OLED obsidian dark mode; zero muddy grays, electric cobalt accents. |

---

### 2. Clickable Hero 3-Steps (Q2)
* **Verdict:** **HYBRID**
* **Rationale:** Static blocks create dead-end frustration. Transforming steps into interactive micro-destinations proves value instantly without sacrificing the primary hero CTA.
* **Exact Destinations:**
  1. *Step 1 (10-min Lessons):* Deep-links directly to Chapter 1 video player (L01: Why Coordinates).
  2. *Step 2 (Targeted Revision):* Triggers a 5-minute diagnostic test modal.
  3. *Step 3 (Mindmaps & PDFs):* Opens a resource drawer with interactive mind maps and downloadable PDFs.
* **Separate Pages?** **NO.** Keep users in-context using modals, drawers, and smooth-scroll anchors to ensure zero-latency 4G performance.

---

### 3. "For Parents" Placement (Q3)
* **Recommended Location:** Separated right-side utility anchor in the top header, positioned immediately to the left of the "Sign in" button (completely isolated from primary student navigation pills).
* **Exact Visual Style:** A ghost/outline pill with a neutral soft emerald border, smaller typography, and a subtle shield/user icon. Never use a filled primary state.
* **Why It Works:** Clears student nav clutter, eliminates active-tab ambiguity, and provides an immediate, scannable trust/progress signal for anxious parents.

---

### 4. Graphic Zine Line Art (Q4)
* **Verdict:** **YES (Subtle Vector)**
* **Rationale:** Adds editorial warmth and mathematical personality ("zine aesthetic") without bloating network payloads on slow 4G connections.
* **Where to Place:** Background watermarks (faint coordinate axes/compass), section header corner brackets, empty states, and signature badge wrappers.
* **Where Not to Place:** Inside active video players, over core readability text blocks, or on primary CTA button click targets.
* **Light vs. Dark Rendering:** Render via inline SVGs utilizing CSS `currentColor` set to 15% opacity in Light/Paper modes and 20% opacity in Night mode for dynamic theme adaptation.

---
## Free-Tier Multi-Model Execution Audit

| Stage | Model | Thinking | Thought Tokens | Status | Latency (ms) |
| --- | --- | --- | ---: | --- | ---: |
| `group_product_retention_4g` | `gemini-3.5-flash-lite` | `high` | 2266 | `ok` | 7872 |
| `group_visual_ia_color_teen` | `gemini-3.1-flash-lite` | `high` | 1805 | `ok` | 7265 |
| `synthesis` | `gemini-3-flash-preview` | `high` | 0 | `rate_limited_429` | 63 |
| `synthesis` | `gemini-3.5-flash-lite` | `high` | 1376 | `ok` | 5354 |