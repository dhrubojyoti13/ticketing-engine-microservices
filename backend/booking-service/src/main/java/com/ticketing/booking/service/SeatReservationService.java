package com.ticketing.booking.service;

import com.ticketing.booking.domain.*;
import com.ticketing.booking.exception.SeatConflictException;
import com.ticketing.booking.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

@Service @RequiredArgsConstructor @Slf4j
public class SeatReservationService {
    private static final Duration PAYMENT_WINDOW = Duration.ofMinutes(5);
    private final ShowRepository showRepository;
    private final ShowSeatRepository showSeatRepository;
    private final BookingRepository bookingRepository;
    private final BookingSeatRepository bookingSeatRepository;
    private final OutboxEventRepository outboxEventRepository;

    @Transactional
    public Booking reserveSeatsTransactionally(Long showId, List<Long> seatIds, String userId, String idempotencyKey) {
        var existing = bookingRepository.findByIdempotencyKey(idempotencyKey);
        if (existing.isPresent()) return existing.get();

        List<Long> sortedSeatIds = seatIds.stream().distinct().sorted().toList();
        if (sortedSeatIds.isEmpty()) throw new IllegalArgumentException("At least one seat must be selected");

        Show show = showRepository.findById(showId)
                .orElseThrow(() -> new IllegalArgumentException("Show not found: " + showId));

        List<ShowSeat> lockedSeats = showSeatRepository.findByShowIdAndIdInForUpdate(showId, sortedSeatIds);
        if (lockedSeats.size() != sortedSeatIds.size())
            throw new SeatConflictException("One or more requested seats do not exist");

        List<String> unavailable = lockedSeats.stream()
                .filter(s -> s.getStatus() != SeatStatus.AVAILABLE)
                .map(ShowSeat::getSeatLabel).toList();
        if (!unavailable.isEmpty())
            throw new SeatConflictException("Seats already reserved or booked: " + unavailable);

        long totalCents = lockedSeats.stream().mapToLong(ShowSeat::getPriceCents).sum();
        lockedSeats.forEach(s -> s.setStatus(SeatStatus.RESERVED));
        showSeatRepository.saveAll(lockedSeats);

        try {
            Booking booking = Booking.builder()
                    .show(show).userId(userId).idempotencyKey(idempotencyKey)
                    .status(BookingStatus.PENDING_PAYMENT).totalAmountCents(totalCents)
                    .expiresAt(Instant.now().plus(PAYMENT_WINDOW)).build();
            booking = bookingRepository.saveAndFlush(booking);

            for (ShowSeat seat : lockedSeats) {
                bookingSeatRepository.save(BookingSeat.builder()
                        .booking(booking).showSeat(seat).priceCents(seat.getPriceCents()).active(true).build());
            }
            bookingSeatRepository.flush();

            String payload = String.format(
                    "{\"bookingId\":%d,\"bookingRef\":\"%s\",\"showId\":%d,\"userId\":\"%s\",\"amountCents\":%d}",
                    booking.getId(), booking.getBookingRef(), showId, userId, totalCents);
            outboxEventRepository.save(OutboxEvent.builder()
                    .aggregateType("BOOKING").aggregateId(String.valueOf(booking.getId()))
                    .eventType("booking.created").payload(payload).build());
            return booking;
        } catch (DataIntegrityViolationException ex) {
            throw new SeatConflictException("Concurrent booking conflict detected. Please retry.");
        }
    }
}
