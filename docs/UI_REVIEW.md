# Frame Sutra: UI Review (Dec 2026)

**Scope:** Home, Classes, Chapter Hub, Lesson Player, Tests, Profile (`/account`), About. Checked on desktop (1280px) and mobile (390px), signed out, plus a read of the source.
**Audience:** Class 9–10 students (daily use) and parents (trust and payment).
**Evidence:** what the live app shows and what the code does. The Mobbin reference search was blocked (it needs a paid plan), so the layout suggestions below are my own judgement, not copied from other products.

---

## 1. Verdict

The base is strong. The editorial paper look, the free-first stance, timestamped lessons and the "try one question before paying" test card all point in the right direction. Three things hold it back:

1. **Mobile is broken** on the screens students use most.
2. **Too much made-up vocabulary.** Words like Station, Metro Line, Ledger, Specimen, Bursar, Stamps and Receipt make people decode the site before they can use it.
3. **Parents have nothing to go on.** There is no real teacher, no proof, no contact details and no progress view for them.

Fix those and it reads as a product, not a side project.

---

## 2. What works (keep)

| What | Why it works |
|---|---|
| Serif headline, warm paper and ink palette, light and dark themes driven by tokens ([`tokens.css`](../src/styles/tokens.css)) | Calm and studious, nothing like the neon look of coaching apps. Parents will find it believable. |
| **Resume Lxx · mm:ss** as the main button | One tap back to where you stopped. This is the right first action for a returning student. |
| Free-first copy ("no sign-up wall", every video free) | Honest pricing. It removes the first objection a parent has. |
| Try one test question before paying (`SpecimenPaywall`) | Try before you buy, at ₹79. Keep it. |
| Timestamp chips in the player, and wrong answers that link back to the exact moment in the video | **This is the differentiator** (see §8). |
| Learn / Revise switch | Matches how students actually study before exams. |
| ⌘K Jump search, PDF preview dialog, KaTeX maths | Feel polished. KaTeX renders cleanly. |
| Varsha Ma'am illustration on Home | A warm, Indian, recognisable face. Model for a teacher per subject (see §4). |

---

## 3. Fix now (bugs, P0)

| # | Issue | Where | Fix |
|---|---|---|---|
| 1 | **Header overflows on mobile.** "Frame Sutra" wraps to two lines, the Sign-in button is cut off, the theme toggle is pushed off-screen and the page scrolls sideways. | `Header.tsx`, every page | Below 640px, show only the logo, search icon and avatar or sign-in. Move the streak, the theme toggle and the "Jump…" label into the Profile tab. |
| 2 | **Syllabus spine is unreadable on mobile.** Seven columns squeeze into 390px and the text overlaps. | `SubwaySpine.tsx` | Below 640px, make it a **vertical list** (dot, title, duration, status), or a horizontal row the student can swipe with scroll snapping. |
| 3 | **"CLASS 010"** and "CH010" will show up. The code puts a literal `0` in front of the number. | `HomePage.tsx:144`, `CatalogPage.tsx:153`, `ChapterHubPage.tsx:61`, `LessonPlayerPage.tsx:99,390`, `AccountPage.tsx:469`, `VerificationDrawer.tsx:92` | Use `String(n).padStart(2,'0')`. `ChapterHubPage` also hard-codes "CLASS 09 MATHS". |
| 4 | **New visitors see "Resume L04 · 05:13"** for progress they never made (it comes from seed data). | `HomePage.tsx:34`, `StudyContext` | If there is no history, show **Start Chapter 1** instead. Show Resume only when the history is real. |
| 5 | **Demo controls show on the live Profile page** ("Unlock Ch 1 Pack (Demo)", "Reset Demo"). | `AccountPage.tsx:609–656` | Show them only when `import.meta.env.DEV` is true. Move the theme setting into a proper Settings row. |
| 6 | The bottom tab bar covers the footer on mobile. | `global.css` `.mobile-nav` | Add `padding-bottom: calc(nav height + env(safe-area-inset-bottom))` to `body`. |
| 7 | "Coming Soon" chapters still show an active **Open Hub →** button. | `CatalogPage` | Disable it and label it "Releasing <month>". Offer a "Notify me" option. |
| 8 | Guests see the monogram "ST" (from the fallback word "Student"). | `AccountPage.tsx:55` | Show a neutral person icon for guests. |

