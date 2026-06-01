package com.okapi.satellitetracker.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.time.LocalDateTime;

/**
 * Event published to RabbitMQ whenever something important
 * happens to a satellite (like status change, conjunction detected)
 * The consumer reads this and convert it to an Alert. Also it persists it to
 * MongoDB and pushes it over WebSocket to all connected UIs.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SatelliteEvent implements Serializable {

    /**
     * STATUS_CHANGE: satellite status was updated
     * CONJUNCTION_WARNING: close approach detected
     * MANEUVER_REQUIRED: collision risk need change path
     * SIGNAL_LOST: telemetry connection lost
     */
    private String eventType;
    private String satelliteId;
    private String satelliteName;

    //Previous status (null for non status events)
    private String oldStatus;

    //New or current status (null for non status events)
    private String newStatus;

    private String details;

    private LocalDateTime timestamp;
}
