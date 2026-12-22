package com.ticketing.booking.domain;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;

@Entity @Table(name = "shows")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Show {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 200)
    private String title;
    @Column(nullable = false, length = 200)
    private String venue;
    @Column(name = "start_time", nullable = false)
    private Instant startTime;
    @Column(name = "total_rows", nullable = false)
    private Integer totalRows;
    @Column(name = "seats_per_row", nullable = false)
    private Integer seatsPerRow;
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
    @PrePersist void onCreate() { if (createdAt == null) createdAt = Instant.now(); }
}
