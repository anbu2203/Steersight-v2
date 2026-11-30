"""SteerSight desktop engine: turns hand landmarks into mouse and keyboard events.

Pure Python, no dependencies, no camera and no operating-system calls, so every rule here is
unit tested (tests/desktop_test.py). The agent (steersight_desktop.py) feeds it landmarks and sends
the returned events to a backend that really moves the cursor.

Input
    hands: a list of hands, each a list of 21 (x, y) points in the camera's own normalised coordinates
           (x to the right, y down, NOT mirrored), e.g. MediaPipe Hand Landmarker output.
    now:   a monotonically increasing time in seconds.

Output events (tuples)
    ("move", x, y)               cursor to screen pixel
    ("down", "left") / ("up", "left")
    ("click", button, x, y, n)   a quick tap; n is 2 for the second tap of a double click
    ("scroll", notches)          positive = wheel away from you (content moves down)
    ("zoom", notches)            positive = zoom in (Ctrl + wheel up)
    ("key", "alt+left")          a hotkey from a swipe
    ("swipe", "left")            informational
    ("pause", enabled)           the pause gesture toggled control

Gestures
    point (index finger only)    move the cursor like a trackpad (relative movement)
    open palm / fist / elsewhere the cursor holds still, so lowering your hand does nothing (clutch)
    quick thumb+index pinch      left click; two quick pinches: double click
    pinch and hold, or pinch and move   press and drag, release to drop
    quick thumb+middle pinch     right click
    peace sign, move up or down  scroll
    both hands pinching, spread or close   zoom
    open palm swipe              hotkey (default: left = Alt+Left back, right = Alt+Right forward)
    both fists held 1.5 s        pause or resume control
"""
import math
from collections import deque
from dataclasses import dataclass, field


def _dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


class OneEuro:
    """One-Euro low-pass filter (Casiez et al., CHI 2012): steady when still, quick when moving."""

    def __init__(self, min_cutoff=1.2, beta=8.0, d_cutoff=1.0):
        self.min_cutoff, self.beta, self.d_cutoff = min_cutoff, beta, d_cutoff
        self.reset()

    def reset(self):
        self.t = None
        self.x = 0.0
        self.dx = 0.0

    @staticmethod
    def _alpha(cutoff, dt):
        r = 2 * math.pi * cutoff * dt
        return r / (r + 1)

    def __call__(self, x, t):
        if self.t is None:
            self.t, self.x = t, x
            return x
        dt = max(t - self.t, 1e-3)
        self.dx += self._alpha(self.d_cutoff, dt) * ((x - self.x) / dt - self.dx)
        self.x += self._alpha(self.min_cutoff + self.beta * abs(self.dx), dt) * (x - self.x)
        self.t = t
        return self.x


@dataclass
class Pose:
    name: str          # pinch, pinch_middle, open, fist, point, peace, none
    pr: float          # thumb-index gap relative to palm size
    prm: float         # thumb-middle gap relative to palm size
    n: int             # number of extended fingers (index..pinky)
    palm: tuple        # palm centre (x in height units, mirrored; y)
    tip: tuple         # index fingertip
    mid: tuple         # midpoint of thumb tip and index tip


def analyse(h, aspect=4 / 3):
    """Classify one hand. Coordinates are mirrored and x is scaled by the camera aspect."""
    P = lambda i: ((1 - h[i][0]) * aspect, h[i][1])
    wrist = P(0)
    size = _dist(wrist, P(9)) or 1.0
    ext = [_dist(P(t), wrist) > _dist(P(p), wrist) * 1.08 for t, p in ((8, 6), (12, 10), (16, 14), (20, 18))]
    n = sum(ext)
    pr, prm = _dist(P(4), P(8)) / size, _dist(P(4), P(12)) / size
    palm = tuple(sum(P(i)[k] for i in (0, 5, 9, 13, 17)) / 5 for k in (0, 1))
    if pr < 0.38 and prm >= pr:
        name = "pinch"
    elif prm < 0.38 and pr > prm:
        name = "pinch_middle"
    elif n == 4:
        name = "open"
    elif n == 0:
        name = "fist"
    elif ext[0] and not any(ext[1:]):
        name = "point"
    elif ext[0] and ext[1] and not ext[2] and not ext[3]:
        name = "peace"
    else:
        name = "none"
    a, b = P(4), P(8)
    return Pose(name, pr, prm, n, palm, P(8), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))


