from pathlib import Path
import sys

import cv2
import mediapipe as mp
import numpy as np


# ==========================================
# 1. Configure MediaPipe
# ==========================================

vision = mp.tasks.vision

clip = Path(sys.argv[1])

options = vision.HandLandmarkerOptions(
    base_options=mp.tasks.BaseOptions(
        model_asset_path="data/hand_landmarker.task"
    ),
    running_mode=vision.RunningMode.VIDEO,
    num_hands=2,
)


# ==========================================
# 2. Open the video
# ==========================================

video = cv2.VideoCapture(str(clip))

if not video.isOpened():
    raise SystemExit(f"Cannot open {clip}")

frames = []
times = []
labels = []

fps = video.get(cv2.CAP_PROP_FPS)

last_ms = -1


# ==========================================
# 3. Process every frame
# ==========================================

try:
    with vision.HandLandmarker.create_from_options(
        options
    ) as detector:

        while True:

            ok, frame = video.read()

            if not ok:
                break

            # Get frame timestamp in milliseconds.

            ms = round(
                video.get(cv2.CAP_PROP_POS_MSEC)
            )

            if ms <= last_ms:
                ms = last_ms + max(
                    1, round(1000 / (fps or 30))
                )

            last_ms = ms

            # Convert OpenCV BGR image to RGB.

            rgb = cv2.cvtColor(
                frame,
                cv2.COLOR_BGR2RGB
            )

            image = mp.Image(
                image_format=mp.ImageFormat.SRGB,
                data=rgb
            )

            # Detect hands.

            result = detector.detect_for_video(
                image,
                ms
            )

            # Allocate space for two hands.

            points = np.full(
                (2, 21, 3),
                np.nan,
                dtype=np.float32
            )

            names = ["", ""]

            # Extract coordinates.

            for i, hand in enumerate(
                result.hand_landmarks
            ):

                points[i] = [
                    [p.x, p.y, p.z]
                    for p in hand
                ]

                names[i] = (
                    result.handedness[i][0].category_name
                )

            frames.append(points)
            times.append(ms)
            labels.append(names)

finally:
    video.release()


# ==========================================
# 4. Convert data into a NumPy array
# ==========================================

if not frames:
    raise SystemExit("No frames could be read.")

xyz = np.stack(frames)


# ==========================================
# 5. Save extracted landmarks
# ==========================================

out = Path("data") / (clip.stem + ".npz")

np.savez_compressed(
    out,
    xyz=xyz,
    time_ms=times,
    handedness=labels
)


# ==========================================
# 6. Display statistics
# ==========================================

counts = np.isfinite(
    xyz[:, :, 0, 0]
).sum(axis=1)

print("Saved", out, "with shape", xyz.shape)

print(
    "Frames with 0, 1, 2 hands:",
    np.bincount(counts, minlength=3)
)