---

## 4. Needs change (P1)

**Copy and naming.** This is the biggest change, and it costs almost nothing.
- Rename for a 14-year-old and their parent: Station → **Lesson**, Metro Line / Spine → **Chapter path**, Specimen → **Free sample question**, Ledger / Receipts → **Purchases**, Stamps → **Badges**, Examiner Report → **Test report**, Express Bypass → **One-shot revision**, Guest Study Desk → **Your study profile**.
- **Keep the institute idea, but be honest that the cast are avatars.** A cast suits a site with several subjects. But the teachers are animated presenters, not real faculty, so the site must never present them as people with credentials. If a parent works out on their own that "Varsha Ma'am" isn't real, you lose more trust than the character ever earned.
  - **Call them presenters or guides, not faculty.** One avatar per subject (Varsha for Maths, the planned ones for Science). Each appears across their subject: Home tile, chapter hub, lessons, test report. That keeps the institute feel and tells students which subject they're in at a glance.
  - **Say it once, plainly, and proudly:** *"Lessons are presented by animated guides. Every script, solution and test is written and checked by our team."* The avatar becomes a feature (consistent, calm, no distractions), not something hidden.
  - **Put the trust in the real people behind the content.** Add a short "Who makes Frame Sutra" block: the creator or team (a name, a photo or just initials, background, subject expertise), and what "human-verified" means step by step. The site already claims "Human-verified curriculum", so show the human.
  - **Office roles** (Bursar, Quartermaster, Proctor, Librarian): drop the role names from the UI. Keep at most one or two as small helpers in empty states or the checkout, never as big vignette cards that push the content down.
  - **Labels stay plain** ("Purchases", not "Ledger"). The characters carry the personality; the words should never need decoding.
  - Cut each image to under 60 KB (see §9) so adding more presenters stays cheap.
- The hero line, "calm study desk… transit-style curriculum spine with zero coaching hype", describes the design. Lead with the outcome instead: *"Class 9 Maths, chapter by chapter. Free videos, notes and tests that tell you exactly what to rewatch."*
- The channel is Hinglish, but the site is formal English. Label it once ("Videos in Hinglish") and add Hindi lines where students skim (empty states, buttons).
- Too much monospace: `CHAPTER 01 · NCERT GANITA MANJARI PART 1`, `STN L01` and similar labels are on nearly every card. Keep mono for codes and timers only.

**Visual hierarchy**
- The Home hero card, the spine card and the course cards all carry the same visual weight, so nothing clearly leads after the hero. Make the spine the hero for returning students, and push the marketing blocks down.
- The grainy noise texture over the whole page gets muddy on low-end Android screens. Turn it down or limit it to cards.
- 433 inline `style={{…}}` blocks: the token system is being bypassed. Move them into classes, or the look will drift as more pages are added.

**Parents**
- The About page is a single card. It needs: who makes the content (the real creator or team, not the avatar), how solutions are verified, an honest note that lessons use animated presenters, a contact email or WhatsApp number, and a refund policy in plain words.

---

## 5. What Home should look like

Two states from the same route.

**A. New visitor (student or parent)**
1. **Hero:** an outcome headline, then *Start Chapter 1 free* (main button) and *See a sample test* (secondary). On the right, a muted 20-second lesson clip or Varsha Ma'am. Show one honest line underneath: subscriber count, videos published, "Matches the NCERT 2025–26 *Ganita Manjari* books".
2. **Try it now:** an inline sample question. If they answer wrong, show "Rewatch 03:12 of L02 →". This shows the product working in 10 seconds.
3. **Choose your class:** Class 9 / Class 10 × Maths / Science as four large tiles, with live or "releasing <month>" status.
4. **How it works:** 3 steps (Watch, Practise, Fix weak spots). Keep it short.
5. **Why Frame Sutra is different:** 4 short rows, copy in §8b.
6. **For parents:** a strip with who makes the content, what's free and what's ₹79, a sample of the progress report, the refund policy and a contact link.
7. **FAQ** (in `<details>`), then the footer.

