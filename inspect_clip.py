"""First exercise. Count decoded frames in a downloaded SignLab clip."""
from pathlib import Path
import sys

import cv2


def inspect_clip(path):
    capture = cv2.VideoCapture(str(path))
    try:
        if not capture.isOpened():
            raise SystemExit(f"Cannot open {path}")
        fps = capture.get(cv2.CAP_PROP_FPS)
        count = 0
        while True:
            ok, frame = capture.read()
            if not ok:
                break
            if count == 0:
                print("First frame (height, width, channels):", frame.shape)
            count += 1
        if count == 0:
            raise SystemExit("No readable frames.")
        print("Frames read:", count)
        if fps > 0:
            print(f"Reported file FPS: {fps:.1f}")
            print(f"Estimated playback duration: {count / fps:.2f} s")
    finally:
        capture.release()


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit('Usage: python inspect_clip.py "/path/to/your/recording.webm"')
    inspect_clip(Path(sys.argv[1]).expanduser())
