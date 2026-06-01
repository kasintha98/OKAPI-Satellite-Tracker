package com.okapi.satellitetracker.controller;

import com.okapi.satellitetracker.model.Alert;
import com.okapi.satellitetracker.service.AlertService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST endpoints for Alert management
 * Base path: /api/alerts
 */
@RestController
@RequestMapping("/api/alerts")
@RequiredArgsConstructor
public class AlertController {

    private final AlertService alertService;

    /**
     * GET /api/alerts - all alerts
     */
    @GetMapping
    public List<Alert> getAll() {
        return alertService.findAll();
    }

    /**
     * GET /api/alerts/unacknowledged
     */
    @GetMapping("/unacknowledged")
    public List<Alert> getUnacknowledged() {
        return alertService.findUnacknowledged();
    }

    /**
     * GET /api/alerts/satellite/{satelliteId}
     */
    @GetMapping("/satellite/{satelliteId}")
    public List<Alert> getBySatellite(@PathVariable String satelliteId) {
        return alertService.findBySatellite(satelliteId);
    }

    /**
     * PUT /api/alerts/{id}/acknowledge
     */
    @PutMapping("/{id}/acknowledge")
    public ResponseEntity<Alert> acknowledge(@PathVariable String id) {
        return alertService.acknowledge(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * DELETE /api/alerts/{id}
     */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        alertService.delete(id);
    }
}
