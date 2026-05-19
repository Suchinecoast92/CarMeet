import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, MapPin, CalendarDays, Car, Zap, ChevronRight } from 'lucide-react';
import { api } from '../services/api';
import EventCard from '../components/events/EventCard';
import { Link } from 'react-router-dom';
import bgVideo from '../assets/background.webm';

const TYPES = [
  { key: '', label: 'Todos' },
  { key: 'carmeet', label: 'Car Meet' },
  { key: 'exposicion', label: 'Exposición' },
  { key: 'drift', label: 'Drift' },
  { key: 'rally', label: 'Rally' },
  { key: 'track', label: 'Track Day' },
];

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
  const [searchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [type, setType] = useState(searchParams.get('tipo') || '');

  useEffect(() => {
    setType(searchParams.get('tipo') || '');
  }, [searchParams]);

  useEffect(() => {
    loadEvents();
  }, [search, type]);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const params = { upcoming: 1 };
      if (search) params.search = search;
      if (type) params.type = type;
      const data = await api.events.list(params);
      setEvents(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  const upcomingThisWeek = events.slice(0, 6);

  return (
    <div style={{ minHeight: '100vh' }}>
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

          {/* Search */}
          <form onSubmit={handleSearch} style={{ marginBottom: 24 }}>
            <div className="search-bar" style={{ maxWidth: 560 }}>
              <Search size={18} color="var(--text-muted)" />
              <input
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                placeholder="Buscar por nombre, ciudad o estado..."
              />
              <button type="submit" className="btn btn-primary btn-sm">Buscar</button>
            </div>
          </form>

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
          {/* Section Header */}
          <div className="section-header">
            <h2 className="section-title">
              Carmeets <span>esta semana</span>
            </h2>
          </div>

          {/* Filter Chips */}
          <div className="filter-bar">
            <SlidersHorizontal size={16} color="var(--text-muted)" />
            {TYPES.map(t => (
              <button
                key={t.key}
                className={`filter-chip ${type === t.key ? 'active' : ''}`}
                onClick={() => setType(t.key)}
              >
                {t.label}
              </button>
            ))}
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
              <h3>No hay eventos disponibles</h3>
              <p>Prueba con otros filtros o vuelve pronto para ver nuevos carmeets.</p>
              {search && (
                <button className="btn btn-secondary" onClick={() => { setSearch(''); setSearchInput(''); }}>
                  Limpiar búsqueda
                </button>
              )}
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
          <Link to="/registro" className="btn btn-primary btn-lg">
            Crear mi evento <ChevronRight size={18} />
          </Link>
        </div>
      </section>
    </div>
  );
}
