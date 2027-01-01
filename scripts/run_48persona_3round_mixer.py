#!/usr/bin/env python3
"""Round 9: 48-Persona 3-Round Randomized Mixer Debate (8 groups x 6 personas x 3 rounds).

Each round freshly shuffles all 48 Frame Sutra personas into 8 disjoint random groups of 6.
- Round 1: Independent cross-examination & debate over the real current UI codebase dossier.
- Round 2: Re-shuffled 8x6 groups challenge, refine, and add to the merged Round 1 feedback.
- Round 3: Final re-shuffled 8x6 groups vote SHIP / DEFER / REJECT on every surviving proposal.
- Final Synthesis: Separates what truly makes sense to ship from what should be deferred/rejected.

Uses strictly non-Pro free-tier models via $GEMINI_API_KEY with 429/error failover.
"""

from __future__ import annotations

import concurrent.futures
import json
import os
import random
import sys
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[1]
ASSETS_DIR = REPO_ROOT / "docs" / "review-assets"
OUT_JSON = ASSETS_DIR / "round9_48persona_3round_mixer.json"
OUT_MD = REPO_ROOT / "docs" / "48PERSONA_ROUND9_3ROUND_MIXER_REPORT.md"

PRIMARY_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]
FALLBACK_MODELS = ["gemini-3.8-flash", "gemma-4-26b-a4b-it"]
ROUND_SEEDS = [901, 902, 903]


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
        tag: str,
        want_json: bool = True,
        max_tokens: int = 2800,
    ) -> tuple[Any, str]:
        for attempt_round in range(3):
            for model in self._next_order():
                with self.lock:
                    if self.cooldown.get(model, 0) > time.time():
                        continue
                is_gemma = model.startswith("gemma-")
                url = (
                    f"https://generativelanguage.googleapis.com/v1beta/models/"
                    f"{model}:generateContent?key={self.api_key}"
                )
                parts = [{"text": f"{sys_text}\n\n{user_text}" if is_gemma else user_text}]
                gen_cfg: dict[str, Any] = {"temperature": 0.45, "maxOutputTokens": max_tokens}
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
                    with urllib.request.urlopen(req, timeout=60) as resp:
                        body = json.loads(resp.read().decode("utf-8"))
                    dt = int((time.time() - t0) * 1000)
                    cand_parts = body["candidates"][0]["content"]["parts"]
                    raw = "\n".join(p.get("text", "") for p in cand_parts if "text" in p).strip()
                    thoughts = body.get("usageMetadata", {}).get("thoughtsTokenCount", 0)
                    parsed = self._parse_json(raw) if want_json else raw
                    if want_json and isinstance(parsed, list) and parsed and isinstance(parsed[0], dict):
                        parsed = parsed[0]
                    with self.lock:
                        self.audit.append(
                            {
                                "tag": tag,
                                "model": model,
                                "thoughts_tok": thoughts,
                                "status": "ok",
                                "latency_ms": dt,
                            }
                        )
                    return parsed, model
                except urllib.error.HTTPError as e:
                    dt = int((time.time() - t0) * 1000)
                    st = "rate_limited_429" if e.code == 429 else f"http_{e.code}"
                    with self.lock:
                        self.cooldown[model] = time.time() + (60 if e.code == 429 else 90)
                        self.audit.append({"tag": tag, "model": model, "status": st, "latency_ms": dt})
                    print(f"  [fallback] {tag}: {model} -> {st}", flush=True)
                except Exception as e:
                    dt = int((time.time() - t0) * 1000)
                    with self.lock:
                        self.cooldown[model] = time.time() + 45
                        self.audit.append({"tag": tag, "model": model, "status": type(e).__name__, "latency_ms": dt})
                    print(f"  [fallback] {tag}: {model} -> {type(e).__name__}", flush=True)
            if attempt_round < 2:
                wait = 8 * (attempt_round + 1)
                print(f"  [backoff] {tag}: sleeping {wait}s before retry", flush=True)
                time.sleep(wait)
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


