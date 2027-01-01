#!/usr/bin/env python3
"""40-Persona Live Review at High Thinking + 2 Cross-Share Rounds + All-in-the-Same-Room Town Hall.

Evaluates the live deployed Frame Sutra v4 (`https://framesutra.cloud.run`, revision `frame-sutra-00033-jsd`)
across ALL 40 saved personas grouped into 7 cohorts:
  1. 8 Class 9 Students (Boys & Girls, Intelligent & Struggling)
  2. 4 CBSE Maths Teachers
  3. 4 Indian Parents
  4. 6 Media, UX & Social Media Executives
  5. 6 Brand, Theme & Visual Design Heads (Canva, Figma, Google UX, Content Global, Social Media, etc.)
  6. 8 Consumer EdTech, 4G & Visual Craft Pros
  7. 4 Adversarial & Specialist Personas (Tier-3 Varanasi Student, Class 10 Crammer, CBSE Principal, WCAG A11y)

Protocol:
  - Round 1: Blind independent multimodal review of 7 live screenshots (`thinkingLevel: "high"`).
  - Round 2 (Cross-Share #1): Every cohort sees the other 6 cohorts' Round 1 reviews, endorses blind spots,
    pushes back on over-engineering/disagreements, and updates scores/priorities.
  - Round 3 (Cross-Share #2): Every cohort sees all Cross-Share #1 rebuttals, sharpens remaining tensions,
    and locks in non-negotiables vs compromises.
  - Round 4 (All-in-the-Same-Room Town Hall): All 40 personas debate together in one room, resolve clashes,
    track score evolution, and issue a final room vote & ranked P0/P1/P2 roadmap.

Strictly Free-Tier Non-Pro Gemini models only (`$GEMINI_API_KEY`).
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
SHOT_DIR = ASSETS_DIR / "screenshots-v4"

# Strictly Free-Tier Non-Pro models only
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
        max_tokens: int = 4096,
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


def load_cohorts() -> list[dict[str, Any]]:
    stp = json.loads((ASSETS_DIR / "personas.json").read_text())["personas"]
    theme_pros = json.loads((ASSETS_DIR / "theme_personas.json").read_text())["personas"]
    edtech_pros = json.loads((ASSETS_DIR / "edtech_redesign_personas.json").read_text())["personas"]
    extra_4 = json.loads((ASSETS_DIR / "extra_4_personas.json").read_text())["personas"]

    students = [m for m in stp if m["id"].startswith("stu-")]
    teachers = [m for m in stp if m["id"].startswith("tch-")]
    parents = [m for m in stp if m["id"].startswith("par-")]
    media_ux = [m for m in stp if not m["id"].startswith(("stu-", "tch-", "par-"))]

    cohorts = [
        {
            "id": "students_8",
            "title": "8 Class 9 Students (Boys & Girls, Toppers & Struggling)",
            "count": len(students),
            "members": [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in students],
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
            "title": "6 Brand, Theme & Visual Design Heads (Canva, Figma, Google UX, Global Content, Social Media)",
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
            "title": "4 Adversarial & Specialist Personas (Tier-3 Varanasi Student, Class 10 Crammer, CBSE Principal, WCAG A11y)",
            "count": len(extra_4),
            "members": [f"- {m['name']} ({m['group']}, {m['city']}, {m['device']}): {m['profile']}" for m in extra_4],
        },
    ]
    return cohorts


def compact_r1_digest(r1_results: dict[str, dict[str, Any]], exclude_id: str) -> str:
    lines = []
    for cid, item in r1_results.items():
        if cid == exclude_id:
            continue
        resp = item["response"]
        scores = resp.get("scores_10", {})
        issues = resp.get("top_3_friction_issues", [])
        loves = resp.get("top_3_wins", [])
        lines.append(
            f"### {item['title']} (Verdict: {resp.get('verdict', 'N/A')}, Scores: {scores})\n"
            f"- Blunt take: {resp.get('blunt_take', '')}\n"
            f"- Loves: {'; '.join(loves[:3]) if isinstance(loves, list) else loves}\n"
            f"- Friction/Issues: {json.dumps(issues)[:650]}"
        )
    return "\n\n".join(lines)


def compact_r2_digest(r2_results: dict[str, dict[str, Any]], exclude_id: str) -> str:
    lines = []
    for cid, item in r2_results.items():
        if cid == exclude_id:
            continue
        resp = item["response"]
        lines.append(
            f"### {item['title']} (Updated Verdict: {resp.get('updated_verdict', 'N/A')}, Updated Scores: {resp.get('updated_scores_10', {})})\n"
            f"- Endorsed from others: {json.dumps(resp.get('endorsed_from_others', []))[:420]}\n"
            f"- Pushed back on: {json.dumps(resp.get('pushed_back_on', []))[:420]}\n"
            f"- Top 2 priorities now: {json.dumps(resp.get('top_2_priorities', []))[:320]}"
        )
    return "\n\n".join(lines)


def main() -> int:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("ERROR: GEMINI_API_KEY missing", file=sys.stderr)
        return 1

    imgs: list[tuple[str, str]] = []
    for fname, lbl in [
        ("live_home_c9_day.png", "Live v4 Home — Class 9 (Day, Official @framesutrastudy Logo, 'Don't mug it. Frame it.')"),
        ("live_home_c10_day.png", "Live v4 Home — Class 10 Selected (Strict Class Scoping + Coming Soon, Zero Class 9 Leaks)"),
        ("live_home_paper.png", "Live v4 Home — Paper Theme (Warm Parchment + Graph Grid + Red Margin)"),
        ("live_home_night.png", "Live v4 Home — Midnight Night Theme"),
        ("live_profile_progress_day.png", "Live v4 Profile Progress — 2-Column Bento (Chapter Progress + My Notes & Weak Topics + Parent Report)"),
        ("live_tests_day.png", "Live v4 Tests Page — Class 9 | Class 10 Scoped Test Packs"),
        ("live_home_mobile.png", "Live v4 Home — Mobile 390px"),
    ]:
        p = SHOT_DIR / fname
        if p.exists():
            imgs.append((lbl, base64.b64encode(p.read_bytes()).decode("ascii")))
    print(f"Loaded {len(imgs)} fresh live v4 screenshots from {SHOT_DIR}", flush=True)

    cohorts = load_cohorts()
    total_personas = sum(c["count"] for c in cohorts)
    print(f"Loaded {len(cohorts)} cohorts totaling {total_personas} personas", flush=True)

    pool = FreeModelPool(api_key)

    # ── ROUND 1: Blind Independent High-Thinking Review ─────────────────────────
    print("\n=== ROUND 1: Blind Independent High-Thinking Review (7 cohorts / 40 personas) ===", flush=True)
    r1_brief = (
        "You are conducting a BLIND, INDEPENDENT review of the freshly deployed Frame Sutra live website "
        "(`https://framesutra.cloud.run`, revision `frame-sutra-00033-jsd`). Look closely at all 7 live screenshots:\n"
        "- Official `@framesutrastudy` YouTube logo & tagline (`Don't mug it. Frame it.`)\n"
        "- Strict Class 9 vs Class 10 scoping (Class 9 | Class 10 toggle at top of Hero; Class 10 shows Coming Soon with zero Class 9 Targeted Revision leaks)\n"
        "- Day / Paper / Midnight Night themes\n"
        "- New 2-column Bento Profile Progress + My Notes + Weak Topics + Parent Report\n"
        "- Class-scoped `/tests` page & Mobile 390px layout.\n\n"
        "Be honest, concrete, and skeptical. Name exact UI elements you see in the screenshots."
    )

    def run_r1(cohort: dict[str, Any]) -> tuple[str, dict[str, Any]]:
        sys_prompt = (
            f"You are simulating the '{cohort['title']}' cohort ({cohort['count']} personas) for Round 1 (Blind Review). "
            "Return ONLY valid JSON matching this schema:\n"
            '{"cohort_id": "...", "verdict": "SHIP_READY | MINOR_POLISH | NEEDS_WORK", '
            '"blunt_take": "2-3 direct sentences grounded in the screenshots", '
            '"scores_10": {"clarity_and_hierarchy": number, "class_scoping_and_flow": number, "brand_and_themes": number, "profile_and_notes_ux": number, "retention_and_trust": number}, '
            '"top_3_wins": ["...", "...", "..."], '
            '"top_3_friction_issues": [{"severity": "P0|P1|P2", "issue": "...", "who_is_hurt": "...", "concrete_fix": "..."}]}'
        )
        user_prompt = "Cohort Members:\n" + "\n".join(cohort["members"]) + f"\n\n{r1_brief}"
        data, model = pool.call(sys_prompt, user_prompt, imgs, f"r1_{cohort['id']}", want_json=True)
        print(f"  [R1 ok] {cohort['id']} via {model} -> {data.get('verdict', '?')}", flush=True)
        return cohort["id"], {"id": cohort["id"], "title": cohort["title"], "count": cohort["count"], "model": model, "response": data}

    r1_results: dict[str, dict[str, Any]] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
        for cid, res in ex.map(run_r1, cohorts):
            r1_results[cid] = res

    # ── ROUND 2: Cross-Share #1 ─────────────────────────────────────────────────
    print("\n=== ROUND 2: Cross-Share #1 (Every cohort reacts to the other 6 cohorts) ===", flush=True)

    def run_r2(cohort: dict[str, Any]) -> tuple[str, dict[str, Any]]:
        cid = cohort["id"]
        own_r1 = r1_results[cid]["response"]
        others_digest = compact_r1_digest(r1_results, exclude_id=cid)
        sys_prompt = (
            f"You are the '{cohort['title']}' cohort in CROSS-SHARE ROUND 1. "
            "You just read the blind Round 1 reviews from the other 6 cohorts. "
            "Think deeply: where did another group catch a real blind spot you missed? Where is another group "
            "over-engineering, out of touch with real Indian students/parents, or contradicting your needs? "
            "Return ONLY valid JSON:\n"
            '{"cohort_id": "...", "updated_verdict": "SHIP_READY | MINOR_POLISH | NEEDS_WORK", '
            '"updated_scores_10": {"clarity_and_hierarchy": number, "class_scoping_and_flow": number, "brand_and_themes": number, "profile_and_notes_ux": number, "retention_and_trust": number}, '
            '"score_shift_reason": "1-2 sentences explaining why scores moved or stayed firm", '
            '"endorsed_from_others": [{"from_cohort": "...", "point": "...", "why_we_agree": "..."}], '
            '"pushed_back_on": [{"from_cohort": "...", "point": "...", "why_we_disagree": "..."}], '
            '"top_2_priorities": ["...", "..."]}'
        )
        user_prompt = (
            "Your Cohort:\n" + "\n".join(cohort["members"])
            + f"\n\nYour Round 1 Review:\n{json.dumps(own_r1, indent=2)[:2500]}"
            + f"\n\nOther 6 Cohorts' Round 1 Reviews:\n{others_digest}"
        )
        data, model = pool.call(sys_prompt, user_prompt, [], f"r2_xshare1_{cid}", want_json=True)
        print(f"  [R2 ok] {cid} via {model} -> {data.get('updated_verdict', '?')}", flush=True)
        return cid, {"id": cid, "title": cohort["title"], "model": model, "response": data}

    r2_results: dict[str, dict[str, Any]] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
        for cid, res in ex.map(run_r2, cohorts):
            r2_results[cid] = res

    # ── ROUND 3: Cross-Share #2 ─────────────────────────────────────────────────
    print("\n=== ROUND 3: Cross-Share #2 (Second cross-share: rebuttals & convergence) ===", flush=True)

    def run_r3(cohort: dict[str, Any]) -> tuple[str, dict[str, Any]]:
        cid = cohort["id"]
        own_r2 = r2_results[cid]["response"]
        others_r2 = compact_r2_digest(r2_results, exclude_id=cid)
        sys_prompt = (
            f"You are the '{cohort['title']}' cohort in CROSS-SHARE ROUND 2 (final cross-share before everyone enters the same room). "
            "You now see how all other 6 cohorts reacted, endorsed, and pushed back in Cross-Share #1. "
            "Respond to any pushbacks aimed at your ideas, concede where warranted, and lock in your final pre-Town-Hall stance. "
            "Return ONLY valid JSON:\n"
            '{"cohort_id": "...", "final_pre_room_verdict": "SHIP_READY | MINOR_POLISH | NEEDS_WORK", '
            '"final_scores_10": {"clarity_and_hierarchy": number, "class_scoping_and_flow": number, "brand_and_themes": number, "profile_and_notes_ux": number, "retention_and_trust": number}, '
            '"rebuttal_or_concession": "2-3 direct sentences responding to other cohorts", '
            '"non_negotiables": ["...", "..."], '
            '"willing_to_compromise_on": ["..."], '
            '"one_thing_we_will_fight_for_in_townhall": "..."}'
        )
        user_prompt = (
            "Your Cohort:\n" + "\n".join(cohort["members"])
            + f"\n\nYour Cross-Share #1 Position:\n{json.dumps(own_r2, indent=2)[:2200]}"
            + f"\n\nOther 6 Cohorts' Cross-Share #1 Positions:\n{others_r2}"
        )
        data, model = pool.call(sys_prompt, user_prompt, [], f"r3_xshare2_{cid}", want_json=True)
        print(f"  [R3 ok] {cid} via {model} -> {data.get('final_pre_room_verdict', '?')}", flush=True)
        return cid, {"id": cid, "title": cohort["title"], "model": model, "response": data}

    r3_results: dict[str, dict[str, Any]] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
        for cid, res in ex.map(run_r3, cohorts):
            r3_results[cid] = res

    # ── ROUND 4: All-in-the-Same-Room Town Hall ─────────────────────────────────
    print("\n=== ROUND 4: All-in-the-Same-Room Town Hall (All 40 Personas Together) ===", flush=True)
    r3_summary_for_room = {
        cid: {
            "cohort": r3_results[cid]["title"],
            "r1_verdict": r1_results[cid]["response"].get("verdict"),
            "r1_scores": r1_results[cid]["response"].get("scores_10"),
            "r2_verdict": r2_results[cid]["response"].get("updated_verdict"),
            "r2_scores": r2_results[cid]["response"].get("updated_scores_10"),
            "r3_verdict": r3_results[cid]["response"].get("final_pre_room_verdict"),
            "r3_scores": r3_results[cid]["response"].get("final_scores_10"),
            "rebuttal_or_concession": r3_results[cid]["response"].get("rebuttal_or_concession"),
            "non_negotiables": r3_results[cid]["response"].get("non_negotiables"),
            "fight_for": r3_results[cid]["response"].get("one_thing_we_will_fight_for_in_townhall"),
        }
        for cid in r3_results
    }

    townhall_sys = (
        "You are moderating the FINAL ALL-IN-THE-SAME-ROOM TOWN HALL for Frame Sutra v4 (`https://framesutra.cloud.run`), "
        "with ALL 40 personas from all 7 cohorts sitting together in one room after 1 blind review + 2 cross-share rounds.\n"
        "Produce a crisp, vivid, deeply reasoned Markdown report (approx 900–1200 words) with these exact sections:\n"
        "1. **Room Verdict & Score Evolution Table** — Markdown table showing each of the 7 cohorts' average score (out of 10) across Round 1 (Blind) -> Cross-Share #1 -> Cross-Share #2 -> Final Town Hall Verdict.\n"
        "2. **Inside the Room: The 4 Sharpest Live Clashes & How They Resolved** — Short, realistic named-persona exchanges (e.g., Rohan Verma vs. Devon Park, Class 10 Crammer vs. CBSE Principal, Indian Parent vs. EdTech Growth Pro, WCAG Architect vs. Social Media Manager) showing what shifted when everyone was in the same room.\n"
        "3. **Unanimous Consensus Wins (Do NOT Touch)** — What all 40 personas agreed is working at a world-class level.\n"
        "4. **Final Room-Approved Action Backlog (Ranked P0 / P1 / P2)** — Only the fixes that survived BOTH cross-shares and the live room vote, with who championed it, who endorsed it, and exact UX/retention impact.\n"
        "5. **Rejected / Deferred Ideas (Killed in the Room)** — Good-sounding ideas from Round 1 that were voted down during Cross-Share #1/#2 because they would bloat or hurt real Class 9–10 students.\n"
        "6. **Final Town Hall Vote (out of 40 personas)** — Exact Ship Ready / Minor Polish / Hold vote breakdown and final recommendation."
    )
    townhall_md, th_model = pool.call(
        townhall_sys,
        f"All 7 Cohorts' Trajectory (R1 -> Cross-Share #1 -> Cross-Share #2):\n{json.dumps(r3_summary_for_room, indent=2)[:24000]}",
        [],
        "r4_all_in_same_room_townhall",
        want_json=False,
        max_tokens=5000,
    )
    print(f"  [R4 ok] Town Hall complete via {th_model}", flush=True)

    rate_limited = sum(1 for row in pool.audit if row["status"] == "rate_limited_429")
    out_json = ASSETS_DIR / "round4_40persona_cross_share_townhall.json"
    out_json.write_text(
        json.dumps(
            {
                "live_url": "https://framesutra.cloud.run",
                "revision": "frame-sutra-00033-jsd",
                "total_personas": total_personas,
                "round1_blind": r1_results,
                "round2_cross_share_1": r2_results,
                "round3_cross_share_2": r3_results,
                "round4_town_hall_md": townhall_md,
                "rate_limited_attempts": rate_limited,
                "audit": pool.audit,
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    md_lines = [
        "# Frame Sutra v4 — 40-Persona High-Thinking Review, 2× Cross-Share & All-in-the-Same-Room Town Hall",
        "",
        f"> **Live Target:** `https://framesutra.cloud.run` (Revision `frame-sutra-00033-jsd`)  ",
        f"> **Panel:** All **{total_personas} saved personas** across **7 cohorts** (8 Students, 4 Teachers, 4 Parents, 6 Media/UX Execs, 6 Brand/Theme Heads, 8 EdTech/Visual Craft Pros, 4 Adversarial Specialists)  ",
        "> **Protocol:** Round 1 Blind Review (`thinkingLevel: \"high\"`) → Round 2 Cross-Share #1 → Round 3 Cross-Share #2 → Round 4 All-in-the-Same-Room Town Hall  ",
        f"> **Rate-Limit Audit:** `{rate_limited}` HTTP 429 attempts (0 cohorts dropped; 100% Free-Tier Non-Pro Gemini models)",
        "",
        townhall_md,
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

    out_md = REPO_ROOT / "docs" / "40PERSONA_CROSS_SHARE_TOWNHALL_REPORT.md"
    out_md.write_text("\n".join(md_lines), encoding="utf-8")
    print(f"\nSaved:\n  - {out_json}\n  - {out_md}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
