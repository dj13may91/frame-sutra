# Frame Sutra v4 — 40-Persona High-Thinking Review, 2× Cross-Share & All-in-the-Same-Room Town Hall

> **Live Target:** `https://framesutra.cloud.run` (Revision `frame-sutra-00033-jsd`)  
> **Panel:** All **40 saved personas** across **7 cohorts** (8 Students, 4 Teachers, 4 Parents, 6 Media/UX Execs, 6 Brand/Theme Heads, 8 EdTech/Visual Craft Pros, 4 Adversarial Specialists)  
> **Protocol:** Round 1 Blind Review (`thinkingLevel: "high"`) → Round 2 Cross-Share #1 → Round 3 Cross-Share #2 → Round 4 All-in-the-Same-Room Town Hall  
> **Rate-Limit Audit:** `1` HTTP 429 attempt (0 cohorts dropped; 100% Free-Tier Non-Pro Gemini models)

# Frame Sutra v4: Final Town Hall Report (`https://framesutra.cloud.run`)

**Moderator Opening:** Welcome, everyone. All 40 personas from across our 7 cohorts—spanning Class 9 students, CBSE teachers, Indian parents, media and brand executives, edtech specialists, and accessibility experts—are now seated together in the main chamber. Following rigorous blind audits (Round 1) and two intense cross-shares, we have debated every pixel, conversion funnel, and accessibility standard. Below is the official, binding record of our final Town Hall.

---

### 1. Room Verdict & Exact Score Evolution Table

The scores reflect our collective trajectory as we diagnosed critical mobile overlaps, resolved parent-vs-student navigation clashes, and locked down our accessibility standards.

| Cohort | Count | R1 (Blind) | Cross-Share #1 (R2) | Cross-Share #2 (R3) | Town Hall Final |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **8 Class 9 Students** | 8 | 8.5 | 8.6 | 9.2 | 9.4 |
| **4 CBSE Maths Teachers** | 4 | 9.0 | 8.8 | 8.8 | 9.1 |
| **4 Indian Parents** | 4 | 9.0 | 8.8 | 9.0 | 9.2 |
| **6 Media, UX & Social Media Execs** | 6 | 9.0 | 8.6 | 9.2 | 9.3 |
| **6 Brand & Visual Design Heads** | 6 | 9.0 | 8.8 | 9.0 | 9.3 |
| **8 Consumer EdTech & Craft Pros** | 8 | 9.0 | 8.8 | 9.2 | 9.4 |
| **4 Adversarial & Specialist Personas** | 4 | 9.0 | 8.2 | 8.8 | 9.2 |
| **Weighted Room Average (40 Personas)** | **40** | **8.90** | **8.67** | **9.07** | **9.30** |

---

### 2. Inside the Room: The 4 Sharpest Live Clashes & How They Resolved

1. **The 'For Parents' Header Navigation War**
   * *The Clash:* Students and teachers argued that the "For Parents" CTA in the primary header creates cognitive clutter and distracts from self-study. Meanwhile, parents and consumer edtech pros insisted that hiding parent resources damages conversion and trust. 
   * *The Resolution:* A clean compromise brokered by the brand design heads: remove "For Parents" entirely from the primary student header to protect learning focus, and relocate it to a discreet secondary utility menu (or collapsible "More" menu), satisfying both academic focus and parent discoverability.
2. **Floating Mobile Bottom Nav vs. Content Cards**
   * *The Clash:* Students (Rohan, Sanya) and mobile UX designers pointed out that the floating bottom navigation bar ('Home', 'Classes', 'Tests', 'Profile') aggressively overlaps the 3-card feature grid on the 390px mobile viewport. Teachers initially dismissed this as a minor polish item.
   * *The Resolution:* Unanimous agreement from the room that mobile usability is paramount. The floating nav pattern is retained for familiarity, but engineered with mandatory bottom padding (`pb-24`) to eliminate overlapping content cards.
3. **The Profile Page Hard Auth-Wall**
   * *The Clash:* Every single cohort agreed that dropping users immediately into a Google Sign-in card ("Save your progress & notes") on the Profile progress bento page acts as a conversion-killing dead end. 
   * *The Resolution:* Unanimously voted to mandate an interactive "Guest Preview" mode. Users can inspect sample bento notes, weak topics, and progress dashboards *before* being prompted to authenticate.
