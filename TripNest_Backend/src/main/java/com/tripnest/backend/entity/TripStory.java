package com.tripnest.backend.entity;

import com.tripnest.backend.common.BaseEntity;
import com.tripnest.backend.entity.enums.TripStoryStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "trip_stories")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TripStory extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trip_id", nullable = false, unique = true)
    private Trip trip;

    @Column(columnDefinition = "TEXT")
    private String summary;

    private LocalDateTime generatedAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TripStoryStatus status;

    @OneToMany(
            mappedBy = "tripStory",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    @Builder.Default
    private List<TripStoryEvent> events = new ArrayList<>();
}
