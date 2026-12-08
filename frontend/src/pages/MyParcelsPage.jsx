import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import NavBar from '../components/NavBar';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

const STATUS_FILTERS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

const TRACKING_STEPS = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

export default function MyParcelsPage() {
  const { token, logout, customer } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [trackedParcel, setTrackedParcel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [actionMessage, setActionMessage] = useState('');

  useEffect(() => {
    let active = true;

    const fetchMyParcels = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest('/api/v1/parcels/my', {
          method: 'GET',
          token,
        });
        if (active) {
          setParcels(data.parcels || []);
        }
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError('Unable to load your parcels. Please try again.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchMyParcels();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (trackingId) => {
    setError('');
    setActionMessage('');
    try {
      const data = await apiRequest(`/api/v1/parcels/${trackingId}/cancel`, {
        method: 'PATCH',
        token,
      });

      // Update only the matching parcel in state without refetching the complete list
      setParcels((prev) =>
        prev.map((parcel) =>
          parcel.trackingId === trackingId ? data.parcel : parcel
        )
      );
      setTrackedParcel((prev) =>
        prev?.trackingId === trackingId ? data.parcel : prev
      );
      setActionMessage(`Parcel ${trackingId} has been cancelled.`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Unable to cancel parcel.');
    }
  };

  // Client-side filtering on the already-fetched array
  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);
  const statusCounts = parcels.reduce(
    (counts, parcel) => {
      if (parcel.status in counts) counts[parcel.status] += 1;
      return counts;
    },
    { booked: 0, 'in-transit': 0, delivered: 0 }
  );
  const trackedStepIndex = TRACKING_STEPS.indexOf(trackedParcel?.status);

  return (
    <div>
      <NavBar />
      <main className="page-container">
        <div className="page-header">
          <div>
            <span className="eyebrow"><span className="live-dot" /> CUSTOMER OVERVIEW</span>
            <h1 className="page-title">Welcome back, {customer?.name || 'Customer'}</h1>
            <p className="page-subtitle">
              A clear view of your shipments, from booking through delivery.
            </p>
          </div>

          <div className="page-header-actions">
            <label htmlFor="statusFilter" className="form-label filter-label">
              Filter Status:
            </label>
            <select
              id="statusFilter"
              className="form-control filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_FILTERS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <Link to="/book" className="btn btn-primary">
              + Book Parcel
            </Link>
          </div>
        </div>

        <section className="stats-grid" aria-label="Shipment overview">
          <article className="stat-card">
            <span className="stat-label">Total parcels</span>
            <strong className="stat-value">{loading ? '—' : parcels.length}</strong>
          </article>
          <article className="stat-card">
            <span className="stat-label">Booked</span>
            <strong className="stat-value">{loading ? '—' : statusCounts.booked}</strong>
          </article>
          <article className="stat-card">
            <span className="stat-label">In transit</span>
            <strong className="stat-value">{loading ? '—' : statusCounts['in-transit']}</strong>
          </article>
          <article className="stat-card">
            <span className="stat-label">Delivered</span>
            <strong className="stat-value">{loading ? '—' : statusCounts.delivered}</strong>
          </article>
        </section>

        {actionMessage && <div className="alert alert-success">{actionMessage}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        {trackedParcel && (
          <section className="tracker-card" aria-labelledby="tracking-title">
            <div className="tracker-top">
              <div>
                <span className="eyebrow">SHIPMENT TRACKING</span>
                <h2 className="section-title" id="tracking-title">Tracking {trackedParcel.trackingId}</h2>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setTrackedParcel(null)}
              >
                Close tracking
              </button>
            </div>
            <div className="route-visual">
              <div className="route-endpoint">
                <span className="detail-label">Origin hub</span>
                <strong>{trackedParcel.originHubId?.city || 'Hub unavailable'}</strong>
                <span className="page-subtitle">{trackedParcel.originHubId?.name || ''}</span>
              </div>
              <div className="route-track" aria-hidden="true">
                <span className="route-track-line" />
                <span className="route-track-point route-track-origin" />
                <span className="route-track-point route-track-destination" />
                <span className="route-track-pulse" />
              </div>
              <div className="route-endpoint route-endpoint-destination">
                <span className="detail-label">Destination city</span>
                <strong>{trackedParcel.destinationCity}</strong>
              </div>
            </div>
            <p className="tracking-disclaimer">
              Route preview from your selected origin hub to the destination city; this service does not provide live GPS location.
            </p>
            {trackedParcel.status === 'cancelled' ? (
              <div className="alert alert-error tracking-cancelled">
                This shipment was cancelled before it entered the delivery route.
              </div>
            ) : (
              <ol className="timeline-steps" aria-label="Shipment progress">
                {TRACKING_STEPS.map((step, index) => (
                  <li
                    key={step}
                    className={`timeline-step ${index <= trackedStepIndex ? 'done' : ''}`}
                    aria-current={step === trackedParcel.status ? 'step' : undefined}
                  >
                    <span className="timeline-dot" />
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            )}
            <div className="tracking-facts">
              <span><span className="detail-label">Current status</span><strong className={`status-text status-${trackedParcel.status}`}>{trackedParcel.status}</strong></span>
              <span><span className="detail-label">Weight</span><strong>{trackedParcel.weightKg} kg</strong></span>
              <span><span className="detail-label">Service</span><strong>{trackedParcel.serviceType}</strong></span>
              <span><span className="detail-label">Charge</span><strong>₹{trackedParcel.charge}</strong></span>
            </div>
          </section>
        )}

        <div className="section-heading">
          <div>
            <h2 className="section-title">Recent shipments</h2>
            <p className="page-subtitle">Shipment information provided by your SwiftParcel account.</p>
          </div>
          <span className="section-count">{loading ? 'Loading' : `${filteredParcels.length} shown`}</span>
        </div>

        {loading ? (
          <div className="skeleton-grid" aria-label="Loading parcels">
            <div className="skeleton-card" />
            <div className="skeleton-card" />
          </div>
        ) : filteredParcels.length === 0 ? (
          <div className="card empty-state">
            <span className="empty-icon" aria-hidden="true">SP</span>
            <h2 className="section-title">
              {parcels.length === 0 ? 'Your shipment list is clear' : `No ${statusFilter} shipments`}
            </h2>
            <p className="page-subtitle">
              {parcels.length === 0
                ? 'Book a parcel to see tracking and delivery updates here.'
                : 'Try a different status filter to see other shipments.'}
            </p>
            {parcels.length === 0 && (
              <Link to="/book" className="btn btn-primary">
                Book your first parcel
              </Link>
            )}
          </div>
        ) : (
          <div className="parcels-grid">
            {filteredParcels.map((parcel) => (
              <ParcelCard
                key={parcel._id || parcel.trackingId}
                trackingId={parcel.trackingId}
                originHub={parcel.originHubId}
                destinationCity={parcel.destinationCity}
                weightKg={parcel.weightKg}
                serviceType={parcel.serviceType}
                status={parcel.status}
                charge={parcel.charge}
                onTrack={() => setTrackedParcel(parcel)}
                onCancel={handleCancel}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
