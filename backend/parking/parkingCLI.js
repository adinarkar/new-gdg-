const readline = require("readline");
const findNearestParking = require("./findNearestParking");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question("Enter destination latitude: ", lat => {

  rl.question("Enter destination longitude: ", lng => {

    const destination = {
      lat: parseFloat(lat),
      lng: parseFloat(lng)
    };

    const parking = findNearestParking(destination);

    console.log("\nNearest Parking Areas:\n");

    parking.forEach(p => {

      console.log(`
Parking: ${p.name}
Distance: ${p.distance.toFixed(2)} km
Free Slots: ${p.freeSlots}
Next Free Time: ${p.nextFreeTime}
`);

    });

    rl.close();

  });

});