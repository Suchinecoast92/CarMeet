import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Car, CalendarCheck, User, Plus, QrCode, ChevronRight, Edit2, Trash2, X, Check, Menu } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';

const VEHICLE_CATEGORIES = ['JDM','Euro','Muscle','Drift','Stance','Offroad','Audio','Clásicos','Otro'];
const VEHICLE_MAKES = [
  'Abarth', 'AC Cars', 'Acura', 'Aion', 'Aiways', 'Alfa Romeo', 'Alpine', 'Ariel', 'Aston Martin', 'Audi', 
  'Austin', 'BAC', 'Baojun', 'Bentley', 'Bestune', 'BMW', 'Borgward', 'Brabus', 'Brilliance', 'Bugatti', 
  'Buick', 'BYD', 'Cadillac', 'Caterham', 'Changan', 'Changhe', 'Chery', 'Chevrolet', 'Chrysler', 'Citroën', 
  'Cupra', 'Dacia', 'Daewoo', 'Daihatsu', 'Datsun', 'DeLorean', 'Dodge', 'Dongfeng', 'DS Automobiles', 'Eagle', 
  'Exeed', 'FAW', 'Ferrari', 'Fiat', 'Fisker', 'Ford', 'Foton', 'Freightliner', 'GAC', 'GAZ', 
  'Geely', 'Genesis', 'GMC', 'Great Wall', 'Haval', 'Holden', 'Honda', 'Hongqi', 'Hummer', 'Hyundai', 
  'Ineos', 'Infiniti', 'Isuzu', 'JAC', 'Jaguar', 'Jeep', 'Jetour', 'Jetta', 'Karma', 'Kia', 
  'Koenigsegg', 'Lada', 'Lamborghini', 'Lancia', 'Land Rover', 'Leapmotor', 'Lexus', 'Lifan', 'Lincoln', 'Lotus', 
  'Lucid', 'Luxgen', 'Lynk & Co', 'Mahindra', 'Maserati', 'Maybach', 'Mazda', 'McLaren', 'Mercedes-Benz', 'Mercury', 
  'MG', 'Mini', 'Mitsubishi', 'Morgan', 'NIO', 'Nissan', 'Oldsmobile', 'Opel', 'Pagani', 'Perodua', 
  'Peugeot', 'Plymouth', 'Polestar', 'Pontiac', 'Porsche', 'Proton', 'RAM', 'Renault', 'Rimac', 'Rivian', 
  'Rolls-Royce', 'Rover', 'Saab', 'Saleen', 'Saturn', 'Scion', 'SEAT', 'Seres', 'Shelby', 'Skoda', 
  'Smart', 'Spyker', 'SsangYong', 'Subaru', 'Suzuki', 'Tata', 'Tesla', 'Toyota', 'TVR', 'VinFast', 
  'Volkswagen', 'Volvo', 'Wuling', 'XPeng', 'Yugo', 'Zastava', 'ZEEKR', 'Zenvo', 'Zotye', 'Otro'
];

