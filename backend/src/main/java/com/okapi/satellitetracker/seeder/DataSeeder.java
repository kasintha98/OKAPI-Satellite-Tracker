package com.okapi.satellitetracker.seeder;

import com.okapi.satellitetracker.model.Satellite;
import com.okapi.satellitetracker.repository.SatelliteRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

/**
 * Seeds the database with demo satellites data on first startup.
 * Will be skipped if the collection already contains any documents
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final SatelliteRepository satelliteRepository;

    @Override
    public void run(String... args) {
        if (satelliteRepository.count() > 0) {
            log.info("[Seeder] Database already populated - skipping seed.");
            return;
        }

        List<Satellite> satellites = Arrays.asList(
                build("Starlink-4801", "55001", Satellite.OrbitType.LEO, Satellite.SatelliteStatus.ACTIVE, 550.0, 53.0, "SpaceX"),
                build("Starlink-4802", "55002", Satellite.OrbitType.LEO, Satellite.SatelliteStatus.ACTIVE, 550.0, 53.0, "SpaceX"),
                build("NASA-6B", "49809", Satellite.OrbitType.LEO, Satellite.SatelliteStatus.ACTIVE, 1336.0, 66.0, "NASA"),
                build("NASA-8D", "50985", Satellite.OrbitType.LEO, Satellite.SatelliteStatus.WARNING, 1200.0, 87.9, "NASA"),
                build("ESA-39", "44392", Satellite.OrbitType.GEO, Satellite.SatelliteStatus.ACTIVE, 35786.0, 0.05, "ESA"),
                build("ESA-42", "54735", Satellite.OrbitType.MEO, Satellite.SatelliteStatus.MANEUVERING, 8062.0, 70.0, "ESA"),
                build("OKAPI-7", "40053", Satellite.OrbitType.SSO, Satellite.SatelliteStatus.ACTIVE, 694.0, 98.2, "OKAPI"),
                build("OKAPI-9", "49044", Satellite.OrbitType.MEO, Satellite.SatelliteStatus.INACTIVE, 19100.0, 64.8, "OKAPI"),
                build("OKAPI-1", "41917", Satellite.OrbitType.LEO, Satellite.SatelliteStatus.ACTIVE, 780.0, 86.4, "OKAPI"),
                build("OKAPI-6", "55999", Satellite.OrbitType.LEO, Satellite.SatelliteStatus.ACTIVE, 400.0, 51.6, "OKAPI")
        );

        satelliteRepository.saveAll(satellites);
        log.info("[Seeder] {} demo satellites inserted.", satellites.size());
    }

    private Satellite build(String name, String noradId, Satellite.OrbitType orbit,
                            Satellite.SatelliteStatus status, double altitude,
                            double inclination, String operator) {
        return Satellite.builder()
                .name(name)
                .noradId(noradId)
                .orbit(orbit)
                .status(status)
                .altitude(altitude)
                .inclination(inclination)
                .operator(operator)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();
    }
}
