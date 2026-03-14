import cv2
import numpy as np
import json
import time
from ultralytics import YOLO

# -------------------------------
# Load YOLO model
# -------------------------------
model = YOLO("yolo11s.pt")

# -------------------------------
# Load parking spots dynamically
# -------------------------------
with open("parking_config.json", "r") as f:
    config = json.load(f)

# Show available parking areas
print("\nAvailable Parking Areas:\n")

for i, p in enumerate(config["parkings"]):
    print(f"{i+1}. {p['parking_id']}")

choice = int(input("\nSelect parking area: ")) - 1

selected_parking = config["parkings"][choice]

parking_id = selected_parking["parking_id"]
parking_spots = selected_parking["spots"]

print(f"Loaded {len(parking_spots)} parking spots")

# -------------------------------
# Video Source
# -------------------------------
cap = cv2.VideoCapture("parking_video.mp4")

# -------------------------------
# Detection Settings
# -------------------------------
VEHICLE_CLASSES = [2, 3, 5, 7]
CONFIDENCE = 0.30
COVERAGE_THRESHOLD = 0.50

# -------------------------------
# Live Data Update Settings
# -------------------------------
LIVE_DATA_FILE = "../parkingLiveData.json"
last_update_time = 0

while True:

    ret, frame = cap.read()
    if not ret:
        break

    free_spots = 0

    # -------------------------------
    # Run YOLO detection
    # -------------------------------
    results = model(frame, conf=CONFIDENCE, iou=0.5)[0]

    vehicles = []

    for box in results.boxes:

        cls = int(box.cls[0])
        conf = float(box.conf[0])

        if cls in VEHICLE_CLASSES:

            x1, y1, x2, y2 = map(int, box.xyxy[0])

            vehicles.append((x1, y1, x2, y2))

            cv2.rectangle(frame, (x1, y1), (x2, y2), (255, 0, 0), 2)
            cv2.putText(
                frame,
                f"{conf:.2f}",
                (x1, y1 - 5),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                (255, 0, 0),
                1,
            )

    # -------------------------------
    # Check parking occupancy
    # -------------------------------
    for spot in parking_spots:

        pts = np.array(spot, np.int32)

        mask = np.zeros(frame.shape[:2], dtype=np.uint8)
        cv2.fillPoly(mask, [pts], 255)

        spot_area = cv2.countNonZero(mask)

        occupied = False

        for (x1, y1, x2, y2) in vehicles:

            cx = int((x1 + x2) / 2)
            cy = int((y1 + y2) / 2)

            inside = cv2.pointPolygonTest(pts, (cx, cy), False)

            if inside >= 0:

                vehicle_mask = np.zeros(frame.shape[:2], dtype=np.uint8)
                cv2.rectangle(vehicle_mask, (x1, y1), (x2, y2), 255, -1)

                overlap = cv2.bitwise_and(mask, vehicle_mask)
                overlap_area = cv2.countNonZero(overlap)

                coverage_ratio = overlap_area / spot_area

                if coverage_ratio >= COVERAGE_THRESHOLD:
                    occupied = True
                    break

        if occupied:
            color = (0, 0, 255)
        else:
            color = (0, 255, 0)
            free_spots += 1

        cv2.polylines(frame, [pts], True, color, 2)

    # -------------------------------
    # Update parkingLiveData.json every 5 sec
    # -------------------------------
    current_time = time.time()

    if current_time - last_update_time >= 5:

        try:
            with open(LIVE_DATA_FILE, "r") as f:
                live_data = json.load(f)
        except:
            live_data = []

        found = False

        for p in live_data:
            if p["id"] == parking_id:
                p["totalSlots"] = len(parking_spots)
                p["freeSlots"] = free_spots
                p["nextFreeTime"] = None
                found = True
                break

        if not found:
            live_data.append({
                "id": parking_id,
                "totalSlots": len(parking_spots),
                "freeSlots": free_spots,
                "nextFreeTime": None
            })

        with open(LIVE_DATA_FILE, "w") as f:
            json.dump(live_data, f, indent=4)

        print(f"{parking_id} data updated")

        last_update_time = current_time

    # -------------------------------
    # Display free spots
    # -------------------------------
    cv2.putText(
        frame,
        f"Free Spots: {free_spots}",
        (30, 40),
        cv2.FONT_HERSHEY_SIMPLEX,
        1,
        (255, 255, 255),
        2,
    )

    cv2.imshow("Smart Parking Detection", frame)

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()