def load_all_48_personas() -> list[dict[str, str]]:
    out: list[dict[str, str]] = []

    for fname, cohort_tag in [
        ("personas.json", "core"),
        ("extra_4_personas.json", "specialist"),
        ("new_8_personas.json", "edge"),
    ]:
        rows = json.loads((ASSETS_DIR / fname).read_text())["personas"]
        for m in rows:
            out.append(
                {
                    "id": m["id"],
                    "name": m["name"],
                    "role": m.get("group", cohort_tag),
                    "context": f"{m.get('city', 'India')} | {m.get('device', 'mixed')}",
                    "lens": m.get("profile", ""),
                }
            )

    for fname, cohort_tag in [
        ("theme_personas.json", "brand_theme"),
        ("edtech_redesign_personas.json", "edtech_pro"),
    ]:
        rows = json.loads((ASSETS_DIR / fname).read_text())["personas"]
        for m in rows:
            out.append(
                {
                    "id": m["id"],
                    "name": m["name"],
                    "role": m.get("role", cohort_tag),
                    "context": cohort_tag,
                    "lens": f"{m.get('org_lens', '')} Focus: {m.get('focus', '')}".strip(),
                }
            )

    assert len(out) == 48, f"Expected 48 personas, got {len(out)}"
    return out


def make_random_groups(personas: list[dict[str, str]], seed: int) -> list[list[dict[str, str]]]:
    rng = random.Random(seed)
    pool = list(personas)
    rng.shuffle(pool)
    return [pool[i * 6 : (i + 1) * 6] for i in range(8)]


def fmt_group(group: list[dict[str, str]]) -> str:
    return "\n".join(
        f"- {p['name']} [{p['role']}] ({p['context']}): {p['lens'][:190]}" for p in group
    )


UI_DOSSIER = """CURRENT LIVE UI AUDIT DOSSIER — Frame Sutra (post-PR #24, commit 59a2931)

Real facts directly verified in the current React/TSX codebase:
1. [Header.tsx:338 vs 609] Nav label mismatch: Desktop top bar calls `/classes` "Chapters", while Mobile bottom nav calls `/classes` "Classes".
2. [Header.tsx:322,386 & HomePage.tsx:445] macOS shortcut jargon: Search buttons display `⌘K` everywhere (Windows/Android students & parents don't know `⌘`).
3. [HomePage.tsx:1044] Developer jargon in student copy: One-Shot Express Revisions subtitle literally reads: "Full NCERT chapter revision in one ~12-min video — lightweight lazy thumbnails".
4. [HomePage.tsx:576 & 1063] Mobile horizontal overflow risk: Continue Watching cards have hardcoded inline `flex: '0 0 356px'` and One-Shot cards have `flex: '0 0 328px'`. On 360px/375px budget Android screens (with 16px container padding each side = 328px inner width), Continue Watching overflows horizontally.
5. [HomePage.tsx:650,1134,1158] Micro-text below 11px: Pill labels & video duration badges use inline `fontSize: '0.67rem'` (~10.7px) and `'0.66rem'` (~10.5px), overriding the mobile 14px `.pill` bump in global.css.
6. [HomePage.tsx:344-373] Free `(i)` info popover (`freeInfoOpen`) opens on tap/click, but has NO click-outside dismissal, NO `Escape` key dismissal, and NO visible close button.
7. [HomePage.tsx:377-379] Hero headline when signed in: `"Welcome back, {firstName}. Don’t mug it. Frame it."` runs long on mobile instead of a compact greeting line above the crisp display headline.
8. [CommandJump.tsx] Newly speed-boosted instant Search (`⌘K`), BUT:
   - No `ArrowDown`/`ArrowUp`/`Enter` keyboard navigation.
   - Mixes Class 9 and Class 10 results with no active-class prioritization or class badge.
   - No quick category filter chips (`All`, `Lessons`, `Exercises`, `PDFs`).
   - Uses internal jargon in placeholder: `"Jump to L04, 1.2 Q3, quadrants, Ganita Manjari, Mind Map…"`.
9. [Theme naming inconsistency]
   - Header popover (`Header.tsx:486`): `Day / Slate / Paper`
   - Account Settings (`AccountPage.tsx:1510-1517`): `"Bento (Day), Slate (Night), Notebook (paper grid)"`
   - OnboardingDialog (`OnboardingDialog.tsx:28`): `"Midnight Slate"`
   - LessonPlayerPage aria-label (`LessonPlayerPage.tsx:399`): `"Bento Day theme"` / `"Slate Night theme"`
10. [LessonPlayerPage.tsx:601-695] New PR #24 Study Fullscreen + Floating Quick Note:
    - Great idea, pauses video when clicking `Add Note` and saves timestamped note cleanly.
    - Gap: `Quick Note` dialog doesn't catch `Escape` to close just the note drawer (risking exiting fullscreen).
    - Gap: Save button closes drawer after 900ms with no "Resume video" cue or keyboard shortcut (`Ctrl+Enter`).
    - Gap: On small landscape phones, `top: 64px` + `3 rows` textarea may overlap the center of the video.
11. [AccountPage.tsx:1560-1603] New PR #24 Default Speed (`0.75× 1× 1.25× 1.5× 1.75× 2×`) & Quality (`Auto 360p Saver 480p 720p HD 1080p`):
    - Both sit inside horizontal `.segmented` button bars; check wrapping on 360px mobile.
    - Default playback rate is `1.25×` — is `1.0×` better for first-time NCERT learners, or `1.25×` for revision?
12. [HomePage.tsx:806-861] Class 10 / Upcoming Subjects `Notify Me` button saves only to `localStorage` (not emailed/pushed yet) while toast says `"Subscribed ✓ — launch alert saved"`. Could mislead parents/students expecting a push/email alert unless copy clarifies it's a local/in-app bookmark.
13. [HomePage.tsx:249-298 & 639-684] Should we keep the monochrome Graphic Zine SVG and the taller Continue Watching card with 3px bottom blue bar? (Don't break what already won Round 8!)
14. [Other possible bloat] Should we add any new big feature right now (like leaderboards, WhatsApp bots, gamified XP shop, AI chat) OR stay focused on crisp, minimal UX polish?
"""


