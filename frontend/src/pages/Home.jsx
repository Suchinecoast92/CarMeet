import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, CalendarDays, Car, Zap, ChevronRight, Wrench } from 'lucide-react';
import { api } from '../services/api';
import EventCard from '../components/events/EventCard';
import { Link } from 'react-router-dom';
import bgVideo from '../assets/background.webm';

function SkeletonCard() {
  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div className="skeleton" style={{ aspectRatio: '16/9' }} />
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="skeleton skeleton-text" style={{ width: '70%' }} />
        <div className="skeleton skeleton-text" style={{ width: '50%' }} />
        <div className="skeleton skeleton-text" style={{ width: '40%' }} />
      </div>
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userState, setUserState] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    loadUserProfile();
  }, []);

  useEffect(() => {
    loadEvents();
  }, [userState]);

  const loadUserProfile = async () => {
    try {
      const token = localStorage.getItem('carmeet_token');
      if (token) {
        const user = await api.auth.me();
        setUserState(user.state);
        setIsAuthenticated(true);
      }
    } catch (e) {
      console.log('No autenticado o error al cargar perfil');
    }
  };

  const loadEvents = async () => {
    setLoading(true);
    try {
      // Fetch upcoming events filtered by user's state
      const params = { upcoming: 1, limit: 6 };
      if (userState) {
        params.state = userState;
      }
      const data = await api.events.list(params);
      setEvents(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', paddingTop: window.innerWidth < 768 ? 66 : 0 }}>
      {/* Hero */}
      <section className="hero">
        <video 
          className="hero-video" 
          autoPlay 
          loop 
          muted 
          playsInline 
          src={bgVideo} 
        />
        <div className="hero-overlay"></div>
        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <span className="badge badge-accent"><Zap size={10} /> La plataforma automotriz de México</span>
          </div>
          <h1 className="hero-title">
            Conecta con experiencias<br /> y personas que comparten tu misma afición.
          </h1>
          <p className="hero-subtitle">
            Eventos, autos y comunidad. Conecta con la cultura automotriz de México.
          </p>

          {/* Stats */}
          <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap' }}>
            {[
              { icon: <CalendarDays size={16} />, label: `${events.length} eventos próximos` },
              { icon: <MapPin size={16} />, label: 'Todo México' },
              { icon: <Car size={16} />, label: 'Todos los estilos' },
            ].map((s, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)', fontSize: 14 }}>
                <span style={{ color: 'var(--accent)' }}>{s.icon}</span>
                {s.label}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Events Section */}
      <section className="section">
        <div className="container">
          {/* Location Warning Banner */}
          {isAuthenticated && !userState && (
            <div style={{
              background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.1) 0%, rgba(234, 179, 8, 0.05) 100%)',
              border: '1px solid rgba(234, 179, 8, 0.3)',
              borderRadius: 12,
              padding: '16px 20px',
              marginBottom: 32,
              display: 'flex',
              alignItems: 'center',
              gap: 12
            }}>
              <MapPin size={20} style={{ color: '#eab308', flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  <strong style={{ color: '#eab308' }}>Define tu ubicación</strong> en tu perfil para mostrarte eventos cercanos a ti.
                </p>
              </div>
            </div>
          )}

          {/* Section Header */}
          <div className="section-header">
            <h2 className="section-title">
              Próximos eventos <span>cerca de ti</span>
            </h2>
            <Link to="/carmeets" className="btn btn-secondary btn-sm">
              Ver todos los eventos <ChevronRight size={16} />
            </Link>
          </div>

          {/* Events Grid */}
          {loading ? (
            <div className="events-grid">
              {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : events.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <Car size={64} />
              </div>
              <h3>No hay eventos próximos</h3>
              <p>Vuelve pronto para ver nuevos carmeets cerca de ti.</p>
            </div>
          ) : (
            <div className="events-grid">
              {events.map(event => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section style={{ padding: '64px 0', background: 'var(--bg-surface)', borderTop: '1px solid var(--border)' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: 32, fontWeight: 800, marginBottom: 12 }}>
            ¿Eres organizador?
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 16, maxWidth: 480, margin: '0 auto 32px' }}>
            Crea y gestiona tus carmeets de forma profesional. Control de acceso por QR, estadísticas en vivo y más.
          </p>
          <div style={{ display:'flex', gap:12, justifyContent:'center', flexWrap:'wrap' }}>
            <button 
              onClick={() => navigate('/registro?role=organizer')}
              className="btn btn-primary btn-lg"
            >
              Crear mi evento <ChevronRight size={18} />
            </button>
            <Link to="/staff" className="btn btn-secondary btn-lg">
              Staff <Wrench size={18} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
