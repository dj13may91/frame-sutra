# Frame Sutra — Visual & Cast Design Decisions

## Why 2.5D Illustrated Desk Vignettes Instead of Glossy 3D

Frame Sutra serves as the structured curriculum companion to **@motionpadhai** on YouTube. Our video lessons rely on warm, flat-to-2.5D editorial vector/chalkboard storytelling—never glossy 3D renders, neon HUDs, or hyper-saturated coaching-app mascots.

Choosing **2.5D illustrated desk vignettes** (framed 4:3 scenes in warm daylight ink and paper tones) preserves direct visual continuity between the video player and the study desk:

- **Zero cognitive whiplash:** Moving from a @motionpadhai coordinate lesson into a Chapter Hub, Test Desk, or Examiner Report feels like stepping across desks in the same quiet studio.
- **Calm authority over coaching hype:** Desk scenes show concrete study instruments—chalkboards, NCERT shelves, ledger slips, pacing timers, transit stamps, and verification seals—reinforcing trust without flashy badges or loud gradients.
- **Dual-theme harmony:** The 4:3 illustrated scenes sit naturally inside both *Chalk-Paper* (light) and *Blueprint Slate* (dark) editorial card frames without harsh alpha cutouts.

---

## Cast & Outfit Mapping

Each desk role is paired with a specific character and outfit from the studio character sheets to signal function at a glance:

| Role | Default Name | Outfit / Sheet | Desk Props | Rationale |
| :--- | :--- | :--- | :--- | :--- |
| `faculty` | **Varsha Ma'am** | Varsha — Pine Mandarin ($\pi$ pin) | Coordinate chalkboard & axes | Pine green conveys calm subject mastery; the $\pi$ lapel pin anchors Mathematics immediately on the Home hero desk. |
| `examiner` | **Varsha Ma'am (Examiner)** | Varsha — Coral Yoke ($\sqrt{}$ pin) | Verified seal stamp & answer key | Same trusted faculty identity in a distinct Coral Yoke outfit with a $\sqrt{}$ pin so students recognize key-checking and verification receipts. |
| `librarian` | **Meera (Inkwell)** | Presenter Sheet 1 — Inkwell | Wooden bookshelf & NCERT folders | Teal/inkwell palette pairs naturally with archival folders, free PDFs, and bookmark shelves in the Account ledger. |
| `bursar` | **Karan (Ledger)** | Presenter Sheet 1 — Ledger | Study Pass receipt desk | Warm amber/ochre cues align with the Specimen Paywall accent (`--express-amber`) and calm, transparent Study Pass receipts. |
| `proctor` | **Rohan (Quill)** | Presenter Sheet 1 — Quill | Quiet exam timer desk | Muted slate-blue signals quiet focus during Test Runner briefings (and remains hidden once active questions start). |
| `quartermaster` | **Asha (Compass)** | Presenter Sheet 1 — Compass | Transit stamp press & subway map | Plum/compass aesthetic bridges the Subway Spine stations with tactile milestone credential stamps on the Account shelf. |

---

## Reserve Picks for Class 10 & Science Expansion

As Frame Sutra expands into Class 9 Science, Class 10 Mathematics, and Class 10 Science, additional verified looks are reserved on the character sheets so new subjects stay visually distinct without inventing a new style:

- **Varsha Sheet — Reserve Outfits:**
  - *Rose stole* — Reserved for **Class 10 Board Maths Revision / Express One-Shots**.
  - *Plum cardigan* — Reserved for **Class 9/10 Biology & Life Processes**.
  - *Navy blazer* — Reserved for **Class 10 Board Mock Paper Briefings / Senior Faculty**.
  - *Slate khadi* — Reserved for **Physics & Coordinate Optics / Mechanics**.
  - *Brown waistcoat* — Reserved for **Chemistry / Periodic & Reaction Lab Notes**.
  - *Gaurav* — Reserved as **Co-Faculty / Science Lab Instructor**.
- **Presenter Sheet 2 — Reserve Desk Clerks:**
  - *Marble* — Reserved for **Formula & Theorem Reference Vault**.
  - *Cobalt* — Reserved for **Board Past-Year Paper Archive**.
  - *Beacon* — Reserved for **Doubt & Concept Remediation Index**.
  - *Prism* — Reserved for **Science Experiment & Diagram Desk**.

---

## How to Rename Teachers or Swap Art

All cast names, titles, notes, and image paths live in one configuration file:

1. **Rename a teacher, clerk, or role note:**
   Edit [`src/config/cast.ts`](../src/config/cast.ts) and update `name`, `deskTitle`, `outfitLabel`, `accentColor`, or `defaultNote` for any role (`faculty`, `examiner`, `librarian`, `bursar`, `proctor`, `quartermaster`). Every page and component reads directly from `CAST_CONFIG`.
2. **Swap desk vignette artwork:**
   Drop a new 4:3 `.jpg` (recommended `1152x864` or matching 4:3 ratio) into [`public/cast/`](../public/cast/) and update the matching `sceneImage` path in `src/config/cast.ts` (or overwrite the existing filename in `public/cast/`).