function CarFormModal({ initialData, onClose, onSuccess }) {
  const [form, setForm] = useState(initialData || { make:'', model:'', year: new Date().getFullYear(), category:'JDM', image_url:'', modifications:'', description:'' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.make)  e.make  = 'Marca requerida';
    if (!form.model) e.model = 'Modelo requerido';
    if (!form.year)  e.year  = 'Año requerido';
    setErrors(e); return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); if (!validate()) return;
    setLoading(true);
    try {
      if (initialData) {
        await api.cars.update(initialData.id, form);
        toast.success('Vehículo actualizado');
      } else {
        await api.cars.create(form);
        toast.success('Vehículo registrado');
      }
      onSuccess();
    } catch (err) { toast.error(err.message || 'Error al registrar'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{initialData ? 'Editar vehículo' : 'Agregar vehículo'}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="input-group">
                <label className="label">Marca *</label>
                <select className={`input ${errors.make ? 'input-error' : ''}`} value={form.make} onChange={e => setForm(f=>({...f,make:e.target.value}))}>
                  <option value="" disabled>Selecciona marca</option>
                  {VEHICLE_MAKES.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                {errors.make && <span className="error-msg">{errors.make}</span>}
              </div>
              <div className="input-group">
                <label className="label">Modelo *</label>
                <input className={`input ${errors.model ? 'input-error' : ''}`} placeholder="Silvia, Civic..." value={form.model} onChange={e => setForm(f=>({...f,model:e.target.value}))} />
                {errors.model && <span className="error-msg">{errors.model}</span>}
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="input-group">
                <label className="label">Año *</label>
                <input type="number" className={`input ${errors.year ? 'input-error' : ''}`} min="1950" max="2030" value={form.year} onChange={e => setForm(f=>({...f,year:e.target.value}))} />
                {errors.year && <span className="error-msg">{errors.year}</span>}
              </div>
              <div className="input-group">
                <label className="label">Categoría *</label>
                <select className="input" value={form.category} onChange={e => setForm(f=>({...f,category:e.target.value}))}>
                  {VEHICLE_CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="input-group">
              <label className="label">Foto principal</label>
              <input type="file" accept="image/*" className="input" style={{ padding: '9px 16px' }} onChange={e => {
                const file = e.target.files[0];
                if (file) {
                  if (file.size > 5 * 1024 * 1024) {
                    import('react-hot-toast').then(t => t.default.error('La imagen debe ser menor a 5MB'));
                    e.target.value = '';
                    return;
                  }
                  const reader = new FileReader();
                  reader.onloadend = () => setForm(f=>({...f,image_url:reader.result}));
                  reader.readAsDataURL(file);
                }
              }} />
            </div>
            <div className="input-group">
              <label className="label">Datos adicionales</label>
              <textarea className="input" rows={3} placeholder="Motor, suspensión, estética..." value={form.modifications} onChange={e => setForm(f=>({...f,modifications:e.target.value}))} />
            </div>
            <div className="modal-footer" style={{ padding: 0, marginTop: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Guardando...' : <><Plus size={16} /> {initialData ? 'Guardar cambios' : 'Agregar vehículo'}</>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function ParticipantDashboard() {
  const navigate = useNavigate();
  const { user, refreshUser, logout } = useAuthStore();
  const [tab, setTab] = useState('events');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cars, setCars] = useState([]);
  const [myEvents, setMyEvents] = useState([]);
  const [loadingCars, setLoadingCars] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [cancellingEventId, setCancellingEventId] = useState(null);
  const [editingCar, setEditingCar] = useState(null);
  const [selectedQR, setSelectedQR] = useState(null);
  const [selectedCar, setSelectedCar] = useState(null);
  const [cancelInfo, setCancelInfo] = useState(null);
  
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ name:'', avatar_url:'', instagram:'', tiktok:'', facebook:'', club:'', bio:'', state:'', city:'' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  
  const [estados, setEstados] = useState([]);
  const [municipios, setMunicipios] = useState([]);
  const [loadingEstados, setLoadingEstados] = useState(false);
  const [loadingMunicipios, setLoadingMunicipios] = useState(false);

  const loadCars   = () => { setLoadingCars(true);   api.cars.list().then(d=>{setCars(d);setLoadingCars(false);}).catch(()=>setLoadingCars(false)); };
  const loadEvents = () => { setLoadingEvents(true); api.participants.myEvents().then(d=>{setMyEvents(d);setLoadingEvents(false);}).catch(()=>setLoadingEvents(false)); };

  useEffect(() => { loadCars(); loadEvents(); }, []);

  // Cargar estados al abrir el modal de edición
  useEffect(() => {
    if (isEditingProfile) {
      setLoadingEstados(true);
      api.municipios.estados()
        .then(setEstados)
        .catch(() => {})
        .finally(() => setLoadingEstados(false));
    }
  }, [isEditingProfile]);

  // Cargar municipios cuando cambia el estado
  useEffect(() => {
    if (profileForm.state) {
      setLoadingMunicipios(true);
      api.municipios.porEstado(profileForm.state)
        .then(setMunicipios)
        .catch(() => {})
        .finally(() => setLoadingMunicipios(false));
    } else {
      setMunicipios([]);
    }
  }, [profileForm.state]);

  const handleEditProfile = () => {
    setProfileForm({
      name: user?.name || '',
      avatar_url: user?.avatar_url || '',
      instagram: user?.instagram || '',
      tiktok: user?.tiktok || '',
      facebook: user?.facebook || '',
      club: user?.club || '',
      bio: user?.bio || '',
      state: user?.state || '',
      city: user?.city || ''
    });
    setIsEditingProfile(true);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profileForm.name) return toast.error('El nombre es requerido');
    setSavingProfile(true);
    try {
      await api.users.updateProfile(profileForm);
      await refreshUser();
      setIsEditingProfile(false);
      toast.success('Perfil actualizado correctamente');
    } catch (err) { toast.error(err.message); }
    finally { setSavingProfile(false); }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'ELIMINAR') {
      return toast.error('Debes escribir ELIMINAR para confirmar');
    }
    setDeletingAccount(true);
    try {
      await api.users.deleteProfile();
      toast.success('Cuenta eliminada exitosamente');
      logout();
      navigate('/');
    } catch (err) { toast.error(err.message); }
    finally { setDeletingAccount(false); }
  };

  const handleDeleteCar = async (id) => {
    if (!confirm('¿Eliminar este vehículo?')) return;
    try { await api.cars.delete(id); toast.success('Vehículo eliminado'); loadCars(); }
    catch (err) { toast.error(err.message); }
  };

  const handleCancelRegistration = async (participantId, status) => {
    if (status === 'checked_in') {
      toast.error('No puedes cancelar después del check-in');
      return;
    }
    const ok = window.confirm('¿Cancelar tu registro a este evento?');
    if (!ok) return;
    setCancellingEventId(participantId);
    try {
      const res = await api.participants.cancel(participantId);
      toast.success(res.message || 'Registro cancelado');
      loadEvents();
      if (selectedQR?.id === participantId) setSelectedQR(null);
    } catch (err) {
      toast.error(err.message || 'Error al cancelar');
    } finally {
      setCancellingEventId(null);
    }
  };

  const tabs = [
    { key: 'events', label: 'Eventos', icon: <CalendarCheck size={16} /> },
    { key: 'cars',   label: 'Mis autos',   icon: <Car size={16} /> },
    { key: 'profile',label: 'Mi perfil',   icon: <User size={16} /> },
  ];

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div style={{ padding: '0 12px 16px', borderBottom: '1px solid var(--border)', marginBottom: 8 }}>
          <div className="avatar avatar-md" style={{ marginBottom: 10 }}>
            {user?.avatar_url ? <img src={user.avatar_url} alt={user.name} style={{ width:'100%',height:'100%',objectFit:'cover',borderRadius:'50%' }} /> : user?.name?.[0]?.toUpperCase()}
          </div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{user?.name}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{user?.email}</div>
          <span className="badge badge-accent" style={{ marginTop: 8 }}>Participante</span>
        </div>
        <span className="sidebar-label">Menú</span>
        {tabs.map(t => (
          <button key={t.key} className={`sidebar-link ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
            {t.icon} {t.label}
          </button>
        ))}
      </aside>

      {/* Content */}
      <main className="dashboard-content">
        {/* Mobile Tabs */}
        <div className="mobile-tabs">
          {tabs.map(t => (
            <button key={t.key} className={`mobile-tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Events Tab */}
        {tab === 'events' && (
          <div>
            <div className="page-header">
              <h1 className="page-title">Eventos</h1>
              <p className="page-subtitle">Carmeets en los que estás registrado</p>
            </div>
            {loadingEvents ? (
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height:80, borderRadius:12 }} />)}
              </div>
            ) : myEvents.length === 0 ? (
              <div className="empty-state">
                <CalendarCheck size={56} className="empty-state-icon" />
                <h3>Sin eventos registrados</h3>
                <p>Explora los próximos carmeets y regístrate con tu vehículo.</p>
                <a href="/" className="btn btn-primary">Ver eventos</a>
              </div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {myEvents.map(ev => (
                  <div key={ev.id} style={{
                    display:'flex', alignItems:'center', gap:16,
                    background:'var(--bg-surface)', border:'1px solid var(--border)',
                    borderRadius:'var(--radius-lg)', padding:'16px 20px', cursor: 'pointer'
                  }} onClick={() => navigate(`/evento/${ev.event_id}`)}>
                    {ev.banner_url && <img src={ev.banner_url} style={{ width:60, height:60, borderRadius:10, objectFit:'cover', flexShrink:0 }} />}
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontWeight:700, fontSize:15, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{ev.event_name}</div>
                      <div style={{ fontSize:13, color:'var(--text-secondary)', marginTop:2 }}>
                        {ev.make} {ev.model} {ev.year} · {new Date(ev.event_date).toLocaleDateString('es-MX',{day:'numeric',month:'short',year:'numeric'})}
                      </div>
                    </div>
                    <span
                      className={`badge ${ev.status === 'checked_in' ? 'badge-success' : ev.status === 'cancelled' ? 'badge-danger' : 'badge-warning'}`}
                      style={ev.status === 'cancelled' ? { cursor:'pointer' } : undefined}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (ev.status === 'cancelled') setCancelInfo(ev);
                      }}
                    >
                      {ev.status === 'checked_in' ? '✓ Asistido' : ev.status === 'cancelled' ? 'Cancelado' : 'Registrado'}
                    </span>
                    {ev.status !== 'cancelled' && (
                      <button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); setSelectedQR(ev); }}>
                        <QrCode size={14} /> QR
                      </button>
                    )}
                    {ev.status === 'registered' && (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCancelRegistration(ev.id, ev.status);
                        }}
                        disabled={cancellingEventId === ev.id}
                      >
                        {cancellingEventId === ev.id ? 'Cancelando...' : 'Cancelar'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Cars Tab */}
        {tab === 'cars' && (
          <div>
            <div className="page-header" style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
              <div>
                <h1 className="page-title">Mis vehículos</h1>
                <p className="page-subtitle">Registra y administra tus autos</p>
              </div>
              <button className="btn btn-primary" onClick={() => setEditingCar('new')}>
                <Plus size={16} /> Agregar auto
              </button>
            </div>
            {loadingCars ? (
              <div className="events-grid">{[1,2,3].map(i=><div key={i} className="skeleton skeleton-card" />)}</div>
            ) : cars.length === 0 ? (
              <div className="empty-state">
                <Car size={56} className="empty-state-icon" />
                <h3>Sin vehículos</h3>
                <p>Agrega tu primer vehículo para participar en carmeets.</p>
                <button className="btn btn-primary" onClick={() => setEditingCar('new')}><Plus size={16} /> Agregar</button>
              </div>
            ) : (
              <div className="events-grid">
                {cars.map(car => (
                  <div key={car.id} className="car-card" onClick={() => setSelectedCar(car)} style={{ cursor: 'pointer' }}>
                    <div className="car-card-img" style={{ background:'var(--bg-elevated)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                      {car.image_url ? <img src={car.image_url} alt={`${car.make} ${car.model}`} style={{ width:'100%',height:'100%',objectFit:'cover' }} />
                        : <Car size={48} color="var(--text-muted)" style={{ opacity:0.3 }} />}
                    </div>
                    <div className="car-card-body">
                      <div className="car-card-title">{car.make} {car.model}</div>
                      <div className="car-card-sub">{car.year}</div>
                      <div style={{ marginTop:8 }}><span className="badge badge-accent">{car.category}</span></div>
                      {car.modifications && <p style={{ fontSize:12, color:'var(--text-muted)', marginTop:8 }}>{car.modifications.slice(0,80)}...</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'profile' && (
          <div style={{ maxWidth: 560 }}>
            <div className="page-header" style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
              <div>
                <h1 className="page-title">Mi perfil</h1>
                <p className="page-subtitle">Gestiona tu información personal</p>
              </div>
              {!isEditingProfile && (
                <button className="btn btn-primary" onClick={handleEditProfile}>
                  <Edit2 size={16} /> Editar perfil
                </button>
              )}
            </div>
            <div className="card" style={{ padding:28 }}>
              {isEditingProfile ? (
                <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                    <div className="avatar avatar-lg">
                      {profileForm.avatar_url ? <img src={profileForm.avatar_url} style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'50%'}} /> : user?.name?.[0]?.toUpperCase()}
                    </div>
                    <div className="input-group" style={{ flex: 1, margin: 0 }}>
                      <label className="label">Cambiar foto (menor a 5MB)</label>
                      <input type="file" accept="image/*" className="input" style={{ padding: '9px 16px' }} onChange={e => {
                        const file = e.target.files[0];
                        if (file) {
                          if (file.size > 5 * 1024 * 1024) return import('react-hot-toast').then(t => t.default.error('Imagen muy grande'));
                          const reader = new FileReader();
                          reader.onloadend = () => setProfileForm(f=>({...f,avatar_url:reader.result}));
                          reader.readAsDataURL(file);
                        }
                      }} />
                    </div>
                  </div>
                  
                  <div className="input-group">
                    <label className="label">Nombre completo *</label>
                    <input className="input" value={profileForm.name} onChange={e=>setProfileForm(f=>({...f,name:e.target.value}))} />
                  </div>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <div className="input-group">
                      <label className="label">Estado (Ubicación)</label>
                      <select 
                        className="input" 
                        value={profileForm.state} 
                        onChange={e=>setProfileForm(f=>({...f,state:e.target.value, city:''}))}
                        disabled={loadingEstados}
                      >
                        <option value="">Selecciona tu estado</option>
                        {estados.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="input-group">
                      <label className="label">Ciudad o Municipio</label>
                      <select 
                        className="input" 
                        value={profileForm.city} 
                        onChange={e=>setProfileForm(f=>({...f,city:e.target.value}))}
                        disabled={!profileForm.state || loadingMunicipios}
                      >
                        <option value="">Selecciona municipio</option>
                        {municipios.map(m => <option key={m} value={m}>{m}</option>)}
                      </select>
                    </div>
                  </div>
                  
                  <div className="input-group">
                    <label className="label">Club de Autos / Crew</label>
                    <input className="input" placeholder="Ej. Night Runners, JDM Club MX" value={profileForm.club} onChange={e=>setProfileForm(f=>({...f,club:e.target.value}))} />
                  </div>
                  
                  <div className="input-group">
                    <label className="label">Bio / Sobre mí (Opcional)</label>
                    <textarea className="input" rows={3} placeholder="Cuéntanos un poco sobre ti y tus autos..." value={profileForm.bio} onChange={e=>setProfileForm(f=>({...f,bio:e.target.value}))} />
                  </div>
                  <div className="input-group">
                    <label className="label">Usuario de Instagram</label>
                    <input className="input" placeholder="@usuario o URL" value={profileForm.instagram} onChange={e=>setProfileForm(f=>({...f,instagram:e.target.value}))} />
                  </div>
                  <div className="input-group">
                    <label className="label">Usuario de TikTok</label>
                    <input className="input" placeholder="@usuario o URL" value={profileForm.tiktok} onChange={e=>setProfileForm(f=>({...f,tiktok:e.target.value}))} />
                  </div>
                  <div className="input-group">
                    <label className="label">Enlace de Facebook</label>
                    <input className="input" placeholder="https://facebook.com/..." value={profileForm.facebook} onChange={e=>setProfileForm(f=>({...f,facebook:e.target.value}))} />
                  </div>
                  <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                    <button type="button" className="btn btn-secondary flex-1" onClick={()=>setIsEditingProfile(false)}>Cancelar</button>
                    <button type="submit" className="btn btn-primary flex-1" disabled={savingProfile}>{savingProfile ? 'Guardando...' : 'Guardar perfil'}</button>
                  </div>
                </form>
              ) : (
                <>
                  <div style={{ display:'flex', alignItems:'center', gap:20, marginBottom:28 }}>
                    <div className="avatar avatar-lg">
                      {user?.avatar_url ? <img src={user.avatar_url} style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'50%'}} /> : user?.name?.[0]?.toUpperCase()}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize:20, fontWeight:700 }}>{user?.name}</div>
                      <div style={{ color:'var(--text-secondary)', fontSize:14 }}>{user?.email}</div>
                      {(user?.state || user?.city) && (
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>📍 {user.city ? `${user.city}, ` : ''}{user.state}</div>
                      )}
                      <div style={{ display:'flex', gap: 8, marginTop:8, flexWrap:'wrap' }}>
                        <span className="badge badge-accent">{user?.role}</span>
                        {user?.club && <span className="badge" style={{ background: 'var(--bg-overlay)', color: 'var(--text-primary)' }}>🛡️ {user.club}</span>}
                      </div>
                    </div>
                  </div>
                  
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(200px, 1fr))', gap:16, marginBottom:24 }}>
                    <div style={{ background:'var(--bg-elevated)', padding:16, borderRadius:'var(--radius-md)' }}>
                      <div style={{ fontSize:12, fontWeight:700, color:'var(--text-muted)', textTransform:'uppercase', marginBottom:4 }}>Estado</div>
                      <div style={{ fontSize:14 }}>{user?.state || 'No especificado'}</div>
                    </div>
                    <div style={{ background:'var(--bg-elevated)', padding:16, borderRadius:'var(--radius-md)' }}>
                      <div style={{ fontSize:12, fontWeight:700, color:'var(--text-muted)', textTransform:'uppercase', marginBottom:4 }}>Ciudad</div>
                      <div style={{ fontSize:14 }}>{user?.city || 'No especificado'}</div>
                    </div>
                    <div style={{ background:'var(--bg-elevated)', padding:16, borderRadius:'var(--radius-md)' }}>
                      <div style={{ fontSize:12, fontWeight:700, color:'var(--text-muted)', textTransform:'uppercase', marginBottom:4 }}>Club</div>
                      <div style={{ fontSize:14 }}>{user?.club || 'No especificado'}</div>
                    </div>
                  </div>
                  
                  {user?.bio && (
                    <div style={{ marginBottom: 24, background: 'var(--bg-elevated)', padding: 16, borderRadius: 'var(--radius-md)' }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>Sobre mí</div>
                      <p style={{ color: 'var(--text-primary)', fontSize: 14, whiteSpace: 'pre-wrap', margin: 0 }}>{user.bio}</p>
                    </div>
                  )}
                  
                  {(user?.instagram || user?.tiktok || user?.facebook) ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Redes Sociales</div>
                      {user.instagram && <div style={{ fontSize: 14 }}><strong>Instagram:</strong> {user.instagram}</div>}
                      {user.tiktok && <div style={{ fontSize: 14 }}><strong>TikTok:</strong> {user.tiktok}</div>}
                      {user.facebook && <div style={{ fontSize: 14 }}><strong>Facebook:</strong> {user.facebook}</div>}
                    </div>
                  ) : (
                    <p style={{ color:'var(--text-secondary)', fontSize:14 }}>No has agregado redes sociales. Dale a Editar para agregarlas y subir tu foto de perfil.</p>
                  )}
                </>
              )}
            </div>

            {!isEditingProfile && (
              <div className="card" style={{ padding: 24, marginTop: 20, border: '1px solid var(--border-error)' }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
                  <h3 style={{ fontSize:16, fontWeight:700, margin:0 }}>Zona de peligro</h3>
                </div>
                <p style={{ fontSize:13, color:'var(--text-secondary)', marginBottom:16 }}>
                  Una vez eliminada tu cuenta, no hay vuelta atrás. Se eliminarán todos tus datos permanentemente.
                </p>
                <button 
                  className="btn btn-ghost" 
                  style={{ 
                    color: 'var(--text-error)',
                    border: '1px solid var(--border-error)',
                    padding: '8px 16px',
                    fontSize: 13
                  }}
                  onClick={() => {
                    setShowDeleteModal(true);
                    setDeleteConfirmText('');
                  }}
                >
                  <Trash2 size={14} /> Eliminar mi cuenta
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {editingCar && <CarFormModal initialData={editingCar === 'new' ? null : editingCar} onClose={() => setEditingCar(null)} onSuccess={() => { setEditingCar(null); loadCars(); }} />}

      {/* QR Modal */}
      {selectedQR && (
        <div className="modal-overlay" onClick={() => setSelectedQR(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">QR de Acceso</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setSelectedQR(null)}><X size={18}/></button>
            </div>
            <div className="modal-body">
              <div className="qr-container">
                <div style={{ textAlign:'center' }}>
                  <div style={{ fontWeight:700, fontSize:16 }}>{selectedQR.event_name}</div>
                  <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:4 }}>{selectedQR.make} {selectedQR.model} {selectedQR.year}</div>
                </div>
                <div className="qr-wrapper">
                  <div id={`qr-svg-wrapper-${selectedQR.id}`}>
                    <QRCodeSVG value={selectedQR.qr_code} size={200} level="H" />
                  </div>
                </div>
                <div style={{ width: '100%', maxWidth: 420 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6, textAlign: 'center' }}>Código para ingreso manual</div>
                  <textarea className="input" rows={3} style={{ width: '100%', fontFamily: 'monospace' }} readOnly value={selectedQR.qr_code} />
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => {
                      navigator.clipboard.writeText(selectedQR.qr_code).then(() => toast.success('Código copiado'));
                    }}>Copiar código</button>
                  </div>
                </div>
                <span className={`badge ${selectedQR.status === 'checked_in' ? 'badge-success' : 'badge-warning'}`}>
                  {selectedQR.status === 'checked_in' ? <><Check size={12} /> Check-in realizado</> : '⏳ Pendiente de check-in'}
                </span>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => {
                try {
                  const wrapper = document.getElementById(`qr-svg-wrapper-${selectedQR.id}`);
                  const svg = wrapper?.querySelector('svg');
                  if (!svg) return;
                  const svgData = new XMLSerializer().serializeToString(svg);
                  const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `qr-evento-${selectedQR.id}.svg`;
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                  URL.revokeObjectURL(url);
                } catch {
                  toast.error('No se pudo descargar el QR');
                }
              }}>Descargar</button>
              <button className="btn btn-primary" onClick={() => setSelectedQR(null)}>Listo</button>
            </div>
          </div>
        </div>
      )}

      {cancelInfo && (
        <div className="modal-overlay" onClick={() => setCancelInfo(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Registro cancelado</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setCancelInfo(null)}><X size={18}/></button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize:14, color:'var(--text-secondary)', marginBottom:12 }}>
                Tu registro al evento <strong>{cancelInfo.event_name}</strong> fue cancelado.
              </p>
              {cancelInfo.cancel_reason ? (
                <div className="input-group">
                  <label className="label">Motivo</label>
                  <div className="card" style={{ padding:12 }}>
                    <div style={{ whiteSpace:'pre-wrap', fontSize:14 }}>{cancelInfo.cancel_reason}</div>
                  </div>
                </div>
              ) : (
                <p style={{ fontSize:13, color:'var(--text-muted)' }}>El organizador no especificó un motivo.</p>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setCancelInfo(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Account Modal */}
      {showDeleteModal && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Eliminar cuenta</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowDeleteModal(false)}><X size={18}/></button>
            </div>
            <div className="modal-body">
              <div style={{ background: 'var(--bg-error)', padding: 16, borderRadius: 'var(--radius-md)', marginBottom: 20 }}>
                <p style={{ color: 'var(--text-error)', fontSize: 14, margin: 0, fontWeight: 600 }}>
                  ⚠️ Esta acción es irreversible
                </p>
                <p style={{ color: 'var(--text-error)', fontSize: 13, margin: '8px 0 0 0' }}>
                  Al eliminar tu cuenta, se eliminarán permanentemente:
                </p>
                <ul style={{ color: 'var(--text-error)', fontSize: 13, margin: '8px 0 0 20px', paddingLeft: 20 }}>
                  <li>Tu perfil y datos personales</li>
                  <li>Tus vehículos registrados</li>
                  <li>Tus registros a eventos</li>
                  <li>Tu historial de check-ins</li>
                </ul>
              </div>
              <div className="input-group">
                <label className="label">Escribe <strong>ELIMINAR</strong> para confirmar</label>
                <input 
                  className="input" 
                  value={deleteConfirmText}
                  onChange={e => setDeleteConfirmText(e.target.value)}
                  placeholder="ELIMINAR"
                  style={{ textTransform: 'uppercase' }}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => setShowDeleteModal(false)}
              >
                Cancelar
              </button>
              <button 
                type="button" 
                className="btn btn-danger" 
                onClick={handleDeleteAccount}
                disabled={deleteConfirmText !== 'ELIMINAR' || deletingAccount}
              >
                {deletingAccount ? 'Eliminando...' : 'Eliminar cuenta permanentemente'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Car Details Modal */}
      {selectedCar && (
        <div className="modal-overlay" onClick={() => setSelectedCar(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Detalles del Vehículo</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setSelectedCar(null)}><X size={18}/></button>
            </div>
            <div className="modal-body">
              {selectedCar.image_url && <img src={selectedCar.image_url} alt="Car" style={{ width:'100%', height:240, objectFit:'cover', borderRadius:'var(--radius-md)', marginBottom: 16 }} />}
              <div style={{ fontSize: 24, fontWeight: 700 }}>{selectedCar.make} {selectedCar.model}</div>
              <div style={{ color: 'var(--text-secondary)', marginBottom: 12 }}>{selectedCar.year} • <span className="badge badge-accent" style={{ marginLeft: 6 }}>{selectedCar.category}</span></div>
              
              {selectedCar.modifications && (
                <div style={{ marginTop: 24, background: 'var(--bg-elevated)', padding: 16, borderRadius: 'var(--radius-md)' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>Datos adicionales</div>
                  <p style={{ color: 'var(--text-primary)', fontSize: 14, whiteSpace: 'pre-wrap' }}>{selectedCar.modifications}</p>
                </div>
              )}
            </div>
            <div className="modal-footer" style={{ display: 'flex', gap: 12, justifyContent: 'space-between' }}>
              <button className="btn btn-danger" onClick={() => { handleDeleteCar(selectedCar.id); setSelectedCar(null); }}>
                <Trash2 size={16} /> Eliminar
              </button>
              <button className="btn btn-secondary" onClick={() => { setEditingCar(selectedCar); setSelectedCar(null); }}>
                <Edit2 size={16} /> Editar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
