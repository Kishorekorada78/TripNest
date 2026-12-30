# TRIPNEST - SMART TRIP STORY & LOCATION TRACKING
## SYSTEM ROLLBACK PLAN

This document details the exact rollback procedure to completely remove the Trip Story and Location Tracking feature and restore the codebase to its original state.

---

### 1. REVERT DATABASE CHANGES

Run the following SQL queries against the MySQL database to drop the custom tables created for this feature:

```sql
-- Drop the foreign keys and tables
DROP TABLE IF EXISTS trip_story_events;
DROP TABLE IF EXISTS trip_stories;
DROP TABLE IF EXISTS trip_location_samples;
```

---

### 2. DELETE NEW FILES

Delete all the new files created specifically for the Trip Story implementation:

#### 2.1 Backend Files
Remove these Java files from the `TripNest_Backend` codebase:
*   `TripNest_Backend/src/main/java/com/tripnest/backend/entity/TripLocationSample.java`
*   `TripNest_Backend/src/main/java/com/tripnest/backend/repository/TripLocationSampleRepository.java`
*   `TripNest_Backend/src/main/java/com/tripnest/backend/entity/TripStory.java`
*   `TripNest_Backend/src/main/java/com/tripnest/backend/repository/TripStoryRepository.java`
*   `TripNest_Backend/src/main/java/com/tripnest/backend/entity/TripStoryEvent.java`
*   `TripNest_Backend/src/main/java/com/tripnest/backend/repository/TripStoryEventRepository.java`
*   `TripNest_Backend/src/main/java/com/tripnest/backend/entity/enums/TripStoryStatus.java`
*   `TripNest_Backend/src/main/java/com/tripnest/backend/entity/enums/TripStoryEventType.java`
*   `TripNest_Backend/src/main/java/com/tripnest/backend/dto/request/LocationSampleRequest.java`
*   `TripNest_Backend/src/main/java/com/tripnest/backend/dto/response/TripStoryEventResponse.java`
*   `TripNest_Backend/src/main/java/com/tripnest/backend/dto/response/TripStoryResponse.java`
*   `TripNest_Backend/src/main/java/com/tripnest/backend/service/TripStoryService.java`
*   `TripNest_Backend/src/main/java/com/tripnest/backend/service/impl/TripStoryServiceImpl.java`
*   `TripNest_Backend/src/main/java/com/tripnest/backend/controller/TripStoryController.java`

#### 2.2 Frontend Files
Remove these React and Javascript files from the `TripNest_Frontend` codebase:
*   `TripNest_Frontend/src/services/tripStoryService.js`
*   `TripNest_Frontend/src/components/tripstory/TripStoryTrackingManager.jsx`
*   `TripNest_Frontend/src/components/tripstory/LocationCollector.jsx`
*   `TripNest_Frontend/src/components/tripstory/mockLocationProvider.js`
*   `TripNest_Frontend/src/components/tripstory/TripStoryView.jsx`

---

### 3. REVERT MODIFIED FILES (GIT CHECKOUT)

Discard the changes made to the existing codebase files by checking out their original versions from git:

#### 3.1 Backend
```bash
git checkout -- TripNest_Backend/src/main/java/com/tripnest/backend/entity/enums/NotificationType.java
git checkout -- TripNest_Backend/src/main/java/com/tripnest/backend/service/impl/TripServiceImpl.java
```

#### 3.2 Frontend
```bash
git checkout -- TripNest_Frontend/src/App.jsx
git checkout -- TripNest_Frontend/src/pages/TripDetails.jsx
git checkout -- TripNest_Frontend/src/components/common/Header.jsx
```

---

### 4. VERIFY REVERSION
After reverting files and database tables:
1.  Run backend compile:
    ```bash
    cd TripNest_Backend
    mvn clean compile
    ```
2.  Run backend tests:
    ```bash
    mvn test
    ```
3.  Run frontend build:
    ```bash
    cd ../TripNest_Frontend
    npm run build
    ```
4.  Launch the application and verify that login, registration, dashboard, expenses, planner, and manual trip notes function exactly as before, with no runtime console errors.
```
