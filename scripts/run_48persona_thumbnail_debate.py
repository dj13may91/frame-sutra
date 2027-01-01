#!/usr/bin/env python3
"""48-Persona Adversarial Debate + 4 Pairwise Rooms on Compact OTT Thumbnails & Visual Density.

Tests the founder's exact question without sycophancy:
1. Should Continue Watching cards use a compact OTT-style thumbnail within the same footprint?
2. Does the Home page feel too text-heavy (only 1 image on the whole page), and which sections
   (if any) should get small lazy thumbnails or lightweight geometric visual anchors?

Strictly Free-Tier Non-Pro Gemini models at `thinkingLevel: "high"`.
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
USER_SHOT = Path("/home/antigravity/upload/8129300e-f90f-4f1d-800e-7f0fbf799213/image.png")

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
                            {"tag": tag, "model": model, "thinking": "high", "thoughts_tok": 0, "status": st, "latency_ms": dt}
                        )
                    print(f"  [fallback] {tag}: {model} -> {st}", flush=True)
                except Exception as e:
                    dt = int((time.time() - t0) * 1000)
                    with self.lock:
                        self.cooldown[model] = time.time() + 180
                        self.audit.append(
                            {"tag": tag, "model": model, "thinking": "high", "thoughts_tok": 0, "status": type(e).__name__, "latency_ms": dt}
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
        {"id": "students_8", "title": "8 Class 9 Students (Toppers & Struggling)", "count": len(students),
         "members": [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in students]},
        {"id": "new_8_personas", "title": "8 NEW Real-World Edge Personas (Rural Parent, C10 Topper, ADHD, Tuition Teacher, Shorts Viewer, Low-RAM, DPDP, Science Curious)", "count": len(new_8),
         "members": [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in new_8]},
        {"id": "teachers_4", "title": "4 CBSE Maths Teachers", "count": len(teachers),
         "members": [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in teachers]},
        {"id": "parents_4", "title": "4 Indian Parents", "count": len(parents),
         "members": [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in parents]},
        {"id": "media_ux_6", "title": "6 Media, UX & Social Media Executives", "count": len(media_ux),
         "members": [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in media_ux]},
        {"id": "brand_theme_6", "title": "6 Brand, Theme & Visual Design Heads", "count": len(theme_pros),
         "members": [f"- {m['name']} ({m['role']}): {m['org_lens']}" for m in theme_pros]},
        {"id": "edtech_pros_8", "title": "8 Consumer EdTech, 4G & Visual Craft Pros", "count": len(edtech_pros),
         "members": [f"- {m['name']} ({m['role']}): {m['org_lens']}" for m in edtech_pros]},
        {"id": "specialists_4", "title": "4 Adversarial Specialists (Tier-3 Student, C10 Crammer, CBSE Principal, WCAG A11y)", "count": len(extra_4),
         "members": [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in extra_4]},
    ]
    return {c["id"]: c for c in cohorts_list}


def main() -> int:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("ERROR: GEMINI_API_KEY missing", file=sys.stderr)
        return 1

    imgs: list[tuple[str, str]] = []
    if USER_SHOT.exists():
        imgs.append(("FOUNDER SCREENSHOT: Current Continue Watching Card (Text-Only)", base64.b64encode(USER_SHOT.read_bytes()).decode("ascii")))
    for fname, lbl in [
        ("v5_home_c9_day.png", "Live Home — Class 9 Day (Currently almost 100% text/cards, only 1 logo image)"),
        ("v5_home_night.png", "Live Home — Class 9 Night"),
        ("v5_home_mobile_390.png", "Live Home — Mobile 390px"),
    ]:
        p = SHOT_DIR / fname
        if p.exists():
            imgs.append((lbl, base64.b64encode(p.read_bytes()).decode("ascii")))
    print(f"Loaded {len(imgs)} screenshots for thumbnail/visual-density debate", flush=True)

    cohorts = load_cohorts()
    total_personas = sum(c["count"] for c in cohorts.values())
    pool = FreeModelPool(api_key)

    debate_brief = (
        "ANTI-SYCOPHANCY RULE: The founder specifically said 'you don't have to agree with me here — tell me honestly what the personas think.'\n"
        "Look closely at the founder's Continue Watching screenshot + the full live Home screenshots.\n"
        "The founder noticed:\n"
        "1. Continue Watching currently shows a text-only card (pill + title + progress bar + 'Paused @ 00:12' + 'Resume'). "
        "Could we use the SAME compact footprint and include a small OTT-style thumbnail (~100-120px 16:9 lazy-loaded YouTube mqdefault.jpg ~12 KB with progress bar overlaid on bottom) so it feels visual & immediately recognizable?\n"
        "2. Across the whole Home page, there is basically only 1 image (the header logo), so it feels like a lot of text to read. Would small visual thumbnails/anchors help — OR would thumbnails hurt slow 4G / look cluttered?\n\n"
        "Choose ONE of these 4 concrete options and defend it ruthlessly from your cohort's real-world perspective:\n"
        "- OPT_A_CONTINUE_ONLY: Small compact lazy thumbnail ONLY on Continue Watching cards (same compact height, ~108px 16:9 thumb on left + metadata on right); keep rest of Home typographic.\n"
        "- OPT_B_CONTINUE_AND_ONESHOT: Small compact lazy thumbnails on Continue Watching AND One-Shot Express Revision horizontal rails ONLY (~12 KB mqdefault.jpg, loading='lazy', fallback gradient so 4G never stalls) + optional zero-KB crisp geometric math SVG icons on Chapter cards.\n"
        "- OPT_C_THUMBNAILS_EVERYWHERE: Add YouTube thumbnails to Continue Watching, Chapter Cards, AND One-Shot rails.\n"
        "- OPT_D_KEEP_TEXT_ONLY: Reject thumbnails completely; keep 100% text-only cards everywhere.\n"
    )

    print("\n=== ROUND 1: 48-Persona Honest Blind Vote on Compact Thumbnails ===", flush=True)

    def run_r1(cohort: dict[str, Any]) -> tuple[str, dict[str, Any]]:
        sys_prompt = (
            f"You are simulating the '{cohort['title']}' cohort ({cohort['count']} personas). "
            "Be brutally honest — disagree with the founder if thumbnails hurt your cohort. Return ONLY valid JSON:\n"
            '{"cohort_id": "...", "preferred_option": "OPT_A_CONTINUE_ONLY | OPT_B_CONTINUE_AND_ONESHOT | OPT_C_THUMBNAILS_EVERYWHERE | OPT_D_KEEP_TEXT_ONLY", '
            '"agree_with_founder_text_heavy": true, '
            '"blunt_reasoning": "2-3 sentences from your real-world lens", '
            '"continue_watching_design": "exact recommendation for Continue Watching card layout & footprint", '
            '"homepage_visual_balance": "exact recommendation for Chapter cards & One-Shot rail", '
            '"4g_and_clutter_guardrails": ["...", "..."]}'
        )
        user_prompt = "Cohort Members:\n" + "\n".join(cohort["members"]) + f"\n\n{debate_brief}"
        data, model = pool.call(sys_prompt, user_prompt, imgs, f"thumb_r1_{cohort['id']}", want_json=True)
        print(f"  [R1 ok] {cohort['id']} via {model} -> {data.get('preferred_option', '?')} (text_heavy={data.get('agree_with_founder_text_heavy')})", flush=True)
        return cohort["id"], {"id": cohort["id"], "title": cohort["title"], "count": cohort["count"], "model": model, "response": data}

    r1_results: dict[str, dict[str, Any]] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
        for cid, res in ex.map(run_r1, cohorts.values()):
            r1_results[cid] = res

    print("\n=== ROUND 2: 4 Pairwise 2-at-a-Time Rooms Debating Thumbnails ===", flush=True)
    pairs = [
        ("room_A", "Room A: 8 Class 9 Students ↔ 8 NEW Edge Personas (Shorts Viewer, Low-RAM, ADHD, Rural Parent)", "students_8", "new_8_personas"),
        ("room_B", "Room B: 4 CBSE Maths Teachers ↔ 4 Indian Parents", "teachers_4", "parents_4"),
        ("room_C", "Room C: 6 Media/UX Execs ↔ 6 Brand/Theme/Visual Design Heads", "media_ux_6", "brand_theme_6"),
        ("room_D", "Room D: 8 Consumer EdTech/4G Pros ↔ 4 Adversarial Specialists", "edtech_pros_8", "specialists_4"),
    ]

    def run_room(pair: tuple[str, str, str, str]) -> tuple[str, dict[str, Any]]:
        rid, rtitle, cid1, cid2 = pair
        c1, c2 = r1_results[cid1], r1_results[cid2]
        sys_prompt = (
            f"You are moderating {rtitle} debating compact OTT thumbnails & Home page visual density. "
            "Have both cohorts challenge each other honestly (e.g., 4G speed/ADHD calm vs. YouTube visual recall/scan speed). "
            "Return ONLY valid JSON:\n"
            '{"room_id": "...", "agreed_option": "OPT_A_CONTINUE_ONLY | OPT_B_CONTINUE_AND_ONESHOT | OPT_C_THUMBNAILS_EVERYWHERE | OPT_D_KEEP_TEXT_ONLY", '
            '"sharpest_clash": "2-3 sentences", '
            '"exact_spec_to_build": ["...", "...", "..."], '
            '"what_NOT_to_do": ["...", "..."]}'
        )
        user_prompt = (
            f"Cohort 1 ({c1['title']}):\n{json.dumps(c1['response'], indent=2)[:2500]}\n\n"
            f"Cohort 2 ({c2['title']}):\n{json.dumps(c2['response'], indent=2)[:2500]}"
        )
        data, model = pool.call(sys_prompt, user_prompt, [], f"thumb_{rid}", want_json=True)
        print(f"  [R2 ok] {rid} via {model} -> {data.get('agreed_option', '?')}", flush=True)
        return rid, {"room_id": rid, "title": rtitle, "model": model, "response": data}

    room_results: dict[str, dict[str, Any]] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
        for rid, res in ex.map(run_room, pairs):
            room_results[rid] = res

    print("\n=== ROUND 3: Final 48-Persona Verdict on Compact Thumbnails ===", flush=True)
    synth_sys = (
        "Synthesize the 48-persona + 4-pairwise-room debate on compact OTT thumbnails & Home page visual density into crisp Markdown (~650 words):\n"
        "1. **Vote Tally (by Cohort & Persona Count)** across OPT_A / OPT_B / OPT_C / OPT_D — be 100% faithful to the JSON votes.\n"
        "2. **Where the Founder Was Right vs. Where Personas Pushed Back** (honest, non-sycophantic analysis).\n"
        "3. **Winning Design Spec (Exact Changes Worth Building Now)** — compact layout, 4G/lazy-load guardrails, aspect-ratio/fallback rules.\n"
        "4. **What NOT to Build** (explicit anti-patterns rejected by the rooms)."
    )
    synth_input = {
        "r1_votes": {cid: {"count": r1_results[cid]["count"], "title": r1_results[cid]["title"], **r1_results[cid]["response"]} for cid in r1_results},
        "pairwise_rooms": {rid: room_results[rid]["response"] for rid in room_results},
    }
    final_md, smodel = pool.call(synth_sys, json.dumps(synth_input, indent=2)[:24000], [], "thumb_r3_synthesis", want_json=False, max_tokens=6000)
    print(f"  [R3 ok] Synthesis complete via {smodel}", flush=True)

    rate_limited = sum(1 for row in pool.audit if row["status"] == "rate_limited_429")
    out_json = ASSETS_DIR / "round6_48persona_thumbnail_debate.json"
    out_json.write_text(
        json.dumps({"total_personas": total_personas, "r1": r1_results, "rooms": room_results, "final_md": final_md, "rate_limited_attempts": rate_limited, "audit": pool.audit}, indent=2),
        encoding="utf-8",
    )
    out_md = REPO_ROOT / "docs" / "48PERSONA_THUMBNAIL_DEBATE_REPORT.md"
    out_md.write_text(
        "# Frame Sutra — 48-Persona & 4-Room Debate: Compact OTT Thumbnails vs. Text-Only Cards\n\n"
        f"> **Panel:** {total_personas} personas (8 cohorts) + 4 Pairwise Rooms (`thinkingLevel: \"high\"`)  \n"
        f"> **Rate-Limit Audit:** `{rate_limited}` HTTP 429 attempts (0 cohorts dropped)\n\n"
        + final_md,
        encoding="utf-8",
    )
    print(f"\nSaved:\n  - {out_json}\n  - {out_md}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
