package com.okapi.satellitetracker.service;

import com.okapi.satellitetracker.model.Alert;
import com.okapi.satellitetracker.repository.AlertRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("AlertService unit tests")
class AlertServiceTest {

    @Mock
    private AlertRepository alertRepository;

    @Mock
    private SimpMessagingTemplate messagingTemplate;

    @InjectMocks
    private AlertService alertService;

    private Alert conjunctionAlert;

    @BeforeEach
    void setUp() {
        conjunctionAlert = Alert.builder()
                .id("alert-001")
                .satelliteId("sat-001")
                .satelliteName("TestSat-Alpha")
                .type(Alert.AlertType.CONJUNCTION_WARNING)
                .severity(Alert.Severity.HIGH)
                .message("Close approach with debris")
                .timestamp(LocalDateTime.now())
                .acknowledged(false)
                .build();
    }

    @Test
    @DisplayName("findAll - returns all alerts from repository")
    void findAll_returnsAll() {
        when(alertRepository.findAll()).thenReturn(Arrays.asList(conjunctionAlert));

        List<Alert> result = alertService.findAll();

        assertThat(result).hasSize(1);
        verify(alertRepository, times(1)).findAll();
    }

    @Test
    @DisplayName("findUnacknowledged - returns only not acknowledged alerts")
    void findUnacknowledged_returnsCorrect() {
        when(alertRepository.findByAcknowledgedFalse()).thenReturn(Arrays.asList(conjunctionAlert));

        List<Alert> result = alertService.findUnacknowledged();

        assertThat(result).hasSize(1);
        assertThat(result.get(0).isAcknowledged()).isFalse();
    }

    @Test
    @DisplayName("createAndBroadcast - save to MongoDB and broadcasts over WebSocket")
    void createAndBroadcast_savesAndBroadcasts() {
        when(alertRepository.save(any(Alert.class))).thenReturn(conjunctionAlert);

        Alert result = alertService.createAndBroadcast(conjunctionAlert);

        assertThat(result).isNotNull();
        assertThat(result.getSatelliteName()).isEqualTo("TestSat-Alpha");

        //Must persist first
        verify(alertRepository, times(1)).save(conjunctionAlert);

        //Must broadcast to /topic/alerts
        verify(messagingTemplate, times(1))
                .convertAndSend(eq("/topic/alerts"), any(Alert.class));
    }

    @Test
    @DisplayName("acknowledge - toggle acknowledged flag and saves")
    void acknowledge_setsFlag() {
        when(alertRepository.findById("alert-001")).thenReturn(Optional.of(conjunctionAlert));
        when(alertRepository.save(any(Alert.class))).thenAnswer(inv -> inv.getArgument(0));

        Optional<Alert> result = alertService.acknowledge("alert-001");

        assertThat(result).isPresent();
        assertThat(result.get().isAcknowledged()).isTrue();
        verify(alertRepository, times(1)).save(any(Alert.class));
    }

    @Test
    @DisplayName("acknowledge - returns empty Optional when alert not found")
    void acknowledge_notFound_returnsEmpty() {
        when(alertRepository.findById("ghost")).thenReturn(Optional.empty());

        Optional<Alert> result = alertService.acknowledge("ghost");

        assertThat(result).isEmpty();
        verify(alertRepository, never()).save(any());
    }

    @Test
    @DisplayName("delete - delete from DB")
    void delete_callsRepository() {
        alertService.delete("alert-001");

        verify(alertRepository, times(1)).deleteById("alert-001");
    }

    @Test
    @DisplayName("findBySatellite - filter by satelliteId")
    void findBySatellite_filtersCorrectly() {
        when(alertRepository.findBySatelliteId("sat-001"))
                .thenReturn(Arrays.asList(conjunctionAlert));

        List<Alert> result = alertService.findBySatellite("sat-001");

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getSatelliteId()).isEqualTo("sat-001");
    }
}
