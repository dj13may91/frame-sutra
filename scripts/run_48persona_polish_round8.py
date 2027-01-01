#!/usr/bin/env python3
"""48-Persona High-Thinking Review (Round 8) on Founder's 6 Polish Critiques.

Attaches all 3 live screenshots from the founder and asks all 48 personas (8 cohorts) to vote honestly on:
1. Continue Watching: slightly taller card so Chapter Name wraps cleanly (not trimmed) + Ch 01 + thin 3px blue bottom-of-card progress line.
2. Hero Badge & Streak: `100% Free` + `(i)` info tooltip vs `100% Free · Sign in to save` vs `100% Free · No Login Required`, + `1-day streak` inline.
3. Duplicate Class 9 | Class 10 Selector (Header `Courses` dropdown vs Hero) + redundant `Class 9 CBSE` pill text.
4. TrustPage: Merging duplicate `Refunds & terms` + `Privacy` tabs into one `Terms & Privacy` tab & making NCERT description generic across classes.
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
UPLOAD_DIR = Path("/home/antigravity/upload/aac465d2-23ae-4771-a144-229f0ae137d4")

PRIMARY_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]
FALLBACK_MODELS = ["gemini-3.8-flash", "gemma-4-26b-a4b-it"]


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
        max_tokens: int = 3200,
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
                    with urllib.request.urlopen(req, timeout=45) as resp:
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
                    parsed = self._parse_json(raw) if want_json else raw
                    if want_json and isinstance(parsed, list) and parsed and isinstance(parsed[0], dict):
                        parsed = parsed[0]
                    return parsed, model
                except urllib.error.HTTPError as e:
                    dt = int((time.time() - t0) * 1000)
                    st = "rate_limited_429" if e.code == 429 else f"http_{e.code}"
                    with self.lock:
                        self.cooldown[model] = time.time() + (65 if e.code == 429 else 120)
                        self.audit.append({"tag": tag, "model": model, "thinking": "high", "thoughts_tok": 0, "status": st, "latency_ms": dt})
                    print(f"  [fallback] {tag}: {model} -> {st}", flush=True)
                except Exception as e:
                    dt = int((time.time() - t0) * 1000)
                    with self.lock:
                        self.cooldown[model] = time.time() + 120
                        self.audit.append({"tag": tag, "model": model, "thinking": "high", "thoughts_tok": 0, "status": type(e).__name__, "latency_ms": dt})
                    print(f"  [fallback] {tag}: {model} -> {type(e).__name__}", flush=True)
            if attempt_round == 0:
                time.sleep(5)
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

    imgs = [
        ("SCREENSHOT 1: Continue Watching Card (chapter name trimmed, green bar on thumb)", base64.b64encode((UPLOAD_DIR / "image.png").read_bytes()).decode("ascii")),
        ("SCREENSHOT 2: Hero Pill Row (Class 9|10 + Class 9 CBSE + 100% Free No Login + 1-day streak wrapping)", base64.b64encode((UPLOAD_DIR / "image_2.png").read_bytes()).decode("ascii")),
        ("SCREENSHOT 3: Duplicate Class 9|10 in Header Courses dropdown AND Hero right behind it", base64.b64encode((UPLOAD_DIR / "image_3.png").read_bytes()).decode("ascii")),
    ]
    cohorts = load_cohorts()
    total_personas = sum(c["count"] for c in cohorts)
    pool = FreeModelPool(api_key)

    brief = (
        "Inspect all 3 founder screenshots carefully. Be brutally honest (do NOT sycophantically agree if an idea hurts students/parents/accessibility):\n\n"
        "Q1 (Continue Watching Card — Screenshot 1):\n"
        "Founder proposes: keep 112×63 thumbnail same height, give the card slightly more height so Lesson + Chapter Name wrap cleanly without truncation, show `Ch 01` compactly (e.g. `Maths · Ch 01`), and move the progress indicator to a sleek minimal 3px BLUE line across the very bottom edge of the entire card (like OTT apps).\n"
        "Vote: `APPROVE_TALLER_BLUE_BAR` or `KEEP_CURRENT_THUMB_BAR`.\n\n"
        "Q2 (Hero '100% Free · No Login Required' + '1-day streak' — Screenshot 2):\n"
        "Notice `1-day streak` wraps onto line 2, and `100% Free · No Login Required` is verbose (especially when already signed in as 'Welcome back, Noob').\n"
        "Vote ONE:\n"
        "- `FREE_PLUS_INFO_ICON`: Show compact `100% Free` pill with subtle `(i)` tooltip/title (`No login required · Sign in anytime to sync progress`), and put `1-day streak` right next to it on the same line.\n"
        "- `FREE_PLUS_SIGNIN_SYNC`: Show `100% Free · Sign in to save progress` when signed out (and just `100% Free` when signed in), with `1-day streak` right next to it.\n"
        "- `KEEP_NO_LOGIN_TEXT`: Keep `100% Free · No Login Required` verbatim (just put `1-day streak` inline).\n\n"
        "Q3 (Duplicate Class 9|10 Switcher & Redundant 'Class 9 CBSE' Pill — Screenshots 2 & 3):\n"
        "Screenshot 3 shows `Class 9 | Class 10` in BOTH the Header `Courses` dropdown AND the Hero card right behind it, PLUS `Class 9 CBSE · New NCERT 2026-27` repeats `Class 9` again. Most students only study ONE class.\n"
        "Vote ONE:\n"
        "- `SINGLE_SELECTOR_IN_HEADER`: Remove `Class 9 | Class 10` toggle from the Hero completely; keep a clean pill `Class 9 · CBSE 2026-27` (clickable to switch in Courses/Study Plan) so there is only ONE Class switcher in the top `Courses` menu.\n"
        "- `SINGLE_SELECTOR_IN_HERO`: Keep `Class 9 | Class 10` in Hero (with shortened `CBSE · 2026-27` pill next to it) and remove the duplicate Class toggle from the Header `Courses` dropdown (show a tiny 'Switch' link instead).\n"
        "- `KEEP_BOTH`: Keep Class toggle in both places.\n\n"
        "Q4 (TrustPage Cleanup): Merge duplicate `Refunds & terms` + `Privacy` tabs into ONE `Terms & Privacy` tab, and make `2. Built on the new NCERT books` generic across all classes & subjects (not hardcoded to Class 9 Maths 2025-26).\n"
        "Vote: `APPROVE` or `REJECT`."
    )

    print(f"Running Round 8 48-persona review across {len(cohorts)} cohorts...", flush=True)

    def run_cohort(c: dict[str, Any]) -> dict[str, Any]:
        sys_prompt = (
            f"You are simulating '{c['title']}' ({c['count']} personas). Return ONLY valid JSON:\n"
            '{"cohort_id": "...", "q1_continue_card": "APPROVE_TALLER_BLUE_BAR | KEEP_CURRENT_THUMB_BAR", '
            '"q2_free_pill": "FREE_PLUS_INFO_ICON | FREE_PLUS_SIGNIN_SYNC | KEEP_NO_LOGIN_TEXT", '
            '"q3_class_selector": "SINGLE_SELECTOR_IN_HEADER | SINGLE_SELECTOR_IN_HERO | KEEP_BOTH", '
            '"q4_trust_cleanup": "APPROVE | REJECT", '
            '"blunt_reasoning": "2-3 concise sentences"}'
        )
        data, model = pool.call(sys_prompt, "Members:\n" + "\n".join(c["members"]) + "\n\n" + brief, imgs, f"r8_{c['id']}", want_json=True)
        if not isinstance(data, dict):
            data = {"raw": data}
        print(
            f"  [ok] {c['id']} ({c['count']}p) via {model} -> Q1={data.get('q1_continue_card')} | Q2={data.get('q2_free_pill')} | Q3={data.get('q3_class_selector')} | Q4={data.get('q4_trust_cleanup')}",
            flush=True,
        )
        return {"id": c["id"], "title": c["title"], "count": c["count"], "model": model, "response": data}

    results: list[dict[str, Any]] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
        for res in ex.map(run_cohort, cohorts):
            results.append(res)

    synth_sys = (
        "Synthesize this 48-persona vote into crisp Markdown (~350 words):\n"
        "1. Exact Vote Tallies (out of 48 personas) for Q1, Q2, Q3, and Q4.\n"
        "2. Any honest pushback / nuance (e.g., mobile hover vs tap on `(i)` tooltip, Class 10 discoverability).\n"
        "3. Exact final build spec to ship."
    )
    synth_md, smodel = pool.call(synth_sys, json.dumps(results, indent=2), [], "r8_synthesis", want_json=False, max_tokens=3000)
    print(f"  [ok] Synthesis complete via {smodel}", flush=True)

    rate_limited = sum(1 for row in pool.audit if row["status"] == "rate_limited_429")
    out_json = ASSETS_DIR / "round8_48persona_polish_review.json"
    out_json.write_text(json.dumps({"total_personas": total_personas, "results": results, "synthesis": synth_md, "rate_limited": rate_limited, "audit": pool.audit}, indent=2), encoding="utf-8")

    out_md = REPO_ROOT / "docs" / "48PERSONA_ROUND8_POLISH_REPORT.md"
    out_md.write_text(
        f"# Frame Sutra — Round 8 48-Persona Polish Review\n\n"
        f"> **Panel:** {total_personas} personas across 8 cohorts (`thinkingLevel: \"high\"`) · **HTTP 429s:** `{rate_limited}`\n\n"
        + synth_md,
        encoding="utf-8",
    )
    print(f"\nSaved:\n  - {out_json}\n  - {out_md}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
