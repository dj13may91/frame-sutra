# Frame Sutra — 48-Persona & 4-Room Debate: Compact OTT Thumbnails vs. Text-Only Cards

> **Panel:** 48 personas (8 cohorts) + 4 Pairwise Rooms (`thinkingLevel: "high"`)  
> **Rate-Limit Audit:** `0` HTTP 429 attempts (0 cohorts dropped)

### 1. Vote Tally (48 Personas Across 8 Cohorts)

The debate concluded with a **100% unanimous landslide** for **Option B (Continue Watching & One-Shot Thumbnails Only)** across all 8 cohorts and 48 personas. 

| Cohort Name | Persona Count | Preferred Option |
| :--- | :---: | :--- |
| **8 Class 9 Students** (Toppers & Struggling) | 8 | `OPT_B_CONTINUE_AND_ONESHOT` |
| **8 Real-World Edge Personas** (Rural, ADHD, Low-RAM, etc.) | 8 | `OPT_B_CONTINUE_AND_ONESHOT` |
| **4 CBSE Maths Teachers** | 4 | `OPT_B_CONTINUE_AND_ONESHOT` |
| **4 Indian Parents** | 4 | `OPT_B_CONTINUE_AND_ONESHOT` |
| **6 Media, UX & Social Media Executives** | 6 | `OPT_B_CONTINUE_AND_ONESHOT` |
| **6 Brand, Theme & Visual Design Heads** | 6 | `OPT_B_CONTINUE_AND_ONESHOT` |
| **8 Consumer EdTech, 4G & Visual Craft Pros** | 8 | `OPT_B_CONTINUE_AND_ONESHOT` |
| **4 Adversarial Specialists** (Principal, WCAG A11y, Crammer) | 4 | `OPT_B_CONTINUE_AND_ONESHOT` |
| **Total** | **48** | **100% OPT_B** |

---

### 2. Where the Founder Was Right vs. Where Personas Pushed Back

*   **Where the Founder Was Right:** The founder correctly intuited that plastering heavy, unconstrained thumbnails across every single chapter and syllabus rail would turn an academic platform into a chaotic, clickbait YouTube clone. This restraint protects low-RAM Android devices, mitigates ADHD sensory overload, and preserves academic credibility in front of CBSE principals and parents.
*   **Where Personas Pushed Back:** The rooms overwhelmingly rejected a 100% text-heavy homepage. Students, UX experts, and parents argued that a text-only interface reads like a dry administrative PDF or textbook, creating search friction and anxiety for 14-year-olds who rely on instant visual cues. Total text minimalism fails session-start recognition; visual affordance is required where video playback actually happens.

---

### 3. Winning Design Spec (Exact Changes Worth Building Now)

#### A. Compact Horizontal Card Layout (`Continue Watching` & `One-Shot` Rails)
*   **Footprint:** Maintain a fixed, compact horizontal card height (~100px–108px) to prevent layout shifts.
*   **Visual Split:** Anchor a **108px-wide 16:9 thumbnail** on the left side with a 4px border radius and a subtle 1px border stroke matching surface tokens.
*   **Progress Overlay:** Embed the green progress bar cleanly along the **bottom edge** of the thumbnail image.
*   **Metadata Pane:** Stack the subject/chapter pill, lesson title, time remaining, and primary 'Resume' action cleanly on the right.

#### B. Homepage Visual Hierarchy & Density Balance
*   **Thumbnails Allowed:** Strictly reserved for action-oriented, video-centric rails—**Continue Watching** and **One-Shot Express Revision**. Include bottom-right duration badges (e.g., `10:20`) on One-Shots.
*   **Thumbnails Banned (Chapter Cards):** Multi-lesson Chapter cards must remain typography-first, elevated using zero-KB, high-contrast **geometric SVG icons** (e.g., Cartesian axes, line graphs) to denote topics without raster bloat.

#### C. 4G & Performance Guardrails
*   **File Size Cap:** Hard-limit raster thumbnails to **12 KB max** using compressed WebP formats or YouTube `mqdefault.jpg` streams.
*   **Lazy Loading:** Enforce native `loading="lazy"` and `decoding="async"` via the Intersection Observer API.
*   **Fallbacks:** Implement CSS gradient skeleton placeholders sampled from thumbnail tones to eliminate Cumulative Layout Shift (CLS) on unstable tier-2/3 4G networks.

---

### 4. What NOT to Build (Rejected Anti-Patterns)

*   **❌ The 100% Text-Only Homepage:** Rejected because it causes reading fatigue, textbook anxiety, and slow session-start recognition for students.
*   **❌ Thumbnails Everywhere:** Rejected by teachers, brand leads, and accessibility experts because plastering raster images across static chapter lists destroys editorial elegance and creates a noisy "content farm" aesthetic.
*   **❌ Motion & Dynamic Overlays:** No autoplaying video previews, animated GIFs, or hover zoom effects. Static frames only, to prevent WCAG cognitive overload and conserve student mobile data.
*   **❌ Unoptimized Heavy Assets:** No uncompressed images (>15KB) or missing dimension attributes that cause layout jumps or load stalls on budget Android devices.