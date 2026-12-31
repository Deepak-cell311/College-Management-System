"""Read-only browser checks on the local static demo; outbound requests are blocked."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
if os.environ.get("COLLEGE_DISPOSABLE_TEST") != "yes":
    raise SystemExit("Local disposable QA only")
BASE="http://127.0.0.1:5000"
screens=os.environ.get("COLLEGE_QA_SCREENSHOTS")
def no_overflow(page):
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2"), page.evaluate("({scroll:document.documentElement.scrollWidth,width:innerWidth})")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ["QA_CHROMIUM_PATH"],args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"])
    for width in [320,390,1440]:
        context=browser.new_context(viewport={"width":width,"height":900},is_mobile=width<600,has_touch=width<600)
        api=[]
        context.route("**/*",lambda route: route.continue_() if route.request.url.startswith(BASE+"/") and route.request.resource_type not in ("xhr","fetch") else (api.append(route.request.resource_type),route.abort()))
        page=context.new_page()
        errors=[]
        page.on("pageerror",lambda err:errors.append(str(err)))
        page.goto(BASE+"/dashboard")
        expect(page.get_by_role("link",name="Explore demo")).to_be_visible()
        page.get_by_role("link",name="Explore demo").click()
        expect(page.get_by_role("heading",name="Explore a fictional campus")).to_be_visible()
        expect(page.get_by_text("Showing 1–12 of 100")).to_be_visible()
        no_overflow(page)
        if screens and width==390:page.screenshot(path=str(Path(screens)/"college-demo-mobile-admin.png"))
        # All pages are reachable, including the last four students.
        for _ in range(8):page.get_by_role("button",name="Next",exact=True).click()
        expect(page.get_by_text("Showing 97–100 of 100")).to_be_visible()
        expect(page.get_by_role("heading",name="Demo Student 100")).to_be_visible()
        page.get_by_role("searchbox",name="Search students").fill("demo student 001")
        expect(page.get_by_text("Showing 1–1 of 1")).to_be_visible()
        page.get_by_text("View details",exact=True).click()
        expect(page.get_by_text("Programming Fundamentals: 62 marks",exact=False)).to_be_visible()
        for label in ["Teachers","Administrators","Subjects","Notices","Fee schedule","Simulated receipts","Student requests"]:
            page.get_by_role("button",name=label+" 50",exact=True).click()
            expect(page.get_by_text("Showing 1–12 of 50")).to_be_visible()
            no_overflow(page)
        page.get_by_role("button",name="Teacher demo").click()
        expect(page.get_by_role("combobox",name="Demo teacher")).to_have_value("teacher-001")
        expect(page.get_by_text("Showing 1–10 of 10")).to_be_visible()
        page.get_by_role("combobox",name="Demo teacher").select_option("teacher-050")
        expect(page.get_by_role("heading",name="Demo Student 100")).to_be_visible()
        no_overflow(page)
        if screens and width==390:page.screenshot(path=str(Path(screens)/"college-demo-mobile-teacher.png"))
        page.get_by_role("button",name="Student demo").click()
        expect(page.get_by_role("combobox",name="Demo student")).to_have_value("student-001")
        page.get_by_role("combobox",name="Demo student").select_option("student-100")
        expect(page.get_by_text("Showing 1–5 of 5")).to_be_visible()
        page.get_by_role("button",name="Fee schedule",exact=True).click()
        expect(page.get_by_text("Showing 1–5 of 5")).to_be_visible()
        no_overflow(page)
        if screens and width==390:page.screenshot(path=str(Path(screens)/"college-demo-mobile-student.png"))
        page.reload()
        expect(page.get_by_role("heading",name="Explore a fictional campus")).to_be_visible()
        assert page.evaluate("localStorage.length===0 && sessionStorage.length===0"),"Demo must not create user sessions"
        assert not api,api
        assert not errors,errors
        print(f"PASS {width}px synthetic demo: directory pagination/search/details, 50-record categories, 50 teacher & 100 student selections, no live network, no session writes, no overflow")
        context.close()
    browser.close()
