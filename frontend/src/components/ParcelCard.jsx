const STATUS_COLORS = {
  booked: { bg: '#EAF1FF', text: '#356AE6' },
  'in-transit': { bg: '#FDF3E4', text: '#D58A27' },
  'out-for-delivery': { bg: '#E3F7F5', text: '#147A6F' },
  delivered: { bg: '#E7F6EF', text: '#16865B' },
  cancelled: { bg: '#FDEBEC', text: '#D94B55' },
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const badgeStyle = STATUS_COLORS[status] || { bg: '#F5F7FA', text: '#202B3C' };

  return (
    <article className="parcel-card">
      <div className="parcel-card-top">
        <div>
          <div className="detail-label">Tracking ID</div>
          <div className="tracking-id">{trackingId}</div>
        </div>
        <div className="badges-row">
          {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
          <span
            className="status-badge"
            style={{ backgroundColor: badgeStyle.bg, color: badgeStyle.text }}
          >
            {status}
          </span>
        </div>
      </div>

      <div className="parcel-details">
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
    </article>
  );
}
