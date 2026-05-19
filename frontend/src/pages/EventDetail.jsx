import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapPin, Calendar, Clock, Users, ChevronLeft, Shield, Car, CheckCircle2, Zap } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { api } from '../services/api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';

const CATEGORY_COLORS = { JDM:'#FF4D00', Euro:'#3B82F6', Muscle:'#EF4444', Drift:'#F59E0B', Stance:'#8B5CF6', Offroad:'#10B981', Audio:'#06B6D4', Clásicos:'#F97316' };

function RegisterModal({ event, onClose, onSuccess }) {
  const [cars, setCars] = useState([]);
  const [selectedCar, setSelectedCar] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingCars, setLoadingCars] = useState(true);

  useEffect(() => {
    api.cars.list().then(data => { setCars(data); setLoadingCars(false); }).catch(() => setLoadingCars(false));
  }, []);

  const handleRegister = async () => {
    if (!selectedCar) { toast.error('Selecciona un vehículo'); return; }
    setLoading(true);
    try {
      const res = await api.participants.register({ event_id: event.id, car_id: Number(selectedCar) });
      toast.success('¡Registro exitoso! Tu QR fue generado');
      onSuccess(res);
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
          <h2 className="modal-title">Registrarme al evento</h2>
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
              <QRCodeSVG value={registration.qr_code} size={200} level="H" />
            </div>
            <div style={{ textAlign: 'center' }}>
              <code style={{ fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-elevated)', padding: '4px 10px', borderRadius: 6 }}>
                {registration.qr_code.slice(0, 16)}...
              </code>
            </div>
            <span className="badge badge-success"><CheckCircle2 size={12} /> Registro confirmado</span>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-primary w-full" onClick={onClose}>Listo</button>
        </div>
      </div>
    </div>
  );
}

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showRegister, setShowRegister] = useState(false);
  const [registration, setRegistration] = useState(null);
  const [showQR, setShowQR] = useState(false);

  useEffect(() => {
    api.events.get(id).then(data => { setEvent(data); setLoading(false); }).catch(() => { setLoading(false); navigate('/'); });
  }, [id]);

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
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 32, alignItems: 'start' }}>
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, position: 'sticky', top: 84 }}>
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
                <button className="btn btn-primary w-full btn-lg" onClick={() => setShowRegister(true)} disabled={spotsLeft === 0}>
                  {spotsLeft === 0 ? 'Evento lleno' : '🚗 Registrarme con mi auto'}
                </button>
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

      {showRegister && <RegisterModal event={event} onClose={() => setShowRegister(false)} onSuccess={(reg) => { setRegistration(reg); setShowRegister(false); setShowQR(true); }} />}
      {showQR && registration && <QRModal registration={registration} event={event} onClose={() => setShowQR(false)} />}
    </div>
  );
}
