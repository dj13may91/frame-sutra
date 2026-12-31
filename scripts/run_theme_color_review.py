#!/usr/bin/env python3
"""Reusable 3-Iteration Free-Tier Theme & Color Combination Review Engine for Frame Sutra.

Reviews Bento Light, Slate Dark, and Notebook Paper themes using actual saved PNG
screenshots + src/styles/tokens.css across 6 design/brand leadership personas:
  1. Social Media Manager (Rhea Malhotra)
  2. Global Head of Content (Marcus Vance)
  3. Head of Design at Canva (Sienna Brooks)
  4. Head of Design Systems at Figma (Devon Park)
  5. Principal UX Architect at Google / Material Design (Priya Krishnan)
  6. Creative Director — Duolingo / Apple HIG Specialist (Elena Rostova)

Strictly uses Free-Tier Non-Pro Gemini/Gemma models via $GEMINI_API_KEY with
automatic 429/503/timeout fallback and full execution audit logging.
"""

import argparse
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

PRIMARY_FREE_MODELS = [
    "gemini-3-flash-preview",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
]
FALLBACK_FREE_MODELS = [
    "gemini-3.6-flash",
    "gemini-3.8-flash",
    "gemma-4-26b-a4b-it",
    "gemma-4-31b-it",
    "gemini-4-hydrogen",
]
FREE_MODELS = PRIMARY_FREE_MODELS + FALLBACK_FREE_MODELS

COHORTS = [
    ("group_1_brand_social", "Social Media Manager & Global Head of Content",
     ["theme-soc-mgr", "theme-content-head"]),
    ("group_2_design_tools", "Canva Head of Design & Figma Head of Design Systems",
     ["theme-canva-head", "theme-figma-head"]),
    ("group_3_ux_creative", "Google Principal UX Architect & Creative Director",
     ["theme-google-ux", "theme-creative-dir"]),
]


