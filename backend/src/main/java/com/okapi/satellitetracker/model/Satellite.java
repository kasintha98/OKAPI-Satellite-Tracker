package com.okapi.satellitetracker.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * Represents a tracked satellite.
 * Stored in the MongoDB satellites collection.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "satellites")
public class Satellite {

    @Id
    private String id;

    //satellite name
    private String name;

    //unique international identifier
    //(NORAD catalog number: a sequential 5-digit identifier assigned to man made objects in space)
    @Indexed(unique = true, sparse = true)
    private String noradId;

    private OrbitType orbit;

    private SatelliteStatus status;

    //Mean orbital altitude in km
    private Double altitude;

    //Orbital inclination in degrees
    private Double inclination;

    //Operating organisation
    private String operator;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    //Enumerations

    public enum OrbitType {
        LEO,   //Low Earth Orbit (200-2 000 km)
        MEO,   //Medium Earth Orbit (2000-35786 km)
        GEO,   //Geostationary (35 786 km)
        HEO,   // Highly Elliptical
        SSO    // Sun-Synchronous
    }

    public enum SatelliteStatus {
        ACTIVE,
        INACTIVE,
        DECOMMISSIONED,
        WARNING,      //Potential conjunction detected
        MANEUVERING   //Avoidance manoeuvre in progress
    }
}
