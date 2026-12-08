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

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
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

  return (
    <div>
      <NavBar />
      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">My Parcels</h1>
            <p className="page-subtitle">
              Track active shipments, filter by delivery status, or cancel booked parcels.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
            <label htmlFor="statusFilter" className="form-label" style={{ margin: 0 }}>
              Filter Status:
            </label>
            <select
              id="statusFilter"
              className="form-control"
              style={{ width: '190px' }}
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

        {actionMessage && <div className="alert alert-success">{actionMessage}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="card page-loading">Loading your parcels...</div>
        ) : filteredParcels.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '40px 20px' }}>
            <p style={{ margin: '0 0 14px', color: 'var(--text-secondary)' }}>
              {parcels.length === 0
                ? 'You have not booked any parcels yet.'
                : `No parcels found with status "${statusFilter}".`}
            </p>
            <Link to="/book" className="btn btn-primary">
              Book Your First Parcel
            </Link>
          </div>
        ) : (
          <div className="parcels-grid">
            {filteredParcels.map((parcel) => (
              <ParcelCard
                key={parcel._id || parcel.trackingId}
                trackingId={parcel.trackingId}
                destinationCity={parcel.destinationCity}
                weightKg={parcel.weightKg}
                serviceType={parcel.serviceType}
                status={parcel.status}
                charge={parcel.charge}
                onCancel={handleCancel}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
