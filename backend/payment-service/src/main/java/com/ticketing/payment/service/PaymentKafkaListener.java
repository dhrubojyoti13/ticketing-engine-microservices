package com.ticketing.payment.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

@Service @RequiredArgsConstructor @Slf4j
public class PaymentKafkaListener {
    private final KafkaTemplate<String, String> kafkaTemplate;

    @Value("${payment.simulate.success-rate:0.9}")
    private double successRate;

    @Value("${payment.simulate.delay-ms:500}")
    private long delayMs;

    @KafkaListener(topics = "booking.created", groupId = "payment-service-group")
    public void handleBookingCreated(String payload) throws InterruptedException {
        log.info("Processing payment for booking.created: {}", payload);
        Thread.sleep(delayMs);
        boolean succeeded = Math.random() < successRate;
        String topic = succeeded ? "payment.succeeded" : "payment.failed";
        kafkaTemplate.send(topic, payload);
        log.info("Published {} event", topic);
    }
}
