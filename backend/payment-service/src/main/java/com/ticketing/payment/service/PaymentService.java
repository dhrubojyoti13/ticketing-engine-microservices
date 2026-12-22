package com.ticketing.payment.service;

import com.ticketing.payment.domain.PaymentRecord;
import com.ticketing.payment.dto.PaymentRequest;
import com.ticketing.payment.dto.PaymentResponse;
import com.ticketing.payment.repository.PaymentRepository;
import java.util.Optional;
import java.util.Objects;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final RestClient bookingClient;
    private final PaymentRepository paymentRepository;

    public PaymentService(
            RestClient.Builder builder,
            PaymentRepository paymentRepository,
            @Value("${services.booking.url:http://localhost:8081}") String bookingUrl) {
        this.bookingClient = builder.baseUrl(Objects.requireNonNull(bookingUrl, "bookingUrl")).build();
        this.paymentRepository = paymentRepository;
    }

    @Transactional
    public PaymentResponse settleBooking(PaymentRequest request, String idempotencyKey) {
        if (request == null || request.bookingRef() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "bookingRef is required");
        }
        if (request.amountCents() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "amountCents must be positive");
        }

        String normalizedKey = normalizeKey(idempotencyKey);
        if (normalizedKey != null) {
            Optional<PaymentRecord> existing = paymentRepository.findByIdempotencyKey(normalizedKey);
            if (existing.isPresent()) {
                return toResponse(existing.get());
            }
        }

        try {
            bookingClient.post()
                    .uri("/internal/bookings/{bookingRef}/confirm", request.bookingRef())
                    .contentType(MediaType.parseMediaType("application/json"))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientResponseException ex) {
            log.warn(
                    "Booking confirmation rejected for bookingRef={} status={}",
                    request.bookingRef(),
                    ex.getStatusCode(),
                    ex);
            throw new ResponseStatusException(
                    ex.getStatusCode(),
                    "Booking settlement rejected: " + ex.getResponseBodyAsString());
        } catch (Exception ex) {
            log.error("Failed to reach booking-service for bookingRef={}", request.bookingRef(), ex);
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to confirm booking with booking-service");
        }

        String paymentId = "pay_" + UUID.randomUUID().toString().substring(0, 8);
        String currency = (request.currency() == null || request.currency().isBlank())
                ? "USD"
                : request.currency().trim().toUpperCase();

        PaymentRecord record = new PaymentRecord(
                paymentId,
                normalizedKey != null ? normalizedKey : UUID.randomUUID().toString(),
                request.bookingRef(),
                request.amountCents(),
                currency,
                "SUCCEEDED");

        try {
            PaymentRecord saved = paymentRepository.saveAndFlush(record);
            return toResponse(saved);
        } catch (DataIntegrityViolationException ex) {
            if (normalizedKey != null) {
                return paymentRepository.findByIdempotencyKey(normalizedKey)
                        .map(this::toResponse)
                        .orElseThrow(() -> ex);
            }
            throw ex;
        }
    }

    private PaymentResponse toResponse(PaymentRecord record) {
        return new PaymentResponse(
                record.getPaymentId(),
                record.getBookingRef(),
                record.getAmountCents(),
                record.getStatus());
    }

    private String normalizeKey(String idempotencyKey) {
        if (idempotencyKey == null) {
            return null;
        }
        String trimmed = idempotencyKey.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}