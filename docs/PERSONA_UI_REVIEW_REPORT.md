# Frame Sutra — 5-Iteration 22-Persona UI/UX & Metadata Review Report

**Date:** 2026-12-31 14:01 UTC  
**Panel:** 22 Reusable Personas (`docs/review-assets/personas.json`)  
**Visual Evidence:** Saved Desktop, Mobile & Dark-Mode Screenshots (`docs/review-assets/screenshots/manifest.json`)  
**Raw 5-Iteration Data:** `docs/review-assets/persona_review_5iter.json`

---

# Executive Summary & Scorecard

Frame Sutra is currently a high-quality content engine trapped inside a "marketing brochure" UI. While the brand promise of "Zero Ratta" and "Human-Verified NCERT" resonates deeply across all 22 personas, the technical friction—specifically a 4-click path to playback and collapsed utility panels—is actively killing retention. 

The proposed redesign pivots the platform from a marketing site to a **High-Velocity Study Launcher**. By flattening the Information Architecture (IA) and automating metadata sync, we project a transformative leap in user satisfaction.

| Metric | Current UI (Iter 1) | Projected (Iter 3) | Delta |
| :--- | :---: | :---: | :---: |
| **Ease of Viewing** | 5.64 | 9.23 | **+3.59** |
| **Likeness** | 7.09 | 9.18 | **+2.09** |
| **Retention Likelihood** | 5.36 | 8.68 | **+3.32** |

---

# What Personas Like Today (Keep & Protect)

*   **The "Zero Ratta" Brand Soul:** Every cohort, from struggling students like Priya Yadav to media execs like Siddharth Rao, cited the "Zero Ratta" promise and "Human-verified" badges as the primary trust drivers.
*   **Warm-Paper Aesthetic:** The default light theme is praised for being "calm" and "encouraging" (Kavita Menon), distinguishing it from aggressive "EdTech corporate" styles.
*   **NCERT Exercise Badges:** Toppers (Aarav Mehta) specifically value the visual tagging of exercise solutions within the video timestamps.
*   **Hinglish Accessibility:** The language-market fit is perfect for the target demographic (Shobha Devi).

---

# Top Drop-Off Killers & Exact Fixes

1.  **The 4-Click Funnel (Severity: Critical)**
    *   *The Issue:* Users arriving from YouTube expect immediate play but face a 4-click journey through marketing cards.
    *   *The Fix:* Implement the **Study Launcher**. Replace the brochure fold with a Class/Subject/Chapter selector that triggers playback in **1 click** for returning users and **2 clicks** for new ones.
2.  **Collapsed Utility Panels (Severity: High)**
    *   *The Issue:* `showAllTimestamps` and `queueOpen` defaulting to `false` hides the most used tools (NCERT exercise links and lesson lists).
    *   *The Fix:* Hard-code these to `true`. Utility tools are not "secondary content" (Tanvi Kulkarni).
3.  **Stale Metadata & Broken PDF Links (Severity: High)**
    *   *The Issue:* UI references `@motionpadhai` and hardcoded Drive links that don't match the 30+ live playlists on `@framesutrastudy`.
    *   *The Fix:* Deploy `sync_catalog_from_youtube.py`. Use YouTube Data API as the source of truth for chapters and Drive folder links.
4.  **Hidden Dark Mode (Severity: Medium)**
    *   *The Issue:* Students studying at night (Devansh Patel) cannot find the theme toggle buried in Account Settings.
    *   *The Fix:* Move the Theme Picker to the **Onboarding Dialog** and add a persistent toggle in the header.

---

# Refined UI & Auto-Sync Blueprint

### 1. The Study Launcher (Landing Page)
*   **Above the Fold:** Remove 5-section brochure. Insert a "Resume Studying" pill + Streak Badge.
*   **Unified Selector:** A horizontal rail for Class (9/10) and Subject (Maths/Science). Below it, a Chapter Grid where clicking a chapter immediately expands the lesson list.
*   **Instant Play:** Clicking a lesson navigates to `/watch` and **auto-plays** immediately, bypassing the "facade" click.

