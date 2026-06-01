package com.okapi.satellitetracker.service;

import com.okapi.satellitetracker.model.Alert;
import com.okapi.satellitetracker.repository.AlertRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

/**
 * Handle all Alert CRUD operations and broadcasts new alerts to WebSocket subscribers on
 * the /topic/alerts channel
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AlertService {

    private final AlertRepository alertRepository;
    private final SimpMessagingTemplate messagingTemplate;   //WebSocket broker

    public List<Alert> findAll() {
        return alertRepository.findAll();
    }

    public List<Alert> findUnacknowledged() {
        return alertRepository.findByAcknowledgedFalse();
    }

    public List<Alert> findBySatellite(String satelliteId) {
        return alertRepository.findBySatelliteId(satelliteId);
    }


    /**
     * save the alert to MongoDB then pushes it via WebSocket
     * this is the main entry point called by the RabbitMQ consumer
     */
    public Alert createAndBroadcast(Alert alert) {
        Alert saved = alertRepository.save(alert);
        log.info("[WebSocket] Broadcasting alert id={} severity={}", saved.getId(), saved.getSeverity());
        messagingTemplate.convertAndSend("/topic/alerts", saved);
        return saved;
    }

    public Optional<Alert> acknowledge(String id) {
        return alertRepository.findById(id).map(a -> {
            a.setAcknowledged(true);
            return alertRepository.save(a);
        });
    }

    public void delete(String id) {
        alertRepository.deleteById(id);
    }
}
