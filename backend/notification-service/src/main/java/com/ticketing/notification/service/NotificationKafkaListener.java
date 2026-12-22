package com.ticketing.notification.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

@Service @Slf4j
public class NotificationKafkaListener {
    @KafkaListener(topics = "booking.confirmed", groupId = "notification-service-group")
    public void onBookingConfirmed(String payload) {
        log.info("[EMAIL SENT] Ticket Confirmation -> {}", payload);
    }

    @KafkaListener(topics = "booking.released", groupId = "notification-service-group")
    public void onBookingReleased(String payload) {
        log.info("[AUDIT] Seat Hold/Booking Released -> {}", payload);
    }
}
