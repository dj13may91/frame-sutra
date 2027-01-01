# Frame Sutra — Round 9: 48-Persona 3-Round Randomized Mixer UI Review

> **Protocol:** 48 personas shuffled randomly into **8 groups × 6** across **3 rounds** (seeds: `[901, 902, 903]`) · **24 debates / 144 persona turns**
> **Models (non-Pro free tier):** `gemini-3.1-flash-lite, gemini-3.5-flash-lite, gemma-4-26b-a4b-it` · **HTTP 429s:** `1`
> **Raw Artifact:** `docs/review-assets/round9_48persona_3round_mixer.json`

---

## 1. Executive Verdict

The verdict is unanimous and absolute: **Stability is our only feature.** 

After three rounds of rigorous debate across 48 personas, it is clear that the platform is currently suffering from "developer-first" myopia. We have been prioritizing feature velocity over the fundamental reality of our user base: students on budget Android devices with 360px screens. 

We are officially declaring a **Feature Freeze** on all growth-oriented initiatives (AI, gamification, social bots). We will not build a "penthouse" on a cracked foundation. The current UI is leaking trust through deceptive labels ("Notify Me"), broken mobile layouts, and inaccessible interaction patterns. We will spend this cycle exclusively on hardening the core experience. If it doesn't make the app faster, more accessible, or more honest, it does not get merged.

---

## 2. SHIP NOW — What Really Makes Sense

| Feature / File | Priority | Consensus | Implementation Note |
| :--- | :--- | :--- | :--- |
| **360px Mobile Overflow** (`HomePage.tsx`, `LessonPlayerPage.tsx`) | **P0** | 8/8 | Remove all hardcoded pixel widths. Switch to `flex`/`grid` with `max-width: 100%`. |
| **Default Playback Speed** (`LessonPlayerPage.tsx`) | **P0** | 8/8 | Hard-set `playbackRate` to `1.0`. Do not default to 1.25x. |
| **"Notify Me" Rename** (`Header.tsx`, `AccountPage.tsx`) | **P0** | 8/8 | Rename to "Bookmark." Update toast copy to "Saved to this device." |
| **Popover Accessibility** (`CommandJump.tsx`, `OnboardingDialog.tsx`) | **P1** | 8/8 | Implement `onKeyDown` (Escape) and `onClickOutside` for all drawers/modals. |
| **OS-Aware Search** (`CommandJump.tsx`) | **P1** | 7/8 | Detect `navigator.platform`; show `Ctrl` for Windows/Android, `Cmd` for macOS. |
| **Jargon Purge** (Global) | **P2** | 8/8 | Search codebase for "lazy thumbnails" and "internal" strings; replace with user-friendly copy. |
| **Theme Token Sync** (Global) | **P2** | 7/8 | Consolidate Day/Night/Paper naming across all CSS modules. |

---

## 3. REJECTED / DEFERRED — What Did NOT Make Sense

*   **Gamification & AI Chatbots:** **REJECTED.** These were identified as "toxic distractions." We are not adding XP shops or AI assistants while our basic layout is broken on a standard budget phone. 
*   **Deceptive "Notify Me" Logic:** **REJECTED.** Using "Notify Me" for a local bookmarking feature is a dark pattern that destroys parent trust. It is now permanently rebranded as "Bookmark."
*   **Fullscreen-Exit Modals:** **REJECTED.** Any "Quick Note" drawer that forces a user out of full-screen video mode is a UX failure. These must be refactored into non-modal overlays.
*   **Developer-Centric Copy:** **REJECTED.** Terms like "lazy thumbnails" are amateurish. If a user sees an internal engineering note, we have failed. All such strings are to be purged.

---

## 4. Most Interesting Disagreements & Compromises

The most intense friction occurred between **Growth-focused personas** and **Accessibility/Budget-device advocates.** 

*   **The Playback Speed Compromise:** The "Exam-Crammer" personas fought hard for 1.25x default speed, arguing it respects the user's time. However, the "Foundational Learner" and "Teacher" personas successfully argued that 1.25x creates an immediate barrier to comprehension for struggling students. We compromised by keeping 1.25x as an *option* in the settings, but mandating 1.0x as the *default*.
*   **The "Polish" Debate:** A subset of groups argued that standardizing theme tokens was "unnecessary polish" compared to fixing mobile overflows. The consensus reached was that "polish" is actually "professionalism." We agreed to prioritize the 360px fix first, but keep the token standardization as a mandatory cleanup task to prevent future technical debt.

---

## 5. Non-Negotiable Implementation Guardrails