**B. Returning student (signed in, or local history)**
1. **Continue card:** lesson thumbnail, title, progress bar, *Resume 05:13*.
2. **Today's plan:** 1–3 items ("Finish L04 · 8 min", "Revise L02 weak spot", "Ch 1 test, 20 min").
3. **Chapter path** (the spine, vertical on mobile).
4. **Weak topics:** taken from wrong answers in tests, each with a timestamp link.
5. Streak and exam countdown, small and in one row.

## 6. What Profile should look like

Today it is a library of purchases. It should be about **progress first, purchases second**.

1. **Header:** avatar, name, class and board (editable), streak and badges in one compact row. Sign-out goes into Settings, not the header.
2. **Progress overview:** % done per chapter, time studied this week, last test score and its trend.
3. **Weak topics:** auto-built from test attempts, each with a "Rewatch" timestamp.
4. **Tabs:** My tests (attempts + report) · My packs (purchases + PDFs) · Saved / Notes · Badges.
5. **Parent access:** "Share weekly report" by email or WhatsApp link, or a read-only parent link.
6. **Settings:** class, language, theme, notifications, privacy, delete account.

Tabs: give each its own URL (`/account?tab=tests`) and support arrow keys, as the ARIA tabs pattern expects. Today the tabs use both `aria-pressed` and `aria-selected`; use only `aria-selected`.

---

## 7. Missing components

| Component | For | Priority |
|---|---|---|
| First-run onboarding (pick class, subject, exam month) | Student | P0 |
| "Who makes Frame Sutra" (real creator or team) + an honest note that lessons use avatar presenters | Parent | P0 |
| Contact / support (email, WhatsApp) | Parent | P0 |
| Weak-topics panel | Student | P1 |
| Parent weekly report (email or a shareable link) | Parent | P1 |
| Exam countdown + study plan | Both | P1 |
| Notes / bookmarks on lesson timestamps | Student | P1 |
| Privacy note for minors and an account deletion path | Parent | P1 |
| FAQ, pricing comparison (Free vs ₹79) | Parent | P1 |
| Loading skeletons and offline / error states for the PDF viewer and YouTube player | Both | P2 |
| Share a lesson or result card to WhatsApp | Student | P2 |
| PWA install and offline PDFs | Student | P2 |

---

## 8. How to stand out without looking like a side project

**Stand-out bets** (build on what already exists):
1. **"Wrong answer → exact second to rewatch."** No competitor makes this the headline. Put it on Home as a live demo (§5 A2). It is the whole pitch in one interaction.
2. **Weak-spot plan.** After every test, show a 15-minute fix list built from timestamps. Students get direction, and parents get something concrete.
3. **Parent report in one glance.** Every Sunday: what was watched, the score, the weak topics. It is a strong reason to buy that coaching apps make noisy, and this one would be calm.
4. **Matched to the new NCERT books** (Ganita Manjari, 2025–26). Many older sites haven't caught up yet. Say it clearly and show the edition on every chapter.
5. **Printable kit per chapter** (mind map, worksheet, test). Students in India still study on paper. Make "Print chapter kit" a first-class button.

**Professional guardrails:**
- One illustration style, one accent colour, one type scale. New characters are added **per subject** (a teacher), not **per feature** (a clerk). At most one character per screen.
- Plain labels over themed labels. The metaphor lives in visuals (the line and dots), never in words people have to learn.
- Show only real numbers. No placeholder stats, "Receipt" IDs or fake progress for guests.
- No demo or prototype controls in production builds. No "v1" wording ("V1 AUTO-SCORED TEST SERIES").
- Keep gamification small: a streak and five badges is enough. Avoid confetti, XP and leaderboards for this audience.
- A real person, a real email address, a real refund policy. These are what make a site look like a business. Avatars present the lessons; real people stand behind them.
- Consistent sentence case. Today the labels mix ALL-CAPS mono, Title Case and sentence case.

---

## 8b. "Why Frame Sutra is different" (copy for Home and About)

