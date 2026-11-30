#!/usr/bin/env python3
"""Real-browser test (optional). Needs: pip install playwright && playwright install chromium

Runs dist/steersight.html in headless Chromium with a FAKE webcam and drives the real page:
header buttons, card visibility, camera start, Studio / Filters / Paint / Explore, keyboard and
mouse input, snapshot and recording downloads, layout at several window sizes. Screenshots are
saved to the folder given as the first argument (default /tmp/shots).

Limits: the MediaPipe models and fonts are not reachable offline, so hand/face landmarks are injected
by the test; three.js is replaced by a permissive stand-in, so 3D output is NOT rendered or checked.

Usage: python build.py && python tests/browser_test.py [screenshot_dir]
"""
import functools
import http.server
import pathlib
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path("/tmp/shots")
SHOTS.mkdir(parents=True, exist_ok=True)

THREE_STUB = (ROOT / "tests" / "three_stub.js").read_text()

# a cartoon face under the filters, placed exactly where the injected landmarks are
FAKE_FACE = """
(()=>{
 const L=Array.from({length:478},()=>({x:.5,y:.5}));
 Object.assign(L,{10:{x:.5,y:.26},152:{x:.5,y:.76},33:{x:.6,y:.46},263:{x:.4,y:.46},1:{x:.5,y:.56},13:{x:.5,y:.645},14:{x:.5,y:.65},
  61:{x:.44,y:.66},291:{x:.56,y:.66},234:{x:.33,y:.52},454:{x:.67,y:.52},468:{x:.57,y:.46},473:{x:.43,y:.46}});
 window.__L=L; FACE=L; window.__stCam=stCam; window.__fi=setInterval(()=>{FACEt=performance.now()},40);
 const P=i=>[(1-__L[i].x)*SW,__L[i].y*SH];
 stCam=function(){
  sx.fillStyle='#34414f';sx.fillRect(0,0,SW,SH);
  const t=P(10),c=P(152),w=Math.hypot(...[0,1].map(k=>P(234)[k]-P(454)[k]));
  sx.fillStyle='#e9b996';sx.beginPath();sx.ellipse((t[0]+c[0])/2,(t[1]+c[1])/2,w/2,Math.hypot(t[0]-c[0],t[1]-c[1])/2,0,0,6.2832);sx.fill();
  sx.fillStyle='#fff';for(const i of[33,263]){const p=P(i);sx.beginPath();sx.ellipse(p[0],p[1],14,8,0,0,6.2832);sx.fill()}
  sx.fillStyle='#3a2a1a';for(const i of[468,473]){const p=P(i);sx.beginPath();sx.arc(p[0],p[1],6,0,6.2832);sx.fill()}
  sx.fillStyle='#c98f6e';const n=P(1);sx.beginPath();sx.ellipse(n[0],n[1],9,7,0,0,6.2832);sx.fill();
  const m1=P(13),m2=P(14),op=Math.hypot(m1[0]-m2[0],m1[1]-m2[1]);sx.fillStyle='#8a2f3a';sx.beginPath();sx.ellipse((m1[0]+m2[0])/2,(m1[1]+m2[1])/2,20,Math.max(2,op/2),0,0,6.2832);sx.fill();
  return true}
})()
"""

failures = []


def check(cond, msg):
    print(("  ok    " if cond else "  FAIL  ") + msg)
    if not cond:
        failures.append(msg)


