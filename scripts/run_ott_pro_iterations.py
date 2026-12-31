#!/usr/bin/env python3
"""3-Iteration High-Thinking 6-Professional OTT-Benchmarked Redesign Pipeline.

Feeds saved OTT reference screenshots (Netflix 2025, Netflix Desktop, Amazon Prime Video,
Disney+ Hotstar, Dark OTT Rails) alongside current Frame Sutra problem screenshots
into the 6 saved Design/Product Leadership personas (theme_personas.json) across
3 converging iterations using strictly free-tier Gemini models with thinkingLevel='high'.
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
OTT_DIR = ASSETS_DIR / "ott-references"
UPLOAD_DIR = Path("/home/antigravity/upload/e0914812-2f61-4766-9d58-aafd2a175d6c")

PRIMARY_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3-flash-preview"]
FALLBACK_MODELS = ["gemini-3.6-flash", "gemini-3.8-flash", "gemma-4-26b-a4b-it"]

GROUPS = [
    (
        "group_brand_content_canva",
        "Social Media Manager, Global Head of Content, Canva Head of Design",
        ["theme-soc-mgr", "theme-content-head", "theme-canva-head"],
    ),
    (
        "group_figma_google_creative",
        "Figma Head of Design Systems, Google UX Architect, Creative Director",
        ["theme-figma-head", "theme-google-ux", "theme-creative-dir"],
    ),
]

FOUNDER_BRIEF = """
## Founder's 6 Mandates for the OTT-Benchmarked Redesign
1. **Eliminate Duplicate Continue Watching + Remove From Profile:**
   - Currently the landing page shows TWO Continue Watching blocks right on top of each other (Hero right card "Up Next · Continue" AND a 4-card "Continue Watching" row right below it).
   - Profile (`/account`) ALSO has a huge mostly-empty "Continue watching" card on the left, and the landing page links to "Full watch history ->".
   - MANDATE: Continue Watching lives ONLY on the landing page as ONE clean horizontal left-right scrollable carousel (with `<` `>` arrows on desktop + swipe on mobile, 16:9 YouTube thumbnails + progress bar overlay, just like Netflix / Prime Video / JioHotstar). Remove Continue Watching from Profile and remove the "Full watch history ->" separate page link.
2. **Spotlight Targeted Revision (Core Signature Feature):**
   - Currently buried inside `/account` below the chapter progress list and invisible until after a test!
   - MANDATE: Make Targeted Revision a first-class, prominent spotlight on the landing page (and accessible in 1 click). When a student has weak topics from tests, show exact timestamp-jump revision cards; when they have 0 attempts yet, show an inviting 1-click "Pinpoint weak spots in 5 mins -> jump straight to exact video timestamps" interactive spotlight card with quick chapter diagnostic launchers!
3. **Calm, Uncluttered OTT Landing Page (Stop Dumping Text Lists on Home):**
   - Currently Home stacks Hero + Continue Watching + Subject bar + Class switch + Format tabs + Chapter strip + Full expanded Chapter header + 3 action buttons + 11 vertical text lesson rows. It looks busy and tiring!
   - MANDATE: Study the attached Netflix, Prime Video, and Disney+ Hotstar screenshots. Adopt OTT visual discipline:
     * Clean, spacious Hero Billboard (single primary CTA + brand promise + visual richness, NO duplicate resume box).
     * Horizontal left-right scrollable visual rails (16:9 thumbnails with clean hover lift & `<` `>` arrows):
       1. Continue Watching (only when watchHistory > 0, horizontal carousel)
       2. Targeted Revision Spotlight (high-impact visual banner/cards)
       3. Browse Chapters by Subject (`Maths`, `Science`, `SST`, `English` single-line pill filter + Class 9/10 toggle -> clean horizontal visual chapter poster cards that open Chapter Hub or start playing in 1 click, NOT a wall of 15 text rows on Home!)
       4. One-Shot Express Revisions (horizontal 16:9 thumbnail rail)
       5. Calm Parent Trust strip at the bottom.
4. **Highlight 'For Parents' Clearly:**
   - Currently "For parents" is a tiny muted ghost link hidden in the top nav bar.
   - MANDATE: Make "For Parents" visually highlighted in the top bar (e.g., soft tinted badge/pill with shield icon) AND add a calm, high-trust Parent callout strip on the landing page.
5. **Full Container Width for `/about` and `/parents`:**
   - Currently `ParentsPage.tsx` uses `maxWidth: 960` and `TrustPage.tsx` uses `maxWidth: 840`, looking cramped compared to the 1280px layout on the rest of the site. Match full container width (`var(--max-width)` / `1280px`) with balanced multi-column grids!
