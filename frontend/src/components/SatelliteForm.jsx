import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes, faLightbulb } from "@fortawesome/free-solid-svg-icons";
import "./SatelliteForm.css";

const BLANK = {
  name: "",
  noradId: "",
  orbit: "LEO",
  status: "ACTIVE",
  altitude: "",
  inclination: "",
  operator: "",
};

export default function SatelliteForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState(
    initial
      ? {
          ...initial,
          altitude: initial.altitude ?? "",
          inclination: initial.inclination ?? "",
        }
      : BLANK,
  );
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  function set(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (form.altitude !== "" && isNaN(Number(form.altitude)))
      e.altitude = "Must be a number";
    if (form.inclination !== "" && isNaN(Number(form.inclination)))
      e.inclination = "Must be a number";
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    setSaving(true);
    await onSave({
      ...form,
      altitude: form.altitude !== "" ? Number(form.altitude) : null,
      inclination: form.inclination !== "" ? Number(form.inclination) : null,
    });
    setSaving(false);
  }

  // Validation ensure required fields and numeric values
  // The form converts empty altitude and inclination to null so the backend can apply default values

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal animate-in">
        <div className="modal-header">
          <h3>
            {initial ? `Edit - ${initial.name}` : "Register New Satellite"}
          </h3>
          <button className="modal-close" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          {/* Row 1 */}
          <div className="form-row">
            <Field label="Satellite Name *" error={errors.name}>
              <input
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="Example: Starlink-4801"
              />
            </Field>
            <Field label="NORAD Catalog ID">
              <input
                className="mono"
                value={form.noradId}
                onChange={(e) => set("noradId", e.target.value)}
                placeholder="Example: 55001"
              />
            </Field>
          </div>

          {/* Row 2 */}
          <div className="form-row">
            <Field label="Orbit Type">
              <select
                value={form.orbit}
                onChange={(e) => set("orbit", e.target.value)}
              >
                <option value="LEO">
                  LEO - Low Earth Orbit (200-2 000 km)
                </option>
                <option value="MEO">MEO - Medium Earth Orbit</option>
                <option value="GEO">GEO - Geostationary</option>
                <option value="HEO">HEO - Highly Elliptical</option>
                <option value="SSO">SSO - Sun-Synchronous</option>
              </select>
            </Field>
            <Field label="Operational Status">
              <select
                value={form.status}
                onChange={(e) => set("status", e.target.value)}
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="WARNING">Warning</option>
                <option value="MANEUVERING">Maneuvering</option>
                <option value="DECOMMISSIONED">Decommissioned</option>
              </select>
            </Field>
          </div>

          {/* Row 3 */}
          <div className="form-row">
            <Field label="Mean Altitude (km)" error={errors.altitude}>
              <input
                className="mono"
                value={form.altitude}
                onChange={(e) => set("altitude", e.target.value)}
                placeholder="Example: 550"
              />
            </Field>
            <Field label="Inclination (°)" error={errors.inclination}>
              <input
                className="mono"
                value={form.inclination}
                onChange={(e) => set("inclination", e.target.value)}
                placeholder="Example: 53.0"
              />
            </Field>
          </div>

          {/* Row 4 */}
          <div className="form-row">
            <Field label="Operating Organisation" fullWidth>
              <input
                value={form.operator}
                onChange={(e) => set("operator", e.target.value)}
                placeholder="Example: ESA, SpaceX, OKAPI..."
              />
            </Field>
          </div>

          {/* Note about status events */}
          {initial && (
            <div className="form-note">
              <FontAwesomeIcon icon={faLightbulb} /> Changing the{" "}
              <strong>Status</strong> field will publish a
              <span className="mono"> STATUS_CHANGE</span> event to RabbitMQ
              that triggers a real-time alert via WebSocket
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving
                ? "Saving…"
                : initial
                  ? "Update Satellite"
                  : "Register Satellite"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, error, fullWidth, children }) {
  return (
    <div className={`form-field ${fullWidth ? "full" : ""}`}>
      <label className="form-label">{label}</label>
      {children}
      {error && <span className="form-error">{error}</span>}
    </div>
  );
}
