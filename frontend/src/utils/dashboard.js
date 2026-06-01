export function calculateFleetStats(satellites, alerts, telemetryBySatelliteId) {
    // Simple aggregation used to populate the dashboard summary tiles
    return {
        total: satellites.length,
        active: satellites.filter((satellite) => satellite.status === "ACTIVE").length,
        warnings: satellites.filter(
            (satellite) =>
                satellite.status === "WARNING" || satellite.status === "MANEUVERING",
        ).length,
        unacked: alerts.filter((alert) => !alert.acknowledged).length,
        telemetry: Object.keys(telemetryBySatelliteId).length,
    };
}