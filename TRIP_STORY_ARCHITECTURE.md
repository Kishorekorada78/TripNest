# TRIPNEST - SMART TRIP STORY & LOCATION TRACKING
## CORRECTED SYSTEM ARCHITECTURE DOCUMENT

This document specifies the technical design, new files, modified files, API endpoints, database schema, and integration points for the **Smart Trip Story & Location Tracking** feature, integrating all final corrections.

---

### 1. NEW DATABASE TABLES
New tables will be automatically mapped and created in the MySQL database via Hibernate (`spring.jpa.hibernate.ddl-auto=update`):

#### 1.1 `trip_location_samples` (Temporary Table)
Stores raw GPS coordinate samples during an active trip. Data is strictly temporary and is deleted once the trip story is successfully generated (`status = READY`).
*   `id` (BIGINT, Primary Key, Auto-increment)
*   `trip_id` (BIGINT, Foreign Key to `trips(id)`, Indexed)
*   `user_id` (BIGINT, Foreign Key to `users(id)`)
*   `latitude` (DOUBLE, Not Null)
*   `longitude` (DOUBLE, Not Null)
*   `accuracy` (DOUBLE, Not Null)
*   `recorded_at` (TIMESTAMP, Not Null)
*   `created_at` (TIMESTAMP, Not Null)
*   `updated_at` (TIMESTAMP, Not Null)

#### 1.2 `trip_stories` (Permanent Table)
Stores the summary and status of a processed trip story.
*   `id` (BIGINT, Primary Key, Auto-increment)
*   `trip_id` (BIGINT, Foreign Key to `trips(id)`, UNIQUE, Indexed)
*   `summary` (TEXT, Nullable)
*   `generated_at` (TIMESTAMP, Nullable)
*   `status` (VARCHAR/Enum: `GENERATING`, `READY`, `FAILED`)
*   `created_at` (TIMESTAMP, Not Null)
*   `updated_at` (TIMESTAMP, Not Null)

#### 1.3 `trip_story_events` (Permanent Table)
Stores the structured day-by-day timeline events for the trip story.
*   `id` (BIGINT, Primary Key, Auto-increment)
*   `trip_story_id` (BIGINT, Foreign Key to `trip_stories(id)`, Indexed)
*   `event_date` (DATE, Not Null)
*   `start_time` (TIME, Not Null)
*   `end_time` (TIME, Not Null)
*   `duration_minutes` (INT, Not Null)
*   `event_type` (VARCHAR/Enum: `START`, `MOVING`, `STAY`, `RETURN`, `GAP`)
*   `place_name` (VARCHAR, Nullable)
*   `description` (VARCHAR(1000), Not Null)
*   `created_at` (TIMESTAMP, Not Null)
*   `updated_at` (TIMESTAMP, Not Null)

---

### 2. NEW BACKEND FILES
All new logic is strictly isolated in dedicated classes to keep the core codebase pristine.

*   **[`TripLocationSample.java`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Backend/src/main/java/com/tripnest/backend/entity/TripLocationSample.java)**
    *   Entity representing `trip_location_samples` table. Extends `BaseEntity`.
*   **[`TripLocationSampleRepository.java`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Backend/src/main/java/com/tripnest/backend/repository/TripLocationSampleRepository.java)**
    *   Spring Data JPA repository. Declares queries like `findByTripIdOrderByRecordedAtAsc` and `deleteByTripId`.
*   **[`TripStory.java`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Backend/src/main/java/com/tripnest/backend/entity/TripStory.java)**
    *   Entity representing `trip_stories` table. Extends `BaseEntity`.
*   **[`TripStoryRepository.java`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Backend/src/main/java/com/tripnest/backend/repository/TripStoryRepository.java)**
    *   Spring Data JPA repository. Includes `findByTripId` and `existsByTripId`.
