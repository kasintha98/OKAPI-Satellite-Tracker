package com.okapi.satellitetracker.service;

import com.okapi.satellitetracker.messaging.SatelliteEventProducer;
import com.okapi.satellitetracker.model.Satellite;
import com.okapi.satellitetracker.model.SatelliteEvent;
import com.okapi.satellitetracker.repository.SatelliteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("SatelliteService unit tests")
class SatelliteServiceTest {

    @Mock
    private SatelliteRepository satelliteRepository;

    @Mock
    private SatelliteEventProducer eventProducer;

    @InjectMocks
    private SatelliteService satelliteService;

    private Satellite activeSatellite;

    @BeforeEach
    void setUp() {
        activeSatellite = Satellite.builder()
                .id("sat-001")
                .name("TestSat-Alpha")
                .noradId("55001")
                .orbit(Satellite.OrbitType.LEO)
                .status(Satellite.SatelliteStatus.ACTIVE)
                .altitude(550.0)
                .inclination(53.0)
                .operator("OKAPI")
                .build();
    }


    @Test
    @DisplayName("findAll - returns all satellites")
    void findAll_returnsAllSatellites() {
        when(satelliteRepository.findAll()).thenReturn(Arrays.asList(activeSatellite));

        List<Satellite> result = satelliteService.findAll();

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getName()).isEqualTo("TestSat-Alpha");
        verify(satelliteRepository, times(1)).findAll();
    }

    @Test
    @DisplayName("findById - returns satellite if it exist")
    void findById_exists_returnsSatellite() {
        when(satelliteRepository.findById("sat-001")).thenReturn(Optional.of(activeSatellite));

        Optional<Satellite> result = satelliteService.findById("sat-001");

        assertThat(result).isPresent();
        assertThat(result.get().getId()).isEqualTo("sat-001");
    }

    @Test
    @DisplayName("findById - returns empty Optional when satellite not found")
    void findById_notFound_returnsEmpty() {
        when(satelliteRepository.findById("unknown")).thenReturn(Optional.empty());

        Optional<Satellite> result = satelliteService.findById("unknown");

        assertThat(result).isEmpty();
    }

    @Test
    @DisplayName("create - set timestamps and default status to ACTIVE")
    void create_setsDefaultsAndTimestamps() {
        Satellite input = Satellite.builder()
                .name("NewSat")
                .noradId("55999")
                .orbit(Satellite.OrbitType.GEO)
                .altitude(35786.0)
                .build();

        when(satelliteRepository.save(any(Satellite.class))).thenAnswer(inv -> {
            Satellite s = inv.getArgument(0);
            s.setId("new-id");
            return s;
        });

        Satellite result = satelliteService.create(input);

        assertThat(result.getStatus()).isEqualTo(Satellite.SatelliteStatus.ACTIVE);
        assertThat(result.getCreatedAt()).isNotNull();
        assertThat(result.getUpdatedAt()).isNotNull();
    }

    @Test
    @DisplayName("create - save status when provided")
    void create_preservesExplicitStatus() {
        Satellite input = Satellite.builder()
                .name("InactiveSat")
                .status(Satellite.SatelliteStatus.INACTIVE)
                .build();

        when(satelliteRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        Satellite result = satelliteService.create(input);

        assertThat(result.getStatus()).isEqualTo(Satellite.SatelliteStatus.INACTIVE);
    }


    @Test
    @DisplayName("update - publishes STATUS_CHANGE event when status change")
    void update_statusChanges_publishesEvent() {
        when(satelliteRepository.findById("sat-001")).thenReturn(Optional.of(activeSatellite));
        when(satelliteRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        Satellite updated = Satellite.builder()
                .name("TestSat-Alpha")
                .noradId("55001")
                .orbit(Satellite.OrbitType.LEO)
                .status(Satellite.SatelliteStatus.WARNING)   //changed from ACTIVE
                .altitude(550.0)
                .inclination(53.0)
                .build();

        satelliteService.update("sat-001", updated);

        ArgumentCaptor<SatelliteEvent> captor = ArgumentCaptor.forClass(SatelliteEvent.class);
        verify(eventProducer, times(1)).publishEvent(captor.capture());

        SatelliteEvent event = captor.getValue();
        assertThat(event.getEventType()).isEqualTo("STATUS_CHANGE");
        assertThat(event.getOldStatus()).isEqualTo("ACTIVE");
        assertThat(event.getNewStatus()).isEqualTo("WARNING");
    }

    @Test
    @DisplayName("update - does NOT publish event when status unchanged")
    void update_statusUnchanged_doesNotPublish() {
        when(satelliteRepository.findById("sat-001")).thenReturn(Optional.of(activeSatellite));
        when(satelliteRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        Satellite updated = Satellite.builder()
                .name("TestSat-Alpha-Renamed")
                .noradId("55001")
                .orbit(Satellite.OrbitType.LEO)
                .status(Satellite.SatelliteStatus.ACTIVE)   //unchanged
                .altitude(560.0)
                .inclination(53.0)
                .build();

        satelliteService.update("sat-001", updated);

        verify(eventProducer, never()).publishEvent(any());
    }

    @Test
    @DisplayName("update - returns empty Optional when satellite not found")
    void update_notFound_returnsEmpty() {
        when(satelliteRepository.findById("ghost")).thenReturn(Optional.empty());

        Optional<Satellite> result = satelliteService.update("ghost",
                Satellite.builder().status(Satellite.SatelliteStatus.ACTIVE).build());

        assertThat(result).isEmpty();
        verify(satelliteRepository, never()).save(any());
    }

    @Test
    @DisplayName("delete - delete by Id")
    void delete_callsRepository() {
        satelliteService.delete("sat-001");

        verify(satelliteRepository, times(1)).deleteById("sat-001");
    }


    @Test
    @DisplayName("simulateConjunction - publishes CONJUNCTION_WARNING event")
    void simulateConjunction_publishesEvent() {
        when(satelliteRepository.findById("sat-001")).thenReturn(Optional.of(activeSatellite));

        satelliteService.simulateConjunction("sat-001", "Test close approach");

        ArgumentCaptor<SatelliteEvent> captor = ArgumentCaptor.forClass(SatelliteEvent.class);
        verify(eventProducer, times(1)).publishEvent(captor.capture());
        assertThat(captor.getValue().getEventType()).isEqualTo("CONJUNCTION_WARNING");
    }

    @Test
    @DisplayName("simulateConjunction - no operation when satellite not found")
    void simulateConjunction_notFound_noPublish() {
        when(satelliteRepository.findById("ghost")).thenReturn(Optional.empty());

        satelliteService.simulateConjunction("ghost", null);

        verify(eventProducer, never()).publishEvent(any());
    }
}
