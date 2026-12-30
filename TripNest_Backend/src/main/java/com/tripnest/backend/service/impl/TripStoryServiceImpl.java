package com.tripnest.backend.service.impl;

import com.tripnest.backend.dto.request.LocationSampleRequest;
import com.tripnest.backend.dto.response.TripStoryEventResponse;
import com.tripnest.backend.dto.response.TripStoryResponse;
import com.tripnest.backend.entity.*;
import com.tripnest.backend.entity.enums.NotificationType;
import com.tripnest.backend.entity.enums.TripStoryEventType;
import com.tripnest.backend.entity.enums.TripStoryStatus;
import com.tripnest.backend.entity.enums.TripStatus;
import com.tripnest.backend.exception.BadRequestException;
import com.tripnest.backend.exception.ResourceNotFoundException;
import com.tripnest.backend.repository.*;
import com.tripnest.backend.service.NotificationService;
import com.tripnest.backend.service.TripStoryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class TripStoryServiceImpl implements TripStoryService {

    private final TripLocationSampleRepository locationSampleRepository;
    private final TripStoryRepository storyRepository;
    private final TripStoryEventRepository eventRepository;
    private final TripRepository tripRepository;
    private final TripMemberRepository tripMemberRepository;
    private final NotificationService notificationService;
    private final UserRepository userRepository;

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new AccessDeniedException("User is not authenticated");
        }
        String email = authentication.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private void validateTripAccess(Trip trip) {
        User currentUser = getCurrentUser();
        if (trip.getUser().getId().equals(currentUser.getId())) {
            return;
        }
        boolean isMember = tripMemberRepository.findByTripAndUser(trip, currentUser)
                .filter(m -> "ACCEPTED".equalsIgnoreCase(m.getStatus()))
                .isPresent();
        if (!isMember) {
            throw new AccessDeniedException("You do not have permission to access this trip.");
        }
    }

    @Override
    @Transactional
    public void saveLocationSample(Long tripId, LocationSampleRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Trip not found"));

        validateTripAccess(trip);

        // Check if trip status is active. Use dynamic status calculation to be robust.
        TripStatus calculatedStatus = TripStatus.calculateStatus(trip.getStartDate(), trip.getEndDate(), trip.getStatus());
        if (calculatedStatus != TripStatus.ACTIVE) {
            throw new BadRequestException("Location samples can only be accepted for ACTIVE trips.");
        }

        TripLocationSample sample = TripLocationSample.builder()
                .trip(trip)
                .user(getCurrentUser())
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .accuracy(request.getAccuracy())
                .recordedAt(request.getRecordedAt())
                .build();

        locationSampleRepository.save(sample);
    }

    @Override
    @Transactional(readOnly = true)
    public TripStoryResponse getTripStory(Long tripId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Trip not found"));

        validateTripAccess(trip);

        Optional<TripStory> storyOpt = storyRepository.findByTripId(tripId);
        if (storyOpt.isEmpty()) {
            return TripStoryResponse.builder()
                    .tripId(tripId)
                    .summary("Your automatic Trip Story will appear here after your trip is completed.")
                    .status("READY")
                    .events(Collections.emptyList())
                    .build();
        }

        TripStory story = storyOpt.get();
        List<TripStoryEventResponse> eventResponses = eventRepository.findByTripStoryIdOrderByEventDateAscStartTimeAsc(story.getId())
                .stream()
                .map(event -> TripStoryEventResponse.builder()
                        .id(event.getId())
                        .eventDate(event.getEventDate())
                        .startTime(event.getStartTime())
                        .endTime(event.getEndTime())
                        .durationMinutes(event.getDurationMinutes())
                        .eventType(event.getEventType().name())
                        .placeName(event.getPlaceName())
                        .description(event.getDescription())
                        .build())
                .collect(Collectors.toList());

        return TripStoryResponse.builder()
                .id(story.getId())
                .tripId(tripId)
                .summary(story.getSummary())
                .status(story.getStatus().name())
                .generatedAt(story.getGeneratedAt())
                .events(eventResponses)
                .build();
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void processTripStory(Long tripId) {
        log.info("[TripStoryService] Initiating story generation for trip: {}", tripId);

        // 1. Idempotency check: verify story existence and state
        Optional<TripStory> existingStoryOpt = storyRepository.findByTripId(tripId);
        if (existingStoryOpt.isPresent()) {
            TripStory existingStory = existingStoryOpt.get();
            if (existingStory.getStatus() == TripStoryStatus.READY || existingStory.getStatus() == TripStoryStatus.GENERATING) {
                log.info("[TripStoryService] Story already exists in status {} for trip: {}. Skipping.", existingStory.getStatus(), tripId);
                return;
            }
            // If failed, remove the previous record so we can clean-retry
            eventRepository.deleteAll(existingStory.getEvents());
            storyRepository.delete(existingStory);
            storyRepository.flush();
        }

        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Trip not found"));

        // Initialize story in GENERATING status to lock concurrent threads
        TripStory story = storyRepository.save(TripStory.builder()
                .trip(trip)
                .status(TripStoryStatus.GENERATING)
                .build());

        try {
            List<TripLocationSample> samples = locationSampleRepository.findByTripIdOrderByRecordedAtAsc(tripId);
            if (samples.isEmpty()) {
                story.setSummary("No location data was available during this trip.");
                story.setStatus(TripStoryStatus.READY);
                story.setGeneratedAt(LocalDateTime.now());
                storyRepository.save(story);
                
                locationSampleRepository.deleteByTripId(tripId);
                sendTripStoryNotifications(trip);
                log.info("[TripStoryService] Story generated successfully (empty) for trip: {}", tripId);
                return;
            }

            List<TripStoryEvent> generatedEvents = new ArrayList<>();
            Map<LocalDate, List<TripLocationSample>> samplesByDate = samples.stream()
                    .collect(Collectors.groupingBy(s -> s.getRecordedAt().toLocalDate(), TreeMap::new, Collectors.toList()));

            int stayCount = 0;
            int travelCount = 0;
            int gapCount = 0;

            for (Map.Entry<LocalDate, List<TripLocationSample>> entry : samplesByDate.entrySet()) {
                LocalDate date = entry.getKey();
                List<TripLocationSample> daySamples = entry.getValue();
                daySamples.sort(Comparator.comparing(TripLocationSample::getRecordedAt));

                // Add START tracking event for the day
                TripLocationSample firstSample = daySamples.get(0);
                generatedEvents.add(TripStoryEvent.builder()
                        .tripStory(story)
                        .eventDate(date)
                        .startTime(firstSample.getRecordedAt().toLocalTime())
                        .endTime(firstSample.getRecordedAt().toLocalTime())
                        .durationMinutes(0)
                        .eventType(TripStoryEventType.START)
                        .placeName("Tracking Started")
                        .description("Started tracking location at " + formatTime(firstSample.getRecordedAt().toLocalTime()))
                        .build());

                TripLocationSample anchor = firstSample;
                LocalTime clusterStartTime = anchor.getRecordedAt().toLocalTime();
                LocalTime clusterEndTime = anchor.getRecordedAt().toLocalTime();
                TripLocationSample lastSampleInCluster = anchor;

                for (int i = 1; i < daySamples.size(); i++) {
                    TripLocationSample s = daySamples.get(i);
                    Duration timeDiff = Duration.between(lastSampleInCluster.getRecordedAt(), s.getRecordedAt());

                    // A. GAP Detection: > 30 minutes missing
                    if (timeDiff.toMinutes() > 30) {
                        // 1. Finalize the active cluster first
                        int activeClusterDuration = (int) Duration.between(anchor.getRecordedAt(), lastSampleInCluster.getRecordedAt()).toMinutes();
                        if (activeClusterDuration >= 15) {
                            generatedEvents.add(createStayEvent(story, date, clusterStartTime, clusterEndTime, activeClusterDuration));
                            stayCount++;
                        } else if (activeClusterDuration > 0) {
                            generatedEvents.add(createMovingEvent(story, date, clusterStartTime, clusterEndTime, activeClusterDuration));
                            travelCount++;
                        }

                        // 2. Create GAP Event
                        int gapDuration = (int) timeDiff.toMinutes();
                        generatedEvents.add(TripStoryEvent.builder()
                                .tripStory(story)
                                .eventDate(date)
                                .startTime(clusterEndTime)
                                .endTime(s.getRecordedAt().toLocalTime())
                                .durationMinutes(gapDuration)
                                .eventType(TripStoryEventType.GAP)
                                .placeName("No Location Data")
                                .description("No location data was available during this period.")
                                .build());
                        gapCount++;

                        // 3. Start fresh cluster anchor
                        anchor = s;
                        clusterStartTime = s.getRecordedAt().toLocalTime();
                        clusterEndTime = s.getRecordedAt().toLocalTime();
                        lastSampleInCluster = s;
                    }
                    // B. Stay Clustering check: > 100 meters away
                    else if (calculateDistance(anchor.getLatitude(), anchor.getLongitude(), s.getLatitude(), s.getLongitude()) > 100) {
                        int activeClusterDuration = (int) Duration.between(anchor.getRecordedAt(), lastSampleInCluster.getRecordedAt()).toMinutes();
                        if (activeClusterDuration >= 15) {
                            generatedEvents.add(createStayEvent(story, date, clusterStartTime, clusterEndTime, activeClusterDuration));
                            stayCount++;
                        } else {
                            // If cluster duration is 0 (single coordinate transition), describe it as travel
                            generatedEvents.add(createMovingEvent(story, date, clusterStartTime, s.getRecordedAt().toLocalTime(), Math.max(1, (int) timeDiff.toMinutes())));
                            travelCount++;
                        }

                        anchor = s;
                        clusterStartTime = s.getRecordedAt().toLocalTime();
                        clusterEndTime = s.getRecordedAt().toLocalTime();
                        lastSampleInCluster = s;
                    }
                    // C. Coordinate is part of the current cluster
                    else {
                        clusterEndTime = s.getRecordedAt().toLocalTime();
                        lastSampleInCluster = s;
                    }
                }

                // Finalize any remaining active cluster at day end
                int finalClusterDuration = (int) Duration.between(anchor.getRecordedAt(), lastSampleInCluster.getRecordedAt()).toMinutes();
                if (finalClusterDuration >= 15) {
                    generatedEvents.add(createStayEvent(story, date, clusterStartTime, clusterEndTime, finalClusterDuration));
                    stayCount++;
                } else if (finalClusterDuration > 0) {
                    generatedEvents.add(createMovingEvent(story, date, clusterStartTime, clusterEndTime, finalClusterDuration));
                    travelCount++;
                }
            }

            // Generate deterministic summary
            long daysCount = samplesByDate.keySet().size();
            String summary = String.format("Your %s trip in review: tracked over %d days. No significant movement was detected overnight (likely overnight stay at the same location). Overall, recorded %d stays, %d travel movements, and experienced %d tracking gaps.",
                    trip.getTripName(), daysCount, stayCount, travelCount, gapCount);

            eventRepository.saveAll(generatedEvents);
            story.setSummary(summary);
            story.setStatus(TripStoryStatus.READY);
            story.setGeneratedAt(LocalDateTime.now());
            storyRepository.save(story);

            // Successful generation deletes raw coordinate samples
            locationSampleRepository.deleteByTripId(tripId);
            sendTripStoryNotifications(trip);
            log.info("[TripStoryService] Story generated successfully with {} events for trip: {}", generatedEvents.size(), tripId);

        } catch (Exception e) {
            log.error("[TripStoryService] Error generating story for trip: " + tripId, e);
            story.setStatus(TripStoryStatus.FAILED);
            storyRepository.save(story);
            // Failing retains coordinates to allow retry on next synchronization trigger
        }
    }

    private TripStoryEvent createStayEvent(TripStory story, LocalDate date, LocalTime start, LocalTime end, int duration) {
        String durationText = duration >= 60 ? (duration / 60) + "h " + (duration % 60) + "m" : duration + "m";
        return TripStoryEvent.builder()
                .tripStory(story)
                .eventDate(date)
                .startTime(start)
                .endTime(end)
                .durationMinutes(duration)
                .eventType(TripStoryEventType.STAY)
                .placeName("Location")
                .description("Stayed at this location for approximately " + durationText + ".")
                .build();
    }

    private TripStoryEvent createMovingEvent(TripStory story, LocalDate date, LocalTime start, LocalTime end, int duration) {
        return TripStoryEvent.builder()
                .tripStory(story)
                .eventDate(date)
                .startTime(start)
                .endTime(end)
                .durationMinutes(duration)
                .eventType(TripStoryEventType.MOVING)
                .placeName("Traveling")
                .description("Spent approximately " + duration + "m traveling between locations.")
                .build();
    }

    private String formatTime(LocalTime time) {
        int hour = time.getHour();
        int minute = time.getMinute();
        String ampm = hour >= 12 ? "PM" : "AM";
        int displayHour = hour > 12 ? hour - 12 : (hour == 0 ? 12 : hour);
        return String.format("%02d:%02d %s", displayHour, minute, ampm);
    }

    private double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371000; // Earth radius in meters
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    private void sendTripStoryNotifications(Trip trip) {
        try {
            String title = "📖 Trip Story Ready";
            String message = "Your " + trip.getTripName() + " trip has ended. Your complete trip story is ready.";

            // 1. Notify Owner
            notificationService.createNotification(trip.getUser(), title, message, NotificationType.TRIP_STORY_READY, trip.getId(), "TRIP");

            // 2. Notify Accepted Editors & Viewers
            trip.getTripMembers().stream()
                    .filter(m -> "ACCEPTED".equalsIgnoreCase(m.getStatus()))
                    .forEach(m -> notificationService.createNotification(m.getUser(), title, message, NotificationType.TRIP_STORY_READY, trip.getId(), "TRIP"));

        } catch (Exception e) {
            log.error("[TripStoryService] Failed to dispatch story readiness notifications", e);
        }
    }
}
