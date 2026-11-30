#!/usr/bin/env python3
"""Tests for the SteerSight desktop agent: gesture engine, key maps, agent safety, CLI, tracker helpers.
Usage: python tests/desktop_test.py   (or: python -m unittest tests.desktop_test)
No camera, no real mouse: input goes to MockBackend and hands are synthetic."""
import math
import os
import sys
import unittest
from unittest import mock

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "desktop"))
import backends                                                      # noqa: E402
import steersight_desktop as sd                                      # noqa: E402
import tracker                                                       # noqa: E402
from engine import Config, DesktopEngine, OneEuro, analyse           # noqa: E402
from synthetic import FIST, MIDDLE_PINCH, OPEN, PEACE, PINCH, POINT, demo_frames, hand   # noqa: E402

DT = 1 / 30


class Sim:
    def __init__(self, **cfg):
        self.e = DesktopEngine(Config(**cfg))
        self.t, self.log = 0.0, []

    def run(self, fn, n=1):
        out = []
        for i in range(n):
            ev = self.e.update(fn(i), self.t)
            self.t += DT
            out += ev
            self.log += ev
        return out

    def hold(self, hands, n):
        return self.run(lambda i: hands, n)

    def kinds(self, evs=None):
        return [e[0] for e in (self.log if evs is None else evs)]


def pt(**kw):
    return [hand(**POINT, **kw)]


class PoseTests(unittest.TestCase):
    def test_names(self):
        for spec, name in [(POINT, "point"), (PINCH, "pinch"), (MIDDLE_PINCH, "pinch_middle"), (PEACE, "peace"), (OPEN, "open"), (FIST, "fist")]:
            self.assertEqual(analyse(hand(**spec)).name, name, name)

    def test_pinch_ratio_small(self):
        self.assertLess(analyse(hand(**PINCH)).pr, 0.1)
        self.assertGreater(analyse(hand(**POINT)).pr, 0.5)


class CursorTests(unittest.TestCase):
    def test_moves_with_the_hand(self):
        s = Sim()
        s.run(lambda i: pt(dx=-0.005 * i), 20)                      # hand moves to the user's right (raw x falls)
        right = [e for e in s.log if e[0] == "move"]
        self.assertGreater(right[-1][1] - 960, 300)
        self.assertLess(abs(right[-1][2] - 540), 5)

    def test_directions(self):
        s = Sim(); s.run(lambda i: pt(dy=0.005 * i), 20)
        self.assertGreater(s.e.y, 540 + 150); self.assertLess(abs(s.e.x - 960), 5)
        s = Sim(); s.run(lambda i: pt(dx=0.005 * i), 20)
        self.assertLess(s.e.x, 960 - 300)

    def test_stays_on_screen(self):
        s = Sim(); s.run(lambda i: pt(dx=-0.02 * i), 40)
        self.assertLessEqual(s.e.x, 1919); self.assertGreaterEqual(s.e.x, 0)
        s = Sim(); s.run(lambda i: pt(dx=0.02 * i, dy=-0.02 * i), 40)
        self.assertGreaterEqual(s.e.x, 0); self.assertGreaterEqual(s.e.y, 0)

    def test_gain_scales_speed(self):
        a, b = Sim(gain=1.0), Sim(gain=2.0)
        a.run(lambda i: pt(dx=-0.002 * i), 20); b.run(lambda i: pt(dx=-0.002 * i), 20)
        self.assertGreater(b.e.x - 960, 1.7 * (a.e.x - 960))

    def test_open_palm_holds_and_reengage_does_not_jump(self):
        s = Sim(); s.run(lambda i: pt(dx=-0.004 * i), 15)
        x0 = s.e.x
        s.run(lambda i: [hand(**OPEN, dx=-0.2 - 0.01 * i)], 15)    # palm wanders: cursor must hold
        self.assertEqual(s.e.x, x0)
        s.run(lambda i: pt(dx=0.1), 6)                             # point again somewhere else
        self.assertLess(abs(s.e.x - x0), 10)

    def test_tracking_glitch_is_ignored(self):
        s = Sim(); s.hold(pt(), 10); x0 = s.e.x
        s.hold(pt(dx=-0.6), 1); s.hold(pt(dx=-0.6), 3)
        self.assertLess(abs(s.e.x - x0), 40)

    def test_no_hands_no_events(self):
        s = Sim(); self.assertEqual(s.hold([], 10), [])


