package com.okapi.satellitetracker.service;

import com.okapi.satellitetracker.model.Satellite;
import com.okapi.satellitetracker.model.TelemetrySnapshot;
import com.okapi.satellitetracker.repository.SatelliteRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Emits live telemetry data for all satellites except inactive and decommissioned ones
 * Every 5 seconds the service publishes a small random values for altitude drift and velocity to /topic/telemetry/{id}
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TelemetrySimulationService {

    private final SatelliteRepository satelliteRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final Random random = new Random();
    private final ConcurrentHashMap<String, TelemetryState> telemetryStates = new ConcurrentHashMap<>();

    @Scheduled(fixedRate = 5000) //Every 5 seconds
    public void publishTelemetry() {
        List<Satellite> satellites = satelliteRepository.findAll();
        Set<String> eligibleIds = new HashSet<>();

        for (Satellite satellite : satellites) {
            if (satellite.getStatus() == Satellite.SatelliteStatus.INACTIVE
                    || satellite.getStatus() == Satellite.SatelliteStatus.DECOMMISSIONED) {
                continue;
            }

            eligibleIds.add(satellite.getId());
            TelemetrySnapshot snapshot = nextSnapshot(satellite);
            messagingTemplate.convertAndSend("/topic/telemetry/" + satellite.getId(), snapshot);
        }

        telemetryStates.keySet().removeIf(id -> !eligibleIds.contains(id));

        if (!eligibleIds.isEmpty()) {
            log.debug("[Telemetry] Published live telemetry for {} satellites", eligibleIds.size());
        }
    }

    private TelemetrySnapshot nextSnapshot(Satellite satellite) {
        //Keep one evolving telemetry state per satellite so the feed looks continuous instead of random each round
        TelemetryState state = telemetryStates.computeIfAbsent(
                satellite.getId(),
                id -> TelemetryState.seed(satellite)
        );

        state.advance(random, satellite);

        return TelemetrySnapshot.builder()
                .satelliteId(satellite.getId())
                .satelliteName(satellite.getName())
                .altitudeKm(state.getCurrentAltitudeKm())
                .altitudeDriftKm(state.getAltitudeDriftKm())
                .velocityKmPerSec(state.getVelocityKmPerSec())
                .timestamp(LocalDateTime.now())
                .build();
    }

    private static final class TelemetryState {
        private final double nominalAltitudeKm;
        private double altitudeDriftKm;
        private double velocityKmPerSec;

        private TelemetryState(double nominalAltitudeKm, double altitudeDriftKm, double velocityKmPerSec) {
            this.nominalAltitudeKm = nominalAltitudeKm;
            this.altitudeDriftKm = altitudeDriftKm;
            this.velocityKmPerSec = velocityKmPerSec;
        }

        static TelemetryState seed(Satellite satellite) {
            // Start close to the satellite's configured altitude.
            // If null by default LEO like value is set.
            double nominalAltitudeKm = satellite.getAltitude() != null ? satellite.getAltitude() : 550.0;
            return new TelemetryState(nominalAltitudeKm, 0.0, baseVelocityFor(satellite));
        }

        void advance(Random random, Satellite satellite) {
            //Drift moves slowly in both directions so the UI shows small realistic changes over time
            double driftStep = (random.nextDouble() - 0.5) * driftRangeFor(satellite);
            altitudeDriftKm = clamp(altitudeDriftKm + driftStep, -9.0, 9.0);

            // Velocity only varies a little around the orbit's nominal speed.
            double velocityStep = (random.nextDouble() - 0.5) * 0.05;
            velocityKmPerSec = clamp(velocityKmPerSec + velocityStep, minVelocityFor(satellite), maxVelocityFor(satellite));
        }

        double getCurrentAltitudeKm() {
            return nominalAltitudeKm + altitudeDriftKm;
        }

        double getAltitudeDriftKm() {
            return altitudeDriftKm;
        }

        double getVelocityKmPerSec() {
            return velocityKmPerSec;
        }

        private static double baseVelocityFor(Satellite satellite) {
            //Here it is used some rough orbital speed as base value per orbit type so the simulated feed matches the satellite profile
            //THis will give some reasonable realistic values
            if (satellite.getOrbit() == null) {
                return 7.60;
            }

            switch (satellite.getOrbit()) {
                case GEO:
                    return 3.07;
                case MEO:
                    return 3.90;
                case HEO:
                    return 5.20;
                case SSO:
                    return 7.55;
                case LEO:
                default:
                    return 7.66;
            }
        }

        private static double driftRangeFor(Satellite satellite) {
            //Higher orbits change more slowly
            //Low Earth orbits get higher change
            if (satellite.getOrbit() == null) {
                return 0.8; // Default value
            }

            switch (satellite.getOrbit()) {
                case GEO:
                    return 0.04;
                case MEO:
                    return 0.12;
                case HEO:
                    return 0.35;
                case SSO:
                    return 0.55;
                case LEO:
                default:
                    return 0.8;
            }
        }

        private static double minVelocityFor(Satellite satellite) {
            return baseVelocityFor(satellite) - 0.12;
        }

        private static double maxVelocityFor(Satellite satellite) {
            return baseVelocityFor(satellite) + 0.12;
        }

        private static double clamp(double value, double min, double max) {
            //Keeping the simulated values in a believable range so they do not jump unrealistically
            return Math.max(min, Math.min(max, value));
        }
    }
}