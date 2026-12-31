#!/usr/bin/env python3
"""High-Thinking (thinkingLevel='high') 6-Professional Critique of the Live Landing Page.

Panels all 6 saved design/brand leaders from docs/review-assets/theme_personas.json
on the live landing page screenshot (b5f8f2c0-.../image.png) + 5 founder critiques:
  1. Numbered labels ('1. Class', '2. Subject', '3. Pick a Chapter', '4. Lessons') — needed?
  2. Where did 'Continue Watching' go?
  3. Long vertical list of 11 chapters + 8 lesson cards + 10 purple pills + 8 blue Play buttons = too busy while showing very little
  4. Zero Frame Sutra branding / visual warmth on the landing page
  5. What should the ideal, calm, branded, <=2-click landing page look like?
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
SHOT_PATH = Path(
    os.environ.get("LANDING_SCREENSHOT", str(ASSETS_DIR / "screenshots" / "01_home_desktop.png"))
)

PRIMARY_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3-flash-preview"]
FALLBACK_MODELS = ["gemini-3.6-flash", "gemini-3.8-flash", "gemma-4-26b-a4b-it"]

GROUPS = [
    ("group_brand_content_canva", "Social Media Manager, Global Head of Content, Canva Head of Design",
     ["theme-soc-mgr", "theme-content-head", "theme-canva-head"]),
    ("group_figma_google_creative", "Figma Head of Design Systems, Google UX Architect, Creative Director",
     ["theme-figma-head", "theme-google-ux", "theme-creative-dir"]),
]

BRIEF = """
## Founder's Blunt Critique of the Current Live Landing Page (see attached screenshot)
1. **Numbered labels (`1. Class`, `2. Subject`, `3. Pick a Chapter (11 Live)`, `4. Lessons for Ch 01`):** Why are these numbered? Do we even need numbers here? It feels like a rigid form.
2. **Missing 'Continue Watching':** Where did the prominent Continue Watching experience go? (Right now it's just a tiny button in the top header strip, and completely absent if there's no watch history yet.)
3. **Too Busy While Showing Very Little:** Having all filters + an 11-chapter vertical stack (with 10 purple 'One-Shot' pills) + an 8-lesson stack (with 8 identical solid-blue 'Play' buttons) makes the landing page look cluttered, repetitive, and exhausting—like a file directory—while showing almost no visual preview of the lessons or product value.
4. **Zero Branding on the Landing Page:** There is no Frame Sutra visual identity, no video/diagram/brand hook, no personality.

## Core Design Challenge for the 6 Pros
Remember the founder's two real constraints that MUST stay balanced:
- Students MUST still be able to start watching a lesson in **1–2 clicks** (not the old 4-click brochure maze).
- The landing page MUST feel **branded, calm, scannable, and inviting** — NOT a sterile 20-box file browser AND NOT a bloated SaaS marketing brochure.

