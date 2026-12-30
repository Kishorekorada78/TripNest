package com.tripnest.backend.repository;

import com.tripnest.backend.entity.TripStory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TripStoryRepository extends JpaRepository<TripStory, Long> {

    Optional<TripStory> findByTripId(Long tripId);

    boolean existsByTripId(Long tripId);
}
