#!/usr/bin/env python3
"""Final Live 24-Persona Review: 8 Consumer EdTech Pros + 8 Students + 4 Teachers + 4 Parents.

Evaluates the live deployed Frame Sutra v3 UI (Day Clean, Paper Notebook, Midnight Night,
Right-side For Parents utility, Clickable 3-step Hero, Monochrome Graphic Zine SVG,
Zero-Thumbnail 4G Home, and Full Vertical Chapter Syllabus) using strictly free-tier
Gemini models (`thinkingLevel='high'`).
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

    panels = [
        (
            "pros_product_4g",
            "4 EdTech Product, Growth & 4G Performance Pros (Khan/Duolingo, PW/Doubtnut, Google NBU, NN/g)",
            [f"- {pros[pid]['name']} ({pros[pid]['role']}): {pros[pid]['org_lens']}" for pid in ["pro-khan-duolingo", "pro-india-edtech", "pro-nbu-4g", "pro-nng-research"]],
        ),
        (
            "pros_visual_color_ia",
            "4 Visual Craft, Color & IA Pros (Apple/Linear, Coursera/Brilliant, Stripe/Vercel, Spotify/YT Teen)",
            [f"- {pros[pid]['name']} ({pros[pid]['role']}): {pros[pid]['org_lens']}" for pid in ["pro-apple-linear", "pro-ia-coursera", "pro-stripe-color", "pro-teen-ux"]],
        ),
        (
            "students_8",
            "8 Class 9 Students (Boys & Girls, Toppers & Struggling)",
            [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in stp if m["id"].startswith("stu-")],
        ),
        (
            "teachers_4",
            "4 CBSE Maths Teachers",
            [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in stp if m["id"].startswith("tch-")],
        ),
        (
            "parents_4",
            "4 Indian Parents",
            [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in stp if m["id"].startswith("par-")],
        ),
    ]

    pool = Pool(api_key)
    results: list[dict[str, Any]] = []

    review_brief = (
        "Inspect all 6 live deployed screenshots of Frame Sutra v3 (Day Clean, Paper Notebook with graph grid, "
        "Deep Midnight Night, Night Chapter Hub with vertical syllabus + Study Toolkit, Full-width For Parents, and Mobile Home). "
        "Be completely honest — no sycophancy. Evaluate:\n"
        "1. First-time 3-second clarity & ease of navigation (would a student STAY or bounce?)\n"
        "2. Theme craft & differentiation (Day vs Paper vs Night + monochrome Graphic Zine SVG)\n"
        "3. Right-side 'For Parents' hairline pill visibility & active-state clarity\n"
        "4. Chapter Hub vertical syllabus & elimination of wasted bottom space\n"
        "5. Remaining friction points (if any) — strictly separate genuine P0/P1 blockers from minor polish."
    )

    for pid, ptitle, members in panels:
        sys_prompt = (
            f"You are simulating the {ptitle} panel for a final live production review of Frame Sutra v3. "
            "Return ONLY valid JSON: "
            '{"panel": "...", "verdict": "SHIP_READY | MINOR_POLISH | NEEDS_WORK", "summary": "2-3 honest sentences", '
            '"scores_10": {"first_time_clarity": number, "themes_and_visual_craft": number, "navigation_and_for_parents": number, "chapter_page_utility": number, "stay_and_retention": number}, '
            '"biggest_wins": ["..."], "remaining_gaps": [{"severity": "P0|P1|P2", "issue": "...", "suggested_fix": "..."}]}'
        )
        user_prompt = f"Panel Members:\n" + "\n".join(members) + f"\n\n{review_brief}"
        data, model = pool.call(sys_prompt, user_prompt, imgs, pid, want_json=True)
        print(f"  [ok] {pid} via {model}", flush=True)
        results.append({"panel": pid, "title": ptitle, "model": model, "response": data})

    synth_sys = (
        "You are the Principal Product & Design Reviewer synthesizing the Final Live 24-Persona Review "
        "(8 Consumer EdTech/Design Pros + 8 Class 9 Students + 4 CBSE Teachers + 4 Indian Parents) of Frame Sutra v3. "
        "Produce a crisp, honest Executive Report in Markdown (max 650 words) with:\n"
        "1. Overall Launch Verdict & 5-Panel Scorecard Table (scores out of 10)\n"
        "2. What Truly Works Now (across all 24 personas)\n"
        "3. Honest Remaining Gaps / Polish Opportunities (strictly categorized P0 / P1 / P2 — if zero P0s, state that clearly)\n"
        "4. One-line verdict from each group (8 Pros, Students, Teachers, Parents)."
    )
    synth_md, smodel = pool.call(
        synth_sys,
        f"All 5 Panel Results:\n{json.dumps(results, indent=2)[:18000]}",
        [],
        "final_synthesis",
        want_json=False,
    )
    print(f"  [ok] final_synthesis via {smodel}", flush=True)

    out_json = ASSETS_DIR / "final_24persona_live_review.json"
    out_json.write_text(json.dumps({"panels": results, "synthesis": synth_md, "audit": pool.audit}, indent=2), encoding="utf-8")

    md_lines = [
        "# Frame Sutra v3 — Final Live 24-Persona Review Report",
        "",
        "> Audited live on `https://framesutra.cloud.run` (`frame-sutra-00030-rwp`) across **Day**, **Paper**, **Night**, **Chapter Hub**, **For Parents**, and **Mobile** screenshots with **8 Consumer EdTech/Design Pros + 8 Class 9 Students + 4 CBSE Teachers + 4 Indian Parents** using strictly free-tier Gemini models (`thinkingLevel: \"high\"`).",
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

    out_md = REPO_ROOT / "docs" / "FINAL_LIVE_24PERSONA_REVIEW.md"
    out_md.write_text("\n".join(md_lines), encoding="utf-8")
    print(f"\nSaved:\n  - {out_json}\n  - {out_md}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
