# Frame Sutra v5 — 48-Persona Live Gap Review (40 Existing + 8 New) & 2-at-a-Time Room Discussions

> **Live Target:** `https://framesutra.cloud.run` (Revision `frame-sutra-00034-tj6`)  
> **Panel:** **48 personas** across **8 cohorts** (40 existing + 8 NEW edge-case personas)  
> **Protocol:** Round 1 Blind Gap Audit (`thinkingLevel: "high"`) → Round 2 Pairwise 2-at-a-Time Rooms (4 Rooms) → Round 3 Final Review & Major-Pivot Gate  
> **Rate-Limit Audit:** `0` HTTP 429 attempt(s) (0 cohorts dropped; 100% Free-Tier Non-Pro Gemini models)

# Final Overall Review: Frame Sutra v5 Live Build

## 1. Overall 48-Persona Scoreboard & Verdict

Following comprehensive Round 1 blind audits across 48 distinct evaluator personas and rigorous live testing on Frame Sutra v5 (`https://framesutra.cloud.run`), the platform achieved a weighted Round 1 average score of **8.92 / 10** with a consensus verdict of **`MINOR_POLISH`**. 

### Cohort R1 Breakdown
* **8 Class 9 Students (Toppers & Struggling):** `r1_avg`: 9.0 | Verdict: `MINOR_POLISH`
* **8 NEW Real-World Edge Personas (Rural Parent, C10 Topper, ADHD Student, Tuition Teacher, Shorts Viewer, Low-RAM Commuter, DPDP Privacy, Science Curious):** `r1_avg`: 8.6 | Verdict: `MINOR_POLISH`
* **4 CBSE Maths Teachers:** `r1_avg`: 8.8 | Verdict: `MINOR_POLISH`
* **4 Indian Parents:** `r1_avg`: 9.2 | Verdict: `MINOR_POLISH`
* **6 Media, UX & Social Media Executives:** `r1_avg`: 9.0 | Verdict: `MINOR_POLISH`
* **6 Brand, Theme & Visual Design Heads:** `r1_avg`: 9.26 | Verdict: `SHIP_READY`
* **8 Consumer EdTech, 4G & Visual Craft Pros:** `r1_avg`: 9.0 | Verdict: `SHIP_READY`
* **4 Adversarial & Specialist Personas (Tier-3 Student, C10 Crammer, CBSE Principal, WCAG A11y):** `r1_avg`: 8.4 | Verdict: `MINOR_POLISH`

### Pairwise Room Post-Discussion Scores
* **Room A (Students & Edge Personas):** Post-Discussion Avg: **9.1 / 10** (`MINOR_POLISH`)
* **Room B (CBSE Teachers & Parents):** Post-Discussion Avg: **9.1 / 10** (`MINOR_POLISH`)
* **Room C (Media UX & Brand Design Heads):** Post-Discussion Avg: **9.1 / 10** (`MINOR_POLISH`)
* **Room D (EdTech Pros & Specialists):** Post-Discussion Avg: **8.8 / 10** (`MINOR_POLISH`)

---

## 2. What Happened in the 4 Pairwise Rooms (2-at-a-Time)

* **Room A:** Aarav (Class 9 Topper) argued that the paper grid theme gives a cozy textbook feel and shouldn't be touched, but Rohan (Low-RAM Commuter) and an ADHD persona countered that it causes visible stutter and cognitive clutter on budget phones. They resolved the clash by compromising: keeping the paper grid, but making it an opt-in preference rather than the default view.
* **Room B:** Math teacher Mr. Sharma argued that the mobile navbar wrapping issue must take precedence so educators can navigate live lessons seamlessly during class, while parent Sunita countered that profile bottom-padding truncation is equally critical for parents tracking homework at night. They resolved to bundle both mobile UI polish items into the sprint, acknowledging that flawless responsive design is vital for both classroom instruction and home monitoring.
* **Room C:** Sarah (UX Lead) challenged the 'Paper' theme grid as looking like a dirty screen, while Marcus (Design Lead) initially defended it as intentional minimalism. They resolved the clash by agreeing to bump the opacity to 12% to ensure the texture is perceived as a deliberate design choice rather than a rendering artifact.
* **Room D:** Dr. Iyer challenged the aesthetic Paper theme grid opacity for potential WCAG contrast violations, while the Visual Craft Pro initially defended the subtle design restraint. They resolved the clash by agreeing to a slight contrast bump on the grid lines and adding a high-contrast toggle for strict accessibility compliance.

---

## 3. Validated Non-Pivot Fixes (`NON_PIVOT_FIX` — Safe to Implement Now)

The following deduplicated, high-ROI list of fixes survived pairwise scrutiny across all cohorts and is cleared for immediate implementation:

