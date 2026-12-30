package com.tripnest.backend.controller;

import com.tripnest.backend.common.ApiResponse;
import com.tripnest.backend.dto.request.LocationSampleRequest;
import com.tripnest.backend.dto.response.TripStoryResponse;
import com.tripnest.backend.service.TripStoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/trip-story/trips/{tripId}")
@RequiredArgsConstructor
public class TripStoryController {

    private final TripStoryService tripStoryService;

    @PostMapping("/locations")
    public ApiResponse<String> saveLocationSample(
            @PathVariable Long tripId,
            @Valid @RequestBody LocationSampleRequest request) {
        
        tripStoryService.saveLocationSample(tripId, request);
        return ApiResponse.<String>builder()
                .success(true)
                .message("Location sample saved successfully")
                .data("Location sample saved successfully")
                .build();
    }

    @GetMapping
    public ApiResponse<TripStoryResponse> getTripStory(@PathVariable Long tripId) {
        TripStoryResponse response = tripStoryService.getTripStory(tripId);
        return ApiResponse.<TripStoryResponse>builder()
                .success(true)
                .message("Trip story retrieved successfully")
                .data(response)
                .build();
    }
}