6. **Eye-Comfortable, Cohesive Color Scheme (Easy on the Eyes for Long Study Sessions):**
   - Current stark `#ffffff` cards + sharp electric blue `#2644cc` borders on warm beige-grey feel harsh and visually noisy.
   - MANDATE: Design an ultra-calm, eye-friendly color system inspired by top OTT & modern reading studios (e.g., soft low-glare **Daylight Linen/Mist** default + deep low-strain **Cinema Slate** dark mode + **Notebook Paper** mode, softer hairline borders, calm refined indigo/teal/emerald accents, generous breathing room, zero loud border-box clutter).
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
        imgs: list[tuple[str, str, str]],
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
                for lbl, mime, b64 in imgs:
                    parts.append({"text": f"[{lbl}]"})
                    parts.append({"inlineData": {"mimeType": mime, "data": b64}})
                parts.append({"text": f"{sys_text}\n\n{user_text}" if is_gemma else user_text})
                gen_cfg: dict[str, Any] = {"temperature": 0.35, "maxOutputTokens": 4800}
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


def load_img(path: Path, label: str) -> tuple[str, str, str] | None:
    if not path.exists():
        return None
    mime = "image/jpeg" if path.suffix.lower() in (".jpg", ".jpeg") else "image/png"
    return (label, mime, base64.b64encode(path.read_bytes()).decode("ascii"))


