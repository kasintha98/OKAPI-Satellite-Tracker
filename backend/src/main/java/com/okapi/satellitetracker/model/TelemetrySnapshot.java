package com.okapi.satellitetracker.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.time.LocalDateTime;

/**
 * Live telemetry snapshot data published to the UI for each active satellite
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TelemetrySnapshot implements Serializable {

    private String satelliteId;
    private String satelliteName;

    //Current altitude in km
    private Double altitudeKm;

    //altitude drift from in km.
    private Double altitudeDriftKm;

    //orbital velocity in km/s
    private Double velocityKmPerSec;

    private LocalDateTime timestamp;
}