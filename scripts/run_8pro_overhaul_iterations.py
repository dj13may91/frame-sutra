#!/usr/bin/env python3
"""3-Iteration Ruthless 8-Pro EdTech UX, Navigation, Slow-4G & Theme Overhaul Pipeline.

Uses the new 8-persona Consumer EdTech, Indian K-12 Growth, Slow-4G NBU Performance,
Apple/Linear Visual Design, and Stripe/Vercel Color Systems panel (`edtech_redesign_personas.json`)
across 3 converging iterations on strictly free-tier Gemini models (`thinkingLevel='high'`).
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
FOUNDER_PHOTO = Path("/home/antigravity/upload/e99cf7ec-001b-431e-a19a-739473e1eeb1/photo-20270101-002736-9ub5sy.jpg")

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

FOUNDER_DIAGNOSIS = """
## Founder's Brutally Honest Diagnosis (ALL 5 MUST BE SOLVED COMPLETELY)
1. **Wasted Bottom Half on Every Chapter Page (see attached founder photo of `/chapter/linear-polynomials-and-relationships`):**
   - Almost 50% of the screen at the bottom is completely empty!
   - The horizontal SubwaySpine crams 7 lessons into narrow squished columns with tiny wrapped text while leaving huge dead space below.
   - FIX NEEDED: Make the Chapter Hub page feel complete, effortless, and rich — immediately show a clean, scannable vertical **Lesson Syllabus List** (with lesson number, title, duration, timestamp count, 1-click `Play` button, plus the `Express One-Shot` revision card AND quick chapter study kit / mind map / test cards) so zero screen space is wasted and students immediately see what they'll learn!
2. **Homepage Top-Right Single Video is Weird + Thumbnail Bloat Breaks Slow 4G Networks:**
   - Having 1 floating video on the top-right of the Hero, THEN Continue Watching thumbnails, THEN Chapter thumbnails, THEN 10+ One-Shot YouTube thumbnails = ~18 external YouTube images loading on Home!
   - On Indian slow 4G / Jio networks, this looks broken/unloaded, AND the loud yellow/red/purple YouTube thumbnails clash horribly with the website's UI!
   - FIX NEEDED: Remove the weird floating Hero video AND replace heavy external YouTube thumbnail walls on Home (especially Chapters & One-Shot Revisions) with **instant-loading, ultra-crisp typographic/vector cards** (0ms load, clean chapter badge, title, lesson count, duration, 1-click Play/Open)! Keep Continue Watching compact, fast, and thumbnail-free (or crisp progress bar cards) so Home loads instantaneously even on 3G/slow 4G!
3. **`For Parents` Looks Selected Because of Green Pill/Tick:**
   - Look at the attached photo: the user is on `Chapters`, yet `For Parents` has a green badge + green shield/tick icon, making it look like the active/selected tab!
   - FIX NEEDED: Never style an inactive nav item with the primary accent color! Make `For Parents` a clean, unmistakable neutral link/button (e.g., separated cleanly on the right side of the header or clean neutral tab) that ONLY highlights when `/parents` is actually active!
4. **First-Time Stranger Clarity ("Landing page looks like I should already know this website"):**
   - If a Class 9 student lands on Home from Google/YouTube knowing NOTHING about Frame Sutra, they must understand in **3 seconds**:
     * **What is Frame Sutra?** (Free Class 9–10 CBSE NCERT Visual Maths — 10-min Hinglish lessons, interactive Mind Maps, free PDFs, and Targeted Revision)
     * **How does it work / Where do I go?** (Clear, effortless 3-part guided flow: Hero with unmistakable "Start Chapter 1" + "Pick Your Chapter" + instant 3-step "How Frame Sutra works" clarity strip, followed by clean scannable Subject & Chapter cards, Targeted Revision, and One-Shot Revisions!)
