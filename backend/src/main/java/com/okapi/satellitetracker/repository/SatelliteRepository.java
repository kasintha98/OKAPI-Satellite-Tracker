package com.okapi.satellitetracker.repository;

import com.okapi.satellitetracker.model.Satellite;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SatelliteRepository extends MongoRepository<Satellite, String> {

    Optional<Satellite> findByNoradId(String noradId);

    List<Satellite> findByStatus(Satellite.SatelliteStatus status);

    List<Satellite> findByOrbit(Satellite.OrbitType orbit);

    List<Satellite> findByOperator(String operator);
}
