package com.ticketing.booking.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "outbox_events")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class OutboxEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "aggregate_type", nullable = false, length = 60)
    private String aggregateType;

    @Column(name = "aggregate_id", nullable = false, length = 100)
    private String aggregateId;

    @Column(name = "event_type", nullable = false, length = 80)
    private String eventType;

    @Column(name = "payload", nullable = false, columnDefinition = "text")
    private String payload;

    @Setter
    @Column(name = "status", nullable = false, length = 30)
    private String status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private final Instant createdAt = Instant.now();

    public static OutboxEvent bookingConfirmed(Long bookingId, UUID bookingRef) {
        OutboxEvent event = new OutboxEvent();
        event.aggregateType = "BOOKING";
        event.aggregateId = String.valueOf(bookingId);
        event.eventType = "BOOKING_CONFIRMED";
        event.payload = "{\"bookingId\":" + bookingId + ",\"bookingRef\":\"" + bookingRef + "\"}";
        event.status = "PENDING";
        return event;
    }

    public void markPublished() {
        this.status = "PUBLISHED";
    }
}