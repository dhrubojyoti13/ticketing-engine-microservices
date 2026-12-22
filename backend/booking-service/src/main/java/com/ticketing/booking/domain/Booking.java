package com.ticketing.booking.domain;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name = "bookings")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Booking {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "booking_ref", nullable = false, unique = true, updatable = false)
    private UUID bookingRef;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "show_id", nullable = false)
    private Show show;
    @Column(name = "user_id", nullable = false, length = 100)
    private String userId;
    @Column(name = "idempotency_key", nullable = false, unique = true, length = 128)
    private String idempotencyKey;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 30)
    private BookingStatus status;
    @Column(name = "total_amount_cents", nullable = false)
    private Long totalAmountCents;
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;
    @PrePersist void onCreate() {
        Instant now = Instant.now();
        if (bookingRef == null) bookingRef = UUID.randomUUID();
        if (createdAt == null) createdAt = now;
        updatedAt = now;
    }
    @PreUpdate void onUpdate() { updatedAt = Instant.now(); }
}
