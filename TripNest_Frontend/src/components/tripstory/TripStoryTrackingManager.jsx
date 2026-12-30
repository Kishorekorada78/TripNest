import React, { useState, useEffect } from 'react';
import { useAppContext } from '../../context/AppContext';
import LocationCollector from './LocationCollector';
import { MapPin, X } from 'lucide-react';

const TripStoryTrackingManager = () => {
  const { trips, profile } = useAppContext();
  const [activeTrip, setActiveTrip] = useState(null);
  const [consent, setConsent] = useState(() => {
    // We defer reading localStorage until we have the active trip ID
    return null;
  });
  const [trackingStatus, setTrackingStatus] = useState('NOT_REQUESTED');
  const [statusMessage, setStatusMessage] = useState('');

  // 1. Identify active trips based on trip status
  useEffect(() => {
    if (!trips || trips.length === 0) {
      setActiveTrip(null);
      return;
    }

    // Find the first trip that is currently ACTIVE
    const active = trips.find(trip => trip.status === 'ACTIVE');
    setActiveTrip(active || null);
  }, [trips]);

  // 2. Sync consent from localStorage once active trip is resolved
  useEffect(() => {
    if (activeTrip) {
      const savedConsent = localStorage.getItem(`tripnest_story_consent_${activeTrip.id}`);
      setConsent(savedConsent || 'NOT_REQUESTED');
    } else {
      setConsent(null);
      setTrackingStatus('NOT_REQUESTED');
      setStatusMessage('');
    }
  }, [activeTrip]);

  const handleEnableLocation = () => {
    if (!activeTrip) return;
    localStorage.setItem(`tripnest_story_consent_${activeTrip.id}`, 'ENABLED');
    setConsent('ENABLED');
  };

  const handleDeclineLocation = () => {
    if (!activeTrip) return;
    localStorage.setItem(`tripnest_story_consent_${activeTrip.id}`, 'DECLINED');
    setConsent('DECLINED');
  };

  const handleStatusChange = (status, message = '') => {
    setTrackingStatus(status);
    setStatusMessage(message);
  };

  // Do not run if user is not authenticated or there are no active trips
  const isAuthenticated = !!profile && !!profile.email;
  if (!isAuthenticated || !activeTrip || !consent) {
    return null;
  }

  return (
    <>
      {/* 1. Explicit Consent Prompt (Visible only if NOT_REQUESTED) */}
      {consent === 'NOT_REQUESTED' && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm rounded-2xl border border-slate-200/60 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-5 shadow-2xl transition-all duration-300 animate-in slide-in-from-bottom-5">
          <div className="flex gap-3 items-start">
            <div className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-[#0e87da] dark:text-sky-400">
              <MapPin className="h-5 w-5 animate-bounce" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold text-slate-800 dark:text-white flex justify-between items-center">
                <span>Create Your Trip Story</span>
                <button 
                  onClick={handleDeclineLocation}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                TripNest can use your location during this active trip to automatically create a travel story.
              </p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                Your location is used only for this trip and raw coordinates will be removed after the story is generated.
              </p>
              
              <div className="flex gap-2 mt-4">
                <button
                  onClick={handleEnableLocation}
                  className="flex-1 h-9 rounded-xl bg-[#0e87da] hover:bg-[#0c76c0] text-xs font-bold text-white shadow-sm transition-colors"
                >
                  Enable Location
                </button>
                <button
                  onClick={handleDeclineLocation}
                  className="px-3 h-9 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400 transition-colors"
                >
                  Not Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Location Collector Engine (Mounted only if explicitly ENABLED) */}
      {consent === 'ENABLED' && (
        <LocationCollector 
          tripId={activeTrip.id} 
          onStatusChange={handleStatusChange} 
        />
      )}

      {/* 3. Handle specific error banner displays (DENIED, UNAVAILABLE, etc.) */}
      {(trackingStatus === 'DENIED' || trackingStatus === 'ERROR') && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm rounded-2xl border border-rose-200 dark:border-rose-950 bg-rose-50/90 dark:bg-rose-950/80 backdrop-blur-md p-4 shadow-xl text-xs text-rose-700 dark:text-rose-300 flex items-start gap-3 animate-in fade-in">
          <div className="flex-1">
            <span className="font-bold block">Trip Story tracking failed</span>
            <span className="text-[11px] mt-1 block leading-relaxed">{statusMessage}</span>
          </div>
          <button 
            onClick={() => setTrackingStatus('MUTED')} 
            className="text-rose-400 hover:text-rose-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </>
  );
};

export default TripStoryTrackingManager;
