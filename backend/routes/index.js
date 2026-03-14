const express = require("express");
const router  = express.Router();

const routeController     = require("./routeController");
const detectionController = require("./detectionController");

// ── Existing routes ──────────────────────────────────
router.post("/route",         routeController.route);
router.post("/bookParking",   routeController.bookParking);
router.post("/cancelBooking", routeController.cancelBooking);

// ── Detection / Zone management ──────────────────────
router.get ("/zones",          detectionController.getZones);
router.post("/zones",          detectionController.addZone);
router.get ("/parkingConfig",  detectionController.getParkingConfig);
router.post("/parkingConfig",  detectionController.saveParkingConfig);

module.exports = router;
