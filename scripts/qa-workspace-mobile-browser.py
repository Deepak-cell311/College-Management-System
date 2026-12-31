"""Authenticated browser tests for a locally seeded disposable demo DB.
Requires the local API + built frontend to be served at 127.0.0.1:5000.
Optional original build at 127.0.0.1:5001 for before/after comparison.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

if os.environ.get("COLLEGE_DISPOSABLE_TEST") != "yes":
    raise SystemExit("Local disposable QA only")
BASE="http://127.0.0.1:5000"
OLD="http://127.0.0.1:5001"
screens=os.environ.get("COLLEGE_QA_SCREENSHOTS")
def bounds(page):
    return page.evaluate("({scroll:document.documentElement.scrollWidth,width:innerWidth})")
def check(page):
    size=bounds(page)
    assert size["scroll"]<=size["width"]+2,size
def shot(page,name):
    if screens:page.screenshot(path=str(Path(screens)/name))
def login(page,role,base=BASE,old=False):
    page.goto(base+"/"+role+"Login")
    expect(page.get_by_role("heading",name=role.title()+" Login")).to_be_visible()
    if not old:expect(page.locator("#password")).to_have_attribute("type","password")
    if role=="admin":
        page.locator("#adminName").fill("Demo Administrator 01")
        page.locator("#email").fill("demo-admin-01@example.invalid")
    elif role=="teacher":
        page.locator("#name").fill("Demo Teacher 01")
        page.locator("#email").fill("demo-teacher-01@example.invalid")
    else:
        page.locator("#name").fill("Demo Student 001")
        page.locator("#rollNum").fill("1001")
    page.locator("#password").fill(os.environ["COLLEGE_DEMO_"+role.upper()+"_PASSWORD"])
    page.get_by_role("button",name="Admin Login" if role=="admin" else "Login",exact=True).click()
    expect(page.get_by_role("heading",name={"admin":"Dashboard Overview","teacher":"Welcome to the Teacher Dashboard","student":"Your learning overview"}[role]) if role!="student" or not old else page.get_by_text("Total Students",exact=True)).to_be_visible()
def context(browser,width=390):
    c=browser.new_context(viewport={"width":width,"height":844},is_mobile=width<600,has_touch=width<600)
    c.route("**/*",lambda route: route.continue_() if route.request.url.startswith((BASE+"/",OLD+"/","data:")) else route.abort())
    return c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ["QA_CHROMIUM_PATH"],args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"])
    if os.environ.get("COLLEGE_QA_BASELINE")=="yes":
        for role in ["teacher","student"]:
            c=context(b);page=c.new_page()
            page.goto(OLD+"/"+role+"Login")
            expect(page.get_by_role("heading",name=role.title()+" Login")).to_be_visible()
            print(f"BASELINE {role} password input type: {page.locator('#password').get_attribute('type')}")
            login(page,role,OLD,True)
            if role=="student":
                page.goto(OLD+"/student/attendance")
                expect(page.get_by_text("Overall percentage is",exact=False)).to_be_visible()
            print(f"BASELINE {role} 390px document width: {bounds(page)}")
            shot(page,f"college-before-{role}.png")
            c.close()
    for role in ["admin","teacher","student"]:
        c=context(b);page=c.new_page()
        failures=[];page.on("pageerror",lambda err:failures.append(str(err)))
        login(page,role)
        if role=="admin":expect(page.locator(".workspace-metric").filter(has_text="Total Students")).to_contain_text("100")
        if role=="student":expect(page.locator(".workspace-metric").filter(has_text="Total Students")).to_contain_text("10")
        check(page);shot(page,f"college-after-{role}.png")
        button=page.get_by_role("button",name=f"Open {role} navigation")
        button.click()
        dialog=page.get_by_role("dialog",name=f"{role.title()} navigation")
        expect(dialog).to_be_visible()
        page.keyboard.press("Escape")
        expect(dialog).not_to_be_visible()
        expect(button).to_be_focused()
        button.click()
        if role=="admin":
            expect(page.get_by_role("heading",name="Dashboard Overview")).to_be_visible()
            dialog.get_by_role("link",name="Students",exact=True).click()
            expect(page.get_by_text("Showing 1–12 of 100")).to_be_visible()
            page.get_by_label("Search students").fill("Demo Student 100")
            expect(page.get_by_text("Showing 1–1 of 1")).to_be_visible()
            expect(page.get_by_role("heading",name="Demo Student 100")).to_be_visible()
            check(page);shot(page,"college-after-student-directory.png")
            button.click();dialog.get_by_role("link",name="Teachers",exact=True).click()
            expect(page.get_by_text("Showing 1–12 of 50")).to_be_visible()
            check(page)
            button.click();dialog.get_by_role("link",name="Subjects",exact=True).click()
            expect(page.get_by_text("Showing 1–12 of 50")).to_be_visible()
            check(page)
            button.click();dialog.get_by_role("link",name="Notices",exact=True).click()
            expect(page.get_by_role("heading",name="Notice Board")).to_be_visible()
            expect(page.get_by_text("Orientation schedule",exact=False).first).to_be_visible()
            check(page)
        elif role=="teacher":
            dialog.get_by_role("link",name="Attendance",exact=True).click()
            expect(page.get_by_text("Demo Student 001",exact=True)).to_be_visible()
            expect(page.get_by_role("checkbox")).to_have_count(10)
            page.get_by_role("button",name="Mark All Present").click()
            expect(page.get_by_text("10 present · 0 absent")).to_be_visible()
            check(page);shot(page,"college-after-teacher-roster.png")
            button.click();dialog.get_by_role("link",name="Schedule",exact=True).click()
            expect(page.get_by_text("Changes are temporary",exact=False)).to_be_visible()
            check(page)
        else:
            dialog.get_by_role("link",name="Attendance",exact=True).click()
            expect(page.get_by_text("Showing 1–12 of 40")).to_be_visible()
            check(page);shot(page,"college-after-student-attendance.png")
            page.get_by_role("button",name="Marks",exact=True).click()
            expect(page.get_by_text("Showing 1–5 of 5")).to_be_visible()
            check(page)
            button.click();dialog.get_by_role("link",name="Subjects",exact=True).click()
            expect(page.get_by_role("heading",name="Programming Fundamentals")).to_be_visible()
            check(page)
            button.click();dialog.get_by_role("link",name="Fees Detail",exact=True).click()
            expect(page.get_by_text("Tuition",exact=True)).to_be_visible()
            check(page)
        assert not failures,failures
        print(f"PASS {role}: real login, keyboard drawer, synthetic seeded records and 390px page width {bounds(page)}")
        c.close()
    b.close()
