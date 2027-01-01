#!/usr/bin/env python3
"""8-Pro High-Thinking Review on Theme Differentiation (Light vs Paper vs Dark),
Graphic Zine Line-Art, Clickable Hero 3-Step Strip, and Subtle-Yet-Visible 'For Parents' Placement.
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
SHOT_DIR = ASSETS_DIR / "screenshots-ott"

PRIMARY_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3-flash-preview"]
FALLBACK_MODELS = ["gemini-3.6-flash", "gemini-3.8-flash", "gemma-4-26b-a4b-it"]

GROUPS = [
    (
        "group_product_retention_4g",
        "Khan/Duolingo VP Product, PW/Doubtnut India Growth Lead, Google NBU 4G Architect, NN/g Researcher",
        ["pro-khan-duolingo", "pro-india-edtech", "pro-nbu-4g", "pro-nng-research"],
    ),
    (
        "group_visual_ia_color_teen",
        "Apple/Linear Visual Designer, Coursera/Brilliant IA Director, Stripe/Vercel Color Lead, Spotify/YT Teen UX",
        ["pro-apple-linear", "pro-ia-coursera", "pro-stripe-color", "pro-teen-ux"],
    ),
]

QUESTIONS_BRIEF = """
## Founder's 4 Focused Product & Visual Craft Questions (Review Against Live v2 Screenshots)
The founder says: "Ok this looks much better!" Now they want the 8 Pros' brutally honest verdict on 4 specific design questions:

1. **Theme Differentiation — Clean Light (Day) vs Paper (Notebook) vs True Midnight Dark:**
   - Right now, Clean Light (`#F8FAFC` + `#FFFFFF` + `#2563EB`) and Paper (`#FAF9F6` + `#FFFFFF` + `#2563EB`) look almost identical!
   - Also check whether all 3 themes feel genuinely fresh, distinct, and delightful for 14-16 year old Indian students.
   - Provide exact, distinct hex tokens & tactile characteristics for:
     * **Day (Clean Studio Light)** — crisp, airy, modern
     * **Paper (Tactile Study Notebook)** — genuinely warm parchment/cream notebook feel with subtle graph/ruled grid & classic ink-pen contrast (unmistakably different from Day!)
     * **Night (True Midnight Dark)** — crisp OLED obsidian with zero muddiness

2. **Hero 3-Step Strip (`1. 10-Min Topic Lessons`, `2. Targeted Revision`, `3. Mind Maps & Free PDFs`) — Clickable or Static?**
   - Currently these 3 items under the Hero are static informational blocks.
   - Founder asks: Should `10-Min Topic Lessons`, `Targeted Revision`, and `Mind Maps & Free PDFs` be clickable (e.g., landing on a live sample Mind Map, a live sample Targeted Revision / 5-min diagnostic, or jumping straight to Lesson 1 / Chapters), OR should they stay static so they don't compete with the primary CTA?
   - Give a crisp YES / NO / HYBRID verdict with exact destinations if clickable (and whether Mind Map / Targeted Revision deserve a dedicated sample landing view or direct deep-link into Ch 01).

3. **'For Parents' Placement — Visible Yet Subtle (Never Looking Selected!):**
   - Right now `For Parents` sits inside the center student pill group (`Home | Chapters | Tests | For Parents | About`), so it blends in and feels hidden to parents. Earlier, turning it solid green made it look "selected".
   - Propose the single cleanest placement & visual styling that makes `For Parents` immediately noticeable to a parent scanning the page, yet subtle and NEVER mistaken for an active tab (e.g., separated right-side hairline utility button before `Sign in`, or subtle top eyebrow pill, etc.).