def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT / "dist"))
    handler.log_message = lambda *a, **k: None
    srv = socketserver.TCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def main():
    srv = serve()
    url = f"http://127.0.0.1:{srv.server_address[1]}/steersight.html"
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"])
        ctx = browser.new_context(viewport={"width": 1366, "height": 800}, permissions=["camera"], accept_downloads=True)
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text and "net::ERR" not in m.text else None)
        page.route("**/cdnjs.cloudflare.com/**", lambda r: r.fulfill(status=200, content_type="application/javascript", body=THREE_STUB))
        page.route("**/fonts.googleapis.com/**", lambda r: r.fulfill(status=200, content_type="text/css", body=""))
        page.route("**/fonts.gstatic.com/**", lambda r: r.abort())
        page.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        page.route("**/storage.googleapis.com/**", lambda r: r.abort())
        page.goto(url)
        page.wait_for_timeout(600)
        ev = page.evaluate
        vis = lambda sel: page.is_visible(sel)

        print("Header and Drive")
        check(page.locator(".seg button").count() == 5, "five mode buttons in the header")
        check(page.locator("[data-logo] svg").count() == 2, "logo rendered twice (header + start screen)")
        check(ev("MODE") == "drive" and vis("#gl") and not vis("#stu"), "starts in Drive with the 3D canvas")
        check(vis("#tsp") and vis("#pz") and not vis("#fFx") and not vis("#sFx") and not vis("#eAr"), "only Drive panels are visible at start")
        page.screenshot(path=str(SHOTS / "01-drive-start.png"))
        page.click("#go")
        page.wait_for_timeout(1500)
        check("could not load" in ev("$('#mp').textContent"), "offline model failure is reported cleanly (no crash)")
        check(ev("useCam") is False, "camera stays flagged off when models fail")
        page.click("#kb")
        page.keyboard.down("d")
        page.wait_for_timeout(900)
        page.keyboard.up("d")
        check(ev("Math.abs(px)") > 0.5, "keyboard steering moves the car")
        check(ev("score") > 0 and ev("sp") > 20, "game is running (score and speed)")
        page.keyboard.press("Space")
        check(ev("manual") is True, "Space pauses")
        page.keyboard.press("Space")
        page.screenshot(path=str(SHOTS / "02-drive-playing.png"))

        print("Camera")
        ev("startCam()")
        page.wait_for_function("vid.readyState>=2", timeout=8000)
        ev("useCam=true")
        check(ev("vid.videoWidth") > 0, "fake webcam delivers video")

        print("Studio")
        page.click(".seg button[data-m=studio]")
        page.wait_for_timeout(300)
        check(ev("MODE") == "studio" and vis("#stu") and not vis("#gl"), "Studio shows the 2D canvas")
        check(vis("#sFx") and not vis("#tsp") and not vis("#fFx"), "only Studio panels visible")
        check(ev("manual") is True, "game paused while in Studio")
        ev("(()=>{const hand=(cx,cy)=>{const h=Array.from({length:21},()=>({x:cx,y:cy}));h[4]={x:cx-.05,y:cy};h[8]={x:cx+.05,y:cy-.12};return h};HAND=[hand(.3,.62),hand(.7,.62)]})()")
        page.wait_for_timeout(700)
        check(ev("STU.box&&STU.box[2]>100") is True, "finger frame detected from two hands")
        page.wait_for_timeout(1300)
        fps = int(page.inner_text("#pfps").split()[0])
        check(10 <= fps <= 40, f"frame-rate pill reflects Studio ({fps} FPS)")
        for fx in ["thermal", "neon", "pixel", "glitch", "invert", "matrix", "stars", "zoom"]:
            page.select_option("#sFx", fx)
            page.wait_for_timeout(350)
            page.locator("#stu").screenshot(path=str(SHOTS / f"10-studio-{fx}.png"))
        for shape in ["ell", "dia"]:
            page.select_option("#sShape", shape)
            page.select_option("#sFx", "thermal")
            page.wait_for_timeout(300)
            page.locator("#stu").screenshot(path=str(SHOTS / f"11-studio-shape-{shape}.png"))
        page.keyboard.press("2")
        check(ev("STU.fx") == "neon" and page.input_value("#sFx") == "neon", "key 2 selects the neon effect")
        with page.expect_download(timeout=5000) as d:
            page.click("[data-for=studio] .snap")
        check(d.value.suggested_filename.startswith("steersight-") and d.value.suggested_filename.endswith(".png"), "snapshot downloads a PNG")
        page.click("[data-for=studio] .rec")
        page.wait_for_timeout(1200)
        check(page.inner_text("[data-for=studio] .rec") == "Stop", "record button switches to Stop")
        with page.expect_download(timeout=8000) as d2:
            page.click("[data-for=studio] .rec")
        check(d2.value.suggested_filename.endswith(".webm"), "recording downloads a WebM")
        page.select_option("#sMode", "draw")
        ev("HAND=[]")

        print("Filters")
        page.click(".seg button[data-m=filters]")
        page.wait_for_timeout(300)
        check(ev("MODE") == "filters" and vis("#fFx") and not vis("#sFx"), "Filters panel visible")
        ev(FAKE_FACE)
        page.wait_for_timeout(500)
        check(ev("FLT.A!==null") is True, "face anchors are tracked from landmarks")
        for fid in ["dog", "cat", "winter", "cute", "crown", "visor"]:
            page.select_option("#fFx", fid)
            page.wait_for_timeout(450)
            page.locator("#stu").screenshot(path=str(SHOTS / f"20-filter-{fid}.png"))
        page.select_option("#fFx", "dog")
        ev("FACE=__L.slice();FACE[14]={x:.5,y:.72}")
        page.wait_for_timeout(500)
        page.locator("#stu").screenshot(path=str(SHOTS / "21-filter-dog-mouth-open.png"))
        check(ev("FLT.A.mo") > 0.5, "open mouth detected")
        page.keyboard.press("3")
        check(ev("FLT.id") == "winter", "key 3 selects winter")
        ev("clearInterval(__fi);FACE=null;FACEt=0")
        page.wait_for_timeout(700)
        check(ev("FLT.A") is None, "filter clears when the face is lost")
        ev("stCam=__stCam")

        print("Paint")
        page.click(".seg button[data-m=paint]")
        page.wait_for_timeout(300)
        check(ev("MODE") == "paint" and vis("#pUndo"), "Paint panel visible")
        box = page.locator("#stu").bounding_box()
        cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        for i, color in enumerate([0, 1]):
            page.locator(".sw").nth(color).click()
            page.mouse.move(cx - 150, cy - 60 + i * 70)
            page.mouse.down()
            for k in range(1, 25):
                page.mouse.move(cx - 150 + k * 12, cy - 60 + i * 70 + (k % 6) * 9)
                page.wait_for_timeout(15)
            page.mouse.up()
            page.wait_for_timeout(100)
        check(ev("PNT.strokes.length") == 2, "two mouse strokes recorded")
        page.check("#pRb")
        page.mouse.move(cx - 100, cy + 110)
        page.mouse.down()
        for k in range(1, 20):
            page.mouse.move(cx - 100 + k * 14, cy + 110 - (k % 5) * 12)
            page.wait_for_timeout(15)
        page.mouse.up()
        page.wait_for_timeout(200)
        check(ev("PNT.strokes.length") == 3 and ev("PNT.strokes[2].rb") is True, "rainbow stroke recorded")
        page.locator("#stu").screenshot(path=str(SHOTS / "30-paint.png"))
        page.click("#pUndo")
        check(ev("PNT.strokes.length") == 2, "undo removes the last stroke")
        page.keyboard.press("c")
        check(ev("PNT.strokes.length") == 0, "C clears")

        print("Explore")
        ev("HAND=[]")
        page.click(".seg button[data-m=explore]")
        page.wait_for_timeout(500)
        check(ev("MODE") == "explore" and vis("#gl") and not vis("#stu") and vis("#exhud") and vis("#eAr"), "Explore panels and HUD visible")
        check(ev("EX.objs.length") == 14 and ev("EX.trees.length") == 26, "world built: 14 objects, 26 trees")
        check("Crystals on the pad: 0 of 5" in ev("$('#exhud').textContent"), "HUD shows the crystal goal")
        r = ev("(()=>{const r=$('#gl').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
        info = ev("(()=>{const i=EX.objs.findIndex(o=>o.type==='crate'||o.type==='ball');const o=EX.objs[i];const p=exProject([o.x,o.y,o.z]);return {i,p}})()")
        px_, py_ = r[0] + info["p"][0] * r[2], r[1] + info["p"][1] * r[3]
        page.mouse.move(px_, py_)
        page.wait_for_timeout(300)
        check(ev(f"EX.hover===EX.objs[{info['i']}]") is True, "hovering the mouse highlights an object")
        page.mouse.down()
        page.wait_for_timeout(250)
        check(ev(f"EX.hold===EX.objs[{info['i']}]") is True, "mouse press picks the object up")
        page.mouse.move(px_ + 120, py_ + 40, steps=10)
        page.wait_for_timeout(500)
        check(ev(f"EX.objs[{info['i']}].y") > 2.5, "held object is lifted")
        page.mouse.up()
        page.wait_for_function(f"EX.objs[{info['i']}].state==='rest'", timeout=5000)
        check(abs(ev(f"EX.objs[{info['i']}].y-(exH(EX.objs[{info['i']}].x,EX.objs[{info['i']}].z)+EX.objs[{info['i']}].r)")) < 1e-6, "released object lands on the ground")
        d0 = ev("EX.dist")
        page.mouse.move(r[0] + r[2] / 2, r[1] + r[3] / 2)
        page.mouse.wheel(0, -400)
        page.wait_for_timeout(200)
        check(ev("EX.dist") < d0, "mouse wheel zooms in")
        y0 = ev("EX.yaw")
        page.mouse.move(r[0] + r[2] / 2, r[1] + r[3] / 2)
        page.mouse.down(button="right")
        page.mouse.move(r[0] + r[2] / 2 + 150, r[1] + r[3] / 2, steps=8)
        page.wait_for_timeout(300)
        page.mouse.up(button="right")
        check(ev("EX.yaw") < y0, "right-drag rotates the view")
        page.keyboard.press("ArrowLeft")
        page.keyboard.press("r")
        check(ev("EX.yaw") == 0.7 and ev("EX.dist") == 26, "R resets the view")
        page.check("#eAr")
        page.wait_for_timeout(500)
        check(vis("#arv") and ev("$('#arv').srcObject!==null"), "AR switch shows the camera behind the world")
        page.uncheck("#eAr")
        check(not vis("#arv"), "AR off hides the camera layer")
        page.locator("#eT").fill("5")
        page.locator("#eT").dispatch_event("input")
        check(abs(ev("EX.time") - 0.05) < 1e-9, "time-of-day slider updates the world")
        page.screenshot(path=str(SHOTS / "40-explore-ui.png"))
        page.click("#eRo")
        check(ev("EX.objs.every(o=>o.state==='rest')"), "reset objects puts everything back")

        print("Back to Drive")
        page.click(".seg button[data-m=drive]")
        page.wait_for_timeout(300)
        check(ev("MODE") == "drive" and vis("#gl") and vis("#tsp") and not vis("#eAr") and ev("manual") is False, "Drive restored (panels, canvas, unpaused)")

        print("Layouts")
        for w, h in [(1366, 768), (1024, 700), (800, 900), (420, 900)]:
            page.set_viewport_size({"width": w, "height": h})
            for m in ["drive", "studio", "filters", "paint", "explore"]:
                page.click(f".seg button[data-m={m}]")
                page.wait_for_timeout(120)
                over = ev("document.documentElement.scrollWidth-innerWidth")
                check(over <= 1, f"no sideways scrolling at {w}px in {m} mode (overflow {over})")
            page.click(".seg button[data-m=studio]")
            page.screenshot(path=str(SHOTS / f"50-layout-{w}.png"), full_page=True)
        browser.close()
    srv.shutdown()
    print("\nBrowser errors:", errors if errors else "none")
    if errors:
        failures.append("browser errors: " + "; ".join(errors[:5]))
    print(f"\n{'FAILED' if failures else 'ALL BROWSER CHECKS PASSED'} ({len(failures)} failure(s)). Screenshots in {SHOTS}")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
