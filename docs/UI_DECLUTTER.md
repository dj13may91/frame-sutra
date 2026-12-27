# UI declutter: to-do list (27 Dec 2026)

**Test for every screen:** a class 8–10 student should know what to tap within 5 seconds.

Checked on a local build of `main` (`8ac6ca1`) at 390×844, signed out. Web fonts did not load, and this was not checked against the live deployment. Complements `UI_REVIEW.md`; this list is only about clutter.

## How busy it is

| Screen | Phone screens of scrolling | Links + buttons | Words |
|---|---|---|---|
| Chapter hub | ~7.7 | 45 | 620 |
| Home | ~7 | 36 | 613 |
| Tests | ~4.4 | 24 | 437 |
| Profile | ~3.9 | 26 | 286 |
| Lesson | ~2.8 | 40 | 260 |
| Classes | ~2.9 | 27 | 255 |

## P0: do first

### Chapter hub
- [ ] Use 3 tabs: **Lessons** (default), **Notes**, **Test**.
- [ ] Top card: title, one progress bar, one **Start L01** button.
- [ ] Remove the three Watched / Practised / Tested boxes, "0 of 6 concepts mastered" and the empty "15-min fix list".
- [ ] Remove "Upload handwritten sheet" until it works.
- [ ] Move the lesson path to the top. Move the mind map into Notes.

### Home
- [ ] Keep: headline, **Try free chapter**, class picker, sample question.
- [ ] Remove the Student/Parent and Maths/Science toggles and the large guide card from the top.
- [ ] Move pricing table, parent report, "Why different" and FAQ to a **For parents** page.

## P1

### Lesson
- [ ] Order: video, title, **Mark complete & next**.
- [ ] Remove the duplicate Prev/Next row and the player fallback text (show it only on failure).
- [ ] Collapse timestamps and the lesson list.

### Tests
- [ ] One compact card per chapter: name, price, **Try free question**.
- [ ] Explain the price and contents once, not on every card.

### Profile
- [ ] Signed out: sign-in and **Start Chapter 1** only.
- [ ] Hide streak, grace days, badges, parent report and weak topics until there is data.
- [ ] Cut 5 tabs to 3: Progress, Tests, Settings.

### Classes
- [ ] Replace three filter rows with one Class 9 / Class 10 switch.
- [ ] Remove "⌘K" text on phones and the duplicate search button.
- [ ] Group "Coming soon" chapters into one short list.

## P2: words and style
- [ ] Replace hard words:

| Now | Use |
|---|---|
| Deterministic auto-scored test | Test with instant score |
| Remediation timestamps | Video links for mistakes |
| Tactile Folded Revision Sheet | Revision sheet |
| Mirror Reflections & Invariance | Mirror reflections |
| Free PDFs Dock | Free PDFs |

- [ ] One main (green) button per screen.
- [ ] Fewer chips and boxes inside boxes.

## Done when
- [ ] Home and chapter hub are each 3 phone screens or less.
- [ ] 3 students of class 8–10 can start a lesson and find the test without help.
