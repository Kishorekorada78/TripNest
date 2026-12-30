import React, { useState, useEffect } from 'react';
import { getTripStory } from '../../services/tripStoryService';
import { 
  BookOpen, 
  MapPin, 
  Navigation, 
  AlertCircle, 
  PlayCircle, 
  Calendar, 
  Clock, 
  Compass,
  AlertTriangle
} from 'lucide-react';

const TripStoryView = ({ tripId }) => {
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeDay, setActiveDay] = useState('all'); // 'all' or specific date string

  const fetchStory = async () => {
    try {
      setLoading(true);
      const response = await getTripStory(tripId);
      if (response?.data?.success) {
        setStory(response.data.data);
      } else {
        setError('Failed to fetch trip story');
      }
    } catch (err) {
      console.error('Error fetching story:', err);
      setError('An error occurred while loading your trip story.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tripId) {
      fetchStory();
    }
  }, [tripId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-slate-500 dark:text-slate-400">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#0e87da] mb-3"></div>
        <p className="text-xs">Processing your Trip Story...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2 mb-6">
        <AlertTriangle className="h-4 w-4 flex-shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  if (!story || story.status === 'GENERATING') {
    return (
      <div className="p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 text-center mb-6">
        <Compass className="h-8 w-8 mx-auto text-[#0e87da] dark:text-sky-400 mb-3 animate-spin" />
        <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">Trip Story is generating</h4>
        <p className="text-xs text-slate-400 mt-1">Please check back in a moment once the story compilation finishes.</p>
      </div>
    );
  }

  if (story.status === 'FAILED') {
    return (
      <div className="p-6 rounded-2xl border border-rose-150 dark:border-rose-900 bg-rose-50/30 dark:bg-rose-950/10 text-center mb-6">
        <AlertCircle className="h-8 w-8 mx-auto text-rose-500 mb-3" />
        <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">Trip Story Generation Failed</h4>
        <p className="text-xs text-slate-400 mt-1">An error occurred while compiling your coordinate samples. You can sync again to retry.</p>
      </div>
    );
  }

  // Check if it's the default empty/placeholder story
  const isPlaceholder = story.events.length === 0;

  if (isPlaceholder) {
    return (
      <div className="p-6 rounded-2xl border border-slate-150 dark:border-slate-800/80 bg-slate-50/40 dark:bg-slate-900/10 text-center mb-6">
        <BookOpen className="h-8 w-8 mx-auto text-slate-350 dark:text-slate-600 mb-3" />
        <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400">{story.summary}</h4>
      </div>
    );
  }

  // Extract unique dates for day tabs
  const uniqueDates = [...new Set(story.events.map(e => e.eventDate))].sort();

  // Filter events based on active selection
  const filteredEvents = activeDay === 'all' 
    ? story.events 
    : story.events.filter(e => e.eventDate === activeDay);

  // Group events by date for rendering
  const groupedEvents = filteredEvents.reduce((acc, event) => {
    if (!acc[event.eventDate]) {
      acc[event.eventDate] = [];
    }
    acc[event.eventDate].push(event);
    return acc;
  }, {});

  const getEventIcon = (type) => {
    switch (type) {
      case 'START': return <PlayCircle className="h-4 w-4 text-emerald-500" />;
      case 'STAY': return <MapPin className="h-4 w-4 text-[#0e87da] dark:text-sky-400" />;
      case 'MOVING': return <Navigation className="h-4 w-4 text-amber-500 rotate-45" />;
      case 'GAP': return <AlertCircle className="h-4 w-4 text-slate-450 dark:text-slate-500" />;
      default: return <Compass className="h-4 w-4 text-slate-500" />;
    }
  };

  const formatEventTime = (timeStr) => {
    // Expects "HH:mm:ss" or "HH:mm"
    if (!timeStr) return '';
    const parts = timeStr.split(':');
    const hours = parseInt(parts[0], 10);
    const minutes = parseInt(parts[1], 10);
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHour = hours > 12 ? hours - 12 : (hours === 0 ? 12 : hours);
    return `${String(displayHour).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${ampm}`;
  };

  const getDayLabel = (dateStr, index) => {
    const d = new Date(dateStr);
    return `Day ${index + 1} (${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })})`;
  };

  return (
    <div className="mb-8">
      {/* 1. Header Summary Card */}
      <div className="p-5 rounded-2xl bg-gradient-to-br from-[#0e87da]/5 via-[#0e87da]/1 to-transparent dark:from-sky-950/15 dark:to-transparent border border-slate-100 dark:border-slate-800/80 shadow-sm mb-6">
        <div className="flex gap-3">
          <div className="p-2.5 rounded-xl bg-[#0e87da]/10 dark:bg-sky-900/20 text-[#0e87da] dark:text-sky-400">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-bold text-slate-800 dark:text-white">📖 Automatic Trip Story</h4>
            <p className="text-xs text-slate-650 dark:text-slate-300 mt-2 leading-relaxed italic">
              "{story.summary}"
            </p>
          </div>
        </div>

        {/* Story Stats row */}
        <div className="grid grid-cols-3 gap-2 border-t border-slate-100 dark:border-slate-800/60 mt-4 pt-4 text-center">
          <div>
            <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Days Tracked</span>
            <span className="text-sm font-bold text-slate-700 dark:text-slate-200 mt-0.5 block flex justify-center items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              {uniqueDates.length}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Stays Detected</span>
            <span className="text-sm font-bold text-slate-700 dark:text-slate-200 mt-0.5 block flex justify-center items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#0e87da] dark:text-sky-450" />
              {story.events.filter(e => e.eventType === 'STAY').length}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Travel Legs</span>
            <span className="text-sm font-bold text-slate-700 dark:text-slate-200 mt-0.5 block flex justify-center items-center gap-1">
              <Navigation className="h-3.5 w-3.5 text-amber-500 rotate-45" />
              {story.events.filter(e => e.eventType === 'MOVING').length}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Day Select Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-3 mb-6 scrollbar-thin">
        <button
          onClick={() => setActiveDay('all')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
            activeDay === 'all'
              ? 'bg-[#0e87da] text-white'
              : 'border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-655 dark:text-slate-400'
          }`}
        >
          Entire Trip
        </button>
        {uniqueDates.map((dateStr, idx) => (
          <button
            key={dateStr}
            onClick={() => setActiveDay(dateStr)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
              activeDay === dateStr
                ? 'bg-[#0e87da] text-white'
                : 'border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-655 dark:text-slate-400'
            }`}
          >
            {getDayLabel(dateStr, idx)}
          </button>
        ))}
      </div>

      {/* 3. Day-by-Day Timeline Render */}
      <div className="space-y-8">
        {Object.entries(groupedEvents).map(([dateStr, events]) => (
          <div key={dateStr} className="border-l border-slate-100 dark:border-slate-800/60 pl-6 ml-3 relative space-y-5">
            {/* Day Header badge */}
            <div className="absolute -left-[9px] -top-2 flex items-center justify-center h-4 w-4 rounded-full bg-white dark:bg-slate-900 border-2 border-[#0e87da]" />
            <h5 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">
              {new Date(dateStr).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
            </h5>

            {events.map((event) => (
              <div key={event.id} className="relative group pl-1">
                {/* Timeline node icon */}
                <div className="absolute -left-[32px] top-0.5 flex items-center justify-center h-4 w-4 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  {getEventIcon(event.eventType)}
                </div>

                {/* Event card content */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                  <div>
                    {/* Event Time */}
                    {event.eventType !== 'START' && (
                      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatEventTime(event.startTime)} - {formatEventTime(event.endTime)}
                        {event.durationMinutes > 0 && ` (${event.durationMinutes}m)`}
                      </span>
                    )}
                    {event.eventType === 'START' && (
                      <span className="text-[10px] font-bold text-emerald-500 block flex items-center gap-1">
                        <PlayCircle className="h-3 w-3" />
                        {formatEventTime(event.startTime)}
                      </span>
                    )}

                    {/* Event Description */}
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-350 mt-1 leading-normal">
                      {event.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export default TripStoryView;