class ModelPool:
    def __init__(self, api_key: str):
        self.api_key = api_key
        self.cooldown_until: dict[str, float] = {}
        self.audit_log: list[dict[str, Any]] = []
        self.rr_index = 0

    def _order(self) -> list[str]:
        start = self.rr_index % len(PRIMARY_FREE_MODELS)
        self.rr_index += 1
        return PRIMARY_FREE_MODELS[start:] + PRIMARY_FREE_MODELS[:start] + FALLBACK_FREE_MODELS

    def call(
        self,
        system_instruction: str,
        user_text: str,
        images: list[tuple[str, str]],
        tag: str,
        expect_json: bool = True,
        max_tokens: int = 3800,
    ) -> tuple[Any, str]:
        order = self._order()
        last_err = None
        for round_idx in range(2):
            for model in order:
                if self.cooldown_until.get(model, 0) > time.time():
                    continue
                is_gemma = model.startswith("gemma-")
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={self.api_key}"
                parts: list[dict[str, Any]] = []
                for label, b64 in images:
                    parts.append({"text": f"[Screenshot: {label}]"})
                    parts.append({"inlineData": {"mimeType": "image/png", "data": b64}})
                if is_gemma:
                    parts.append({"text": f"INSTRUCTIONS:\n{system_instruction}\n\nTASK:\n{user_text}"})
                else:
                    parts.append({"text": user_text})

                payload: dict[str, Any] = {
                    "contents": [{"role": "user", "parts": parts}],
                    "generationConfig": {"temperature": 0.4, "maxOutputTokens": max_tokens},
                }
                if not is_gemma:
                    payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}
                    if expect_json:
                        payload["generationConfig"]["responseMimeType"] = "application/json"

                req = urllib.request.Request(
                    url,
                    data=json.dumps(payload).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                t0 = time.time()
                try:
                    with urllib.request.urlopen(req, timeout=45) as resp:
                        body = json.loads(resp.read().decode("utf-8"))
                    dt_ms = int((time.time() - t0) * 1000)
                    cands = body.get("candidates", [])
                    if not cands:
                        raise RuntimeError("Empty candidates")
                    raw = "\n".join(
                        p.get("text", "")
                        for p in cands[0].get("content", {}).get("parts", [])
                        if "text" in p
                    ).strip()
                    self.audit_log.append({"tag": tag, "model": model, "status": "ok", "latency_ms": dt_ms})
                    return (self._parse_json(raw) if expect_json else raw), model
                except urllib.error.HTTPError as e:
                    dt_ms = int((time.time() - t0) * 1000)
                    code = e.code
                    status_lbl = "rate_limited_429" if code == 429 else f"http_{code}"
                    self.cooldown_until[model] = time.time() + (65 if code == 429 else 180)
                    self.audit_log.append({"tag": tag, "model": model, "status": status_lbl, "latency_ms": dt_ms})
                    last_err = f"{model} -> {status_lbl}"
                    print(f"  [fallback] {tag}: {model} hit {status_lbl}, switching...", flush=True)
                    time.sleep(0.5)
                except Exception as e:
                    dt_ms = int((time.time() - t0) * 1000)
                    self.cooldown_until[model] = time.time() + 180
                    self.audit_log.append({"tag": tag, "model": model, "status": "error", "latency_ms": dt_ms, "detail": str(e)[:140]})
                    last_err = f"{model} -> {type(e).__name__}: {e}"
                    print(f"  [fallback] {tag}: {model} error ({type(e).__name__}), switching...", flush=True)
                    time.sleep(0.5)
            if round_idx == 0:
                time.sleep(10)
                self.cooldown_until.clear()
        raise RuntimeError(f"All free models failed for {tag}: {last_err}")

    @staticmethod
    def _parse_json(raw: str) -> Any:
        text = raw.strip()
        if text.startswith("```"):
            lines = text.splitlines()
            if lines and lines[0].startswith("```"):
                lines = lines[1:]
            if lines and lines[-1].strip() == "```":
                lines = lines[:-1]
            text = "\n".join(lines).strip()
        try:
            return json.loads(text)
        except Exception:
            s, e = text.find("{"), text.rfind("}")
            if s != -1 and e > s:
                try:
                    return json.loads(text[s : e + 1])
                except Exception:
                    pass
            return {"raw_text": raw}


def load_screenshots(manifest_path: Path, names: list[str]) -> list[tuple[str, str]]:
    manifest = json.loads(manifest_path.read_text())
    by_name = {item["name"]: item for item in manifest.get("screenshots", [])}
    out = []
    for name in names:
        item = by_name.get(name)
        if not item:
            continue
        p = REPO_ROOT / item["file"]
        if p.exists():
            out.append((f"{name} ({item['route']}, {item['viewport']}, theme={item['theme']})",
                        base64.b64encode(p.read_bytes()).decode("ascii")))
    return out


def main() -> int:
    parser = argparse.ArgumentParser(description="Run 3-iteration UI Theme & Color review.")
    parser.add_argument("--personas", default=str(ASSETS_DIR / "theme_personas.json"))
    parser.add_argument("--tokens", default=str(REPO_ROOT / "src" / "styles" / "tokens.css"))
    parser.add_argument("--screenshots", default=str(ASSETS_DIR / "screenshots" / "manifest.json"))
    parser.add_argument("--out-json", default=str(ASSETS_DIR / "theme_color_review.json"))
    parser.add_argument("--out-md", default=str(REPO_ROOT / "docs" / "THEME_COLOR_REVIEW_REPORT.md"))
    args = parser.parse_args()

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("ERROR: GEMINI_API_KEY not set.", file=sys.stderr)
        return 1

    personas_by_id = {p["id"]: p for p in json.loads(Path(args.personas).read_text())["personas"]}
    tokens_css = Path(args.tokens).read_text()
    manifest_path = Path(args.screenshots)

    pool = ModelPool(api_key)
    state: dict[str, Any] = {
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "iterations": {},
        "audit_log": [],
    }

    sys_prompt = (
        "You are an elite design-review panel role-playing world-class creative, brand, and UX leaders "
        "auditing the UI Theme, Color Combinations, Contrast, Typography, and Visual Craft of Frame Sutra "
        "(an Indian NCERT Class 9-10 Hinglish visual Maths & Science study platform). "
        "Be specific: reference exact hex codes from tokens.css and real visual details from the attached screenshots. "
        "Output ONLY valid JSON matching:\n"
        "{\n"
        '  "group_takeaway": "2-sentence sharp consensus",\n'
        '  "personas": [\n'
        "    {\n"
        '      "id": "persona id",\n'
        '      "name": "persona name",\n'
        '      "role": "persona role",\n'
        '      "scores": {"bento_light": 1-10, "slate_dark": 1-10, "notebook_paper": 1-10, "color_harmony": 1-10, "contrast_accessibility": 1-10, "brand_memorability": 1-10},\n'
        '      "what_works": ["2-3 specific color/theme strengths"],\n'
        '      "what_clashes_or_fails": ["2-3 exact color clashes, contrast/CSS bugs, or dull spots with hex codes"],\n'
        '      "recommended_palette_tweaks": [{"token": "--token-name", "current": "#hex", "proposed": "#hex", "why": "reason"}],\n'
        '      "signup_theme_recommendation": "which 2-3 theme presets should appear at signup & how to name/present them",\n'
        '      "quote": "1 sharp in-character quote"\n'
        "    }\n"
        "  ]\n"
        "}"
    )

    # Iteration 1: Visual & Token Audit of all 3 current themes (Bento Light, Slate Dark, Notebook Paper)
    print("\n=== Iteration 1: Visual & Token Audit (Bento Light, Slate Dark, Notebook Paper) ===", flush=True)
    imgs_iter1 = load_screenshots(manifest_path, [
        "01_home_desktop",
        "09_home_dark_desktop",
        "12_home_paper_desktop",
        "05_lesson_player_desktop",
        "10_lesson_player_dark_desktop",
        "13_lesson_player_paper_desktop",
    ])
    state["iterations"]["iter1_visual_token_audit"] = {}
    iter1_summary_lines = []
    for gid, glabel, pids in COHORTS:
        prompt = (
            f"## Iteration 1: Current Theme & Color Combination Audit\n\n"
            f"Inspect the 6 attached screenshots covering ALL 3 current themes (Bento Light, Slate Dark, Notebook Paper) "
            f"on Home & Lesson Player, plus the exact CSS tokens below.\n\n"
            f"### src/styles/tokens.css\n```css\n{tokens_css}\n```\n\n"
            f"### Personas in Your Panel ({glabel})\n{json.dumps([personas_by_id[i] for i in pids], indent=2)}\n\n"
            f"Critique the exact color combinations, light vs dark vs paper contrast, pill/badge color noise, "
            f"shadow/border CSS validity, typography harmony, and brand memorability. Return JSON for {pids}."
        )
        resp, model = pool.call(sys_prompt, prompt, imgs_iter1, f"theme_iter1_{gid}", expect_json=True)
        state["iterations"]["iter1_visual_token_audit"][gid] = {"label": glabel, "model": model, "response": resp}
        if isinstance(resp, dict):
            iter1_summary_lines.append(f"- **{glabel}**: {resp.get('group_takeaway', '')}")
            for p in resp.get("personas", []):
                iter1_summary_lines.append(
                    f"  - {p.get('name')} ({p.get('role')}): Clashes={p.get('what_clashes_or_fails', [])[:2]} | "
                    f"Tweaks={p.get('recommended_palette_tweaks', [])[:2]} | Signup={p.get('signup_theme_recommendation', '')}"
                )
        print(f"  [done] iter1 / {gid} via {model}", flush=True)
        time.sleep(1.0)

    # Iteration 2: Cross-Discipline Debate & Finalizing the Signature Palette + Signup Theme Picker
    print("\n=== Iteration 2: Cross-Discipline Color Refinement & Signup Preset Consensus ===", flush=True)
    imgs_iter2 = load_screenshots(manifest_path, ["01_home_mobile", "03_chapter_hub_desktop", "09_home_dark_desktop"])
    iter1_ctx = "\n".join(iter1_summary_lines)
    state["iterations"]["iter2_palette_refinement"] = {}
    iter2_summary_lines = []
    for gid, glabel, pids in COHORTS:
        prompt = (
            f"## Iteration 2: Resolve Trade-offs & Lock the Winning Color System\n\n"
            f"Review what all 6 design leaders found in Iteration 1:\n{iter1_ctx}\n\n"
            f"### Personas in Your Panel ({glabel})\n{json.dumps([personas_by_id[i] for i in pids], indent=2)}\n\n"
            f"Now refine the exact color system:\n"
            f"1. React to another leader's critique (e.g. Social Media vibrancy vs Google WCAG contrast vs Editorial calm).\n"
            f"2. Lock exact final hex recommendations for Canvas, Card, Primary Accent, Success/Free, Amber/Alert, One-Shot Purple, and Dark Mode surfaces.\n"
            f"3. Decide the exact 2–3 theme options to show at Signup/Onboarding (names, default choice, and whether Notebook Paper stays as a 3rd choice or Settings-only).\n"
            f"4. Give projected post-upgrade scores (1-10) in `scores`.\n"
            f"Return JSON for {pids}."
        )
        resp, model = pool.call(sys_prompt, prompt, imgs_iter2, f"theme_iter2_{gid}", expect_json=True)
        state["iterations"]["iter2_palette_refinement"][gid] = {"label": glabel, "model": model, "response": resp}
        if isinstance(resp, dict):
            iter2_summary_lines.append(f"- **{glabel}**: {resp.get('group_takeaway', '')}")
            for p in resp.get("personas", []):
                iter2_summary_lines.append(
                    f"  - {p.get('name')} ({p.get('role')}): Tweaks={p.get('recommended_palette_tweaks', [])[:3]} | "
                    f"Signup={p.get('signup_theme_recommendation', '')} | Quote='{p.get('quote', '')}'"
                )
        print(f"  [done] iter2 / {gid} via {model}", flush=True)
        time.sleep(1.0)

    # Compute deterministic score averages (Iter 1 vs Iter 2)
    def avg_scores(iter_key: str) -> dict[str, float]:
        keys = ["bento_light", "slate_dark", "notebook_paper", "color_harmony", "contrast_accessibility", "brand_memorability"]
        buckets: dict[str, list[float]] = {k: [] for k in keys}
        for g in state["iterations"].get(iter_key, {}).values():
            plist = g.get("response", {}).get("personas", []) if isinstance(g.get("response"), dict) else []
            for p in plist:
                sc = p.get("scores", {}) if isinstance(p, dict) else {}
                for k in keys:
                    v = sc.get(k)
                    if isinstance(v, (int, float)) and 1 <= v <= 10:
                        buckets[k].append(float(v))
        return {k: round(sum(v) / len(v), 2) if v else 0.0 for k, v in buckets.items()}

    s1 = avg_scores("iter1_visual_token_audit")
    s2 = avg_scores("iter2_palette_refinement")

    # Iteration 3: Master Theme & Color Synthesis Report
    print("\n=== Iteration 3: Master Theme & Color Specification Synthesis ===", flush=True)
    synth_sys = (
        "You are a Principal Design Systems Director synthesizing a 2-iteration visual & token audit "
        "from 6 design leaders (Social Media Manager, Global Head of Content, Canva Head of Design, "
        "Figma Head of Design Systems, Google Principal UX Architect, and Creative Director). "
        "Produce a crisp, implementation-ready Markdown report with exact hex tables and CSS fixes."
    )
    synth_prompt = (
        f"Synthesize this 6-persona UI Theme & Color Combination Review into a clear Markdown report.\n\n"
        f"### Quantitative Averages (6 Leaders)\n"
        f"- Current Themes (Iter 1): {json.dumps(s1)}\n"
        f"- Projected Upgraded System (Iter 2): {json.dumps(s2)}\n\n"
        f"### Iteration 1 Findings\n{iter1_ctx}\n\n"
        f"### Iteration 2 Refinements\n" + "\n".join(iter2_summary_lines) + "\n\n"
        f"Structure the Markdown report with:\n"
        f"1. **Executive Theme & Color Scorecard** (Bento Light, Slate Dark, Notebook Paper, Color Harmony, Contrast/WCAG, Brand Memorability — Current vs Projected)\n"
        f"2. **What Works Today vs What Clashes / Fails** (including any CSS bugs like `light-dark()` shadow syntax, pill rainbow noise, or dark-mode contrast issues)\n"
        f"3. **Recommended Upgraded Color Palette (Exact Token Table)** — Light (Default Bento) & Dark (Night Slate) hex upgrades with rationale\n"
        f"4. **Signup & Settings Theme Picker Recommendation** — Exact 2–3 presets, student-friendly names, visual swatch preview spec, and what to do with Notebook Paper mode\n"
        f"5. **Individual Verdicts & Quotes from All 6 Design Leaders**"
    )
    synth_md, synth_model = pool.call(synth_sys, synth_prompt, [], "theme_iter3_synthesis", expect_json=False, max_tokens=5000)

    ok_calls = [a for a in pool.audit_log if a["status"] == "ok"]
    rl_calls = [a for a in pool.audit_log if "429" in a["status"]]
    audit_lines = [
        "\n---\n",
        "## 6. Free-Tier Model Execution & Rate-Limit Audit",
        "",
        f"- **Successful Free-Tier Calls:** {len(ok_calls)} (6 panel passes + 1 synthesis = 7 expected)",
        f"- **Rate-Limited (HTTP 429) Fallbacks:** {len(rl_calls)}",
        f"- **Synthesizer Model:** `{synth_model}`",
        "",
        "| Pass | Model | Status | Latency (ms) |",
        "|---|---|---|---:|",
    ]
    for a in pool.audit_log:
        audit_lines.append(f"| `{a['tag']}` | `{a['model']}` | `{a['status']}` | {a['latency_ms']} |")

    full_md = (
        f"# Frame Sutra — 6-Persona UI Theme & Color Combination Review Report\n\n"
        f"**Date:** {time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime())}  \n"
        f"**Panel:** 6 Design & Brand Leadership Personas (`docs/review-assets/theme_personas.json`)  \n"
        f"**Evidence:** `src/styles/tokens.css` + Saved Light, Dark & Notebook Paper Screenshots (`docs/review-assets/screenshots/manifest.json`)\n\n"
        f"---\n\n"
        f"{synth_md}\n"
        + "\n".join(audit_lines)
        + "\n"
    )

    state["synthesis"] = {"model": synth_model, "iter1_scores": s1, "iter2_scores": s2}
    state["audit_log"] = pool.audit_log
    Path(args.out_json).write_text(json.dumps(state, indent=2))
    Path(args.out_md).write_text(full_md)
    print(f"\nSaved Theme & Color report to {args.out_md}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
