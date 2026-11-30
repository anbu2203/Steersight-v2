"""Synthetic hand landmarks (no camera needed) for the tests and for `--self-test`."""


def hand(ext=(1, 0, 0, 0), thumb="far", dx=0.0, dy=0.0):
    """21 raw (unmirrored) normalised points. ext = which of index, middle, ring, pinky are extended.
    thumb: 'far' (open), 'index' (touching the index tip) or 'middle' (touching the middle tip).
    dx, dy move the whole hand; a hand moving to the user's right has a NEGATIVE dx (raw camera x)."""
    h = [(0.5, 0.5)] * 21
    h[0] = (0.5, 0.8)
    for k, i in enumerate((5, 9, 13, 17)):
        h[i] = (0.44 + 0.04 * k, 0.6)
    for k, (tip, pip) in enumerate(((8, 6), (12, 10), (16, 14), (20, 18))):
        x = 0.44 + 0.04 * k
        h[pip] = (x, 0.52)
        h[tip] = (x, 0.36) if ext[k] else (x, 0.62)
    h[4] = {"far": (0.7, 0.6), "index": (h[8][0] + 0.005, h[8][1]), "middle": (h[12][0] + 0.005, h[12][1])}[thumb]
    return [(x + dx, y + dy) for x, y in h]


POINT = dict(ext=(1, 0, 0, 0))
PINCH = dict(ext=(1, 0, 0, 0), thumb="index")
MIDDLE_PINCH = dict(ext=(1, 1, 0, 0), thumb="middle")
PEACE = dict(ext=(1, 1, 0, 0))
OPEN = dict(ext=(1, 1, 1, 1))
FIST = dict(ext=(0, 0, 0, 0))


def demo_frames(fps=30):
    """A short scripted session covering every gesture. Yields (time, hands)."""
    t, f = 0.0, []

    def add(n, hands_fn):
        nonlocal t
        for i in range(n):
            f.append((t, hands_fn(i)))
            t += 1 / fps

    add(20, lambda i: [hand(**POINT, dx=-0.005 * i)])                 # move right
    add(10, lambda i: [hand(**OPEN, dx=-0.1)])                        # rest (cursor holds)
    add(8, lambda i: [hand(**POINT, dx=-0.1)])
    add(4, lambda i: [hand(**PINCH, dx=-0.1)])                        # quick pinch = click
    add(8, lambda i: [hand(**POINT, dx=-0.1)])
    add(5, lambda i: [hand(**PINCH, dx=-0.1)])                        # pinch and move = drag
    add(25, lambda i: [hand(**PINCH, dx=-0.1 + 0.006 * i, dy=0.003 * i)])
    add(8, lambda i: [hand(**POINT, dx=0.0)])
    add(4, lambda i: [hand(**MIDDLE_PINCH, dx=0.0)])                  # right click
    add(8, lambda i: [hand(**POINT, dx=0.0)])
    add(20, lambda i: [hand(**PEACE, dy=-0.008 * i)])                 # scroll
    add(14, lambda i: [hand(**OPEN, dx=-0.04 * i)])                   # swipe right
    add(70, lambda i: [hand(**FIST, dx=-0.15), hand(**FIST, dx=0.15)])  # both fists: pause
    return f
