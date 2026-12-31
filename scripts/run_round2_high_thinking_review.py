#!/usr/bin/env python3
"""High-Thinking (thinkingLevel='high') Free-Tier Persona Review for Round 2 UI/UX Points.

Reviews 5 new founder observations alongside the attached AttemptReportPage screenshot:
  1. Remediation button says only 'Watch 06:04' without lesson code/title
  2. Wide empty left/right desktop margins (--max-width: 1140px) — widen vs add content?
  3. Top-right Profile button -> quick Dropdown Menu (Theme, Study Plan, Progress, Settings; bury Delete Account)
  4. 'Theme & Plan' button on HomePage looks hidden (pale ghost button)
  5. Current Bento canvas beige (#f5f2eb) feels too beige — shift to cleaner alabaster/ivory?

Uses strictly Free-Tier Non-Pro Gemini models with thinkingConfig.thinkingLevel='high'.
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
    ("Worked Answer Key Screenshot (shows bare 'Watch 06:04' without lesson name & beige canvas)",
     Path("/home/antigravity/upload/3d6f300e-94e9-4a85-97f3-5403d0970c9a/image.png")),
    ("Home Study Launcher Screenshot (shows 1140px margins, beige canvas & ghost Theme & Plan button)",
     Path("/home/antigravity/upload/401bb8ac-66e5-4991-962d-36f41afd76e3/image.png")),
]

PRIMARY_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-3-flash-preview",
]
FALLBACK_MODELS = [
    "gemini-3.6-flash",
    "gemini-3.8-flash",
    "gemma-4-26b-a4b-it",
]

USER_COHORTS = [
    ("students_toppers", "Class 9 Topper Students (4)",
     ["stu-boy-adv-1", "stu-boy-adv-2", "stu-girl-adv-1", "stu-girl-adv-2"]),
    ("students_struggling", "Class 9 Struggling Students (4)",
     ["stu-boy-str-1", "stu-boy-str-2", "stu-girl-str-1", "stu-girl-str-2"]),
    ("teachers", "Teachers (4)",
     ["tch-school-1", "tch-school-2", "tch-coach-1", "tch-coach-2"]),
    ("parents", "Parents (4)",
     ["par-urban-1", "par-urban-2", "par-budget-1", "par-budget-2"]),
]

PRO_COHORTS = [
    ("pros_brand_design", "Social Media Manager, Global Content Head, Canva Head (3)",
     ["theme-soc-mgr", "theme-content-head", "theme-canva-head"]),
    ("pros_systems_ux", "Figma Head, Google UX Architect, Creative Director (3)",
     ["theme-figma-head", "theme-google-ux", "theme-creative-dir"]),
]

TOPICS = """
## 5 New Points to Evaluate (with High Reasoning)
1. **Remediation Button Missing Lesson Name (Screenshot 1):**
   - Currently says only `▷ Watch 06:04` under Worked Answer Key. Proposed: show full context `▷ Watch L04: Distance Between Two Points · 06:04` (and open with `?t=364&autoplay=1`).
2. **Wasted Left & Right Desktop Space (`--max-width: 1140px`):**
   - On 1440px+ screens, wide margins sit empty on left and right. Should we: (a) widen `--max-width` to `1320px` so Chapters & Lessons breathe better without adding clutter, OR (b) add a 3rd column / extra widgets?
3. **Top-Right Profile Dropdown Menu:**
   - Instead of Profile just navigating to `/account`, clicking Profile opens a crisp dropdown with quick jumps: **Instant Theme Switcher (Daylight / Night Slate / Graph Notebook)**, **Study Plan**, **My Progress**, **Tests & Packs**, **Settings**, and **Sign Out** — keeping **Delete Profile/Account** safely buried inside `/account?tab=settings`.
4. **'Theme & Plan' Button Looks Hidden on HomePage:**
   - Currently a pale `btn-ghost` button. Proposed: give it a clear visible border/pill style (or show the active theme icon + label like `Theme: Daylight`) alongside the new top-right Profile dropdown.
5. **Beige Canvas (`#f5f2eb`) Feels Too Beige:**
   - Current Bento Daylight canvas is `#f5f2eb` (warm tan-beige) with `#efebe1` subtle surface. Proposed: shift to a cleaner, fresher **Soft Warm Alabaster / Ivory** (`#f8f8f6` canvas, `#fcfcfb` paper, `#ffffff` cards, `#f0efe9` subtle) so it still avoids harsh pure-white glare while looking crisp, modern, and less muddy/yellow.
