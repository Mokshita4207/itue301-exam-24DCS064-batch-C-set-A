import { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import NavBar from '../components/NavBar';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

const STATUS_STEPS = ['in-transit', 'out-for-delivery', 'delivered'];

export default function AgentPanel() {
  const { token, role, logout } = useAuth();

  const [parcelIdInput, setParcelIdInput] = useState('');
  const [nextStatus, setNextStatus] = useState('in-transit');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState({ type: '', text: '' });

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubFeedback, setHubFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    if (role !== 'agent') return;

    let active = true;
    const loadHubs = async () => {
      try {
        const data = await apiRequest('/api/v1/hubs');
        if (active) setHubs(data.hubs || []);
      } catch (err) {
        if (active) {
          setHubFeedback({ type: 'error', text: err.message || 'Failed to load hubs.' });
        }
      } finally {
        if (active) setHubsLoading(false);
      }
    };

    loadHubs();
    return () => {
      active = false;
    };
  }, [role]);

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setStatusFeedback({ type: '', text: '' });

    const trimmedId = parcelIdInput.trim();
    if (!trimmedId) {
      setStatusFeedback({ type: 'error', text: 'Please enter a Parcel Tracking ID or ID.' });
      return;
    }

    setUpdatingStatus(true);
    try {
      const data = await apiRequest(`/api/v1/parcels/${trimmedId}/status`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus },
      });
      setStatusFeedback({
        type: 'success',
        text: `Parcel ${data.parcel.trackingId} updated to "${data.parcel.status}".`,
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setStatusFeedback({
        type: 'error',
        text: err.message || 'Unable to update parcel status.',
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleToggleHub = async (hub) => {
    setHubFeedback({ type: '', text: '' });
    try {
      const data = await apiRequest(`/api/v1/hubs/${hub._id}`, {
        method: 'PATCH',
        token,
        body: { isOperational: !hub.isOperational },
      });
      setHubs((prev) => prev.map((item) => (item._id === hub._id ? data.hub : item)));
      setHubFeedback({
        type: 'success',
        text: `${data.hub.name} is now ${data.hub.isOperational ? 'Operational' : 'Non-Operational'}.`,
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setHubFeedback({ type: 'error', text: err.message || 'Failed to update hub.' });
    }
  };

  return (
    <div>
      <NavBar />
      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Agent Operations Panel</h1>
            <p className="page-subtitle">
              Advance parcel delivery stages and manage courier hub operational availability.
            </p>
          </div>
        </div>

        <div className="agent-grid">
          <section className="card">
            <h2 style={{ margin: '0 0 16px', fontSize: '1.15rem', color: 'var(--navy-deep)' }}>
              Update Parcel Status
            </h2>

            {statusFeedback.text && (
              <div
                className={`alert ${
                  statusFeedback.type === 'error' ? 'alert-error' : 'alert-success'
                }`}
              >
                {statusFeedback.text}
              </div>
            )}

            <form onSubmit={handleStatusUpdate} className="form-grid" noValidate>
              <div className="form-group">
                <label htmlFor="parcelIdInput" className="form-label">
                  Parcel Tracking ID (or ObjectId)
                </label>
                <input
                  id="parcelIdInput"
                  type="text"
                  className="form-control"
                  placeholder="e.g. SP1796720241937399"
                  value={parcelIdInput}
                  onChange={(e) => setParcelIdInput(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="nextStatus" className="form-label">
                  Next Delivery Stage
                </label>
                <select
                  id="nextStatus"
                  className="form-control"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                >
                  {STATUS_STEPS.map((step) => (
                    <option key={step} value={step}>
                      {step}
                    </option>
                  ))}
                </select>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Sequential flow: booked → in-transit → out-for-delivery → delivered
                </span>
              </div>

              <button type="submit" className="btn btn-primary" disabled={updatingStatus}>
                {updatingStatus ? 'Updating Status...' : 'Update Parcel Status'}
              </button>
            </form>
          </section>

          <section className="card">
            <h2 style={{ margin: '0 0 16px', fontSize: '1.15rem', color: 'var(--navy-deep)' }}>
              Hub Operational Status
            </h2>

            {hubFeedback.text && (
              <div
                className={`alert ${
                  hubFeedback.type === 'error' ? 'alert-error' : 'alert-success'
                }`}
              >
                {hubFeedback.text}
              </div>
            )}

            {hubsLoading ? (
              <div className="page-loading">Loading hubs...</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="hub-table">
                  <thead>
                    <tr>
                      <th>Hub Name</th>
                      <th>City</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hubs.map((hub) => (
                      <tr key={hub._id}>
                        <td style={{ fontWeight: 600 }}>{hub.name}</td>
                        <td>{hub.city}</td>
                        <td>
                          <span
                            className="status-badge"
                            style={{
                              backgroundColor: hub.isOperational
                                ? 'var(--success-bg)'
                                : 'var(--error-bg)',
                              color: hub.isOperational ? 'var(--success)' : 'var(--error)',
                            }}
                          >
                            {hub.isOperational ? 'Operational' : 'Offline'}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ height: '34px', padding: '0 12px', fontSize: '0.82rem' }}
                            onClick={() => handleToggleHub(hub)}
                          >
                            {hub.isOperational ? 'Set Offline' : 'Set Operational'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
