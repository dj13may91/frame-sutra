#!/usr/bin/env python3
"""48-Persona Live Gap Review (40 existing + 8 new) -> 4 Pairwise 2-at-a-Time Rooms -> Final Review & Pivot Gate.

Evaluates live Frame Sutra v5 (`https://framesutra.cloud.run`, revision `frame-sutra-00034-tj6`)
with strictly Free-Tier Non-Pro Gemini models at `thinkingLevel: "high"`.
"""

import base64
import concurrent.futures
import json
import os
import sys
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[1]
ASSETS_DIR = REPO_ROOT / "docs" / "review-assets"
SHOT_DIR = ASSETS_DIR / "screenshots-v5"

PRIMARY_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.6-flash"]
FALLBACK_MODELS = ["gemini-3.8-flash", "gemini-3-flash-preview", "gemma-4-26b-a4b-it"]


class FreeModelPool:
    def __init__(self, api_key: str):
        self.api_key = api_key
        self.lock = threading.Lock()
        self.cooldown: dict[str, float] = {}
        self.audit: list[dict[str, Any]] = []
        self.rr = 0

    def _next_order(self) -> list[str]:
        with self.lock:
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
        max_tokens: int = 4500,
    ) -> tuple[Any, str]:
        for attempt_round in range(2):
            for model in self._next_order():
                with self.lock:
                    if self.cooldown.get(model, 0) > time.time():
                        continue
                is_gemma = model.startswith("gemma-")
                url = (
                    f"https://generativelanguage.googleapis.com/v1beta/models/"
                    f"{model}:generateContent?key={self.api_key}"
                )
                parts: list[dict[str, Any]] = []
                for lbl, b64 in imgs:
                    parts.append({"text": f"[{lbl}]"})
                    parts.append({"inlineData": {"mimeType": "image/png", "data": b64}})
                parts.append({"text": f"{sys_text}\n\n{user_text}" if is_gemma else user_text})

                gen_cfg: dict[str, Any] = {"temperature": 0.35, "maxOutputTokens": max_tokens}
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
                    with urllib.request.urlopen(req, timeout=90) as resp:
                        body = json.loads(resp.read().decode())
                    dt = int((time.time() - t0) * 1000)
                    cand_parts = body["candidates"][0]["content"]["parts"]
                    raw = "\n".join(p.get("text", "") for p in cand_parts if "text" in p).strip()
                    thoughts = body.get("usageMetadata", {}).get("thoughtsTokenCount", 0)
                    with self.lock:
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
                    with self.lock:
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
                    with self.lock:
                        self.cooldown[model] = time.time() + 180
                        self.audit.append(
                            {
                                "tag": tag,
                                "model": model,
                                "thinking": "high",
                                "thoughts_tok": 0,
                                "status": type(e).__name__,
                                "latency_ms": dt,
                            }
                        )
                    print(f"  [fallback] {tag}: {model} -> {type(e).__name__}", flush=True)
            if attempt_round == 0:
                time.sleep(8)
                with self.lock:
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


def load_cohorts() -> dict[str, dict[str, Any]]:
    stp = json.loads((ASSETS_DIR / "personas.json").read_text())["personas"]
    theme_pros = json.loads((ASSETS_DIR / "theme_personas.json").read_text())["personas"]
    edtech_pros = json.loads((ASSETS_DIR / "edtech_redesign_personas.json").read_text())["personas"]
    extra_4 = json.loads((ASSETS_DIR / "extra_4_personas.json").read_text())["personas"]
    new_8 = json.loads((ASSETS_DIR / "new_8_personas.json").read_text())["personas"]

    students = [m for m in stp if m["id"].startswith("stu-")]
    teachers = [m for m in stp if m["id"].startswith("tch-")]
    parents = [m for m in stp if m["id"].startswith("par-")]
    media_ux = [m for m in stp if not m["id"].startswith(("stu-", "tch-", "par-"))]

    cohorts_list = [
        {
            "id": "students_8",
            "title": "8 Class 9 Students (Toppers & Struggling)",
            "count": len(students),
            "members": [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in students],
        },
        {
            "id": "new_8_personas",
            "title": "8 NEW Real-World Edge Personas (Rural Parent, C10 Topper, ADHD Student, Tuition Teacher, Shorts Viewer, Low-RAM Commuter, DPDP Privacy, Science Curious)",
            "count": len(new_8),
            "members": [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in new_8],
        },
        {
            "id": "teachers_4",
            "title": "4 CBSE Maths Teachers",
            "count": len(teachers),
            "members": [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in teachers],
        },
        {
            "id": "parents_4",
            "title": "4 Indian Parents",
            "count": len(parents),
            "members": [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in parents],
        },
        {
            "id": "media_ux_6",
            "title": "6 Media, UX & Social Media Executives",
            "count": len(media_ux),
            "members": [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in media_ux],
        },
        {
            "id": "brand_theme_6",
            "title": "6 Brand, Theme & Visual Design Heads",
            "count": len(theme_pros),
            "members": [f"- {m['name']} ({m['role']}): {m['org_lens']}" for m in theme_pros],
        },
        {
            "id": "edtech_pros_8",
            "title": "8 Consumer EdTech, 4G & Visual Craft Pros",
            "count": len(edtech_pros),
            "members": [f"- {m['name']} ({m['role']}): {m['org_lens']}" for m in edtech_pros],
        },
        {
            "id": "specialists_4",
            "title": "4 Adversarial & Specialist Personas (Tier-3 Student, C10 Crammer, CBSE Principal, WCAG A11y)",
            "count": len(extra_4),
            "members": [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in extra_4],
        },
    ]
    return {c["id"]: c for c in cohorts_list}


