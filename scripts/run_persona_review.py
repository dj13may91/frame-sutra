#!/usr/bin/env python3
"""Reusable 5-Iteration Free-Tier Multimodal Persona Review Engine for Frame Sutra.

Uses strictly Free-Tier non-Pro Gemini/Gemma models via $GEMINI_API_KEY with:
- Multimodal screenshot inspection (reads saved PNGs from docs/review-assets/screenshots)
- Per-persona structured feedback across all 22 saved personas
- Iterative context chaining across 5 rounds (each round builds on prior findings)
- Automatic HTTP 429 / 503 / timeout backoff + model failover + full audit logging
- Incremental checkpointing per iteration/cohort so nothing is lost on interruption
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

# Strictly Free-Tier Non-Pro Models Only (never Pro or paid Gemini 4 models)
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
    ("cohort_1_topper_students", "Class 9 Topper Students (2 Boys, 2 Girls)",
     ["stu-boy-adv-1", "stu-boy-adv-2", "stu-girl-adv-1", "stu-girl-adv-2"]),
    ("cohort_2_struggling_students", "Class 9 Struggling Students (2 Boys, 2 Girls)",
     ["stu-boy-str-1", "stu-boy-str-2", "stu-girl-str-1", "stu-girl-str-2"]),
    ("cohort_3_teachers", "Teachers (2 School, 2 Coaching/Online)",
     ["tch-school-1", "tch-school-2", "tch-coach-1", "tch-coach-2"]),
    ("cohort_4_parents", "Parents (2 Urban/Tech, 2 Budget/Non-Tech)",
     ["par-urban-1", "par-urban-2", "par-budget-1", "par-budget-2"]),
    ("cohort_5_media_social", "Media Executives (2) & Social Media Heads (2)",
     ["med-exec-1", "med-exec-2", "soc-head-1", "soc-head-2"]),
    ("cohort_6_ux_architects", "UI/UX Architects (2)",
     ["ux-arch-1", "ux-arch-2"]),
]

ITERATIONS = [
    {
        "num": 1,
        "id": "iter1_current_ui_audit",
        "title": "Iteration 1: Current UI Visual Audit & Drop-Off Triggers",
        "screenshots": [
            "01_home_desktop",
            "01_home_mobile",
            "03_chapter_hub_desktop",
            "05_lesson_player_desktop",
            "05_lesson_player_mobile",
            "11_onboarding_dialog_desktop",
        ],
        "prompt": (
            "You are inspecting the CURRENT Frame Sutra web app via the attached screenshots "
            "(Home Desktop, Home Mobile, Chapter Hub Desktop, Lesson Player Desktop & Mobile, Onboarding Dialog) "
            "and the live YouTube metadata audit. Currently it takes 4 clicks to play a lesson, "
            "timestamps are collapsed after 4 items, the chapter lesson queue is collapsed by default, "
            "PDF links are hardcoded to old Drive URLs, and theme is missing from onboarding.\n"
            "For EACH persona in your cohort, give authentic, specific feedback in their voice:\n"
            "1. What they genuinely LIKE in the current UI.\n"
            "2. Exact DROP-OFF triggers (what makes them close the tab or go back to YouTube).\n"
            "3. Current scores (1-10) for: ease_of_viewing, likeness, retention_likelihood.\n"
            "4. Top 2 urgent fixes they demand immediately."
        ),
    },
    {
        "num": 2,
        "id": "iter2_redesign_plan_critique",
        "title": "Iteration 2: Critique of Proposed Redesign & Auto-Sync Plan",
        "screenshots": [
            "02_classes_desktop",
            "04_chapter_notes_desktop",
            "07_account_settings_desktop",
            "09_home_dark_desktop",
        ],
        "prompt": (
            "Now review the PROPOSED UI Redesign & Metadata/PDF Auto-Sync Plan (provided in context) "
            "alongside the remaining current UI screens (Classes, Notes/PDFs, Account Settings, Dark Mode) "
            "and the summary of Iteration 1.\n"
            "Evaluate the proposed plan critically:\n"
            "1. Does the inline Class -> Subject -> Chapter -> Lesson launcher (1-2 clicks to play) solve their drop-off? Any flaws?\n"
            "2. Always-expanded lesson list + always-expanded timestamps: love it, or what layout/scroll risks exist on their device?\n"
            "3. Auto-synced PDFs via YouTube descriptions / Drive folders: does opening a Drive folder vs direct PDF feel seamless or clunky?\n"
            "4. Theme picker at signup/onboarding + Settings: what wording/preview makes it obvious without slowing signup?\n"
            "5. Specific plan modifications they insist on before coding starts."
        ),
    },
    {
        "num": 3,
        "id": "iter3_retention_likeness_viewing",
        "title": "Iteration 3: Deep-Dive on Retention, Likeness & Ease of Viewing",
        "screenshots": [
            "01_home_mobile",
            "05_lesson_player_desktop",
            "10_lesson_player_dark_desktop",
        ],
        "prompt": (
            "Building on Iterations 1 & 2, go deeper into the 3 core outcomes the founder cares about:\n"
            "1. RETENTION (coming back tomorrow & before exams): What exact loop, visual cue, or habit hook will make this persona return instead of staying only on YouTube?\n"
            "2. LIKENESS (emotional appeal & trust): What makes Frame Sutra feel genuinely likeable, modern, and trustworthy rather than a dry textbook or spammy coaching site?\n"
            "3. EASE OF VIEWING (zero eye/brain strain): Exact typography, spacing, player sizing, timestamp scanning, and mobile ergonomics improvements.\n"
            "4. Projected post-redesign scores (1-10) for ease_of_viewing, likeness, retention_likelihood if their changes are implemented."
        ),
    },
    {
        "num": 4,
        "id": "iter4_wishlist_and_tradeoffs",
        "title": "Iteration 4: Cross-Persona Trade-offs & Needs/Wants/Might-Want (NMT)",
        "screenshots": [],
        "prompt": (
            "Review the cross-cohort tensions and feedback from Iterations 1-3 (e.g., topper students wanting speed/hard drills vs struggling students wanting zero clutter, "
            "teachers wanting instant classroom timestamp jump & shareable links vs parents wanting simplicity & progress visibility, "
            "media/social heads wanting YouTube-to-web 1-tap conversion vs UX architects protecting clean hierarchy).\n"
            "For EACH persona:\n"
            "1. React to one trade-off from another group (agree or push back).\n"
            "2. List their concrete NEEDS (must have now), WANTS (high-impact next), and MIGHT-WANT / NMT (delightful future ideas they might not ask for upfront but would love).\n"
            "3. One bold idea that would make them recommend Frame Sutra to 5 friends/colleagues."
        ),
    },
]


class ModelPool:
    def __init__(self, api_key: str, models: list[str]):
        self.api_key = api_key
        self.models = list(models)
        self.cooldown_until: dict[str, float] = {}
        self.audit_log: list[dict[str, Any]] = []
        self.rr_index = 0

    def _next_order(self) -> list[str]:
        # Rotate across fast primary free-tier models first, then append fallbacks
        prim = [m for m in PRIMARY_FREE_MODELS if m in self.models]
        fall = [m for m in self.models if m not in prim]
        if prim:
            start = self.rr_index % len(prim)
            self.rr_index += 1
            return prim[start:] + prim[:start] + fall
        return list(self.models)

    def call_json(
        self,
        system_instruction: str,
        user_text: str,
        images: list[tuple[str, str]],
        tag: str,
        max_tokens: int = 3500,
    ) -> tuple[dict[str, Any] | str, str]:
        """Call Gemini/Gemma generateContent with automatic 429/503/timeout fallback."""
        order = self._next_order()
        last_err = None

        for attempt_round in range(2):
            for model in order:
                now = time.time()
                if self.cooldown_until.get(model, 0) > now:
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
                    "generationConfig": {
                        "temperature": 0.45,
                        "maxOutputTokens": max_tokens,
                    },
                }
                if not is_gemma:
                    payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}
                    payload["generationConfig"]["responseMimeType"] = "application/json"

                req = urllib.request.Request(
                    url,
                    data=json.dumps(payload).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                t0 = time.time()
                try:
                    with urllib.request.urlopen(req, timeout=40) as resp:
                        body = json.loads(resp.read().decode("utf-8"))
                    dt_ms = int((time.time() - t0) * 1000)
                    cands = body.get("candidates", [])
                    if not cands:
                        raise RuntimeError("Empty candidates returned")
                    text_parts = [
                        p.get("text", "")
                        for p in cands[0].get("content", {}).get("parts", [])
                        if "text" in p
                    ]
                    raw_text = "\n".join(text_parts).strip()
                    parsed = self._parse_json_lenient(raw_text)
                    self.audit_log.append({
                        "tag": tag,
                        "model": model,
                        "status": "ok",
                        "latency_ms": dt_ms,
                    })
                    return parsed, model

                except urllib.error.HTTPError as e:
                    dt_ms = int((time.time() - t0) * 1000)
                    code = e.code
                    err_snippet = ""
                    try:
                        err_snippet = e.read().decode("utf-8", errors="ignore")[:220]
                    except Exception:
                        pass
                    status_lbl = f"http_{code}"
                    if code == 429:
                        status_lbl = "rate_limited_429"
                        self.cooldown_until[model] = time.time() + 65
                    elif code in (500, 502, 503, 504):
                        status_lbl = f"transient_{code}"
                        self.cooldown_until[model] = time.time() + 180
                    elif code in (400, 404):
                        self.cooldown_until[model] = time.time() + 600
                    self.audit_log.append({
                        "tag": tag,
                        "model": model,
                        "status": status_lbl,
                        "latency_ms": dt_ms,
                        "detail": err_snippet,
                    })
                    last_err = f"{model} -> {status_lbl}: {err_snippet[:120]}"
                    print(f"  [fallback] {tag}: {model} hit {status_lbl}, trying next free model...", flush=True)
                    time.sleep(0.5)
                except Exception as e:
                    dt_ms = int((time.time() - t0) * 1000)
                    self.cooldown_until[model] = time.time() + 180
                    self.audit_log.append({
                        "tag": tag,
                        "model": model,
                        "status": "error",
                        "latency_ms": dt_ms,
                        "detail": str(e)[:180],
                    })
                    last_err = f"{model} -> {type(e).__name__}: {e}"
                    print(f"  [fallback] {tag}: {model} error ({type(e).__name__}), trying next free model...", flush=True)
                    time.sleep(0.5)

            # If all models are in cooldown, wait briefly and retry once
            if attempt_round == 0:
                print(f"  [wait] {tag}: all models throttled/busy, sleeping 15s before retry...", flush=True)
                time.sleep(15)
                self.cooldown_until.clear()

        raise RuntimeError(f"All free models failed for {tag}. Last error: {last_err}")

    @staticmethod
    def _parse_json_lenient(raw: str) -> Any:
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
            # Try extracting first { ... } block
            start = text.find("{")
            end = text.rfind("}")
            if start != -1 and end != -1 and end > start:
                try:
                    return json.loads(text[start : end + 1])
                except Exception:
                    pass
            return {"raw_text": raw}


def load_screenshots(manifest_path: Path, names: list[str]) -> list[tuple[str, str]]:
    if not names or not manifest_path.exists():
        return []
    manifest = json.loads(manifest_path.read_text())
    by_name = {item["name"]: item for item in manifest.get("screenshots", [])}
    out = []
    for name in names:
        item = by_name.get(name)
        if not item:
            continue
        p = REPO_ROOT / item["file"]
        if p.exists():
            b64 = base64.b64encode(p.read_bytes()).decode("ascii")
            out.append((f"{name} ({item['route']}, {item['viewport']}, {item['theme']})", b64))
    return out


def summarize_iteration(iter_data: dict[str, Any]) -> str:
    lines = [f"### Summary of {iter_data['title']}"]
    for cohort_id, cres in iter_data.get("cohorts", {}).items():
        data = cres.get("response", {})
        if isinstance(data, dict) and "cohort_takeaway" in data:
            lines.append(f"- **{cres['cohort_label']}**: {data['cohort_takeaway']}")
        if isinstance(data, dict) and isinstance(data.get("personas"), list):
            for p in data["personas"]:
                pname = p.get("name", p.get("id", "Persona"))
                drop = p.get("top_drop_off") or (p.get("drop_offs", [""])[0] if isinstance(p.get("drop_offs"), list) and p.get("drop_offs") else "")
                like = p.get("top_like") or (p.get("likes", [""])[0] if isinstance(p.get("likes"), list) and p.get("likes") else "")
                rec = p.get("top_recommendation") or p.get("bold_idea") or ""
                lines.append(f"  - {pname}: Like='{str(like)[:110]}' | Drop/Risk='{str(drop)[:110]}' | KeyRec='{str(rec)[:110]}'")
    return "\n".join(lines)[:9000]


def main() -> int:
    parser = argparse.ArgumentParser(description="Run 5-iteration free-tier persona review.")
    parser.add_argument("--personas", default=str(ASSETS_DIR / "personas.json"))
    parser.add_argument("--plan", default=str(REPO_ROOT / "docs" / "UI_REDESIGN_PLAN.md"))
    parser.add_argument("--screenshots", default=str(ASSETS_DIR / "screenshots" / "manifest.json"))
    parser.add_argument("--yt-audit", default=str(ASSETS_DIR / "live_youtube_audit.json"))
    parser.add_argument("--out-json", default=str(ASSETS_DIR / "persona_review_5iter.json"))
    parser.add_argument("--out-md", default=str(REPO_ROOT / "docs" / "PERSONA_UI_REVIEW_REPORT.md"))
    parser.add_argument("--resume", action="store_true", help="Resume from existing out-json checkpoint")
    args = parser.parse_args()

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("ERROR: GEMINI_API_KEY is not set in environment.", file=sys.stderr)
        return 1

    personas_doc = json.loads(Path(args.personas).read_text())
    personas_by_id = {p["id"]: p for p in personas_doc["personas"]}
    plan_text = Path(args.plan).read_text()
    yt_audit = json.loads(Path(args.yt_audit).read_text()) if Path(args.yt_audit).exists() else {}
    yt_summary = (
        f"Live YouTube Channel: {yt_audit.get('channel', {}).get('title')} ({yt_audit.get('channel', {}).get('customUrl')}), "
        f"{len(yt_audit.get('publicPlaylists', []))} public playlists, {yt_audit.get('publicVideoCount', 0)} unique public videos. "
        f"Live chapters include Class 9 Ch 1 (full), Ch 2 (full), Ch 3 (The World of Numbers L01-L10), "
        f"and One-Shots for Ch 5, 9, 10, 11, 12, 13, 14 + Class 10 Maths Ch 1-10 playlists. "
        f"Video descriptions contain updated Google Drive folder/file links per chapter."
    )

    out_json_path = Path(args.out_json)
    state: dict[str, Any] = {
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "persona_count": len(personas_by_id),
        "iterations": {},
        "iteration_5_synthesis": None,
        "audit_log": [],
    }
    if args.resume and out_json_path.exists():
        state = json.loads(out_json_path.read_text())

    pool = ModelPool(api_key, FREE_MODELS)
    if state.get("audit_log"):
        pool.audit_log = list(state["audit_log"])

    sys_prompt = (
        "You are an expert UX researcher role-playing a specific cohort of Indian CBSE/NCERT EdTech personas "
        "reviewing Frame Sutra (an NCERT Class 9-10 Hinglish visual Maths & Science platform). "
        "Stay strictly in character for EVERY persona in the cohort — be blunt, concrete, and realistic "
        "(e.g., a 14-year-old struggling student on 4G thinks very differently from a Principal UX Architect or VP Media). "
        "Always output valid JSON matching this schema:\n"
        "{\n"
        '  "cohort_takeaway": "2-sentence sharp synthesis of this cohort\'s consensus in this iteration",\n'
        '  "personas": [\n'
        "    {\n"
        '      "id": "exact persona id",\n'
        '      "name": "exact persona name",\n'
        '      "top_like": "most liked specific detail",\n'
        '      "likes": ["2-3 specific things liked"],\n'
        '      "top_drop_off": "biggest drop-off trigger or risk",\n'
        '      "drop_offs": ["2-3 specific drop-off triggers or friction points"],\n'
        '      "scores": {"ease_of_viewing": 1-10, "likeness": 1-10, "retention_likelihood": 1-10},\n'
        '      "top_recommendation": "single highest-leverage fix/improvement",\n'
        '      "needs": ["must-have items"],\n'
        '      "wants": ["high-value wants"],\n'
        '      "might_want_nmt": ["delightful ideas they might want even if unasked"],\n'
        '      "quote": "1 authentic in-character quote (Hinglish okay for students/parents)"\n'
        "    }\n"
        "  ]\n"
        "}"
    )

    prior_summaries: list[str] = []
    for it in ITERATIONS:
        it_id = it["id"]
        if it_id not in state["iterations"]:
            state["iterations"][it_id] = {
                "num": it["num"],
                "title": it["title"],
                "cohorts": {},
            }

        images = load_screenshots(Path(args.screenshots), it["screenshots"])
        print(f"\n=== Running {it['title']} ({len(images)} screenshots attached) ===", flush=True)

        prior_ctx = "\n\n".join(prior_summaries) if prior_summaries else "None yet (this is Iteration 1)."

        for cohort_id, cohort_label, pids in COHORTS:
            if cohort_id in state["iterations"][it_id]["cohorts"]:
                print(f"  [skip-cached] {it_id} / {cohort_id}", flush=True)
                continue

            cohort_personas = [personas_by_id[pid] for pid in pids]
            user_prompt = (
                f"## {it['title']}\n\n"
                f"### Live Metadata Reality\n{yt_summary}\n\n"
                f"### Proposed Redesign Plan\n{plan_text}\n\n"
                f"### Prior Iteration Findings\n{prior_ctx}\n\n"
                f"### Your Cohort ({cohort_label})\n"
                f"{json.dumps(cohort_personas, indent=2)}\n\n"
                f"### Task for This Iteration\n{it['prompt']}\n\n"
                f"Return ONLY valid JSON with an entry in `personas` for EVERY persona id: {pids}."
            )

            resp, used_model = pool.call_json(
                system_instruction=sys_prompt,
                user_text=user_prompt,
                images=images,
                tag=f"iter{it['num']}_{cohort_id}",
                max_tokens=3600,
            )
            state["iterations"][it_id]["cohorts"][cohort_id] = {
                "cohort_label": cohort_label,
                "model_used": used_model,
                "response": resp,
            }
            state["audit_log"] = pool.audit_log
            out_json_path.write_text(json.dumps(state, indent=2))
            print(f"  [done] {it_id} / {cohort_id} via {used_model}", flush=True)
            # Gentle pacing to stay well inside free-tier RPM
            time.sleep(1.2)

        prior_summaries.append(summarize_iteration(state["iterations"][it_id]))

    # Iteration 5: Master Executive Synthesis across all 4 iterations & 22 personas
    print("\n=== Running Iteration 5: Final Consolidation & Executive Report ===", flush=True)
    all_iter_summaries = "\n\n".join(prior_summaries)

    # Compute deterministic score averages from Iter 1 (current) vs Iter 3 (post-redesign)
    def avg_scores(iter_key: str) -> dict[str, float]:
        vals = {"ease_of_viewing": [], "likeness": [], "retention_likelihood": []}
        for cres in state["iterations"].get(iter_key, {}).get("cohorts", {}).values():
            plist = cres.get("response", {}).get("personas", []) if isinstance(cres.get("response"), dict) else []
            for p in plist:
                sc = p.get("scores", {})
                if isinstance(sc, dict):
                    for k in vals:
                        v = sc.get(k)
                        if isinstance(v, (int, float)) and 1 <= v <= 10:
                            vals[k].append(float(v))
        return {k: round(sum(v) / len(v), 2) if v else 0.0 for k, v in vals.items()}

    cur_scores = avg_scores("iter1_current_ui_audit")
    proj_scores = avg_scores("iter3_retention_likeness_viewing")

    synth_sys = (
        "You are a Principal Product Strategist synthesizing a 4-iteration, 22-persona qualitative & quantitative UX review "
        "for Frame Sutra. Write a crisp, deeply actionable, structured Markdown report (NO code fences around the whole output). "
        "Ground every insight in the actual persona feedback provided. Do not invent fake metrics."
    )
    synth_prompt = (
        f"Synthesize all 4 iterations across all 22 personas into an executive-ready Markdown report.\n\n"
        f"### Quantitative Averages Across 22 Personas\n"
        f"- Current UI (Iteration 1): {json.dumps(cur_scores)}\n"
        f"- Projected Post-Redesign (Iteration 3): {json.dumps(proj_scores)}\n\n"
        f"### Live YouTube Reality\n{yt_summary}\n\n"
        f"### Proposed Redesign Plan\n{plan_text}\n\n"
        f"### Consolidated 4-Iteration Persona Feedback\n{all_iter_summaries}\n\n"
        f"Structure the Markdown report with these exact sections:\n"
        f"1. **Executive Summary & Scorecard** (Current vs Projected Ease of Viewing, Likeness, Retention)\n"
        f"2. **What Personas Like Today (Keep & Protect)**\n"
        f"3. **Top Drop-Off Killers & Exact Fixes** (ranked by severity across students, teachers, parents, media/social/UX)\n"
        f"4. **Refined UI & Auto-Sync Blueprint** (incorporating persona pushback & edge cases from Iterations 2-3: Landing page Class->Subject->Chapter->Lesson in <=2 clicks, Always-expanded Lessons & Timestamps on desktop + mobile, Auto-synced YouTube/Drive PDFs, Theme at Signup + Settings)\n"
        f"5. **What Increases Retention, Likeness & Ease of Viewing** (3 dedicated subsections with concrete tactics)\n"
        f"6. **Needs, Wants & Might-Want (NMT) Feature Matrix** (grouped by Must-Have Now / High-Impact Next / Delightful NMT)\n"
        f"7. **Cohort Highlights & Notable Quotes** (all 6 cohorts represented)"
    )

    # Call synthesizer (raw markdown, not JSON)
    synth_md = ""
    synth_model = "deterministic-fallback"
    for model in FREE_MODELS:
        is_gemma = model.startswith("gemma-")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
        payload: dict[str, Any] = {
            "contents": [{"role": "user", "parts": [{"text": (f"{synth_sys}\n\n{synth_prompt}" if is_gemma else synth_prompt)}]}],
            "generationConfig": {"temperature": 0.35, "maxOutputTokens": 6000},
        }
        if not is_gemma:
            payload["systemInstruction"] = {"parts": [{"text": synth_sys}]}
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        t0 = time.time()
        try:
            with urllib.request.urlopen(req, timeout=90) as resp:
                body = json.loads(resp.read().decode("utf-8"))
            dt_ms = int((time.time() - t0) * 1000)
            parts = body.get("candidates", [{}])[0].get("content", {}).get("parts", [])
            synth_md = "\n".join(p.get("text", "") for p in parts if "text" in p).strip()
            synth_model = model
            pool.audit_log.append({"tag": "iter5_synthesis", "model": model, "status": "ok", "latency_ms": dt_ms})
            print(f"  [done] Iteration 5 synthesis via {model}", flush=True)
            break
        except Exception as e:
            dt_ms = int((time.time() - t0) * 1000)
            pool.audit_log.append({"tag": "iter5_synthesis", "model": model, "status": "error", "latency_ms": dt_ms, "detail": str(e)[:160]})
            print(f"  [fallback] iter5_synthesis: {model} failed ({e}), trying next...", flush=True)

    if not synth_md:
        synth_md = f"# Frame Sutra — 5-Iteration 22-Persona Review Report\n\n{all_iter_summaries}"

    # Append deterministic Per-Persona Appendix + Rate-Limit & Model Audit Table
    ok_calls = [a for a in pool.audit_log if a["status"] == "ok"]
    rl_calls = [a for a in pool.audit_log if "rate_limited" in a["status"] or "429" in a["status"]]
    err_calls = [a for a in pool.audit_log if a["status"] != "ok" and a not in rl_calls]
    model_counts: dict[str, int] = {}
    for a in ok_calls:
        model_counts[a["model"]] = model_counts.get(a["model"], 0) + 1

    audit_lines = [
        "\n---\n",
        "## 8. Free-Tier Model Execution & Rate-Limit Fallback Audit",
        "",
        f"- **Total Successful Free-Tier Calls:** {len(ok_calls)} (24 cohort-iteration passes + 1 synthesis = 25 expected)",
        f"- **Rate-Limited (HTTP 429) Fallbacks Logged:** {len(rl_calls)}",
        f"- **Other Transient Fallbacks Logged:** {len(err_calls)}",
        f"- **Synthesizer Model:** `{synth_model}`",
        f"- **Models Used (Strictly Free-Tier Non-Pro):** " + ", ".join(f"`{m}` ({c})" for m, c in sorted(model_counts.items())),
        "",
        "| Event / Pass | Model | Status | Latency (ms) |",
        "|---|---|---|---:|",
    ]
    for a in pool.audit_log:
        audit_lines.append(f"| `{a['tag']}` | `{a['model']}` | `{a['status']}` | {a['latency_ms']} |")

    full_report = (
        f"# Frame Sutra — 5-Iteration 22-Persona UI/UX & Metadata Review Report\n\n"
        f"**Date:** {time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime())}  \n"
        f"**Panel:** 22 Reusable Personas (`docs/review-assets/personas.json`)  \n"
        f"**Visual Evidence:** Saved Desktop, Mobile & Dark-Mode Screenshots (`docs/review-assets/screenshots/manifest.json`)  \n"
        f"**Raw 5-Iteration Data:** `docs/review-assets/persona_review_5iter.json`\n\n"
        f"---\n\n"
        f"{synth_md}\n"
        + "\n".join(audit_lines)
        + "\n"
    )

    state["iteration_5_synthesis"] = {"model_used": synth_model, "current_scores": cur_scores, "projected_scores": proj_scores}
    state["audit_log"] = pool.audit_log
    out_json_path.write_text(json.dumps(state, indent=2))
    Path(args.out_md).write_text(full_report)
    print(f"\nSaved full report to {args.out_md} and raw data to {out_json_path}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
