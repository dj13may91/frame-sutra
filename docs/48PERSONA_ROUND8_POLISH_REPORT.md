# Frame Sutra — Round 8 48-Persona Polish Review

> **Panel:** 48 personas across 8 cohorts (`thinkingLevel: "high"`) · **HTTP 429s:** `0`

# 48-Persona Vote Results & Final Build Spec

### 1. Exact Vote Tallies (48 Total)
* **Q1 (Continue Card / OTT Bar):** 
  * **48 / 48** → `APPROVE_TALLER_BLUE_BAR`
* **Q2 (Free Pill / Monetization):** 
  * **26 / 48** → `FREE_PLUS_INFO_ICON` (Winner)
  * **22 / 48** → `FREE_PLUS_SIGNIN_SYNC`
* **Q3 (Class Selector):** 
  * **48 / 48** → `SINGLE_SELECTOR_IN_HEADER`
* **Q4 (Trust & Layout Cleanup):** 
  * **48 / 48** → `APPROVE`

---

### 2. Honest Pushback & Nuance
* **The Q2 Ideological Split (26 vs 22):** Teachers, parents, and UX specialists favored the `(i)` info icon to keep the interface non-aggressive. Conversely, student and brand cohorts strongly pushed for `FREE_PLUS_SIGNIN_SYNC` to drive immediate account creation and cloud syncing. 
* **Mobile Touch Mechanics:** On touchscreens, hover states fail. The winning `(i)` tooltip *must* use a explicit **tap-to-toggle/dismiss** mechanism rather than hover-only tooltips to prevent dead states on budget mobile devices.
* **Class 10 Discoverability:** Moving the class selector exclusively to the header requires high-contrast styling. Rushed board-year students (Class 10) must instantly perceive where to switch classes without hunting through navigation.

---

### 3. Exact Final Build Spec to Ship
* **Continue Card (Q1):** Ship the taller blue card container featuring the sleek, edge-to-edge OTT progress bar. Eradicate truncated chapter titles to ensure instant scannability for social traffic.
* **Free Pill (Q2):** Implement the winning `FREE_PLUS_INFO_ICON` paired with a mobile-optimized **tap-to-open** modal. *Compromise:* Include a subtle "Sign in to sync" link inside the expanded info state to capture sign-in intent.
* **Class Selector (Q3):** Retain **only** the single class selector in the sticky header. Purge all redundant hero-level class switchers to maximize screen estate and reduce cognitive load.
* **Trust Cleanup (Q4):** Execute full hero decluttering—stripping wrapped streak pills, misaligned badges, and verbose text blocks to project a premium, authoritative EdTech standard.