5. **Not Satisfied With Current Themes or UI:**
   - Current muddy beige-linen + neon/forest green light theme and greenish-grey dark theme feel dated and awkward.
   - FIX NEEDED: Design genuinely world-class, modern, crisp, inviting **Light (Clean Studio)**, **Dark (True Midnight Obsidian)**, and **Warm Paper** themes inspired by **Linear, Stripe, Apple Education, and Khan Academy**:
     * **Clean Light (Default):** Pure crisp neutral canvas (`#F8FAFC` / `#FFFFFF`), deep ink (`#0F172A`), calm slate muted (`#475569`), ONE disciplined refined **Royal Indigo-Blue** primary accent (`#2563EB` or `#3B5BDB` — classic, timeless, calm, universally trusted in education!), soft neutral hairlines (`#E2E8F0`), zero muddy beige, zero neon green!
     * **True Dark (Midnight):** Pure neutral deep obsidian/zinc (`#09090B` canvas, `#141417` card, `#1F1F23` subtle), crisp white ink (`#F8FAFC`), clean cool grey muted (`#A1A1AA`), soft luminous sky-blue accent (`#3B82F6` / `#60A5FA`), zero greenish-grey mud!
     * **Strict Color Discipline:** Primary accent ONLY for primary CTAs and active states. Emerald ONLY for "completed ✓" checkmarks. Never clash 4 rainbow colors on one card!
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

    imgs = [
        x
        for p, lbl in [
            (FOUNDER_PHOTO, "Founder Photo: Chapter Hub Dark Mode (Wasted Bottom + Green For Parents Looking Selected)"),
            (SHOT_DIR / "01_home_desktop_verified.png", "Current Home Desktop (Floating Hero Video + 14+ Heavy YouTube Thumbnails + Beige/Green Theme)"),
            (SHOT_DIR / "01_home_mobile.png", "Current Home Mobile"),
        ]
        if (x := load_img(p, lbl)) is not None
    ]
    print(f"Loaded {len(imgs)} diagnostic screenshots", flush=True)

    pros = {p["id"]: p for p in json.loads((ASSETS_DIR / "edtech_redesign_personas.json").read_text())["personas"]}
    pool = Pool(api_key)

    iterations_out: list[dict[str, Any]] = []
    prev_synth = ""

    iter_goals = [
        (
            1,
            "Iteration 1 — Brutally Honest Teardown & Ground-Up Redesign Proposal",
            "Do NOT flatter the current UI. Tear down why a brand-new Class 9 student would feel confused or bounce, why the Chapter Hub wastes half the screen, why 15+ YouTube thumbnails ruin slow 4G + visual calm, why 'For Parents' looks selected, and why the current themes feel awkward. Propose a clean, fast, modern, zero-confusion redesign + new Light & Dark theme tokens.",
        ),
        (
            2,
            "Iteration 2 — Stress-Test for 3-Second Stranger Clarity, Slow 4G & Retention",
            "Challenge Iteration 1's proposal ruthlessly: (a) Does a complete stranger understand Frame Sutra in 3 seconds? (b) Does Home load in <1s on Indian Jio 4G with zero thumbnail wall? (c) Does Chapter Hub eliminate the empty bottom half completely with a crisp scannable lesson list + Mind Map/PDFs/Test? (d) Is 'For Parents' clearly separate and NEVER looks active when unselected? (e) Are the new Clean Light & True Midnight Dark themes genuinely modern and timeless?",
        ),
        (
            3,
            "Iteration 3 — Final Locked Blueprint, Exact Hex Tokens & Component Architecture",
            "Lock the final production-ready architecture and exact CSS hex tokens (Clean Light default + True Midnight Dark + Warm Paper). Specify exact HomePage section order (zero thumbnail bloat!), exact ChapterHubPage layout (zero wasted bottom space!), exact Header navigation (zero false-active For Parents!), and final sign-off scores.",
        ),
    ]

    for iter_num, iter_title, iter_goal in iter_goals:
        print(f"\n=== {iter_title} ===", flush=True)
        group_results: list[dict[str, Any]] = []
        iter_imgs = imgs if iter_num in (1, 3) else imgs[:2]

        for gid, gtitle, pids in GROUPS:
            pblock = "\n".join(
                f"- {pros[pid]['name']} ({pros[pid]['role']}): {pros[pid]['org_lens']}"
                for pid in pids
            )
            sys_prompt = (
                f"You are a ruthless 4-person Consumer EdTech & Visual Design leadership panel running {iter_title} for Frame Sutra. "
                "Return ONLY valid JSON: "
                '{"iteration": number, "blunt_diagnosis": "2-3 sentences", '
                '"homepage_architecture": {"hero_no_floating_video": "...", "how_it_works_3sec_clarity": "...", "continue_watching_fast": "...", "chapters_and_oneshots_zero_thumbnail_bloat": "...", "targeted_revision_section": "..."}, '
                '"chapter_hub_fix": {"eliminate_empty_bottom": "...", "lesson_list_design": "...", "quick_tools_strip": "..."}, '
                '"header_for_parents_fix": "...", '
                '"theme_tokens": {"light_clean": {"bg_canvas": "#...", "bg_card": "#...", "bg_subtle": "#...", "ink_primary": "#...", "ink_muted": "#...", "border_hairline": "#...", "accent_primary": "#...", "accent_soft": "#...", "track_emerald": "#..."}, "dark_midnight": {"bg_canvas": "#...", "bg_card": "#...", "bg_subtle": "#...", "ink_primary": "#...", "ink_muted": "#...", "border_hairline": "#...", "accent_primary": "#...", "accent_soft": "#...", "track_emerald": "#..."}}, '
                '"confidence_score_10": number}'
            )
            user_prompt = f"Panel:\n{pblock}\n\n{FOUNDER_DIAGNOSIS}\n\nGoal:\n{iter_goal}\n"
            if prev_synth:
                user_prompt += f"\nPrevious Iteration Synthesis:\n{prev_synth}\n"

            data, model = pool.call(sys_prompt, user_prompt, iter_imgs, f"iter{iter_num}_{gid}", want_json=True)
            print(f"  [ok] iter{iter_num}_{gid} via {model}", flush=True)
            group_results.append({"group": gid, "title": gtitle, "model": model, "response": data})

        synth_sys = (
            f"Synthesize {iter_title} from all 8 EdTech & Visual Design leaders in crisp Markdown (max 500 words). "
            "Include exact consensus layout for Home (zero thumbnail wall, zero floating hero video, 3-second stranger clarity), "
            "Chapter Hub (zero wasted bottom space), Header 'For Parents' fix, and exact Light/Dark hex token table."
        )
        synth_md, smodel = pool.call(
            synth_sys,
            f"Iteration {iter_num} Outputs:\n{json.dumps(group_results, indent=2)[:15000]}",
            [],
            f"iter{iter_num}_synthesis",
            want_json=False,
        )
        print(f"  [ok] iter{iter_num}_synthesis via {smodel}", flush=True)
        iterations_out.append(
            {
                "iteration": iter_num,
                "title": iter_title,
                "groups": group_results,
                "synthesis": synth_md,
                "synthesis_model": smodel,
            }
        )
        prev_synth = synth_md

    out_json = ASSETS_DIR / "edtech_8pros_3iterations.json"
    out_json.write_text(json.dumps({"iterations": iterations_out, "audit": pool.audit}, indent=2), encoding="utf-8")

    md_lines = [
        "# Frame Sutra — 3-Iteration 8-Pro Consumer EdTech UI, Navigation & Theme Overhaul",
        "",
        "> Conducted with the new 8-persona panel (Khan/Duolingo VP Product, Apple/Linear Visual Designer, PW/Doubtnut India Growth Lead, Google NBU 4G Architect, Coursera/Brilliant IA Director, Stripe/Vercel Color Lead, NN/g Researcher, Spotify/YT Teen UX) using strictly free-tier Gemini models (`thinkingLevel: \"high\"`).",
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

    out_md = REPO_ROOT / "docs" / "EDTECH_8PROS_OVERHAUL_REPORT.md"
    out_md.write_text("\n".join(md_lines), encoding="utf-8")
    print(f"\nSaved:\n  - {out_json}\n  - {out_md}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