### 2. The "Always-On" Player Page
*   **Desktop:** 65/35 split. Left side features the video + **Always-Expanded Timestamps** (with NCERT badges). Right side features the **Always-Expanded Lesson Queue**.
*   **Mobile:** Sticky video top. Scrollable area below contains Timestamps first, then Lesson Queue. No accordions.

### 3. Automated Metadata & PDF Sync
*   **Source of Truth:** YouTube Playlist descriptions.
*   **Drive Integration:** Instead of individual file links, link to **Chapter Folders**. Use a custom-styled grid UI in `PdfViewerDialog.tsx` to list folder contents, ensuring that adding a new PDF to Drive reflects in the app instantly without code changes.

---

# What Increases Retention, Likeness & Ease of Viewing

### To Increase Ease of Viewing
*   **NCERT Direct-Linking:** Ensure every timestamp row that corresponds to an NCERT exercise is visually highlighted with a pill (e.g., "Ex 1.2 Q3").
*   **Deep Slate Dark Mode:** Use a "Deep Slate" rather than pure black to reduce eye strain for late-night sessions (Devansh Patel).

### To Increase Likeness
*   **Theme Personalization at Onboarding:** Surfacing the "Paper Light" vs. "Night Slate" choice during signup makes the app feel like a "personal study companion" (Ishita Banerjee).
*   **Zero-Ad Immersion:** Maintain the "Free Forever" badge visibility to reassure budget-conscious parents (Ramesh Agarwal).

### To Increase Retention
*   **Study Momentum:** Use the "Always-Expanded" lesson queue to show completion ticks. Seeing progress (e.g., "4/10 Lessons Done") triggers a psychological "completionist" urge in toppers.
*   **One-Click Worksheets:** Place the "Download Chapter Kit" button directly adjacent to the video title so students don't have to hunt for resources.

---

# Needs, Wants & Might-Want (NMT) Matrix

| Must-Have (Now) | High-Impact (Next) | Delightful (Might-Want) |
| :--- | :--- | :--- |
| 1-Click Study Launcher | Streak/Progress Badges | "Print Chapter Kit" (Merged PDF) |
| Always-Expanded Timestamps | Search (⌘K) for Topics | Personal Timestamp Notes |
| Auto-Sync YouTube Metadata | Custom Drive File Explorer UI | Offline Mode (PWA) |
| Onboarding Theme Picker | Resume Studying Pill | Peer Study Leaderboard |

---

# Cohort Highlights & Notable Quotes

*   **Class 9 Toppers:** *"NCERT Exercise badges in timestamps are a goldmine, but don't make me click 'Show More' to find them."* — **Aarav Mehta**
*   **Struggling Students:** *"I just want to hit play. If I have to scroll past marketing to find my math lesson, I’ll just go back to YouTube."* — **Rohan Verma**
*   **Teachers:** *"The automated sync is critical. If the website lags behind the YouTube uploads, I can't use it in my classroom."* — **Sunita Deshmukh**
*   **Parents:** *"Make the 'Free Forever' badge obvious. I need to know my child isn't clicking into a hidden subscription trap."* — **Ramesh Agarwal**
*   **Media/Social:** *"Flatten the funnel. Your 'Time-to-First-Play' is currently too high for a generation raised on TikTok and YouTube."* — **Siddharth Rao**
*   **UI/UX Architects:** *"Utility tools like lesson queues should never be collapsed by default. They are the primary navigation, not secondary metadata."* — **Tanvi Kulkarni**

---

## 8. Free-Tier Model Execution & Rate-Limit Fallback Audit

- **Total Successful Free-Tier Calls:** 25 (24 cohort-iteration passes + 1 synthesis = 25 expected)
- **Rate-Limited (HTTP 429) Fallbacks Logged:** 0
- **Other Transient Fallbacks Logged:** 6
- **Synthesizer Model:** `gemini-3-flash-preview`
- **Models Used (Strictly Free-Tier Non-Pro):** `gemini-3-flash-preview` (10), `gemini-3.1-flash-lite` (8), `gemini-3.5-flash-lite` (6), `gemini-3.6-flash` (1)

