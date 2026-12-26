# Frame Sutra — Roadmap & Agent Handoff Plan

**Last updated:** Dec 26, 2026  
**Live URLs:** https://framesutra.cloud.run · https://frame-sutra-dmn44dtv6a-de.a.run.app  
**GCP / Firebase:** Project `molten-ability-54flp` (Starter Tier, region `asia-east1`), Cloud Run service `frame-sutra`, Firestore Enterprise DB `frame-sutra-db`  
**Related docs:** [`docs/UI_REVIEW.md`](./UI_REVIEW.md) · [`docs/DESIGN_DECISIONS.md`](./DESIGN_DECISIONS.md)

---

## Completed Baseline (Phases 1–6)

- **Phases 1–3:** Editorial paper/ink design system, dual-state Student/Parent [`HomePage.tsx`](../src/pages/HomePage.tsx), class onboarding & switcher, in-page PDF viewer, folded Mind Map with Recall mode, `youtube-nocookie` embed, and [`TrustPage.tsx`](../src/pages/TrustPage.tsx).
- **Phase 4 (Student Learning Loop):** Weak-topics engine ([`src/utils/learning.ts`](../src/utils/learning.ts)), Today's Plan + Exam Countdown, 15-min fix list on [`AttemptReportPage.tsx`](../src/pages/AttemptReportPage.tsx), timestamp notes in [`LessonPlayerPage.tsx`](../src/pages/LessonPlayerPage.tsx), and separate **Watched · Practised · Tested** progress states.
- **Phase 5 (Parent Loop & Print Kits):** URL-synced ARIA tabs on [`AccountPage.tsx`](../src/pages/AccountPage.tsx), live Weekly Parent Report (WhatsApp / copy / print), one-click **Print chapter kit** on [`ChapterHubPage.tsx`](../src/pages/ChapterHubPage.tsx) + `@media print`, and two-step **Delete my account & study data** flow.
- **Phase 6 (Performance, Media & Header Polish):** WebP image diet (`public/cast/` `3.6 MB → 166 KB`, brand icon `402 KB → 6 KB`), click-to-play YouTube facade, PDF skeleton + offline fallback, 44px touch targets, scroll-hide header on reading pages, slim 5-slot Top Bar, and hardened [`firestore.rules`](../firestore.rules) (audit score **4/5**).

---

## Next Phases (Pick Up Here)

### Phase 7 — Fast First Load, PWA Offline Mode & Coming-Soon Capture
*No new cloud infrastructure or billing upgrade required.*

1. **Route-level Code Splitting (`React.lazy` + `Suspense`)**
   - **Files:** `src/App.tsx`, `vite.config.ts`
   - **Goal:** Split heavy routes (`LessonPlayerPage`, `TestRunnerPage`, `AttemptReportPage`, `AccountPage`, `ChapterHubPage`, `TrustPage`) and vendor chunks (`firebase`, `katex`) to cut the `~1.32 MB` main JS bundle for 4G Android devices.
   - **Done when:** Main entry chunk is `< 350 KB` minified (gzip `< 120 KB`), route transitions show a lightweight skeleton fallback, and `npm run build` produces clean split chunks.

2. **Installable PWA + Offline PDF Caching**
   - **Files:** `public/manifest.webmanifest`, `public/sw.js` (or minimal Vite SW), `index.html`, `src/main.tsx`
   - **Goal:** Allow students to install Frame Sutra to their Android home screen (`display: standalone`, theme color matching paper/ink) and cache shell assets + previously opened chapter PDFs for offline revision.
   - **Done when:** Valid web manifest linked in `index.html`, icons in `public/brand/` (`192px` & `512px` PNG/WebP), service worker registers cleanly in production without breaking Cloud Run refreshes or Firebase Auth redirects.

3. **"Notify me" Capture on Coming-Soon Chapters**
   - **Files:** `src/pages/CatalogPage.tsx`, `src/pages/HomePage.tsx`, `src/state/StudyContext.tsx`, `firestore.rules`
   - **Goal:** Replace dead-end *Coming soon* cards with an interactive **Notify me** toggle (stored locally for guests and persisted per-user in `study_progress.notifyChapterIds` for signed-in users).
   - **Done when:** Users can toggle notifications on upcoming chapters, state persists across reload/sign-in, and `firestore.rules` validates optional `notifyChapterIds` (list, `size <= 50`) and re-scores `>= 4`.

---

### Phase 8 — Content & Catalog Expansion
*Highest student value — expands beyond Class 9 Maths Ch. 1.*

