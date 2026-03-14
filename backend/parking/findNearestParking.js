const fs = require("fs");
const path = require("path");

// File paths
const zonePath = path.resolve(__dirname, "parking_detection", "ParkingZone.json");
const livePath = path.resolve(__dirname, "parkingLiveData.json");

// Haversine distance
function getDistance(lat1, lon1, lat2, lon2) {

    const R = 6371;

    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1*Math.PI/180) *
        Math.cos(lat2*Math.PI/180) *
        Math.sin(dLon/2) * Math.sin(dLon/2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
}

// Safe JSON reader
function readJSON(file){

    try{

        if(!fs.existsSync(file)){
            console.log("File missing:", file);
            return [];
        }

        const data = fs.readFileSync(file,"utf8");

        return JSON.parse(data);

    }catch(err){

        console.error("JSON read error:", err);

        return [];
    }

}

// Main function
function findNearestParking(destLat,destLng){

    const zones = readJSON(zonePath);
    const liveData = readJSON(livePath);

    console.log("Zones:", zones);
    console.log("LiveData:", liveData);

    const parkings = [];

    for(const zone of zones){

        const live = liveData.find(
            p => String(p.id).trim() === String(zone.id).trim()
        );

        const freeSlots = live ? Number(live.freeSlots) : 0;

        const parking = {
            id: zone.id,
            name: zone.name,
            lat: zone.lat,
            lng: zone.lng,
            freeSlots: freeSlots,
            totalSlots: live ? live.totalSlots : 0,
            distance: getDistance(destLat,destLng,zone.lat,zone.lng)
        };

        console.log("Parking merged:", parking);

        parkings.push(parking);
    }

    // sort by nearest
    parkings.sort((a,b)=>a.distance-b.distance);

    console.log("Sorted parking:", parkings);

    // find available
    const available = parkings.find(p => p.freeSlots > 0);

    if(!available){
        console.log("No parking available");
        return null;
    }

    console.log("Selected parking:", available);

    return available;
}

module.exports = findNearestParking;