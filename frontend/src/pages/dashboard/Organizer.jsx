import { useState, useEffect, useCallback } from 'react';
import { Plus, Calendar, Users, BarChart3, CheckCircle2, X, MapPin } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import toast from 'react-hot-toast';

const EVENT_TYPES = ['carmeet','exposicion','drift','rally','track'];

function CreateEventModal({ onClose, onSuccess }) {
  const [form, setForm] = useState({
    name:'', description:'', event_date:'', event_time:'',
    address:'', type:'carmeet', max_capacity:100, is_public:1, rules:''
  });
  const [loading, setLoading] = useState(false);
  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.event_date || !form.event_time || !form.address) {
      toast.error('Completa los campos obligatorios'); return;
    }
    setLoading(true);
    try {
      await api.events.create(form);
      toast.success('¡Evento creado!');
      onSuccess();
    } catch (err) { toast.error(err.message || 'Error'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth:600 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Crear nuevo evento</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18}/></button>
        </div>
        <div className="modal-body">
          <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <div className="input-group">
              <label className="label">Nombre del evento *</label>
              <input className="input" placeholder="CDMX Car Meet Vol. 1" value={form.name} onChange={e=>set('name',e.target.value)} />
            </div>
            <div className="input-group">
              <label className="label">Descripción</label>
              <textarea className="input" rows={3} placeholder="Descripción del evento..." value={form.description} onChange={e=>set('description',e.target.value)} />
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
              <div className="input-group">
                <label className="label">Fecha *</label>
                <input type="date" className="input" value={form.event_date} onChange={e=>set('event_date',e.target.value)} />
              </div>
              <div className="input-group">
                <label className="label">Hora *</label>
                <input type="time" className="input" value={form.event_time} onChange={e=>set('event_time',e.target.value)} />
              </div>
            </div>
            <div className="input-group">
              <label className="label">Dirección *</label>
              <input className="input" placeholder="Foro Sol, Ciudad de México" value={form.address} onChange={e=>set('address',e.target.value)} />
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
              <div className="input-group">
                <label className="label">Tipo</label>
                <select className="input" value={form.type} onChange={e=>set('type',e.target.value)}>
                  {EVENT_TYPES.map(t=><option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label className="label">Cupo máximo</label>
                <input type="number" className="input" min={1} max={5000} value={form.max_capacity} onChange={e=>set('max_capacity',+e.target.value)} />
              </div>
            </div>
            <div className="input-group">
              <label className="label">Reglas</label>
              <textarea className="input" rows={2} placeholder="No burnouts, respeto mutuo..." value={form.rules} onChange={e=>set('rules',e.target.value)} />
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <input type="checkbox" id="is_public" checked={!!form.is_public} style={{ width:18,height:18,accentColor:'var(--accent)' }}
                onChange={e=>set('is_public', e.target.checked?1:0)} />
              <label htmlFor="is_public" style={{ fontSize:14, cursor:'pointer' }}>Evento público</label>
            </div>
            <div className="modal-footer" style={{ padding:0 }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Creando...' : <><Plus size={16}/> Crear evento</>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function EventStats({ eventId }) {
  const [stats, setStats] = useState(null);

  const load = useCallback(() => {
    api.checkins.stats(eventId).then(setStats).catch(()=>{});
  }, [eventId]);

  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);

  if (!stats) return <div className="skeleton" style={{ height:200, borderRadius:12 }} />;

  const pct = Math.round(((stats.total_checked_in||0) / Math.max(stats.total_registered,1)) * 100);

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
      <div className="stats-grid">
        {[
          { label:'Registrados', value: stats.total_registered||0, color:'var(--info)' },
          { label:'Check-ins',   value: stats.total_checked_in||0, color:'var(--success)' },
          { label:'Pendientes',  value: stats.total_pending||0,    color:'var(--warning)' },
          { label:'Capacidad',   value: stats.max_capacity||0,      color:'var(--text-muted)' },
        ].map((s,i) => (
          <div key={i} className="stat-card">
            <div className="stat-value" style={{ color:s.color }}>{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding:20 }}>
        <div style={{ display:'flex', justifyContent:'space-between', marginBottom:10 }}>
          <span style={{ fontSize:14, fontWeight:600 }}>Asistencia</span>
          <span style={{ fontSize:14, color:'var(--accent)', fontWeight:700 }}>{pct}%</span>
        </div>
        <div style={{ height:8, background:'var(--bg-overlay)', borderRadius:99 }}>
          <div style={{ height:'100%', width:`${pct}%`, background:'var(--gradient-accent)', borderRadius:99, transition:'width 0.8s ease' }} />
        </div>
      </div>

      {stats.by_category?.length > 0 && (
        <div className="card" style={{ padding:20 }}>
          <h4 style={{ fontSize:14, fontWeight:700, marginBottom:14 }}>Por categoría</h4>
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {stats.by_category.map(c => (
              <div key={c.category} style={{ display:'flex', alignItems:'center', gap:10 }}>
                <span style={{ fontSize:13, flex:1, color:'var(--text-secondary)' }}>{c.category}</span>
                <div style={{ width:100, height:6, background:'var(--bg-overlay)', borderRadius:99 }}>
                  <div style={{ height:'100%', width:`${(c.total/Math.max(stats.total_registered,1))*100}%`, background:'var(--accent)', borderRadius:99 }} />
                </div>
                <span style={{ fontSize:13, fontWeight:700, minWidth:24, textAlign:'right' }}>{c.total}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {stats.recent_checkins?.length > 0 && (
        <div className="card" style={{ padding:20 }}>
          <h4 style={{ fontSize:14, fontWeight:700, marginBottom:14 }}>Últimos check-ins</h4>
          {stats.recent_checkins.map((c,i) => (
            <div key={i} style={{ display:'flex', alignItems:'center', gap:12, padding:'9px 0', borderBottom:'1px solid var(--border)' }}>
              <CheckCircle2 size={15} color="var(--success)" style={{ flexShrink:0 }} />
              <div style={{ flex:1 }}>
                <span style={{ fontSize:13, fontWeight:600 }}>{c.user_name}</span>
                <span style={{ fontSize:12, color:'var(--text-muted)', marginLeft:8 }}>{c.make} {c.model} · {c.category}</span>
              </div>
              <span style={{ fontSize:11, color:'var(--text-muted)' }}>
                {new Date(c.checkin_time).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function OrganizerDashboard() {
  const { user } = useAuthStore();
  const [tab, setTab] = useState('events');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const loadEvents = () => {
    setLoading(true);
    api.events.list().then(d => { setEvents(d); setLoading(false); }).catch(()=>setLoading(false));
  };

  useEffect(() => { loadEvents(); }, []);

  const selectEvent = (ev) => { setSelectedEvent(ev); setTab('stats'); };

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div style={{ padding:'0 12px 16px', borderBottom:'1px solid var(--border)', marginBottom:8 }}>
          <div className="avatar avatar-md" style={{ marginBottom:10 }}>{user?.name?.[0]?.toUpperCase()}</div>
          <div style={{ fontWeight:700, fontSize:15 }}>{user?.name}</div>
          <span className="badge badge-warning" style={{ marginTop:8 }}>Organizador</span>
        </div>
        <span className="sidebar-label">Panel</span>
        {[
          { key:'events', label:'Mis eventos',  icon:<Calendar size={16}/> },
          { key:'stats',  label:'Estadísticas', icon:<BarChart3 size={16}/> },
        ].map(t => (
          <button key={t.key} className={`sidebar-link ${tab===t.key?'active':''}`} onClick={()=>setTab(t.key)}>
            {t.icon} {t.label}
          </button>
        ))}
      </aside>

      <main className="dashboard-content">
        {tab === 'events' && (
          <div>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:28 }}>
              <div>
                <h1 className="page-title">Mis eventos</h1>
                <p className="page-subtitle">Gestiona tus carmeets</p>
              </div>
              <button className="btn btn-primary" onClick={()=>setShowCreate(true)}><Plus size={16}/> Nuevo evento</button>
            </div>

            {loading ? (
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {[1,2,3].map(i=><div key={i} className="skeleton" style={{ height:90, borderRadius:12 }}/>)}
              </div>
            ) : events.length === 0 ? (
              <div className="empty-state">
                <Calendar size={56}/>
                <h3>Sin eventos aún</h3>
                <p>Crea tu primer carmeet.</p>
                <button className="btn btn-primary" onClick={()=>setShowCreate(true)}><Plus size={16}/> Crear evento</button>
              </div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {events.map(ev => (
                  <div key={ev.id} style={{
                    display:'flex', alignItems:'center', gap:16, cursor:'pointer',
                    background:'var(--bg-surface)', border:`1px solid ${selectedEvent?.id===ev.id?'var(--accent)':'var(--border)'}`,
                    borderRadius:'var(--radius-lg)', padding:'16px 20px', transition:'var(--transition)'
                  }} onClick={()=>selectEvent(ev)}>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontWeight:700, fontSize:15 }}>{ev.name}</div>
                      <div style={{ display:'flex', gap:14, marginTop:6, fontSize:13, color:'var(--text-secondary)', flexWrap:'wrap' }}>
                        <span style={{ display:'flex', alignItems:'center', gap:4 }}><Calendar size={12}/>{new Date(ev.event_date).toLocaleDateString('es-MX')}</span>
                        <span style={{ display:'flex', alignItems:'center', gap:4 }}><MapPin size={12}/>{ev.address.slice(0,35)}...</span>
                        <span style={{ display:'flex', alignItems:'center', gap:4 }}><Users size={12}/>{ev.participant_count||0}/{ev.max_capacity}</span>
                      </div>
                    </div>
                    <span className={`badge ${ev.status==='published'?'badge-success':ev.status==='cancelled'?'badge-danger':'badge-default'}`}>{ev.status}</span>
                    <button className="btn btn-secondary btn-sm" onClick={e=>{e.stopPropagation();selectEvent(ev);}}>
                      <BarChart3 size={14}/> Stats
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'stats' && (
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:28 }}>
              <button className="btn btn-ghost btn-sm" onClick={()=>setTab('events')}>← Mis eventos</button>
              <div>
                <h1 className="page-title">{selectedEvent?.name || 'Estadísticas'}</h1>
                {selectedEvent && <p className="page-subtitle">{new Date(selectedEvent.event_date).toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long'})}</p>}
              </div>
            </div>
            {!selectedEvent ? (
              <div className="empty-state">
                <BarChart3 size={56}/>
                <h3>Selecciona un evento</h3>
                <button className="btn btn-secondary" onClick={()=>setTab('events')}>Ver mis eventos</button>
              </div>
            ) : <EventStats eventId={selectedEvent.id} />}
          </div>
        )}
      </main>

      {showCreate && <CreateEventModal onClose={()=>setShowCreate(false)} onSuccess={()=>{setShowCreate(false);loadEvents();}} />}
    </div>
  );
}