def run_round(
    pool: FreeModelPool,
    round_num: int,
    seed: int,
    personas: list[dict[str, str]],
    prior_ledger: str,
) -> dict[str, Any]:
    groups = make_random_groups(personas, seed)
    print(f"\n=== ROUND {round_num} (seed={seed}: 8 random groups x 6 personas) ===", flush=True)

    def run_group(idx: int, grp: list[dict[str, str]]) -> dict[str, Any]:
        gid = f"R{round_num}-G{idx + 1}"
        if round_num == 1:
            task = (
                "Your 6 personas MUST argue honestly from their own lenses (agree AND disagree!).\n"
                "Evaluate the 14 items in the dossier plus anything else genuinely important.\n"
                "Return ONLY valid JSON:\n"
                "{\n"
                '  "group_id": "' + gid + '",\n'
                '  "heated_debate": "2-3 sentences capturing real disagreement among the 6 personas",\n'
                '  "proposals": [\n'
                '    {"id": "short_snake_id", "area": "Header|Home|Search|Player|Settings|Copy|Mobile|Trust", '
                '"title": "concise proposal", "priority": "P0|P1|P2", '
                '"stance": "FIX|KEEP|DROP", "reason": "1 concise sentence"}\n'
                '  ],\n'
                '  "warnings_against_bad_ideas": ["1-2 things NOT to do or over-engineer"]\n'
                "}"
            )
        elif round_num == 2:
            task = (
                "This is a NEW random shuffle of 6 personas reviewing the MERGED Round 1 feedback ledger.\n"
                "Challenge weak, bloated, or contradictory Round 1 proposals. Spot blind spots Round 1 missed.\n"
                "Return ONLY valid JSON:\n"
                "{\n"
                '  "group_id": "' + gid + '",\n'
                '  "heated_debate": "2-3 sentences showing who pushed back on Round 1 and why",\n'
                '  "challenge_or_refine": [\n'
                '    {"proposal": "short name", "verdict": "STRENGTHEN|SIMPLIFY|REJECT|ADD_NEW", '
                '"priority": "P0|P1|P2", "note": "1 crisp sentence"}\n'
                '  ],\n'
                '  "blind_spots_caught": ["0-2 real UX/accessibility/honesty gaps missed in R1"]\n'
                "}"
            )
        else:
            task = (
                "This is the 3rd and FINAL random shuffle of 6 personas voting on the merged R1+R2 ledger.\n"
                "Vote strictly on what REALLY makes sense to ship right now (minimal, high-impact, zero bloat).\n"
                "Return ONLY valid JSON:\n"
                "{\n"
                '  "group_id": "' + gid + '",\n'
                '  "final_debate": "2 sentences summarizing the final room consensus & dissent",\n'
                '  "votes": [\n'
                '    {"topic": "concise topic matching ledger", "vote": "SHIP|DEFER|REJECT", "votes_for_6": 0-6, "nuance": "short note"}\n'
                '  ],\n'
                '  "red_lines": ["1 non-negotiable guardrail while implementing"]\n'
                "}"
            )

        user_prompt = f"GROUP {gid} MEMBERS (6):\n{fmt_group(grp)}\n\n{UI_DOSSIER}"
        if prior_ledger:
            user_prompt += f"\n\nMERGED FEEDBACK SO FAR:\n{prior_ledger}"

        sys_prompt = (
            f"You are simulating a live, candid product critique room ({gid}) for Frame Sutra "
            "(free Hinglish NCERT visual learning web app). Do NOT be polite or sycophantic. "
            "Have students, parents, teachers, mobile/4G pros, brand designers, and accessibility/privacy "
            "critics actively argue from their distinct profiles. " + task
        )
        data, model = pool.call(sys_prompt, user_prompt, gid, want_json=True, max_tokens=2600)
        if not isinstance(data, dict):
            data = {"raw": data}
        print(f"  [ok] {gid} via {model} ({', '.join(p['name'] for p in grp[:3])}...)", flush=True)
        return {
            "group_id": gid,
            "model": model,
            "members": [{"id": p["id"], "name": p["name"], "role": p["role"]} for p in grp],
            "response": data,
        }

    results: list[dict[str, Any]] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        futs = [ex.submit(run_group, i, g) for i, g in enumerate(groups)]
        for fut in futs:
            results.append(fut.result())

    # Merge ledger immediately after each round
    merge_sys = (
        f"You are the neutral moderator merging Round {round_num} feedback from 8 groups of 6 (48 personas).\n"
        "Output a tight, structured plain-text/markdown ledger (max 450 words) capturing:\n"
        "1. Every repeated proposal with approximate support count (e.g. '7/8 groups').\n"
        "2. Sharp disagreements / split opinions.\n"
        "3. Ideas flagged as bad / bloat / unnecessary."
    )
    if prior_ledger:
        merge_user = f"PRIOR LEDGER:\n{prior_ledger}\n\nROUND {round_num} GROUP OUTPUTS:\n{json.dumps(results, indent=1)}"
    else:
        merge_user = f"ROUND {round_num} GROUP OUTPUTS:\n{json.dumps(results, indent=1)}"

    ledger, m_model = pool.call(merge_sys, merge_user, f"R{round_num}_merge", want_json=False, max_tokens=1800)
    print(f"  [merged] Round {round_num} ledger ready via {m_model}", flush=True)
    return {
        "round": round_num,
        "seed": seed,
        "groups": results,
        "merged_ledger": ledger,
        "merge_model": m_model,
    }