def main() -> int:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("ERROR: GEMINI_API_KEY missing", file=sys.stderr)
        return 1

    # Load OTT reference screenshots + current Frame Sutra problem screenshots
    img_specs = [
        (OTT_DIR / "netflix_tudum_2025.jpg", "OTT Ref 1: Official Netflix 2025 Homepage"),
        (OTT_DIR / "prime_video_official.png", "OTT Ref 2: Official Amazon Prime Video Homepage"),
        (OTT_DIR / "ott_platform_ref2.png", "OTT Ref 3: Disney+ Hotstar Continue Watching & Categories"),
        (OTT_DIR / "ott_dark_rails_ref.png", "OTT Ref 4: Desktop OTT Hero + Continue Watching Rail"),
        (UPLOAD_DIR / "image.png", "Current Frame Sutra Problem 1: Continue Watching Rail"),
        (UPLOAD_DIR / "image_2.png", "Current Frame Sutra Problem 2: Duplicate Hero Resume Card"),
        (UPLOAD_DIR / "image_3.png", "Current Frame Sutra Problem 3: Profile Continue Watching Empty Card"),
        (UPLOAD_DIR / "image_4.png", "Current Frame Sutra Problem 4: Busy Landing Page Stack"),
    ]
    imgs = [x for p, lbl in img_specs if (x := load_img(p, lbl)) is not None]
    print(f"Loaded {len(imgs)} images ({sum(1 for x in imgs if 'OTT Ref' in x[0])} OTT refs + {sum(1 for x in imgs if 'Current' in x[0])} current Frame Sutra)", flush=True)

    pros = {p["id"]: p for p in json.loads((ASSETS_DIR / "theme_personas.json").read_text())["personas"]}
    pool = Pool(api_key)

    iterations_data: list[dict[str, Any]] = []
    prev_synthesis = ""

    iter_goals = [
        (
            1,
            "Iteration 1 — OTT Visual Benchmark & Redesign Blueprint",
            "Compare the 4 OTT screenshots (Netflix, Prime Video, Hotstar, Desktop OTT) against Frame Sutra's 4 problem screenshots. "
            "Diagnose why OTT keeps viewers calm and engaged, and propose a concrete v1 OTT-Study architecture + eye-comfortable color palette covering all 6 founder mandates.",
        ),
        (
            2,
            "Iteration 2 — Ruthless Critique & Stress-Test of Iteration 1 Blueprint",
            "Challenge Iteration 1's proposal on: (a) eye comfort during 60-minute Indian Class 9-10 study sessions (compare Daylight vs Dark Slate default, border softness, elevation, contrast ratios), "
            "(b) 1-click path to Play + 1-click path to Targeted Revision, (c) left-right scroll affordances on desktop & mobile, (d) 4-subject scalability, and (e) 'For Parents' prominence & full-width About/Parents.",
        ),
        (
            3,
            "Iteration 3 — Final Locked Production Spec & Exact Design Tokens",
            "Lock the final production blueprint based on Iteration 2's refinements. Provide exact CSS token hex values (Daylight light mode & Cinema Slate dark mode, WCAG AA verified), "
            "exact section order for HomePage, exact Targeted Revision spotlight structure, exact Header 'For Parents' pill, and final ship approval scores (1-10).",
        ),
    ]

    for iter_num, iter_title, iter_instruction in iter_goals:
        print(f"\n=== {iter_title} ===", flush=True)
        group_outputs: list[dict[str, Any]] = []
        # Include images in Iter 1 and Iter 3 (Iter 2 is text-deep critique referencing Iter 1 + OTT mental model to save quota & speed up)
        iter_imgs = imgs if iter_num in (1, 3) else imgs[:4]

        for gid, gtitle, pids in GROUPS:
            personas_block = "\n".join(
                f"- {pros[pid]['name']} ({pros[pid]['role']}): {pros[pid]['org_lens']} | Focus: {'; '.join(pros[pid]['focus'][:2])}"
                for pid in pids
            )
            sys_prompt = (
                f"You are an elite 3-person design & product leadership panel running {iter_title} for Frame Sutra. "
                "Return ONLY valid JSON with keys: "
                '{"iteration": number, "panel_verdict": "2-3 sentences", '
                '"ott_patterns_to_adopt": ["..."], '
                '"layout_decisions": {"hero": "...", "continue_watching_carousel": "...", "targeted_revision_spotlight": "...", "subject_chapter_rails": "...", "for_parents_highlight": "...", "full_width_about_parents": "..."}, '
                '"color_system": {"recommended_default_mode": "light|dark", "eye_comfort_rationale": "...", "light_tokens": {"bg_canvas": "#...", "bg_card": "#...", "bg_subtle": "#...", "ink_primary": "#...", "ink_muted": "#...", "border_hairline": "#...", "accent_primary": "#...", "accent_soft": "#...", "track_emerald": "#...", "express_amber": "#..."}, "dark_tokens": {"bg_canvas": "#...", "bg_card": "#...", "bg_subtle": "#...", "ink_primary": "#...", "ink_muted": "#...", "border_hairline": "#...", "accent_primary": "#...", "accent_soft": "#...", "track_emerald": "#...", "express_amber": "#..."}}, '
                '"persona_notes": [{"name": "...", "role": "...", "sharpest_critique": "...", "approval_score_10": number}]}'
            )
            user_prompt = (
                f"Panel:\n{personas_block}\n\n"
                f"{FOUNDER_BRIEF}\n\n"
                f"Current Iteration Goal:\n{iter_instruction}\n"
            )
            if prev_synthesis:
                user_prompt += f"\nPrevious Iteration Synthesis to Build On / Critique:\n{prev_synthesis}\n"

            data, model = pool.call(sys_prompt, user_prompt, iter_imgs, f"iter{iter_num}_{gid}", want_json=True)
            print(f"  [ok] iter{iter_num}_{gid} via {model}", flush=True)
            group_outputs.append({"group": gid, "title": gtitle, "model": model, "response": data})

        # Synthesize this iteration
        synth_sys = (
            f"You are the Principal Design Architect synthesizing {iter_title} from both 3-person leadership panels. "
            "Produce a concise, actionable Markdown synthesis (max 550 words) capturing: consensus decisions, exact layout changes, "
            "exact color hex tokens (light + dark), any disagreements resolved, and what the next iteration (or final implementation) must lock."
        )
        synth_user = (
            f"Iteration {iter_num} Panel Outputs:\n{json.dumps(group_outputs, indent=2)[:16000]}"
        )
        synth_md, smodel = pool.call(synth_sys, synth_user, [], f"iter{iter_num}_synthesis", want_json=False)
        print(f"  [ok] iter{iter_num}_synthesis via {smodel}", flush=True)

        iterations_data.append(
            {
                "iteration": iter_num,
                "title": iter_title,
                "groups": group_outputs,
                "synthesis": synth_md,
                "synthesis_model": smodel,
            }
        )
        prev_synthesis = synth_md

    # Save JSON + Markdown Report
    out_json = ASSETS_DIR / "ott_6pros_3iterations.json"
    out_json.write_text(
        json.dumps({"iterations": iterations_data, "audit": pool.audit}, indent=2),
        encoding="utf-8",
    )

    md_lines = [
        "# Frame Sutra — 3-Iteration OTT-Benchmarked 6-Pro Redesign Report",
        "",
        "> Benchmarked directly against saved **Netflix 2025**, **Amazon Prime Video**, **Disney+ Hotstar**, and **Desktop OTT** reference screenshots (`docs/review-assets/ott-references/`), using strictly free-tier Gemini models with `thinkingLevel: \"high\"`.",
        "",
    ]
    for it in iterations_data:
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

    out_md = REPO_ROOT / "docs" / "OTT_6PROS_3ITERATIONS_REPORT.md"
    out_md.write_text("\n".join(md_lines), encoding="utf-8")
    print(f"\nSaved:\n  - {out_json}\n  - {out_md}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
