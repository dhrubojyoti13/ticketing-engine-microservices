package com.ticketing.booking.repository;

import com.ticketing.booking.domain.Booking;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.ticketing.booking.domain.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    Optional<Booking> findByIdempotencyKey(String idempotencyKey);
    Optional<Booking> findByBookingRef(UUID bookingRef);
    List<Booking> findTop50ByStatusAndCreatedAtBeforeOrderByCreatedAtAsc(
            BookingStatus status,
            Instant cutoff
    );
}