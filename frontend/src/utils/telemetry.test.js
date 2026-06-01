import { describe, expect, it, vi } from "vitest";
import { buildTelemetryChartData, getLiveSatellites } from "./telemetry";

describe("getLiveSatellites", () => {
    it("filters out inactive and decommissioned satellites", () => {
        const satellites = [
            { id: 1, status: "ACTIVE" },
            { id: 2, status: "INACTIVE" },
            { id: 3, status: "MANEUVERING" },
            { id: 4, status: "DECOMMISSIONED" },
        ];

        expect(getLiveSatellites(satellites)).toEqual([
            { id: 1, status: "ACTIVE" },
            { id: 3, status: "MANEUVERING" },
        ]);
    });
});

describe("buildTelemetryChartData", () => {
    it("keeps only points inside the selected window and builds all series", () => {
        const now = new Date("2026-05-31T12:00:00.000Z").getTime();
        const history = [
            {
                timestamp: now - 2 * 60 * 60 * 1000,
                altitudeKm: 540.123,
                altitudeDriftKm: 0.1234,
                velocityKmPerSec: 7.81234,
            },
            {
                timestamp: now - 20 * 60 * 1000,
                altitudeKm: 541.987,
                altitudeDriftKm: -0.0456,
                velocityKmPerSec: 7.92345,
            },
            {
                timestamp: now - 5 * 60 * 1000,
                altitudeKm: 542.456,
                altitudeDriftKm: -0.0123,
                velocityKmPerSec: 8.03456,
            },
        ];

        const chartData = buildTelemetryChartData(history, "15m", "all", now);

        expect(chartData.count).toBe(1);
        expect(chartData.series).toHaveLength(3);
        expect(chartData.series[0].data).toEqual([542.46]);
        expect(chartData.series[1].data).toEqual([-0.01]);
        expect(chartData.series[2].data).toEqual([8.035]);
    });

    it("builds a single series when one metric is selected", () => {
        const now = new Date("2026-05-31T12:00:00.000Z").getTime();
        const history = [
            {
                timestamp: now - 30 * 1000,
                altitudeKm: 555.555,
                altitudeDriftKm: 0.5,
                velocityKmPerSec: 7.7777,
            },
        ];

        const chartData = buildTelemetryChartData(history, "minute", "velocityKmPerSec", now);

        expect(chartData.count).toBe(1);
        expect(chartData.series).toHaveLength(1);
        expect(chartData.series[0].key).toBe("velocityKmPerSec");
        expect(chartData.series[0].data).toEqual([7.778]);
    });
});