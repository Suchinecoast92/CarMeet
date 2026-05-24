import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, SlidersHorizontal, MapPin, CalendarDays, Car, Zap } from 'lucide-react';
import { api } from '../services/api';
import EventCard from '../components/events/EventCard';

const TYPES = [
  { key: '', label: 'Todos' },
  { key: 'carmeet', label: 'Car Meet' },
  { key: 'exposicion', label: 'Exposición' },
  { key: 'drift', label: 'Drift' },
  { key: 'rally', label: 'Rally' },
  { key: 'track', label: 'Track Day' },
];

const DATE_FILTERS = [
  { key: '', label: 'Cualquier fecha' },
  { key: 'today', label: 'Hoy' },
  { key: 'weekend', label: 'Este fin' },
  { key: 'week', label: 'Esta semana' },
  { key: 'month', label: 'Próximo mes' },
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

export default function Carmeets() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [type, setType] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [estados, setEstados] = useState([]);
  const [municipios, setMunicipios] = useState([]);
  const [loadingEstados, setLoadingEstados] = useState(false);
  const [loadingMunicipios, setLoadingMunicipios] = useState(false);
  const [shouldFilter, setShouldFilter] = useState(false);
  const observerRef = useRef(null);

  // Cargar estados al montar
  useEffect(() => {
    setLoadingEstados(true);
    api.municipios.estados()
      .then(setEstados)
      .catch(() => {})
      .finally(() => setLoadingEstados(false));
  }, []);

  // Cargar municipios cuando cambia el estado
  useEffect(() => {
    if (state) {
      setLoadingMunicipios(true);
      api.municipios.porEstado(state)
        .then(setMunicipios)
        .catch(() => {})
        .finally(() => setLoadingMunicipios(false));
    } else {
      setMunicipios([]);
    }
  }, [state]);

  // Cache local para búsquedas frecuentes
  const getCacheKey = () => `carmeets_${search}_${type}_${dateFilter}_${state}_${city}`;
  
  const loadFromCache = () => {
    const cached = localStorage.getItem(getCacheKey());
    if (cached) {
      const { data, timestamp } = JSON.parse(cached);
      // Cache válido por 5 minutos
      if (Date.now() - timestamp < 300000) {
        setEvents(data);
        setLoading(false);
        return true;
      }
    }
    return false;
  };

  const saveToCache = (data) => {
    localStorage.setItem(getCacheKey(), JSON.stringify({
      data,
      timestamp: Date.now()
    }));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
    setHasMore(true);
    setShouldFilter(true);
  };

  // Infinite scroll observer
  const lastEventRef = useCallback(node => {
    if (loading) return;
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        setPage(p => p + 1);
      }
    });
    if (node) observerRef.current.observe(node);
  }, [loading, hasMore]);

  useEffect(() => {
    loadEvents();
  }, [page]);

  const loadEvents = async () => {
    // Reset en primera página
    if (page === 1) {
      setEvents([]);
      // Solo usar cache si no hay filtros activos
      if (!shouldFilter && !search && !type && !dateFilter && loadFromCache()) {
        return;
      }
    }

    if (page === 1) setLoading(true);
    else setLoadingMore(true);

    try {
      const params = {};
      if (search) params.search = search;
      if (type) params.type = type;
      if (state) params.state = state;
      if (city) params.city = city;
      params.limit = 20;
      params.offset = (page - 1) * 20;
      
      // Filtros de fecha
      if (dateFilter === 'today') {
        params.date_from = new Date().toISOString().split('T')[0];
        params.date_to = new Date().toISOString().split('T')[0];
      } else if (dateFilter === 'weekend') {
        const today = new Date();
        const friday = new Date(today);
        friday.setDate(today.getDate() + (5 - today.getDay() + 7) % 7);
        const sunday = new Date(friday);
        sunday.setDate(friday.getDate() + 2);
        params.date_from = friday.toISOString().split('T')[0];
        params.date_to = sunday.toISOString().split('T')[0];
      } else if (dateFilter === 'week') {
        const today = new Date();
        const nextWeek = new Date(today);
        nextWeek.setDate(today.getDate() + 7);
        params.date_from = today.toISOString().split('T')[0];
        params.date_to = nextWeek.toISOString().split('T')[0];
      } else if (dateFilter === 'month') {
        const today = new Date();
        const nextMonth = new Date(today);
        nextMonth.setMonth(today.getMonth() + 1);
        params.date_from = today.toISOString().split('T')[0];
        params.date_to = nextMonth.toISOString().split('T')[0];
      }

      const data = await api.events.list(params);
      
      if (page === 1) {
        setEvents(data);
        // Guardar en cache si no hay búsqueda específica
        if (!search && !type && !dateFilter) {
          saveToCache(data);
        }
      } else {
        setEvents(prev => [...prev, ...data]);
      }
      
      setHasMore(data.length === 20);
    } catch (e) {
      console.error(e);
    } finally {
      if (page === 1) setLoading(false);
      else setLoadingMore(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', paddingTop: window.innerWidth < 768 ? 66 : 0 }}>
      <div className="container">
        {/* Page Header */}
        <div style={{ marginBottom: 40, textAlign: 'center' }}>
          <span className="badge badge-accent" style={{ marginBottom: 16, display: 'inline-block' }}>
            <Zap size={10} /> Explora todos los eventos
          </span>
          <h1 style={{ fontSize: 48, fontWeight: 800, marginBottom: 12, lineHeight: 1.2 }}>
            Carmeets en México
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 18, maxWidth: 600, margin: '0 auto' }}>
            Descubre eventos automotrices de todo el país. Desde carmeets hasta track days.
          </p>
        </div>

        {/* Search Bar */}
        <div style={{ marginBottom: 32 }}>
          <div className="search-bar" style={{ maxWidth: 640, margin: '0 auto' }}>
            <Search size={18} color="var(--text-muted)" />
            <input
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              placeholder="Buscar por nombre, ciudad o estado..."
            />
          </div>
        </div>

        {/* Filter Chips */}
        <div className="filter-bar" style={{ justifyContent: 'center', marginBottom: 24 }}>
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

        {/* Date Filters */}
        <div className="filter-bar" style={{ justifyContent: 'center', marginBottom: 24 }}>
          <CalendarDays size={16} color="var(--text-muted)" />
          {DATE_FILTERS.map(d => (
            <button
              key={d.key}
              className={`filter-chip ${dateFilter === d.key ? 'active' : ''}`}
              onClick={() => setDateFilter(d.key)}
            >
              {d.label}
            </button>
          ))}
        </div>

        {/* Location Filters */}
        <div className="filter-bar" style={{ justifyContent: 'center', marginBottom: 32 }}>
          <MapPin size={16} color="var(--text-muted)" />
          <select
            className="input"
            style={{ padding: '6px 12px', fontSize: 13, minWidth: 150 }}
            value={state}
            onChange={e => { setState(e.target.value); setCity(''); }}
            disabled={loadingEstados}
          >
            <option value="">Todos los estados</option>
            {estados.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          {state && (
            <select
              className="input"
              style={{ padding: '6px 12px', fontSize: 13, minWidth: 150 }}
              value={city}
              onChange={e => setCity(e.target.value)}
              disabled={loadingMunicipios}
            >
              <option value="">Todos los municipios</option>
              {municipios.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          )}
        </div>

        {/* Large Search Button */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <button
            type="button"
            onClick={handleSearch}
            className="btn btn-primary"
            style={{ 
              padding: '14px 48px', 
              fontSize: 16, 
              fontWeight: 600,
              minWidth: 200
            }}
          >
            <Search size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />
            Buscar Eventos
          </button>
        </div>

        {/* Stats */}
        <div style={{ display: 'flex', gap: 32, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 40 }}>
          {[
            { icon: <CalendarDays size={16} />, label: `${events.length} eventos` },
            { icon: <MapPin size={16} />, label: 'Todo México' },
            { icon: <Car size={16} />, label: 'Todos los estilos' },
          ].map((s, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)', fontSize: 14 }}>
              <span style={{ color: 'var(--accent)' }}>{s.icon}</span>
              {s.label}
            </div>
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
            {(search || type || dateFilter) && (
              <button className="btn btn-secondary" onClick={() => { setSearch(''); setType(''); setDateFilter(''); }}>
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="events-grid">
              {events.map((event, index) => (
                <div 
                  key={event.id} 
                  ref={index === events.length - 1 ? lastEventRef : null}
                >
                  <EventCard event={event} />
                </div>
              ))}
            </div>
            {loadingMore && (
              <div className="events-grid" style={{ marginTop: 24 }}>
                {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
              </div>
            )}
            {!hasMore && events.length > 0 && (
              <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-secondary)' }}>
                No hay más eventos
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
