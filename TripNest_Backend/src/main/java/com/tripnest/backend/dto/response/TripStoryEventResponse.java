package com.tripnest.backend.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TripStoryEventResponse {

    private Long id;
    private LocalDate eventDate;
    private LocalTime startTime;
    private LocalTime endTime;
    private Integer durationMinutes;
    private String eventType;
    private String placeName;
    private String description;
}