class ClickTests(unittest.TestCase):
    def clicks(self, s):
        return [e for e in s.log if e[0] == "click"]

    def test_quick_pinch_is_one_click_without_moving(self):
        s = Sim(); s.hold(pt(), 10); x, y = s.e.x, s.e.y; n0 = len(s.log)
        s.run(lambda i: [hand(**PINCH, dx=0.003 * (i % 2), dy=0.002 * (i % 3))], 4)     # fingers jitter
        s.hold(pt(), 6)
        c = self.clicks(s)
        self.assertEqual(len(c), 1); self.assertEqual(c[0][:2], ("click", "left")); self.assertEqual(c[0][4], 1)
        self.assertNotIn("down", s.kinds()); self.assertNotIn("up", s.kinds())
        self.assertLess(math.hypot(c[0][2] - x, c[0][3] - y), 3)

    def test_double_click_lands_on_the_same_spot(self):
        s = Sim(); s.hold(pt(), 10)
        s.hold([hand(**PINCH)], 4); s.hold(pt(), 3)
        s.hold([hand(**PINCH, dx=-0.01)], 4); s.hold(pt(dx=-0.01), 4)           # second pinch, hand drifted a little
        c = self.clicks(s)
        self.assertEqual([x[4] for x in c], [1, 2]); self.assertEqual(c[0][2:4], c[1][2:4])

    def test_slow_second_pinch_is_a_new_click(self):
        s = Sim(); s.hold(pt(), 10)
        s.hold([hand(**PINCH)], 4); s.hold(pt(), 30)
        s.hold([hand(**PINCH)], 4); s.hold(pt(), 3)
        self.assertEqual([x[4] for x in self.clicks(s)], [1, 1])

    def test_rewind_undoes_drift_before_the_pinch(self):
        s = Sim(); s.run(lambda i: pt(dx=-0.004 * i), 20)
        pos_now = s.e.x
        s.hold([hand(**PINCH, dx=-0.08)], 3); s.hold(pt(dx=-0.08), 3)
        c = self.clicks(s)[0]
        self.assertLess(c[2], pos_now)                       # clicked where the cursor was ~0.12 s earlier

    def test_right_click(self):
        s = Sim(); s.hold(pt(), 8)
        s.hold([hand(**MIDDLE_PINCH)], 4); s.hold(pt(), 4)
        c = self.clicks(s)
        self.assertEqual(len(c), 1); self.assertEqual(c[0][1], "right")

    def test_middle_pinch_held_long_does_not_click(self):
        s = Sim(); s.hold(pt(), 8); s.hold([hand(**MIDDLE_PINCH)], 20); s.hold(pt(), 4)
        self.assertEqual(self.clicks(s), [])


class DragTests(unittest.TestCase):
    def test_pinch_and_move_drags(self):
        s = Sim(); s.hold(pt(), 10); x0 = s.e.x
        s.hold([hand(**PINCH)], 3)
        s.run(lambda i: [hand(**PINCH, dx=-0.006 * i)], 25)
        s.hold(pt(dx=-0.15), 4)
        k = s.kinds()
        self.assertEqual(k.count("down"), 1); self.assertEqual(k.count("up"), 1); self.assertNotIn("click", k)
        self.assertLess(k.index("down"), len(k) - 1 - k[::-1].index("move"))        # moves come after the press
        self.assertLess(k.index("down"), k.index("up"))
        self.assertGreater(s.e.x - x0, 200)

    def test_cursor_is_locked_until_drag_starts(self):
        s = Sim(); s.hold(pt(), 10); x0, y0 = s.e.x, s.e.y
        s.run(lambda i: [hand(**PINCH, dx=-0.001 * i)], 8)                         # tiny movement
        self.assertEqual((s.e.x, s.e.y), (x0, y0)); self.assertNotIn("down", s.kinds())

    def test_long_press_presses_without_moving(self):
        s = Sim(); s.hold(pt(), 10); n0 = len(s.log)
        evs = []
        for i in range(24):
            evs.append((i * DT, s.hold([hand(**PINCH)], 1)))
        down_at = next(t for t, ev in evs if any(e[0] == "down" for e in ev))
        self.assertTrue(0.44 <= down_at <= 0.52, down_at)
        s.hold(pt(), 3)
        self.assertEqual(s.kinds().count("up"), 1); self.assertNotIn("click", s.kinds())

    def test_hand_lost_while_dragging_releases(self):
        s = Sim(); s.hold(pt(), 5); s.hold([hand(**PINCH)], 3); s.run(lambda i: [hand(**PINCH, dx=-0.01 * i)], 8)
        self.assertEqual(s.kinds().count("down"), 1)
        s.hold([], 10)                                                             # 0.33 s: still held
        self.assertNotIn("up", s.kinds())
        s.hold([], 12)                                                             # past 0.6 s
        self.assertEqual(s.kinds().count("up"), 1)


