#!/usr/bin/env python3
"""Round 10: 48-Persona Review on Founder's 4 Specific UX Questions.

Questions:
Q1: Make Study Fullscreen + Notes the default fullscreen (YouTube `fs: 0` + remove iframe `allowfullscreen` + highlighted toolbar & subtle in-frame button) vs keeping native YouTube fullscreen too.
Q2: Highlighting `Fullscreen + Notes` and `Day/Night` controls so they are clearly visible.
Q3: Note deletion confirmation: inline 2-step `Delete` -> `Confirm | Cancel` vs native `window.confirm()` vs undo toast.
Q4: Continue Watching card layout:
    - Why `'Axes, Origin, and / Points on the Axes'` broke early (`text-wrap: balance;` on `h3` in `global.css`) -> switch `.ott-card-title` to `text-wrap: wrap`.
    - Area above/below thumbnail: shift thumbnail up and put `Maths · Ch 01` pill below thumbnail vs pill above thumbnail vs keep centered.
"""

from __future__ import annotations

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
SCREENSHOT_PATH = Path("/home/antigravity/upload/8fd398ba-d4c9-4e37-8620-c801100fb7c2/image.png")
OUT_JSON = ASSETS_DIR / "round10_48persona_fullscreen_card_review.json"
OUT_MD = REPO_ROOT / "docs" / "48PERSONA_ROUND10_FULLSCREEN_CARD_REPORT.md"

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
        img_b64: str | None,
        tag: str,
        want_json: bool = True,
        max_tokens: int = 2000,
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
                if img_b64:
                    parts.append({"text": "[FOUNDER SCREENSHOT: Continue Watching Card]"})
                    parts.append({"inlineData": {"mimeType": "image/png", "data": img_b64}})
                parts.append({"text": f"{sys_text}\n\n{user_text}" if is_gemma else user_text})

                gen_cfg: dict[str, Any] = {"temperature": 0.35, "maxOutputTokens": max_tokens}
                if not is_gemma:
                    gen_cfg["thinkingConfig"] = {"thinkingLevel": "medium"}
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
                    data=json.dumps(payload).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                t0 = time.time()
                try:
                    with urllib.request.urlopen(req, timeout=50) as resp:
                        body = json.loads(resp.read().decode("utf-8"))
                    dt = int((time.time() - t0) * 1000)
                    cand_parts = body["candidates"][0]["content"]["parts"]
                    raw = "\n".join(p.get("text", "") for p in cand_parts if "text" in p).strip()
                    parsed = self._parse_json(raw) if want_json else raw
                    if want_json and isinstance(parsed, list) and parsed and isinstance(parsed[0], dict):
                        parsed = parsed[0]
                    with self.lock:
                        self.audit.append({"tag": tag, "model": model, "status": "ok", "latency_ms": dt})
                    return parsed, model
                except urllib.error.HTTPError as e:
                    dt = int((time.time() - t0) * 1000)
                    st = "rate_limited_429" if e.code == 429 else f"http_{e.code}"
                    with self.lock:
                        self.cooldown[model] = time.time() + (55 if e.code == 429 else 90)
                        self.audit.append({"tag": tag, "model": model, "status": st, "latency_ms": dt})
                except Exception as e:
                    dt = int((time.time() - t0) * 1000)
                    with self.lock:
                        self.cooldown[model] = time.time() + 45
                        self.audit.append({"tag": tag, "model": model, "status": type(e).__name__, "latency_ms": dt})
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
            raise ValueError(f"Malformed JSON response (len={len(raw)})")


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
        {"id": "new_8_personas", "title": "8 Edge Personas (Rural Parent, C10 Topper, ADHD, Shorts Viewer, Low-RAM, DPDP)", "count": len(new_8),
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

    img_b64 = base64.b64encode(SCREENSHOT_PATH.read_bytes()).decode("ascii")
    cohorts = load_cohorts()
    pool = FreeModelPool(api_key)

    brief = (
        "Inspect the attached Continue Watching card screenshot and answer the founder's 4 UX questions honestly:\n\n"
        "Q1 (Make Study Fullscreen + Notes the default even when clicking inside the video frame):\n"
        "- `STUDY_FS_DEFAULT_FS0`: Pass YouTube `fs: 0` + remove iframe `allowfullscreen` so bare YouTube fullscreen cannot hide our Notes overlay; show a highlighted `Fullscreen + Notes` button in the player toolbar AND a compact floating `Fullscreen + Notes` pill on the top-right corner of the video frame.\n"
        "- `KEEP_BOTH_FS`: Keep YouTube's native fullscreen button alongside our Study Fullscreen button.\n\n"
        "Q2 (Highlight player toolbar controls `Fullscreen + Notes` and `Day/Night`):\n"
        "- `HIGHLIGHT_CONTROLS`: Promote `Fullscreen + Notes` to an accented pill (`--accent-primary-soft` fill + `--accent-primary` border + bold ink) and give `Day/Night` stronger border/contrast so both pop clearly.\n"
        "- `KEEP_MUTED`: Keep subtle muted buttons.\n\n"
        "Q3 (Confirm before deleting a note):\n"
        "- `INLINE_CONFIRM`: Two-step inline `Delete` -> `Confirm | Cancel` directly on the note row (zero modal, keyboard-safe, works in fullscreen & mobile).\n"
        "- `NATIVE_CONFIRM`: Use browser `window.confirm()`.\n\n"
        "Q4 (Continue Watching Card — `text-wrap: balance` wasted space + empty space above/below thumbnail):\n"
        "Look closely at `'Axes, Origin, and / Points on the Axes'` — global `h3 { text-wrap: balance; }` forced an early line break even though `Points` fits on line 1. Also note the empty space above & below the 112x63 thumbnail.\n"
        "- `UNBALANCE_AND_PILL_BELOW_THUMB`: Override `.ott-card-title` to `text-wrap: wrap` so `Points` uses the full line naturally; align left column top (`flex-start`) with thumbnail on top and compact `Maths · Ch 01` pill directly BELOW the thumbnail (and `13m left` right-aligned or compact metadata line on right).\n"
        "- `UNBALANCE_ONLY_KEEP_CENTERED`: Switch title to `text-wrap: wrap`, keep thumbnail centered.\n"
        "- `UNBALANCE_AND_PILL_ABOVE_THUMB`: Switch title to `text-wrap: wrap`, put `Maths · Ch 01` above the thumbnail."
    )

    def run_cohort(c: dict[str, Any]) -> dict[str, Any]:
        sys_prompt = (
            f"You are simulating '{c['title']}' ({c['count']} personas). Return ONLY valid JSON:\n"
            '{"cohort_id": "...", "q1_fullscreen": "STUDY_FS_DEFAULT_FS0 | KEEP_BOTH_FS", '
            '"q2_highlight_controls": "HIGHLIGHT_CONTROLS | KEEP_MUTED", '
            '"q3_delete_confirm": "INLINE_CONFIRM | NATIVE_CONFIRM", '
            '"q4_card_layout": "UNBALANCE_AND_PILL_BELOW_THUMB | UNBALANCE_ONLY_KEEP_CENTERED | UNBALANCE_AND_PILL_ABOVE_THUMB", '
            '"reasoning": "2 concise sentences"}'
        )
        data, model = pool.call(sys_prompt, "Members:\n" + "\n".join(c["members"]) + "\n\n" + brief, img_b64, f"r10_{c['id']}")
        print(
            f"  [ok] {c['id']} ({c['count']}p) via {model} -> Q1={data.get('q1_fullscreen')} | Q2={data.get('q2_highlight_controls')} | Q3={data.get('q3_delete_confirm')} | Q4={data.get('q4_card_layout')}",
            flush=True,
        )
        return {"id": c["id"], "title": c["title"], "count": c["count"], "model": model, "response": data}

    results: list[dict[str, Any]] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        for res in ex.map(run_cohort, cohorts):
            results.append(res)

    def tally(key: str) -> dict[str, int]:
        counts: dict[str, int] = {}
        for r in results:
            val = str(r["response"].get(key, "UNKNOWN"))
            counts[val] = counts.get(val, 0) + r["count"]
        return counts

    tallies = {
        "q1_fullscreen": tally("q1_fullscreen"),
        "q2_highlight_controls": tally("q2_highlight_controls"),
        "q3_delete_confirm": tally("q3_delete_confirm"),
        "q4_card_layout": tally("q4_card_layout"),
    }

    synth_md, smodel = pool.call(
        "Write a crisp 200-word Markdown summary of these exact 48-persona vote tallies, key nuances (e.g. YouTube fs=0 tradeoff / mobile landscape), and final build spec.",
        json.dumps({"tallies": tallies, "cohorts": results}, indent=2),
        None,
        "r10_synth",
        want_json=False,
        max_tokens=1500,
    )

    OUT_JSON.write_text(json.dumps({"tallies": tallies, "cohorts": results, "audit": pool.audit, "synthesis": synth_md}, indent=2))
    md = (
        "# Frame Sutra — Round 10: 48-Persona Review (Study Fullscreen Default, Note Confirm & Continue Card)\n\n"
        f"> **Tallies (out of 48 personas):** `{json.dumps(tallies)}`\n"
        f"> **Synthesizer:** `{smodel}` · **Raw:** `docs/review-assets/round10_48persona_fullscreen_card_review.json`\n\n"
        f"{synth_md}\n"
    )
    OUT_MD.write_text(md)
    print(f"\nTALLIES: {json.dumps(tallies)}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
