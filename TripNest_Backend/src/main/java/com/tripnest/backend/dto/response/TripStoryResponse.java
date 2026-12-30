package com.tripnest.backend.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TripStoryResponse {

    private Long id;
    private Long tripId;
    private String summary;
    private String status;
    private LocalDateTime generatedAt;
    private List<TripStoryEventResponse> events;
}
