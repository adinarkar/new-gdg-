const fs   = require("fs");
const path = require("path");

const zonePath   = path.join(__dirname, "../parking/parking_detection/ParkingZone.json");
const configPath = path.join(__dirname, "../parking/parking_detection/parking_config.json");
const livePath   = path.join(__dirname, "../parking/parkingLiveData.json");

function readJSON(p, fallback) {
    try {
        if (!fs.existsSync(p)) return fallback;
        const txt = fs.readFileSync(p, "utf8").trim();
        return txt ? JSON.parse(txt) : fallback;
    } catch(e) { return fallback; }
}

// GET /api/zones — returns ParkingZone.json list
exports.getZones = (req, res) => {
    res.json(readJSON(zonePath, []));
};

// POST /api/zones — add a new zone to ParkingZone.json
exports.addZone = (req, res) => {
    const { id, name, lat, lng } = req.body;
    if (!id || !name || lat == null || lng == null)
        return res.status(400).json({ success: false, message: "id, name, lat, lng required" });

    const zones = readJSON(zonePath, []);
    if (zones.find(z => z.id === id))
        return res.status(400).json({ success: false, message: "Zone ID already exists" });

    zones.push({ id, name, lat: parseFloat(lat), lng: parseFloat(lng) });
    fs.writeFileSync(zonePath, JSON.stringify(zones, null, 2));

    // Also add to parkingLiveData with 0 slots until detection runs
    const live = readJSON(livePath, []);
    if (!live.find(p => p.id === id)) {
        live.push({ id, totalSlots: 0, freeSlots: 0, nextFreeTime: null });
        fs.writeFileSync(livePath, JSON.stringify(live, null, 2));
    }

    res.json({ success: true, zone: { id, name, lat, lng } });
};

// GET /api/parkingConfig — returns parking_config.json
exports.getParkingConfig = (req, res) => {
    res.json(readJSON(configPath, { parkings: [] }));
};

// POST /api/parkingConfig — save slot polygon config for a zone
exports.saveParkingConfig = (req, res) => {
    const { parking_id, parking_name, lat, lng, spots } = req.body;
    if (!parking_id || !spots || !Array.isArray(spots))
        return res.status(400).json({ success: false, message: "parking_id and spots[] required" });

    const cfg = readJSON(configPath, { parkings: [] });

    // Remove existing entry for this parking_id
    cfg.parkings = cfg.parkings.filter(p => p.parking_id !== parking_id);
    cfg.parkings.push({ parking_id, parking_name, lat, lng, spots });

    fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2));

    // Update live data slot count
    const live = readJSON(livePath, []);
    const entry = live.find(p => p.id === parking_id);
    const liveOverride = req.body._liveOverride; // from browser detection

    if (entry) {
        entry.totalSlots = liveOverride ? liveOverride.totalSlots : spots.length;
        entry.freeSlots  = liveOverride ? liveOverride.freeSlots  : Math.min(entry.freeSlots, spots.length);
    } else {
        live.push({
            id: parking_id,
            totalSlots: liveOverride ? liveOverride.totalSlots : spots.length,
            freeSlots:  liveOverride ? liveOverride.freeSlots  : spots.length,
            nextFreeTime: null
        });
    }
    fs.writeFileSync(livePath, JSON.stringify(live, null, 2));

    res.json({ success: true, spotCount: spots.length });
};
