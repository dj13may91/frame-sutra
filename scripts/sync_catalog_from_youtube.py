#!/usr/bin/env python3
"""Sync live public Frame Sutra (@framesutrastudy) YouTube metadata & Drive PDF links.

Reads public playlists, public videos, ISO-8601 durations, description timestamps,
and canonical Google Drive folder/file PDF links from YouTube Data API v3, then
writes src/data/catalog.generated.json so the UI automatically stays in sync
without hardcoded stale PDF links or outdated chapter counts.

Required env vars (for OAuth refresh):
  YOUTUBE_CLIENT_ID
  YOUTUBE_CLIENT_SECRET
  YOUTUBE_MOTIONPADHAI_REFRESH_TOKEN (or YOUTUBE_FRAMESUTRA_REFRESH_TOKEN)
"""

import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[1]
OUT_PATH = REPO_ROOT / "src" / "data" / "catalog.generated.json"

CH_TITLES_C9 = {
    1: ("orienting-yourself-coordinates", "Orienting Yourself – The Use of Coordinates"),
    2: ("linear-polynomials-relationships", "Linear Polynomials & Relationships"),
    3: ("the-world-of-numbers", "The World of Numbers"),
    4: ("exploring-algebraic-identities", "Exploring Algebraic Identities"),
    5: ("circles", "I'm Up and Down, and Round and Round – Circles"),
    6: ("lines-angles-triangles", "Lines, Angles & Triangles"),
    7: ("probability", "Probability"),
    8: ("sequences-progressions", "Sequences & Progressions"),
    9: ("propositions-converses", "Propositions & Converses"),
    10: ("understanding-data", "Understanding Data"),
    11: ("world-of-algorithms", "World of Algorithms"),
    12: ("quadrilaterals", "Quadrilaterals"),
    13: ("linear-equations-two-variables", "Linear Equations in Two Variables"),
    14: ("surface-area-volume", "Surface Area & Volume"),
}


def urlopen_json_with_retry(req: urllib.request.Request, retries: int = 3) -> dict[str, Any]:
    last_err: Exception | None = None
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception as err:
            last_err = err
            if attempt + 1 < retries:
                time.sleep(2 ** attempt)
    raise RuntimeError(f"YouTube API request failed after {retries} attempts: {last_err}")


def get_access_token() -> str:
    cid = os.environ.get("YOUTUBE_CLIENT_ID", "").strip()
    csec = os.environ.get("YOUTUBE_CLIENT_SECRET", "").strip()
    rtok = (
        os.environ.get("YOUTUBE_FRAMESUTRA_REFRESH_TOKEN", "").strip()
        or os.environ.get("YOUTUBE_MOTIONPADHAI_REFRESH_TOKEN", "").strip()
    )
    if not (cid and csec and rtok):
        raise RuntimeError("Missing YouTube OAuth env vars (YOUTUBE_CLIENT_ID/SECRET/MOTIONPADHAI_REFRESH_TOKEN)")
    data = urllib.parse.urlencode({
        "client_id": cid,
        "client_secret": csec,
        "refresh_token": rtok,
        "grant_type": "refresh_token",
    }).encode("utf-8")
    req = urllib.request.Request("https://oauth2.googleapis.com/token", data=data, method="POST")
    return urlopen_json_with_retry(req)["access_token"]


def yt_get(tok: str, path: str, params: dict[str, Any]) -> dict[str, Any]:
    url = f"https://www.googleapis.com/youtube/v3/{path}?{urllib.parse.urlencode(params)}"
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {tok}"})
    return urlopen_json_with_retry(req)


def parse_iso8601_duration(dur: str) -> int:
    m = re.match(r"^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$", dur or "")
    if not m:
        return 0
    h, mi, s = (int(x) if x else 0 for x in m.groups())
    return h * 3600 + mi * 60 + s


def parse_timestamps(description: str) -> list[dict[str, Any]]:
    marks: list[dict[str, Any]] = []
    seen_secs: set[int] = set()
    for line in (description or "").splitlines():
        m = re.match(r"^\s*(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\s*[-–—|:]?\s*(.+?)\s*$", line)
        if not m:
            continue
        h = int(m.group(1) or 0)
        mi = int(m.group(2))
        s = int(m.group(3))
        sec = h * 3600 + mi * 60 + s
        label = m.group(4).strip(" -–—|:")
        if not label or sec in seen_secs:
            continue
        seen_secs.add(sec)
        entry: dict[str, Any] = {"time_sec": sec, "label": label}
        ex = re.search(r"\b(?:Ex(?:ercise)?\.?\s*)?(\d+\.\d+)\s*(?:,?\s*Q\.?\s*(\d+))?", label, re.I)
        if ex:
            ref = f"{ex.group(1)} Q{ex.group(2)}" if ex.group(2) else ex.group(1)
            entry["exercise_ref"] = ref
        else:
            q_only = re.search(r"\bQuestion\s+(\d+)\b|\bQ\.?\s*(\d+)\b", label, re.I)
            if q_only:
                entry["exercise_ref"] = f"Q{q_only.group(1) or q_only.group(2)}"
        marks.append(entry)
    return marks


