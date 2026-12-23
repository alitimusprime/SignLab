from pathlib import Path
import sys

import cv2
import mediapipe as mp
import numpy as np


# ==========================================
# 1. Configuration
# ==========================================

vision = mp.tasks.vision

clip = Path(sys.argv[1])

POSE_INDICES = [0, 11, 12, 13, 14, 15, 16]


# ==========================================
# 2. Configure pose detection model
# ==========================================

options = vision.PoseLandmarkerOptions(
    base_options=mp.tasks.BaseOptions(
        model_asset_path="data/pose_landmarker.task"
    ),
    running_mode=vision.RunningMode.VIDEO,
    num_poses=1
)


# ==========================================
# 3. Open video
# ==========================================

video = cv2.VideoCapture(str(clip))

if not video.isOpened():
    raise SystemExit(f"Cannot open {clip}")

fps = video.get(cv2.CAP_PROP_FPS)

frames = []
timestamps = []
visibility_scores = []

last_ms = -1


# ==========================================
# 4. Extract body landmarks
# ==========================================

try:
    with vision.PoseLandmarker.create_from_options(
        options
    ) as detector:

        while True:

            success, frame = video.read()

            if not success:
                break

            # Get timestamp

            ms = round(
                video.get(cv2.CAP_PROP_POS_MSEC)
            )

            if ms <= last_ms:
                ms = last_ms + max(
                    1, round(1000 / (fps or 30))
                )

            last_ms = ms

            # Convert BGR to RGB

            rgb = cv2.cvtColor(
                frame,
                cv2.COLOR_BGR2RGB
            )

            image = mp.Image(
                image_format=mp.ImageFormat.SRGB,
                data=rgb
            )

            # Detect body pose

            result = detector.detect_for_video(
                image,
                ms
            )

            # Reserve space for seven landmarks

            points = np.full(
                (7, 3),
                np.nan,
                dtype=np.float32
            )

            visibility = np.zeros(
                7,
                dtype=np.float32
            )

            # Extract selected landmarks

            if result.pose_landmarks:

                pose = result.pose_landmarks[0]

                for i, index in enumerate(POSE_INDICES):

                    landmark = pose[index]

                    points[i] = [
                        landmark.x,
                        landmark.y,
                        landmark.z
                    ]

                    visibility[i] = (
                        landmark.visibility
                        if landmark.visibility is not None
                        else np.nan
                    )

            frames.append(points)
            timestamps.append(ms)
            visibility_scores.append(visibility)

finally:
    video.release()


# ==========================================
# 5. Convert to NumPy arrays
# ==========================================

if not frames:
    raise SystemExit("No frames could be read.")

pose_xyz = np.stack(frames)

visibility_scores = np.stack(visibility_scores)


# ==========================================
# 6. Save extracted data
# ==========================================

output = Path("data") / f"{clip.stem}_pose.npz"

np.savez_compressed(
    output,
    pose_xyz=pose_xyz,
    time_ms=timestamps,
    visibility=visibility_scores
)


# ==========================================
# 7. Display extraction statistics
# ==========================================

detected = np.isfinite(pose_xyz[:, 0, 0])

print("Saved:", output)

print("Pose shape:", pose_xyz.shape)

print("Visibility shape:", visibility_scores.shape)

print("Total frames:", len(pose_xyz))

print("Frames with pose:", detected.sum())

print("Frames without pose:", (~detected).sum())

print(
    "Pose detection coverage:",
    round(detected.mean() * 100, 2),
    "%"
)