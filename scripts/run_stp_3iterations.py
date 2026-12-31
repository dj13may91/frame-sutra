#!/usr/bin/env python3
"""3-Iteration High-Thinking Student, Teacher & Parent Review on the Live Deployed OTT UI.

Evaluates the live deployed OTT-benchmarked Frame Sutra UI screenshots across 3 converging
iterations with the saved Student (8), Teacher (4), and Parent (4) personas from
`docs/review-assets/personas.json` using strictly free-tier Gemini models (`thinkingLevel='high'`).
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

    # Load fresh live OTT screenshots
    imgs: list[tuple[str, str]] = []
    for fname, lbl in [
        ("01_home_desktop.png", "Live OTT Home Desktop (Daylight Linen + Emerald)"),
        ("01_home_mobile.png", "Live OTT Home Mobile"),
        ("02_parents_desktop.png", "Live Full-Width For Parents Desktop"),
        ("03_about_desktop.png", "Live Full-Width About Desktop"),
        ("04_account_desktop.png", "Live Profile Page Desktop (No Continue Watching)"),
        ("05_chapter_hub_desktop.png", "Live Chapter Hub Desktop"),
    ]:
        p = SHOT_DIR / fname
        if p.exists():
            imgs.append((lbl, base64.b64encode(p.read_bytes()).decode("ascii")))
    print(f"Loaded {len(imgs)} live OTT screenshots from {SHOT_DIR}", flush=True)

    all_personas = json.loads((ASSETS_DIR / "personas.json").read_text())["personas"]
    students = [p for p in all_personas if p["id"].startswith("stu-")]
    teachers = [p for p in all_personas if p["id"].startswith("tch-")]
    parents = [p for p in all_personas if p["id"].startswith("par-")]

    panels = [
        ("students", "Class 9 Students (8 personas: Boys & Girls, Toppers & Struggling)", students),
        ("teachers", "CBSE Maths Teachers (4 personas)", teachers),
        ("parents", "Indian Parents (4 personas)", parents),
    ]

    pool = Pool(api_key)
    iterations_out: list[dict[str, Any]] = []
    prev_synth = ""

    iter_goals = [
        (
            1,
            "Iteration 1 — First-Impression Reaction to the Live OTT Redesign & Emerald Daylight Palette",
            "React authentically to the newly deployed OTT-style landing page, Daylight Linen + Studio Emerald color palette, "
            "Targeted Revision Spotlight, horizontal chapter & one-shot carousels, highlighted 'For Parents' pill, and full-width About/Parents/Profile screens. "
            "What makes you stay vs what still causes friction or confusion?",
        ),
        (
            2,
            "Iteration 2 — Deep Usability & Study-Session Retention Stress-Test",
            "Dig deeper into Iteration 1's findings. Test concrete daily workflows: (a) a student opening the site at 9 PM before a unit test, "
            "(b) a struggling student clicking Targeted Revision, (c) a teacher assigning a chapter + PDFs to a class WhatsApp group, "
            "and (d) a parent checking trust & weekly progress in 30 seconds. Call out any subtle gaps or missing micro-details.",
        ),
        (
            3,
            "Iteration 3 — Final Prioritized Action List & Retention Score Sign-Off",
            "Rank the top 3–5 highest-ROI refinements (if any) from Iterations 1 & 2, separate 'must-fix now' from 'nice-to-have later', "
            "and give final scores (1-10) for Visual Calm / Eye Comfort, Ease of Finding Lessons, Targeted Revision Clarity, and Trust/Retention.",
        ),
    ]

    for iter_num, iter_title, iter_goal in iter_goals:
        print(f"\n=== {iter_title} ===", flush=True)
        panel_results: list[dict[str, Any]] = []
        iter_imgs = imgs if iter_num in (1, 3) else imgs[:3]

        for pid, ptitle, members in panels:
            member_block = "\n".join(
                f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}"
                for m in members
            )
            sys_prompt = (
                f"You are simulating the {ptitle} panel for {iter_title} on Frame Sutra's live OTT redesign. "
                "Return ONLY valid JSON: "
                '{"panel": "...", "iteration": number, "overall_sentiment": "2-3 sentences", '
                '"what_we_love": ["..."], "friction_or_gaps": ["..."], '
                '"top_requested_improvements": [{"priority": "P0|P1|P2", "change": "...", "why_it_matters": "..."}], '
                '"scores_10": {"eye_comfort_color": number, "landing_calmness": number, "targeted_revision_clarity": number, "parent_trust_and_nav": number, "overall_retention": number}}'
            )
            user_prompt = (
                f"Panel Members:\n{member_block}\n\n"
                f"Goal:\n{iter_goal}\n"
            )
            if prev_synth:
                user_prompt += f"\nPrevious Iteration Synthesis:\n{prev_synth}\n"

            data, model = pool.call(sys_prompt, user_prompt, iter_imgs, f"iter{iter_num}_{pid}", want_json=True)
            print(f"  [ok] iter{iter_num}_{pid} via {model}", flush=True)
            panel_results.append({"panel": pid, "title": ptitle, "model": model, "response": data})

        synth_sys = (
            f"Synthesize {iter_title} across Students (8), Teachers (4), and Parents (4) in concise Markdown (max 450 words): "
            "highlight scores table, strongest wins, concrete friction points, and any P0/P1 fixes worth shipping immediately."
        )
        synth_md, smodel = pool.call(
            synth_sys,
            f"Iteration {iter_num} Panel Feedback:\n{json.dumps(panel_results, indent=2)[:15000]}",
            [],
            f"iter{iter_num}_synthesis",
            want_json=False,
        )
        print(f"  [ok] iter{iter_num}_synthesis via {smodel}", flush=True)
        iterations_out.append(
            {
                "iteration": iter_num,
                "title": iter_title,
                "panels": panel_results,
                "synthesis": synth_md,
                "synthesis_model": smodel,
            }
        )
        prev_synth = synth_md

    out_json = ASSETS_DIR / "stp_ott_3iterations.json"
    out_json.write_text(json.dumps({"iterations": iterations_out, "audit": pool.audit}, indent=2), encoding="utf-8")

    md_lines = [
        "# Frame Sutra — 3-Iteration Student, Teacher & Parent Live OTT Review",
        "",
        "> Conducted on live deployed screenshots (`https://framesutra.cloud.run`) with 16 saved personas (8 Class 9 Students, 4 CBSE Teachers, 4 Indian Parents) across 3 converging iterations using strictly free-tier Gemini models (`thinkingLevel: \"high\"`).",
        "",
    ]
    for it in iterations_out:
        md_lines.append(f"## {it['title']}")
        md_lines.append("")
        md_lines.append(it["synthesis"])
        md_lines.append("")
        md_lines.append("---")
        md_lines.append("")

    md_lines.append("## Free-Tier Multi-Model Execution Audit")
    md_lines.append("")
    md_lines.append("| Stage | Model | Thinking | Thought Tokens | Status | Latency (ms) |")
    md_lines.append("| --- | --- | --- | ---: | --- | ---: |")
    for row in pool.audit:
        md_lines.append(
            f"| `{row['tag']}` | `{row['model']}` | `{row['thinking']}` | {row['thoughts_tok']} | `{row['status']}` | {row['latency_ms']} |"
        )

    out_md = REPO_ROOT / "docs" / "STP_OTT_3ITERATIONS_REPORT.md"
    out_md.write_text("\n".join(md_lines), encoding="utf-8")
    print(f"\nSaved:\n  - {out_json}\n  - {out_md}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
