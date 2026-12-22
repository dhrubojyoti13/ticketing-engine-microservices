package com.ticketing.booking.domain;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;

@Entity @Table(name = "show_seats", uniqueConstraints = @UniqueConstraint(name = "uq_show_seat_label", columnNames = {"show_id", "seat_label"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ShowSeat {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "show_id", nullable = false)
    private Show show;
    @Column(name = "seat_row", nullable = false, length = 5)
    private String seatRow;
    @Column(name = "seat_number", nullable = false)
    private Integer seatNumber;
    @Column(name = "seat_label", nullable = false, length = 10)
    private String seatLabel;
    @Column(nullable = false, length = 20)
    private String tier;
    @Column(name = "price_cents", nullable = false)
    private Long priceCents;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private SeatStatus status;
    @Version @Column(nullable = false)
    private Long version;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
    @PrePersist @PreUpdate void touch() { updatedAt = Instant.now(); }
}
