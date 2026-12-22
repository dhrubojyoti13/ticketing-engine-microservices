package com.ticketing.payment.dto;

import java.util.UUID;

public record PaymentRequest(
        UUID bookingRef,
        long amountCents,
        String currency
) {}