class ScrollZoomSwipeTests(unittest.TestCase):
    def test_scroll_natural_and_inverted(self):
        s = Sim(); s.hold(pt(), 5); x0 = s.e.x
        s.run(lambda i: [hand(**PEACE, dy=-0.01 * i)], 20)                          # hand moves up
        sc = [e[1] for e in s.log if e[0] == "scroll"]
        self.assertTrue(sc and sum(sc) <= -5); self.assertEqual(s.e.x, x0)
        s = Sim(natural_scroll=False); s.run(lambda i: [hand(**PEACE, dy=-0.01 * i)], 20)
        self.assertGreaterEqual(sum(e[1] for e in s.log if e[0] == "scroll"), 5)

    def test_zoom_with_two_pinching_hands(self):
        s = Sim(); s.hold(pt(), 5); x0 = s.e.x
        s.run(lambda i: [hand(**PINCH, dx=-0.1 - 0.01 * i), hand(**PINCH, dx=0.1 + 0.01 * i)], 15)
        zin = sum(e[1] for e in s.log if e[0] == "zoom")
        self.assertGreater(zin, 3)
        n = len(s.log)
        s.run(lambda i: [hand(**PINCH, dx=-0.25 + 0.01 * i), hand(**PINCH, dx=0.25 - 0.01 * i)], 15)
        zout = sum(e[1] for e in s.log[n:] if e[0] == "zoom")
        self.assertLess(zout, -3)
        self.assertNotIn("click", s.kinds()); self.assertNotIn("down", s.kinds()); self.assertEqual(s.e.x, x0)

    def test_zoom_can_be_disabled(self):
        s = Sim(zoom=False); s.run(lambda i: [hand(**PINCH, dx=-0.1 - 0.01 * i), hand(**PINCH, dx=0.1 + 0.01 * i)], 15)
        self.assertNotIn("zoom", s.kinds())

    def test_swipes_send_back_and_forward(self):
        s = Sim(); s.run(lambda i: [hand(**OPEN, dx=-0.04 * i)], 14)                # to the user's right
        self.assertIn(("swipe", "right"), s.log); self.assertIn(("key", "alt+right"), s.log)
        n = len(s.log); s.run(lambda i: [hand(**OPEN, dx=-0.56 + 0.04 * i)], 14)   # right back: inside the cooldown
        self.assertEqual([e for e in s.log[n:] if e[0] == "swipe"], [])
        s.hold([hand(**OPEN)], 40)                                                  # cooldown passes
        s.run(lambda i: [hand(**OPEN, dx=0.04 * i)], 14)
        self.assertIn(("key", "alt+left"), s.log)

    def test_slow_hand_is_not_a_swipe(self):
        s = Sim(); s.run(lambda i: [hand(**OPEN, dx=-0.004 * i)], 60)
        self.assertNotIn("swipe", s.kinds())

    def test_swipe_map_and_off_switch(self):
        cfg = Config(); cfg.swipe_map["up"] = "win+tab"
        s = Sim(swipe_map=cfg.swipe_map); s.run(lambda i: [hand(**OPEN, dy=-0.04 * i)], 14)
        self.assertIn(("key", "win+tab"), s.log)
        s = Sim(swipe=False); s.run(lambda i: [hand(**OPEN, dx=-0.04 * i)], 14)
        self.assertNotIn("swipe", s.kinds())