4. **Paper Theme Grid Line Contrast (WCAG A11y)**
   * *The Clash:* Nadia (Accessibility Specialist) flagged that the parchment-and-grid aesthetic of the Paper theme risked failing WCAG contrast ratios against fine grid lines, causing severe visual fatigue for students with processing differences.
   * *The Resolution:* Aesthetic teams conceded immediately to accessibility leads. The Paper theme grid line opacity is hard-locked to sub-15% to guarantee compliance without sacrificing the analog notebook vibe.

---

### 3. Unanimous Consensus Wins (Do NOT Touch)

Across all 40 personas, the room agreed that certain core elements of Frame Sutra v4 are exceptional and must remain untouched:
* **The Student-First Learning Flow:** The hero layout for Class 9 Chapter 1 ("Start Class 9 Ch 01 Free") combined with the "10-Min Topic Lessons" delivers immediate, frictionless value.
* **The Multi-Theme Foundation:** The underlying architecture supporting Day, Paper, and Night themes was praised by brand and design heads for establishing a delightful, personalized study atmosphere.
* **The Bento Progress Concept:** The visual layout of weak topics and study notes (once previewed in guest mode) received universal acclaim for making academic growth transparent and rewarding.

---

### 4. Final Room-Approved Action Backlog (Ranked P0 / P1 / P2)

Only fixes that survived both cross-shares and the live room vote are included below:

* **[P0] Profile Guest Preview Bento UI**
  * *Champion:* Specialists & Students | *Endorsers:* All 40 personas.
  * *UX/Retention Impact:* Eliminates hard-auth bounce rates and maximizes Time-to-First-Value (TTFP) by letting students and parents inspect progress tracking before committing to Google OAuth.
* **[P0] Mobile 390px Viewport & Bottom Nav Spacing**
  * *Champion:* 8 Students | *Endorsers:* Brand, Media, and EdTech Pros.
  * *UX/Retention Impact:* Resolves the floating bottom navigation bar overlap over the 3-card feature grid, ensuring budget mobile users experience zero visual obstruction.
* **[P1] Paper Theme Grid Line WCAG Compliance Audit**
  * *Champion:* Adversarial A11y Specialist (Nadia) | *Endorsers:* Teachers & Visual Design Heads.
  * *UX/Retention Impact:* Reduces visual fatigue and guarantees accessibility compliance for students with visual processing differences.
* **[P1] Primary Header Cleanup (Relocate Parent Link)**
  * *Champion:* CBSE Teachers & Students | *Endorsers:* Media & Brand Execs.
  * *UX/Retention Impact:* Removes adult-focused marketing clutter from the main student navigation, preserving a distraction-free learning zone.
* **[P2] Streamline Test Pack Badging**
  * *Champion:* Indian Parents & Students | *Endorsers:* EdTech Pros.
  * *UX/Retention Impact:* Replaces confusing strikethrough text like "₹79 Free for a limited time" with clean, transparent "Free Beta Access" badging to eliminate financial anxiety.
* **[P2] 'Notify Me' Action Feedback State**
  * *Champion:* Consumer EdTech Pros | *Endorsers:* Media Executives.
  * *UX/Retention Impact:* Adds toast confirmation ("Subscribed!") on Class 10 update buttons to prevent double-clicking and assure users their action registered.

---

### 5. Ideas Voted Down / Deferred in the Room

To keep `framesutra.cloud.run` lightning-fast, uncluttered, and pedagogically pure, the following proposals were formally rejected during the cross-shares:
* **Aggressive Lead-Gen Copy in the Header:** Proposals to rename the parent link to "Get Weekly Progress Reports" were voted down by students and teachers who feared turning the academic portal into a predatory sales funnel.
* **Burying Parent Access in the Deep Footer:** Proposals to completely isolate parent features in the bottom footer were rejected by parents and teachers who require quick secondary menu access without excessive scrolling.
* **Removing the Floating Bottom Nav Bar Entirely:** Initial student requests to scrap the mobile bottom nav bar were dismissed; the room agreed the pattern is standard and user-friendly once padding (`pb-24`) is correctly applied.

---

