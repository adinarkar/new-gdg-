import cv2
import json
import os

spots = []
current_spot = []

# Load predefined parking zones
with open("ParkingZone.json", "r") as f:
    parking_zones = json.load(f)

print("\nAvailable Parking Zones:\n")

for i, zone in enumerate(parking_zones):
    print(f"{i+1}. {zone['name']} (ID: {zone['id']})")

choice = int(input("\nSelect parking zone number: ")) - 1

selected_zone = parking_zones[choice]

parking_id = selected_zone["id"]
parking_name = selected_zone["name"]
parking_lat = selected_zone["lat"]
parking_lng = selected_zone["lng"]

print(f"\nSelected Parking: {parking_name}")
print(f"Location: {parking_lat}, {parking_lng}")


# Load video frame for marking
cap = cv2.VideoCapture("parking_video.mp4")
ret, frame = cap.read()

if not ret:
    print("Error loading video")
    exit()

frame_copy = frame.copy()


def mouse_click(event, x, y, flags, param):
    global current_spot

    if event == cv2.EVENT_LBUTTONDOWN:

        current_spot.append((x, y))
        print(f"Point added: {(x,y)}")

        cv2.circle(frame, (x, y), 5, (0,0,255), -1)

        if len(current_spot) > 1:
            cv2.line(frame, current_spot[-2], current_spot[-1], (255,0,0), 2)

        # If 4 points selected → parking spot created
        if len(current_spot) == 4:

            cv2.line(frame, current_spot[3], current_spot[0], (255,0,0), 2)

            spots.append(current_spot.copy())

            print(f"Parking spot saved: {current_spot}")

            current_spot.clear()

        cv2.imshow("Mark Parking Spots", frame)


cv2.imshow("Mark Parking Spots", frame)
cv2.setMouseCallback("Mark Parking Spots", mouse_click)

print("\nInstructions:")
print("Click 4 points to create a parking spot")
print("Press 's' to save")
print("Press 'q' to quit")

while True:

    key = cv2.waitKey(1) & 0xFF

    if key == ord('s'):
        break

    if key == ord('q'):
        print("Exited without saving")
        cv2.destroyAllWindows()
        exit()

cv2.destroyAllWindows()


# Save configuration
config_file = "parking_config.json"

if os.path.exists(config_file):
    with open(config_file, "r") as f:
        content = f.read().strip()

        if content:
            config_data = json.loads(content)
        else:
            config_data = {"parkings": []}
else:
    config_data = {"parkings": []}

parking_entry = {
    "parking_id": parking_id,
    "parking_name": parking_name,
    "lat": parking_lat,
    "lng": parking_lng,
    "spots": spots
}

# remove existing config if already present
config_data["parkings"] = [
    p for p in config_data["parkings"]
    if p["parking_id"] != parking_id
]

config_data["parkings"].append(parking_entry)


with open(config_file, "w") as f:
    json.dump(config_data, f, indent=4)

print(f"\nParking configuration saved for {parking_name}")