class PauseAndOverrideTests(unittest.TestCase):
    def test_both_fists_pause_and_resume(self):
        s = Sim(); fists = [hand(**FIST, dx=-0.15), hand(**FIST, dx=0.15)]
        s.hold(fists, 40); self.assertNotIn("pause", s.kinds())                     # 1.3 s: not yet
        s.hold(fists, 12); self.assertIn(("pause", False), s.log)
        n = len(s.log); s.run(lambda i: pt(dx=-0.005 * i), 20)
        self.assertEqual(s.log[n:], [])                                              # paused: nothing happens
        s.hold([], 70)                                                               # cooldown
        s.hold(fists, 50); self.assertIn(("pause", True), s.log)
        n = len(s.log); s.run(lambda i: pt(dx=-0.005 * i), 20)
        self.assertTrue(any(e[0] == "move" for e in s.log[n:]))

    def test_one_fist_or_short_hold_does_not_pause(self):
        s = Sim(); s.hold([hand(**FIST)], 90); self.assertNotIn("pause", s.kinds())
        s = Sim(); s.hold([hand(**FIST, dx=-0.15), hand(**FIST, dx=0.15)], 20); s.hold([], 5)
        s.hold([hand(**FIST, dx=-0.15), hand(**FIST, dx=0.15)], 20); self.assertNotIn("pause", s.kinds())

    def test_pausing_releases_a_held_button(self):
        s = Sim(); s.hold(pt(), 5); s.hold([hand(**PINCH)], 3); s.run(lambda i: [hand(**PINCH, dx=-0.01 * i)], 6)
        self.assertEqual(s.kinds().count("down"), 1)
        s.e.enabled = False; s.hold(pt(), 1)
        self.assertEqual(s.kinds().count("up"), 1)

    def test_override_releases_and_suppresses(self):
        s = Sim(); s.hold(pt(), 5); s.hold([hand(**PINCH)], 3); s.run(lambda i: [hand(**PINCH, dx=-0.01 * i)], 6)
        s.e.override_until = s.t + 1.0
        evs = s.hold(pt(), 3)
        self.assertIn(("up", "left"), evs); n = len(s.log); s.hold(pt(dx=-0.1), 10); self.assertEqual(s.log[n:], [])


class OneEuroTests(unittest.TestCase):
    def test_smooths_jitter_but_follows_motion(self):
        f = OneEuro(); out = [f(0.5 + (0.01 if i % 2 else -0.01), i * DT) for i in range(30)]
        self.assertLess(max(out[10:]) - min(out[10:]), 0.01)
        f = OneEuro(); y = [f(0.0 if i < 5 else 1.0, i * DT) for i in range(40)]
        self.assertGreater(y[-1], 0.95)


class BackendTests(unittest.TestCase):
    def test_key_combos(self):
        self.assertEqual(backends.parse_combo("Alt+Left"), ["alt", "left"])
        for bad in ["", "alt+banana", "+"]:
            with self.assertRaises(ValueError):
                backends.parse_combo(bad)
        self.assertEqual(backends.win_key_events("alt+left"), [(0x12, 0), (0x25, 1), (0x25, 3), (0x12, 2)])
        self.assertEqual(backends.win_key_events("ctrl+shift+t"), [(0x11, 0), (0x10, 0), (0x54, 0), (0x54, 2), (0x10, 2), (0x11, 2)])
        self.assertEqual(backends.win_key_events("win+tab")[0], (0x5B, 1))
        self.assertEqual(backends.win_key_events("f5")[0], (0x74, 0))

    def test_mouse_flags(self):
        self.assertEqual(backends.MOUSEEVENTF["left"], (0x2, 0x4)); self.assertEqual(backends.MOUSEEVENTF["right"], (0x8, 0x10))

    def test_mock_rejects_unknown_keys(self):
        with self.assertRaises(ValueError):
            backends.MockBackend().key("hyper+x")

    def test_factory(self):
        self.assertIsInstance(backends.make_backend("dry"), backends.DryRunBackend)
        with self.assertRaises(SystemExit):
            backends.make_backend("nonsense")

    def test_windows_backend_is_not_constructible_elsewhere(self):
        if sys.platform != "win32":
            with self.assertRaises(Exception):
                backends.WindowsBackend()


