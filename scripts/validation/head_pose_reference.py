import cv2
import numpy as np
import json
from pathlib import Path

WIDTH = 640
HEIGHT = 480

MODEL_3D = np.array([
    [0., 0., 0.],
    [0., -330., -65.],
    [-225., 170., -135.],
    [225., 170., -135.],
    [-150., -150., -125.],
    [150., -150., -125.]
], dtype=np.float64)

PNP_IDX = [1, 152, 33, 263, 61, 291]

CAMERA = np.array([
    [WIDTH, 0, WIDTH / 2],
    [0, WIDTH, HEIGHT / 2],
    [0, 0, 1]
], dtype=np.float64)

DIST = np.zeros((4, 1), dtype=np.float64)

def reference_head_pose(points):
    ok, rvec, _ = cv2.solvePnP(
        MODEL_3D,
        points,
        CAMERA,
        DIST,
        flags=cv2.SOLVEPNP_ITERATIVE
    )

    if not ok:
        raise RuntimeError("solvePnP failed")

    rotation, _ = cv2.Rodrigues(rvec)

    pitch, yaw, roll = cv2.RQDecomp3x3(rotation)[0]

    if abs(pitch) > 90:
        pitch -= 180.0 * np.sign(pitch)

    return {
        "pitch": float(pitch),
        "yaw": float(yaw),
        "roll": float(roll)
    }

cases = [
    ("neutral", 0, 0, 0),
    ("pitch_positive", 20, 0, 0),
    ("pitch_negative", -20, 0, 0),
    ("yaw_positive", 0, 30, 0),
    ("yaw_negative", 0, -30, 0),
    ("roll_positive", 0, 0, 15),
    ("roll_negative", 0, 0, -15),
    ("combined", 15, 25, -10),
    ("combined_negative", -20, -25, 15),
    ("pitch_correction", 170, 10, 5),
    ("frontal_flipped", 180, 0, 0),
    ("frontal_flipped_combined", 170, -20, 10)
]

results = []

for name, rx, ry, rz in cases:
    x, y, z = np.radians([rx, ry, rz])

    Rx = np.array([
        [1, 0, 0],
        [0, np.cos(x), -np.sin(x)],
        [0, np.sin(x), np.cos(x)]
    ])

    Ry = np.array([
        [np.cos(y), 0, np.sin(y)],
        [0, 1, 0],
        [-np.sin(y), 0, np.cos(y)]
    ])

    Rz = np.array([
        [np.cos(z), -np.sin(z), 0],
        [np.sin(z), np.cos(z), 0],
        [0, 0, 1]
    ])

    rotation = Rz @ Ry @ Rx
    rvec, _ = cv2.Rodrigues(rotation)

    tvec = np.array([
        [0.], [0.], [1200.]
    ])

    points, _ = cv2.projectPoints(
        MODEL_3D,
        rvec,
        tvec,
        CAMERA,
        DIST
    )

    points = points.reshape(-1, 2)

    landmarks = [
        {"x": 0.0, "y": 0.0}
        for _ in range(478)
    ]

    for idx, point in zip(PNP_IDX, points):
        landmarks[idx] = {
            "x": float(point[0] / WIDTH),
            "y": float(point[1] / HEIGHT)
        }

    expected = reference_head_pose(points)

    results.append({
        "name": name,
        "width": WIDTH,
        "height": HEIGHT,
        "landmarks": landmarks,
        "expected": expected
    })

    print(
        f"{name:28s} "
        f"Pitch={expected['pitch']:9.4f} "
        f"Yaw={expected['yaw']:9.4f} "
        f"Roll={expected['roll']:9.4f}"
    )

output = Path(__file__).parent / "head_pose_reference.json"

output.write_text(
    json.dumps(results, indent=2, allow_nan=False),
    encoding="utf-8"
)

print(f"\nGenerated {len(results)} reference cases.")
print(f"Saved: {output}")
