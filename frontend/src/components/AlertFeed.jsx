import { useEffect, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faExclamationTriangle,
  faBolt,
  faSignal,
  faSatellite,
  faCheck,
} from "@fortawesome/free-solid-svg-icons";
import "./AlertFeed.css";

const SEV_META = {
  LOW: { color: "var(--sev-low)", icon: "●" },
  MEDIUM: { color: "var(--sev-medium)", icon: "●" },
  HIGH: { color: "var(--sev-high)", icon: "▲" },
  CRITICAL: { color: "var(--sev-critical)", icon: "⬟" },
};

const TYPE_ICON_KEY = {
  CONJUNCTION_WARNING: "exclamation",
  STATUS_CHANGE: "rotate",
  MANEUVER_REQUIRED: "bolt",
  SIGNAL_LOST: "signal",
};

const ICON_MAP = {
  exclamation: faExclamationTriangle,
  rotate: faExclamationTriangle,
  bolt: faBolt,
  signal: faSignal,
  satellite: faSatellite,
  check: faCheck,
};

export default function AlertFeed({ alerts, onAcknowledge, onDelete }) {
  const feedRef = useRef(null);
  const prevLen = useRef(alerts.length);

  //Auto scroll when a new alert arrives
  useEffect(() => {
    if (alerts.length > prevLen.current && feedRef.current) {
      feedRef.current.scrollTop = 0;
    }
    prevLen.current = alerts.length;
  }, [alerts.length]);

  //The feed auto scrolls to show newest alerts at the top.
  //We track the previous length to avoid scrolling during pagination or manual list changes.

  const unacked = alerts.filter((a) => !a.acknowledged).length;

  return (
    <div className="feed-panel">
      {/* Header */}
      <div className="feed-header">
        <div className="feed-title-row">
          <h2 className="panel-heading">Alert Feed</h2>
          {unacked > 0 && (
            <span className="unacked-badge pulse">{unacked} NEW</span>
          )}
        </div>
        <p
          className="feed-sub"
          title="Real-time Alerts via WebSocket /topic/alerts"
        >
          Real-time Alerts
        </p>
      </div>

      {/* Alert list */}
      <div className="feed-list" ref={feedRef}>
        {alerts.length === 0 ? (
          <div className="feed-empty">
            <div className="feed-empty-icon">
              <FontAwesomeIcon icon={faSatellite} size="2x" />
            </div>
            <p>No alerts!</p>
            <p className="feed-empty-tip">
              Click{" "}
              <strong>
                <FontAwesomeIcon icon={faExclamationTriangle} /> Conj.
              </strong>{" "}
              on any satellite to simulate an event through the RabbitMQ
              pipeline.
            </p>
          </div>
        ) : (
          alerts.map((alert, i) => {
            const sev = SEV_META[alert.severity] || SEV_META.LOW;
            const typeKey = TYPE_ICON_KEY[alert.type];
            const icon = typeKey ? ICON_MAP[typeKey] : null;
            return (
              <div
                key={alert.id}
                className={`alert-card ${alert.acknowledged ? "alert-acked" : "alert-new"}`}
                style={{ animationDelay: `${i === 0 ? 0 : 0}ms` }}
              >
                {/* severity bar */}
                <div className="alert-bar" style={{ background: sev.color }} />

                <div className="alert-body">
                  <div className="alert-top">
                    <div className="alert-type-row">
                      <span className="alert-icon" style={{ color: sev.color }}>
                        {icon ? <FontAwesomeIcon icon={icon} /> : "●"}
                      </span>
                      <span className="alert-type">
                        {(alert.type || "").replace(/_/g, " ")}
                      </span>
                      <span
                        className="alert-sev"
                        style={{ color: sev.color, borderColor: sev.color }}
                      >
                        {alert.severity}
                      </span>
                    </div>
                    <div className="alert-actions">
                      {!alert.acknowledged && (
                        <button
                          className="btn-ghost btn-sm"
                          onClick={() => onAcknowledge(alert.id)}
                          title="Acknowledge"
                        >
                          ACK
                        </button>
                      )}
                      <button
                        className="btn-ghost btn-sm"
                        onClick={() => onDelete(alert.id)}
                        title="Dismiss"
                      >
                        x
                      </button>
                    </div>
                  </div>

                  <p className="alert-satellite">{alert.satelliteName}</p>
                  <p className="alert-message">{alert.message}</p>

                  <div className="alert-footer">
                    <span className="alert-time mono">
                      {alert.timestamp
                        ? new Date(alert.timestamp)
                            // Normalize to a simple UTC timestamp string for display
                            .toISOString()
                            .replace("T", " ")
                            .slice(0, 19) + " UTC"
                        : "-"}
                    </span>
                    {alert.acknowledged && (
                      <span className="acked-label">
                        <FontAwesomeIcon icon={faCheck} /> ACK
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
