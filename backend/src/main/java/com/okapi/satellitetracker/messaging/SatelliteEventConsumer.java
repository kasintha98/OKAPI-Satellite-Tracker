package com.okapi.satellitetracker.messaging;

import com.okapi.satellitetracker.model.Alert;
import com.okapi.satellitetracker.model.SatelliteEvent;
import com.okapi.satellitetracker.service.AlertService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

/**
 * Consumes satellite events from RabbitMQ
 * For each event:
 * 1.Maps the event to an Alert (type + severity from event type)
 * 2.Save the Alert to MongoDB
 * 3.Broadcasts the Alert via WebSocket to frontend client
 * Flow:
 * RabbitMQ queue -> SatelliteEventConsumer -> AlertService -> MongoDB + WebSocket
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SatelliteEventConsumer {

    private final AlertService alertService;

    @RabbitListener(queues = "${app.rabbitmq.queue}")
    public void handleSatelliteEvent(SatelliteEvent event) {
        //Convert the event into an alert and the alert service handle persistence and broadcast
        log.info("[RabbitMQ] Received event '{}' for satellite '{}'",
                event.getEventType(), event.getSatelliteName());

        Alert alert = mapEventToAlert(event);
        alertService.createAndBroadcast(alert);
    }


    private Alert mapEventToAlert(SatelliteEvent event) {
        Alert.AlertType type;
        Alert.Severity severity;
        String message;

        //Each event type gets a matching alert label and severity so the UI can sort the important ones first
        switch (event.getEventType()) {

            case "CONJUNCTION_WARNING":
                type = Alert.AlertType.CONJUNCTION_WARNING;
                severity = Alert.Severity.HIGH;
                message = String.format("[CONJUNCTION] %s - %s",
                        event.getSatelliteName(), event.getDetails());
                break;

            case "MANEUVER_REQUIRED":
                type = Alert.AlertType.MANEUVER_REQUIRED;
                severity = Alert.Severity.CRITICAL;
                message = String.format("[MANEUVER REQUIRED] %s - %s",
                        event.getSatelliteName(), event.getDetails());
                break;

            case "SIGNAL_LOST":
                type = Alert.AlertType.SIGNAL_LOST;
                severity = Alert.Severity.CRITICAL;
                message = String.format("[SIGNAL LOST] Telemetry lost for %s",
                        event.getSatelliteName());
                break;

            case "STATUS_CHANGE":
            default:
                type = Alert.AlertType.STATUS_CHANGE;
                severity = severityFromStatus(event.getNewStatus());
                message = String.format("[STATUS] %s changed from %s -> %s",
                        event.getSatelliteName(), event.getOldStatus(), event.getNewStatus());
                break;
        }

        return Alert.builder()
                .satelliteId(event.getSatelliteId())
                .satelliteName(event.getSatelliteName())
                .type(type)
                .severity(severity)
                .message(message)
                .timestamp(LocalDateTime.now())
                .acknowledged(false)
                .build();
    }

    private Alert.Severity severityFromStatus(String status) {
        //Translate satellite state into a rough priority level for the alert feed in frontend
        if (status == null) return Alert.Severity.LOW;
        switch (status) {
            case "WARNING":
                return Alert.Severity.HIGH;
            case "MANEUVERING":
                return Alert.Severity.MEDIUM;
            default:
                return Alert.Severity.LOW;
        }
    }
}
