import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Car, Menu, X, LogOut, LayoutDashboard, Shield, Wrench, ChevronDown } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import logo from '../../assets/Carmeet.png';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.success('Sesión cerrada');
    navigate('/');
    setUserMenuOpen(false);
  };

  const getDashboardPath = () => {
    if (!user) return '/dashboard';
    const paths = { admin: '/admin', organizer: '/organizador', staff: '/staff', participant: '/dashboard' };
    return paths[user.role] || '/dashboard';
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        {/* Logo */}
        <Link to="/" className="navbar-logo" style={{ display: 'flex', alignItems: 'center' }}>
          <img src={logo} alt="CarMeet MX" style={{ height: 75, width: 'auto' }} />
        </Link>

        {/* Desktop Nav */}
        <div className="navbar-nav" style={{ display: 'flex' }}>
          <Link to="/" className={`nav-link ${isActive('/') ? 'active' : ''}`}>Eventos</Link>
          <Link to="/?tipo=carmeet" className="nav-link">Carmeets</Link>
          <Link to="/?tipo=exposicion" className="nav-link">Exposiciones</Link>
        </div>

        {/* Actions */}
        <div className="navbar-actions">
          {isAuthenticated ? (
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="btn btn-secondary btn-sm"
                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <div className="avatar avatar-sm" style={{ width: 28, height: 28, fontSize: 12 }}>
                  {user?.avatar_url
                    ? <img src={user.avatar_url} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                    : user?.name?.[0]?.toUpperCase()
                  }
                </div>
                <span style={{ maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user?.name?.split(' ')[0]}
                </span>
                <ChevronDown size={14} />
              </button>

              {userMenuOpen && (
                <>
                  <div style={{ position: 'fixed', inset: 0, zIndex: 49 }} onClick={() => setUserMenuOpen(false)} />
                  <div style={{
                    position: 'absolute', right: 0, top: 'calc(100% + 8px)',
                    background: 'var(--bg-surface)', border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-lg)', padding: '8px', minWidth: 200,
                    boxShadow: 'var(--shadow-lg)', zIndex: 50, animation: 'slideUp 0.2s ease'
                  }}>
                    <div style={{ padding: '8px 12px 12px', borderBottom: '1px solid var(--border)', marginBottom: 8 }}>
                      <div style={{ fontSize: 14, fontWeight: 700 }}>{user?.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{user?.email}</div>
                      <span className="badge badge-accent" style={{ marginTop: 6 }}>{user?.role}</span>
                    </div>
                    <Link to={getDashboardPath()} className="sidebar-link" onClick={() => setUserMenuOpen(false)}>
                      <LayoutDashboard size={16} /> Mi Dashboard
                    </Link>
                    {user?.role === 'admin' && (
                      <Link to="/admin" className="sidebar-link" onClick={() => setUserMenuOpen(false)}>
                        <Shield size={16} /> Admin
                      </Link>
                    )}
                    {(user?.role === 'staff' || user?.role === 'organizer') && (
                      <Link to="/staff" className="sidebar-link" onClick={() => setUserMenuOpen(false)}>
                        <Wrench size={16} /> Escáner QR
                      </Link>
                    )}
                    <button className="sidebar-link btn-ghost w-full" style={{ color: 'var(--danger)' }} onClick={handleLogout}>
                      <LogOut size={16} /> Cerrar sesión
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-nav">Iniciar sesión</Link>
              <Link to="/registro" className="btn btn-primary btn-nav">Registrarse</Link>
            </>
          )}

          {/* Mobile menu toggle */}
          <button className="btn btn-ghost btn-icon" style={{ display: 'none' }} onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </nav>
  );
}
