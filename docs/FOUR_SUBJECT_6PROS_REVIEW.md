# Frame Sutra — 4-Subject Stress-Test & 8-Point 6-Professional Review

# Frame Sutra: 4-Subject Scale Architecture Blueprint

---

## Executive Summary & Architectural Thesis

Expanding Frame Sutra across **Maths, Science, SST, and English** (Class 9 & 10) exposed critical ergonomics failures: triple-stacked filter pills pushing lesson content below the mobile fold, vertical stretching in the desktop hero card, and the suppression of Frame Sutra’s signature feature—the **Folded Mind Map**—behind generic notes tabs.

This blueprint establishes a layout architecture that eliminates cognitive overload, establishes strict layout boundaries, and elevates active recall mechanisms.

```
┌────────────────────────────────────────────────────────────────────────┐
│ TOP NAV: Logo | Class 9 ▾ | For Parents | About                        │
├────────────────────────────────────────────────────────────────────────┤
│ HERO (align-items: start)                                              │
│ ┌───────────────────────────┐  ┌─────────────────────────────────────┐ │
│ │ Brand & Syllabus Card     │  │ Featured Lesson / Video Embed       │ │
│ │ [NCERT 2026 Audit Pill]   │  │                                     │ │
│ └───────────────────────────┘  └─────────────────────────────────────┘ │
├────────────────────────────────────────────────────────────────────────┤
│ MULTI-SUBJECT CONTINUE LEARNING (Horizontal Snap Rail)                 │
│ [Maths: Ch 1 (65%)] [Science: Ch 3 (20%)] [SST: Ch 2 (80%)]           │
├────────────────────────────────────────────────────────────────────────┤
│ STICKY SUBJECT NAVIGATION RAIL (Single-line edge-to-edge scroll)       │
│  [All]  [Maths (14)]  [Science (16)]  [SST (21)]  [English (12)]       │
├────────────────────────────────────────────────────────────────────────┤
│ CURRICULUM HUB HEADER                                                  │
│ Format: [Full Chapters | One-Shot]        View All Chapters (11) →     │
├────────────────────────────────────────────────────────────────────────┤
│ CHAPTER CANVAS: Tabs: [Lessons | 🧠 Mind Map | Study Kit | Test]       │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 1. Desktop Hero Whitespace & Surface Balance

### The Problem
The desktop hero container used a CSS Grid with default `align-items: stretch`. When the right-side media card loaded dynamic video embed dimensions, the left brand card stretched vertically, introducing dead space below the copy.

### Architectural Decision
Decouple left and right card heights via `align-items: start`. Tighten internal padding from `p-8` (32px) to `p-6` (24px) on desktop. Repurpose the baseline footprint with an **Active Syllabus & NCERT 2026 Audit** status indicator.

```
BEFORE (align-items: stretch)          AFTER (align-items: start)
┌────────────────┐ ┌────────────────┐  ┌────────────────┐ ┌────────────────┐
│ Brand Card     │ │ Video Player   │  │ Brand Card     │ │ Video Player   │
│                │ │                │  │ [p-6]          │ │                │
│ [ Dead Space ] │ │                │  ├────────────────┤ │                │
│                │ │                │  │ Audit Pill Bar │ └────────────────┘
└────────────────┘ └────────────────┘  └────────────────┘
```

### Technical Specification

```html
<!-- Hero Container -->
<section class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start auto-rows-min max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
  
  <!-- Left Column: Brand & Status -->
  <div class="lg:col-span-5 flex flex-col gap-4">
    <div class="bg-surface-elevated border border-border-subtle rounded-2xl p-6 shadow-sm flex flex-col justify-between">
      <div>
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
          <span class="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          2026 NCERT Rationalised
        </span>
        <h1 class="mt-3 text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight">
          Visual Mental Models for Class 9 & 10
        </h1>
        <p class="mt-2 text-sm text-text-secondary leading-relaxed">
          Master foundational concepts across 4 core subjects with chapter-by-chapter animations, zero rote memorization, and structured recall maps.
        </p>
      </div>

      <!-- Syllabus Audit Status Bar -->
      <div class="mt-6 pt-4 border-t border-border-subtle flex items-center justify-between text-xs text-text-tertiary">
        <span class="flex items-center gap-1.5">
          <svg class="w-4 h-4 text-primary-500" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
          </svg>
          Syllabus verified: April 2026 Batch
        </span>
        <span class="font-mono font-medium text-text-secondary">4 Subjects Active</span>
      </div>
    </div>
  </div>

  <!-- Right Column: Interactive Featured Asset -->
  <div class="lg:col-span-7 bg-surface-elevated border border-border-subtle rounded-2xl overflow-hidden shadow-sm">
    <div class="aspect-video w-full bg-surface-sunken relative">
      <!-- Media Player Component -->
    </div>
  </div>
