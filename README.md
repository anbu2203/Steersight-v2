# SteerSight

A browser controller toolkit that turns an ordinary webcam into a steering wheel, a face-filter booth, an air-painting canvas and an AR world you can reach into. Hold your hands out as if gripping a wheel and turn them to steer; turn your head to look around the cockpit. It has five modes: **Drive** (a first-person 3D highway game), **Studio** (finger-frame camera effects), **Filters** (Snapchat-style face filters), **Paint** (air painting) and **Explore** (an AR diorama where you zoom, move, pick up and put down objects with hand gestures), all sharing one live dashboard and one hand/face tracker. A separate **desktop agent** (`desktop/`) turns the same gestures into real mouse and keyboard input, so you can navigate your whole computer with your hands, Vision Pro style, while other windows are in front.

Everything runs locally in the browser. No video is recorded or uploaded.

> **Status:** version 2.2. The code is built and checked with scripted tests (syntax check, a mocked smoke test of the setup and frame loop, and a numeric test of the driving model). It has not been tuned against a wide range of real webcams and lighting conditions, so expect to adjust the sliders and a few constants for your setup (see [Tuning](#tuning-and-performance)).

---

## Contents

1. [Features](#features)
2. [Quick start](#quick-start)
3. [Controls and settings](#controls-and-settings)
4. [Desktop control (air mouse)](#desktop-control-air-mouse)
5. [How it works](#how-it-works)
6. [Tech stack](#tech-stack)
7. [Algorithms](#algorithms)
8. [Project structure](#project-structure)
9. [Build system](#build-system)
10. [Tuning and performance](#tuning-and-performance)
11. [Testing](#testing)
12. [Browser support, privacy and network use](#browser-support-privacy-and-network-use)
13. [Troubleshooting](#troubleshooting)
14. [Known limitations and roadmap](#known-limitations-and-roadmap)
15. [Credits and licences](#credits-and-licences)

---

## Features

**Input**
- Two-hand steering from the angle of the line between your hands, with a one-hand fallback (tilt of a single hand).
- Head-turn camera look and a gaze check using face and iris landmarks, with an "eyes off the road" warning and an eyes-on-road percentage.
- One-Euro smoothing, dead zone, response curve, and adjustable steering and eye/head sensitivity.
- Two-second calibration to set the neutral (level-hands) angle.
- Automatic pause when your hands leave the frame; keyboard fallback at all times.

**Game**
- First-person cockpit on a four-lane highway: dashboard, live instrument cluster (speed, rpm, gear, steering), navigation screen, glossy hood, wipers, steering wheel that turns with your hands.
- Vehicle model with steering lag, speed-dependent steering, heading, lateral g-roll, a six-speed automatic gearbox with shift cuts, drag and engine power limits, and guardrail scrapes.
- Traffic: sedans, SUVs and trucks with tail lights, wheels, shadows; guaranteed passable gaps; near-miss scoring.
- Procedural scenery: scrolling asphalt with wear and lane paint, grass, shoulders, guardrails, 64 instanced trees, hills in haze, overhead exit sign, sky gradient, sun and drifting clouds.
- Synthesised engine and road sound that follows rpm, throttle and speed.

**Dashboard and interface**
- Camera preview with live landmark overlay, steering and head-turn bars, hand angle, vision latency, FPS.
- Tiles for speed, gear, score, near misses and eyes-on-road percentage.
- Animated circuit-trace page background and an animated glitch-style logo.
- 60 or 30 FPS cap with automatic resolution scaling.

**Studio mode (camera effects)**
- Switch between **Drive** and **Studio** in the header.
- **Finger frame:** make an L with the thumb and index finger of both hands, pull the hands apart, and the window between your four fingertips shows an effect while the rest of the camera feed stays normal. Frame shape: rectangle, ellipse or diamond.
- **Pinch draw:** pinch thumb and index to draw any shape in the air, release to close it, and the inside of the shape shows the effect.
- Nine effects: thermal, neon edges, pixelate, glitch, invert, matrix rain, starfield, magnify, and **your own image or video** playing inside the window.
- Strength slider, snapshot (PNG), clip recording (WebM), keyboard shortcuts, and a fingertip and frame overlay.

**Filters mode (face filters)**
- Six filters that follow your face, head tilt and mouth: **dog** (floppy ears, nose, a wagging tongue when you open your mouth), **cat** (ears, whiskers, blush), **winter** (falling snow, frost vignette, knitted hat, cold red nose), **cute** (rising hearts, blush, sparkles, eye glints), **crown** (gold crown with jewels and sparkles) and **cyber visor** (neon visor and face-lock brackets).
- Snapshot and clip recording work here too.

**Paint mode (air painting)**
- Pinch thumb and index and draw glowing neon strokes in the air over the camera picture; six colours plus a rainbow brush, adjustable size, undo, clear, snapshot and recording. With no camera you can paint with the mouse.

**Explore mode (AR world)**
- A detailed diorama island with rolling hills, swaying trees, water, clouds, fireflies and a day-night slider.
- **Pick up and put down:** pinch an object to lift it, move your hand, open the pinch and it drops and bounces to rest on the terrain. Five crystals and nine other objects (crates, balls, mushrooms, a lantern) can be carried; bring the crystals to the glowing pad to win.
- **Move:** pinch empty ground and drag (the ground follows your hand), or make a peace sign to walk forward.
- **Rotate:** make a fist and drag. **Zoom:** pinch with both hands and spread or close them.
- **AR:** switch on the AR camera background to see the world floating over your real room.
- Full mouse and keyboard fallback.

**Gesture layer**
- One shared recogniser (open palm, fist, point, peace, pinch) used by Studio, Paint and Explore.

**Desktop agent (air mouse)**
- A background program that moves your real cursor with your index finger, clicks and double-clicks with pinches, drags, right-clicks, scrolls, zooms and sends back/forward on a swipe. See [Desktop control](#desktop-control-air-mouse).

---

## Quick start

## USE THE CLOUD DEPLOYED WEBSITE FOR EASY-TRY-ON-GO

## ANYWAYS IF YOU WANT TO TRY THE AIRMOUSE , GOTTA CLONE THE REPO AND USE IT IN LOCAL . FOLLOW THE BELOW GUIDE FOR DOIN :)

Requirements: Python 3.9+ (for the build tool; standard library only), a webcam, and a Chromium-based browser (Chrome or Edge recommended). Node.js is optional and only needed for the checks and tests.

```bash
git https://github.com/anbu2203/Steersight-v2
cd steersight-v2

python build.py --serve        # builds dist/steersight.html and serves it
# open http://localhost:8000/steersight.html and click "Start with camera"
```

The camera needs a secure context, so open the page from `http://localhost` or an `https://` host. The build output is one self-contained file, so you can also upload `dist/steersight.html` to any static host (GitHub Pages, Vercel, Netlify; rename it to `index.html` with `python build.py --out dist/index.html`).

The page loads three things from the internet at runtime: Three.js (cdnjs), the MediaPipe library and WebAssembly files (jsDelivr), and the two MediaPipe model files (Google storage). Fonts come from Google Fonts.

---

## Controls and settings

**Keyboard**

| Key | Action |
|---|---|
| A / D or Left / Right | Steer (overrides camera steering while held) |
| W or Up | Full throttle |
| S or Down | Brake |
| Space | Pause / resume |
| R | Restart after a crash |

**Camera controls**
- Hold both hands level, as if on a wheel. Turn clockwise to steer right, anticlockwise to steer left.
- Press **Calibrate**, hold your hands level for 2 seconds, and the level reading becomes zero.
- Turn your head left or right to look around the cockpit.

**Settings panel** (saved in the browser under the key `ss`)

| Setting | Range / options | Default | Effect |
|---|---|---|---|
| Full lock angle | 30 to 90 degrees | 60 | Hand angle that gives full steering |
| Dead zone | 0 to 15 degrees | 5 | Angles below this read as zero |
| Steering sensitivity | 0.5 to 2.0 | 1.0 | Gain applied after the response curve |
| Eye and head sensitivity | 0.5 to 2.5 | 1.0 | Head-look gain; higher also makes the off-road warning trigger sooner |
| Graphics | Low / Medium / High | Medium (0.75) | Maximum render resolution scale (0.5 / 0.75 / 1.0) |
| Frame rate | 60 / 30 FPS | 60 | Render cap |
| Engine sound | on / off | on | Web Audio synth |
| Camera size | 320x240 / 640x480 | 320x240 | Capture resolution (applied at the next camera start) |
| Head look | on / off | on | Head turn pans the view |
| Invert head look | on / off | off | Flip the pan direction if it feels reversed |
| Eye tracking | on / off | on | Enables the face model for gaze and off-road detection |
| Show landmarks | on / off | on | Draw hand landmarks on the camera preview |

**Studio mode**

| Control | Action |
|---|---|
| Region: Finger frame | Both hands: thumb and index tips of each hand are the four corners of the window |
| Region: Pinch draw | One hand: pinch thumb and index to draw, release to close and fill the shape |
| Frame shape | Rectangle, ellipse or diamond (Finger frame only) |
| Effect / keys 1 to 9 | Thermal, Neon edges, Pixelate, Glitch, Invert, Matrix rain, Starfield, Magnify, Your media |
| Strength | Pixel block size, glitch amount, edge gain, zoom amount, star speed |
| Upload media | An image or video that plays inside the window (cover-fit) |
| Snapshot / P | Save the current Studio picture as a PNG |
| Record | Record the Studio picture as a WebM clip; press again to stop and save |
| Clear / C | Remove the current window or shape |

While Studio is open the game is paused and its sound is muted; the camera, hand tracking and background keep running. The same applies to every mode other than Drive.

**Filters mode**

| Control | Action |
|---|---|
| Filter / keys 1 to 6, 0 | Dog, Cat, Winter snow, Cute hearts, Crown, Cyber visor; 0 turns the filter off |
| Open your mouth | Dog filter: tongue appears and wags |
| Snapshot / P, Record | Save a PNG, or record a WebM clip |

**Paint mode**

| Control | Action |
|---|---|
| Pinch thumb and index | Paint with the pinch point; release to finish the stroke (the pen ring shows where you are) |
| Mouse drag | Paint with the mouse when no hand is visible |
| Colour swatches, Rainbow, Brush size | Stroke look |
| Undo / U, Clear / C | Remove the last stroke, or everything |
| Snapshot / P, Record | Save a PNG, or record a WebM clip |

**Explore mode**

| Gesture (hands) | Mouse / keyboard | Action |
|---|---|---|
| Point | Move the mouse | Aim the cursor; objects under it are highlighted |
| Pinch on an object | Left press on an object | Pick it up; it follows the cursor at hand height |
| Open the pinch | Release | Put it down (it falls and settles on the ground) |
| Pinch on empty ground, drag | Left drag on empty ground | Move: the ground point under the cursor stays under it |
| Fist, drag | Right drag, arrow keys | Rotate and tilt the view |
| Pinch with both hands, spread or close | Mouse wheel, + and - | Zoom in or out |
| Peace sign | | Walk forward |
| | R | Reset the view |

Panel: **AR camera background** (shows the camera behind the world), **Time of day** slider (dawn, noon, dusk, night), **Reset view**, **Reset objects**, Snapshot, Record. The HUD shows the current gesture and the crystals on the pad.


---

## Desktop control (air mouse)

**Why a separate program.** A web page is sandboxed: it cannot move your operating-system cursor, click in other applications, or keep tracking when its tab is hidden. So the air mouse is a small Python program in `desktop/` that opens the camera itself, tracks your hand with the same MediaPipe model, and sends real mouse and keyboard input. Because it is its own process it runs fine behind your other windows. It shares the gesture vocabulary of the web modes.

### Run it

```bash
cd steersight-v2
pip install -r desktop/requirements.txt        # opencv-python, mediapipe (add pyautogui on macOS / Linux)
python desktop/steersight_desktop.py --self-test   # no camera, nothing is sent: checks the install and the engine
python desktop/steersight_desktop.py --dry-run --preview   # real camera, prints actions instead of sending them
python desktop/steersight_desktop.py --preview     # live, with a small camera window (q quits, p pauses)
python desktop/steersight_desktop.py               # live, fully in the background (Ctrl+C quits)
```

The first live run downloads the hand model (about 8 MB) to `desktop/models/`; use `--model PATH` to supply it yourself when offline. Start with `--dry-run --preview` to learn the gestures before it controls anything.

### Gestures

| Gesture | Action |
|---|---|
| **Point** (index finger out, other fingers curled) and move your hand | Move the cursor, like a trackpad: it moves by how far your hand moves |
| **Open palm, fist, or any other pose** | The cursor holds still. Lower your hand or rest it; nothing happens ("clutch") |
| **Quick pinch** (thumb touches index finger and lets go) | Left click |
| **Two quick pinches** | Double click (the second click lands on exactly the same spot) |
| **Pinch and hold**, or **pinch and move** | Press and drag; open the pinch to drop |
| **Quick thumb and middle-finger pinch** | Right click |
| **Peace sign** (index and middle up), move your hand up or down | Scroll (content follows your fingers; `--no-natural-scroll` inverts it) |
| **Both hands pinching**, spread or bring together | Zoom in or out (Ctrl + mouse wheel) |
| **Open-palm swipe** left or right | Back / Forward (Alt+Left / Alt+Right). Remap with `--map swipe_up=win+tab` etc. |
| **Both fists held for 1.5 s** | Pause or resume control |

Tips: keep your hand about an arm's length from the camera in even light, and make the pinch with firm contact. A quick tap clicks; holding for about half a second presses and holds.

### Options

| Option | Meaning |
|---|---|
| `--preview` | Small camera window with hand points and the current pose (q quits, p pauses) |
| `--dry-run` / `--backend dry` | Print actions, send nothing |
| `--backend NAME` | How input is sent: `auto` (default; Windows built-in or pyautogui), `windows`, `pyautogui` or `dry` |
| `--gain 1.5` | Cursor speed multiplier |
| `--no-natural-scroll`, `--no-swipe`, `--no-zoom` | Switch behaviours off |
| `--map swipe_left=alt+left` | Choose the key combination for a swipe (left, right, up, down) |
| `--camera N`, `--width`, `--height` | Camera choice and size |
| `--model PATH` | Hand model file |

### Safety

- **Take the mouse back at any time.** If you move the real mouse (more than 40 px away from where the agent put it), gestures pause for 2 seconds and control then resumes from where you left the cursor.
- **Pause gesture:** both fists for 1.5 s. **Quit:** Ctrl+C (or q in the preview window); any held mouse button is released on exit.
- A held button is also released when your hand disappears for 0.6 s, or when control is paused.
- Tracking glitches and hand swaps (a sudden jump bigger than 0.35 of the frame height) are ignored rather than moving the cursor.
- Only Alt+Left and Alt+Right are mapped by default; any other hotkeys must be requested with `--map`, and unknown keys are rejected.

### Platform support

| Platform | Input method | Status |
|---|---|---|
| Windows 10/11 | Built in (`user32.dll` through `ctypes`, no extra package; the process is made DPI-aware) | Written against the documented Windows API; not run on real Windows hardware yet |
| macOS | `pyautogui` (needs the Accessibility permission for your terminal) | Not tested |
| Linux, X11 | `pyautogui` | Not tested |
| Linux, Wayland | Not supported (Wayland blocks synthetic input from ordinary programs) | Use an X11 session or XWayland-based setup |

The gesture engine, key maps, safety rules, command line and the whole main loop are covered by `tests/desktop_test.py`; sending input to a real operating system and recognising your real hand with the real model are the parts you need to try on your own machine.

### How the engine works

`desktop/engine.py` is plain Python with no dependencies. It takes 21 landmarks per hand and a clock, and returns events (`move`, `click`, `down`, `up`, `scroll`, `zoom`, `key`, `pause`).

- **Poses.** Fingers are extended when the tip is more than 1.08 times as far from the wrist as the middle joint. The pinch ratio is the thumb-to-fingertip distance divided by palm size. A pinch starts below 0.32 and ends above 0.50 (hysteresis); the thumb must also be at least 0.12 closer to that finger than to the neighbouring one, which tells the index pinch from the middle-finger pinch. Pose changes need two consecutive frames, and frames where the raw pose disagrees with the settled pose are skipped.
- **Cursor.** Relative movement: the fingertip's movement between frames, smoothed with a One-Euro filter, times a gain of `screen_width / (0.5 * camera_aspect)` pixels per frame unit (half a camera width of hand travel crosses the screen) and a mild speed-dependent boost. Because only movement counts, lowering the hand or switching poses never makes the cursor jump, and it can reach every corner by repeated strokes.
- **Click without drift.** When a pinch starts, the cursor is moved back to where it was 0.12 s earlier (undoing the small drift caused by the fingers closing) and then held still. A pinch shorter than 0.40 s is a click on release. If the pinch lasts 0.45 s, or the hand moves more than 28 px while pinched, the left button is pressed (`down`) and the cursor then follows the hand until the pinch opens (`up`).
- **Double click.** A second pinch starting within 0.5 s and 40 px of the previous click snaps the cursor back to the exact click position, so the operating system sees two clicks on the same spot.
- **Scroll.** In the peace pose, vertical hand movement times 40 wheel notches per frame-height is accumulated and emitted as whole notches.
- **Zoom.** When both hands pinch, the change in distance between the two pinch points times 25 becomes Ctrl + wheel notches; any one-hand click or drag in progress is cancelled so it cannot fire.
- **Swipe.** With three or more fingers extended, the palm must travel at least 0.40 frame units within 0.35 s, mostly in one direction, with a 1.2 s cooldown.
- **Safety.** Pause gesture, mouse-override (done by the agent: it compares the real cursor position with the last position it set), release on hand loss, and the glitch guard described above.

---

## How it works

```mermaid
flowchart LR
  CAM[Webcam] --> VID[video element]
  VID --> HAND[MediaPipe Hand Landmarker]
  VID --> FACE[MediaPipe Face Landmarker]
  HAND --> ANG[Wheel angle]
  ANG --> OE[One-Euro filter]
  OE --> MAP[Neutral, dead zone, curve, gain]
  FACE --> YAW[Head yaw and iris gaze]
  MAP --> C[(Control state)]
  YAW --> C
  KB[Keyboard] --> SIM
  C --> SIM[Vehicle simulation]
  SIM --> GL[Three.js scene]
  SIM --> AUD[Web Audio]
  SIM --> HUD[Dashboard and cluster]
```

There are two loops:

1. **Vision loop** (`04-vision.js`): runs at most every 40 ms (about 25 Hz). It reads the newest video frame, runs the hand model (and the face model on every third to eighth iteration), and writes the latest steering, head yaw and tracking status into a shared control object `C`.
2. **Game loop** (`13-loop.js`): runs on `requestAnimationFrame` capped to 30 or 60 FPS. It reads `C`, blends it with keyboard input, advances the vehicle, traffic and scenery, draws the frame, updates audio and the dashboard.

The loops only communicate through `C` (steer, yaw, tracking flag, off-road flag, hand angle, vision time). The game smooths what it reads, so a slower vision rate does not make the car jerky. Any other input source can replace the vision loop by writing to `C`.

---

## Tech stack

| Area | Technology | Notes |
|---|---|---|
| Language | JavaScript (ES2020, classic scripts, shared global scope) | No framework, no bundler |
| Hand and face tracking | MediaPipe Tasks Vision 0.10.14 (`HandLandmarker`, `FaceLandmarker`) | WebAssembly, GPU delegate with CPU fallback; models `hand_landmarker.task` and `face_landmarker.task` (float16) |
| 3D rendering | Three.js r128 | WebGL, Lambert and Phong materials, `InstancedMesh`, fog, sprites |
| Camera | `navigator.mediaDevices.getUserMedia` | 320x240 or 640x480 at up to 30 FPS |
| 2D drawing | Canvas 2D | Procedural textures, instrument cluster, landmark overlay, page background |
| Audio | Web Audio API | Oscillators, filters, noise buffer |
| Studio, Filters, Paint | Canvas 2D (`getImageData`, clipping paths, gradients, Bezier paths), `MediaRecorder` | Per-pixel filters inside a clipped region; procedural face-filter art; PNG snapshot and WebM recording |
| Explore | Three.js (vertex-coloured terrain, `InstancedMesh`, sprites, points) plus hand-written camera, ray and physics maths | Diorama world with a transparent canvas for the AR background |
| Tests | Node.js scripts, Playwright (Python) | Logic tests with a recording 2D canvas and a three.js stand-in; real-browser test with a fake webcam |
| UI | HTML, CSS custom properties, inline SVG | Cut-corner panels via `clip-path`; no UI library |
| Fonts | Chakra Petch (UI), Oxanium (logo, numerals) | Google Fonts, with system fallbacks |
| Build | Python 3 standard library (`build.py`) | Concatenates CSS and JS into one HTML file |
| Tests | Node.js scripts (`tests/`) | Optional |

---

## Algorithms

### 1. Wheel angle from two hands

For each detected hand the grip point is the mean of four landmarks: wrist (0) and the index, middle and pinky knuckles (5, 9, 17). Coordinates are converted to **pixels** (`x * width`, `y * height`) before any angle is taken, because the normalised coordinates of a 4:3 frame would otherwise distort angles.

The frame is treated as mirrored (`x' = width - x`) so left and right match the player's view. The two grip points are sorted by `x'` (the handedness label is not used because it flips on mirrored video). With left point `L` and right point `R`:

```
angle = atan2(R.y - L.y, R.x - L.x)      in degrees
```

Level hands give 0. The right hand lower (a clockwise wheel turn) gives a positive angle, which steers right.

**One-hand fallback.** With one hand visible, the angle is the tilt of the wrist-to-middle-knuckle vector from vertical: `atan2(-dx, -dy)`, where `dx` and `dy` are the raw pixel differences (the minus sign on `dx` performs the mirroring).

**Tracking loss.** If no angle is available, the last steering value is held for 1 second; after that the steering returns to 0, the filter resets and the game pauses.

### 2. One-Euro filter

The raw angle is smoothed with a One-Euro filter, which removes jitter when the hands are nearly still and adds little lag when they move fast. For a sample `x` at time `t` with time step `dt`:

```
alpha(c)  = r / (r + 1),  r = 2*pi*c*dt
dx_hat   += alpha(d_cutoff) * ((x - x_prev)/dt - dx_hat)
cutoff    = min_cutoff + beta * |dx_hat|
x_hat    += alpha(cutoff) * (x - x_hat)
```

Parameters: wheel angle `min_cutoff = 1.0`, `beta = 0.05`; head yaw `min_cutoff = 0.8`, `beta = 0.02`; `d_cutoff = 1.0` for both. The filter is in `02-filters.js`.

### 3. Angle to steering

```
a = filtered_angle - neutral              neutral comes from calibration
if |a| <= dead_zone: steer = 0
a = sign(a) * (|a| - dead_zone)
s = clamp(a / (full_lock - dead_zone), -1, 1)
steer = clamp( sign(s) * |s|^1.3 * sensitivity, -1, 1 )
```

The exponent 1.3 gives finer control near the centre. **Calibration** averages the raw angle over 2 seconds and stores it as `neutral`.

### 4. Head yaw and gaze

- **Yaw:** the Face Landmarker returns a 4x4 facial transformation matrix (column-major). Yaw is `atan2(-R[2][0], hypot(R[0][0], R[1][0]))`, then One-Euro filtered. The pan value is `clamp(yaw / 35 * eye_sensitivity, -1, 1)`, and the camera turns up to about 0.6 rad (34 degrees) from it.
- **Gaze:** for each eye the iris centre (landmarks 468 and 473) is expressed as a fraction between the eye corners (33/133 and 362/263), minus 0.5; the two eyes are averaged.
- **Eyes off the road:** the player is "away" when `|yaw| > 28 / eye_sensitivity` degrees, or `|gaze| > 0.2 / eye_sensitivity`, or no face is found. After 1.5 s of continuous "away" the warning shows. **Eyes on road %** is attentive time divided by total tracked time.

### 5. Vision scheduling and adaptive load

- The vision loop skips iterations that arrive sooner than 40 ms after the last one.
- The face model runs every `FE`-th iteration, starting at 3. An exponential moving average of the per-iteration time is kept; when it exceeds 40 ms, `FE` is increased, up to 8.
- Both models try the GPU delegate first and fall back to the CPU delegate.
- **Per mode:** Drive runs hands plus the face model at the adaptive interval; Studio, Paint and Explore run hands only; Filters runs the face model on every iteration and skips the hand model. Shared state (`HAND`, `FACE`, `FACEt`, `MODE`) lets every mode read the latest landmarks.

### 6. Vehicle model

Lengths are in metres, speeds in m/s. Steering is smoothed first (`smoothed += (target - smoothed) * min(1, 16*dt)`).

**Longitudinal**

```
target_speed = 22 + min(26, 0.2 * elapsed)           cruise target ramps up
throttle     = W key ? 1 : clamp((target_speed - v) * 0.6, 0, 1)
accel        = (shifting ? 0 : throttle * 7 * (1 - v/62)) - 0.0009 v^2 - 0.12 - 9 * brake
v            = max(8, v + accel * dt)
```

The three terms model a power-limited engine, aerodynamic drag and rolling resistance.

**Gearbox.** Six gears with rpm-per-(m/s) ratios `[500, 300, 200, 140, 105, 80]`. Upshift above 5600 rpm, downshift below 2000 rpm, with a 0.25 s (up) or 0.15 s (down) torque cut. Displayed rpm is `max(900, v * ratio)` smoothed at 10/s.

**Lateral**

```
yaw_rate += ((steer * 18 / max(v, 5) - 2.5 * heading) - yaw_rate) * min(1, 9*dt)
heading  += yaw_rate * dt
x        += v * sin(heading) * dt
forward   = v * cos(heading)
```

Steering demands a yaw rate that falls with speed, so full lock produces roughly the same lateral speed (about 6 m/s) at any speed. The `-2.5 * heading` term stabilises the car and straightens it after you release the wheel. The first-order lag (rate 9/s) stands in for yaw inertia.

**Guardrail.** At `|x| > 5.4` the car is clamped, heading is halved, yaw rate is zeroed, speed drops 14 m/s per second and the view shakes.

**Camera.** View yaw is `-heading + head_look`; roll is `-yaw_rate * v * 0.0035 - steer * 0.01`; field of view is `70 + (v - 25) * 0.1`; a small speed-scaled bob is added.

### 7. Traffic, collisions and scoring

- A pool of 14 vehicles (8 sedans, 4 SUVs, 2 trucks) is reused; nothing is allocated per frame.
- Spawn interval is `(0.5 + rand * 0.5) * max(0.35, 1.4 - (v - 25)/40)` seconds, at `z = -150`, in one of four lane centres (`-4.5, -1.5, 1.5, 4.5`). Cars travel at 14 to 24 m/s, trucks at 9 to 13 m/s.
- **Passable gaps:** a spawn is rejected if two or more cars in other lanes are still near the spawn zone (so at most three of four lanes are blocked), or if the same lane is occupied there.
- **Collision:** axis-aligned overlap in road space. Crash when the car's length range overlaps the player's range `[-2.2, 1.4]` on z and `|dx| < half_width + 0.95` on x.
- **Near miss:** when a car's rear passes `z = 1.4` and `|dx| < half_width + 2.4`, the counter increases and 50 points are added. Distance also adds score.

### 8. Rendering techniques

- **Scrolling instead of moving:** the asphalt texture (a 256x512 canvas covering 12 m x 24 m) and the grass texture (covering 8 m) scroll by changing `texture.offset.y` at the forward speed, so the road geometry never moves.
- **Recycling:** guardrail posts (60), trees (64) and the overhead sign wrap from behind the player back to the horizon, with trees re-randomised each time.
- **Instancing:** posts and trees use `InstancedMesh` (a handful of draw calls); matrices are written each frame.
- **Static meshes:** meshes that never move have `matrixAutoUpdate` turned off.
- **Procedural textures:** asphalt (speckle noise, tyre-wear bands, patches, cracks, lane paint), grass, dashboard leather, sky gradient, sun and cloud sprites, tail-light and shadow blobs, instrument cluster, sign. No image files are loaded.
- **Fog and haze:** fog colour matches the horizon so distant hills fade out naturally.
- **Frame cap:** the loop returns early if less than `1000/fps - 2` ms has passed since the last frame.
- **Dynamic resolution:** once per second, if measured FPS is below 90% of the cap and the scale is above 0.4, the render scale drops by 0.08; if FPS is at least 97% of the cap and the scale is below the chosen maximum, it rises by 0.04.

### 9. Engine and road sound

A sawtooth oscillator at `rpm / 30` Hz (two firing pulses per revolution) plus a square oscillator at half that frequency go through a low-pass filter whose cutoff is `380 + 0.22 * rpm` Hz. Gain is `0.03 + 0.05 * throttle`. A looping white-noise buffer through a 900 Hz band-pass gives wind and road noise, with gain `min(0.05, 0.0011 * v)`. All parameters change with `setTargetAtTime` for click-free transitions. Audio is created on the first button click, as browsers require.

### 10. Animated page background

At start-up (and on resize) a half-resolution canvas is prepared once: a dark gradient, a faint 24 px grid, and 44 random circuit traces. Each trace starts on a 12 px grid point and takes 6 to 10 segments of 2 to 8 grid cells, turning 90 degrees left or right after each. Each trace stores cumulative segment lengths, and a pulse with a short fading trail travels along it at 28 to 88 px/s (position found by walking the cumulative lengths). Each frame only redraws the cached base image and about 260 small squares, at 20 FPS. The animation stops when the tab is hidden, when `prefers-reduced-motion` is set, or when the game runs below 75% of its target FPS for three seconds in a row (it resumes when the frame rate recovers).

### 11. Studio: finger frame, pinch draw and effects

**Finger frame.** From each of two hands, the thumb tip (landmark 4) and index tip (landmark 8) are converted to Studio-canvas pixels (480x360, mirrored: `x' = width - x`). The window is the bounding box of those four points. It must be larger than 30 px in both directions; its corners are smoothed each frame (`v += (target - v) * min(1, 16*dt)`), and it is cleared after 0.5 s without two hands. The frame shape (rectangle, ellipse, diamond) is a canvas path inside that box.

**Pinch draw.** For one hand, the pinch ratio is `distance(thumb tip, index tip) / distance(wrist, middle knuckle)`. A pinch starts below 0.32 and ends above 0.45 (hysteresis, so the shape does not flicker). While pinched, the index tip is appended to a polyline whenever it has moved more than 5 px. On release, if at least 9 points were captured, the polyline is closed into a polygon and used as the clipping path.

**Applying an effect.** Each frame the mirrored camera image is drawn to the canvas, then the region path is set as a clipping path and the effect runs only inside it:

| Effect | Method |
|---|---|
| Thermal | Luminance `(77r + 150g + 29b) >> 8` mapped through a 256-entry black, blue, magenta, orange, yellow, white lookup table |
| Neon edges | Sobel operator on luminance; edge magnitude scaled by `1 + strength/25` and mapped to cyan on dark violet |
| Pixelate | Region copied to a small canvas of `width/b` by `height/b` (`b = 4 + strength/6`), then drawn back with smoothing off |
| Glitch | Red channel shifted right and blue channel left by `2 + strength/8` px, every third row dimmed, and three random row bands displaced sideways on most frames |
| Invert | `255 - channel` |
| Matrix rain | Luminance tinted green, then columns of falling characters with a fading eight-character trail |
| Starfield | 140 stars on rays from the window centre; radius `R * 0.04 / z` with `z` shrinking over time, so stars accelerate outwards |
| Magnify | Source rectangle shrunk around the window centre by `1.3 + strength/60` and drawn back at full size |
| Your media | Uploaded image or video drawn cover-fit into the window's bounding box |

Per-pixel effects read and write only the `ImageData` of the window's bounding box, so a small window is cheap. The Studio loop runs at up to about 33 FPS.

**Capture.** Snapshot calls `canvas.toBlob` and downloads a PNG. Recording uses `canvas.captureStream(30)` with `MediaRecorder` (VP9 WebM where supported) and downloads the clip when stopped.

### 12. Gesture recognition

All modes that use hand gestures share `gesture(h)` (`16-gestures.js`). Landmarks are mirrored and scaled to height units (`x * 4/3`) so x and y distances are comparable. A finger counts as extended when its tip is more than 1.08 times as far from the wrist as its middle joint (tips 8, 12, 16, 20; joints 6, 10, 14, 18). The pinch ratio is `distance(thumb tip, index tip) / distance(wrist, middle knuckle)`. Classification, in priority order:

| Gesture | Rule |
|---|---|
| pinch | ratio below 0.38 |
| open | four fingers extended |
| fist | no fingers extended |
| point | only the index finger extended |
| peace | index and middle fingers extended only |

The result also carries the palm centre, the index-tip position and the pinch-point position as 0 to 1 mirrored screen coordinates.

### 13. Face filters

**Anchors.** `fAnchors` turns the face-mesh landmarks into pixel anchors on the mirrored 480x360 canvas: eye corners (33 and 263, sorted by screen x so the order never matters), forehead top (10), chin (152), nose tip (1), inner lips (13, 14), mouth corners (61, 291), cheek edges (234, 454) and irises (468, 473). From these it derives face height `H`, face width `w`, eye distance `io`, **head roll** `atan2(right_eye.y - left_eye.y, right_eye.x - left_eye.x)`, the eye centre, mouth centre and two cheek points. **Mouth open** is `clamp((distance(lips) / H - 0.03) / 0.07, 0, 1)`.

**Smoothing.** Landmarks arrive at about 25 Hz, so every anchor (numbers, points, nested values) is blended toward the newest value each frame with `1 - exp(-20 * dt)`. If no face has been seen for 400 ms the anchors are cleared and a hint is shown.

**Drawing.** Items attached to the head (ears, hat, crown) are drawn in a local frame translated to the forehead point and rotated by the head roll, so they tilt with the head. Everything is drawn with Canvas 2D paths and gradients; there are no image files. Particle effects (snow, hearts) are small arrays updated every frame: snowflakes fall with a sideways sine drift, hearts rise, wobble and fade over 2.2 s. The dog tongue length is `0.14 * H * mouthOpen` with a sine wag.

### 14. Air paint

The pen position is the pinch midpoint (hand) or the pointer (mouse), mapped to canvas pixels (the mouse is mapped through the letterboxed canvas rectangle). Pinching starts a stroke; a point is added only when it is more than 3 px from the last one; releasing stores the stroke if it has at least two points. Strokes are redrawn each frame in three passes (wide faint glow, solid colour, thin white core); the rainbow brush colours each segment by hue `(index * 5 + start) mod 360`.

### 15. Explore: camera, picking, carrying and physics

All interaction maths is plain numbers (no WebGL), so it is unit tested.

**Camera.** An orbit camera around a target `(tx, 0, tz)`: position `target + dist * (sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))`. The basis is `f` (toward the target), `r = normalise(-f.z, 0, f.x)`, `u = r x f`, the same basis three.js `lookAt` builds.

**Rays.** For a screen point `(nx, ny)` the ray direction is `normalise(f + r * x + u * y)` with `x = (2*nx - 1) * tan(fov/2) * aspect` and `y = (1 - 2*ny) * tan(fov/2)`. Rays are intersected with horizontal planes (`y = 0` for the ground, `y = 3` for the carrying height). `exProject` is the inverse.

**Picking.** Each object is a sphere of radius `1.5 * r + 0.15`; the nearest sphere along the ray wins.

**Carry state machine.** Each object is `rest`, `held` or `fall`. A pinch starting on an object marks it `held`; its target is the ray hit on the carrying plane and it follows with smoothing `min(1, 14*dt)` per frame, bobbing slightly at height 3. Releasing the pinch (or losing the hand) switches it to `fall`: `vy -= 18*dt`, and on touching the terrain (`exH(x, z) + r`) it bounces with 30% of the speed until the speed is below 2.5, then rests. Positions are clamped to the island (plus or minus 17).

**Move (pan).** A pinch on empty ground stores the ground point under the cursor. Each frame the target moves by `0.8 * (stored point - ground point now under the cursor)`, which makes the ground follow the hand and converges quickly.

**Rotate, zoom, walk.** A fist moving by `(dx, dy)` (height units) changes `yaw -= 3*dx` and `pitch += 2.5*dy` (limited to 0.2 to 1.35 rad). Two pinching hands set `dist = dist0 * span0 / span` (limited to 5 to 45), where `span` is the distance between the two pinch points. A peace sign moves the target forward at 6 m/s.

**Terrain.** `h(x, z) = smoothstep((r - 2.6) / 4) * (0.9 + 0.55 sin(0.3x) cos(0.34z) + 0.25 sin(0.7x + 0.5z))`: flat inside the pad radius, rolling hills outside; vertex colours blend light to dark green with height. The map sits on a solid earth block like a diorama.

**Goal.** A crystal counts when it is at rest within 2.3 m of the centre pad. When all five are on the pad the message appears and a particle burst plays.

**Day and night.** The time slider `v` gives `d = sin(v * pi)`. The sky colour blends night to sunset to day, hemisphere and sun intensity scale with `d`, the sun moves along an arc, and the fireflies fade in as `d` falls.

**AR.** The canvas is created transparent. With AR on, the scene background is cleared, fog is pushed far away, water and clouds are hidden, and a mirrored second `<video>` showing the same camera stream sits behind the canvas.

---

## Project structure

```
steersight/
  README.md
  build.py                  build tool (Python standard library only)
  .gitignore
  src/
    index.html              page template with build placeholders
    css/
      00-base.css           tokens, page base, background canvas, reduced motion
      10-logo.css           logo glitch animation
      20-layout.css         header, main grid, stage, tiles, sidebar
      30-components.css     panels, buttons, pills, bars, rows, overlay
      40-studio.css         mode switch and Studio canvas
      41-modes.css          stage layers for Explore, paint swatches
    js/                     bundled in filename order, one shared global scope
      00-settings.js        helpers, persisted settings, panel bindings
      01-logo.js            inline SVG logo
      02-filters.js         toast helper, One-Euro filter
      03-control.js         shared control state, angle-to-steer mapping
      04-vision.js          camera, MediaPipe setup, tracking loop, calibration
      05-renderer.js        Three.js renderer and camera, texture helpers
      06-sky.js             sky dome, sun, clouds, lights
      07-road.js            ground, asphalt, shoulders, guardrail, hills
      08-roadside.js        instanced posts and trees, overhead sign, scenery update
      09-traffic.js         vehicle models and pool
      10-cockpit.js         cockpit, instrument cluster, wheel, resize
      11-state.js           game state, keyboard, start / reset / game over
      12-audio.js           engine and road sound
      13-loop.js            main loop: simulation, traffic, camera, HUD
      14-background.js      animated circuit background
      15-studio.js          Studio mode, shared camera drawing, snapshot and recording
      16-gestures.js        shared hand-gesture recogniser
      17-filters.js         face filters (dog, cat, winter, cute, crown, visor)
      18-paint.js           air paint
      19-explore.js         Explore: AR diorama, picking, carrying, camera maths
      20-modes.js           mode switching and frame-rate pill
      99-main.js            boot
  desktop/                  the air-mouse agent (Python, separate from the web app)
    steersight_desktop.py   command line, camera loop, safety (mouse override), preview window
    engine.py               gesture-to-input engine (pure Python)
    backends.py             Windows (ctypes), pyautogui, dry-run and mock input backends
    tracker.py              MediaPipe hand tracking and model download
    synthetic.py            synthetic hands for tests and --self-test
    requirements.txt
  tests/
    harness.js              shared loader: recording 2D canvases, DOM stand-ins
    three_stub.js           three.js stand-in (keeps positions, renders nothing)
    smoke.js                boots the app and runs all five modes, 9 effects, 6 filters
    drive.js                steering, gearbox, collisions, near misses, spawning, pause
    studio.js               effects, finger-frame detection, pinch draw, capture
    gestures.js             gesture recogniser
    filters.js              face anchors, roll, mouth open, smoothing, every filter
    paint.js                strokes, undo, rainbow, hand and mouse input
    modes.js                mode switching and panel visibility
    explore.js              rays, picking, carry and drop, pan, zoom, orbit, walk, scoring
    physics.js              numeric check of the driving model
    desktop_test.py         47 tests for the desktop agent (Python, no hardware needed)
    browser_test.py         optional real-browser test (Playwright, fake webcam)
  dist/                     build output (git-ignored)
```

The JavaScript is written in a compact style. If you prefer expanded code, run a formatter over `src/js` (for example `npx prettier --write src/js`); the build does not care about formatting.

---

## Build system

`build.py` has no dependencies. It joins the CSS files and the JS files (each in filename order) and inserts them into `src/index.html` at three placeholders, producing a single self-contained HTML file.

| Command | What it does |
|---|---|
| `python build.py` | Build `dist/steersight.html` |
| `python build.py --min` | Build with minified CSS |
| `python build.py --check` | Build, then syntax-check the bundled JS with `node --check` |
| `python build.py --serve [--port N]` | Build, then serve `dist/` on `http://localhost:8000` |
| `python build.py --watch` | Rebuild whenever a file in `src/` changes |
| `python build.py --watch --serve` | Development loop |
| `python build.py --out dist/index.html` | Choose the output path |
| `python build.py --clean` | Delete `dist/` |

**Adding a module.** Create `src/js/NN-name.js` with a number that places it after anything it depends on. Because all files share one scope, a file can use anything declared in an earlier file at load time, and anything declared in any file inside functions that run later (such as the main loop).

**Template placeholders.** `src/index.html` must contain each of `<!-- build:banner -->`, `<!-- build:css -->` and `<!-- build:js -->` exactly once. The build stops with an error if one is missing, or if the JS contains `</script`.

**Deploying.** Upload `dist/steersight.html` (or an `index.html` build) to any static host over HTTPS.

---

## Tuning and performance

For a slow computer:

1. Set **Graphics** to Low and **Frame rate** to 30 FPS.
2. Keep **Camera size** at 320x240.
3. Turn off **Eye tracking** and **Head look** to skip the face model entirely.
4. Turn off **Show landmarks**.

Constants you may want to change:

| Where | Constant | Meaning |
|---|---|---|
| `04-vision.js` | `t0-last<40` | Minimum time between vision iterations (ms) |
| `04-vision.js` | `FE=3` | Initial face-model interval (iterations) |
| `04-vision.js` | `28/S.eye`, `.2/S.eye`, `1.5` | Off-road yaw limit, gaze limit, delay (s) |
| `02-filters.js` / `04-vision.js` | `new OE(1,.05)`, `new OE(.8,.02)` | Filter parameters |
| `03-control.js` | exponent `1.3` | Steering response curve |
| `13-loop.js` | `18`, `2.5`, `9` | Yaw-rate demand, stability gain, yaw lag rate |
| `13-loop.js` | `RT`, `5600`, `2000` | Gear ratios and shift points |
| `13-loop.js` | `22 + min(26, tm*.2)` | Cruise target speed ramp |
| `13-loop.js` | `5.4` | Guardrail distance from the centre line |
| `00-settings.js` | `S` defaults | Initial settings |

---

## Testing

```bash
python build.py --check          # syntax check of the bundled JS
for t in smoke drive studio gestures filters paint modes explore; do node tests/$t.js; done
node tests/physics.js            # speed, gear, rpm and the lateral response
python tests/browser_test.py     # optional: real Chromium with a fake webcam (pip install playwright)
python tests/desktop_test.py     # the desktop air-mouse agent: engine, safety, key maps, CLI, main loop
python desktop/steersight_desktop.py --self-test   # quick install check for the air mouse
```

**What the Node tests cover.** Syntax, missing variables, crashes in setup and every frame loop; the driving model (steering, guardrail, gearbox, brake and throttle, collisions, near misses, traffic spawning rules, pause on lost hands); the pixel maths of every Studio effect on synthetic images; finger-frame and pinch-draw detection from synthetic hands; gesture classification; face anchors, head roll, mouth-open measure, smoothing and drawing for every filter (the 2D canvas is a recording context, so the tests check that the right drawing happens); paint stroke capture; mode switching; and the whole Explore interaction logic (camera and ray maths, picking, pick up, carry, drop and bounce, pad scoring, pan convergence, zoom, orbit, walk, mouse input).

**What the real-browser test covers.** Over 60 checks in headless Chromium with a fake webcam: header and panel visibility in every mode, camera start, keyboard and mouse input, Studio effects on real pixels, filters drawn over an injected face, mouse painting, Explore picking and carrying through real mouse events, AR layer switching, snapshot and WebM downloads, no console errors, and no sideways scrolling at four window widths. It also saves screenshots so you can look at the result.

**What the desktop tests cover.** 47 tests: pose classification; cursor movement in all directions, clamping, gain, clutching and re-engaging without a jump, tracking-glitch rejection; click, double click, right click and the click-drift rewind; drag, long press and release when the hand is lost; scroll direction, zoom, swipes and their cooldown and remapping; the pause gesture and mouse override; the One-Euro filter; Windows key-code and mouse-flag tables; the agent's safety behaviour with a mock backend; the command line; the model downloader's error handling; the MediaPipe Tasks API names; and the full `main()` loop with a fake camera, tracker and clock.

**What is not covered.** The desktop tests cannot move a real cursor or run the real hand model. The test environments have no real camera, no MediaPipe models (landmarks are injected), no WebGL and no three.js, so the **3D output of Drive and Explore is not rendered or checked**, and neither are audio, real frame rates, or tracking accuracy. Those need a run in your own browser.

---

## Browser support, privacy and network use

- **Browsers:** current Chrome and Edge are the target. Firefox and Safari should work for most features but have had less attention; WebAssembly, WebGL and `getUserMedia` are required.
- **Camera access** needs `http://localhost` or HTTPS.
- **Privacy:** frames are processed in memory by MediaPipe in the page and are never stored or sent anywhere. Only your settings (slider values and toggles) are saved, in `localStorage`.
- **Network:** at start-up the page downloads Three.js, the MediaPipe library and models, and fonts from public CDNs. After they are cached by the browser it can start faster, but it is not designed to work fully offline. To go offline, host those files yourself and change the URLs in `src/index.html` (Three.js, fonts) and `04-vision.js` (MediaPipe, models).

---

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| "Camera or tracking models could not load" | Camera permission denied, camera in use by another app, no internet access to the CDNs, or the page is not on localhost/HTTPS. Check the browser console. You can still play with the keyboard. |
| Steering goes the wrong way | Run Calibrate with hands level. Check the preview: the image should be mirrored like a mirror. |
| Head look pans the wrong way | Turn on **Invert head look**. |
| Steering is twitchy | Raise **Dead zone**, lower **Steering sensitivity**, or lower the One-Euro `min_cutoff`. |
| Steering feels slow or heavy | Lower **Full lock angle**, raise **Steering sensitivity**, or raise the One-Euro `beta`. |
| Hands keep getting lost | Use better front light, avoid a bright window behind you, keep both hands fully in view, try Camera size 640x480. |
| Low FPS | See [Tuning and performance](#tuning-and-performance). The FPS pill turns amber when below 90% of the cap. |
| The Studio window does not appear | Keep all four fingertips (both thumbs and both index fingers) and both hands fully in view, with good front light. Try Camera size 640x480. In Pinch draw, pinch firmly so thumb and index tips touch. |
| Explore does not pick objects up | Pinch firmly so thumb and index tips touch, aim the fingertips at the object (it gets highlighted first), and keep the hand fully in view. Mouse left-press works the same way. |
| The face filter drifts or lags | Improve front lighting and face the camera; tracking runs about 25 times a second and the filter is smoothed, so very fast head movement lags slightly. |
| AR background is black | Start the camera first; the AR layer reuses the camera stream. |
| No sound | Click a start button first (browsers block audio before a click) and check **Engine sound**. |

---

## Known limitations and roadmap

- Hand and face tracking run on the main browser thread. On a very slow CPU this can compete with rendering. Moving MediaPipe to a Web Worker is the main performance improvement still to do.
- Throttle and brake by gesture (for example hands nearer to or farther from the camera) are not implemented; speed is automatic, with W and S on the keyboard.
- The rear-view mirror is a static housing, not a live view.
- The air mouse is hand-only (index finger and pinch), not gaze-based like Apple Vision Pro; the cursor is relative, so reaching far corners takes repeated strokes. Pinch and pose thresholds are first guesses, tuned on synthetic hands, and will need adjusting on real hands (they live at the top of `desktop/engine.py`'s `Config`). It does not work on Linux/Wayland.
- Face filters are drawn from landmark geometry, not from 3D face models: they follow position, scale, tilt and mouth opening but not turning the head far to the side. Only one face is tracked.
- Explore's carrying uses a fixed carrying height and a flat ground plane for pointing; there is no object stacking, and objects do not collide with each other or with trees.
- Studio effects run on the CPU on the main thread; large windows with the neon or glitch effect can lower the frame rate on slow machines. Studio output is 480x360 regardless of camera size.
- Scenery is a fixed daytime scene; there is no weather or time of day.
- Gaze is coarse (head yaw plus iris position) and is used for the off-road warning, not for aiming.
- The head-yaw sign convention can differ between cameras; use **Invert head look** if needed.
- Not yet tested across many webcams, lighting conditions and skin tones; the tracker's accuracy is MediaPipe's.

Ideas: worker-based vision, gesture throttle, curved roads and night mode, a live mirror, saved high scores, gamepad support, an input SDK so other games can use SteerSight as a controller.

---

## Credits and licences

- [MediaPipe Tasks Vision](https://developers.google.com/mediapipe) (Apache-2.0) for hand and face landmarks.
- [Three.js](https://threejs.org) (MIT) for 3D rendering.
- [Chakra Petch](https://fonts.google.com/specimen/Chakra+Petch) and [Oxanium](https://fonts.google.com/specimen/Oxanium), open fonts under the SIL Open Font License, served by Google Fonts.
- The One-Euro filter is from Casiez, Roussel and Vogel, "1 Euro Filter: A Simple Speed-based Low-pass Filter for Noisy Input in Interactive Systems" (CHI 2012).

Add your own licence file for the SteerSight code before publishing the repository.

---

## USED VERCEL V0 AGENT FOR FREE DEPLOYMENT IN CLOUD

---

## MADE COMPLETELY BY ANBU , SHESANTH WITH HELP OF CLAUDE & VS CODE :)