def extract_drive_links(description: str) -> list[dict[str, str]]:
    """Extract Drive folder & file links along with context labels from the line."""
    found: list[dict[str, str]] = []
    seen: set[str] = set()
    for line in (description or "").splitlines():
        urls = re.findall(r"https?://drive\.google\.com/[^\s\)\]\">]+", line)
        for u in urls:
            clean = u.rstrip(".,;:")
            if clean in seen:
                continue
            seen.add(clean)
            kind = "folder" if "/drive/folders/" in clean else "file"
            lower = line.lower()
            if "mind" in lower:
                res_type = "mindmap"
                label = "Chapter Mind Map (PDF)"
            elif "worksheet" in lower or "practice" in lower:
                res_type = "worksheet"
                label = "Free Practice Worksheet (PDF)"
            elif "test" in lower or "exam" in lower:
                res_type = "test_pdf"
                label = "Chapter Test Paper (PDF)"
            elif "solution" in lower:
                res_type = "solution_pdf"
                label = "Worked Solutions (PDF)"
            elif kind == "folder":
                res_type = "folder"
                label = "Free Chapter Study Kit (All PDFs)"
            else:
                res_type = "worksheet"
                label = "Chapter Study PDF"
            found.append({"url": clean, "kind": kind, "type": res_type, "label": label})
    return found


def slugify(text: str, fallback: str = "lesson") -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s[:64] or re.sub(r"[^a-z0-9]+", "-", fallback.lower()).strip("-") or "lesson"


def parse_video_meta(title: str, duration_sec: int) -> dict[str, Any] | None:
    """Classify a public @framesutrastudy video into Class, Chapter, Lesson/One-Shot."""
    if "#shorts" in title.lower() or (duration_sec > 0 and duration_sec < 95):
        return None  # Skip Shorts from main lesson catalog

    grade = 10 if re.search(r"\bclass\s*10\b", title, re.I) else 9
    ch_match = re.search(r"\bch(?:apter)?\.?\s*0?(\d{1,2})\b", title, re.I)
    if not ch_match:
        return None
    ch_num = int(ch_match.group(1))

    is_oneshot = bool(re.search(r"one[\s-]*shot", title, re.I))
    l_match = re.search(r"\bL0?(\d{1,2})\b", title, re.I)

    if is_oneshot:
        code = "ONE-SHOT"
        kind = "oneshot"
        order_index = 99
    elif l_match:
        num = int(l_match.group(1))
        code = f"L{num:02d}"
        kind = "lesson"
        order_index = num
    else:
        return None

    # Clean display title (strip trailing "| Class 9 Maths Ch 3 L01" etc.)
    clean_title = re.split(r"\s*\|\s*", title)[0].strip()
    return {
        "grade": grade,
        "chapter_number": ch_num,
        "code": code,
        "kind": kind,
        "order_index": order_index,
        "clean_title": clean_title,
    }