*   **[`TripStoryEvent.java`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Backend/src/main/java/com/tripnest/backend/entity/TripStoryEvent.java)**
    *   Entity representing `trip_story_events` table. Extends `BaseEntity`.
*   **[`TripStoryEventRepository.java`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Backend/src/main/java/com/tripnest/backend/repository/TripStoryEventRepository.java)**
    *   Spring Data JPA repository for processed story events.
*   **[`TripStoryStatus.java`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Backend/src/main/java/com/tripnest/backend/entity/enums/TripStoryStatus.java)**
    *   Enum defining `GENERATING`, `READY`, `FAILED`.
*   **[`TripStoryEventType.java`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Backend/src/main/java/com/tripnest/backend/entity/enums/TripStoryEventType.java)**
    *   Enum defining `START`, `MOVING`, `STAY`, `RETURN`, `GAP`.
*   **[`LocationSampleRequest.java`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Backend/src/main/java/com/tripnest/backend/dto/request/LocationSampleRequest.java)**
    *   DTO for location updates. Contains coordinates (`latitude`, `longitude`, `accuracy`) and `recordedAt`.
*   **[`TripStoryEventResponse.java`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Backend/src/main/java/com/tripnest/backend/dto/response/TripStoryEventResponse.java)**
    *   DTO for individual timeline events.
*   **[`TripStoryResponse.java`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Backend/src/main/java/com/tripnest/backend/dto/response/TripStoryResponse.java)**
    *   DTO representing the complete Trip Story, including daily grouped events and overall summary.
*   **[`TripStoryService.java`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Backend/src/main/java/com/tripnest/backend/service/TripStoryService.java)**
    *   Interface declaring methods:
        *   `void saveLocationSample(Long tripId, LocationSampleRequest request);`
        *   `TripStoryResponse getTripStory(Long tripId);`
        *   `void processTripStory(Long tripId);`
*   **[`TripStoryServiceImpl.java`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Backend/src/main/java/com/tripnest/backend/service/impl/TripStoryServiceImpl.java)**
    *   Implements story logic:
        *   Determines stays, movement, and gaps using the Haversine formula and timestamp differences.
        *   Ensures processing is completely **idempotent** by checking the current status of the story (`READY`, `GENERATING`, `FAILED`) before starting.
        *   Generates deterministic human-readable summaries and daily events without calling external place/mapping APIs (place names will state e.g., "this location" or "another location").
        *   Funnels process execution asynchronously, cleans up temporary GPS coordinates **only** upon success, and creates notifications.
*   **[`TripStoryController.java`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Backend/src/main/java/com/tripnest/backend/controller/TripStoryController.java)**
    *   Exposes endpoints with JWT protection.

---

### 3. NEW FRONTEND FILES
All frontend additions are fully modular and isolated inside `src/components/tripstory/`.

*   **[`tripStoryService.js`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Frontend/src/services/tripStoryService.js)**
    *   Exposes endpoints to post coordinates and fetch stories.
*   **[`TripStoryTrackingManager.jsx`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Frontend/src/components/tripstory/TripStoryTrackingManager.jsx)**
    *   Isolated tracking manager component.
    *   Determines whether the authenticated user has an active trip.
    *   Does not request location permission automatically.
    *   Shows/controls the explicit "Enable Location" consent modal or banner.
    *   Starts `<LocationCollector />` only after the user explicitly grants permission.
    *   Stops tracking when the trip is no longer active.
    *   Resumes tracking when the user returns to TripNest while the trip is still active and browser permission is available.
    *   Handles multiple active-trip situations according to existing TripNest business rules.
    *   Does not modify existing Dashboard logic.
*   **[`LocationCollector.jsx`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Frontend/src/components/tripstory/LocationCollector.jsx)**
    *   React component running the client-side tracking engine.
    *   Pushed coordinates only if mounted and active.
    *   Handles browser pause, tab close, and shutdown without inventing data.
