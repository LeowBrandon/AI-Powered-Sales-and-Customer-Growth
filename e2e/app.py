#!/usr/bin/env python3
"""End-to-end Playwright browser verification suite for Float v2."""

import os
import subprocess
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent.parent
PORT = 4173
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
        raise RuntimeError(f"Preview server exited early: {proc.stderr.read().decode()}")
    return proc


def run_tests():
    proc = start_server()
    errors = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=CHROME if Path(CHROME).exists() else None)
            context = browser.new_context(viewport={"width": 1360, "height": 900}, reduced_motion="reduce")
            page = context.new_page()
            page.on("pageerror", lambda err: errors.append(f"pageerror: {err}"))
            page.on(
                "console",
                lambda msg: errors.append(f"console.{msg.type}: {msg.text}")
                if msg.type == "error"
                else None,
            )

            # 1. Starter Order Lab, Causal Drivers, Stockout & Drift Replanning
            page.goto(BASE_URL, wait_until="networkidle")
            expect(page.get_by_role("heading", name="RB Float", exact=True)).to_be_visible()
            expect(page.locator(".drivers")).to_contain_text("Top causal drivers")

            # Toggle Drink Drift Shock live
            page.get_by_role("button", name="Simulate Drift").click()
            expect(page.locator(".traceList")).to_contain_text("DriftGuardian")
            expect(page.get_by_role("heading", name="RB Float", exact=True)).to_have_count(0)
            page.get_by_role("button", name="Drink Drift Active").click()
            expect(page.get_by_role("heading", name="RB Float", exact=True)).to_be_visible()

            # Stockout + tight budget hold
            page.get_by_role("button", name="Constraints").click()
            page.get_by_label("RB Float", exact=True).check()
            page.get_by_role("button", name="Done").click()
            expect(page.get_by_role("heading", name="RB Float", exact=True)).to_have_count(0)

            page.get_by_role("button", name="Constraints").click()
            page.get_by_label("Maximum add-on price").fill("0")
            page.get_by_label("Maximum add-on price").dispatch_event("input")
            page.get_by_role("button", name="Done").click()
            expect(page.get_by_role("heading", name="No offer", exact=True)).to_be_visible()
            page.get_by_role("button", name="Log decision").click()

            # Reset via Scenarios -> Classic lunch, test bilingual BM checkout & Activity
            page.get_by_role("button", name="Scenarios").click()
            page.get_by_text("Classic lunch").click()
            expect(page.get_by_role("heading", name="RB Float", exact=True)).to_be_visible()
            page.get_by_role("button", name="Preview offer").click()
            page.get_by_role("button", name="Bahasa Melayu").click()
            expect(page.get_by_role("dialog")).to_contain_text("RM 31.70")
            page.get_by_role("button", name="Ya, tambah").click()

            page.get_by_role("link", name="Activity").click()
            page.reload(wait_until="networkidle")
            expect(page.locator(".activity")).to_have_count(2)
            expect(page.locator(".activity").first).to_contain_text("Accepted")

            # 2. Growth Studio — Opp 2 Hero Bandit & Opp 3 Bilingual VoC
            page.get_by_role("link", name="Growth studio").click()
            expect(page.get_by_role("heading", name="Growth studio")).to_be_visible()
            page.get_by_role("button", name="Rainy / Cool").click()
            page.get_by_role("button", name="Drive-Thru").click()
            expect(page.locator(".heroPairCard")).to_be_visible()

            page.get_by_role("button", name="Opp 3 · Bilingual VoC Triage").click()
            expect(page.locator(".vocResult")).to_contain_text("Wait Time & App Pickup")
            page.get_by_role("button", name="P0 Food Safety").click()
            expect(page.locator(".vocResult")).to_contain_text("P0 Safety")
            expect(page.locator(".vocResult")).to_contain_text("Food Safety & Hygiene")

            # 3. Local Growth Copilot modal
            page.get_by_role("button", name="Copilot").click()
            page.get_by_role("dialog").locator(".chipBtn").first.click()
            expect(page.locator(".copilotAnswer")).to_contain_text("Agent Decision")
            page.get_by_role("button", name="Load in Order Lab").click()
            expect(page.get_by_role("heading", name="Order lab")).to_be_visible()

            # 4. Impact simulator & 3-Arm Pilot Power
            page.get_by_role("link", name="Impact").click()
            expect(page.locator(".stats")).to_contain_text("RM 321,600")
            page.get_by_role("button", name="Weak lift").click()
            expect(page.locator(".stats")).to_contain_text("−RM 41,280")
            expect(page.locator(".pilotResult").first).to_contain_text("Below the investment hurdle")
            page.get_by_role("button", name="Delivery mix (30%)").click()
            expect(page.locator(".stats")).to_be_visible()

            # 5. Benchmarks head-to-head v2 vs v1
            page.get_by_role("link", name="Benchmarks").click()
            expect(page.locator(".benchTable")).to_contain_text("Float v2 Full")
            expect(page.locator(".benchTable")).to_contain_text("Float v1")
            expect(page.locator(".svgChart")).to_have_count(3)

            # 6. Zero horizontal overflow across all 5 routes & 8 breakpoints
            for link in ["Order lab", "Growth studio", "Impact", "Benchmarks", "Activity"]:
                page.get_by_role("link", name=link).click()
                for width in [320, 360, 390, 420, 768, 980, 1024, 1440]:
                    page.set_viewport_size({"width": width, "height": 820})
                    overflow = page.evaluate(
                        "() => document.documentElement.scrollWidth - window.innerWidth"
                    )
                    assert overflow <= 0, f"Horizontal overflow {overflow}px on {link} @ {width}px"

            # 7. Verify standalone offline portable HTML works via file:// URL
            portable_url = (ROOT / "dist" / "Float-v2.html").as_uri()
            page.set_viewport_size({"width": 1280, "height": 840})
            page.goto(portable_url, wait_until="load")
            expect(page.get_by_role("heading", name="RB Float", exact=True)).to_be_visible()

            browser.close()

        if errors:
            raise AssertionError("Browser errors detected:\n" + "\n".join(errors))
        print("PASS: All Float v2 E2E flows, overflow checks (5 pages x 8 widths), and portable HTML passed with 0 errors!")
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=3)
        except subprocess.TimeoutExpired:
            proc.kill()


if __name__ == "__main__":
    run_tests()
