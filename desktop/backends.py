"""Operating-system input backends for the SteerSight desktop agent.

WindowsBackend   built in, uses only ctypes and user32.dll (no extra packages)
PyAutoGUIBackend macOS and Linux/X11 through the optional pyautogui package
DryRunBackend    prints what would happen (no input is sent)
MockBackend      records calls (used by the tests)
"""
import sys

# ----- Windows key codes and flags (pure data, unit tested on any system) -----
VK = {"ctrl": 0x11, "control": 0x11, "alt": 0x12, "shift": 0x10, "win": 0x5B, "tab": 0x09, "esc": 0x1B, "enter": 0x0D,
      "space": 0x20, "left": 0x25, "up": 0x26, "right": 0x27, "down": 0x28, "home": 0x24, "end": 0x23, "pageup": 0x21,
      "pagedown": 0x22, "delete": 0x2E, "backspace": 0x08}
VK.update({f"f{i}": 0x6F + i for i in range(1, 13)})
EXTENDED = {0x25, 0x26, 0x27, 0x28, 0x24, 0x23, 0x21, 0x22, 0x2E, 0x5B}
KEYEVENTF_EXTENDEDKEY, KEYEVENTF_KEYUP = 0x1, 0x2
MOUSEEVENTF = {"left": (0x0002, 0x0004), "right": (0x0008, 0x0010), "middle": (0x0020, 0x0040)}
MOUSEEVENTF_WHEEL = 0x0800


def parse_combo(combo):
    """'alt+left' -> ['alt', 'left']. Raises ValueError for keys we do not know."""
    parts = [p.strip().lower() for p in combo.split("+") if p.strip()]
    if not parts:
        raise ValueError("empty key combination")
    for p in parts:
        if p not in VK and not (len(p) == 1 and p.isalnum()):
            raise ValueError(f"unknown key '{p}' in '{combo}'")
    return parts


def vk_of(name):
    return VK[name] if name in VK else ord(name.upper())


def win_key_events(combo):
    """Modifiers down, key down, key up, modifiers up -> [(virtual_key, flags), ...]."""
    parts = parse_combo(combo)
    codes = [vk_of(p) for p in parts]
    flag = lambda vk: KEYEVENTF_EXTENDEDKEY if vk in EXTENDED else 0
    out = [(vk, flag(vk)) for vk in codes]
    out += [(vk, flag(vk) | KEYEVENTF_KEYUP) for vk in reversed(codes)]
    return out


class MockBackend:
    def __init__(self, size=(1920, 1080), pos=(960, 540)):
        self._size, self.pos, self.calls = size, pos, []

    def size(self):
        return self._size

    def position(self):
        return self.pos

    def move(self, x, y):
        self.pos = (x, y)
        self.calls.append(("move", x, y))

    def down(self, b):
        self.calls.append(("down", b))

    def up(self, b):
        self.calls.append(("up", b))

    def click(self, b):
        self.calls.append(("click", b))

    def scroll(self, n):
        self.calls.append(("scroll", n))

    def zoom(self, n):
        self.calls.append(("zoom", n))

    def key(self, combo):
        parse_combo(combo)
        self.calls.append(("key", combo))


class DryRunBackend(MockBackend):
    def __getattribute__(self, name):
        attr = super().__getattribute__(name)
        if name in ("move", "down", "up", "click", "scroll", "zoom", "key"):
            def logged(*a):
                if name != "move":
                    print("dry-run:", name, *a)
                return attr(*a)
            return logged
        return attr


class WindowsBackend:
    """Mouse and keyboard through user32.dll. Only constructed on Windows."""

    def __init__(self):
        import ctypes
        from ctypes import wintypes
        self._ct, self._wt = ctypes, wintypes
        self.u = ctypes.windll.user32
        try:
            self.u.SetProcessDPIAware()        # real pixels on scaled displays
        except Exception:
            pass
        self.u.mouse_event.argtypes = [wintypes.DWORD] * 4 + [ctypes.c_size_t]
        self.u.keybd_event.argtypes = [wintypes.BYTE, wintypes.BYTE, wintypes.DWORD, ctypes.c_size_t]

    def size(self):
        return self.u.GetSystemMetrics(0), self.u.GetSystemMetrics(1)

    def position(self):
        pt = self._wt.POINT()
        self.u.GetCursorPos(self._ct.byref(pt))
        return pt.x, pt.y

    def move(self, x, y):
        self.u.SetCursorPos(int(x), int(y))

    def down(self, b):
        self.u.mouse_event(MOUSEEVENTF[b][0], 0, 0, 0, 0)

    def up(self, b):
        self.u.mouse_event(MOUSEEVENTF[b][1], 0, 0, 0, 0)

    def click(self, b):
        self.down(b)
        self.up(b)

    def scroll(self, n):
        self.u.mouse_event(MOUSEEVENTF_WHEEL, 0, 0, int(n * 120) & 0xFFFFFFFF, 0)

    def key(self, combo):
        for vk, flags in win_key_events(combo):
            self.u.keybd_event(vk, 0, flags, 0)

    def zoom(self, n):
        self.u.keybd_event(0x11, 0, 0, 0)
        self.scroll(n)
        self.u.keybd_event(0x11, 0, KEYEVENTF_KEYUP, 0)


class PyAutoGUIBackend:
    """macOS and Linux/X11. Needs: pip install pyautogui. Does not work on Wayland."""

    def __init__(self):
        import pyautogui
        pyautogui.PAUSE = 0
        pyautogui.FAILSAFE = False             # the agent has its own pause gesture and mouse override
        self.g = pyautogui

    def size(self):
        s = self.g.size()
        return s.width, s.height

    def position(self):
        p = self.g.position()
        return p.x, p.y

    def move(self, x, y):
        self.g.moveTo(int(x), int(y), _pause=False)

    def down(self, b):
        self.g.mouseDown(button=b)

    def up(self, b):
        self.g.mouseUp(button=b)

    def click(self, b):
        self.g.click(button=b)

    def scroll(self, n):
        self.g.scroll(int(n))

    def key(self, combo):
        self.g.hotkey(*parse_combo(combo))

    def zoom(self, n):
        with self.g.hold("ctrl"):
            self.g.scroll(int(n))


def make_backend(name="auto"):
    if name == "dry":
        return DryRunBackend()
    if name == "windows" or (name == "auto" and sys.platform == "win32"):
        return WindowsBackend()
    if name in ("auto", "pyautogui"):
        try:
            return PyAutoGUIBackend()
        except Exception as e:
            raise SystemExit("No mouse backend available (%s). On macOS/Linux install pyautogui: pip install pyautogui "
                             "(Linux needs an X11 session; Wayland is not supported). Use --backend dry to test without it." % e)
    raise SystemExit("unknown backend: " + name)
