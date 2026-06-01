package com.okapi.satellitetracker.repository;

import com.okapi.satellitetracker.model.Alert;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AlertRepository extends MongoRepository<Alert, String> {

    List<Alert> findBySatelliteId(String satelliteId);

    List<Alert> findByAcknowledgedFalse();

    List<Alert> findBySeverity(Alert.Severity severity);

    List<Alert> findByType(Alert.AlertType type);
}
