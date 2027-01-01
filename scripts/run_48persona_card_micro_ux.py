#!/usr/bin/env python3
"""48-Persona High-Thinking Micro-UX Review on Continue Watching & One-Shot Cards.

Evaluates the founder's exact 3 micro-UX critiques on the live Continue Watching card screenshot:
1. Replace 'Resume' text with a clean Play icon (overlay on thumb vs right-side icon button).
2. Eliminate redundant '1m left' + 'Paused @ 00:12' double-kill — pick the single best time cue.
3. Replace robotic 'Maths · Ch 01 · L08' with real Chapter Name + tiny Subject/Class chip.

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
USER_SHOT = Path("/home/antigravity/upload/887597fb-c1df-4749-89f1-b3a6d19e5f10/image.png")

PRIMARY_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]
FALLBACK_MODELS = ["gemini-3.8-flash", "gemini-3.6-flash", "gemma-4-26b-a4b-it"]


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
        max_tokens: int = 3500,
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


def load_cohorts() -> list[dict[str, Any]]:
    stp = json.loads((ASSETS_DIR / "personas.json").read_text())["personas"]
    theme_pros = json.loads((ASSETS_DIR / "theme_personas.json").read_text())["personas"]
    edtech_pros = json.loads((ASSETS_DIR / "edtech_redesign_personas.json").read_text())["personas"]
    extra_4 = json.loads((ASSETS_DIR / "extra_4_personas.json").read_text())["personas"]
    new_8 = json.loads((ASSETS_DIR / "new_8_personas.json").read_text())["personas"]

    students = [m for m in stp if m["id"].startswith("stu-")]
    teachers = [m for m in stp if m["id"].startswith("tch-")]
    parents = [m for m in stp if m["id"].startswith("par-")]
    media_ux = [m for m in stp if not m["id"].startswith(("stu-", "tch-", "par-"))]

    return [
        {"id": "students_8", "title": "8 Class 9 Students", "count": len(students),
         "members": [f"- {m['name']} ({m['group']}): {m['profile']}" for m in students]},
        {"id": "new_8_personas", "title": "8 NEW Edge Personas (Rural Parent, C10 Topper, ADHD, Shorts Viewer, Low-RAM, DPDP)", "count": len(new_8),
         "members": [f"- {m['name']} ({m['group']}): {m['profile']}" for m in new_8]},
        {"id": "teachers_4", "title": "4 CBSE Maths Teachers", "count": len(teachers),
         "members": [f"- {m['name']} ({m['group']}): {m['profile']}" for m in teachers]},
        {"id": "parents_4", "title": "4 Indian Parents", "count": len(parents),
         "members": [f"- {m['name']} ({m['group']}): {m['profile']}" for m in parents]},
        {"id": "media_ux_6", "title": "6 Media, UX & Social Media Executives", "count": len(media_ux),
         "members": [f"- {m['name']} ({m['group']}): {m['profile']}" for m in media_ux]},
        {"id": "brand_theme_6", "title": "6 Brand, Theme & Visual Design Heads", "count": len(theme_pros),
         "members": [f"- {m['name']} ({m['role']}): {m['org_lens']}" for m in theme_pros]},
        {"id": "edtech_pros_8", "title": "8 Consumer EdTech, 4G & Visual Craft Pros", "count": len(edtech_pros),
         "members": [f"- {m['name']} ({m['role']}): {m['org_lens']}" for m in edtech_pros]},
        {"id": "specialists_4", "title": "4 Adversarial Specialists (Tier-3, Crammer, Principal, WCAG A11y)", "count": len(extra_4),
         "members": [f"- {m['name']} ({m['group']}): {m['profile']}" for m in extra_4]},
    ]


def main() -> int:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("ERROR: GEMINI_API_KEY missing", file=sys.stderr)
        return 1

    imgs = [("LIVE CONTINUE WATCHING CARD SCREENSHOT", base64.b64encode(USER_SHOT.read_bytes()).decode("ascii"))]
    cohorts = load_cohorts()
    total_personas = sum(c["count"] for c in cohorts)
    pool = FreeModelPool(api_key)

    brief = (
        "Inspect the attached live Continue Watching card screenshot (`Maths · Ch 01 · L08`, `1m left`, `Practice, test & free PDFs`, `Paused @ 00:12`, `▷ Resume`).\n"
        "The founder asked 3 sharp micro-UX questions. Be brutally honest (do NOT sycophantically agree if something hurts accessibility or clarity):\n"
        "1. PLAY ICON vs 'Resume' TEXT:\n"
        "   - `PLAY_ON_THUMB`: Remove 'Resume' text completely; place a crisp circular Play icon badge centered over the thumbnail (like Netflix/Hotstar/Prime) with `aria-label`.\n"
        "   - `PLAY_ICON_RIGHT`: Remove 'Resume' text; place a clean circular Play icon button on the right edge.\n"
        "   - `KEEP_RESUME_TEXT`: Keep the word 'Resume'.\n"
        "2. TIME CUE ('Paused @ 00:12' vs '1m left' — currently showing BOTH):\n"
        "   - `ONLY_TIME_LEFT`: Keep ONLY `1m left` (or `Almost done`) — drop `Paused @ 00:12`.\n"
        "   - `ONLY_PAUSED_AT`: Keep ONLY `00:12` / `Paused @ 00:12` — drop `1m left`.\n"
        "   - `KEEP_BOTH`: Keep both.\n"
        "3. METADATA CHIP ('Maths · Ch 01 · L08' vs Real Chapter Name + Tiny Subject/Class Chip):\n"
        "   - `CHIP_PLUS_CHAPTER_NAME`: Show a tiny compact chip (`Maths · C9` or `Maths`) + the real human-readable **Chapter Name** (e.g. `Orienting Yourself`) instead of robotic `Ch 01 · L08`.\n"
        "   - `CHIP_ONLY_NO_CHAPTER`: Only show tiny `Maths · C9` chip + lesson title.\n"
        "   - `KEEP_CODES`: Keep `Maths · Ch 01 · L08`.\n"
        "Also say if the same clean Play-icon + tiny chip pattern should apply to **One-Shot Express Revisions** cards."
    )

    print(f"Running 48-persona micro-UX review across {len(cohorts)} cohorts...", flush=True)

    def run_cohort(c: dict[str, Any]) -> dict[str, Any]:
        sys_prompt = (
            f"You are simulating '{c['title']}' ({c['count']} personas). Return ONLY valid JSON:\n"
            '{"cohort_id": "...", "q1_play_action": "PLAY_ON_THUMB | PLAY_ICON_RIGHT | KEEP_RESUME_TEXT", '
            '"q2_time_cue": "ONLY_TIME_LEFT | ONLY_PAUSED_AT | KEEP_BOTH", '
            '"q3_metadata": "CHIP_PLUS_CHAPTER_NAME | CHIP_ONLY_NO_CHAPTER | KEEP_CODES", '
            '"apply_to_oneshot_too": true, '
            '"blunt_take": "2 concise sentences", '
            '"chip_placement": "top_left_of_thumb | top_right_of_card | above_title"}'
        )
        data, model = pool.call(sys_prompt, "Members:\n" + "\n".join(c["members"]) + "\n\n" + brief, imgs, f"micro_{c['id']}", want_json=True)
        if isinstance(data, list) and data and isinstance(data[0], dict):
            data = data[0]
        if not isinstance(data, dict):
            data = {"raw": data}
        print(
            f"  [ok] {c['id']} ({c['count']}p) via {model} -> Q1={data.get('q1_play_action')} | Q2={data.get('q2_time_cue')} | Q3={data.get('q3_metadata')} | chip={data.get('chip_placement')}",
            flush=True,
        )
        return {"id": c["id"], "title": c["title"], "count": c["count"], "model": model, "response": data}

    results: list[dict[str, Any]] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
        for res in ex.map(run_cohort, cohorts):
            results.append(res)

    synth_sys = (
        "Synthesize this 48-persona micro-UX vote on the Continue Watching & One-Shot cards into crisp Markdown (~400 words):\n"
        "1. Exact Vote Tallies (out of 48 personas) for Q1 (Play Icon), Q2 (Time Cue), Q3 (Chapter Name + Tiny Chip), and Chip Placement.\n"
        "2. Final Winning Card Blueprint (exact visual hierarchy, line by line, for both Continue Watching and One-Shot cards).\n"
        "3. Any WCAG / accessibility guardrail to keep (e.g., aria-label, contrast)."
    )
    synth_md, smodel = pool.call(synth_sys, json.dumps(results, indent=2), [], "micro_synthesis", want_json=False, max_tokens=4096)
    print(f"  [ok] Synthesis complete via {smodel}", flush=True)

    rate_limited = sum(1 for row in pool.audit if row["status"] == "rate_limited_429")
    out_json = ASSETS_DIR / "round7_48persona_card_micro_ux.json"
    out_json.write_text(json.dumps({"total_personas": total_personas, "results": results, "synthesis": synth_md, "rate_limited": rate_limited, "audit": pool.audit}, indent=2), encoding="utf-8")

    out_md = REPO_ROOT / "docs" / "48PERSONA_CARD_MICRO_UX_REPORT.md"
    out_md.write_text(
        f"# Frame Sutra — 48-Persona Micro-UX Review: Continue Watching & One-Shot Cards\n\n"
        f"> **Panel:** {total_personas} personas across 8 cohorts (`thinkingLevel: \"high\"`) · **HTTP 429s:** `{rate_limited}`\n\n"
        + synth_md,
        encoding="utf-8",
    )
    print(f"\nSaved:\n  - {out_json}\n  - {out_md}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
