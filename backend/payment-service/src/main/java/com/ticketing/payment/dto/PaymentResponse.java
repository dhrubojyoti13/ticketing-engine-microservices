package com.ticketing.payment.dto;

import java.util.UUID;

public record PaymentResponse(
        String paymentId,
        UUID bookingRef,
        long amountCents,
        String status
) {}