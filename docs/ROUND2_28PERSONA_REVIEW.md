# Frame Sutra v3 — Round 2 Live 28-Persona Adversarial Review

> **28 Personas Total:** Same 24 personas (8 EdTech/Design Pros + 8 Class 9 Students + 4 CBSE Teachers + 4 Indian Parents) **+ 4 NEW Specialist Personas** (Tier-3 Varanasi Student, Class 10 Exam Crammer, CBSE School Principal, WCAG Accessibility Architect) using strictly free-tier Gemini models (`thinkingLevel: "high"`).

### 1. Overall Round 2 Verdict & 6-Panel Scorecard

**Unified Verdict:** `MINOR_POLISH` (Across all 28 personas in 6 panels)  
**Blunt Take:** Frame Sutra v3 achieves world-class zero-login engagement and typographic polish, but adversarial Round 2 auditing exposes stubborn navigation blind spots (buried mobile parent links), optical CTA collisions in the header, and background grid bleed on low-end budget screens.

| Evaluation Metric | Score (out of 10) | Key Panel Consensus |
| :--- | :---: | :--- |
| **First-Time Clarity** | **8.8** | Instant zero-login realization, but header 'Sign in' creates brief pause. |
| **Themes & A11y Craft** | **8.2** | Gorgeous Dark/Paper modes; requires opaque card fills to stop grid bleed. |
| **Mobile & 4G Usability** | **7.8** | Fast loading, but mobile parent navigation requires structural relief. |
| **Trust & For Parents** | **8.5** | High credibility, but mobile parents are forced to scroll too deep. |
| **Stay & Retention** | **8.8** | 10-minute micro-chapters and sticky navigation excel at study flow. |

---

### 2. Sharpest NEW Findings (P0 / P1 / P2)

*   **[P1] Header CTA Color Collision:** The solid royal blue 'Sign in' button in the top header uses the exact same fill color as the primary hero 'Start Chapter 1 Free' action, causing optical friction and contradicting the 'No Login Required' trust badge.
    *   *Fix:* Convert the header 'Sign in' into a clean ghost/outline button.
*   **[P1] Mobile Parent Discovery Blindspot:** On 390px mobile viewports, the 'For Parents' top-nav utility link is hidden, forcing mobile parents to scroll past all student hero content to find trust verification.
    *   *Fix:* Add a quick-access 'Parents' shortcut pill inside the mobile profile drawer.
*   **[P2] Paper Theme Grid Vector Bleed:** On budget Android displays running low brightness to conserve battery, subtle background grid lines on the Warm Parchment theme bleed behind semi-transparent cards, causing subpixel shimmering.
    *   *Fix:* Ensure all content cards use a solid, opaque background fill (`#FBF9F1`).

---

### 3. Specific Verdicts from the 4 NEW Specialists

*   **Tier-3 Varanasi Student:** *"The dark and paper themes look amazing on my budget Realme phone, but that bright blue 'Sign in' button at the top almost scared me away because I thought I needed a coaching subscription. Once I clicked, the 10-minute math breakdowns were incredible."* **(Verdict: Minor Polish)**
*   **Class 10 Crammer:** *"During exam crunch weeks, I don't have time to hunt. The site is super fast, but you need an explicit status badge confirming whether all NCERT chapters (Ch 1–15) are fully indexed for 2026 boards right at the top."* **(Verdict: Minor Polish)**
*   **CBSE School Principal:** *"The academic rigor and clean design reflect well on Indian edtech standards. However, institutional trust is hurt when mobile parents cannot instantly locate verification badges without deep-scrolling past student marketing."* **(Verdict: Minor Polish)**
*   **WCAG Accessibility Architect:** *"The paper theme's coordinate geometry grid lines fail contrast thresholds when intersecting text containers. For strict WCAG compliance, all card surfaces must use 100% opaque solid fills to eliminate background vector interference."* **(Verdict: Minor Polish)**

---

### 4. High-ROI Fixes Worth Shipping Next

1.  **Demote Header Sign-In:** Switch the top-right header 'Sign in' button from solid blue fill to a neutral ghost/outline border, protecting primary conversion dominance.
2.  **Expose Mobile Parent Navigation:** Insert a compact 'For Parents' utility link into the mobile profile drawer or sticky utility bar.
3.  **Harden Paper Theme Cards:** Set container backgrounds to solid opaque parchment (`#FBF9F1`) to completely mask background graph grids on budget screens.

---
## Free-Tier Multi-Model Execution & Rate-Limit Audit

- **Total Rate-Limited (`HTTP 429`) Model Attempts:** `0` (all failed over automatically; `0` panels dropped)

| Stage | Model | Thinking | Thought Tokens | Status | Latency (ms) |
| --- | --- | --- | ---: | --- | ---: |
| `r2_pros_product_4g` | `gemini-3.5-flash-lite` | `high` | 1434 | `ok` | 5670 |
| `r2_pros_visual_color_ia` | `gemini-3.1-flash-lite` | `high` | 1512 | `ok` | 5249 |
| `r2_students_8` | `gemini-3.6-flash` | `high` | 0 | `http_503` | 7010 |
| `r2_students_8` | `gemini-3.5-flash-lite` | `high` | 2477 | `ok` | 7303 |
| `r2_teachers_4` | `gemini-3.5-flash-lite` | `high` | 1816 | `ok` | 6223 |
| `r2_parents_4` | `gemini-3.1-flash-lite` | `high` | 1666 | `ok` | 5435 |
| `r2_new_4_specialists` | `gemini-3.5-flash-lite` | `high` | 2085 | `ok` | 6384 |
| `r2_final_synthesis` | `gemini-3.5-flash-lite` | `high` | 1263 | `ok` | 5243 |