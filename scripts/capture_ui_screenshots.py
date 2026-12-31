#!/usr/bin/env python3
"""Reusable Playwright screenshot capture for Frame Sutra UI reviews.

Captures Desktop (1440x900) and Mobile (390x844) screenshots of every key route,
plus Dark Mode and Onboarding Dialog, and saves a manifest.json so future persona
reviews can reuse them without recapturing.
"""

import argparse
import json
import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUT = REPO_ROOT / "docs" / "review-assets" / "screenshots"

ROUTES = [
    ("01_home_desktop", "/", 1440, 900, "light", None, True),
    ("01_home_mobile", "/", 390, 844, "light", None, True),
    ("02_classes_desktop", "/classes", 1440, 900, "light", None, True),
    ("02_classes_mobile", "/classes", 390, 844, "light", None, True),
    ("03_chapter_hub_desktop", "/chapter/orienting-yourself-coordinates", 1440, 900, "light", None, True),
    ("03_chapter_hub_mobile", "/chapter/orienting-yourself-coordinates", 390, 844, "light", None, True),
    ("04_chapter_notes_desktop", "/chapter/orienting-yourself-coordinates?tab=notes", 1440, 900, "light", None, True),
    ("05_lesson_player_desktop", "/watch/ch01-l01-why-coordinates", 1440, 900, "light", None, True),
    ("05_lesson_player_mobile", "/watch/ch01-l01-why-coordinates", 390, 844, "light", None, True),
    ("06_tests_desktop", "/tests", 1440, 900, "light", None, True),
    ("07_account_settings_desktop", "/account?tab=settings", 1440, 900, "light", None, True),
    ("08_parents_desktop", "/parents", 1440, 900, "light", None, True),
    ("09_home_dark_desktop", "/", 1440, 900, "dark", None, True),
    ("10_lesson_player_dark_desktop", "/watch/ch01-l01-why-coordinates", 1440, 900, "dark", None, False),
    ("12_home_paper_desktop", "/", 1440, 900, "paper", None, True),
    ("13_lesson_player_paper_desktop", "/watch/ch01-l01-why-coordinates", 1440, 900, "paper", None, False),
]


def wait_for_server(url: str, timeout: float = 25.0) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2) as r:
                if r.status < 500:
                    return True
        except Exception:
            time.sleep(0.4)
    return False


def main() -> int:
    parser = argparse.ArgumentParser(description="Capture Frame Sutra UI screenshots.")
    parser.add_argument("--base-url", default="", help="Use an existing server URL instead of starting Vite")
    parser.add_argument("--out-dir", default=str(DEFAULT_OUT), help="Output directory for PNGs + manifest.json")
    parser.add_argument("--port", type=int, default=4173, help="Local Vite preview/dev port")
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    proc = None
    base_url = args.base_url.rstrip("/")

    if not base_url:
        base_url = f"http://127.0.0.1:{args.port}"
        cmd = ["npx", "vite", "--host", "127.0.0.1", "--port", str(args.port), "--strictPort"]
        proc = subprocess.Popen(
            cmd,
            cwd=str(REPO_ROOT),
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        if not wait_for_server(base_url):
            proc.terminate()
            print(f"ERROR: Vite server did not become ready at {base_url}", file=sys.stderr)
            return 1

    manifest = {
        "captured_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "base_url": base_url,
        "screenshots": [],
    }

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                executable_path="/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None,
            )
            for name, route, width, height, theme_mode, click_selector, full_page in ROUTES:
                ctx = browser.new_context(
                    viewport={"width": width, "height": height},
                    color_scheme="dark" if theme_mode == "dark" else "light",
                )
                page = ctx.new_page()
                page.add_init_script(f"localStorage.setItem('fs-color-scheme', '{theme_mode}');")

                url = f"{base_url}{route}"
                page.goto(url, wait_until="networkidle", timeout=25000)
                page.wait_for_timeout(700)

                if click_selector:
                    try:
                        page.click(click_selector, timeout=3000)
                        page.wait_for_timeout(400)
                    except Exception:
                        pass

                out_path = out_dir / f"{name}.png"
                page.screenshot(path=str(out_path), full_page=full_page)
                title = page.title()
                manifest["screenshots"].append({
                    "name": name,
                    "route": route,
                    "viewport": f"{width}x{height}",
                    "theme": theme_mode,
                    "full_page": full_page,
                    "file": str(out_path.relative_to(REPO_ROOT)),
                    "title": title,
                    "bytes": out_path.stat().st_size,
                })
                print(f"Captured {name}.png ({width}x{height}, {theme_mode}, {out_path.stat().st_size // 1024} KB)")
                ctx.close()

            # Also capture Onboarding Dialog by clicking 'Set up your study plan' or opening via Account -> Edit study plan
            ctx = browser.new_context(viewport={"width": 1440, "height": 900}, color_scheme="light")
            page = ctx.new_page()
            page.goto(f"{base_url}/account?tab=settings", wait_until="networkidle", timeout=25000)
            page.wait_for_timeout(600)
            # Click button containing "Edit study plan" or "study plan"
            clicked = False
            for label in ["Edit study plan", "Set up study plan", "Study plan"]:
                loc = page.get_by_role("button", name=label)
                if loc.count() > 0:
                    loc.first.click()
                    clicked = True
                    break
            if clicked:
                page.wait_for_timeout(500)
                out_path = out_dir / "11_onboarding_dialog_desktop.png"
                page.screenshot(path=str(out_path), full_page=False)
                manifest["screenshots"].append({
                    "name": "11_onboarding_dialog_desktop",
                    "route": "/account?tab=settings (OnboardingDialog)",
                    "viewport": "1440x900",
                    "theme": "light",
                    "full_page": False,
                    "file": str(out_path.relative_to(REPO_ROOT)),
                    "title": page.title(),
                    "bytes": out_path.stat().st_size,
                })
                print(f"Captured 11_onboarding_dialog_desktop.png ({out_path.stat().st_size // 1024} KB)")
            ctx.close()

            browser.close()
    finally:
        if proc is not None:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()

    manifest_path = out_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2))
    print(f"Saved manifest with {len(manifest['screenshots'])} screenshots to {manifest_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