def avg_score(d: Any) -> float:
    if not isinstance(d, dict):
        return 0.0
    vals = [v for v in d.values() if isinstance(v, (int, float))]
    return round(sum(vals) / len(vals), 2) if vals else 0.0


def main() -> int:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("ERROR: GEMINI_API_KEY missing", file=sys.stderr)
        return 1

    imgs: list[tuple[str, str]] = []
    for fname, lbl in [
        ("v5_home_c9_day.png", "Live v5 Home — Class 9 (Day)"),
        ("v5_home_c10_day.png", "Live v5 Home — Class 10 Selected (Strict Class Scoping)"),
        ("v5_home_paper.png", "Live v5 Home — Paper Theme (Softened 8% Grid)"),
        ("v5_home_night.png", "Live v5 Home — Midnight Night Theme"),
        ("v5_profile_guest_bento.png", "Live v5 Profile — Guest Preview Bento UI (No Login Wall)"),
        ("v5_tests_free_beta.png", "Live v5 Tests Page — Free Beta Access Badges"),
        ("v5_chapter_hub_day.png", "Live v5 Chapter Hub — Vertical Syllabus & Study Toolkit"),
        ("v5_home_mobile_390.png", "Live v5 Home — Mobile 390px (Fixed Bottom-Nav Clearance)"),
    ]:
        p = SHOT_DIR / fname
        if p.exists():
            imgs.append((lbl, base64.b64encode(p.read_bytes()).decode("ascii")))
    print(f"Loaded {len(imgs)} fresh live v5 screenshots", flush=True)

    cohorts = load_cohorts()
    total_personas = sum(c["count"] for c in cohorts.values())
    print(f"Loaded {len(cohorts)} cohorts totaling {total_personas} personas (40 existing + 8 new)", flush=True)

    pool = FreeModelPool(api_key)

    # ── ROUND 1: Blind High-Thinking Gap Audit (All 8 Cohorts / 48 Personas) ────
    print("\n=== ROUND 1: 48-Persona Blind High-Thinking Gap Audit ===", flush=True)
    r1_brief = (
        "Inspect these 8 fresh live screenshots of Frame Sutra v5 (`https://framesutra.cloud.run`, revision `frame-sutra-00034-tj6`). "
        "We already shipped Guest Preview Bento on `/account`, mobile 390px bottom-nav clearance, softened 8% Paper grid, "
        "`Free Beta Access` test badging, strict Class 9/10 scoping, and the official `@framesutrastudy` logo & tagline "
        "(`Don't mug it. Frame it.`).\n"
        "Hunt ONLY for REAL remaining gaps grounded in what you actually see in the screenshots. Do NOT hallucinate missing features "
        "that are already present. Classify each gap as `NON_PIVOT_FIX` (targeted UI/UX/a11y/copy polish) or `MAJOR_PIVOT` "
        "(big architectural, syllabus, or business-model change)."
    )

    def run_r1(cohort: dict[str, Any]) -> tuple[str, dict[str, Any]]:
        sys_prompt = (
            f"You are simulating the '{cohort['title']}' cohort ({cohort['count']} personas). "
            "Return ONLY valid JSON:\n"
            '{"cohort_id": "...", "verdict": "SHIP_READY | MINOR_POLISH | NEEDS_PIVOT", '
            '"scores_10": {"clarity": number, "navigation_and_flow": number, "visual_and_a11y": number, "trust_and_privacy": number, "retention_potential": number}, '
            '"what_is_working": ["...", "..."], '
            '"remaining_gaps": [{"severity": "P0|P1|P2", "category": "NON_PIVOT_FIX|MAJOR_PIVOT", "page": "...", "gap": "...", "concrete_fix": "..."}]}'
        )
        user_prompt = "Cohort Members:\n" + "\n".join(cohort["members"]) + f"\n\n{r1_brief}"
        data, model = pool.call(sys_prompt, user_prompt, imgs, f"r1_{cohort['id']}", want_json=True)
        print(f"  [R1 ok] {cohort['id']} ({cohort['count']}p) via {model} -> {data.get('verdict', '?')} (avg={avg_score(data.get('scores_10'))})", flush=True)
        return cohort["id"], {"id": cohort["id"], "title": cohort["title"], "count": cohort["count"], "model": model, "response": data}

    r1_results: dict[str, dict[str, Any]] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
        for cid, res in ex.map(run_r1, cohorts.values()):
            r1_results[cid] = res

    # ── ROUND 2: 4 Pairwise "2-at-a-Time in the Room" Discussions ───────────────
    print("\n=== ROUND 2: Pairwise 2-at-a-Time Room Discussions (4 Rooms) ===", flush=True)
    pairs = [
        ("room_A", "Room A: 8 Class 9 Students ↔ 8 NEW Real-World Edge Personas", "students_8", "new_8_personas"),
        ("room_B", "Room B: 4 CBSE Maths Teachers ↔ 4 Indian Parents", "teachers_4", "parents_4"),
        ("room_C", "Room C: 6 Media/UX Execs ↔ 6 Brand/Theme/Visual Design Heads", "media_ux_6", "brand_theme_6"),
        ("room_D", "Room D: 8 Consumer EdTech/4G Pros ↔ 4 Adversarial Specialists", "edtech_pros_8", "specialists_4"),
    ]

    def run_room(pair: tuple[str, str, str, str]) -> tuple[str, dict[str, Any]]:
        rid, rtitle, cid1, cid2 = pair
        c1, c2 = r1_results[cid1], r1_results[cid2]
        sys_prompt = (
            f"You are moderating {rtitle} — TWO cohorts sitting face-to-face in a room to debate their Round 1 gap audits "
            "of live Frame Sutra v5 (`https://framesutra.cloud.run`).\n"
            "Have them actively challenge each other's findings, drop weak/nitpicky ideas, and agree on what genuinely matters. "
            "Return ONLY valid JSON:\n"
            '{"room_id": "...", "room_verdict": "SHIP_READY | MINOR_POLISH | NEEDS_PIVOT", '
            '"post_discussion_avg_10": number, '
            '"sharpest_exchange": "2-3 sentences capturing a real clash & resolution between named personas from the two cohorts", '
            '"agreed_non_pivot_fixes": [{"severity": "P0|P1|P2", "page": "...", "fix": "...", "why_both_cohorts_agree": "..."}], '
            '"agreed_major_pivots": [{"pivot": "...", "why_it_needs_founder_analysis": "..."}], '
            '"dropped_as_overkill": ["..."]}'
        )
        user_prompt = (
            f"Cohort 1 ({c1['title']}):\n{json.dumps(c1['response'], indent=2)[:3500]}\n\n"
            f"Cohort 2 ({c2['title']}):\n{json.dumps(c2['response'], indent=2)[:3500]}"
        )
        data, model = pool.call(sys_prompt, user_prompt, [], rid, want_json=True)
        print(f"  [R2 ok] {rid} via {model} -> {data.get('room_verdict', '?')} (post_avg={data.get('post_discussion_avg_10')})", flush=True)
        return rid, {"room_id": rid, "title": rtitle, "cohorts": [cid1, cid2], "model": model, "response": data}

    room_results: dict[str, dict[str, Any]] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
        for rid, res in ex.map(run_room, pairs):
            room_results[rid] = res

    # ── ROUND 3: Final Overall Synthesis & Major-Pivot Gate ─────────────────────
    print("\n=== ROUND 3: Final 48-Persona Review & Major-Pivot Gate ===", flush=True)
    score_table_data = {
        cid: {
            "title": r1_results[cid]["title"],
            "count": r1_results[cid]["count"],
            "r1_avg": avg_score(r1_results[cid]["response"].get("scores_10")),
            "r1_verdict": r1_results[cid]["response"].get("verdict"),
        }
        for cid in r1_results
    }
    weighted_r1 = round(
        sum(v["r1_avg"] * v["count"] for v in score_table_data.values()) / total_personas, 2
    )

    synth_sys = (
        "You are producing the FINAL OVERALL REVIEW across ALL 48 personas (40 existing + 8 new) after Round 1 Blind Audits "
        "and 4 Pairwise 2-at-a-Time Room Discussions on live Frame Sutra v5 (`https://framesutra.cloud.run`).\n"
        "STRICT GROUNDING RULE: Only cite exact scores, pages, and fixes present in the JSON data. Never invent themes or features.\n"
        "Write a crisp, executive Markdown report (~900 words) with these exact sections:\n"
        "1. **Overall 48-Persona Scoreboard & Verdict** (include all 8 cohorts, exact `r1_avg`, weighted 48-persona average, and the 4 Pairwise Room post-discussion scores).\n"
        "2. **What Happened in the 4 Pairwise Rooms (2-at-a-Time)** — 1 tight paragraph per room (Rooms A, B, C, D) showing the sharpest exchange & outcome.\n"
        "3. **Validated Non-Pivot Fixes (`NON_PIVOT_FIX` — Safe to Implement Now)** — Deduplicated, high-ROI list ranked P0 / P1 / P2 that survived pairwise scrutiny.\n"
        "4. **Major Pivot Candidates (`MAJOR_PIVOT` — Needs Founder Analysis First)** — Any structural/syllabus/IA pivots surfaced by the rooms (or explicitly state if none are blocking).\n"
        "5. **Final Recommendation** — Clear action call: what to ship right now vs. what to pause for founder analysis."
    )
    synth_input = {
        "total_personas": total_personas,
        "weighted_r1_avg": weighted_r1,
        "cohorts_r1": score_table_data,
        "pairwise_rooms": {rid: room_results[rid]["response"] for rid in room_results},
    }
    final_md, smodel = pool.call(
        synth_sys,
        json.dumps(synth_input, indent=2)[:28000],
        [],
        "r3_final_48persona_synthesis",
        want_json=False,
        max_tokens=8192,
    )
    print(f"  [R3 ok] Final 48-persona synthesis complete via {smodel}", flush=True)

    rate_limited = sum(1 for row in pool.audit if row["status"] == "rate_limited_429")
    out_json = ASSETS_DIR / "round5_48persona_pairwise_review.json"
    out_json.write_text(
        json.dumps(
            {
                "live_url": "https://framesutra.cloud.run",
                "revision": "frame-sutra-00034-tj6",
                "total_personas": total_personas,
                "weighted_r1_avg": weighted_r1,
                "round1_blind": r1_results,
                "round2_pairwise_rooms": room_results,
                "round3_final_md": final_md,
                "rate_limited_attempts": rate_limited,
                "audit": pool.audit,
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    md_lines = [
        "# Frame Sutra v5 — 48-Persona Live Gap Review (40 Existing + 8 New) & 2-at-a-Time Room Discussions",
        "",
        "> **Live Target:** `https://framesutra.cloud.run` (Revision `frame-sutra-00034-tj6`)  ",
        f"> **Panel:** **{total_personas} personas** across **8 cohorts** (40 existing + 8 NEW edge-case personas)  ",
        "> **Protocol:** Round 1 Blind Gap Audit (`thinkingLevel: \"high\"`) → Round 2 Pairwise 2-at-a-Time Rooms (4 Rooms) → Round 3 Final Review & Major-Pivot Gate  ",
        f"> **Rate-Limit Audit:** `{rate_limited}` HTTP 429 attempt(s) (0 cohorts dropped; 100% Free-Tier Non-Pro Gemini models)",
        "",
        final_md,
        "",
        "---",
        "## Free-Tier High-Thinking Execution Audit",
        "",
        "| Stage | Model | Thinking | Thought Tokens | Status | Latency (ms) |",
        "| --- | --- | --- | ---: | --- | ---: |",
    ]
    for row in pool.audit:
        md_lines.append(
            f"| `{row['tag']}` | `{row['model']}` | `{row['thinking']}` | {row['thoughts_tok']} | `{row['status']}` | {row['latency_ms']} |"
        )

    out_md = REPO_ROOT / "docs" / "48PERSONA_PAIRWISE_REVIEW_REPORT.md"
    out_md.write_text("\n".join(md_lines), encoding="utf-8")
    print(f"\nSaved:\n  - {out_json}\n  - {out_md}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
