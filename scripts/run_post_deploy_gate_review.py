#!/usr/bin/env python3
"""Post-deploy screenshot Go/No-Go & refinement review across:
  - Panel A: 16 saved user personas (8 Students, 4 Teachers, 4 Parents)
  - Panel B: 6 saved design/product professionals (Social, Content, Canva, Figma, Google UX, Creative Dir)

Uses strictly Free-Tier Non-Pro Gemini models via $GEMINI_API_KEY with automatic
HTTP 429/503/timeout fallback and saves docs/POST_DEPLOY_GATE_REVIEW.md.
"""

import base64
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[1]
ASSETS_DIR = REPO_ROOT / "docs" / "review-assets"

SCREENSHOTS = [
    ("Live Screenshot 1 (Ch 01 selected, 2-column Chapters + Lessons)",
     Path("/home/antigravity/upload/401bb8ac-66e5-4991-962d-36f41afd76e3/image.png")),
    ("Live Screenshot 2 (Ch 03 selected, extra older PDFs + stale Euclidean summary)",
     Path("/home/antigravity/upload/401bb8ac-66e5-4991-962d-36f41afd76e3/image_2.png")),
]

PRIMARY_MODELS = [
    "gemini-3-flash-preview",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
]
FALLBACK_MODELS = [
    "gemini-3.6-flash",
    "gemini-3.8-flash",
    "gemma-4-26b-a4b-it",
    "gemma-4-31b-it",
]

USER_COHORTS = [
    ("students_toppers", "Class 9 Topper Students (4)",
     ["stu-boy-adv-1", "stu-boy-adv-2", "stu-girl-adv-1", "stu-girl-adv-2"]),
    ("students_struggling", "Class 9 Struggling Students (4)",
     ["stu-boy-str-1", "stu-boy-str-2", "stu-girl-str-1", "stu-girl-str-2"]),
    ("teachers", "Teachers — School & Coaching (4)",
     ["tch-school-1", "tch-school-2", "tch-coach-1", "tch-coach-2"]),
    ("parents", "Parents — Urban & Budget/Non-Tech (4)",
     ["par-urban-1", "par-urban-2", "par-budget-1", "par-budget-2"]),
]

PRO_COHORTS = [
    ("pros_brand_design", "Social Media Manager, Global Content Head, Canva Head (3)",
     ["theme-soc-mgr", "theme-content-head", "theme-canva-head"]),
    ("pros_systems_ux", "Figma Head, Google UX Architect, Creative Director (3)",
     ["theme-figma-head", "theme-google-ux", "theme-creative-dir"]),
]

PROPOSED_CHANGES = """
## Issues Spotted on Live Deployment (from attached screenshots)
1. **PDF Clutter & Stale Metadata (Ch 3, 5, 6):**
   - Ch 03 shows BOTH the new Drive Folder ('Free Study Kit (All PDFs)') AND 3 older individual PDF buttons (4 green buttons total). Ch 05 & Ch 06 show 3 older individual PDF links instead of clean synced folder/latest PDFs.
   - Ch 03 still shows its old unpublished placeholder summary ('Upcoming chapter covering Euclidean axioms...') even though the chapter is 'The World of Numbers'.
   - Ch 05 says '15 videos' on the left card while showing '0/1' live count on the right (14 unpublished placeholders counted as videos).
2. **Weak Visual Link Between Chapters (Left) and Lessons (Right):**
   - The left '3. Chapters' column is obvious, but the right '4. Lessons' panel does not immediately feel visually attached to the selected chapter—especially when scrolling down to Ch 03–13 (right panel stays up top / looks like a separate unrelated card).
3. **Missing Bite-Sized / Single-Topic Micro-Lesson Framing:**
   - Seeing '11 videos' or '15 videos' in a chapter without explaining that each video is a short (~8–12 min), bite-sized, single-topic classroom lesson makes chapters feel intimidating/long instead of approachable.

## Proposed Fixes to Review (Vote YES / YES_WITH_CHANGES / NO on each)
- **Fix A (Clean PDFs & Accurate Metadata):**
  - When a chapter has a live Drive folder link, show ONLY the single live Drive folder kit (suppress duplicate legacy individual file buttons); fix stale placeholder summaries when a chapter publishes; display only live video counts (`1 live One-Shot` vs `11 live lessons`) so Ch 05 never says `15 videos · 0/1`.
- **Fix B (Obvious Master-Detail Chapter → Lessons Connection):**
  - Make the right Lessons pane **sticky on desktop** (`position: sticky; top: 80px`), add a clear active-chapter connector arrow (`→`) on the selected chapter row, highlight the right panel with a subtle left accent border + explicit badge (`Showing lessons for Ch 03 · The World of Numbers`), and on mobile smoothly scroll/expand lessons directly under the tapped chapter.
- **Fix C (Bite-Sized Micro-Lesson Framing):**
  - Add calm, honest micro-lesson framing on both the chapter header and lesson list: e.g. *"Bite-sized classroom lessons · 1 topic at a time (~8–12 min each)"* + total/avg time cue (e.g. `11 bite-sized topics · ~10 min each`) so 10–15 lessons feel quick and doable rather than overwhelming.
"""


