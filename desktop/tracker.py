"""Hand tracking for the desktop agent: MediaPipe Hand Landmarker (Tasks API), the same model the web app uses."""
import os
import urllib.request

MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
DEFAULT_MODEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "models", "hand_landmarker.task")


def ensure_model(path=None, download=True):
    """Return the model file path, downloading it once (about 8 MB) if it is missing."""
    path = path or DEFAULT_MODEL
    if os.path.isfile(path):
        return path
    if not download:
        raise FileNotFoundError(path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    print("Downloading the hand-tracking model (about 8 MB, one time only)...")
    part = path + ".part"
    try:
        urllib.request.urlretrieve(MODEL_URL, part)
        os.replace(part, path)
    except Exception as e:
        raise SystemExit("Could not download the hand model (%s).\nDownload it by hand from:\n  %s\nand save it as:\n  %s\n"
                         "or pass --model PATH." % (e, MODEL_URL, path))
    return path


class HandTracker:
    def __init__(self, model_path=None, num_hands=2, confidence=0.5):
        import mediapipe as mp                       # imported here so the engine works without MediaPipe
        from mediapipe.tasks import python as mp_python
        from mediapipe.tasks.python import vision
        self.mp = mp
        options = vision.HandLandmarkerOptions(
            base_options=mp_python.BaseOptions(model_asset_path=ensure_model(model_path)),
            running_mode=vision.RunningMode.VIDEO, num_hands=num_hands,
            min_hand_detection_confidence=confidence, min_hand_presence_confidence=confidence, min_tracking_confidence=confidence)
        self.landmarker = vision.HandLandmarker.create_from_options(options)
        self._last_ms = -1

    def process(self, bgr, t_ms):
        """bgr: an OpenCV frame. Returns a list of hands, each a list of 21 (x, y) normalised points."""
        import cv2
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        ts = max(int(t_ms), self._last_ms + 1)       # MediaPipe needs strictly increasing timestamps
        self._last_ms = ts
        image = self.mp.Image(image_format=self.mp.ImageFormat.SRGB, data=rgb)
        result = self.landmarker.detect_for_video(image, ts)
        return [[(p.x, p.y) for p in hand] for hand in result.hand_landmarks]

    def close(self):
        self.landmarker.close()