@dataclass
class Config:
    screen: tuple = (1920, 1080)
    aspect: float = 4 / 3              # camera width / height
    gain: float = 1.0                  # cursor speed multiplier
    accel: float = 0.5                 # extra speed for fast hand movement
    natural_scroll: bool = True        # content follows your fingers
    scroll_gain: float = 40.0          # wheel notches per frame-height of hand travel
    zoom_gain: float = 25.0            # notches per frame-height of change in hand spacing
    pinch_on: float = 0.32             # pinch starts below this ratio ...
    pinch_off: float = 0.50            # ... and ends above this one
    pinch_margin: float = 0.12         # thumb must be this much closer to one finger than the other
    click_max: float = 0.40            # s: a pinch shorter than this is a click
    hold_press: float = 0.45           # s: a longer pinch presses and holds
    drag_px: float = 28.0              # screen px of movement that starts a drag
    double_window: float = 0.50        # s: second pinch within this is a double click
    double_px: float = 40.0
    rewind: float = 0.12               # s: cursor drift while the fingers close is undone
    max_jump: float = 0.35             # frame units per frame: bigger jumps are tracking glitches
    lost_release: float = 0.6          # s without a hand before a held button is released
    pause_hold: float = 1.5            # s both fists must be held
    swipe: bool = True
    swipe_dist: float = 0.40
    swipe_time: float = 0.35
    swipe_cool: float = 1.2
    zoom: bool = True
    swipe_map: dict = field(default_factory=lambda: {"left": "alt+left", "right": "alt+right", "up": None, "down": None})