| Event / Pass | Model | Status | Latency (ms) |
|---|---|---|---:|
| `iter1_cohort_1_topper_students` | `gemini-3-flash-preview` | `ok` | 13215 |
| `iter1_cohort_2_struggling_students` | `gemini-3.5-flash-lite` | `ok` | 5616 |
| `iter1_cohort_3_teachers` | `gemini-3.1-flash-lite` | `ok` | 4749 |
| `iter1_cohort_4_parents` | `gemini-3.8-flash` | `transient_503` | 3902 |
| `iter1_cohort_4_parents` | `gemini-3.6-flash` | `ok` | 68971 |
| `iter1_cohort_5_media_social` | `gemini-3.6-flash` | `transient_503` | 1847 |
| `iter1_cohort_5_media_social` | `gemini-4-hydrogen` | `error` | 75087 |
| `iter1_cohort_5_media_social` | `gemma-4-31b-it` | `transient_503` | 1182 |
| `iter1_cohort_5_media_social` | `gemma-4-26b-a4b-it` | `transient_503` | 1576 |
| `iter1_cohort_5_media_social` | `gemini-3-flash-preview` | `ok` | 10909 |
| `iter1_cohort_6_ux_architects` | `gemini-3-flash-preview` | `ok` | 8588 |
| `iter2_cohort_1_topper_students` | `gemini-3.5-flash-lite` | `ok` | 6808 |
| `iter2_cohort_2_struggling_students` | `gemini-3.1-flash-lite` | `ok` | 4298 |
| `iter2_cohort_3_teachers` | `gemini-3-flash-preview` | `ok` | 11341 |
| `iter2_cohort_4_parents` | `gemini-3.5-flash-lite` | `ok` | 6124 |
| `iter2_cohort_5_media_social` | `gemini-3.1-flash-lite` | `ok` | 3835 |
| `iter2_cohort_6_ux_architects` | `gemini-3-flash-preview` | `ok` | 9482 |
| `iter3_cohort_1_topper_students` | `gemini-3.5-flash-lite` | `ok` | 5592 |
| `iter3_cohort_2_struggling_students` | `gemini-3.1-flash-lite` | `ok` | 4275 |
| `iter3_cohort_3_teachers` | `gemini-3-flash-preview` | `ok` | 11895 |
| `iter3_cohort_4_parents` | `gemini-3.5-flash-lite` | `ok` | 5604 |
| `iter3_cohort_5_media_social` | `gemini-3.1-flash-lite` | `ok` | 6880 |
| `iter3_cohort_6_ux_architects` | `gemini-3-flash-preview` | `ok` | 7572 |
| `iter4_cohort_1_topper_students` | `gemini-3.5-flash-lite` | `ok` | 4691 |
| `iter4_cohort_2_struggling_students` | `gemini-3.1-flash-lite` | `ok` | 2812 |
| `iter4_cohort_3_teachers` | `gemini-3-flash-preview` | `ok` | 11610 |
| `iter4_cohort_4_parents` | `gemini-3.5-flash-lite` | `transient_503` | 1259 |
| `iter4_cohort_4_parents` | `gemini-3.1-flash-lite` | `ok` | 3744 |
| `iter4_cohort_5_media_social` | `gemini-3.1-flash-lite` | `ok` | 3024 |
| `iter4_cohort_6_ux_architects` | `gemini-3-flash-preview` | `ok` | 7807 |
| `iter5_synthesis` | `gemini-3-flash-preview` | `ok` | 11813 |

---

## 9. Complete Per-Persona Breakdown (All 22 Personas)