For EACH of the 3 professionals in your group, answer bluntly and concretely:
1. Verdict on the numbered `1. / 2. / 3. / 4.` labels (keep or kill?).
2. Exact diagnosis of why this screenshot feels "too busy while showing very little" (name the exact visual offenders: repeated blue Play buttons, repeated purple One-Shot pills, nested borders, 11-row stack, etc.).
3. How to restore a **strong, unmistakable Frame Sutra brand presence** + **Continue Watching** right above the fold without returning to brochure bloat.
4. Exact **Landing Page Wireframe / Section Architecture** (what stays on `/` vs what lives on `/classes` or `/chapter/:slug` — e.g. compact chapter chips/rail or curated "Full Chapters" vs "One-Shot Revisions" tabs, video thumbnail preview card, subtle hover/ghost play icons instead of 8 screaming blue buttons).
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

    def call(self, sys_text: str, user_text: str, img_b64: str | None, tag: str, want_json: bool = True) -> tuple[Any, str]:
        for r in range(2):
            for model in self._order():
                if self.cooldown.get(model, 0) > time.time():
                    continue
                is_gemma = model.startswith("gemma-")
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={self.api_key}"
                parts: list[dict[str, Any]] = []
                if img_b64:
                    parts.append({"text": "[Live Landing Page Screenshot]"})
                    parts.append({"inlineData": {"mimeType": "image/png", "data": img_b64}})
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

    img_b64 = base64.b64encode(SHOT_PATH.read_bytes()).decode("ascii")
    pros = {p["id"]: p for p in json.loads((ASSETS_DIR / "theme_personas.json").read_text())["personas"]}
    pool = Pool(api_key)

    sys_prompt = (
        "You are an elite 3-person design & brand leadership panel critiquing the live Frame Sutra landing page screenshot "
        "with high reasoning effort. Be brutally honest—if the page looks like a noisy spreadsheet/file-browser, say so clearly "
        "and prescribe the exact cleaner architecture. Output ONLY valid JSON:\n"
        "{\n"
        '  "group_verdict": "2-sentence sharp summary",\n'
        '  "personas": [\n'
        "    {\n"
        '      "id": "exact id",\n'
        '      "name": "exact name",\n'
        '      "role": "exact role",\n'
        '      "kill_step_numbers": true,\n'
        '      "why_it_looks_busy": ["2-3 specific visual noise offenders seen in the screenshot"],\n'
        '      "branding_and_continue_watching_fix": "concrete design recommendation for brand presence + Continue Watching",\n'
        '      "proposed_landing_layout": "concrete section-by-section wireframe that stays <=2 clicks to play while feeling calm & branded",\n'
        '      "quote": "1 sharp in-character quote"\n'
        "    }\n"
        "  ]\n"
        "}"
    )

    all_notes: list[str] = []
    raw_out: dict[str, Any] = {"groups": {}, "audit": []}

    for gid, glabel, pids in GROUPS:
        prompt = f"{BRIEF}\n\n### Your 3 Professionals ({glabel})\n{json.dumps([pros[i] for i in pids], indent=2)}\nReturn valid JSON for {pids}."
        resp, model = pool.call(sys_prompt, prompt, img_b64, gid, want_json=True)
        raw_out["groups"][gid] = {"label": glabel, "model": model, "response": resp}
        if isinstance(resp, dict):
            all_notes.append(f"### {glabel} (`{model}`)\n{resp.get('group_verdict', '')}")
            for p in resp.get("personas", []):
                all_notes.append(
                    f"- **{p.get('name')} ({p.get('role')})**: KillNumbers={p.get('kill_step_numbers')} | "
                    f"BusyOffenders={p.get('why_it_looks_busy')} | Brand+Continue={p.get('branding_and_continue_watching_fix')} | "
                    f"Layout={p.get('proposed_landing_layout')} | Quote=\"{p.get('quote')}\""
                )
        print(f"  [done] {gid} via {model}", flush=True)

    synth_sys = (
        "You are a Principal Product & Design Director consolidating a brutally honest 6-Professional high-thinking critique "
        "of Frame Sutra's landing page. Write a crisp, actionable Markdown report with: "
        "1) Direct answers to all 4 founder questions (Numbers, Continue Watching, Too Busy/Long List, Missing Branding), "
        "2) Visual Noise Offenders to Kill Immediately, "
        "3) The Winning Calm, Branded, <=2-Click Landing Page Wireframe (concrete section-by-section blueprint), "
        "4) Individual Verdicts & Quotes from all 6 Professionals."
    )
    synth_md, synth_model = pool.call(synth_sys, "\n".join(all_notes), None, "landing_6pros_synthesis", want_json=False)

    audit_md = [
        "\n---\n",
        "## Free-Tier High-Thinking Model Audit",
        "",
        "| Pass | Model | Thinking | Thought Tokens | Status | Latency (ms) |",
        "|---|---|---|---:|---|---:|",
    ] + [f"| `{a['tag']}` | `{a['model']}` | `{a['thinking']}` | {a['thoughts_tok']} | `{a['status']}` | {a['latency_ms']} |" for a in pool.audit]

    out_md = REPO_ROOT / "docs" / "LANDING_6PROS_CRITIQUE.md"
    out_md.write_text(f"# Frame Sutra — 6-Professional High-Thinking Landing Page Critique\n\n{synth_md}\n" + "\n".join(audit_md) + "\n")
    raw_out["audit"] = pool.audit
    (ASSETS_DIR / "landing_6pros_critique.json").write_text(json.dumps(raw_out, indent=2))
    print(f"Saved {out_md}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
