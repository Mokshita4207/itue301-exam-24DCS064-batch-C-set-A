import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={role === 'agent' ? '/agent' : '/my-parcels'} className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
              <path d="m3.3 7 8.7 5 8.7-5" />
              <path d="M12 22V12" />
            </svg>
          </span>
          <span>SwiftParcel</span>
        </Link>

        <button
          type="button"
          className="menu-toggle"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Toggle navigation"
        >
          Menu
        </button>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          {role === 'customer' && (
            <>
              <Link to="/book" className={isActive('/book')} onClick={() => setMenuOpen(false)}>
                Book Parcel
              </Link>
              <Link
                to="/my-parcels"
                className={isActive('/my-parcels')}
                onClick={() => setMenuOpen(false)}
              >
                My Parcels
              </Link>
            </>
          )}
          {role === 'agent' && (
            <Link to="/agent" className={isActive('/agent')} onClick={() => setMenuOpen(false)}>
              Agent Panel
            </Link>
          )}
        </nav>

        <div className={`nav-user ${menuOpen ? 'open' : ''}`}>
          {customer && (
            <span className="user-pill">
              <span>{customer.name}</span>
              <span className="role-tag">{role}</span>
            </span>
          )}
          <button type="button" className="btn-logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