class AgentTests(unittest.TestCase):
    def agent(self):
        b = backends.MockBackend(); e = DesktopEngine(Config(screen=b.size())); return sd.Agent(e, b), b, e

    def test_events_become_backend_calls(self):
        a, b, e = self.agent(); t = 0.0
        for i in range(20):
            a.step(pt(dx=-0.005 * i), t); t += DT
        for i in range(4):
            a.step([hand(**PINCH)], t); t += DT
        for i in range(5):
            a.step(pt(), t); t += DT
        names = [c[0] for c in b.calls]
        self.assertIn("move", names); self.assertIn("click", names)
        self.assertEqual(names[names.index("click") - 1], "move")                    # moves to the spot, then clicks

    def test_grabbing_the_real_mouse_pauses_then_resyncs(self):
        a, b, e = self.agent(); t = 0.0
        for i in range(20):
            a.step(pt(dx=-0.005 * i), t); t += DT
        b.pos = (100, 100)                                                             # the user moved the real mouse
        n = len(b.calls); a.step(pt(dx=-0.2), t); t += DT
        self.assertGreater(e.override_until, t)
        for i in range(30):
            a.step(pt(dx=-0.2 - 0.005 * i), t); t += DT
        self.assertEqual(b.calls[n:], [])                                              # gestures ignored while overridden
        t += 2.0
        a.step(pt(dx=-0.3), t); t += DT
        self.assertEqual((int(e.x), int(e.y)), (100, 100))                              # control resumes where the user left it

    def test_override_releases_a_held_button(self):
        a, b, e = self.agent(); t = 0.0
        for i in range(5):
            a.step(pt(), t); t += DT
        for i in range(3):
            a.step([hand(**PINCH)], t); t += DT
        for i in range(8):
            a.step([hand(**PINCH, dx=-0.01 * i)], t); t += DT
        self.assertIn(("down", "left"), b.calls)
        b.pos = (5, 5); a.step([hand(**PINCH, dx=-0.1)], t)
        self.assertIn(("up", "left"), b.calls)

    def test_shutdown_releases(self):
        a, b, e = self.agent(); t = 0.0
        for i in range(5):
            a.step(pt(), t); t += DT
        for i in range(3):
            a.step([hand(**PINCH)], t); t += DT
        for i in range(8):
            a.step([hand(**PINCH, dx=-0.01 * i)], t); t += DT
        a.shutdown()
        self.assertEqual(b.calls[-1], ("up", "left"))

    def test_full_demo_through_the_agent(self):
        a, b, e = self.agent(); seen = set()
        for t, hands in demo_frames():
            for ev in a.step(hands, t):
                seen.add(ev[0])
        self.assertTrue({"move", "click", "down", "up", "scroll", "swipe", "key", "pause"} <= seen)
        calls = [c[0] for c in b.calls]
        for k in ("move", "click", "down", "up", "scroll", "key"):
            self.assertIn(k, calls)
        self.assertEqual(sum(c == ("down", "left") for c in b.calls), sum(c == ("up", "left") for c in b.calls))

    def test_self_test_command(self):
        self.assertEqual(sd.main(["--self-test"]), 0)