1.  **The 360px Rule:** No PR will be approved if it introduces hardcoded pixel widths that cause horizontal scrolling on a 360px viewport. This is the "kill switch" for any feature.
2.  **No Deceptive Copy:** Any UI label that implies server-side action (like "Notify Me") when the action is purely client-side (`localStorage`) is a violation of our brand integrity.
3.  **Accessibility First:** Every new or updated modal/drawer *must* support the Escape key for dismissal. If a user feels "trapped" in a UI element, the code is rejected.
4.  **No Bloat:** The engineering team is explicitly authorized to reject any feature request that includes "AI," "Gamification," or "Viral Loops" until the current WCAG and responsive layout debt is fully resolved. 

**Signed,**
*The Executive Review Committee*

---

## Appendix: Round-by-Round Merged Ledgers

### Round 1 Merged Ledger (seed `901`)

### ROUND 1 LEDGER: MERGED GROUP CONSENSUS

#### 1. Repeated Proposals & Support Count
*   **Fix 360px Mobile Horizontal Overflow:** Remove hardcoded pixel widths breaking budget Android screens. *(8/8 groups)*
*   **OS-Aware Search Shortcut:** Replace hardcoded macOS `⌘K` with dynamic `Ctrl+K` or platform-aware badge. *(8/8 groups)*
*   **Popover Dismissal Fixes:** Add Escape key handlers, click-outside triggers, and close buttons to info popovers. *(8/8 groups)*
*   **Remove Developer Jargon:** Strip internal terms like "lazy thumbnails" from student/parent-facing copy. *(7/8 groups)*
*   **Bump Micro-Text:** Enforce minimum 12px font size for pills, badges, and metadata to meet WCAG standards. *(7/8 groups)*
*   **Unify Navigation Labels:** Standardize desktop "Chapters" and mobile "Classes" terminology. *(6/8 groups)*
*   **Clarify "Notify Me" Scope:** Update toast copy to explicitly state bookmarks are saved locally (`localStorage`) to avoid misleading parents. *(6/8 groups)*
*   **Standardize Theme Tokens:** Unify conflicting theme naming conventions across components (e.g., Day, Slate, Paper). *(5/8 groups)*
*   **Reset Default Playback Speed:** Change default video speed from 1.25x to 1.0x for foundational NCERT learners. *(4/8 groups)*
*   **Note-Taking & Player UX:** Map Escape key to close the note drawer and ensure seamless video resumption. *(4/8 groups)*

---

#### 2. Sharp Disagreements & Split Opinions
*   **Pacing vs. Foundation (Playback Speed):** Coaching/online educators and foundational student personas insist default speed must be 1.0x to avoid intimidating struggling learners. Conversely, exam-crammers and revision-focused personas favor faster pacing (1.25x) to maximize study efficiency.
*   **Feature Scope vs. Core Polish:** Growth/marketing personas pushed for quick engagement hooks, clashing heavily with UX/accessibility specialists who demanded absolute zero new features until core layout overflows and unescaped popovers are resolved.

---

#### 3. Flagged Bad Ideas & Bloat (To Reject)
*   **Gamification & AI Chatbots:** Universal rejection across 7 groups of adding leaderboards, XP shops, or AI chat bots for this cycle. Core stability and mobile readability take absolute priority over feature bloat.
*   **Over-Engineering "Notify Me":** Strongly warned against building complex email/push backend integrations prematurely; keep it as a simple, transparent local bookmark.
*   **Internal Terminology Leakage:** Leaving developer-centric copy ("lazy thumbnails", platform shorthand) exposed in production UI, which destroys brand trust among non-technical parents and students.

### Round 2 Merged Ledger (seed `902`)

### ROUND 2 LEDGER: MERGED GROUP CONSENSUS

#### 1. Repeated Proposals & Support Count
*   **Fix 360px Mobile Horizontal Overflow:** Replace hardcoded pixel widths with fluid flex/grid containers to stop clipping on budget Android devices. *(8/8 groups)*
*   **Reset Default Playback Speed to 1.0x:** Foundational learners require 1.0x; 1.25x is deemed a barrier to entry for struggling students. *(8/8 groups)*
*   **Clarify "Notify Me" Scope:** Rename to "Bookmark" and update toast copy to "Saved to this device" to stop misleading users about non-existent push notifications. *(8/8 groups)*
*   **Standardize Theme Tokens:** Consolidate naming (e.g., Day, Night, Paper) across all components to resolve documentation and UI mismatches. *(7/8 groups)*
*   **Search Keyboard Navigation:** Implement ArrowUp/Down and Enter support; current search is unusable for classroom smartboards/keyboard-only users. *(6/8 groups)*
*   **OS-Aware Search Shortcut:** Dynamically toggle between `Ctrl` and `Cmd` labels; stop forcing macOS jargon on Windows/Android users. *(5/8 groups)*
*   **Remove Developer Jargon:** Purge terms like "lazy thumbnails" from student-facing UI to maintain brand trust. *(5/8 groups)*
*   **Popover Accessibility:** Mandate Escape key and click-outside dismissal for all popovers/drawers. *(4/8 groups)*

