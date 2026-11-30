import { NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <span className="brand"><span className="brand-dot" aria-hidden="true" />Sweety</span>
        <nav className="nav-links" aria-label="Main">
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/readings">Readings</NavLink>
          <NavLink to="/reports">Reports</NavLink>
        </nav>
        <div className="nav-user">
          <span className="muted nav-name">{user.name}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={logout}>Logout</button>
        </div>
      </div>
    </header>
  );
}