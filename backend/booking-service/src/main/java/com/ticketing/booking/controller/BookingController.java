package com.ticketing.booking.controller;

import com.ticketing.booking.domain.Booking;
import com.ticketing.booking.service.SeatReservationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {
    private final SeatReservationService reservationService;

    @PostMapping
    public ResponseEntity<Map<String, Object>> createBooking(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @RequestBody CreateBookingRequest req) {
        Booking booking = reservationService.reserveSeatsTransactionally(
                req.showId(), req.seatIds(), req.userId(), idempotencyKey);
        return ResponseEntity.ok(Map.of(
                "bookingId", booking.getId(),
                "bookingRef", booking.getBookingRef(),
                "status", booking.getStatus(),
                "totalAmountCents", booking.getTotalAmountCents()
        ));
    }

    public record CreateBookingRequest(Long showId, List<Long> seatIds, String userId) {}
}
