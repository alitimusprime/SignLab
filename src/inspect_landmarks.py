import numpy as np

# Load extracted data
data = np.load("data/test.npz")

xyz = data["xyz"]
timestamps = data["time_ms"]
handedness = data["handedness"]

print("Available arrays:", data.files)

print("\nCoordinates shape:", xyz.shape)
print("Timestamps shape:", timestamps.shape)
print("Handedness shape:", handedness.shape)

print("\nTotal coordinate slots:", xyz.size)
print("Valid coordinates:", np.isfinite(xyz).sum())
print("Missing coordinates:", np.isnan(xyz).sum())

# Calculate approximate FPS from timestamps
duration = (timestamps[-1] - timestamps[0]) / 1000

if duration > 0:
    fps = (len(timestamps) - 1) / duration
    print("\nAverage FPS:", round(fps, 2))

# Find a frame containing both hands
valid_frames = np.where(
    np.isfinite(xyz[:, :, 0, 0]).all(axis=1)
)[0]

if len(valid_frames) > 0:

    frame = valid_frames[0]

    print("\nFirst frame with both hands:", frame)

    print("\nHand labels:")
    print(handedness[frame])

    print("\nFirst hand coordinates:")
    print(xyz[frame, 0])

    print("\nWrist coordinates:")
    print(xyz[frame, 0, 0])

    print("\nIndex fingertip coordinates:")
    print(xyz[frame, 0, 8])

    print("\nThumb tip coordinates:")
    print(xyz[frame, 0, 4])