### P1 — High Priority (Usability & Conversion Blockers)
* **Global Header / Mobile Navbar (390px viewports):** Adjust flex container padding, responsive hiding, `whitespace-nowrap`, and flex-shrink properties in the mobile header so the brand name, dropdown controls, and desktop links stay cleanly aligned, eliminating the "Frame Sutracourses" text overlap and header crowding. *(Agreed in Rooms A, B, C)*
* **Home / Chapter Hub:** Replace "Science Soon" and "SST Soon" static dead-end tabs with an active "Notify me" intent capture button, and add a secondary CTA linking to the "Class 9 Demo" beneath it to prevent conversion failure. *(Agreed in Rooms A, C)*
* **Home / Chapter Hub:** Rename "11 timestamps" to "11 Key Concepts" for immediate pedagogical clarity over ambiguous technical metadata. *(Agreed in Room D)*
* **Mobile Global Content:** Apply padding-bottom to main content to clear fixed navigation and ensure proper flex-wrap behavior on viewports under 400px. *(Agreed in Room C)*

### P2 — Medium Priority (Polish, Privacy & Accessibility)
* **Profile:** Add an explicit "Clear local progress" button in Guest Profile settings to satisfy privacy-conscious edge personas, and add bottom padding (`pb-6`) with a soft gradient scroll fade to the Chapter Progress card container so the final row ("Ch 09. Propositions & Converses") is never abruptly cut off during parent reviews. *(Agreed in Rooms A, B)*
* **Chapter Hub:** Renumber the Chapter 1 lesson sequence to run consecutively from L01 through L06, filling the L05-L07 gap to prevent user confusion during structured study sessions. *(Agreed in Room A)*
* **Paper Theme (All Pages):** Increase grid opacity from 8% to 12% to ensure clarity and meet WCAG 1.4.3 standards, introduce a high-contrast toggle, and transition the theme into an opt-in user preference. *(Agreed in Rooms A, C, D)*
* **Chapter Hub (Midnight Theme):** Increase border opacity for status and verification pills to ensure strict WCAG AA compliance. *(Agreed in Room C)*
* **Home (Class 10 Selected):** Add an estimated rollout window badge (e.g., "Target Release: Q3 2026") next to the Class 10 production notice for clearer teacher planning and parent milestone communication. *(Agreed in Room B)*
* **Global Header:** Add a simple hover-tooltip explaining the "Human-verified" badge methodology against NCERT standards to satisfy skeptical educators. *(Agreed in Room D)*

---

## 4. Major Pivot Candidates (`MAJOR_PIVOT` — Needs Founder Analysis First)

* **Status:** **None Blocking (`agreed_major_pivots: []`).** 
* **Founder Analysis:** All four pairwise discussion rooms unanimously yielded `MINOR_POLISH` verdicts. Fundamental architectural choices, syllabus structures, and information architecture (IA) are robustly validated. Overzealous proposals—such as permanent complete removal of the Paper Theme, enforcing heavy backend authentication databases for local guest progress storage, building full video player modals for dead ends, or creating custom breakpoints for every screen size under 400px—were correctly identified as overkill and dropped during room negotiations.

---

## 5. Final Recommendation

* **Action Call:** **Ship Frame Sutra v5 immediately.** 
* **Execution Plan:** Implement the validated P1 and P2 non-pivot fixes (mobile header responsiveness, dead-end "Notify me" and demo CTAs, Chapter 1 lesson renumbering, guest progress clearing, progress card padding, and the opt-in Paper Theme opacity/high-contrast toggle). 
* **Pause Status:** Pause zero features. No structural pivots or heavy backend authentication walls are required prior to launch. The platform is polished, robust, and ready for deployment.

---
## Free-Tier High-Thinking Execution Audit

| Stage | Model | Thinking | Thought Tokens | Status | Latency (ms) |
| --- | --- | --- | ---: | --- | ---: |
| `r1_teachers_4` | `gemini-3.6-flash` | `high` | 0 | `http_503` | 4603 |
| `r1_students_8` | `gemini-3.5-flash-lite` | `high` | 1544 | `ok` | 6967 |
| `r1_new_8_personas` | `gemini-3.1-flash-lite` | `high` | 2052 | `ok` | 7985 |
| `r1_teachers_4` | `gemini-3.5-flash-lite` | `high` | 1827 | `ok` | 6245 |
| `r1_parents_4` | `gemini-3.5-flash-lite` | `high` | 1887 | `ok` | 6588 |
| `r1_media_ux_6` | `gemini-3.1-flash-lite` | `high` | 1749 | `ok` | 6381 |
| `r1_brand_theme_6` | `gemini-3.5-flash-lite` | `high` | 2020 | `ok` | 6620 |
| `r1_edtech_pros_8` | `gemini-3.5-flash-lite` | `high` | 1965 | `ok` | 6637 |
| `r1_specialists_4` | `gemini-3.1-flash-lite` | `high` | 1924 | `ok` | 6531 |
| `room_B` | `gemini-3.5-flash-lite` | `high` | 1238 | `ok` | 4377 |
| `room_A` | `gemini-3.5-flash-lite` | `high` | 2058 | `ok` | 5952 |
| `room_C` | `gemini-3.1-flash-lite` | `high` | 1426 | `ok` | 5076 |
| `room_D` | `gemini-3.5-flash-lite` | `high` | 1688 | `ok` | 4680 |
| `r3_final_48persona_synthesis` | `gemini-3.5-flash-lite` | `high` | 2728 | `ok` | 8420 |