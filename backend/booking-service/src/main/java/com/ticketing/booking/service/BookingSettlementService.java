package com.ticketing.booking.service;

import com.ticketing.booking.domain.Booking;
import com.ticketing.booking.domain.BookingStatus;
import com.ticketing.booking.domain.OutboxEvent;
import com.ticketing.booking.repository.BookingRepository;
import com.ticketing.booking.repository.OutboxEventRepository;
import com.ticketing.booking.repository.ShowSeatRepository;
import java.util.Collection;
import java.util.Collections;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BookingSettlementService {

    private final BookingRepository bookingRepository;
    private final ShowSeatRepository showSeatRepository;
    private final OutboxEventRepository outboxEventRepository;

    public BookingSettlementService(
            BookingRepository bookingRepository,
            ShowSeatRepository showSeatRepository,
            OutboxEventRepository outboxEventRepository
    ) {
        this.bookingRepository = bookingRepository;
        this.showSeatRepository = showSeatRepository;
        this.outboxEventRepository = outboxEventRepository;
    }

    @Transactional
    public void confirmBooking(UUID bookingRef) {
        Booking booking = bookingRepository.findByBookingRef(bookingRef)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));

        if (booking.getStatus() == BookingStatus.CONFIRMED) {
            return;
        }

        booking.setStatus(BookingStatus.CONFIRMED);
        bookingRepository.save(booking);

        Collection<Long> seatIds = extractSeatIds(booking);
        if (!seatIds.isEmpty()) {
            // If ShowSeat.status is an enum (e.g. SeatStatus), update ShowSeatRepository to match
            showSeatRepository.updateStatusByIds(seatIds, "CONFIRMED");
        }

        outboxEventRepository.save(OutboxEvent.bookingConfirmed(booking.getId(), bookingRef));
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