"""


class HighThinkingPool:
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

    images = [(lbl, base64.b64encode(p.read_bytes()).decode("ascii")) for lbl, p in SCREENSHOTS if p.exists()]
    user_personas = {p["id"]: p for p in json.loads((ASSETS_DIR / "personas.json").read_text())["personas"]}
    pro_personas = {p["id"]: p for p in json.loads((ASSETS_DIR / "theme_personas.json").read_text())["personas"]}

    pool = HighThinkingPool(api_key)
    sys_prompt = (
        "You are a deeply analytical product/UX review panel running with high reasoning effort on Frame Sutra's live screenshots. "
        "Think carefully about trade-offs (e.g., widening layout vs cluttering it; alabaster vs beige warmth; dropdown usability on mobile/desktop). "
        "Return ONLY valid JSON:\n"
        "{\n"
        '  "cohort_consensus": "2-3 sharp sentences",\n'
        '  "verdicts": {\n'
        '    "watch_lesson_label": "YES|YES_WITH_CHANGES|NO",\n'
        '    "desktop_width_strategy": "WIDEN_CLEANLY|ADD_CONTENT|KEEP_1140",\n'
        '    "profile_dropdown": "YES|YES_WITH_CHANGES|NO",\n'
        '    "theme_plan_visibility": "YES|YES_WITH_CHANGES|NO",\n'
        '    "less_beige_alabaster": "YES|YES_WITH_CHANGES|NO"\n'
        "  },\n"
        '  "recommended_canvas_hex": "#f8f8f6 or exact hex",\n'
        '  "recommended_max_width_px": 1280,\n'
        '  "key_insights": ["3-4 specific persona-grounded insights/refinements"]\n'
        "}"
    )

    lines: list[str] = []
    raw_out: dict[str, Any] = {"panel_a": {}, "panel_b": {}, "audit": []}

    print("=== High-Thinking Review: Panel A (16 User Personas) ===", flush=True)
    for cid, lbl, pids in USER_COHORTS:
        p = f"{TOPICS}\n\n### Cohort: {lbl}\n{json.dumps([user_personas[i] for i in pids], indent=2)}\nEvaluate all 5 points deeply."
        resp, model = pool.call(sys_prompt, p, images, f"r2_panelA_{cid}", want_json=True)
        raw_out["panel_a"][cid] = {"label": lbl, "model": model, "response": resp}
        lines.append(f"- **Panel A · {lbl}** (`{model}`): Verdicts={resp.get('verdicts')} | Hex={resp.get('recommended_canvas_hex')} | MaxWidth={resp.get('recommended_max_width_px')} | {resp.get('cohort_consensus')} | Insights={resp.get('key_insights')}")
        print(f"  [done] {cid} via {model}", flush=True)

    print("=== High-Thinking Review: Panel B (6 Design/Product Professionals) ===", flush=True)
    for cid, lbl, pids in PRO_COHORTS:
        p = f"{TOPICS}\n\n### Panel A Summary\n" + "\n".join(lines) + f"\n\n### Panel B: {lbl}\n{json.dumps([pro_personas[i] for i in pids], indent=2)}\nEvaluate all 5 points deeply and lock exact hex & max-width specs."
        resp, model = pool.call(sys_prompt, p, images, f"r2_panelB_{cid}", want_json=True)
        raw_out["panel_b"][cid] = {"label": lbl, "model": model, "response": resp}
        lines.append(f"- **Panel B · {lbl}** (`{model}`): Verdicts={resp.get('verdicts')} | Hex={resp.get('recommended_canvas_hex')} | MaxWidth={resp.get('recommended_max_width_px')} | {resp.get('cohort_consensus')} | Insights={resp.get('key_insights')}")
        print(f"  [done] {cid} via {model}", flush=True)

    synth_md, synth_model = pool.call(
        "Synthesize this high-thinking 22-reviewer assessment into a concise, implementation-ready Markdown decision memo.",
        "### All Cohort Findings\n" + "\n".join(lines) + "\n\nProvide: 1) Clear Verdict Table for all 5 points, 2) Exact CSS/UI specs (exact canvas hex, exact max-width, profile dropdown items, Watch button format, Theme & Plan visibility), 3) Key rationale.",
        [],
        "r2_synthesis",
        want_json=False,
    )

    audit_md = [
        "\n---\n",
        "## Free-Tier High-Thinking Model Audit",
        "",
        "| Pass | Model | Thinking | Thought Tokens | Status | Latency (ms) |",
        "|---|---|---|---:|---|---:|",
    ] + [f"| `{a['tag']}` | `{a['model']}` | `{a['thinking']}` | {a['thoughts_tok']} | `{a['status']}` | {a['latency_ms']} |" for a in pool.audit]

    out_md = REPO_ROOT / "docs" / "ROUND2_HIGH_THINKING_REVIEW.md"
    out_md.write_text(f"# Frame Sutra — Round 2 High-Thinking Review (16 Users + 6 Professionals)\n\n{synth_md}\n" + "\n".join(audit_md) + "\n")
    raw_out["audit"] = pool.audit
    (ASSETS_DIR / "round2_high_thinking_review.json").write_text(json.dumps(raw_out, indent=2))
    print(f"Saved {out_md}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
