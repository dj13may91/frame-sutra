# Frame Sutra — Round 10: 48-Persona Review (Study Fullscreen Default, Note Confirm & Continue Card)

> **Tallies (out of 48 personas):** `{"q1_fullscreen": {"STUDY_FS_DEFAULT_FS0": 48}, "q2_highlight_controls": {"HIGHLIGHT_CONTROLS": 48}, "q3_delete_confirm": {"INLINE_CONFIRM": 48}, "q4_card_layout": {"UNBALANCE_AND_PILL_BELOW_THUMB": 48}}`
> **Synthesizer:** `gemini-3.5-flash-lite` · **Raw:** `docs/review-assets/round10_48persona_fullscreen_card_review.json`

# 48-Persona UX Consensus Summary

Across all 8 diverse cohorts (48 total personas including students, teachers, parents, edtech pros, and edge cases), voting achieved a **100% unanimous consensus (48/48)** across all decisions:

* **Q1 (Fullscreen):** `STUDY_FS_DEFAULT_FS0` (48/48)
* **Q2 (Controls):** `HIGHLIGHT_CONTROLS` (48/48)
* **Q3 (Deletion):** `INLINE_CONFIRM` (48/48)
* **Q4 (Card Layout):** `UNBALANCE_AND_PILL_BELOW_THUMB` (48/48)

### Key Nuances
* **YouTube `fs=0` Tradeoff:** Overriding native video fullscreen (`fs=0`) ensures synchronized study notes remain visible. This intentional friction blocks YouTube-induced distractions, aids ADHD focus, and preserves dual-screen teacher workflows.
* **Mobile Landscape & Layout:** Placing category pills below thumbnails and unbalancing title text-wraps optimizes vertical space on constrained mobile viewports and smartboards, eliminating dead-zone awkwardness.

### Final Build Spec
1. **Fullscreen Mode:** Enforce `STUDY_FS_DEFAULT_FS0` to keep the notes overlay anchored during playback.
2. **Control Discovery:** Apply `HIGHLIGHT_CONTROLS` to primary learning actions for low-friction onboarding.
3. **Action Flow:** Implement `INLINE_CONFIRM` for swift, zero-popup progress management.
4. **Card UI:** Deploy `UNBALANCE_AND_PILL_BELOW_THUMB` to maximize readability and vertical efficiency on mobile.