def main() -> int:
    tok = get_access_token()
    ch = yt_get(tok, "channels", {"part": "snippet,contentDetails,statistics", "mine": "true"})["items"][0]
    uploads_pl = ch["contentDetails"]["relatedPlaylists"]["uploads"]

    # Paginate all uploads until nextPageToken is exhausted
    seen_ids: list[str] = []
    seen_set: set[str] = set()
    pt = None
    while True:
        params: dict[str, Any] = {"part": "snippet,status", "playlistId": uploads_pl, "maxResults": 50}
        if pt:
            params["pageToken"] = pt
        res = yt_get(tok, "playlistItems", params)
        for item in res.get("items", []):
            if item.get("status", {}).get("privacyStatus") != "public":
                continue
            vid = item["snippet"]["resourceId"]["videoId"]
            if vid not in seen_set:
                seen_set.add(vid)
                seen_ids.append(vid)
        pt = res.get("nextPageToken")
        if not pt:
            break

    # Hydrate full video details (snippet + contentDetails) in batches of 50
    videos: list[dict[str, Any]] = []
    for i in range(0, len(seen_ids), 50):
        batch = seen_ids[i : i + 50]
        res = yt_get(tok, "videos", {"part": "snippet,contentDetails,status", "id": ",".join(batch)})
        videos.extend(res.get("items", []))

    chapters_map: dict[str, dict[str, Any]] = {}
    lessons_out: list[dict[str, Any]] = []
    chapter_drive_links: dict[str, list[dict[str, str]]] = {}

    for v in videos:
        if v.get("status", {}).get("privacyStatus") != "public":
            continue
        vid = v["id"]
        sn = v["snippet"]
        title = sn.get("title", "")
        desc = sn.get("description", "")
        dur_sec = parse_iso8601_duration(v.get("contentDetails", {}).get("duration", ""))
        meta = parse_video_meta(title, dur_sec)
        if not meta:
            continue

        grade = meta["grade"]
        ch_num = meta["chapter_number"]
        ch_id = f"ch-{ch_num:02d}" if grade == 9 else f"c10-ch-{ch_num:02d}"
        course_id = f"course-c{grade}-maths"

        if ch_id not in chapters_map:
            default_slug, default_title = CH_TITLES_C9.get(
                ch_num, (f"class-{grade}-ch-{ch_num:02d}", f"Chapter {ch_num}")
            )
            chapters_map[ch_id] = {
                "id": ch_id,
                "course_id": course_id,
                "slug": default_slug if grade == 9 else f"c10-{default_slug}",
                "number": ch_num,
                "title": default_title,
                "is_published": True,
            }

        marks = parse_timestamps(desc)
        dlinks = extract_drive_links(desc)
        if dlinks:
            existing_urls = {d["url"] for d in chapter_drive_links.get(ch_id, [])}
            for dl in dlinks:
                if dl["url"] not in existing_urls:
                    chapter_drive_links.setdefault(ch_id, []).append(dl)
                    existing_urls.add(dl["url"])

        lesson_id = f"{ch_id.replace('-', '')}-{'oneshot' if meta['kind'] == 'oneshot' else meta['code'].lower()}"
        lesson_slug = f"{lesson_id}-{slugify(meta['clean_title'], fallback=f'video-{vid[:8]}')}"
        lessons_out.append({
            "id": lesson_id,
            "chapter_id": ch_id,
            "slug": lesson_slug,
            "code": meta["code"],
            "order_index": meta["order_index"],
            "title": meta["clean_title"],
            "duration_sec": dur_sec,
            "youtube_video_id": vid,
            "kind": meta["kind"],
            "chapters_json": marks,
            "published_at": sn.get("publishedAt"),
        })

    # Sort chapters & lessons deterministically
    chapters_list = sorted(chapters_map.values(), key=lambda c: (c["course_id"], c["number"]))
    lessons_out.sort(key=lambda l: (l["chapter_id"], l["order_index"], l["id"]))

    # Build resources list: prefer Drive folder links per chapter (auto-updates when PDFs change in Drive!)
    resources_out: list[dict[str, Any]] = []
    for ch_id, dlinks in sorted(chapter_drive_links.items()):
        folders = [d for d in dlinks if d["kind"] == "folder"]
        files = [d for d in dlinks if d["kind"] == "file"]
        ch_num = chapters_map[ch_id]["number"]
        ch_title = chapters_map[ch_id]["title"]
        if folders:
            # Primary live folder link (always reflects latest PDFs placed in Drive folder)
            f0 = folders[0]
            resources_out.append({
                "id": f"res-{ch_id}-kit-folder",
                "chapter_id": ch_id,
                "title": f"Chapter {ch_num} Free Study Kit (All PDFs)",
                "subtitle": f"Live Google Drive folder with latest Mind Map, Practice Worksheet & Test PDF for {ch_title}",
                "type": "mindmap",
                "access_tier": "free",
                "url": f0["url"],
                "pages_label": "Live Drive Folder · Auto-updated",
            })
        else:
            # Only emit individual Drive file PDFs when no chapter folder link exists yet
            for idx, fl in enumerate(files[:3], start=1):
                resources_out.append({
                    "id": f"res-{ch_id}-file-{idx}",
                    "chapter_id": ch_id,
                    "title": f"Chapter {ch_num} · {fl['label']}",
                    "subtitle": f"Synced automatically from @framesutrastudy Chapter {ch_num} video description",
                    "type": fl["type"] if fl["type"] in ("mindmap", "worksheet", "test_pdf", "solution_pdf") else "worksheet",
                    "access_tier": "free",
                    "url": fl["url"],
                    "pages_label": "Free PDF · Synced",
                })

    payload = {
        "synced_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "channel": {
            "title": ch["snippet"]["title"],
            "handle": ch["snippet"].get("customUrl", "@framesutrastudy"),
            "url": f"https://www.youtube.com/{ch['snippet'].get('customUrl', '@framesutrastudy')}",
            "video_count": int(ch.get("statistics", {}).get("videoCount", 0)),
        },
        "chapters": chapters_list,
        "lessons": lessons_out,
        "resources": resources_out,
    }

    OUT_PATH.write_text(json.dumps(payload, indent=2))
    print(
        f"Synced {OUT_PATH.relative_to(REPO_ROOT)}: "
        f"{len(chapters_list)} live chapters, {len(lessons_out)} live lessons, {len(resources_out)} auto-synced PDF/Drive resources."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