---

#### 2. Sharp Disagreements & Split Opinions
*   **Growth vs. Stability:** A strong divide exists between growth-focused personas (pushing for WhatsApp sharing and engagement hooks) and UX/accessibility leads. The latter group successfully argued that adding *any* new feature while the UI is broken on 360px screens is "brand suicide."
*   **Playback Speed:** While crammers/exam-focused personas initially favored 1.25x for efficiency, the overwhelming consensus from teachers and struggling student personas is that 1.0x must be the default to ensure comprehension for foundational NCERT learners.

---

#### 3. Flagged Bad Ideas & Bloat (To Reject)
*   **Gamification & AI Chatbots:** Universal rejection (8/8). All groups agreed to a hard freeze on these features until core responsive layouts and accessibility (WCAG) issues are resolved.
*   **Deceptive UI Labels:** The "Notify Me" label is officially rejected as a dark pattern; it must be renamed to reflect its actual function (local bookmarking).
*   **Developer-Centric Copy:** Terms like "lazy thumbnails" are flagged as "sloppy" and "internal-only." These must be stripped to prevent the platform from appearing like an unpolished prototype.
*   **Fullscreen-Exit Modals:** The "Quick Note" drawer is flagged as a UX trap; it must be refactored to a non-modal overlay to prevent forcing users out of full-screen video mode.

### Round 3 Merged Ledger (seed `903`)

### ROUND 3 LEDGER: FINAL MERGED CONSENSUS

#### 1. Repeated Proposals & Support Count
*   **Fix 360px Mobile Horizontal Overflow:** Replace hardcoded inline widths with fluid containers to prevent layout clipping on budget Android devices. *(8/8 groups)*
*   **Reset Default Playback Speed to 1.0x:** Foundational and struggling learners require 1.0x comprehension speed by default; 1.25x acts as an entry barrier. *(8/8 groups)*
*   **Clarify "Notify Me" Scope:** Rename to "Bookmark" and update toast copy to "Saved to this device" to eliminate misleading push-alert dark patterns. *(8/8 groups)*
*   **Remove Developer Jargon:** Purge terms like "lazy thumbnails" from student-facing UI to preserve institutional trust. *(8/8 groups)*
*   **Popover & Drawer Accessibility:** Mandate Escape key support, click-outside dismissal, and eliminate fullscreen-exit traps for all overlays. *(8/8 groups)*
*   **OS-Aware Search Shortcuts & Keyboard Nav:** Dynamically toggle between `Ctrl` and `Cmd` labels and add ArrowUp/Down and Enter support for smartboard/keyboard-only users. *(7/8 groups)*
*   **Standardize Theme Tokens:** Consolidate Day, Night, and Paper nomenclature across all UI components to fix documentation mismatches. *(7/8 groups)*

---

#### 2. Sharp Disagreements & Split Opinions
*   **Prioritization Friction (Polish vs. Foundation):** While unanimous consensus was reached on fixing layout and speed, minor debates surfaced regarding design token standardization. A subset of groups argued that unifying theme nomenclature is secondary polish that should not dilute focus from urgent 360px mobile fixes.
*   **Growth vs. Stability:** Growth-focused personas made weak attempts to reintroduce engagement hooks, but were aggressively overruled by accessibility and budget-device advocates demanding a zero-defect core experience.

---

#### 3. Flagged Bad Ideas & Bloat (To Reject)
*   **AI Chatbots, Gamification & Leaderboards:** Universal rejection (8/8). Enforced a strict, non-negotiable freeze on all gamification and AI features until core responsive layouts and WCAG accessibility debts are completely cleared.
*   **Deceptive Notification Copy:** The "Notify Me" label is permanently rejected as a dark pattern; local storage actions must never masquerade as push alerts.
*   **Internal Code Jargon:** Displaying raw engineering notes (e.g., "lazy thumbnails") to students and parents is flagged as an amateur, brand-damaging practice.
*   **Trapping Modals:** Quick Note drawers that force users out of full-screen video mode are rejected as severe UX traps.
