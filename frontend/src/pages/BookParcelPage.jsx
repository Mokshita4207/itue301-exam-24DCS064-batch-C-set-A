import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import NavBar from '../components/NavBar';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export default function BookParcelPage() {
  const { token, logout } = useAuth();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedTrackingId, setBookedTrackingId] = useState('');

  useEffect(() => {
    let active = true;
    const fetchHubs = async () => {
      try {
        const data = await apiRequest('/api/v1/hubs');
        if (!active) return;
        const list = data.hubs || [];
        setHubs(list);
        const firstOperational = list.find((h) => h.isOperational);
        if (firstOperational) {
          setOriginHubId(firstOperational._id);
        } else if (list.length > 0) {
          setOriginHubId(list[0]._id);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load courier hubs.');
        }
      } finally {
        if (active) setHubsLoading(false);
      }
    };

    fetchHubs();
    return () => {
      active = false;
    };
  }, []);

  // Derive estimated charge directly during render (not stored in separate state)
  const numericWeight = Number(weightKg);
  const operationalHubs = hubs.filter((hub) => hub.isOperational);
  const isWeightValid =
    weightKg !== '' &&
    Number.isFinite(numericWeight) &&
    numericWeight >= 0.1 &&
    numericWeight <= 30;

  let estimatedCharge = 0;
  if (isWeightValid) {
    let baseCharge = 50 + 20 * numericWeight;
    if (serviceType === 'express') {
      baseCharge *= 1.5;
    }
    estimatedCharge = Math.round(baseCharge);
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedTrackingId('');

    if (!originHubId) {
      setError('Please select an origin hub.');
      return;
    }
    if (!destinationCity.trim()) {
      setError('Please enter a destination city.');
      return;
    }
    if (!isWeightValid) {
      setError('Please enter a valid weight between 0.1 and 30 kg.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/api/v1/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: numericWeight,
          serviceType,
        },
      });
      setBookedTrackingId(data.parcel.trackingId);
      setDestinationCity('');
      setWeightKg('1');
      setServiceType('standard');
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(err.message || 'Failed to book parcel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <NavBar />
      <main className="page-container">
        <div className="page-header">
          <div>
            <span className="eyebrow">SHIPMENT SETUP</span>
            <h1 className="page-title">Book a Parcel</h1>
            <p className="page-subtitle">
              Select an operational origin hub and enter shipment details to generate a tracking ID.
            </p>
          </div>
          <Link to="/my-parcels" className="btn btn-secondary">
            View My Parcels
          </Link>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {!hubsLoading && operationalHubs.length === 0 && !error && (
          <div className="alert alert-error">No operational hubs are currently available. Please try again later.</div>
        )}

        {bookedTrackingId && (
          <div className="alert alert-success">
            Parcel booked successfully! Your Tracking ID is{' '}
            <strong style={{ fontFamily: 'monospace' }}>{bookedTrackingId}</strong>.{' '}
            <Link to="/my-parcels" style={{ textDecoration: 'underline', fontWeight: 700 }}>
              Track in My Parcels
            </Link>
          </div>
        )}

        <div className="booking-layout">
          <section className="card">
            <form onSubmit={handleSubmit} className="form-grid" noValidate>
              <div className="form-group">
                <label htmlFor="originHub" className="form-label">
                  Origin Hub
                </label>
                <select
                  id="originHub"
                  className="form-control"
                  value={originHubId}
                  onChange={(e) => setOriginHubId(e.target.value)}
                  disabled={hubsLoading}
                  required
                >
                  {hubsLoading ? (
                    <option value="">Loading hubs...</option>
                  ) : (
                    operationalHubs.map((hub) => (
                      <option key={hub._id} value={hub._id}>
                        {hub.name} — {hub.city} ({hub.pincode})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="destinationCity" className="form-label">
                  Destination City
                </label>
                <input
                  id="destinationCity"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Pune, Hyderabad, Jaipur"
                  value={destinationCity}
                  onChange={(e) => setDestinationCity(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="weightKg" className="form-label">
                  Parcel Weight (kg)
                </label>
                <input
                  id="weightKg"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="30"
                  className="form-control"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  required
                />
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Allowed range: 0.1 kg to 30 kg
                </span>
              </div>

              <div className="form-group">
                <span className="form-label">Service Type</span>
                <div className="service-options">
                  <label
                    className={`service-option ${serviceType === 'standard' ? 'selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="serviceType"
                      value="standard"
                      checked={serviceType === 'standard'}
                      onChange={(e) => setServiceType(e.target.value)}
                    />
                    <strong>Standard Delivery</strong>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      ₹50 base + ₹20/kg
                    </span>
                  </label>

                  <label
                    className={`service-option ${serviceType === 'express' ? 'selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="serviceType"
                      value="express"
                      checked={serviceType === 'express'}
                      onChange={(e) => setServiceType(e.target.value)}
                    />
                    <strong>Express Delivery</strong>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      1.5× priority tariff
                    </span>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || hubsLoading || operationalHubs.length === 0}
              >
                {submitting ? 'Booking Parcel...' : 'Confirm & Book Parcel'}
              </button>
            </form>
          </section>

          <aside className="summary-box" aria-label="Estimated Charge Summary">
            <h2 style={{ margin: '0 0 16px', fontSize: '1.15rem' }}>Fare Estimate</h2>
            <div className="summary-row">
              <span>Base Handling Fee</span>
              <span>₹50</span>
            </div>
            <div className="summary-row">
              <span>Weight Charge ({isWeightValid ? numericWeight : 0} kg × ₹20)</span>
              <span>₹{isWeightValid ? Math.round(20 * numericWeight) : 0}</span>
            </div>
            <div className="summary-row">
              <span>Service Multiplier</span>
              <span>{serviceType === 'express' ? '1.5× (Express)' : '1.0× (Standard)'}</span>
            </div>
            <div className="summary-total">
              <span>Estimated Total</span>
              <span className="summary-amount">₹{estimatedCharge}</span>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
