package com.tripnest.backend.repository;

import com.tripnest.backend.entity.TripLocationSample;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TripLocationSampleRepository extends JpaRepository<TripLocationSample, Long> {

    List<TripLocationSample> findByTripIdOrderByRecordedAtAsc(Long tripId);

    void deleteByTripId(Long tripId);
}
