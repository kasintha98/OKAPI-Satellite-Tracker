import { useEffect, useMemo, useRef, useState } from "react";
import Chart from "chart.js/auto";
import {
  buildTelemetryChartData,
  getLiveSatellites,
  METRIC_META,
  METRIC_OPTIONS,
  STATUS_LABELS,
  WINDOW_MS,
  WINDOW_OPTIONS,
} from "../utils/telemetry";
import "./TelemetryDashboard.css";

export default function TelemetryDashboard({
  satellites,
  loading,
  telemetryBySatelliteId,
  telemetryHistoryBySatelliteId,
}) {
  const [windowBySatelliteId, setWindowBySatelliteId] = useState({});
  const [metricBySatelliteId, setMetricBySatelliteId] = useState({});

  const liveSatellites = useMemo(
    () => getLiveSatellites(satellites),
    [satellites],
  );

  return (
    <div className="telemetry-dashboard">
      <div className="telemetry-dashboard-header">
        <div>
          <h2 className="panel-heading">Live Telemetry Dashboard</h2>
        </div>
        <div className="telemetry-dashboard-pill mono">
          {liveSatellites.length} LIVE TRACKS
        </div>
      </div>

      <div className="telemetry-dashboard-content">
        <div className="telemetry-grid">
          {loading ? (
            <div className="telemetry-empty">Loading live orbital data...</div>
          ) : liveSatellites.length === 0 ? (
            <div className="telemetry-empty">
              No eligible satellites are available for telemetry.
            </div>
          ) : (
            liveSatellites.map((satellite) => {
              const history =
                telemetryHistoryBySatelliteId?.[satellite.id] || [];
              const latest = telemetryBySatelliteId?.[satellite.id];
              const selectedWindow =
                windowBySatelliteId[satellite.id] || "hour";

              return (
                <TelemetryChartCard
                  key={satellite.id}
                  satellite={satellite}
                  history={history}
                  latest={latest}
                  selectedWindow={selectedWindow}
                  selectedMetric={metricBySatelliteId[satellite.id] || "all"}
                  onWindowChange={(value) => {
                    setWindowBySatelliteId((prev) => ({
                      ...prev,
                      [satellite.id]: value,
                    }));
                  }}
                  onMetricChange={(value) => {
                    setMetricBySatelliteId((prev) => ({
                      ...prev,
                      [satellite.id]: value,
                    }));
                  }}
                />
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

function TelemetryChartCard({
  satellite,
  history,
  latest,
  selectedWindow,
  selectedMetric,
  onWindowChange,
  onMetricChange,
}) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  const chartData = useMemo(
    () =>
      buildTelemetryChartData(
        history,
        selectedWindow,
        selectedMetric,
        Date.now(),
      ),
    [history, selectedWindow, selectedMetric],
  );

  useEffect(() => {
    if (!canvasRef.current) {
      return undefined;
    }

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    // Create a Chart.js instance for this card.
    // We recreate and destroy the chart when dependencies change to keep the underlying canvas state in sync with React
    chartRef.current = new Chart(canvasRef.current, {
      type: "line",
      data: {
        labels: chartData.labels,
        datasets: chartData.series.map((series) => ({
          label: series.label,
          data: series.data,
          borderColor: series.color,
          backgroundColor: series.backgroundColor,
          tension: 0.35,
          pointRadius: 0,
          borderWidth: 2,
          yAxisID: series.axis,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: {
          mode: "index",
          intersect: false,
        },
        plugins: {
          legend: {
            display: selectedMetric === "all",
            labels: {
              color: "#6a8bb5",
              boxWidth: 10,
              usePointStyle: true,
            },
          },
          tooltip: {
            backgroundColor: "#0d1520",
            titleColor: "#c8deff",
            bodyColor: "#c8deff",
            borderColor: "#1e3050",
            borderWidth: 1,
          },
        },
        scales: {
          x: {
            grid: {
              color: "rgba(30, 48, 80, 0.35)",
            },
            ticks: {
              color: "#6a8bb5",
              maxRotation: 0,
              autoSkip: true,
              maxTicksLimit: selectedWindow === "day" ? 8 : 6,
            },
          },
          y: {
            position: "left",
            grid: {
              color: "rgba(30, 48, 80, 0.35)",
            },
            ticks: {
              color: "#6a8bb5",
            },
          },
          y1: {
            position: "right",
            grid: {
              drawOnChartArea: false,
            },
            display:
              selectedMetric === "all" || selectedMetric === "velocityKmPerSec",
            ticks: {
              color: "#6a8bb5",
            },
          },
        },
      },
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [chartData, selectedWindow, selectedMetric]);

  useEffect(() => {
    if (!chartRef.current) {
      return;
    }

    chartRef.current.data.labels = chartData.labels;
    chartRef.current.data.datasets = chartData.series.map((series) => ({
      label: series.label,
      data: series.data,
      borderColor: series.color,
      backgroundColor: series.backgroundColor,
      tension: 0.35,
      pointRadius: 0,
      borderWidth: 2,
      yAxisID: series.axis,
    }));
    chartRef.current.update("none");
  }, [chartData]);

  return (
    <article className="telemetry-card">
      <div className="telemetry-card-header">
        <div>
          <div className="telemetry-card-name">{satellite.name}</div>
          <div className="telemetry-card-sub mono">
            {satellite.noradId || "NORAD n/a"}
          </div>
        </div>

        <div className="telemetry-card-controls">
          <label className="telemetry-select-label">
            <span>Window</span>
            <select
              value={selectedWindow}
              onChange={(event) => onWindowChange(event.target.value)}
            >
              {WINDOW_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="telemetry-select-label">
            <span>Metric</span>
            <select
              value={selectedMetric}
              onChange={(event) => onMetricChange(event.target.value)}
            >
              {METRIC_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <span
            className={`telemetry-status telemetry-status-${satellite.status || "INACTIVE"}`}
          >
            {STATUS_LABELS[satellite.status] || satellite.status || "UNKNOWN"}
          </span>
        </div>
      </div>

      <div className="telemetry-summary">
        <SummaryStat
          label="Altitude"
          value={
            latest?.altitudeKm != null
              ? `${latest.altitudeKm.toFixed(1)} km`
              : "-"
          }
        />
        <SummaryStat
          label="Drift"
          value={
            latest?.altitudeDriftKm != null
              ? `${latest.altitudeDriftKm >= 0 ? "+" : ""}${latest.altitudeDriftKm.toFixed(2)} km`
              : "-"
          }
        />
        <SummaryStat
          label="Velocity"
          value={
            latest?.velocityKmPerSec != null
              ? `${latest.velocityKmPerSec.toFixed(2)} km/s`
              : "-"
          }
        />
        <SummaryStat
          label="Samples"
          value={String(chartData.count).padStart(2, "0")}
        />
      </div>

      <div className="telemetry-chart-wrap">
        {chartData.count > 0 ? (
          <canvas ref={canvasRef} className="telemetry-chart-canvas" />
        ) : (
          <div className="telemetry-card-empty">Waiting for live data...</div>
        )}
      </div>
    </article>
  );
}

function SummaryStat({ label, value }) {
  return (
    <div className="telemetry-summary-stat">
      <span className="telemetry-summary-label">{label}</span>
      <span className="telemetry-summary-value mono">{value}</span>
    </div>
  );
}
