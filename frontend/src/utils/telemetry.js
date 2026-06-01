export const WINDOW_OPTIONS = [
    // Window options for charts
    // used to filter the telemetry history when building the chart dataset
    { value: "minute", label: "Last Minute", ms: 60 * 1000 },
    { value: "15m", label: "15 Minutes", ms: 15 * 60 * 1000 },
    { value: "hour", label: "Last Hour", ms: 60 * 60 * 1000 },
    { value: "day", label: "Last Day", ms: 24 * 60 * 60 * 1000 },
];

export const METRIC_OPTIONS = [
    { value: "all", label: "All Metrics" },
    { value: "altitudeKm", label: "Altitude" },
    { value: "altitudeDriftKm", label: "Drift" },
    { value: "velocityKmPerSec", label: "Velocity" },
];

export const METRIC_META = {
    altitudeKm: {
        // Chart meta data: label, colour, and numeric precision for presentation
        label: "Altitude km",
        color: "#2d8cf0",
        backgroundColor: "rgba(45, 140, 240, 0.14)",
        precision: 2,
        axis: "y",
    },
    altitudeDriftKm: {
        label: "Altitude drift km",
        color: "#00d4ff",
        backgroundColor: "rgba(0, 212, 255, 0.14)",
        precision: 2,
        axis: "y",
    },
    velocityKmPerSec: {
        label: "Velocity km/s",
        color: "#29e38a",
        backgroundColor: "rgba(41, 227, 138, 0.14)",
        precision: 3,
        axis: "y1",
    },
};

export const WINDOW_MS = WINDOW_OPTIONS.reduce((accumulator, option) => {
    accumulator[option.value] = option.ms;
    return accumulator;
}, {});

export const STATUS_LABELS = {
    ACTIVE: "ACTIVE",
    WARNING: "WARNING",
    MANEUVERING: "MANEUVERING",
    INACTIVE: "INACTIVE",
    DECOMMISSIONED: "DECOMMISSIONED",
};

export function getLiveSatellites(satellites) {
    return satellites.filter(
        (satellite) =>
            satellite.status !== "INACTIVE" && satellite.status !== "DECOMMISSIONED",
    );
}

export function buildTelemetryChartData(history, selectedWindow, selectedMetric, now = Date.now()) {
    const windowMs = WINDOW_MS[selectedWindow] || WINDOW_MS.hour;
    const cutoff = now - windowMs;
    const filtered = history.filter((point) => point.timestamp >= cutoff);

    const makeSeries = (metricKey) =>
        //Map the raw telemetry points to a numeric series suitable for Chart.js.
        //We apply rounding based on the metric configured precision to keep tooltips tidy
        filtered.map((point) =>
            Number(point[metricKey]?.toFixed(METRIC_META[metricKey].precision)),
        );

    const series =
        selectedMetric === "all"
            ? [
                {
                    key: "altitudeKm",
                    ...METRIC_META.altitudeKm,
                    data: makeSeries("altitudeKm"),
                },
                {
                    key: "altitudeDriftKm",
                    ...METRIC_META.altitudeDriftKm,
                    data: makeSeries("altitudeDriftKm"),
                },
                {
                    key: "velocityKmPerSec",
                    ...METRIC_META.velocityKmPerSec,
                    data: makeSeries("velocityKmPerSec"),
                },
            ]
            : [
                {
                    key: selectedMetric,
                    ...METRIC_META[selectedMetric],
                    data: makeSeries(selectedMetric),
                },
            ];

    return {
        labels: filtered.map((point) =>
            // Convert timestamps to human readable time labels
            new Date(point.timestamp).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                second: selectedWindow === "day" ? undefined : "2-digit",
            }),
        ),
        series,
        count: filtered.length,
    };
}