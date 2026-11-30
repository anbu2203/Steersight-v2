#!/usr/bin/env python3
"""SteerSight Desktop: control your computer with hand gestures, like a Vision Pro style air mouse.

It reads your webcam, tracks your hand with MediaPipe, and moves the REAL cursor, clicks, drags,
scrolls and zooms. It runs as its own program, so it keeps working while other windows are in front.

    pip install -r desktop/requirements.txt
    python desktop/steersight_desktop.py --preview        # with a small camera window
    python desktop/steersight_desktop.py                  # fully in the background
    python desktop/steersight_desktop.py --self-test      # no camera, no input sent: checks the install

Gestures (see engine.py for details)
    point (index finger only)      move the cursor like a trackpad
    open palm, fist, anything else cursor holds still (lower your hand to rest)
    quick thumb+index pinch        left click; two quick pinches: double click
    pinch and hold, or move        press and drag
    quick thumb+middle pinch       right click
    peace sign, move up or down    scroll
    both hands pinching            spread or close to zoom (Ctrl + wheel)
    open palm swipe left / right   back / forward (Alt+Left / Alt+Right)
    both fists held 1.5 s          pause / resume control
Safety: grabbing the real mouse pauses control for 2 s; Ctrl+C or q releases everything and quits.
"""
import argparse
import math
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from backends import DryRunBackend, make_backend, parse_combo   # noqa: E402
from engine import Config, DesktopEngine                         # noqa: E402


class Agent:
    """Connects an engine to a backend and lets the real mouse take over when the user grabs it."""

    def __init__(self, engine, backend, override_px=40, override_s=2.0, log=None):
        self.engine, self.backend, self.log = engine, backend, log or (lambda *a: None)
        self.override_px, self.override_s = override_px, override_s
        self.last_set, self.in_override = None, False
        engine.set_cursor(*backend.position())

    def step(self, hands, now):
        e = self.engine
        if now < e.override_until:
            self.in_override = True
            return self.apply(e.update([], now))
        if self.in_override:                                   # control returns where the user left the cursor
            self.in_override, self.last_set = False, None
            e.set_cursor(*self.backend.position())
        if self.last_set is not None:
            pos = self.backend.position()
            if math.hypot(pos[0] - self.last_set[0], pos[1] - self.last_set[1]) > self.override_px:
                e.override_until = now + self.override_s
                self.log("mouse moved by hand: gestures paused for %.0f s" % self.override_s)
                return self.apply(e.update([], now))
        return self.apply(e.update(hands, now))

    def apply(self, events):
        b = self.backend
        for ev in events:
            k = ev[0]
            if k == "move":
                b.move(ev[1], ev[2])
                self.last_set = (ev[1], ev[2])
            elif k == "down":
                b.down(ev[1])
            elif k == "up":
                b.up(ev[1])
            elif k == "click":
                b.move(ev[2], ev[3])
                self.last_set = (ev[2], ev[3])
                b.click(ev[1])
            elif k == "scroll":
                b.scroll(ev[1])
            elif k == "zoom":
                b.zoom(ev[1])
            elif k == "key":
                b.key(ev[1])
            elif k == "pause":
                self.log("control %s" % ("resumed" if ev[1] else "paused"))
            self.log(ev) if k not in ("move",) else None
        return events

    def shutdown(self):
        self.apply(self.engine.release_all())


