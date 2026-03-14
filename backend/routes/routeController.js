const findNearestParking = require("../parking/findNearestParking");
const {bookParking,cancelBooking} = require("../parking/parkingService");

exports.route = (req,res)=>{

    // BUG FIX 1: original code destructured only `destination` and ignored `source`.
    // The spec says the frontend sends both source and destination, so both must be
    // accepted (even if parking logic only uses destination).
    const {source, destination} = req.body;

    if(!destination || destination.lat == null || destination.lng == null){
        return res.status(400).json({error:"destination is required"});
    }

    const parking = findNearestParking(
        destination.lat,
        destination.lng
    );

    if(!parking){
        return res.json({
            parkingAvailable:false
        });
    }

    res.json({
        parkingAvailable:true,
        parking
    });

};

exports.bookParking = (req,res)=>{

    const {parkingId,vehicleNumber,arrivalTime,duration} = req.body;

    // BUG FIX 2: original code had no input validation; if any field was missing
    // parkingService would silently store a broken booking.
    if(!parkingId || !vehicleNumber || !duration){
        return res.status(400).json({
            success:false,
            message:"parkingId, vehicleNumber and duration are required"
        });
    }

    const result = bookParking(
        parkingId,
        vehicleNumber,
        arrivalTime,
        duration
    );

    res.json(result);

};

exports.cancelBooking = (req,res)=>{

    const {bookingId} = req.body;

    // BUG FIX 3: original code had no validation; a missing bookingId would crash
    // parkingService because it can't find undefined in the bookings array.
    if(!bookingId){
        return res.status(400).json({success:false, message:"bookingId is required"});
    }

    const result = cancelBooking(bookingId);

    res.json(result);

};
