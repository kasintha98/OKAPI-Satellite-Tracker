package com.okapi.satellitetracker.service;

import com.okapi.satellitetracker.messaging.SatelliteEventProducer;
import com.okapi.satellitetracker.model.Satellite;
import com.okapi.satellitetracker.model.SatelliteEvent;
import com.okapi.satellitetracker.repository.SatelliteRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * business logic for the Satellites
 * CRUD for SatelliteRepository (MongoDB)
 * Status changes fire a SatelliteEvent to RabbitMQ via the Producer
 * simulateConjunction() trigger the full async pipeline
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SatelliteService {

    private final SatelliteRepository satelliteRepository;
    private final SatelliteEventProducer eventProducer;


    public List<Satellite> findAll() {
        return satelliteRepository.findAll();
    }

    public Optional<Satellite> findById(String id) {
        return satelliteRepository.findById(id);
    }

    public List<Satellite> findByStatus(Satellite.SatelliteStatus status) {
        return satelliteRepository.findByStatus(status);
    }

    public Satellite create(Satellite satellite) {
        satellite.setCreatedAt(LocalDateTime.now());
        satellite.setUpdatedAt(LocalDateTime.now());
        if (satellite.getStatus() == null) {
            satellite.setStatus(Satellite.SatelliteStatus.ACTIVE);
        }
        Satellite saved = satelliteRepository.save(satellite);
        log.info("Satellite created: {} ({})", saved.getName(), saved.getId());
        return saved;
    }


    /**
     * Updates satellite fields.
     * If the status change, a STATUS_CHANGE event is published to RabbitMQ which will create an Alert
     * and a WebSocket push.
     */
    public Optional<Satellite> update(String id, Satellite updated) {
        return satelliteRepository.findById(id).map(existing -> {

            //Capture the original status first so we can tell whether this update should trigger an event
            String oldStatus = existing.getStatus() != null
                    ? existing.getStatus().name() : "UNKNOWN";
            String newStatus = updated.getStatus() != null
                    ? updated.getStatus().name() : oldStatus;

            //Apply field updates
            existing.setName(updated.getName());
            existing.setNoradId(updated.getNoradId());
            existing.setOrbit(updated.getOrbit());
            existing.setStatus(updated.getStatus());
            existing.setAltitude(updated.getAltitude());
            existing.setInclination(updated.getInclination());
            existing.setOperator(updated.getOperator());
            existing.setUpdatedAt(LocalDateTime.now());

            Satellite saved = satelliteRepository.save(existing);

            //Publish event only when the status actually changed
            if (!newStatus.equals(oldStatus)) {
                publishStatusChange(saved, oldStatus, newStatus);
            }

            return saved;
        });
    }


    public void delete(String id) {
        satelliteRepository.deleteById(id);
        log.info("Satellite deleted: {}", id);
    }


    /**
     * Simulates a conjunction warning event
     * Publishes directly to RabbitMQ and the consumer will create the alert
     */
    public void simulateConjunction(String id, String details) {
        satelliteRepository.findById(id).ifPresent(satellite -> {
            String text = (details != null && !details.isEmpty())
                    ? details
                    : "Close approach detected with a debris object";

            SatelliteEvent event = SatelliteEvent.builder()
                    .eventType("CONJUNCTION_WARNING")
                    .satelliteId(satellite.getId())
                    .satelliteName(satellite.getName())
                    .details(text)
                    .timestamp(LocalDateTime.now())
                    .build();

            eventProducer.publishEvent(event);
            log.info("Conjunction simulation triggered for {}", satellite.getName());
        });
    }

    /**
     * Simulates loss of telemetry signal
     */
    public void simulateSignalLost(String id) {
        satelliteRepository.findById(id).ifPresent(satellite -> {
            //This creates the same signal loss event the live system would emit when telemetry stops arriving
            SatelliteEvent event = SatelliteEvent.builder()
                    .eventType("SIGNAL_LOST")
                    .satelliteId(satellite.getId())
                    .satelliteName(satellite.getName())
                    .details("No telemetry received")
                    .timestamp(LocalDateTime.now())
                    .build();

            eventProducer.publishEvent(event);
        });
    }

    private void publishStatusChange(Satellite satellite, String oldStatus, String newStatus) {
        //Publish STATUS_CHANGE event to queue
        SatelliteEvent event = SatelliteEvent.builder()
                .eventType("STATUS_CHANGE")
                .satelliteId(satellite.getId())
                .satelliteName(satellite.getName())
                .oldStatus(oldStatus)
                .newStatus(newStatus)
                .details("Operator updated status to " + newStatus)
                .timestamp(LocalDateTime.now())
                .build();

        eventProducer.publishEvent(event);
    }
}