Rule: every row must be something a visitor can **check on the page**, not an adjective. Pair each with a tiny visual (a timestamp chip, a book cover, a PDF thumbnail), not an icon.

| Heading | One line | Proof shown beside it |
|---|---|---|
| **Wrong answer? We show you the exact second to rewatch.** | Every test question links to the moment in the lesson that explains it. | A live chip: "Q3 wrong → Rewatch L02 · 03:12" |
| **Built on the new NCERT books.** | Chapter by chapter on *Ganita Manjari* (2025–26), not old-syllabus videos re-labelled. | The book cover and edition on each chapter |
| **Free to learn. Pay only for tests.** | All videos and the chapter notes are free. Auto-scored test packs are ₹79 per chapter, with no subscription. | A Free vs ₹79 table |
| **Animated lessons, checked by people.** | Calm avatar presenters with no ads, no noise and no hype. Every script, solution and answer key is checked by our team before it goes live. | "Checked on <date>" on each chapter (already in the Verification drawer) |

Optional fifth row once it ships: **"A weekly report parents can read in 30 seconds."**

Don't write: "best", "India's #1", "expert faculty", "AI-powered", "lakhs of students", or any number you can't show today.

---

## 8c. Merged from the second review (mobile screenshots, other agent)

These points agree with the review above: demo controls, a Continue card, profile led by progress, a parent view, and wrong answers mapped to what to revise. New points worth adding:

- **Text size and contrast on mobile.** The metadata, timestamps and secondary buttons are too small. Set a floor of 14px for metadata and 16px for body text, and check the dark-theme `--ink-muted` on cards.
- **One primary button per screen.** The Lesson page has Mark Complete, Next, Ask a doubt and Watch on YouTube all at similar weight. Make **Next lesson** the main one (or **Mark complete & next**).
- **Rename "Verification"** in the player to "How this was checked", or fold it into Notes.
- **Receipt ID and purchase date** should be secondary or collapsed on pack cards. Lead with what the pack gives you.
- **Don't claim mastery from views.** Chapter "readiness" should come from practice and test results, not from watch time or Mark Complete clicks. Show watched, practised and tested as three separate states.
- **Explain streak and grace days** in one line, or hide them until they matter.
- **In the player:** captions or a transcript, a playback-speed control, and a resume point marker.
- **Later:** an AI helper that only answers from the approved lesson material (hints, a different explanation) and links back to timestamps. No general chatbot.
- **Footer basics:** privacy, terms, refunds, and where the content comes from (copyright).

---

## 9. Performance and accessibility (from Modern Web Guidance)

- **Images:** the six cast JPGs total about 3.6 MB (500–700 KB each), and the 412 KB logo JPG is used as the favicon and in the header. Convert to AVIF/WebP at around 2× display size (each should be under 60 KB), and use an SVG or a 32px PNG for the favicon.
- **LCP:** add `fetchpriority="high"` plus `width` and `height` to the hero image (Varsha Ma'am). Use `loading="lazy"` on the other avatar images. None of them set dimensions today, which risks layout shift (CLS).
- **YouTube:** switch to `youtube-nocookie.com/embed` (privacy for minors), and load a click-to-play thumbnail instead of the iframe straight away.
- **Fonts:** three Google font families (Jakarta, Newsreader, JetBrains Mono) load before the page can render. Self-host them or cut to two, and set fallback font metrics so text doesn't jump when the fonts arrive.
- **Header:** hide it while the student scrolls down and bring it back on scroll up, on reading-heavy pages (the player and the chapter hub). Keep sticky bars under 12% of the viewport.
- **Semantics:** keep one visible `<h1>` per page (the chapter hub has four in the DOM). Hidden `<img src="">` elements show up in the chapter and tests pages; remove them.
- **Tap targets:** several `btn-sm` icon buttons (download, theme) are about 28–32px. Make them at least 44px on touch screens.

---

## 10. Suggested order

1. P0 bugs (§3): about one day.
2. Copy rename and cutting the extra characters (§4): about one day.
3. Home: the new-visitor and returning-student states (§5).
4. Profile restructure with weak topics (§6).
5. Parent report and onboarding (§7, §8).
