# Frame Sutra — 3-Iteration 8-Pro Consumer EdTech UI, Navigation & Theme Overhaul

> Conducted with the new 8-persona panel (Khan/Duolingo VP Product, Apple/Linear Visual Designer, PW/Doubtnut India Growth Lead, Google NBU 4G Architect, Coursera/Brilliant IA Director, Stripe/Vercel Color Lead, NN/g Researcher, Spotify/YT Teen UX) using strictly free-tier Gemini models (`thinkingLevel: "high"`).

## Iteration 1 — Brutally Honest Teardown & Ground-Up Redesign Proposal

# Iteration 1: Ground-Up Redesign Proposal

**Brunt Diagnosis:** Frame Sutra currently repels first-time visitors by masquerading as a slow, cluttered YouTube wrapper. Heavy external thumbnail walls choke 4G networks, the Chapter Hub wastes valuable screen space, and messy nav states (like a glowing green "For Parents" tab) cause cognitive friction. We are replacing this with a blazing-fast, Stripe-grade typographic architecture.

---

### Home: Exact Consensus Layout
* **Zero Floating Hero Video:** Purge the distracting top-right video entirely. Replace it with high-impact typography ("Master Class 9 Maths: Zero Ratta"), explicit CBSE alignment, and a primary Royal Blue CTA (*"Start Ch 01 Free"*).
* **3-Second Stranger Clarity:** Implement an immediate 3-step visual strip below the hero (*1. 10-Min Hinglish Lessons → 2. Targeted Diagnostics → 3. Interactive Mind Maps*) so new students grasp the value proposition instantly.
* **Zero Thumbnail Wall:** Abolish heavy external YouTube image grids. Swap them for featherlight, instant-loading typographic vector cards featuring clean chapter badges, durations, and 1-click play triggers optimized for 4G.
* **Continue Watching & Revision:** Introduce a thumbnail-free resume card (progress bar, title, quick-resume) alongside a high-contrast diagnostic prompt card inviting students to take a 5-minute gap-fixing quiz.

---

### Chapter Hub: Zero Wasted Bottom Space
* **Vertical Workspace:** Abandon the sparse horizontal subway map. Structure the hub into a high-density, vertical scrollable syllabus that fills the viewport.
* **Structured Lesson List:** Display clean rows containing lesson index numbers, full unclipped titles, duration badges, and 1-click play icons.
* **Quick Tools Strip:** Provide a persistent, sticky pill bar below the header for instant switching between *Lessons, Mind Map, Notes, Test, and Quick Revise*.

---

### Header 'For Parents' Fix
Strip the distracting green shield and accent color from 'For Parents' when inactive. Position it as a clean, neutral secondary link on the far right of the navigation bar that highlights *only* when the user is actively visiting `/parents`.

---

### Theme Token Architecture

| Token Role | Light Clean (`#F8FAFC`) | Dark Midnight (`#09090B`) |
| :--- | :--- | :--- |
| **Canvas BG** | `#F8FAFC` | `#09090B` |
| **Card BG** | `#FFFFFF` | `#141417` |
| **Subtle BG** | `#F1F5F9` | `#1F1F23` |
| **Ink Primary** | `#0F172A` | `#F8FAFC` |
| **Ink Muted** | `#475569` | `#A1A1AA` |
| **Border Hairline** | `#E2E8F0` | `#27272A` |
| **Accent Primary**| `#2563EB` | `#3B82F6` |
| **Accent Soft** | `#DBEAFE` | `#1E3A8A` |
| **Track Emerald** | `#10B981` | `#10B981` |

---

## Iteration 2 — Stress-Test for 3-Second Stranger Clarity, Slow 4G & Retention

# Iteration 2 Synthesis: Stress-Test & Consensus

**Blunt Diagnosis:** We are eradicating the slow, thumbnail-heavy "YouTube wrapper" aesthetic. To win on budget 4G (Jio) networks and convert 14-year-old strangers in 3 seconds, we are pivoting to a high-density, text-first, Stripe/Linear-inspired platform powered by a crisp Royal Blue palette and zero external image bloat.

### 1. Home Consensus Layout
* **Hero (Zero Floating Video):** Replaced distracting top-right floating media with high-impact typography: *“Master Class 9 Maths: Zero Ratta”*, CBSE alignment, and a primary Royal Blue CTA (*“Start Ch 01 Free”*). Zero external media requests.
* **3-Second Stranger Clarity:** A 3-step horizontal strip directly below the hero: 1. *10-Min Hinglish Lessons*, 2. *Targeted Diagnostics*, 3. *Interactive Mind Maps*. 
* **Continue Watching (Fast):** Featherlight, thumbnail-free resume card featuring a progress bar, lesson title, and instant 1-tap continuation loading in 0ms.
* **Chapters & One-Shots (Zero Thumbnail Wall):** 14+ heavy image grids purged. Replaced with ultra-clean typographic vector cards featuring structured metadata, chapter badges, and instant play icons.
* **Targeted Revision:** High-contrast diagnostic prompt card (*“Ch 01 Check - 6 Qs”*) inviting students to take a 5-minute gap-fixing quiz instantly.

### 2. Chapter Hub Consensus Layout
* **Eliminate Empty Bottom:** Purged the sprawling horizontal subway map (which wasted 50% of the mobile viewport). Replaced with a rich, full-bleed vertical syllabus.
* **Lesson List Design:** Scannable vertical rows containing index badges, unclipped titles, duration markers, 1-click Play buttons, and embedded Express One-Shot/Mind Map cards.
* **Quick Tools Strip:** Sticky pill navigation bar below the header for instant switching between *Lessons*, *Mind Map*, *Notes*, *Test*, and *Quick Revise*.

