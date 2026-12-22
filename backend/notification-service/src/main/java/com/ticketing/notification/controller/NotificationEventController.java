package com.ticketing.notification.controller;

import com.ticketing.notification.event.BookingConfirmedEvent;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications/events")
public class NotificationEventController {

    private static final Logger log = LoggerFactory.getLogger(NotificationEventController.class);
    private final Set<UUID> processedBookings = ConcurrentHashMap.newKeySet();

    @PostMapping("/booking-confirmed")
    public ResponseEntity<Void> onBookingConfirmed(@RequestBody BookingConfirmedEvent event) {
        if (event == null || event.bookingRef() == null) {
            return ResponseEntity.badRequest().build();
        }
        if (!processedBookings.add(event.bookingRef())) {
            log.info("Duplicate booking-confirmed event ignored for bookingRef={}", event.bookingRef());
            return ResponseEntity.ok().build();
        }

        log.info(
                "Sending confirmation notification for bookingId={} bookingRef={}",
                event.bookingId(),
                event.bookingRef()
        );
        return ResponseEntity.accepted().build();
    }
}