1. **Wire Real Chapters (Class 9 Maths Ch. 2+, Class 10 Maths, Science)**
   - **Files:** `src/data/seed.ts`, `src/config/cast.ts` (if adding subject presenters)
   - **Goal:** Populate real `@motionpadhai` YouTube video IDs, exact chapter timestamps (`chapters_json`), NCERT *Ganita Manjari* section refs, verified free PDF links, and auto-scored `TestPack` questions with `remediation_lesson_slug` + `remediation_time_sec`.
   - **Guardrail:** Never invent fake YouTube IDs, fake view counts, or unverified solutions. Mark chapters `is_published: true` only when videos and notes are real.

2. **Optional Live Channel Sync**
   - **Goal:** Add a repeatable script (using YouTube Data API v3 or `@motionpadhai` feed) to refresh real published video count and verify all `youtube_video_id` entries in `src/data/seed.ts` are live and embeddable.

---

### Phase 9 — Real ₹79 Payments & Server-Side Entitlements
*Turns demo unlocks into real monetization. Note: Secret Manager / backend secrets require upgrading `molten-ability-54flp` from Starter Tier via `add-billing`.*

1. **Razorpay Checkout + Server-Side Verification**
   - **Files:** `server.js`, `src/state/StudyContext.tsx`, `src/components/SpecimenPaywall.tsx`, `package.json`
   - **Goal:**
     - Add `/api/payments/create-order` and `/api/payments/verify` (plus webhook handler) in `server.js`, authenticating callers via Firebase ID token (`Authorization: Bearer <idToken>`) verified with `firebase-admin`.
     - Verify Razorpay HMAC signature server-side, then write `entitlements/{uid}_{testPackId}` via Firebase Admin SDK with real `sourceOrderId`.
     - Store `RAZORPAY_KEY_SECRET` and webhook secret in Google Cloud Secret Manager (`--set-secrets`, never plaintext env vars).

2. **Lock Down `firestore.rules` (Score 4/5 → 5/5)**
   - **Files:** `firestore.rules`
   - **Goal:** Change `match /entitlements/{entitlementId}` to `allow create: if false;` so clients can never self-grant paid test packs. Optionally migrate `lessonNotes` to a subcollection `study_progress/{ownerId}/lesson_notes/{noteId}` for per-note schema/size validation.
   - **Done when:** Independent `firebase-rules-auditor` scores `>= 4` (target `5`), rules are released via `gcloud alpha firebase security-rules release`, and end-to-end test payment unlocks the pack.

---

### Phase 10 — Lesson-Scoped Doubt Helper & Shareable Parent Link
*Differentiator v2.*

1. **Lesson-Scoped AI Doubt Helper**
   - **Files:** `server.js`, `src/pages/LessonPlayerPage.tsx`
   - **Goal:** Add a calm "Ask about this lesson" helper grounded strictly in the current lesson's approved summary, concepts, NCERT exercise refs, and timestamp marks — always linking back to the exact second to rewatch. Never act as a general-purpose chatbot.
   - **Note:** Requires Gemini API key via Secret Manager (post Starter Tier upgrade) or Firebase AI Logic.

2. **Shareable Read-Only Parent Snapshot Link**
   - **Files:** `src/pages/AccountPage.tsx`, `src/pages/ParentSnapshotPage.tsx` (new), `firestore.rules`
   - **Goal:** Let a student/parent generate an expiring, revocable read-only snapshot link (e.g. `/parent/:token`) showing weekly lessons watched, test scores, and weak topics without requiring the parent to sign in.

---

## Agent Guardrails & Workflow

- **Design voice:** Warm paper/ink editorial tokens (`src/styles/tokens.css`, `src/styles/global.css`), plain everyday vocabulary (no coaching hype, no made-up metaphors), honest animated-guide framing, and 44px mobile touch targets.
- **Cost & parallelism:** Delegate well-scoped file edits to cheaper subagents (`flash`) on disjoint files; verify with `npx tsc --noEmit && npm run lint && npm run build`.
- **Firestore rules gate:** Always author `firestore.rules` via `firestore-rules-author`, score via `firebase-rules-auditor` until `>= 4`, and deploy via `gcloud alpha firebase security-rules release "cloud.firestore/frame-sutra-db"`.
- **Cloud Run deploy (Starter Tier):** Build locally (`npm run build`), prune dev deps (`npm prune --omit=dev`), and deploy with:
  ```bash
  CLOUDSDK_CORE_INTERACTIVE_UX_STYLE=OFF gcloud alpha run deploy frame-sutra \
    --project=molten-ability-54flp --billing-project=molten-ability-54flp \
    --source . --no-build --base-image=nodejs22 --run-upload \
    --region=asia-east1 --allow-unauthenticated \
    --max=1 --no-cpu-boost --labels=managed-by=antigravity --quiet
  ```
