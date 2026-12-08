export default function ParcelCard({
  trackingId,
  originHub,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onTrack,
  onCancel,
}) {
  return (
    <article className="parcel-card">
      <div className="parcel-card-top">
        <div>
          <div className="detail-label">Tracking ID</div>
          <div className="tracking-id">{trackingId}</div>
        </div>
        <div className="badges-row">
          {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
          <span className={`status-badge status-${status}`}>{status}</span>
        </div>
      </div>

      <div className="parcel-details">
        <div className="detail-item">
          <span className="detail-label">Origin</span>
          <span className="detail-value">{originHub?.city || 'Hub unavailable'}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Destination</span>
          <span className="detail-value">{destinationCity}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Weight</span>
          <span className="detail-value">{weightKg} kg</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Service</span>
          <span className="detail-value" style={{ textTransform: 'capitalize' }}>
            {serviceType}
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Charge</span>
          <span className="detail-value">₹{charge}</span>
        </div>
      </div>

      <div className="parcel-card-footer">
        <span className="page-subtitle" style={{ fontSize: '0.82rem', margin: 0 }}>
          {status === 'booked' ? 'Eligible for cancellation' : 'Status locked'}
        </span>
        <div className="parcel-actions">
          <button type="button" className="btn btn-track" onClick={onTrack}>
            Track
          </button>
          {status === 'booked' && typeof onCancel === 'function' && (
            <button
              type="button"
              className="btn btn-danger-outline"
              onClick={() => onCancel(trackingId)}
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