4. **Minimal Graphic Zine Line-Art (Light/White Vector Accents for Both Light & Dark Themes):**
   - Founder asks: Could adding subtle, fresh **Graphic Zine** vector line-art (e.g., crisp monochrome/duotone SVG coordinate grids, geometric compass/triangle doodles, clean editorial zine corner marks rendered via `currentColor` / low-opacity white lines in Dark mode & crisp slate/cobalt lines in Light/Paper mode — 0 KB external image lag!) bring fresh personality without hurting calmness or slow 4G speed?
   - Give an honest YES / NO / WHERE-EXACTLY verdict (where to place zine art and where NOT to put it so the UI stays clean and timeless).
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

    def call(
        self,
        sys_text: str,
        user_text: str,
        imgs: list[tuple[str, str]],
        tag: str,
        want_json: bool = True,
    ) -> tuple[Any, str]:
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
                gen_cfg: dict[str, Any] = {"temperature": 0.35, "maxOutputTokens": 4500}
                if not is_gemma:
                    gen_cfg["thinkingConfig"] = {"thinkingLevel": "high"}
                    if want_json:
                        gen_cfg["responseMimeType"] = "application/json"
                payload: dict[str, Any] = {
                    "contents": [{"role": "user", "parts": parts}],
                    "generationConfig": gen_cfg,
                }
                if not is_gemma:
                    payload["systemInstruction"] = {"parts": [{"text": sys_text}]}
                req = urllib.request.Request(
                    url,
                    data=json.dumps(payload).encode(),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                t0 = time.time()
                try:
                    with urllib.request.urlopen(req, timeout=75) as resp:
                        body = json.loads(resp.read().decode())
                    dt = int((time.time() - t0) * 1000)
                    raw = "\n".join(
                        p.get("text", "")
                        for p in body["candidates"][0]["content"]["parts"]
                        if "text" in p
                    ).strip()
                    thoughts = body.get("usageMetadata", {}).get("thoughtsTokenCount", 0)
                    self.audit.append(
                        {
                            "tag": tag,
                            "model": model,
                            "thinking": "high" if not is_gemma else "default",
                            "thoughts_tok": thoughts,
                            "status": "ok",
                            "latency_ms": dt,
                        }
                    )
                    return (self._parse_json(raw) if want_json else raw), model
                except urllib.error.HTTPError as e:
                    dt = int((time.time() - t0) * 1000)
                    st = "rate_limited_429" if e.code == 429 else f"http_{e.code}"
                    self.cooldown[model] = time.time() + (65 if e.code == 429 else 180)
                    self.audit.append(
                        {
                            "tag": tag,
                            "model": model,
                            "thinking": "high",
                            "thoughts_tok": 0,
                            "status": st,
                            "latency_ms": dt,
                        }
                    )
                    print(f"  [fallback] {tag}: {model} -> {st}", flush=True)
                except Exception as e:
                    dt = int((time.time() - t0) * 1000)
                    self.cooldown[model] = time.time() + 180
                    self.audit.append(
                        {
                            "tag": tag,
                            "model": model,
                            "thinking": "high",
                            "thoughts_tok": 0,
                            "status": "error",
                            "latency_ms": dt,
                        }
                    )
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
        ("v2_home_light.png", "Live v2 Home (Clean Light)"),
        ("v2_chapter_hub_dark.png", "Live v2 Chapter Hub (Vertical Syllabus)"),
    ]:
        p = SHOT_DIR / fname
        if p.exists():
            imgs.append((lbl, base64.b64encode(p.read_bytes()).decode("ascii")))
    print(f"Loaded {len(imgs)} live v2 screenshots", flush=True)

    pros = {p["id"]: p for p in json.loads((ASSETS_DIR / "edtech_redesign_personas.json").read_text())["personas"]}
    pool = Pool(api_key)

    group_results: list[dict[str, Any]] = []
    for gid, gtitle, pids in GROUPS:
        pblock = "\n".join(f"- {pros[pid]['name']} ({pros[pid]['role']}): {pros[pid]['org_lens']}" for pid in pids)
        sys_prompt = (
            "You are a 4-person Consumer EdTech & Visual Design leadership panel answering the founder's 4 specific questions "
            "with high reasoning effort. Return ONLY valid JSON: "
            '{"panel": "...", '
            '"q1_theme_differentiation": {"diagnosis": "...", "day_clean": {"bg_canvas": "#...", "bg_card": "#...", "ink_primary": "#...", "accent_primary": "#...", "feel": "..."}, "paper_notebook": {"bg_canvas": "#...", "bg_card": "#...", "ink_primary": "#...", "accent_primary": "#...", "grid_style": "...", "feel": "..."}, "night_midnight": {"bg_canvas": "#...", "bg_card": "#...", "ink_primary": "#...", "accent_primary": "#...", "feel": "..."}}, '
            '"q2_clickable_hero_3steps": {"verdict": "CLICKABLE_CARDS | STATIC_EXPLAINER | HYBRID", "rationale": "...", "exact_destinations": {"step1_10min_lessons": "...", "step2_targeted_revision": "...", "step3_mindmaps_pdfs": "..."}, "need_separate_pages": "YES|NO + why"}, '
            '"q3_for_parents_placement": {"recommended_location": "...", "exact_visual_style": "...", "why_it_works": "..."}, '
            '"q4_graphic_zine_line_art": {"verdict": "YES_SUBTLE_VECTOR | NO_KEEP_MINIMAL", "rationale": "...", "where_to_place": ["..."], "where_not_to_place": ["..."], "light_vs_dark_rendering": "..."}}'
        )
        data, model = pool.call(sys_prompt, f"Panel:\n{pblock}\n\n{QUESTIONS_BRIEF}", imgs, gid, want_json=True)
        print(f"  [ok] {gid} via {model}", flush=True)
        group_results.append({"group": gid, "title": gtitle, "model": model, "response": data})

    synth_sys = (
        "Synthesize all 8 Consumer EdTech & Design leaders' answers to the founder's 4 questions into a crisp, "
        "scannable Markdown executive report (max 650 words). Give a decisive recommendation on each of the 4 questions, "
        "including a clear 3-theme comparison table (Day vs Paper vs Midnight Dark with exact hex codes)."
    )
    synth_md, smodel = pool.call(
        synth_sys,
        f"8-Pro Panel Responses:\n{json.dumps(group_results, indent=2)[:16000]}",
        [],
        "synthesis",
        want_json=False,
    )
    print(f"  [ok] synthesis via {smodel}", flush=True)

    out_json = ASSETS_DIR / "edtech_8pros_themes_zine.json"
    out_json.write_text(json.dumps({"groups": group_results, "synthesis": synth_md, "audit": pool.audit}, indent=2), encoding="utf-8")

    md_lines = [
        "# Frame Sutra — 8-Pro Review: Themes (Day vs Paper vs Dark), Graphic Zine, Clickable 3-Step Strip & For Parents Placement",
        "",
        synth_md,
        "",
        "---",
        "## Free-Tier Multi-Model Execution Audit",
        "",
        "| Stage | Model | Thinking | Thought Tokens | Status | Latency (ms) |",
        "| --- | --- | --- | ---: | --- | ---: |",
    ]
    for row in pool.audit:
        md_lines.append(
            f"| `{row['tag']}` | `{row['model']}` | `{row['thinking']}` | {row['thoughts_tok']} | `{row['status']}` | {row['latency_ms']} |"
        )

    out_md = REPO_ROOT / "docs" / "EDTECH_8PROS_THEMES_ZINE_REVIEW.md"
    out_md.write_text("\n".join(md_lines), encoding="utf-8")
    print(f"\nSaved:\n  - {out_json}\n  - {out_md}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
