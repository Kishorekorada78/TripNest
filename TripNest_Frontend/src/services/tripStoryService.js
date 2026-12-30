import API from "./api";

/**
 * Sends a coordinates sample to the backend for an active trip.
 * @param {string|number} tripId 
 * @param {object} locationData { latitude, longitude, accuracy, recordedAt }
 */
export const saveLocationSample = (tripId, locationData) => {
  return API.post(`/trip-story/trips/${tripId}/locations`, locationData);
};

/**
 * Retrieves the compiled trip story (status, summary, timeline events) for a trip.
 * @param {string|number} tripId 
 */
export const getTripStory = (tripId) => {
  return API.get(`/trip-story/trips/${tripId}`);
};
