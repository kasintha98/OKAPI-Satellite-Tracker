import { useState, useEffect, useCallback } from "react";
import { api } from "./api/api";
import { useWebSocket } from "./hooks/useWebSocket";
import TelemetryDashboard from "./components/TelemetryDashboard";
import SatelliteList from "./components/SatelliteList";
import SatelliteForm from "./components/SatelliteForm";
import AlertFeed from "./components/AlertFeed";
import okapiLogo from "./img/okapi-logo.png";
import { calculateFleetStats } from "./utils/dashboard";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faExclamationTriangle,
  faSatellite,
  faSignal,
} from "@fortawesome/free-solid-svg-icons";
import "./App.css";

export default function App() {
  const [satellites, setSatellites] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null); //null = create mode
  const [toast, setToast] = useState(null);
  const [telemetryHistoryBySatelliteId, setTelemetryHistoryBySatelliteId] =
    useState({});
  const [satelliteView, setSatelliteView] = useState("telemetry");

  //Real time alerts via WebSocket
  const handleNewAlert = useCallback((alert) => {
    setAlerts((prev) => [alert, ...prev]);
    //Toast for critical and high alerts
    if (alert.severity === "CRITICAL" || alert.severity === "HIGH") {
      showToast(
        <>
          <FontAwesomeIcon icon={faExclamationTriangle} /> {alert.message}
        </>,
        "danger",
      );
    }
  }, []);

  const telemetrySatelliteIds = satellites
    .filter((s) => s.status !== "INACTIVE" && s.status !== "DECOMMISSIONED")
    .map((s) => s.id);

  const handleTelemetry = useCallback((satelliteId, telemetry) => {
    const telemetryTimestamp = telemetry.timestamp
      ? new Date(telemetry.timestamp).getTime()
      : Date.now();

    const nextPoint = {
      timestamp: telemetryTimestamp,
      altitudeKm: telemetry.altitudeKm,
      altitudeDriftKm: telemetry.altitudeDriftKm,
      velocityKmPerSec: telemetry.velocityKmPerSec,
    };

    setTelemetryHistoryBySatelliteId((prev) => {
      const existing = prev[satelliteId] || [];
      const cutoff = telemetryTimestamp - 24 * 60 * 60 * 1000;
      const nextHistory = [...existing, nextPoint].filter(
        (point) => point.timestamp >= cutoff,
      );

      if (nextHistory.length > 17280) {
        nextHistory.splice(0, nextHistory.length - 17280);
      }

      return {
        ...prev,
        [satelliteId]: nextHistory,
      };
    });
  }, []);

  const { connected, telemetryBySatelliteId } = useWebSocket(
    handleNewAlert,
    handleTelemetry,
    telemetrySatelliteIds,
  );

  //Initial data load
  useEffect(() => {
    Promise.all([api.satellites.getAll(), api.alerts.getAll()])
      .then(([sats, alts]) => {
        setSatellites(sats);
        setAlerts(
          alts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)),
        );
      })
      .catch((err) => showToast("Failed to load data!", "danger"))
      .finally(() => setLoading(false));
  }, []);

  // Toast helper
  function showToast(msg, type = "info") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }

  //Satellite CRUD handlers
  async function handleSave(data) {
    try {
      if (editTarget) {
        const updated = await api.satellites.update(editTarget.id, data);
        setSatellites((prev) =>
          prev.map((s) => (s.id === updated.id ? updated : s)),
        );
        showToast(`Updated ${updated.name}`);
      } else {
        const created = await api.satellites.create(data);
        setSatellites((prev) => [...prev, created]);
        showToast(`Added ${created.name}`);
      }
      setFormOpen(false);
      setEditTarget(null);
    } catch {
      showToast("Save failed - check the backend", "danger");
    }
  }

  async function handleDelete(id) {
    await api.satellites.delete(id);
    setSatellites((prev) => prev.filter((s) => s.id !== id));
    showToast("Satellite removed");
  }

  function handleEdit(satellite) {
    setEditTarget(satellite);
    setFormOpen(true);
  }

  function handleAdd() {
    setEditTarget(null);
    setFormOpen(true);
  }

  // Simulation handlers
  async function handleSimulateConjunction(id) {
    await api.satellites.simulateConjunction(id);
    showToast(
      <>
        <FontAwesomeIcon icon={faSatellite} /> Conjunction event queued -&gt;
        RabbitMQ -&gt; WebSocket
      </>,
      "info",
    );
  }

  async function handleSimulateSignalLost(id) {
    await api.satellites.simulateSignalLost(id);
    showToast(
      <>
        <FontAwesomeIcon icon={faSignal} /> Signal-lost event queued -&gt;
        RabbitMQ -&gt; WebSocket
      </>,
      "info",
    );
  }

  // Alert handlers
  async function handleAcknowledge(id) {
    const updated = await api.alerts.acknowledge(id);
    setAlerts((prev) => prev.map((a) => (a.id === id ? updated : a)));
  }

  async function handleDeleteAlert(id) {
    await api.alerts.delete(id);
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  }

  // Derived stats
  const stats = calculateFleetStats(satellites, alerts, telemetryBySatelliteId);

  return (
    <div className="app-shell">
      {/* Header */}
      <header className="app-header">
        <div className="header-brand">
          <img src={okapiLogo} alt="OKAPI logo" className="header-icon" />
          <span className="header-title">Satellite Tracker</span>
        </div>

        <div className="header-right">
          <div className={`ws-badge ${connected ? "ws-on" : "ws-off"}`}>
            <span className={`ws-dot ${connected ? "pulse" : ""}`} />
            {connected ? "LIVE" : "OFFLINE"}
          </div>
          <span className="header-time mono">
            {new Date().toUTCString().slice(0, 25)} UTC
          </span>
        </div>
      </header>

      {/* Stats bar */}
      <div className="stats-bar">
        <StatCard label="Total Satellites" value={stats.total} color="blue" />
        <StatCard label="Active" value={stats.active} color="green" />
        <StatCard label="Alerts Active" value={stats.warnings} color="amber" />
        <StatCard label="Unacknowledged" value={stats.unacked} color="red" />
        <StatCard label="Live Telemetry" value={stats.telemetry} color="cyan" />
      </div>

      <div className="view-tabs" role="tablist" aria-label="Satellite views">
        <button
          type="button"
          role="tab"
          aria-selected={satelliteView === "telemetry"}
          className={`view-tab ${satelliteView === "telemetry" ? "active" : ""}`}
          onClick={() => setSatelliteView("telemetry")}
        >
          Live Telemetry Dashboard
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={satelliteView === "fleet"}
          className={`view-tab ${satelliteView === "fleet" ? "active" : ""}`}
          onClick={() => setSatelliteView("fleet")}
        >
          Satellite Fleet
        </button>
      </div>

      {/* Main content */}
      <main className="app-main">
        <section className="panel panel-satellites">
          {satelliteView === "telemetry" ? (
            <TelemetryDashboard
              satellites={satellites}
              loading={loading}
              telemetryBySatelliteId={telemetryBySatelliteId}
              telemetryHistoryBySatelliteId={telemetryHistoryBySatelliteId}
            />
          ) : (
            <SatelliteList
              satellites={satellites}
              loading={loading}
              telemetryBySatelliteId={telemetryBySatelliteId}
              onAdd={handleAdd}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onSimulateConjunction={handleSimulateConjunction}
              onSimulateSignalLost={handleSimulateSignalLost}
            />
          )}
        </section>

        <section className="panel panel-alerts">
          <AlertFeed
            alerts={alerts}
            onAcknowledge={handleAcknowledge}
            onDelete={handleDeleteAlert}
          />
        </section>
      </main>

      {/* Modal form */}
      {formOpen && (
        <SatelliteForm
          initial={editTarget}
          onSave={handleSave}
          onClose={() => {
            setFormOpen(false);
            setEditTarget(null);
          }}
        />
      )}

      {/* Toast notification */}
      {toast && (
        <div className={`toast toast-${toast.type} animate-in`}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div className={`stat-card stat-${color}`}>
      <div className="stat-value mono">{String(value).padStart(2, "0")}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