class CliAndTrackerTests(unittest.TestCase):
    def test_map_option(self):
        args = sd.parse_args(["--map", "swipe_up=win+tab", "--no-natural-scroll", "--gain", "1.5"])
        cfg = sd.build_config(args, (1920, 1080), 4 / 3)
        self.assertEqual(cfg.swipe_map["up"], "win+tab"); self.assertFalse(cfg.natural_scroll); self.assertEqual(cfg.gain, 1.5)
        for bad in (["--map", "swipe_x=alt+f4"], ["--map", "swipe_left"], ["--map", "swipe_left=alt+banana"]):
            with self.assertRaises((SystemExit, ValueError)):
                sd.build_config(sd.parse_args(bad), (1920, 1080), 4 / 3)

    def test_model_helper(self):
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "m.task")
            with self.assertRaises(FileNotFoundError):
                tracker.ensure_model(p, download=False)
            with open(p, "wb") as f:
                f.write(b"x")
            self.assertEqual(tracker.ensure_model(p), p)
            missing = os.path.join(d, "sub", "x.task")
            with mock.patch("urllib.request.urlretrieve", side_effect=OSError("offline")):
                with self.assertRaises(SystemExit) as cm:
                    tracker.ensure_model(missing)
            self.assertIn(tracker.MODEL_URL, str(cm.exception)); self.assertIn("--model", str(cm.exception))
            with mock.patch("urllib.request.urlretrieve", side_effect=OSError("offline")):
                with self.assertRaises(SystemExit):
                    tracker.HandTracker(missing)

    def test_mediapipe_tasks_api_is_available(self):
        try:
            import mediapipe as mp
            from mediapipe.tasks import python as mp_python
            from mediapipe.tasks.python import vision
        except ImportError:
            self.skipTest("mediapipe not installed")
        opts = vision.HandLandmarkerOptions(base_options=mp_python.BaseOptions(model_asset_path="x.task"), running_mode=vision.RunningMode.VIDEO, num_hands=2)
        self.assertEqual(opts.num_hands, 2)
        self.assertTrue(hasattr(mp, "Image") and hasattr(mp.ImageFormat, "SRGB"))


class MainLoopTests(unittest.TestCase):
    """The real main() loop with a fake camera, a fake hand tracker and a fake clock (no hardware, no model)."""

    def run_main(self, extra):
        import io
        import numpy as np
        frames = demo_frames()
        state = {"i": 0, "released": False, "closed": False}

        class FakeCap:
            def __init__(self, *a, **k): pass
            def set(self, *a): return True
            def isOpened(self): return True
            def read(self):
                if state["i"] > len(frames):
                    raise KeyboardInterrupt
                state["i"] += 1
                return True, np.zeros((480, 640, 3), np.uint8)
            def release(self): state["released"] = True

        class FakeTracker:
            def __init__(self, model=None): pass
            def process(self, frame, t_ms): return frames[min(state["i"] - 2, len(frames) - 1)][1] if state["i"] >= 2 else []
            def close(self): state["closed"] = True

        clock = {"t": 0.0}
        def mono():
            clock["t"] += DT
            return clock["t"]

        out = io.StringIO()
        import cv2
        with mock.patch.object(cv2, "VideoCapture", FakeCap), mock.patch.object(tracker, "HandTracker", FakeTracker), \
                mock.patch.object(sd.time, "monotonic", mono), mock.patch("sys.stdout", out):
            code = sd.main(["--dry-run"] + extra)
        return code, out.getvalue(), state

    def test_runs_the_whole_session_and_cleans_up(self):
        code, out, state = self.run_main([])
        self.assertEqual(code, 0)
        for word in ("click left", "down left", "up left", "click right", "scroll", "key alt+right"):
            self.assertIn("dry-run: " + word, out)
        self.assertTrue(state["released"] and state["closed"])
        self.assertEqual(out.count("dry-run: down left"), out.count("dry-run: up left"))

    def test_options_reach_the_engine(self):
        code, out, _ = self.run_main(["--no-swipe", "--no-zoom"])
        self.assertNotIn("key alt+right", out)

    def test_preview_drawing(self):
        import cv2
        import numpy as np
        frame = np.zeros((480, 640, 3), np.uint8)
        hands = [hand(**POINT)]
        with mock.patch.object(cv2, "imshow") as show, mock.patch.object(cv2, "waitKey", return_value=ord("p")):
            key = sd.draw_preview(cv2, frame, hands, DesktopEngine(), "pose: point")
        self.assertEqual(key, ord("p")); self.assertTrue(show.called)
        shown = show.call_args[0][1]
        x, y = hands[0][8]                                                  # index tip, mirrored in the preview
        self.assertTrue(shown[int(y * 480) - 1:int(y * 480) + 2, int((1 - x) * 640) - 2:int((1 - x) * 640) + 3].any())
        self.assertFalse(frame.any())                                       # the camera frame itself is not modified


if __name__ == "__main__":
    unittest.main(verbosity=1)