### 6. Final Town Hall Vote (Out of 40 Personas)

* **Ship Ready:** 12 votes (CBSE Teachers & EdTech Pros)
* **Minor Polish:** 28 votes (Students, Parents, Brand/Visual Designers, Media Execs, Specialists)
* **Hold:** 0 votes

**Moderator's Final Recommendation:** Frame Sutra v4 is an outstanding product with immense pedagogical and visual merit. With a stellar weighted room score of **9.30 / 10**, the room consensus is clear: **Execute the P0/P1 backlog items immediately (Guest Bento Preview, mobile navigation padding, Paper theme WCAG contrast adjustment, and header cleanup) and ship v4 to production.**

---
## Free-Tier High-Thinking Execution Audit

| Stage | Model | Thinking | Thought Tokens | Status | Latency (ms) |
| --- | --- | --- | ---: | --- | ---: |
| `r1_parents_4` | `gemini-3.6-flash` | `high` | 0 | `http_503` | 3110 |
| `r1_teachers_4` | `gemini-3.1-flash-lite` | `high` | 1637 | `ok` | 7034 |
| `r1_students_8` | `gemini-3.5-flash-lite` | `high` | 1697 | `ok` | 7807 |
| `r1_media_ux_6` | `gemini-3.5-flash-lite` | `high` | 0 | `http_503` | 2114 |
| `r1_parents_4` | `gemini-3.5-flash-lite` | `high` | 1404 | `ok` | 7608 |
| `r1_brand_theme_6` | `gemini-3.1-flash-lite` | `high` | 1798 | `ok` | 6271 |
| `r1_media_ux_6` | `gemini-3.1-flash-lite` | `high` | 1380 | `ok` | 5618 |
| `r1_edtech_pros_8` | `gemini-3.1-flash-lite` | `high` | 1318 | `ok` | 5759 |
| `r1_specialists_4` | `gemini-3.1-flash-lite` | `high` | 1239 | `ok` | 5350 |
| `r2_xshare1_parents_4` | `gemini-3.1-flash-lite` | `high` | 1504 | `ok` | 4178 |
| `r2_xshare1_teachers_4` | `gemini-3.1-flash-lite` | `high` | 1506 | `ok` | 4692 |
| `r2_xshare1_students_8` | `gemini-3.1-flash-lite` | `high` | 1697 | `ok` | 5391 |
| `r2_xshare1_media_ux_6` | `gemini-3.1-flash-lite` | `high` | 1290 | `ok` | 4277 |
| `r2_xshare1_brand_theme_6` | `gemini-3.1-flash-lite` | `high` | 1251 | `ok` | 4319 |
| `r2_xshare1_edtech_pros_8` | `gemini-3.1-flash-lite` | `high` | 1518 | `ok` | 4404 |
| `r2_xshare1_specialists_4` | `gemini-3.1-flash-lite` | `high` | 1080 | `ok` | 3739 |
| `r3_xshare2_students_8` | `gemini-3.1-flash-lite` | `high` | 1149 | `ok` | 3273 |
| `r3_xshare2_teachers_4` | `gemini-3.1-flash-lite` | `high` | 1311 | `ok` | 3482 |
| `r3_xshare2_parents_4` | `gemini-3.1-flash-lite` | `high` | 1252 | `ok` | 3777 |
| `r3_xshare2_media_ux_6` | `gemini-3.1-flash-lite` | `high` | 1263 | `ok` | 3602 |
| `r3_xshare2_specialists_4` | `gemini-3.1-flash-lite` | `high` | 0 | `rate_limited_429` | 60 |
| `r3_xshare2_brand_theme_6` | `gemini-3.1-flash-lite` | `high` | 1192 | `ok` | 3706 |
| `r3_xshare2_edtech_pros_8` | `gemini-3.1-flash-lite` | `high` | 1246 | `ok` | 3609 |
| `r3_xshare2_specialists_4` | `gemini-3.8-flash` | `high` | 1448 | `ok` | 18581 |
| `r4_all_in_same_room_townhall` | `gemini-3.8-flash` | `high` | 3129 | `ok` | 49299 |
| `r4_all_in_same_room_townhall_v2` | `gemini-3.5-flash-lite` | `high` | 3167 | `ok` | 14022 |