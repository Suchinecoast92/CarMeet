import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { MapPin, Calendar, Clock, Users, ChevronLeft, Shield, Car, CheckCircle2, Zap, Download, Pencil } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { api } from '../services/api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';

const CATEGORY_COLORS = { JDM:'#FF4D00', Euro:'#3B82F6', Muscle:'#EF4444', Drift:'#F59E0B', Stance:'#8B5CF6', Offroad:'#10B981', Audio:'#06B6D4', Clásicos:'#F97316' };

function RegisterModal({ event, invite, registration, onClose, onSuccess }) {
  const [cars, setCars] = useState([]);
  const [selectedCar, setSelectedCar] = useState(() => (registration?.car_id ? String(registration.car_id) : ''));
  const [loading, setLoading] = useState(false);
  const [loadingCars, setLoadingCars] = useState(true);

  useEffect(() => {
    api.cars.list().then(data => { setCars(data); setLoadingCars(false); }).catch(() => setLoadingCars(false));
  }, []);

  const handleRegister = async () => {
    if (!selectedCar) { toast.error('Selecciona un vehículo'); return; }
    setLoading(true);
    try {
      if (registration?.id) {
        const res = await api.participants.update(registration.id, { car_id: Number(selectedCar) });
        toast.success(res.message || 'Vehículo actualizado');
        onSuccess(res.registration);
      } else {
        const res = await api.participants.register({ event_id: event.id, car_id: Number(selectedCar), ...(invite ? { invite } : {}) });
        toast.success(res.message || '¡Registro exitoso!');
        onSuccess(res.registration);
      }
    } catch (err) {
      toast.error(err.message || 'Error al registrarse');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{registration ? 'Cambiar vehículo' : 'Registrarme al evento'}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <p style={{ color: 'var(--text-secondary)', marginBottom: 20, fontSize: 14 }}>
            Selecciona el vehículo con el que participarás en <strong style={{ color: 'var(--text-primary)' }}>{event.name}</strong>.
          </p>
          {loadingCars ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[1,2].map(i => <div key={i} className="skeleton" style={{ height: 70, borderRadius: 12 }} />)}
            </div>
          ) : cars.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px 0' }}>
              <Car size={36} />
              <p>No tienes vehículos registrados. <a href="/dashboard" style={{ color: 'var(--accent)' }}>Agrega uno</a> primero.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {cars.map(car => (
                <label key={car.id} style={{
                  display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px',
                  borderRadius: 'var(--radius-md)', cursor: 'pointer',
                  border: `2px solid ${selectedCar == car.id ? 'var(--accent)' : 'var(--border)'}`,
                  background: selectedCar == car.id ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
                  transition: 'var(--transition)'
                }}>
                  <input type="radio" name="car" value={car.id} checked={selectedCar == car.id}
                    onChange={e => setSelectedCar(e.target.value)} style={{ display: 'none' }} />
                  <div style={{
                    width: 52, height: 52, borderRadius: 10, overflow: 'hidden', background: 'var(--bg-overlay)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                  }}>
                    {car.image_url ? <img src={car.image_url} alt={car.model} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : <Car size={22} color="var(--text-muted)" />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{car.make} {car.model}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{car.year} · <span className="badge badge-accent" style={{ fontSize: 10 }}>{car.category}</span></div>
                  </div>
                  {selectedCar == car.id && <CheckCircle2 size={20} color="var(--accent)" />}
                </label>
              ))}
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={handleRegister} disabled={loading || !selectedCar || cars.length === 0}>
            {loading ? 'Registrando...' : 'Confirmar registro'}
          </button>
        </div>
      </div>
    </div>
  );
}

function QRModal({ registration, event, onClose }) {
  const download = () => {
    try {
      const wrapperId = `qr-svg-wrapper-${registration?.id || 'current'}`;
      const wrapper = document.getElementById(wrapperId);
      const svg = wrapper?.querySelector('svg');
      if (!svg) return;
      const svgData = new XMLSerializer().serializeToString(svg);
      const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `qr-evento-${event?.id || 'carmeet'}.svg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('No se pudo descargar el QR');
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Tu QR de Acceso</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="qr-container">
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>{event?.name}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Muestra este QR en el acceso</div>
            </div>
            <div className="qr-wrapper">
              <div id={`qr-svg-wrapper-${registration?.id || 'current'}`}>
                <QRCodeSVG value={registration.qr_code} size={200} level="H" />
              </div>
            </div>
            <div style={{ width: '100%', maxWidth: 420 }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6, textAlign: 'center' }}>Código para ingreso manual</div>
              <textarea className="input" rows={3} style={{ width: '100%', fontFamily: 'monospace' }} readOnly value={registration.qr_code} />
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}>
                <button className="btn btn-secondary btn-sm" onClick={() => {
                  navigator.clipboard.writeText(registration.qr_code).then(() => toast.success('Código copiado'));
                }}>Copiar código</button>
              </div>
            </div>
            <span className="badge badge-success"><CheckCircle2 size={12} /> Registro confirmado</span>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={download}><Download size={14}/> Descargar</button>
          <button className="btn btn-primary" onClick={onClose}>Listo</button>
        </div>
      </div>
    </div>
  );
}

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated } = useAuthStore();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showRegister, setShowRegister] = useState(false);
  const [registration, setRegistration] = useState(null);
  const [showQR, setShowQR] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const invite = searchParams.get('invite') || null;

  useEffect(() => {
    api.events.get(id, invite ? { invite } : null)
      .then(data => {
        setEvent(data);
        setRegistration(data.my_registration || null);
        setLoading(false);
      })
      .catch(() => { setLoading(false); navigate('/'); });
  }, [id, invite]);

  const formatDate = (d) => { try { return format(parseISO(d), "EEEE d 'de' MMMM 'de' yyyy", { locale: es }); } catch { return d; } };
  const formatTime = (t) => { if (!t) return ''; const [h,m] = t.split(':'); const hr = parseInt(h); return `${hr>12?hr-12:hr}:${m} ${hr>=12?'PM':'AM'}`; };

  if (loading) return (
    <div style={{ padding: '64px 24px', maxWidth: 900, margin: '0 auto' }}>
      <div className="skeleton" style={{ height: 400, borderRadius: 20, marginBottom: 32 }} />
      <div className="skeleton skeleton-text" style={{ width: '60%', marginBottom: 16, height: 32 }} />
      <div className="skeleton skeleton-text" style={{ width: '40%' }} />
    </div>
  );

  if (!event) return null;

  const spotsLeft = event.max_capacity - (event.participant_count || 0);
  const fillPct = Math.min(100, ((event.participant_count || 0) / event.max_capacity) * 100);

  const cancelRegistration = async () => {
    if (!registration?.id) return;
    if (registration.status === 'checked_in') {
      toast.error('No puedes cancelar después del check-in');
      return;
    }
    const ok = window.confirm('¿Cancelar tu registro a este evento?');
    if (!ok) return;
    setCancelling(true);
    try {
      const res = await api.participants.cancel(registration.id);
      toast.success(res.message || 'Registro cancelado');
      setRegistration(null);
      setShowQR(false);
      api.events.get(id, invite ? { invite } : null)
        .then((data) => setEvent(data))
        .catch(() => {});
    } catch (err) {
      toast.error(err.message || 'Error al cancelar');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Banner */}
      <div style={{
        height: 340, background: event.banner_url
          ? `url(${event.banner_url}) center/cover`
          : 'linear-gradient(135deg, var(--bg-elevated), var(--bg-overlay))',
        position: 'relative'
      }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, transparent 40%, var(--bg-base))' }} />
        <div style={{ position: 'absolute', top: 24, left: 24 }}>
          <button onClick={() => navigate(-1)} className="btn btn-secondary btn-sm" style={{ backdropFilter: 'blur(10px)', background: 'rgba(0,0,0,0.5)' }}>
            <ChevronLeft size={16} /> Volver
          </button>
        </div>
      </div>

      <div className="container" style={{ marginTop: -60, position: 'relative', paddingBottom: 80 }}>
        <div className="event-detail-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 32, alignItems: 'start' }}>
          {/* Main */}
          <div>
            <div style={{ marginBottom: 12 }}>
              <span className="badge badge-accent"><Zap size={10} /> {event.type}</span>
              {!event.is_public && <span className="badge badge-default" style={{ marginLeft: 8 }}><Shield size={10} /> Privado</span>}
            </div>
            <h1 style={{ fontSize: 36, fontWeight: 800, marginBottom: 8 }}>{event.name}</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 15, marginBottom: 32 }}>Por {event.organizer_name}</p>

            {event.description && (
              <div style={{ marginBottom: 32 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>Descripción</h3>
                <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>{event.description}</p>
              </div>
            )}

            {event.rules && (
              <div style={{ marginBottom: 32, background: 'var(--warning-subtle)', border: '1px solid rgba(255,171,0,0.2)', borderRadius: 'var(--radius-md)', padding: '16px 20px' }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--warning)', marginBottom: 8 }}>📋 Reglas del evento</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6 }}>{event.rules}</p>
              </div>
            )}

            {/* Participants */}
            {event.participants?.length > 0 && (
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Participantes registrados</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {event.participants.map((p, i) => (
                    <div key={p.id} style={{
                      display: 'flex', alignItems: 'center', gap: 14,
                      background: 'var(--bg-surface)', border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-md)', padding: '12px 16px'
                    }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-muted)', minWidth: 28 }}>#{i+1}</span>
                      <div style={{ width: 40, height: 40, borderRadius: 8, overflow: 'hidden', background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {p.image_url ? <img src={p.image_url} alt={p.model} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          : <Car size={18} color="var(--text-muted)" />}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{p.user_name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{p.make} {p.model} {p.year}</div>
                      </div>
                      <span className="badge" style={{ background: CATEGORY_COLORS[p.category] + '20', color: CATEGORY_COLORS[p.category] || 'var(--accent)', fontSize: 10 }}>{p.category}</span>
                      {p.status === 'checked_in' && <CheckCircle2 size={16} color="var(--success)" />}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="event-detail-sidebar" style={{ display: 'flex', flexDirection: 'column', gap: 16, position: 'sticky', top: 84 }}>
            <div className="card-glass" style={{ padding: 24 }}>
              {/* Details */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 24 }}>
                {[
                  { icon: <Calendar size={16} color="var(--accent)" />, text: formatDate(event.event_date) },
                  { icon: <Clock size={16} color="var(--accent)" />, text: formatTime(event.event_time) },
                  { icon: <MapPin size={16} color="var(--accent)" />, text: event.address },
                ].map((item, i) => (
                  <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <div style={{ marginTop: 2, flexShrink: 0 }}>{item.icon}</div>
                    <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{item.text}</span>
                  </div>
                ))}
              </div>

              {/* Capacity */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    <Users size={13} style={{ display: 'inline', marginRight: 5 }} />
                    {event.participant_count || 0} / {event.max_capacity} participantes
                  </span>
                  <span style={{ fontSize: 12, color: spotsLeft === 0 ? 'var(--danger)' : 'var(--success)' }}>
                    {spotsLeft === 0 ? 'Lleno' : `${spotsLeft} lugares`}
                  </span>
                </div>
                <div style={{ height: 6, background: 'var(--bg-overlay)', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${fillPct}%`, background: fillPct >= 90 ? 'var(--danger)' : fillPct >= 70 ? 'var(--warning)' : 'var(--gradient-accent)', borderRadius: 99, transition: 'width 1s ease' }} />
                </div>
              </div>

              {/* CTA */}
              {isAuthenticated ? (
                registration ? (
                  <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:12, padding:'12px 14px', borderRadius:'var(--radius-md)', background:'var(--bg-elevated)', border:'1px solid var(--border)' }}>
                      <div style={{ width:44, height:44, borderRadius:10, overflow:'hidden', background:'var(--bg-overlay)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                        {registration.car_image ? <img src={registration.car_image} alt="Car" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <Car size={18} color="var(--text-muted)" />}
                      </div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontWeight:800, fontSize:13, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                          {registration.make} {registration.model} {registration.year}
                        </div>
                        <div style={{ fontSize:12, color:'var(--text-muted)' }}>{registration.status === 'checked_in' ? 'Check-in realizado' : 'Registrado'}</div>
                      </div>
                      <span className={`badge ${registration.status === 'checked_in' ? 'badge-success' : 'badge-warning'}`} style={{ fontSize:10 }}>
                        {registration.status === 'checked_in' ? '✓' : '⏳'}
                      </span>
                    </div>
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                      <button className="btn btn-primary" onClick={() => setShowQR(true)}><CheckCircle2 size={16}/> Ver mi QR</button>
                      <button className="btn btn-secondary" onClick={() => setShowRegister(true)}><Pencil size={16}/> Cambiar</button>
                    </div>
                    <button
                      className="btn btn-danger"
                      onClick={cancelRegistration}
                      disabled={cancelling || registration.status === 'checked_in'}
                    >
                      {cancelling ? 'Cancelando...' : 'Cancelar registro'}
                    </button>
                  </div>
                ) : (
                  <button className="btn btn-primary w-full btn-lg" onClick={() => setShowRegister(true)} disabled={spotsLeft === 0}>
                    {spotsLeft === 0 ? 'Evento lleno' : 'Registrarme'}
                  </button>
                )
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <a href="/login" className="btn btn-primary w-full">Iniciar sesión para registrarme</a>
                  <a href="/registro" className="btn btn-secondary w-full">Crear cuenta gratis</a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showRegister && (
        <RegisterModal
          event={event}
          invite={invite}
          registration={registration}
          onClose={() => setShowRegister(false)}
          onSuccess={(reg) => {
            const wasRegistered = !!registration;
            setRegistration(reg);
            setShowRegister(false);
            if (!wasRegistered) setShowQR(true);
          }}
        />
      )}
      {showQR && registration && <QRModal registration={registration} event={event} onClose={() => setShowQR(false)} />}
    </div>
  );
}
