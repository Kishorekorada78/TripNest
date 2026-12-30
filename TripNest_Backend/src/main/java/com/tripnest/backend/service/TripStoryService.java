package com.tripnest.backend.service;

import com.tripnest.backend.dto.request.LocationSampleRequest;
import com.tripnest.backend.dto.response.TripStoryResponse;

public interface TripStoryService {

    void saveLocationSample(Long tripId, LocationSampleRequest request);

    TripStoryResponse getTripStory(Long tripId);

    void processTripStory(Long tripId);
}