</section>
```

---

## 2. "View All Chapters" Placement & Hub Hierarchy

### The Problem
Positioning `"View all 11 live & upcoming chapters →"` at the absolute bottom of the lesson list forced students to scroll past an arbitrary number of sub-lessons just to inspect curriculum scope.

### Architectural Decision
Relocate the navigational trigger to the **Curriculum Section Header Bar**, right-aligned against the chapter title/pill group. This guarantees high visibility regardless of active lesson list height.

```
┌────────────────────────────────────────────────────────────────────────┐
│ CURRICULUM SECTION HEADER                                              │
│                                                                        │
│ ┌───────────────────────────┐    ┌───────────────────────────────────┐ │
│ │ CHAPTER 01: REAL NUMBERS  │    │ View all 11 chapters (Maths) →    │ │
│ └───────────────────────────┘    └───────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

### Technical Specification

```html
<header class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 mb-6 border-b border-border-subtle">
  <div class="flex items-center gap-3">
    <span class="px-2.5 py-1 text-xs font-mono font-bold uppercase rounded bg-primary-50 text-primary-700 dark:bg-primary-950/50 dark:text-primary-300">
      Ch 01
    </span>
    <h2 class="text-xl font-bold text-text-primary tracking-tight">Real Numbers</h2>
    <span class="text-xs text-text-tertiary hidden sm:inline-block">• 4 Lessons (1h 42m)</span>
  </div>

  <a 
    href="/curriculum/maths" 
    class="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded-md"
  >
    <span>View all 11 chapters (Maths)</span>
    <svg class="w-4 h-4 transform group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
    </svg>
  </a>
</header>
```

---

## 3. "For Parents" Entry Point & Information Architecture

### The Problem
The previous `/parents` entry point was buried in the utility footer. The page itself was bloated with defensive price comparisons against ₹79 video libraries, failing to build trust with parental stakeholders.

### Architectural Decision
1. **Entry Point:** Promote `"For Parents"` to the primary desktop Top Navigation Bar directly adjacent to `"About"`, and anchor it inside the mobile drawer.
2. **Page Redesign:** Condense the page into 3 scannable trust modules:
   * **Module A (Trust Baseline):** Zero Ads, Zero Sales Calls, Verbatim 2026 NCERT match.
   * **Module B (Verification Widget):** 30-Second Student Progress Snapshot preview.
   * **Module C (Support Accordion):** 4-question FAQ + Direct WhatsApp Founder Support link.

