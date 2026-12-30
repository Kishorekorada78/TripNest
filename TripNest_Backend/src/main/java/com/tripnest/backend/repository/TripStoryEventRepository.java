package com.tripnest.backend.repository;

import com.tripnest.backend.entity.TripStoryEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TripStoryEventRepository extends JpaRepository<TripStoryEvent, Long> {

    List<TripStoryEvent> findByTripStoryIdOrderByEventDateAscStartTimeAsc(Long tripStoryId);
}
