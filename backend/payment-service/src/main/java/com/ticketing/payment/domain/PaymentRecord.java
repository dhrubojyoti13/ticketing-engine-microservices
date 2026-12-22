package com.ticketing.payment.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "payments")
public class PaymentRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "payment_id", nullable = false, unique = true, length = 64)
    private String paymentId;

    @Column(name = "idempotency_key", nullable = false, unique = true, length = 128)
    private String idempotencyKey;

    @Column(name = "booking_ref", nullable = false)
    private UUID bookingRef;

    @Column(name = "amount_cents", nullable = false)
    private long amountCents;

    @Column(name = "currency", nullable = false, length = 8)
    private String currency;

    @Column(name = "status", nullable = false, length = 32)
    private String status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected PaymentRecord() {}

    public PaymentRecord(
            String paymentId,
            String idempotencyKey,
            UUID bookingRef,
            long amountCents,
            String currency,
            String status
    ) {
        this.paymentId = paymentId;
        this.idempotencyKey = idempotencyKey;
        this.bookingRef = bookingRef;
        this.amountCents = amountCents;
        this.currency = currency;
        this.status = status;
        this.createdAt = Instant.now();
    }

    public String getPaymentId() {
        return paymentId;
    }

    public UUID getBookingRef() {
        return bookingRef;
    }

    public long getAmountCents() {
        return amountCents;
    }

    public String getStatus() {
        return status;
    }
}