```
NAV: [Logo] -------------------- [Class 9 ▾] [About] [For Parents] [Theme]
                                                         │
                                                         ▼
┌────────────────────────────────────────────────────────────────────────┐
│ /parents ARCHITECTURE                                                  │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ CARD 1: THE NO-BULLSHIT PLEDGE                                     │ │
│ │ • No sales-agent spam   • Zero ads   • Verbatim NCERT 2026         │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ CARD 2: REAL-TIME PROGRESS VERIFICATION (Demo Preview)             │ │
│ │ Visual mastery graph: Chapters completed, tests passed, map checks │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ CARD 3: 4 HIGH-INTENT FAQs & DIRECT WHATSAPP ESCALATION            │ │
│ │ [Accordion 1] [Accordion 2] [Accordion 3] [Accordion 4]            │ │
│ │ [💬 Direct WhatsApp with Founder / Academic Head]                   │ │
│ └────────────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Multi-Subject "Continue Learning" Engine

### The Problem
The single "Continue Watching" element inside the brand hero lacked awareness of the expanded 4-subject model (Maths, Science, SST, English). Students active across multiple subjects had no unified point of resumption.

### Architectural Decision
Extract the resume state out of the hero into an autonomous, horizontal edge-to-edge snap container located immediately below the hero. 

* Displays between 1 to 4 active subject cards.
* Shows subject badges, chapter/lesson titles, timestamps, and progress bars.
* Automatically collapses to an onboarding pill (`"Start Class 10 Syllabus →"`) when the local storage progress cache is empty.

```
┌────────────────────────────────────────────────────────────────────────┐
│ CONTINUE LEARNING (Desktop: 3-Col Grid / Mobile: Horizontal Snap Rail) │
│                                                                        │
│ ┌─────────────────────────┐ ┌─────────────────────────┐ ┌────────────┐ │
│ │ MATHS                   │ │ SCIENCE                 │ │ SST        │ │
│ │ Ch 01: Real Numbers     │ │ Ch 03: Metals & Non-Met │ │ Ch 01: Eur.│ │
│ │ L02: Fundamental Thm    │ │ L01: Physical Props     │ │ L04: Unif. │ │
│ │ [========>    ] 62%     │ │ [==>          ] 18%     │ │ [=====>  ] │ │
│ └─────────────────────────┘ └─────────────────────────┘ └────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

### TypeScript State Schema & React Architecture

```typescript
interface ContinueLearningItem {
  subjectId: 'maths' | 'science' | 'sst' | 'english';
  subjectName: string;
  chapterNumber: number;
  chapterTitle: string;
  lessonId: string;
  lessonTitle: string;
  durationSeconds: number;
  progressSeconds: number;
  lastAccessedTimestamp: number;
  thumbnailUrl: string;
}

export function ContinueLearningRail({ items }: { items: ContinueLearningItem[] }) {
  if (items.length === 0) {
    return (
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div class="flex items-center justify-between p-3 rounded-xl bg-surface-subtle border border-border-subtle text-sm">
          <span class="text-text-secondary">Ready to start Class 10 preparation?</span>
          <a href="/curriculum" class="font-semibold text-primary-600 dark:text-primary-400 hover:underline">
            Begin Ch 01: Real Numbers &rarr;
          </a>
        </div>
      </div>
    );
  }

  return (
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
      <h3 class="text-xs font-bold uppercase tracking-

---

## Free-Tier High-Thinking Model Audit

| Pass | Model | Thinking | Thought Tokens | Status | Latency (ms) |
|---|---|---|---:|---|---:|
| `group_brand_content_canva` | `gemini-3.5-flash-lite` | `high` | 0 | `http_503` | 7539 |
| `group_brand_content_canva` | `gemini-3.1-flash-lite` | `high` | 0 | `http_503` | 5208 |
| `group_brand_content_canva` | `gemini-3-flash-preview` | `high` | 0 | `rate_limited_429` | 100 |
| `group_brand_content_canva` | `gemini-3.6-flash` | `high` | 2006 | `ok` | 48330 |
| `group_figma_google_creative` | `gemini-3.6-flash` | `high` | 0 | `error` | 60074 |
| `group_figma_google_creative` | `gemini-3.8-flash` | `high` | 2113 | `ok` | 28610 |
| `4sub_6pros_synthesis` | `gemini-3-flash-preview` | `high` | 0 | `rate_limited_429` | 55 |
| `4sub_6pros_synthesis` | `gemini-3.8-flash` | `high` | 1511 | `ok` | 33537 |