*   **[`mockLocationProvider.js`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Frontend/src/components/tripstory/mockLocationProvider.js)**
    *   DEV-only mock location provider controlled by environment variable `VITE_TRIP_STORY_MOCK_MODE=false` (default: false).
    *   When enabled, overrides standard `navigator.geolocation.watchPosition` to simulate:
        *   **Location A (Stay)**: Periodic updates within a ~50-meter radius over 20 simulation minutes.
        *   **Location B (Movement)**: Moving coordinates stepping from Location A to Location C.
        *   **Gap**: A 45-minute pause without emitting coordinates, simulating inactive/shutdown browser.
        *   **Location C (Stay)**: Periodic coordinates within a ~50-meter radius.
    *   Never auto-enabled in production or standard local configurations.
*   **[`TripStoryView.jsx`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Frontend/src/components/tripstory/TripStoryView.jsx)**
    *   Renders tabbed navigation, stats overview, timeline flow, and overall summary of the trip story.

---

### 4. MODIFIED EXISTING FILES
Modifications are kept to the absolute minimum necessary for integration.

#### 4.1 Backend
*   **[`NotificationType.java`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Backend/src/main/java/com/tripnest/backend/entity/enums/NotificationType.java)**
    *   Add `TRIP_STORY_READY` enum value.
*   **[`TripServiceImpl.java`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Backend/src/main/java/com/tripnest/backend/service/impl/TripServiceImpl.java)**
    *   Under `syncTripStatuses()`, check for transition to `COMPLETED`. If detected, trigger `tripStoryService.processTripStory(tripId)` asynchronously.

#### 4.2 Frontend
*   **[`App.jsx`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Frontend/src/App.jsx)**
    *   Add Route `/trips/:tripId` to route requests to `<AppContent />` and parse path parameters.
    *   Mount the `<TripStoryTrackingManager />` component so it is active across the authenticated user session without modifying individual page components.
*   **[`TripDetails.jsx`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Frontend/src/pages/TripDetails.jsx)**
    *   Integrate `<TripStoryView />` at the top of the Notes tab, rendering manual personal notes below it. Parse search query parameters (`?tab=notes`) on load to initialize active tab selection.
*   **[`Header.jsx`](file:///d:/Projects/Infosys_VI_7.0/TripNest_Frontend/src/components/common/Header.jsx)**
    *   Enable notifications of type `TRIP_STORY_READY` to be clickable, redirecting to `/trips/{tripId}?tab=notes`.

---

### 5. NEW APIs
No endpoints exist for retrieving raw GPS data.

*   `POST /api/trip-story/trips/{tripId}/locations`
    *   Saves location coordinate sample. Rejects if user does not belong to trip, or if trip status is not `ACTIVE`.
*   `GET /api/trip-story/trips/{tripId}`
    *   Retrieves the processed `TripStoryResponse`. If status is `READY` or `FAILED`, returns the story details. If status is `GENERATING`, returns message. Rejects if user has no view permission.

---

### 6. MOVEMENT AND STAY CALCULATIONS
Calculations are calculated deterministically on the backend:
*   **Haversine Distance**: Mapped in `TripStoryServiceImpl` to calculate distances between coordinate pairs.
*   **Cluster Anchor**: An active stay cluster is defined by coordinates within a distance of `100 meters` (`STAY_DISTANCE_THRESHOLD_METERS`) from a starting anchor location.
*   **STAY Event**: If consecutive coordinate logs stay within the cluster for `15 minutes` or more (`STAY_DURATION_THRESHOLD_MINUTES`), a `STAY` event is created.
*   **MOVING Event**: Generated for travel periods between STAY locations.
*   **GAP Event**: Generated when two consecutive coordinates are separated by a timestamp difference of more than `30 minutes` (`LOCATION_MAX_GAP_THRESHOLD_MINUTES`). The description strictly states: *"No location data was available during this period."* No user activities are invented.
*   **START / RETURN Events**: Track the start of tracking and re-visits to existing stay coordinates.
