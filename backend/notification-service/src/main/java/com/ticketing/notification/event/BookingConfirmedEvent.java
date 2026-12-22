package com.ticketing.notification.event;

import java.util.UUID;

public record BookingConfirmedEvent(
        Long bookingId,
        UUID bookingRef
) {}