class FreePool:
    def __init__(self, api_key: str):
        self.api_key = api_key
        self.cooldown: dict[str, float] = {}
        self.audit: list[dict[str, Any]] = []
        self.rr = 0

    def _order(self) -> list[str]:
        s = self.rr % len(PRIMARY_MODELS)
        self.rr += 1
        return PRIMARY_MODELS[s:] + PRIMARY_MODELS[:s] + FALLBACK_MODELS

    def call(self, sys_text: str, user_text: str, images: list[tuple[str, str]], tag: str, want_json: bool = True) -> tuple[Any, str]:
        for r in range(2):
            for model in self._order():
                if self.cooldown.get(model, 0) > time.time():
                    continue
                is_gemma = model.startswith("gemma-")
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={self.api_key}"
                parts: list[dict[str, Any]] = []
                for lbl, b64 in images:
                    parts.append({"text": f"[{lbl}]"})
                    parts.append({"inlineData": {"mimeType": "image/png", "data": b64}})
                parts.append({"text": f"{sys_text}\n\n{user_text}" if is_gemma else user_text})
                payload: dict[str, Any] = {
                    "contents": [{"role": "user", "parts": parts}],
                    "generationConfig": {"temperature": 0.35, "maxOutputTokens": 4200},
                }
                if not is_gemma:
                    payload["systemInstruction"] = {"parts": [{"text": sys_text}]}
                    if want_json:
                        payload["generationConfig"]["responseMimeType"] = "application/json"
                req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json"}, method="POST")
                t0 = time.time()
                try:
                    with urllib.request.urlopen(req, timeout=45) as resp:
                        body = json.loads(resp.read().decode())
                    dt = int((time.time() - t0) * 1000)
                    raw = "\n".join(p.get("text", "") for p in body["candidates"][0]["content"]["parts"] if "text" in p).strip()
                    self.audit.append({"tag": tag, "model": model, "status": "ok", "latency_ms": dt})
                    return (self._parse_json(raw) if want_json else raw), model
                except urllib.error.HTTPError as e:
                    dt = int((time.time() - t0) * 1000)
                    st = "rate_limited_429" if e.code == 429 else f"http_{e.code}"
                    self.cooldown[model] = time.time() + (65 if e.code == 429 else 180)
                    self.audit.append({"tag": tag, "model": model, "status": st, "latency_ms": dt})
                    print(f"  [fallback] {tag}: {model} -> {st}", flush=True)
                except Exception as e:
                    dt = int((time.time() - t0) * 1000)
                    self.cooldown[model] = time.time() + 180
                    self.audit.append({"tag": tag, "model": model, "status": "error", "latency_ms": dt, "detail": str(e)[:120]})
                    print(f"  [fallback] {tag}: {model} -> {type(e).__name__}", flush=True)
            if r == 0:
                time.sleep(8)
                self.cooldown.clear()
        raise RuntimeError(f"All free models failed for {tag}")

    @staticmethod
    def _parse_json(raw: str) -> Any:
        t = raw.strip()
        if t.startswith("```"):
            lines = t.splitlines()
            t = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:]).strip()
        try:
            return json.loads(t)
        except Exception:
            s, e = t.find("{"), t.rfind("}")
            if s != -1 and e > s:
                try:
                    return json.loads(t[s : e + 1])
                except Exception:
                    pass
            return {"raw_text": raw}