class DesktopEngine:
    def __init__(self, cfg=None):
        self.cfg = cfg or Config()
        W, H = self.cfg.screen
        self.x, self.y = W / 2, H / 2
        self.enabled = True
        self.override_until = 0.0
        self.pose, self._cand, self._cand_n = "none", "none", 0
        self.fx, self.fy, self.fs = OneEuro(), OneEuro(), OneEuro(1.0, 4.0)
        self.prev = self.prev_t = self.src = self.raw_prev = None
        self.pinching = self.mpinching = self.pressed = False
        self.pinch_t0 = None
        self.acc = (0.0, 0.0)
        self.last_click = None
        self.hist = deque(maxlen=40)
        self.scroll_prev, self.scroll_acc = None, 0.0
        self.zoom_prev, self.zoom_acc = None, 0.0
        self.swipe_hist, self.swipe_until = deque(), 0.0
        self.fist_t0, self.pause_until = None, 0.0
        self.last_seen = 0.0

    # ----- public -----
    def set_cursor(self, x, y):
        self.x, self.y = float(x), float(y)
        self.hist.clear()

    def release_all(self):
        ev = []
        self._release(ev)
        return ev

    def update(self, hands, now):
        c, ev = self.cfg, []
        poses = [analyse(h, c.aspect) for h in hands]
        if poses:
            self.last_seen = now
        self._pause_gesture(poses, now, ev)
        if not self.enabled or now < self.override_until:
            self._release(ev)
            self._clutch()
            return ev
        if not poses:
            self._clutch()
            if self.pressed and now - self.last_seen > c.lost_release:
                self._release(ev)
            return ev
        if c.zoom and len(poses) >= 2 and all(self._index_pinch(p) for p in poses[:2]):
            self._zoom(poses[:2], ev)
            return ev
        self.zoom_prev = None
        self._single(self._primary(poses), now, ev)
        self.hist.append((now, self.x, self.y))
        return ev

    # ----- helpers -----
    def _index_pinch(self, p):
        return p.pr < self.cfg.pinch_on and p.prm >= p.pr + self.cfg.pinch_margin

    def _primary(self, poses):
        for p in poses:
            if p.name in ("point", "pinch", "pinch_middle", "peace"):
                return p
        return poses[0]

    def _stable(self, name):
        if name == self._cand:
            self._cand_n += 1
        else:
            self._cand, self._cand_n = name, 1
        if self._cand_n >= 2:
            self.pose = self._cand
        return self.pose

    def _clutch(self):
        self.prev = self.src = None
        self.scroll_prev = None
        self.zoom_prev = None

    def _release(self, ev):
        if self.pressed:
            ev.append(("up", "left"))
        self.pressed = self.pinching = self.mpinching = False
        self.pinch_t0 = None

    def _delta(self, pt, now, src):
        """Filtered hand movement since the last frame, or None right after a clutch or a tracking glitch."""
        fresh = self.src != src or self.prev is None
        raw, self.raw_prev = self.raw_prev, pt
        glitch = not fresh and raw is not None and math.hypot(pt[0] - raw[0], pt[1] - raw[1]) > self.cfg.max_jump
        if fresh or glitch:                        # start over from where the hand is now
            self.fx.reset()
            self.fy.reset()
            self.src = src
            self.prev, self.prev_t = (self.fx(pt[0], now), self.fy(pt[1], now)), now
            return None
        x, y = self.fx(pt[0], now), self.fy(pt[1], now)
        dx, dy, dt = x - self.prev[0], y - self.prev[1], max(now - self.prev_t, 1e-3)
        self.prev, self.prev_t = (x, y), now
        return dx, dy, dt

    def _to_px(self, d):
        c = self.cfg
        if not d:
            return 0.0, 0.0
        dx, dy, dt = d
        k = c.screen[0] / (0.5 * c.aspect) * c.gain * (1 + c.accel * min(math.hypot(dx, dy) / dt, 2.0))
        return dx * k, dy * k

    def _move_by(self, ev, dx, dy):
        W, H = self.cfg.screen
        ox, oy = int(self.x), int(self.y)
        self.x = min(max(self.x + dx, 0), W - 1)
        self.y = min(max(self.y + dy, 0), H - 1)
        if (int(self.x), int(self.y)) != (ox, oy):
            ev.append(("move", int(self.x), int(self.y)))

    def _snap_to(self, ev, x, y):
        if (int(x), int(y)) != (int(self.x), int(self.y)):
            self.x, self.y = x, y
            ev.append(("move", int(x), int(y)))
        else:
            self.x, self.y = x, y

    # ----- one hand -----
    def _single(self, p, now, ev):
        c = self.cfg
        if not self.pinching and not self.mpinching:
            if self._index_pinch(p):
                self._pinch_start(now, ev, right=False)
            elif p.prm < c.pinch_on and p.pr >= p.prm + c.pinch_margin:
                self._pinch_start(now, ev, right=True)
        elif self.pinching and p.pr > c.pinch_off:
            self._pinch_end(now, ev, right=False)
        elif self.mpinching and p.prm > c.pinch_off:
            self._pinch_end(now, ev, right=True)

        if self.pinching:
            self._pinch_hold(p, now, ev)
            return
        if self.mpinching:
            return
        pose = self._stable(p.name)
        live = pose == p.name                      # skip frames where the raw pose disagrees with the settled one
        if pose == "point":
            if live:
                self._move_by(ev, *self._to_px(self._delta(p.tip, now, "tip")))
        else:
            self.prev = self.src = None
        if pose == "peace":
            if live:
                self._scroll(p, now, ev)
        else:
            self.scroll_prev = None
        if c.swipe:
            self._swipe(p, now, ev)

    def _pinch_start(self, now, ev, right):
        c = self.cfg
        # undo the drift the cursor picked up while the fingers were closing
        back = None
        for t, x, y in self.hist:
            if t <= now - c.rewind:
                back = (x, y)
        if back is None and self.hist:
            back = self.hist[0][1:]
        if back:
            self._snap_to(ev, *back)
        lc = self.last_click
        if not right and lc and now - lc[0] <= c.double_window and math.hypot(self.x - lc[1], self.y - lc[2]) <= c.double_px:
            self._snap_to(ev, lc[1], lc[2])        # a double click lands on the same spot
        if right:
            self.mpinching = True
        else:
            self.pinching = True
        self.pinch_t0, self.acc, self.pressed = now, (0.0, 0.0), False
        self.prev = self.src = None

    def _pinch_hold(self, p, now, ev):
        c = self.cfg
        d = self._to_px(self._delta(p.mid, now, "pinch"))
        if self.pressed:
            self._move_by(ev, *d)
            return
        self.acc = (self.acc[0] + d[0], self.acc[1] + d[1])
        if math.hypot(*self.acc) > c.drag_px or now - self.pinch_t0 >= c.hold_press:
            self.pressed = True
            ev.append(("down", "left"))
            self._move_by(ev, *self.acc)

    def _pinch_end(self, now, ev, right):
        c = self.cfg
        quick = now - self.pinch_t0 <= c.click_max
        if right:
            if quick:
                ev.append(("click", "right", int(self.x), int(self.y), 1))
        elif self.pressed:
            ev.append(("up", "left"))
        elif quick:
            lc = self.last_click
            n = 2 if lc and now - lc[0] <= c.double_window else 1
            ev.append(("click", "left", int(self.x), int(self.y), n))
            self.last_click = (now, self.x, self.y)
        self.pinching = self.mpinching = self.pressed = False
        self.pinch_t0 = None
        self.prev = self.src = None

    def _scroll(self, p, now, ev):
        c = self.cfg
        if self.scroll_prev is None:
            self.fs.reset()
            self.scroll_prev = self.fs(p.palm[1], now)
            return
        y = self.fs(p.palm[1], now)
        dy, self.scroll_prev = y - self.scroll_prev, y
        if abs(dy) > c.max_jump:
            return
        self.scroll_acc += dy * c.scroll_gain * (1 if c.natural_scroll else -1)
        n = int(self.scroll_acc)
        if n:
            self.scroll_acc -= n
            ev.append(("scroll", n))

    def _swipe(self, p, now, ev):
        c = self.cfg
        if p.n < 3 or self.pinching or self.mpinching:
            self.swipe_hist.clear()
            return
        self.swipe_hist.append((now, p.palm[0], p.palm[1]))
        while self.swipe_hist and now - self.swipe_hist[0][0] > c.swipe_time:
            self.swipe_hist.popleft()
        if now < self.swipe_until or len(self.swipe_hist) < 3 or now - self.swipe_hist[0][0] < 0.08:
            return
        dx, dy = p.palm[0] - self.swipe_hist[0][1], p.palm[1] - self.swipe_hist[0][2]
        d = None
        if abs(dx) >= c.swipe_dist and abs(dy) < abs(dx) * 0.5:
            d = "right" if dx > 0 else "left"
        elif abs(dy) >= c.swipe_dist and abs(dx) < abs(dy) * 0.5:
            d = "down" if dy > 0 else "up"
        if d:
            ev.append(("swipe", d))
            if c.swipe_map.get(d):
                ev.append(("key", c.swipe_map[d]))
            self.swipe_until = now + c.swipe_cool
            self.swipe_hist.clear()

    # ----- two hands -----
    def _zoom(self, poses, ev):
        c = self.cfg
        self._release(ev)                       # the first hand's pinch must not become a click or a drag
        span = _dist(poses[0].mid, poses[1].mid)
        if self.zoom_prev is not None:
            self.zoom_acc += (span - self.zoom_prev) * c.zoom_gain
            n = int(self.zoom_acc)
            if n:
                self.zoom_acc -= n
                ev.append(("zoom", n))
        self.zoom_prev = span
        self.prev = self.src = None

    def _pause_gesture(self, poses, now, ev):
        both = len(poses) >= 2 and poses[0].name == "fist" and poses[1].name == "fist"
        if not both or now < self.pause_until:
            self.fist_t0 = None
            return
        if self.fist_t0 is None:
            self.fist_t0 = now
        elif now - self.fist_t0 >= self.cfg.pause_hold:
            self.enabled = not self.enabled
            self.fist_t0, self.pause_until = None, now + 2.0
            self._clutch()
            ev.append(("pause", self.enabled))