### 3. Header 'For Parents' Fix
Stripped all unselected green badges, pills, and icons. 'For Parents' is now a clean, neutral secondary nav link on the right that highlights exclusively when visiting `/parents`.

### 4. Theme Tokens
| Token Element | Light Clean | Dark Midnight |
| :--- | :--- | :--- |
| **Canvas / Background** | `#F8FAFC` | `#09090B` |
| **Card Surface** | `#FFFFFF` | `#141417` |
| **Subtle Fill** | `#F1F5F9` | `#1F1F23` |
| **Ink Primary** | `#0F172A` | `#F8FAFC` |
| **Ink Muted** | `#475569` | `#A1A1AA` |
| **Border Hairline** | `#E2E8F0` | `#27272A` |
| **Accent Primary** | `#2563EB` | `#3B82F6` |
| **Accent Soft** | `#DBEAFE` | `#1E3A8A` |
| **Track Emerald** | `#10B981` | `#10B981` |

---

## Iteration 3 — Final Locked Blueprint, Exact Hex Tokens & Component Architecture

# Frame Sutra: Iteration 3 Final Locked Blueprint

## 1. Homepage Architecture (3-Second Clarity, Zero Bloat)
* **Hero Section:** Purged floating videos and heavy media requests. Replaced with high-impact typography ("Master Class 9 Maths: Zero Ratta"), CBSE alignment metadata, and a high-contrast Royal Blue CTA (`Start Ch 01 Free`).
* **3-Second Clarity Strip:** A horizontal 3-step value prop immediately below the hero: (1) 10-Min Hinglish Lessons, (2) Targeted Diagnostics, (3) Interactive Mind Maps.
* **Continue Watching:** Featherlight, thumbnail-free resume card featuring a live progress bar, lesson title, and 1-tap continuation loading instantly on budget 4G connections.
* **Chapters & One-Shots:** Replaced 14+ external YouTube image grids with typographic vector cards, structured metadata, and instant play icons for zero-lag rendering.
* **Targeted Revision:** High-contrast diagnostic prompt card ("Ch 01 Check - 6 Qs") inviting students to take a 5-minute gap-fixing quiz.

## 2. Chapter Hub Architecture (Zero Wasted Space)
* **Vertical Syllabus:** Replaced the sprawling horizontal subway map (which wasted 50% of the mobile viewport) with a full-bleed vertical syllabus layout.
* **Lesson List Design:** Scannable rows featuring index badges, unclipped titles, duration markers, 1-click Play buttons, and embedded Express One-Shot/Mind Map cards.
* **Quick Tools Strip:** A sticky pill navigation bar placed directly below the header enabling instant switching between Lessons, Mind Map, Notes, Test, and Quick Revise.

## 3. Header 'For Parents' Fix
* Stripped all unselected green badges and distracting icons from the global header. 
* 'For Parents' is now styled as a clean, neutral secondary nav link on the right that highlights *exclusively* when visiting the `/parents` route.

## 4. Exact Hex Tokens

| Token Role | Light Clean | Dark Midnight |
| :--- | :--- | :--- |
| **Canvas Background** | `#F8FAFC` | `#09090B` |
| **Card Surface** | `#FFFFFF` | `#141417` |
| **Subtle UI / Hover** | `#F1F5F9` | `#1F1F23` |
| **Primary Ink** | `#0F172A` | `#F8FAFC` |
| **Muted Ink** | `#475569` | `#A1A1AA` |
| **Border Hairline** | `#E2E8F0` | `#27272A` |
| **Accent Primary** | `#2563EB` (Royal Blue) | `#3B82F6` (Vivid Blue) |
| **Accent Soft / Tint** | `#DBEAFE` | `#1E3A8A` |
| **Track Emerald** | `#10B981` | `#10B981` |

---

## Free-Tier Multi-Model Execution Audit

| Stage | Model | Thinking | Thought Tokens | Status | Latency (ms) |
| --- | --- | --- | ---: | --- | ---: |
| `iter1_group_product_retention_4g` | `gemini-3.5-flash-lite` | `high` | 2101 | `ok` | 10823 |
| `iter1_group_visual_ia_color_teen` | `gemini-3.1-flash-lite` | `high` | 1419 | `ok` | 8628 |
| `iter1_synthesis` | `gemini-3-flash-preview` | `high` | 0 | `rate_limited_429` | 77 |
| `iter1_synthesis` | `gemini-3.5-flash-lite` | `high` | 1937 | `ok` | 5995 |
| `iter2_group_product_retention_4g` | `gemini-3.5-flash-lite` | `high` | 1996 | `ok` | 5819 |
| `iter2_group_visual_ia_color_teen` | `gemini-3.1-flash-lite` | `high` | 1410 | `ok` | 6118 |
| `iter2_synthesis` | `gemini-3.5-flash-lite` | `high` | 1693 | `ok` | 4884 |
| `iter3_group_product_retention_4g` | `gemini-3.5-flash-lite` | `high` | 1620 | `ok` | 6427 |
| `iter3_group_visual_ia_color_teen` | `gemini-3.1-flash-lite` | `high` | 1465 | `ok` | 7114 |
| `iter3_synthesis` | `gemini-3.5-flash-lite` | `high` | 1510 | `ok` | 4209 |