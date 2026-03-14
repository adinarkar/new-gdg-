const fs = require("fs");
const path = require("path");

const livePath = path.join(__dirname,"parkingLiveData.json");
const bookingPath = path.join(__dirname,"parkingBookings.json");

function bookParking(parkingId,vehicleNumber,arrivalTime,duration){

    const live = JSON.parse(fs.readFileSync(livePath));
    const bookings = JSON.parse(fs.readFileSync(bookingPath));

    // BUG FIX 4: original used `===` for id comparison but findNearestParking
    // stores ids as strings while parkingLiveData may have them as strings too —
    // however the type must be consistent. Normalise to String() to be safe.
    const parking = live.find(p => String(p.id) === String(parkingId));

    if(!parking || parking.freeSlots <= 0){
        return {
            success:false,
            message:"No slots available"
        };
    }

    const bookingId = "B"+Date.now();

    const booking = {
        bookingId,
        parkingId,
        vehicleNumber,
        arrivalTime,
        duration,
        status:"reserved"
    };

    bookings.push(booking);

    parking.freeSlots -= 1;

    fs.writeFileSync(livePath, JSON.stringify(live,null,2));
    fs.writeFileSync(bookingPath, JSON.stringify(bookings,null,2));

    return {success:true, booking};

}

function cancelBooking(bookingId){

    const live = JSON.parse(fs.readFileSync(livePath));
    const bookings = JSON.parse(fs.readFileSync(bookingPath));

    const booking = bookings.find(b => b.bookingId === bookingId);

    if(!booking){
        return {success:false, message:"Booking not found"};
    }

    // BUG FIX 5: original code called `parking.freeSlots += 1` without checking
    // whether the parking entry actually exists, causing a crash ("Cannot read
    // property 'freeSlots' of undefined") when the parkingId in the booking no
    // longer exists in live data.
    const parking = live.find(p => String(p.id) === String(booking.parkingId));

    if(!parking){
        return {success:false, message:"Parking zone not found"};
    }

    parking.freeSlots += 1;

    booking.status = "cancelled";

    fs.writeFileSync(livePath, JSON.stringify(live,null,2));
    fs.writeFileSync(bookingPath, JSON.stringify(bookings,null,2));

    return {success:true};

}

module.exports = {
    bookParking,
    cancelBooking
};