| Persona | Group | Scores (Cur → Proj: View / Like / Ret) | Top Like | Top Drop-Off | Top Fix / Recommendation | Might-Want (NMT) |
|---|---|---|---|---|---|---|
| **Aarav Mehta** | Class 9 Student (Intelligent Boy) | `6/7/5 → 9/9/10` | NCERT Exercise badges in timestamps | Collapsed timestamps hiding exercise solutions | Implement a custom-styled file explorer grid for Drive folders with 1-click single-file PDF downloads. | AI-generated tough Olympiad practice extension per chapter |
| **Kabir Sharma** | Class 9 Student (Intelligent Boy) | `5/8/6 → 10/9/9` | Clean hierarchy in Chapter Hub | Missing Dark Mode during onboarding | Expose the dark/light theme switcher directly in the top header bar alongside search for instant access. | Custom accent color picker for personalized UI |
| **Rohan Verma** | Class 9 Student (Little Struggling Boy) | `5/6/5 → 9/9/8` | The clean Hinglish video player and clear NCERT chapter labels on the home page. | Having to scroll past 5 heavy marketing cards and click 4 times just to start a video. | Put the 'Play' button for the next lesson directly on the homepage chapter card. | Voice search for chapters |
| **Devansh Patel** | Class 9 Student (Little Struggling Boy) | `6/5/6 → 10/9/9` | The warm paper background and night/dark mode toggle option. | Collapsed timestamps and hidden lesson queues that require clicking 'Show more' while studying late at night. | Make Dark Mode a deep slate color and keep it accessible from the player screen. | Auto-dimming based on time |
| **Ananya Iyer** | Class 9 Student (Intelligent Girl) | `7/8/7 → 9/10/10` | Chapter Path visualization (L01 to L07) | Inconsistent PDF links and missing chapters | Add a prominent 'Download Chapter PDF' button right next to the video title on every lesson page. | Auto-generated formula formula sheet summary generator per chapter |
| **Meera Nair** | Class 9 Student (Intelligent Girl) | `5/7/4 → 10/9/9` | Visual proof snippets on the Home page | Collapsed 'Chapter Lessons' queue during playback | Ensure the sticky lesson sidebar on desktop lets me jump to any lesson instantly without reloading the page. | Voice search to jump directly to specific theorem numbers |
| **Priya Yadav** | Class 9 Student (Little Struggling Girl) | `5/6/5 → 9/10/8` | The reassuring 'Zero Ratta' and 'Human-verified' trust badges. | Feeling lost on a busy landing page and worrying I might accidentally click a paid button. | Keep the 'Free Forever' badge visible so I never worry about accidentally clicking a paid button. | Personalized 'you can do this' messages |
| **Sanya Gupta** | Class 9 Student (Little Struggling Girl) | `5/7/6 → 9/8/9` | The One-Shot revision section and instant chapter test prep summaries. | Slow navigation loops and collapsed timestamp lists when I am in a hurry before school exams. | Never hide timestamps or lesson lists behind 'Show more' toggles; show everything fully expanded. | Exam countdown widget |
| **Sunita Deshmukh** | Teacher (CBSE School Teacher) | `6/7/5 → 9/9/8` | The 'Human-verified' and NCERT syllabus alignment badges. | Broken or outdated PDF links. | Implement the automated Drive folder sync to ensure PDFs always match the latest NCERT 2026 corrections. | A 'Share to WhatsApp Class Group' button with a pre-filled chapter summary |
| **Rajesh Kulkarni** | Teacher (Tech-Savvy School Teacher) | `4/6/4 → 10/9/9` | The visual grid-based geometry lessons. | Too many clicks to start a video. | Flatten the homepage into the proposed 'Study Launcher' to reach L01 in exactly one tap from the fold. | A 'Classroom Mode' toggle that hides all UI except the video and the current timestamp list |
| **Vikramaditya Singh** | Teacher (Coaching / Tuition Teacher) | `5/8/6 → 8/10/9` | The 'Free Forever' model for lessons and worksheets. | Inconsistency between the website catalog and YouTube uploads. | Automate the catalog sync via YouTube API so the website never lags behind my YouTube uploads. | A 'Tuition Mode' where I can create a custom playlist for my batch |
| **Neha Kapoor** | Teacher (Online Educator) | `7/9/7 → 9/10/9` | The 'Wrong answer? We link you to the exact second' feature. | Hiding the lesson queue behind a collapse toggle. | Keep the Lesson Queue and Timestamps permanently expanded to maintain 'Study Momentum' and reduce cognitive load. | A 'Focus Timer' integrated into the player to encourage deep study sessions |
| **Deepak Joshi** | Parent (Tech-Savvy Urban Parent) | `7/8/6 → 9/9/8` | Transparent 'Free Forever vs Optional Test Pack' breakdown and human-verification tags against NCERT Ganita Manjari | Mismatched metadata and stale footer handle (@motionpadhai vs @framesutrastudy) combined with a 4-click playback fu | Embed Google Drive folder contents as a native, searchable file list within the app so users never leave the Frame  | A 'Parent Mode' summary showing time spent and topics mastered |
| **Kavita Menon** | Parent (Involved Urban Parent) | `6/8/7 → 10/9/9` | Warm paper visual theme and clean typographic hierarchy that feels calm and encouraging for students. | Marketing clutter on the homepage fold and dark mode hidden deep inside account settings. | Make the Dark/Light mode toggle a persistent, high-visibility icon in the header for instant adjustments. | A 'Focus Timer' that dims the UI during long study sessions |
| **Ramesh Agarwal** | Parent (Budget-Conscious / Busy Parent) | `6/7/6 → 9/9/8` | Bold 'Zero Ratta' promise and explicit ₹0 price badge for all core video lessons and study kit PDFs. | Overwhelming text cards on mobile homepage before reaching the actual lesson list. | Keep the homepage strictly to a Class/Subject/Chapter selector so my son doesn't waste time on anything else. | WhatsApp share button for specific lessons to send to his friends |
| **Shobha Devi** | Parent (Non-Tech Parent) | `5/8/6 → 9/10/9` | Simple Hinglish wording and clear 'Human-verified' trust badge that reassures her it follows NCERT. | Dropdown menus that hide lessons and timestamps, making her think videos are missing. | Remove all collapsed accordions; show everything fully expanded so I can see exactly what my daughter is studying. | A simple 'How to use' video in Hindi for parents |
| **Siddharth Rao** | Media Executive | `5/7/4 → 9/8/9` | Visual Proof Preview | 4-Click Time-to-First-Play (TTFP) | Remove all marketing text from the homepage; make it a pure, functional dashboard for immediate lesson playback. | 'Binge-mode' auto-play for entire chapter playlists |
| **Aditi Chatterjee** | Media Executive | `6/6/5 → 8/9/9` | NCERT Exercise Badges | Stale Metadata Mismatch | Implement the automated sync script to ensure the website is a 1:1 mirror of the YouTube channel content. | Automated 'New Content' push notifications for students |
| **Rohan Malhotra** | UI/UX Architect | `7/6/4 → 9/9/8` | The 'Zero Ratta' value proposition and clean, warm-paper aesthetic. | 4-click friction to reach video playback. | Implement a 'Sticky Play' button on chapter cards that triggers the most relevant lesson (L01 or Resume) in one tap | A 'Focus Mode' toggle that hides all UI chrome except the video and active timestamp |
| **Tanvi Kulkarni** | UI/UX Architect | `6/7/5 → 10/9/7` | The Night/Light toggle position and the clean mobile player layout. | Hiding critical navigation (timestamps/queue) behind collapsed toggles. | Use a custom-styled grid UI for the Google Drive folder integration to keep the user inside the Frame Sutra immersi | A 'Paper Texture' intensity slider to customize the warmth of the light theme |
| **Karan Kapoor** | Social Media Head | `4/7/3 → 9/9/8` | Quick Concept Check | Brochure-heavy Landing Page | Deep-link all social media traffic directly to the lesson player, bypassing the homepage entirely. | In-app 'Save to Study Plan' button for social traffic |
| **Ishita Banerjee** | Social Media Head | `6/8/6 → 10/10/9` | Paper Light Aesthetic | Textbook-style Friction | Make the Dark Mode toggle a prominent, persistent UI element, not just a buried setting. | 'Study with Me' live chat or community pulse widget |
