// DEV-only mock location provider
// Simulates Location A (Stay) -> Movement -> Location B (Stay) -> Gap -> Location C (Stay)
// Controlled by VITE_TRIP_STORY_MOCK_MODE=false in the environment

const mockCoordinates = [
  // 1. Stay at Location A (Bengaluru Central) - 09:00 AM to 09:15 AM
  { lat: 12.9716, lng: 77.5946, accuracy: 10, timeOffset: 0 },       // 09:00 AM
  { lat: 12.9717, lng: 77.5947, accuracy: 12, timeOffset: 5 * 60 },  // 09:05 AM
  { lat: 12.9716, lng: 77.5945, accuracy: 8,  timeOffset: 10 * 60 }, // 09:10 AM
  { lat: 12.9715, lng: 77.5946, accuracy: 11, timeOffset: 15 * 60 }, // 09:15 AM

  // 2. Movement to Location B - 09:20 AM to 09:25 AM
  { lat: 12.9750, lng: 77.5980, accuracy: 22, timeOffset: 20 * 60 }, // 09:20 AM (Moving)
  { lat: 12.9800, lng: 77.6030, accuracy: 25, timeOffset: 25 * 60 }, // 09:25 AM (Moving)

  // 3. Stay at Location B (Indiranagar) - 09:30 AM to 09:40 AM
  { lat: 12.9850, lng: 77.6100, accuracy: 10, timeOffset: 30 * 60 }, // 09:30 AM
  { lat: 12.9851, lng: 77.6101, accuracy: 15, timeOffset: 35 * 60 }, // 09:35 AM
  { lat: 12.9850, lng: 77.6099, accuracy: 9,  timeOffset: 40 * 60 }, // 09:40 AM

  // 4. Simulated GAP - No coordinates are sent between 09:40 AM and 10:45 AM (65-minute difference)

  // 5. Stay at Location C (Manyata Tech Park) - 10:45 AM to 10:55 AM
  { lat: 13.0450, lng: 77.6200, accuracy: 12, timeOffset: 105 * 60 }, // 10:45 AM
  { lat: 13.0451, lng: 77.6201, accuracy: 14, timeOffset: 110 * 60 }, // 10:50 AM
  { lat: 13.0449, lng: 77.6198, accuracy: 10, timeOffset: 115 * 60 }  // 10:55 AM
];

let activeIntervals = {};

export const mockWatchPosition = (successCallback, errorCallback, options) => {
  const watchId = Math.floor(Math.random() * 1000000);
  let currentIndex = 0;
  
  // Starting timestamp matches the current real time, but progressive updates will project forward in time
  const baseTime = Date.now();

  console.log(`[TripStory Mock Mode] Starting mock location tracking with watchId: ${watchId}`);

  // Emit coordinate updates sequentially every 4 seconds for fast local testing
  const intervalId = setInterval(() => {
    if (currentIndex >= mockCoordinates.length) {
      console.log(`[TripStory Mock Mode] Mock location sequence complete for watchId: ${watchId}`);
      clearInterval(intervalId);
      return;
    }

    const currentCoord = mockCoordinates[currentIndex];
    
    // Construct real Geolocation Position object
    const position = {
      coords: {
        latitude: currentCoord.lat,
        longitude: currentCoord.lng,
        accuracy: currentCoord.accuracy,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null
      },
      // Progressive timestamp offsets simulation
      timestamp: baseTime + (currentCoord.timeOffset * 1000)
    };

    console.log(`[TripStory Mock Mode] watchId ${watchId} emitting sample ${currentIndex + 1}/${mockCoordinates.length}:`, {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
      timestamp: new Date(position.timestamp).toLocaleTimeString()
    });

    successCallback(position);
    currentIndex++;
  }, 4000);

  activeIntervals[watchId] = intervalId;
  return watchId;
};

export const mockClearWatch = (watchId) => {
  if (activeIntervals[watchId]) {
    console.log(`[TripStory Mock Mode] Clearing mock watchId: ${watchId}`);
    clearInterval(activeIntervals[watchId]);
    delete activeIntervals[watchId];
  }
};
