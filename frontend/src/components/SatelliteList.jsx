import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPen,
  faExclamationTriangle,
  faSignal,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
import "./SatelliteList.css";

const STATUS_META = {
  ACTIVE: { label: "ACTIVE", color: "var(--status-active)" },
  INACTIVE: { label: "INACTIVE", color: "var(--status-inactive)" },
  WARNING: { label: "WARNING", color: "var(--status-warning)" },
  MANEUVERING: { label: "MANEUVERING", color: "var(--status-maneuvering)" },
  DECOMMISSIONED: {
    label: "DECOMMISSION",
    color: "var(--status-decommission)",
  },
};

const ORBIT_LABEL = {
  LEO: "LEO",
  MEO: "MEO",
  GEO: "GEO",
  HEO: "HEO",
  SSO: "SSO",
};

export default function SatelliteList({
  satellites,
  loading,
  telemetryBySatelliteId,
  onAdd,
  onEdit,
  onDelete,
  onSimulateConjunction,
  onSimulateSignalLost,
}) {
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [confirmId, setConfirmId] = useState(null);

  const filtered = satellites.filter((s) => {
    const matchStatus = filter === "ALL" || s.status === filter;
    const matchSearch =
      !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.noradId || "").includes(search) ||
      (s.operator || "").toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  function handleDelete(id) {
    // Two-step delete confirmation. first click loads the confirm.
    // second click within a short window performs the delete to avoid accidental removal.
    if (confirmId === id) {
      onDelete(id);
      setConfirmId(null);
    } else {
      setConfirmId(id);
      setTimeout(() => setConfirmId(null), 3000);
    }
  }

  return (
    <div className="sat-panel">
      {/* Toolbar */}
      <div className="sat-toolbar">
        <div className="sat-toolbar-left">
          <h2 className="panel-heading">Satellite Fleet</h2>
          <span className="sat-count mono">
            {filtered.length}/{satellites.length}
          </span>
        </div>
        <div className="sat-toolbar-right">
          <input
            className="search-input"
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="btn-primary" onClick={onAdd}>
            + Add Satellite
          </button>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="filter-tabs">
        {[
          "ALL",
          "ACTIVE",
          "WARNING",
          "MANEUVERING",
          "INACTIVE",
          "DECOMMISSIONED",
        ].map((s) => (
          <button
            key={s}
            className={`filter-tab ${filter === s ? "active" : ""}`}
            onClick={() => setFilter(s)}
          >
            {s === "ALL" ? "All" : s}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="sat-table-wrap">
        {loading ? (
          <div className="empty-state">
            <span className="pulse">Loading data…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            No satellites match the current filter.
          </div>
        ) : (
          <table className="sat-table">
            <thead>
              <tr>
                <th>Satellite</th>
                <th>NORAD ID</th>
                <th>Orbit</th>
                <th>Alt (km)</th>
                <th>Telemetry</th>
                <th>Status</th>
                <th>Operator</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((sat) => {
                const meta = STATUS_META[sat.status] || STATUS_META.INACTIVE;
                const telemetry = telemetryBySatelliteId?.[sat.id];
                return (
                  <tr key={sat.id} className="sat-row">
                    <td>
                      <div className="sat-name">{sat.name}</div>
                    </td>
                    <td>
                      <span className="mono text-secondary">
                        {sat.noradId || "-"}
                      </span>
                    </td>
                    <td>
                      <span className="orbit-badge">
                        {ORBIT_LABEL[sat.orbit] || sat.orbit}
                      </span>
                    </td>
                    <td>
                      <span className="mono">
                        {sat.altitude ? sat.altitude.toFixed(0) : "-"}
                      </span>
                    </td>
                    <td>
                      {telemetry ? (
                        <div className="telemetry-cell">
                          <div className="telemetry-live-indicator">
                            <span className="telemetry-pulse" /> LIVE
                          </div>
                          <div className="telemetry-values">
                            <span className="telemetry-value mono">
                              Altitude Drift:{" "}
                              {telemetry.altitudeDriftKm >= 0 ? "+" : ""}
                              {telemetry.altitudeDriftKm.toFixed(2)} km
                            </span>
                            <span className="telemetry-meta mono">
                              Altitude: {telemetry.altitudeKm.toFixed(1)} km |{" "}
                              Velocity: {telemetry.velocityKmPerSec.toFixed(2)}{" "}
                              km/s
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="telemetry-cell telemetry-waiting">
                          <span className="telemetry-live-indicator muted">
                            WAITING
                          </span>
                          <span className="telemetry-meta">
                            Waiting for live data…
                          </span>
                        </div>
                      )}
                    </td>
                    <td>
                      <StatusDot color={meta.color} label={meta.label} />
                    </td>
                    <td>
                      <span className="text-secondary">
                        {sat.operator || "-"}
                      </span>
                    </td>
                    <td>
                      <div className="action-group">
                        <button
                          className="btn-ghost btn-sm"
                          onClick={() => onEdit(sat)}
                          title="Edit"
                        >
                          <FontAwesomeIcon icon={faPen} />
                        </button>
                        <button
                          className="btn-warning btn-sm"
                          onClick={() => onSimulateConjunction(sat.id)}
                          title="Simulate conjunction warning (fires RabbitMQ event)"
                        >
                          <FontAwesomeIcon icon={faExclamationTriangle} /> Conj.
                        </button>
                        <button
                          className="btn-ghost btn-sm"
                          onClick={() => onSimulateSignalLost(sat.id)}
                          title="Simulate signal lost"
                        >
                          <FontAwesomeIcon icon={faSignal} />
                        </button>
                        <button
                          className={`btn-sm ${confirmId === sat.id ? "btn-danger" : "btn-ghost"}`}
                          onClick={() => handleDelete(sat.id)}
                          title={
                            confirmId === sat.id
                              ? "Click again to confirm"
                              : "Delete"
                          }
                        >
                          {confirmId === sat.id ? (
                            "Confirm?"
                          ) : (
                            <FontAwesomeIcon icon={faTimes} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function StatusDot({ color, label }) {
  return (
    <span className="status-dot-wrap">
      <span className="status-dot" style={{ background: color }} />
      <span className="status-label" style={{ color }}>
        {label}
      </span>
    </span>
  );
}