def parse_args(argv=None):
    ap = argparse.ArgumentParser(description="Control your computer with hand gestures.", epilog=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--camera", type=int, default=0)
    ap.add_argument("--width", type=int, default=640)
    ap.add_argument("--height", type=int, default=480)
    ap.add_argument("--backend", default="auto", choices=["auto", "windows", "pyautogui", "dry"], help="how to send input (default: auto)")
    ap.add_argument("--dry-run", action="store_true", help="print actions instead of sending input")
    ap.add_argument("--preview", action="store_true", help="show a small camera window (q quits, p pauses)")
    ap.add_argument("--verbose", action="store_true", help="print every action")
    ap.add_argument("--model", help="path to hand_landmarker.task (downloaded automatically if omitted)")
    ap.add_argument("--gain", type=float, default=1.0, help="cursor speed multiplier")
    ap.add_argument("--no-natural-scroll", action="store_true", help="invert scrolling direction")
    ap.add_argument("--no-swipe", action="store_true", help="turn swipe hotkeys off")
    ap.add_argument("--no-zoom", action="store_true", help="turn two-hand zoom off")
    ap.add_argument("--map", action="append", default=[], metavar="SWIPE=KEYS", help="e.g. swipe_up=win+tab (swipe_left/right/up/down)")
    ap.add_argument("--self-test", action="store_true", help="run a scripted session against a dry-run backend and exit")
    return ap.parse_args(argv)


def build_config(args, screen, aspect):
    cfg = Config(screen=screen, aspect=aspect, gain=args.gain, natural_scroll=not args.no_natural_scroll, swipe=not args.no_swipe, zoom=not args.no_zoom)
    for item in args.map:
        key, _, combo = item.partition("=")
        d = key.replace("swipe_", "")
        if d not in cfg.swipe_map or not combo:
            raise SystemExit("--map expects swipe_left|swipe_right|swipe_up|swipe_down=KEYS, got: " + item)
        parse_combo(combo)
        cfg.swipe_map[d] = combo
    return cfg


def self_test():
    from synthetic import demo_frames
    backend = DryRunBackend()
    engine = DesktopEngine(Config(screen=backend.size()))
    agent = Agent(engine, backend)
    seen = set()
    for t, hands in demo_frames():
        for ev in agent.step(hands, t):
            seen.add(ev[0])
    agent.shutdown()
    want = {"move", "click", "down", "up", "scroll", "swipe", "key", "pause"}
    print("events seen:", ", ".join(sorted(seen)))
    if want - seen:
        print("SELF-TEST FAILED, missing:", ", ".join(sorted(want - seen)))
        return 1
    print("SELF-TEST PASSED: every gesture produced its action (nothing was sent to your computer)")
    return 0


def draw_preview(cv2, frame, hands, engine, text):
    h, w = frame.shape[:2]
    view = cv2.flip(frame, 1)
    for hand in hands:
        for x, y in hand:
            cv2.circle(view, (int((1 - x) * w), int(y * h)), 3, (255, 227, 25), -1)
    cv2.putText(view, text, (8, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (9, 238, 252), 2)
    cv2.imshow("SteerSight Desktop (q quits, p pauses)", view)
    return cv2.waitKey(1) & 0xFF


def main(argv=None):
    args = parse_args(argv)
    if args.self_test:
        return self_test()
    import cv2
    from tracker import HandTracker
    backend = make_backend("dry" if args.dry_run else args.backend)
    cap = cv2.VideoCapture(args.camera, cv2.CAP_DSHOW if sys.platform == "win32" else cv2.CAP_ANY)
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, args.width)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, args.height)
    cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
    if not cap.isOpened():
        raise SystemExit("Could not open camera %d. Close other programs that use it, or try --camera 1." % args.camera)
    ok, frame = cap.read()
    if not ok:
        raise SystemExit("The camera opened but gave no picture.")
    aspect = frame.shape[1] / frame.shape[0]
    cfg = build_config(args, backend.size(), aspect)
    tracker = HandTracker(args.model)
    engine = DesktopEngine(cfg)
    agent = Agent(engine, backend, log=(print if args.verbose or True else None))
    print("SteerSight Desktop running. Point your index finger to move the cursor. %s" % ("Press q in the camera window to quit." if args.preview else "Press Ctrl+C to quit."))
    t0 = time.monotonic()
    try:
        while True:
            ok, frame = cap.read()
            if not ok:
                continue
            now = time.monotonic() - t0
            hands = tracker.process(frame, now * 1000)
            agent.step(hands, now)
            if args.preview:
                key = draw_preview(cv2, frame, hands, engine, ("PAUSED  " if not engine.enabled else "") + "pose: " + engine.pose + ("  [holding]" if engine.pressed else ""))
                if key in (ord("q"), 27):
                    break
                if key == ord("p"):
                    engine.enabled = not engine.enabled
    except KeyboardInterrupt:
        pass
    finally:
        agent.shutdown()
        cap.release()
        tracker.close()
        if args.preview:
            cv2.destroyAllWindows()
    return 0


if __name__ == "__main__":
    sys.exit(main())
