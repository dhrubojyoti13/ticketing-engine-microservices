package com.ticketing.booking.controller;

import com.ticketing.booking.service.BookingSettlementService;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/internal/bookings")
public class InternalBookingController {

    private final BookingSettlementService settlementService;

    public InternalBookingController(BookingSettlementService settlementService) {
        this.settlementService = settlementService;
    }

    @PostMapping("/{bookingRef}/confirm")
    public ResponseEntity<Void> confirmBooking(@PathVariable UUID bookingRef) {
        settlementService.confirmBooking(bookingRef);
        return ResponseEntity.ok().build();
    }
}