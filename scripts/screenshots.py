#!/usr/bin/env python3
"""Capture crisp high-resolution screenshots of Float v2 production build for README & docs."""

import os
import subprocess
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "screenshots"
PORT = 4175
BASE_URL = f"http://127.0.0.1:{PORT}"
CHROME = os.environ.get("CHROMIUM_PATH", "/usr/bin/google-chrome")


def start_server():
    proc = subprocess.Popen(
        ["node", "scripts/serve.js", "--dist", "--host", "127.0.0.1", "--port", str(PORT)],
        cwd=str(ROOT),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    time.sleep(0.7)
    if proc.poll() is not None:
        raise RuntimeError(f"Preview server failed: {proc.stderr.read().decode()}")
    return proc


def snap(page, name, full_page=True):
    page.mouse.move(1, 1)
    page.evaluate(
        """async () => {
            await document.fonts.ready;
            await Promise.all(Array.from(document.images, img => img.complete ? Promise.resolve() : img.decode().catch(() => {})));
        }"""
    )
    path = OUT / f"{name}.png"
    page.screenshot(path=str(path), full_page=full_page, animations="disabled")
    print(f"  captured {path.relative_to(ROOT)}")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    proc = start_server()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=CHROME if Path(CHROME).exists() else None)
            page = browser.new_page(
                viewport={"width": 1360, "height": 960},
                reduced_motion="reduce",
                locale="en-MY",
                timezone_id="Asia/Kuala_Lumpur",
            )

            # 1. Order Lab (default RB Float + causal drivers + Critic Verified)
            page.goto(BASE_URL, wait_until="networkidle")
            page.get_by_role("heading", name="RB Float", exact=True).wait_for()
            snap(page, "order-lab")

            # 2. Bilingual Bahasa Melayu Checkout Preview
            page.get_by_role("button", name="Preview offer").click()
            page.get_by_role("button", name="Bahasa Melayu").click()
            snap(page, "checkout", full_page=False)

            # Accept offer to populate Activity
            page.get_by_role("button", name="Ya, tambah").click()

            # 3. Drink-Lift Drift Shock + 5-stage Agent Trace (replanning)
            page.get_by_role("button", name="Scenarios").click()
            page.get_by_text("Drink-lift drift shock").click()
            page.locator(".traceList").wait_for()
            page.evaluate("() => window.scrollTo(0, 0)")
            snap(page, "replanning")

            # 4. Growth Studio — Opportunity 2 (Contextual LinUCB Bandit)
            page.get_by_role("link", name="Growth studio").click()
            page.locator(".heroPairCard").wait_for()
            snap(page, "growth-studio-bandit")

            # 5. Growth Studio — Opportunity 3 (Bilingual EN/BM/Manglish VoC Triage + P0 Safety)
            page.get_by_role("button", name="Opp 3 · Bilingual VoC Triage").click()
            page.get_by_role("button", name="P0 Food Safety").click()
            page.locator(".vocDanger").wait_for()
            snap(page, "growth-studio-voc")

            # 6. Local Growth Copilot modal
            page.get_by_role("button", name="Copilot").click()
            page.get_by_role("dialog").locator(".chipBtn").first.click()
            page.locator(".copilotAnswer").wait_for()
            snap(page, "copilot", full_page=False)
            page.get_by_role("button", name="Close").click()

            # 7. Impact & 3-Arm Pilot Feasibility
            page.get_by_role("link", name="Impact").click()
            page.locator(".pilotGrid").wait_for()
            snap(page, "impact")

            # 8. Benchmarks Head-to-Head v2 vs v1
            page.get_by_role("link", name="Benchmarks").click()
            page.locator(".benchTable").wait_for()
            snap(page, "benchmarks")

            # 9. Activity + Online Drift Guardian Telemetry
            page.get_by_role("link", name="Activity").click()
            page.locator(".driftGrid").wait_for()
            snap(page, "activity")

            # 10. Mobile Responsive Order Lab (390x844)
            page.get_by_role("link", name="Order lab").click()
            page.get_by_role("button", name="Scenarios").click()
            page.get_by_text("Classic lunch").click()
            page.set_viewport_size({"width": 390, "height": 844})
            page.evaluate("() => window.scrollTo(0, 0)")
            snap(page, "mobile")

            browser.close()
        print("Captured all 10 Float v2 screenshots successfully.")
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=3)
        except subprocess.TimeoutExpired:
            proc.kill()


if __name__ == "__main__":
    main()
