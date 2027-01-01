#!/usr/bin/env python3
"""Round 2 Live 28-Persona Review: Same 24 Personas (8 Pros + 8 Students + 4 Teachers + 4 Parents)
PLUS 4 New Specialist Personas (Tier-3 Student, Class 10 Crammer, CBSE Principal, WCAG A11y Architect).

Uses strictly free-tier Gemini models (`thinkingLevel='high'`) with automatic 429/503 failover
and full transparent rate-limit audit logging.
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

# Rotate primary models to minimize 429 collisions on free tier
PRIMARY_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.6-flash"]
FALLBACK_MODELS = ["gemini-3.8-flash", "gemini-3-flash-preview", "gemma-4-26b-a4b-it"]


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
        ("v3_home_day.png", "Live v3 Home — Day (Clean Studio)"),
        ("v3_home_paper.png", "Live v3 Home — Paper (Warm Parchment + Graph Grid)"),
        ("v3_home_night.png", "Live v3 Home — Night (Deep Midnight OLED)"),
        ("v3_chapter_hub_night.png", "Live v3 Chapter Hub — Night (Vertical Syllabus + Study Toolkit)"),
        ("v3_parents_day.png", "Live v3 For Parents Page — Day (Full 1280px)"),
        ("v3_home_mobile.png", "Live v3 Home — Mobile (390px)"),
    ]:
        p = SHOT_DIR / fname
        if p.exists():
            imgs.append((lbl, base64.b64encode(p.read_bytes()).decode("ascii")))
    print(f"Loaded {len(imgs)} live v3 screenshots", flush=True)

    pros = {p["id"]: p for p in json.loads((ASSETS_DIR / "edtech_redesign_personas.json").read_text())["personas"]}
    stp = json.loads((ASSETS_DIR / "personas.json").read_text())["personas"]
    extra = json.loads((ASSETS_DIR / "extra_4_personas.json").read_text())["personas"]

    panels = [
        (
            "r2_pros_product_4g",
            "4 EdTech Product, Growth & 4G Pros",
            [f"- {pros[pid]['name']} ({pros[pid]['role']}): {pros[pid]['org_lens']}" for pid in ["pro-khan-duolingo", "pro-india-edtech", "pro-nbu-4g", "pro-nng-research"]],
        ),
        (
            "r2_pros_visual_color_ia",
            "4 Visual Craft, Color & IA Pros",
            [f"- {pros[pid]['name']} ({pros[pid]['role']}): {pros[pid]['org_lens']}" for pid in ["pro-apple-linear", "pro-ia-coursera", "pro-stripe-color", "pro-teen-ux"]],
        ),
        (
            "r2_students_8",
            "8 Class 9 Students (Boys & Girls, Toppers & Struggling)",
            [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in stp if m["id"].startswith("stu-")],
        ),
        (
            "r2_teachers_4",
            "4 CBSE Maths Teachers",
            [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in stp if m["id"].startswith("tch-")],
        ),
        (
            "r2_parents_4",
            "4 Indian Parents",
            [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in stp if m["id"].startswith("par-")],
        ),
        (
            "r2_new_4_specialists",
            "4 NEW Adversarial & Specialist Personas (Tier-3 Varanasi Student, Class 10 Crammer, CBSE School Principal, WCAG Accessibility Architect)",
            [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in extra],
        ),
    ]

    pool = Pool(api_key)
    results: list[dict[str, Any]] = []

    round2_brief = (
        "This is ROUND 2 — an adversarial, skeptical deep-dive audit of live Frame Sutra v3 screenshots "
        "(Day Clean, Paper Notebook with graph grid, Deep Midnight Night, Night Chapter Hub, For Parents, Mobile 390px). "
        "Do NOT repeat generic praise from Round 1. Hunt for subtle, real-world friction that could cause a student, parent, "
        "teacher, or accessibility user to hesitate or leave:\n"
        "- Does the Paper graph grid or red margin rule interfere with readability anywhere?\n"
        "- Does the monochrome Graphic Zine SVG overlap text on smaller viewports or look too faint/strong?\n"
        "- On Mobile (390px), is `For Parents` hidden in the header (since `.nav-parents-utility` hides below 960px)? How does a mobile parent find it?\n"
        "- Does the solid blue `Sign in` button in the header steal focus from `Start Chapter 1 Free`?\n"
        "- What would make a Tier-3 student, Class 10 crammer, or CBSE Principal trust and bookmark this permanently?"
    )

    for pid, ptitle, members in panels:
        sys_prompt = (
            f"You are simulating the {ptitle} panel for ROUND 2 adversarial audit of live Frame Sutra v3. "
            "Return ONLY valid JSON: "
            '{"panel": "...", "verdict": "SHIP_READY | MINOR_POLISH | NEEDS_WORK", "blunt_round2_take": "2-3 sentences", '
            '"scores_10": {"first_time_clarity": number, "themes_and_a11y_craft": number, "mobile_and_4g_usability": number, "trust_and_for_parents": number, "stay_and_retention": number}, '
            '"sharpest_new_findings": [{"severity": "P0|P1|P2", "finding": "...", "concrete_fix": "..."}]}'
        )
        user_prompt = "Panel Members:\n" + "\n".join(members) + f"\n\n{round2_brief}"
        data, model = pool.call(sys_prompt, user_prompt, imgs, pid, want_json=True)
        print(f"  [ok] {pid} via {model}", flush=True)
        results.append({"panel": pid, "title": ptitle, "model": model, "response": data})

    synth_sys = (
        "Synthesize ROUND 2 across ALL 28 personas (same 24 + 4 NEW adversarial specialists: Tier-3 Varanasi Student, "
        "Class 10 Crammer, CBSE School Principal, WCAG Accessibility Architect) in crisp Markdown (max 650 words):\n"
        "1. Overall Round 2 Verdict & 6-Panel Scorecard Table (out of 10)\n"
        "2. Sharpest NEW Findings caught by the 4 new personas & adversarial Round 2 pass (categorized P0 / P1 / P2)\n"
        "3. Specific verdict from each of the 4 NEW personas\n"
        "4. Clear recommendation: what tiny high-ROI fixes (if any) are worth shipping next."
    )
    synth_md, smodel = pool.call(
        synth_sys,
        f"Round 2 All 6 Panel Outputs:\n{json.dumps(results, indent=2)[:20000]}",
        [],
        "r2_final_synthesis",
        want_json=False,
    )
    print(f"  [ok] r2_final_synthesis via {smodel}", flush=True)

    rate_limited_count = sum(1 for row in pool.audit if row["status"] == "rate_limited_429")
    out_json = ASSETS_DIR / "round2_28persona_review.json"
    out_json.write_text(
        json.dumps({"panels": results, "synthesis": synth_md, "rate_limited_attempts": rate_limited_count, "audit": pool.audit}, indent=2),
        encoding="utf-8",
    )

    md_lines = [
        "# Frame Sutra v3 — Round 2 Live 28-Persona Adversarial Review",
        "",
        "> **28 Personas Total:** Same 24 personas (8 EdTech/Design Pros + 8 Class 9 Students + 4 CBSE Teachers + 4 Indian Parents) **+ 4 NEW Specialist Personas** (Tier-3 Varanasi Student, Class 10 Exam Crammer, CBSE School Principal, WCAG Accessibility Architect) using strictly free-tier Gemini models (`thinkingLevel: \"high\"`).",
        "",
        synth_md,
        "",
        "---",
        "## Free-Tier Multi-Model Execution & Rate-Limit Audit",
        "",
        f"- **Total Rate-Limited (`HTTP 429`) Model Attempts:** `{rate_limited_count}` (all failed over automatically; `0` panels dropped)",
        "",
        "| Stage | Model | Thinking | Thought Tokens | Status | Latency (ms) |",
        "| --- | --- | --- | ---: | --- | ---: |",
    ]
    for row in pool.audit:
        md_lines.append(
            f"| `{row['tag']}` | `{row['model']}` | `{row['thinking']}` | {row['thoughts_tok']} | `{row['status']}` | {row['latency_ms']} |"
        )

    out_md = REPO_ROOT / "docs" / "ROUND2_28PERSONA_REVIEW.md"
    out_md.write_text("\n".join(md_lines), encoding="utf-8")
    print(f"\nSaved:\n  - {out_json}\n  - {out_md}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