def main() -> int:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("ERROR: GEMINI_API_KEY missing", file=sys.stderr)
        return 1

    personas = load_all_48_personas()
    print(f"Loaded {len(personas)} unique personas from 5 registry files.", flush=True)
    pool = FreeModelPool(api_key)

    rounds: list[dict[str, Any]] = []
    ledger = ""
    for idx, seed in enumerate(ROUND_SEEDS, start=1):
        r = run_round(pool, idx, seed, personas, ledger)
        rounds.append(r)
        ledger = r["merged_ledger"]

    # Final Synthesis Report
    synth_sys = (
        "You are writing the final executive decision report after 3 randomized rounds of 8x6 debates "
        "(24 debates, 144 persona turns across all 48 Frame Sutra personas).\n"
        "Write crisp, opinionated, grounded Markdown (~750 words) with these exact sections:\n"
        "## 1. Executive Verdict\n"
        "## 2. SHIP NOW — What Really Makes Sense (P0 / P1 / P2)\n"
        "(Table or tight bullets with exact file/feature, consensus strength out of 8 groups / 48 personas, and minimal implementation note)\n"
        "## 3. REJECTED / DEFERRED — What Did NOT Make Sense\n"
        "(Explicitly list ideas that failed the 3-round stress test and WHY they were cut or deferred)\n"
        "## 4. Most Interesting Disagreements & Compromises\n"
        "## 5. Non-Negotiable Implementation Guardrails\n"
        "Be honest and specific. Reference real files (HomePage.tsx, Header.tsx, CommandJump.tsx, LessonPlayerPage.tsx, AccountPage.tsx, OnboardingDialog.tsx)."
    )
    synth_user = (
        f"ROUND 1 LEDGER:\n{rounds[0]['merged_ledger']}\n\n"
        f"ROUND 2 LEDGER:\n{rounds[1]['merged_ledger']}\n\n"
        f"ROUND 3 LEDGER:\n{rounds[2]['merged_ledger']}\n\n"
        f"ROUND 3 RAW VOTES:\n{json.dumps([g['response'] for g in rounds[2]['groups']], indent=1)}"
    )
    final_md, s_model = pool.call(synth_sys, synth_user, "final_synthesis", want_json=False, max_tokens=3200)
    print(f"  [ok] Final synthesis complete via {s_model}", flush=True)

    http_429s = sum(1 for a in pool.audit if a.get("status") == "rate_limited_429")
    models_used = sorted({a["model"] for a in pool.audit if a.get("status") == "ok"})

    payload = {
        "title": "Frame Sutra — Round 9: 48-Persona 3-Round Randomized Mixer Review",
        "total_personas": len(personas),
        "rounds_count": 3,
        "groups_per_round": 8,
        "personas_per_group": 6,
        "total_group_debates": 24,
        "total_persona_turns": 144,
        "seeds": ROUND_SEEDS,
        "models_used": models_used,
        "http_429s": http_429s,
        "audit": pool.audit,
        "rounds": rounds,
        "final_synthesis_markdown": final_md,
    }
    OUT_JSON.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    md_doc = (
        "# Frame Sutra — Round 9: 48-Persona 3-Round Randomized Mixer UI Review\n\n"
        f"> **Protocol:** 48 personas shuffled randomly into **8 groups × 6** across **3 rounds** "
        f"(seeds: `{ROUND_SEEDS}`) · **24 debates / 144 persona turns**\n"
        f"> **Models (non-Pro free tier):** `{', '.join(models_used)}` · **HTTP 429s:** `{http_429s}`\n"
        f"> **Raw Artifact:** `docs/review-assets/round9_48persona_3round_mixer.json`\n\n"
        "---\n\n"
        f"{final_md}\n\n"
        "---\n\n"
        "## Appendix: Round-by-Round Merged Ledgers\n\n"
        f"### Round 1 Merged Ledger (seed `{ROUND_SEEDS[0]}`)\n\n{rounds[0]['merged_ledger']}\n\n"
        f"### Round 2 Merged Ledger (seed `{ROUND_SEEDS[1]}`)\n\n{rounds[1]['merged_ledger']}\n\n"
        f"### Round 3 Merged Ledger (seed `{ROUND_SEEDS[2]}`)\n\n{rounds[2]['merged_ledger']}\n"
    )
    OUT_MD.write_text(md_doc, encoding="utf-8")
    print(f"\nDONE! Saved:\n- {OUT_JSON}\n- {OUT_MD}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
