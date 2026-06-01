import { describe, expect, it } from "vitest";
import { calculateFleetStats } from "./dashboard";

describe("calculateFleetStats", () => {
    it("summarizes fleet, warning, alert, and telemetry counts", () => {
        const satellites = [
            { id: 1, status: "ACTIVE" },
            { id: 2, status: "WARNING" },
            { id: 3, status: "MANEUVERING" },
            { id: 4, status: "INACTIVE" },
        ];
        const alerts = [
            { id: 10, acknowledged: false },
            { id: 11, acknowledged: true },
            { id: 12, acknowledged: false },
        ];
        const telemetryBySatelliteId = {
            1: { altitudeKm: 540 },
            2: { altitudeKm: 550 },
        };

        expect(
            calculateFleetStats(satellites, alerts, telemetryBySatelliteId),
        ).toEqual({
            total: 4,
            active: 1,
            warnings: 2,
            unacked: 2,
            telemetry: 2,
        });
    });
});