def main() -> int:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("ERROR: GEMINI_API_KEY missing", file=sys.stderr)
        return 1

    images = [(lbl, base64.b64encode(p.read_bytes()).decode("ascii")) for lbl, p in SCREENSHOTS if p.exists()]
    user_personas = {p["id"]: p for p in json.loads((ASSETS_DIR / "personas.json").read_text())["personas"]}
    pro_personas = {p["id"]: p for p in json.loads((ASSETS_DIR / "theme_personas.json").read_text())["personas"]}

    pool = FreePool(api_key)
    sys_prompt = (
        "You are conducting a strict Go/No-Go design & product gate review of Frame Sutra based on the 2 real live screenshots attached. "
        "Stay in character for EVERY persona. Return ONLY valid JSON:\n"
        "{\n"
        '  "cohort_verdict": "YES | YES_WITH_CHANGES | NO",\n'
        '  "cohort_summary": "2 concise sentences",\n'
        '  "personas": [\n'
        "    {\n"
        '      "id": "exact id",\n'
        '      "name": "exact name",\n'
        '      "role": "group or role",\n'
        '      "votes": {"fix_a_pdfs_metadata": "YES|YES_WITH_CHANGES|NO", "fix_b_chapter_lesson_link": "YES|YES_WITH_CHANGES|NO", "fix_c_bitesized_framing": "YES|YES_WITH_CHANGES|NO"},\n'
        '      "key_feedback": "specific, concrete critique or refinement referencing what they see in the 2 screenshots",\n'
        '      "must_add_before_coding": "1 concrete tweak to merge into the next implementation step",\n'
        '      "quote": "1 short authentic quote"\n'
        "    }\n"
        "  ]\n"
        "}"
    )

    results: dict[str, Any] = {"panel_a_users": {}, "panel_b_pros": {}, "audit": []}
    summary_lines: list[str] = []

    print("=== Panel A: 16 Saved User Personas (Students, Teachers, Parents) ===", flush=True)
    for cid, label, pids in USER_COHORTS:
        prompt = f"{PROPOSED_CHANGES}\n\n### Cohort: {label}\n{json.dumps([user_personas[i] for i in pids], indent=2)}\n\nReview the 2 live screenshots and vote YES / YES_WITH_CHANGES / NO on Fix A, Fix B, and Fix C for EVERY persona in {pids}."
        resp, model = pool.call(sys_prompt, prompt, images, f"panelA_{cid}", want_json=True)
        results["panel_a_users"][cid] = {"label": label, "model": model, "response": resp}
        if isinstance(resp, dict):
            summary_lines.append(f"### Panel A — {label} (Verdict: {resp.get('cohort_verdict')})\n{resp.get('cohort_summary', '')}")
            for p in resp.get("personas", []):
                summary_lines.append(f"- **{p.get('name')}** ({p.get('role')}): Votes={p.get('votes')} | Feedback: {p.get('key_feedback')} | Must-Add: {p.get('must_add_before_coding')} | Quote: \"{p.get('quote')}\"")
        print(f"  [done] Panel A / {cid} via {model}", flush=True)
        time.sleep(0.8)

    print("\n=== Panel B: 6 Saved Design & Product Professionals ===", flush=True)
    for cid, label, pids in PRO_COHORTS:
        prompt = (
            f"{PROPOSED_CHANGES}\n\n"
            f"### Panel A (16 Students/Teachers/Parents) Feedback So Far\n" + "\n".join(summary_lines) + "\n\n"
            f"### Your Panel B Professionals ({label})\n{json.dumps([pro_personas[i] for i in pids], indent=2)}\n\n"
            f"Inspect the 2 live screenshots and Panel A's feedback. Vote YES / YES_WITH_CHANGES / NO on Fix A, Fix B, and Fix C for EVERY professional in {pids}, and specify exact UI/copy/layout details to merge before coding."
        )
        resp, model = pool.call(sys_prompt, prompt, images, f"panelB_{cid}", want_json=True)
        results["panel_b_pros"][cid] = {"label": label, "model": model, "response": resp}
        if isinstance(resp, dict):
            summary_lines.append(f"### Panel B — {label} (Verdict: {resp.get('cohort_verdict')})\n{resp.get('cohort_summary', '')}")
            for p in resp.get("personas", []):
                summary_lines.append(f"- **{p.get('name')}** ({p.get('role')}): Votes={p.get('votes')} | Feedback: {p.get('key_feedback')} | Must-Add: {p.get('must_add_before_coding')} | Quote: \"{p.get('quote')}\"")
        print(f"  [done] Panel B / {cid} via {model}", flush=True)
        time.sleep(0.8)

    # Tally votes deterministically across all 22 respondents (16 users + 6 pros)
    tally = {k: {"YES": 0, "YES_WITH_CHANGES": 0, "NO": 0} for k in ("fix_a_pdfs_metadata", "fix_b_chapter_lesson_link", "fix_c_bitesized_framing")}
    for section in ("panel_a_users", "panel_b_pros"):
        for cdata in results[section].values():
            plist = cdata.get("response", {}).get("personas", []) if isinstance(cdata.get("response"), dict) else []
            for p in plist:
                votes = p.get("votes", {}) if isinstance(p, dict) else {}
                for fk in tally:
                    v = str(votes.get(fk, "")).upper().strip()
                    if v in tally[fk]:
                        tally[fk][v] += 1

    print("\n=== Consolidating Merged Next-Step Implementation Plan ===", flush=True)
    synth_sys = (
        "You are a Principal Product & UX Lead consolidating a Go/No-Go review from 16 user personas (Students, Teachers, Parents) "
        "and 6 design/product professionals (Social Media, Global Content, Canva, Figma, Google UX, Creative Director). "
        "Write a crisp, actionable Markdown report with exact vote tallies, key pushbacks/refinements, and a merged code-change checklist ready to execute."
    )
    synth_prompt = (
        f"### Vote Tally (22 Total: 16 Users + 6 Professionals)\n{json.dumps(tally, indent=2)}\n\n"
        f"### Full Panel A + Panel B Feedback\n" + "\n".join(summary_lines) + "\n\n"
        f"Write the Markdown report with:\n"
        f"1. **Go/No-Go Vote Summary Table** (Fix A, Fix B, Fix C across all 22 reviewers)\n"
        f"2. **What Panel A (Students, Teachers, Parents) Demanded**\n"
        f"3. **What Panel B (6 Professionals) Refined or Pushed Back On**\n"
        f"4. **Merged Code-Change Blueprint (Ready to Implement)** — exact concrete changes for:\n"
        f"   - Fix A (PDF cleanup, Ch 3/5/6 sync accuracy, Ch 3 summary, live-only counts)\n"
        f"   - Fix B (Master-detail Chapter → Lessons visual connection on desktop & mobile)\n"
        f"   - Fix C (Bite-sized / 1-topic-at-a-time micro-lesson framing copy & badges)"
    )
    synth_md, synth_model = pool.call(synth_sys, synth_prompt, [], "gate_synthesis", want_json=False)

    audit_md = [
        "\n---\n",
        "## 5. Free-Tier Model Execution Audit",
        f"- **Successful Free-Tier Calls:** {sum(1 for a in pool.audit if a['status']=='ok')} / 7",
        f"- **Synthesizer:** `{synth_model}`",
        "",
        "| Pass | Model | Status | Latency (ms) |",
        "|---|---|---|---:|",
    ] + [f"| `{a['tag']}` | `{a['model']}` | `{a['status']}` | {a['latency_ms']} |" for a in pool.audit]

    out_md = REPO_ROOT / "docs" / "POST_DEPLOY_GATE_REVIEW.md"
    out_md.write_text(
        f"# Frame Sutra — Post-Deploy Go/No-Go Review (16 User Personas + 6 Professionals)\n\n"
        f"**Date:** {time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime())}  \n"
        f"**Evidence:** 2 live deployment screenshots (`image.png`, `image_2.png`)  \n"
        f"**Panels:** 16 User Personas (8 Students, 4 Teachers, 4 Parents) + 6 Professionals (Social, Content, Canva, Figma, Google UX, Creative Dir)\n\n"
        f"---\n\n{synth_md}\n" + "\n".join(audit_md) + "\n"
    )
    results["tally"] = tally
    results["audit"] = pool.audit
    (ASSETS_DIR / "post_deploy_gate_review.json").write_text(json.dumps(results, indent=2))
    print(f"Saved {out_md}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
