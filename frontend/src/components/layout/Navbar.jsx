import { useState, useEffect } from 'react';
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
  const [scrolled, setScrolled] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleLogout = () => {
    logout();
    toast.success('Sesión cerrada');
    navigate('/');
    setUserMenuOpen(false);
  };

  const getDashboardPath = () => {
    if (!user) return '/dashboard';
    const paths = { admin: '/admin', organizer: '/organizador', staff: '/staff', staff_event: '/staff', participant: '/dashboard' };
    return paths[user.role] || '/dashboard';
  };

  const isActive = (path) => location.pathname === path;

  const isStaffOnly = !!user && (user.role === 'staff' || user.role === 'staff_event');

  return (
    <>
      {/* Mobile Logo Banner - Solo visible en móvil */}
      {isMobile && (
        <Link 
          to="/" 
          style={{ 
            width: '100%', 
            background: 'var(--bg-base)', 
            padding: '16px', 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center',
            borderBottom: '1px solid var(--border)',
            position: 'fixed',
            top: 0,
            left: 0,
            zIndex: 100,
            textDecoration: 'none'
          }}
        >
          <img 
            src={logo} 
            alt="CarMeet MX" 
            style={{ 
              height: 'auto', 
              width: 'auto', 
              maxWidth: '200px',
              objectFit: 'contain' 
            }} 
          />
        </Link>
      )}

      <nav className="navbar" style={isMobile ? { marginTop: '66px' } : {}}>
        <div className="navbar-inner">
          {/* Logo - Solo en desktop */}
          {isStaffOnly ? (
            <div className="navbar-logo" style={{ display: 'flex', alignItems: 'center' }}>
              <img src={logo} alt="CarMeet MX" style={{ height: 75, width: 'auto' }} />
            </div>
          ) : !isMobile ? (
            <Link to="/" className="navbar-logo" style={{ display: 'flex', alignItems: 'center' }}>
              <img src={logo} alt="CarMeet MX" style={{ height: 75, width: 'auto' }} />
            </Link>
          ) : null}

          {/* Desktop Nav */}
          {!isStaffOnly && (
            <div className="navbar-nav" style={{ display: 'flex' }}>
              <Link to="/" className={`nav-link ${isActive('/') ? 'active' : ''}`}>Inicio</Link>
              <Link to="/carmeets" className="nav-link">Carmeets</Link>
            </div>
          )}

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
                      {(user?.role === 'staff' || user?.role === 'staff_event' || user?.role === 'organizer') && (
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
          </div>
        </div>
      </nav>

      {/* Mobile menu toggle - outside navbar */}
      <button 
        className={`mobile-menu-toggle ${scrolled ? 'scrolled' : ''}`} 
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {menuOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Mobile Menu */}
      {menuOpen && (
        <>
          <div className="mobile-menu-overlay" onClick={() => setMenuOpen(false)} />
          <div className="mobile-menu">
            <div className="mobile-menu-header">
              <button className="btn btn-ghost btn-icon" onClick={() => setMenuOpen(false)}>
                <X size={20} />
              </button>
            </div>
            {!isStaffOnly && (
              <>
                <Link to="/" className="mobile-menu-link" onClick={() => setMenuOpen(false)}>Inicio</Link>
                <Link to="/carmeets" className="mobile-menu-link" onClick={() => setMenuOpen(false)}>Carmeets</Link>
                <div className="mobile-menu-divider" />
              </>
            )}
            {isAuthenticated ? (
              <>
                <div className="mobile-menu-user">
                  <div className="avatar avatar-md">
                    {user?.avatar_url
                      ? <img src={user.avatar_url} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                      : user?.name?.[0]?.toUpperCase()
                    }
                  </div>
                  <div>
                    <div style={{ fontWeight: 700 }}>{user?.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{user?.email}</div>
                    <span className="badge badge-accent" style={{ marginTop: 4 }}>{user?.role}</span>
                  </div>
                </div>
                <Link to={getDashboardPath()} className="mobile-menu-link" onClick={() => setMenuOpen(false)}>
                  <LayoutDashboard size={18} /> Mi Dashboard
                </Link>
                {user?.role === 'admin' && (
                  <Link to="/admin" className="mobile-menu-link" onClick={() => setMenuOpen(false)}>
                    <Shield size={18} /> Admin
                  </Link>
                )}
                {(user?.role === 'staff' || user?.role === 'staff_event' || user?.role === 'organizer') && (
                  <Link to="/staff" className="mobile-menu-link" onClick={() => setMenuOpen(false)}>
                    <Wrench size={18} /> Escáner QR
                  </Link>
                )}
                <button className="mobile-menu-link" style={{ color: 'var(--danger)' }} onClick={() => { handleLogout(); setMenuOpen(false); }}>
                  <LogOut size={18} /> Cerrar sesión
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="mobile-menu-link" onClick={() => setMenuOpen(false)}>Iniciar sesión</Link>
                <Link to="/registro" className="mobile-menu-link" onClick={() => setMenuOpen(false)}>Registrarse</Link>
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}
