import React, { useEffect, useRef } from 'react';
import { mockWatchPosition, mockClearWatch } from './mockLocationProvider';
import { saveLocationSample } from '../../services/tripStoryService';

// Geolocation configuration constants
const LOCATION_MIN_INTERVAL = 60000; // 60 seconds minimum interval
const LOCATION_MIN_DISTANCE = 10;   // 10 meters minimum distance
const LOCATION_MAX_ACCEPTABLE_ACCURACY = 200; // 200 meters maximum accuracy threshold

// Haversine formula to compute distance in meters between two lat/lng pairs
const getDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371000; // Earth's radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const LocationCollector = ({ tripId, onStatusChange }) => {
  const watchIdRef = useRef(null);
  const lastUploadedRef = useRef({ latitude: null, longitude: null, timestamp: 0 });

  const isMockMode = import.meta.env.VITE_TRIP_STORY_MOCK_MODE === 'true';

  useEffect(() => {
    if (!navigator.geolocation) {
      onStatusChange('UNAVAILABLE', 'Your browser does not support Geolocation.');
      return;
    }

    const geolocator = isMockMode
      ? { watchPosition: mockWatchPosition, clearWatch: mockClearWatch }
      : navigator.geolocation;

    onStatusChange('REQUESTING');

    const handleSuccess = async (position) => {
      const { latitude, longitude, accuracy } = position.coords;
      const timestamp = position.timestamp;

      // 1. Discard inaccurate readings
      if (accuracy > LOCATION_MAX_ACCEPTABLE_ACCURACY) {
        console.warn(`[LocationCollector] Discarded sample due to poor accuracy (${accuracy}m > ${LOCATION_MAX_ACCEPTABLE_ACCURACY}m)`);
        return;
      }

      // 2. Perform distance and interval checks (skipped in mock mode for fast dev feedback)
      if (!isMockMode) {
        const lastUploaded = lastUploadedRef.current;
        const timeDiff = timestamp - lastUploaded.timestamp;
        
        if (lastUploaded.latitude !== null && lastUploaded.longitude !== null) {
          const distanceDiff = getDistance(
            lastUploaded.latitude,
            lastUploaded.longitude,
            latitude,
            longitude
          );

          if (timeDiff < LOCATION_MIN_INTERVAL && distanceDiff < LOCATION_MIN_DISTANCE) {
            console.log(`[LocationCollector] Skipped sample. Time diff: ${Math.round(timeDiff / 1000)}s, Distance: ${Math.round(distanceDiff)}m`);
            return;
          }
        }
      }

      // 3. Upload coordinate sample to database
      try {
        onStatusChange('ENABLED');
        const formattedDate = new Date(timestamp).toISOString();
        
        await saveLocationSample(tripId, {
          latitude,
          longitude,
          accuracy,
          recordedAt: formattedDate
        });

        // Update tracking reference point
        lastUploadedRef.current = { latitude, longitude, timestamp };
        console.log('[LocationCollector] Geolocation sample uploaded successfully:', { latitude, longitude, accuracy });
      } catch (error) {
        console.error('[LocationCollector] Failed to upload coordinate sample:', error);
        onStatusChange('ERROR', 'Failed to transmit coordinates to TripNest server.');
      }
    };

    const handleError = (error) => {
      console.error('[LocationCollector] Geolocation error:', error);
      let state = 'ERROR';
      let message = 'An unexpected error occurred.';

      switch (error.code) {
        case error.PERMISSION_DENIED:
          state = 'DENIED';
          message = 'Location permission was denied. You can enable it from your browser settings and try again.';
          break;
        case error.POSITION_UNAVAILABLE:
          state = 'UNAVAILABLE';
          message = 'Your device could not provide a location right now.';
          break;
        case error.TIMEOUT:
          state = 'UNAVAILABLE';
          message = 'Location request timed out.';
          break;
        default:
          break;
      }
      onStatusChange(state, message);
    };

    const options = {
      enableHighAccuracy: true,
      maximumAge: 10000,
      timeout: 15000
    };

    watchIdRef.current = geolocator.watchPosition(handleSuccess, handleError, options);

    return () => {
      if (watchIdRef.current !== null) {
        geolocator.clearWatch(watchIdRef.current);
        console.log(`[LocationCollector] Cleaned up geolocation watchId: ${watchIdRef.current}`);
      }
    };
  }, [tripId, isMockMode]);

  return isMockMode ? (
    <div className="fixed bottom-4 right-4 z-50 bg-slate-900 border border-sky-500 rounded-xl p-3 shadow-lg max-w-xs text-xs text-sky-400">
      <div className="flex items-center gap-2 font-bold mb-1">
        <span className="h-2.5 w-2.5 rounded-full bg-sky-400 animate-ping" />
        <span>Trip Story Mock Active</span>
      </div>
      <p className="text-[10px] text-slate-400">
        Simulating stay, movement, and gaps. Mode controlled by VITE_TRIP_STORY_MOCK_MODE.
      </p>
    </div>
  ) : null;
};

export default LocationCollector;
