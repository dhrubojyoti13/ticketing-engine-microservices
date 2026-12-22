package com.ticketing.booking.service;

import com.ticketing.booking.domain.Booking;
import com.ticketing.booking.domain.BookingStatus;
import com.ticketing.booking.repository.BookingRepository;
import com.ticketing.booking.repository.ShowSeatRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SeatHoldExpiryService {

    private static final Logger log = LoggerFactory.getLogger(SeatHoldExpiryService.class);

    private final BookingRepository bookingRepository;
    private final ShowSeatRepository showSeatRepository;
    private final Duration holdTtl;

    public SeatHoldExpiryService(
            BookingRepository bookingRepository,
            ShowSeatRepository showSeatRepository,
            @Value("${booking.hold-ttl:10m}") Duration holdTtl
    ) {
        this.bookingRepository = bookingRepository;
        this.showSeatRepository = showSeatRepository;
        this.holdTtl = holdTtl;
    }

    @Scheduled(fixedDelayString = "${booking.expiry-poll-ms:15000}")
    @Transactional
    public void expireStaleHolds() {
        Instant cutoff = Instant.now().minus(holdTtl);
        List<Booking> expiredBookings = bookingRepository
                .findTop50ByStatusAndCreatedAtBeforeOrderByCreatedAtAsc(
                        BookingStatus.PENDING_PAYMENT,
                        cutoff
                );

        for (Booking booking : expiredBookings) {
            Collection<Long> seatIds = extractSeatIds(booking);
            int released = seatIds.isEmpty()
                    ? 0
                    : showSeatRepository.releaseReservedSeatsByIds(seatIds);

            booking.setStatus(BookingStatus.EXPIRED);
            bookingRepository.save(booking);
            log.info(
                    "Expired bookingRef={} releasedSeats={}",
                    booking.getBookingRef(),
                    released
            );
        }
    }

    private Collection<Long> extractSeatIds(Booking booking) {
        // Replace with booking.getSeatIds() if your Booking entity exposes that getter directly
        try {
            var method = booking.getClass().getMethod("getSeatIds");
            Object value = method.invoke(booking);
            if (value instanceof Collection<?> col) {
                return col.stream()
                        .filter(Long.class::isInstance)
                        .map(Long.class::cast)
                        .toList();
            }
        } catch (ReflectiveOperationException ignored) {
            // Fallback when seat IDs are stored in a separate join table/query
        }
        return Collections.emptyList();
    }
}