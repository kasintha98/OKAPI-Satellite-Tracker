package com.okapi.satellitetracker.controller;

import com.okapi.satellitetracker.model.Satellite;
import com.okapi.satellitetracker.service.SatelliteService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * REST endpoints for Satellite CRUD and simulation triggers
 * Base path: /api/satellites
 */
@RestController
@RequestMapping("/api/satellites")
@RequiredArgsConstructor
public class SatelliteController {

    private final SatelliteService satelliteService;

    //CRUD

    /**
     * GET /api/satellites - list all satellites
     */
    @GetMapping
    public List<Satellite> getAll() {
        return satelliteService.findAll();
    }

    /**
     * GET /api/satellites/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<Satellite> getById(@PathVariable String id) {
        return satelliteService.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * POST /api/satellites - create a new satellite
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Satellite create(@RequestBody Satellite satellite) {
        return satelliteService.create(satellite);
    }

    /**
     * PUT /api/satellites/{id} - full update. Fires RabbitMQ event if status changed
     */
    @PutMapping("/{id}")
    public ResponseEntity<Satellite> update(@PathVariable String id,
                                            @RequestBody Satellite satellite) {
        return satelliteService.update(id, satellite)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * DELETE /api/satellites/{id}
     */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        satelliteService.delete(id);
    }

    //Simulation endpoints

    /**
     * POST /api/satellites/{id}/simulate/conjunction
     * Publishes a CONJUNCTION_WARNING event to RabbitMQ
     * The consumer will create an Alert and push it via WebSocket
     */
    @PostMapping("/{id}/simulate/conjunction")
    public ResponseEntity<Map<String, String>> simulateConjunction(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body) {

        String details = (body != null) ? body.get("details") : null;
        satelliteService.simulateConjunction(id, details);

        Map<String, String> response = new HashMap<>();
        response.put("status", "Conjunction event published to RabbitMQ");
        return ResponseEntity.ok(response);
    }

    /**
     * POST /api/satellites/{id}/simulate/signal-lost
     * Publishes a SIGNAL_LOST event to RabbitMQ
     */
    @PostMapping("/{id}/simulate/signal-lost")
    public ResponseEntity<Map<String, String>> simulateSignalLost(@PathVariable String id) {
        satelliteService.simulateSignalLost(id);

        Map<String, String> response = new HashMap<>();
        response.put("status", "Signal-lost event published to RabbitMQ");
        return ResponseEntity.ok(response);
    }
}
