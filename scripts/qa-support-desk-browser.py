"""Actual frontend and Mongo-backed fixture only; never a hosted service."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
if os.environ.get("COLLEGE_DISPOSABLE_TEST")!="yes":
    raise SystemExit("Disposable fixture only")
BASE="http://127.0.0.1:5000"
out=Path(os.environ.get("QA_SCREENSHOTS","/tmp/college-support-screenshots"))
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ["QA_CHROMIUM_PATH"],args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"])
    try:
        for width,height,name,roll in ((1440,900,"Fictional One",101),(390,844,"Fictional Two",102)):
            errors=[]
            def context():
                ctx=browser.new_context(viewport={"width":width,"height":height})
                ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith(BASE+"/") or r.request.url.startswith("data:") else r.abort())
                page=ctx.new_page();page.on("pageerror",lambda err:errors.append(str(err)))
                return ctx,page
            def menu(page,role,label):
                if width<900: page.get_by_role("button",name=f"Open {role.lower()} navigation").click()
                page.get_by_role("navigation",name=f"{role} workspace navigation").get_by_role("link",name=label,exact=True).click()
            student,sp=context()
            sp.goto(BASE+"/student/support-requests")
            expect(sp.get_by_role("heading",name="Student Login")).to_be_visible()
            sp.locator("#name").fill(name);sp.locator("#rollNum").fill(str(roll));sp.locator("#password").fill("fictional-qa-pass")
            sp.get_by_role("button",name="Login",exact=True).click()
            expect(sp.get_by_role("heading",name="Your learning overview")).to_be_visible(timeout=15000)
            menu(sp,"Student","Support Requests")
            expect(sp.get_by_role("heading",name="My Support Requests")).to_be_visible()
            expect(sp.get_by_text("No support requests yet.")).to_be_visible()
            title="Fictional question "+str(width)
            sp.get_by_label("Category").select_option("Academics")
            sp.get_by_label("Subject",exact=True).fill(title)
            sp.get_by_label("Request details").fill("Fictional question regarding this week's class.")
            posts=[]
            if width==390:
                def lose_create(route):
                    if route.request.method=="POST":
                        upstream=route.fetch();assert upstream.status==201;posts.append(upstream.json()["id"]);route.abort()
                    else:route.continue_()
                sp.route("**/SupportDesk/mine",lose_create)
                sp.get_by_role("button",name="Submit request").click()
                expect(sp.get_by_role("alert")).to_contain_text("Request save not confirmed")
                expect(sp.get_by_role("button",name="Submit request")).to_be_disabled()
                assert len(posts)==1
                sp.unroute("**/SupportDesk/mine",lose_create)
                sp.get_by_role("button",name="Refresh requests").click()
                expect(sp.get_by_text("The previously submitted request was found.")).to_be_visible()
                expect(sp.get_by_role("button",name="Retry same request")).to_have_count(0)
                sp.get_by_role("button",name="Continue").click()
            else:
                with sp.expect_response(lambda r:r.url.endswith("/SupportDesk/mine") and r.request.method=="POST") as recorded:
                    sp.get_by_role("button",name="Submit request").click()
                assert recorded.value.status==201
                expect(sp.get_by_role("status")).to_contain_text("Request submitted")
            sp.reload();expect(sp.get_by_role("heading",name=title,exact=True)).to_be_visible()
            expect(sp.get_by_text("1 / 50 portfolio requests · 1 open")).to_be_visible()
            assert sp.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            admin,ap=context()
            ap.goto(BASE+"/admin/support-requests")
            expect(ap.get_by_role("heading",name="Admin Login")).to_be_visible()
            ap.locator("#adminName").fill("Fictional Admin");ap.locator("#email").fill("admin@example.invalid");ap.locator("#password").fill("fictional-qa-pass")
            ap.get_by_role("button",name="Admin Login").click()
            expect(ap.get_by_role("link",name="Enroll student")).to_be_visible(timeout=15000)
            menu(ap,"Admin","Support Desk")
            expect(ap.get_by_role("heading",name="Student Support Desk")).to_be_visible()
            item=ap.locator("article").filter(has=ap.get_by_role("heading",name=title,exact=True))
            expect(item).to_have_count(1)
            expect(item.get_by_text(name,exact=False)).to_be_visible()
            item.get_by_role("button",name="Respond to request").click()
            expect(item.get_by_role("button",name="Resolve request")).to_be_disabled()
            response=f"Fictional office response for {width}."
            item.get_by_label("Resolution").fill(response)
            item.get_by_role("checkbox").check()
            assert ap.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            ap.screenshot(path=str(out/f"admin-support-{width}.png"),full_page=True)
            if width==390:
                writes=[]
                def lose_resolve(route):
                    if route.request.method=="PUT":
                        upstream=route.fetch();assert upstream.status==200;writes.append(upstream.json()["id"]);route.abort()
                    else:route.continue_()
                ap.route("**/SupportDesk/admin/**",lose_resolve)
                item.get_by_role("button",name="Resolve request").click()
                expect(ap.get_by_role("alert")).to_contain_text("Resolution not confirmed")
                expect(item.get_by_role("button",name="Resolve request")).to_be_disabled()
                assert len(writes)==1
                ap.unroute("**/SupportDesk/admin/**",lose_resolve)
            else:
                with ap.expect_response(lambda r:"/SupportDesk/admin/" in r.url and r.request.method=="PUT") as resolved:
                    item.get_by_role("button",name="Resolve request").click()
                assert resolved.value.status==200
                expect(ap.get_by_role("status")).to_contain_text("Request resolved")
            ap.get_by_label("Filter status").select_option("All")
            item=ap.locator("article").filter(has=ap.get_by_role("heading",name=title,exact=True))
            expect(item.get_by_text(response,exact=True)).to_be_visible()
            expect(item.get_by_role("button",name="Resolve request")).to_have_count(0)
            sp.get_by_role("button",name="Refresh requests").click()
            expect(sp.get_by_text(response,exact=True)).to_be_visible()
            expect(sp.get_by_text("1 / 50 portfolio requests · 0 open")).to_be_visible()
            assert sp.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            sp.screenshot(path=str(out/f"student-support-{width}.png"),full_page=True)
            assert not errors,errors
            student.close();admin.close()
            print(f"{width}x{height}: PASS real student request, admin resolution, own history, refresh persistence, mobile lost-response GET-only recovery, no extra writes or overflow" if width==390 else f"{width}x{height}: PASS real student request, admin resolution, own history, reload, no overflow",flush=True)
    finally:
        browser.close()
