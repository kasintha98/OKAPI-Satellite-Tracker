package com.okapi.satellitetracker.messaging;

import com.okapi.satellitetracker.model.SatelliteEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.core.AmqpTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Publishes satellite events to the RabbitMQ topic exchange
 * Flow:
 * SatelliteService-> SatelliteEventProducer -> RabbitMQ exchange
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SatelliteEventProducer {

    private final AmqpTemplate rabbitTemplate;

    @Value("${app.rabbitmq.exchange}")
    private String exchange;

    @Value("${app.rabbitmq.routing-key}")
    private String routingKey;

    /**
     * Serialises the event to JSON and sends it to the configured exchange.
     * With the configured routing key.
     */
    public void publishEvent(SatelliteEvent event) {
        log.info("[RabbitMQ] Publishing event '{}' for satellite '{}'",
                event.getEventType(), event.getSatelliteName());
        rabbitTemplate.convertAndSend(exchange, routingKey, event);
    }
}
