#!/usr/bin/env python3
"""High-Thinking (thinkingLevel='high') 6-Professional Review of the 4-Subject Stress-Test & 8 Founder Points.

Evaluates:
  1. Wasted white space in the left Hero card (image_2)
  2. 'View all 11 live & upcoming chapters ->' buried at the bottom of the lesson card
  3. 'For parents' hidden on Home + ParentsPage (/parents) feeling busy/unclear
  4. Multi-subject 'Continue Watching' row (vs single video card) when studying Maths/Science/SST/English
  5. Interactive Mind Map buried under 'Notes' tab instead of being a first-class feature/tab
  6. 'Open Mind Map PDF' (2 clicks vs 1 click — keep or route via Study Kit?)
  7. 'EXPRESS · L06' One-Shot banner only clickable on the right button instead of full card
  8. 4-Subject Scalability (Maths, Science, SST, English) on Home & /classes — how busy does it look and how to keep it calm?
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
SHOT_DIR = ASSETS_DIR / "screenshots-4sub"

PRIMARY_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3-flash-preview"]
FALLBACK_MODELS = ["gemini-3.6-flash", "gemini-3.8-flash", "gemma-4-26b-a4b-it"]

GROUPS = [
    ("group_brand_content_canva", "Social Media Manager, Global Head of Content, Canva Head of Design",
     ["theme-soc-mgr", "theme-content-head", "theme-canva-head"]),
    ("group_figma_google_creative", "Figma Head of Design Systems, Google UX Architect, Creative Director",
     ["theme-figma-head", "theme-google-ux", "theme-creative-dir"]),
]

BRIEF = """
## 8 Founder Points to Review on the 4-Subject Stress-Test Screenshots
1. **Wasted Hero Whitespace:** In the 2-column Hero, the left Brand card stretches vertically to match the tall right thumbnail card, creating a huge empty white gap in the middle. How do we eliminate wasted vertical real estate cleanly?
2. **'View all 11 live & upcoming chapters ->' Buried Deep:** Currently sitting at the very bottom-right footer of the lesson list. Should it move right up to the Curriculum Hub header bar?
3. **'For Parents' Hidden + Busy Parents Page:** On Home it's a tiny ghost link; on `/parents` (attached screenshot) there's a dense comparison table + sample snapshot + long FAQ. How should we surface 'For Parents' clearly AND make `/parents` calm, scannable in 10 seconds, and crystal-clear?
4. **Multi-Subject 'Continue Watching' Row:** Right now Continue Watching shows only 1 video inside the hero. With 4 subjects (Maths, Science, SST, English), should we make Continue Watching a compact horizontal row/strip of its own (showing up to 3–4 recent lessons across subjects, collapsing cleanly when empty)?
5. **Interactive Mind Map Buried Under 'Notes':** The Folded Interactive Mind Map (`Hide answers` recall toggle + Quick Check + timestamp jump) is a signature differentiator, yet it's hidden inside the `Notes` tab on `ChapterHubPage`. Should it become its own first-class tab (`Lessons | Mind Map | Notes & PDFs | Test`) AND get a clear quick-jump pill on Home?
6. **'Open Mind Map PDF' (2 clicks):** Founder notes 2 clicks to open all PDFs is fine, wants your Pro verdict on whether `Open Mind Map PDF` should stay on the Mind Map header or route through the unified Study Kit.
7. **'EXPRESS · L06' One-Shot Card Click Target:** Currently only the small `Watch one-shot` button on the far right is clickable. Confirm making the entire card clickable (full-card link with hover feedback).
8. **4-Subject Stress Test (`Maths | Science | SST | English`):** Inspect the new 4-subject Home & `/classes` screenshots. Does the 4-subject segmented control feel clean or busy on desktop/mobile? How do we keep 4+ subjects (and future subjects) effortless and uncluttered?
"""


class Pool:
    def __init__(self, api_key: str):
        self.api_key = api_key
        self.cooldown: dict[str, float] = {}
        self.audit: list[dict[str, Any]] = []
        self.rr = 0

    def _order(self) -> list[str]:
        s = self.rr % len(PRIMARY_MODELS)
        self.rr += 1
        return PRIMARY_MODELS[s:] + PRIMARY_MODELS[:s] + FALLBACK_MODELS

    def call(self, sys_text: str, user_text: str, imgs: list[tuple[str, str]], tag: str, want_json: bool = True) -> tuple[Any, str]:
        for r in range(2):
            for model in self._order():
                if self.cooldown.get(model, 0) > time.time():
                    continue
                is_gemma = model.startswith("gemma-")
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={self.api_key}"
                parts: list[dict[str, Any]] = []
                for lbl, b64 in imgs:
                    parts.append({"text": f"[{lbl}]"})
                    parts.append({"inlineData": {"mimeType": "image/png", "data": b64}})
                parts.append({"text": f"{sys_text}\n\n{user_text}" if is_gemma else user_text})
                gen_cfg: dict[str, Any] = {"temperature": 0.35, "maxOutputTokens": 4800}
                if not is_gemma:
                    gen_cfg["thinkingConfig"] = {"thinkingLevel": "high"}
                    if want_json:
                        gen_cfg["responseMimeType"] = "application/json"
                payload: dict[str, Any] = {"contents": [{"role": "user", "parts": parts}], "generationConfig": gen_cfg}
                if not is_gemma:
                    payload["systemInstruction"] = {"parts": [{"text": sys_text}]}
                req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json"}, method="POST")
                t0 = time.time()
                try:
                    with urllib.request.urlopen(req, timeout=60) as resp:
                        body = json.loads(resp.read().decode())
                    dt = int((time.time() - t0) * 1000)
                    raw = "\n".join(p.get("text", "") for p in body["candidates"][0]["content"]["parts"] if "text" in p).strip()
                    thoughts = body.get("usageMetadata", {}).get("thoughtsTokenCount", 0)
                    self.audit.append({"tag": tag, "model": model, "thinking": "high" if not is_gemma else "default", "thoughts_tok": thoughts, "status": "ok", "latency_ms": dt})
                    return (self._parse_json(raw) if want_json else raw), model
                except urllib.error.HTTPError as e:
                    dt = int((time.time() - t0) * 1000)
                    st = "rate_limited_429" if e.code == 429 else f"http_{e.code}"
                    self.cooldown[model] = time.time() + (65 if e.code == 429 else 180)
                    self.audit.append({"tag": tag, "model": model, "thinking": "high", "thoughts_tok": 0, "status": st, "latency_ms": dt})
                    print(f"  [fallback] {tag}: {model} -> {st}", flush=True)
                except Exception as e:
                    dt = int((time.time() - t0) * 1000)
                    self.cooldown[model] = time.time() + 180
                    self.audit.append({"tag": tag, "model": model, "thinking": "high", "thoughts_tok": 0, "status": "error", "latency_ms": dt})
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

    imgs: list[tuple[str, str]] = []
    for fname, lbl in [
        ("01_home_desktop.png", "4-Subject Home Desktop"),
        ("01_home_mobile.png", "4-Subject Home Mobile"),
        ("02_classes_desktop.png", "4-Subject Classes Catalog Desktop"),
        ("08_parents_desktop.png", "Parents Page Desktop"),
        ("03_chapter_hub_desktop.png", "Chapter Hub Desktop"),
    ]:
        p = SHOT_DIR / fname
        if p.exists():
            imgs.append((lbl, base64.b64encode(p.read_bytes()).decode("ascii")))

    pros = {p["id"]: p for p in json.loads((ASSETS_DIR / "theme_personas.json").read_text())["personas"]}
    pool = Pool(api_key)

    sys_prompt = (
        "You are an elite 3-person design & product leadership panel reviewing Frame Sutra's 4-subject stress-test screenshots "
        "with high reasoning effort. Return ONLY valid JSON:\n"
        "{\n"
        '  "group_consensus": "2-3 concise sentences",\n'
        '  "decisions": {\n'
        '    "hero_whitespace_fix": "concrete layout fix",\n'
        '    "view_all_chapters_placement": "exact placement",\n'
        '    "parents_page_and_entry_fix": "concrete redesign for Parents link + ParentsPage",\n'
        '    "continue_watching_multi_subject": "exact multi-subject row design",\n'
        '    "interactive_mindmap_elevation": "exact tab/surface strategy",\n'
        '    "mindmap_pdf_2clicks_verdict": "KEEP_HEADER_BUTTON | ROUTE_VIA_STUDY_KIT + why",\n'
        '    "express_card_full_clickable": "YES + hover/a11y note",\n'
        '    "four_subject_scalability": "exact critique of 4-subject screenshots + calm scalable pattern"\n'
        "  },\n"
        '  "quotes": [{"name": "persona name", "role": "role", "quote": "1 sharp quote"}]\n'
        "}"
    )

    notes: list[str] = []
    raw_out: dict[str, Any] = {"groups": {}, "audit": []}
    for gid, glabel, pids in GROUPS:
        prompt = f"{BRIEF}\n\n### Your 3 Professionals ({glabel})\n{json.dumps([pros[i] for i in pids], indent=2)}"
        resp, model = pool.call(sys_prompt, prompt, imgs, gid, want_json=True)
        raw_out["groups"][gid] = {"label": glabel, "model": model, "response": resp}
        notes.append(f"### {glabel} (`{model}`)\n{json.dumps(resp, indent=2)}")
        print(f"  [done] {gid} via {model}", flush=True)

    synth_md, synth_model = pool.call(
        "Synthesize this 6-Professional high-thinking 4-subject stress-test review into a crisp, implementation-ready Markdown blueprint covering all 8 points with concrete specs.",
        "\n\n".join(notes),
        [],
        "4sub_6pros_synthesis",
        want_json=False,
    )

    audit_md = [
        "\n---\n",
        "## Free-Tier High-Thinking Model Audit",
        "",
        "| Pass | Model | Thinking | Thought Tokens | Status | Latency (ms) |",
        "|---|---|---|---:|---|---:|",
    ] + [f"| `{a['tag']}` | `{a['model']}` | `{a['thinking']}` | {a['thoughts_tok']} | `{a['status']}` | {a['latency_ms']} |" for a in pool.audit]

    out_md = REPO_ROOT / "docs" / "FOUR_SUBJECT_6PROS_REVIEW.md"
    out_md.write_text(f"# Frame Sutra — 4-Subject Stress-Test & 8-Point 6-Professional Review\n\n{synth_md}\n" + "\n".join(audit_md) + "\n")
    raw_out["audit"] = pool.audit
    (ASSETS_DIR / "four_subject_6pros_review.json").write_text(json.dumps(raw_out, indent=2))
    print(f"Saved {out_md}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
