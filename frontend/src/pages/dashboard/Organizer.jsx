import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Calendar, Users, BarChart3, CheckCircle2, X, MapPin, Pencil, Ban, Camera, QrCode, XCircle, User, Car, Clock, AlertCircle, Menu, Edit2, Trash2 } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import toast from 'react-hot-toast';
import { Html5Qrcode } from 'html5-qrcode';

const EVENT_TYPES = ['carmeet','exposicion','drift','rally','track'];

const normalizeQrCode = (value) => {
  const s = String(value ?? '').trim();
  const m = s.match(/[a-f0-9]{64}/i);
  return m ? m[0].toLowerCase() : s;
};

const STAFF_TOKEN_CACHE_KEY = 'carmeet_staff_token_cache_v1';

const readStaffTokenCache = () => {
  try {
    const raw = localStorage.getItem(STAFF_TOKEN_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeStaffTokenCache = (value) => {
  try {
    localStorage.setItem(STAFF_TOKEN_CACHE_KEY, JSON.stringify(value));
  } catch {}
};

function ModalPortal({ children }) {
  if (typeof document === 'undefined') return null;
  return createPortal(children, document.body);
}

function ScannerComponent({ onScan, onError, elementId }) {
  const instanceRef = useRef(null);

  useEffect(() => {
    const rootEl = document.getElementById(elementId);
    if (rootEl) {
      rootEl.innerHTML = '';
      rootEl.style.position = 'relative';
      rootEl.style.overflow = 'hidden';
      rootEl.style.width = '100%';
    }

    const html5QrCode = new Html5Qrcode(elementId);
    instanceRef.current = html5QrCode;
    let cancelled = false;
    let startPromise = null;

    const config = {
      fps: 10,
      qrbox: (viewfinderWidth, viewfinderHeight) => {
        const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
        const size = Math.round(minEdge * 0.9);
        return { width: size, height: size };
      },
      aspectRatio: 1,
      disableFlip: true,
    };

    const applyVideoStyles = () => {
      const el = document.getElementById(elementId);
      if (!el) return;
      const video = el.querySelector('video');
      if (video) {
        video.style.width = '100%';
        video.style.height = 'auto';
        video.style.maxWidth = '100%';
        video.style.position = 'static';
        video.style.transform = 'none';
      }
    };

    const start = async () => {
      try {
        await html5QrCode.start(
          { facingMode: 'environment' },
          config,
          (decodedText) => { onScan(decodedText); },
          () => {}
        );
      } catch (err) {
        try {
          const cameras = await Html5Qrcode.getCameras();
          const list = Array.isArray(cameras) ? cameras : [];
          const preferred = list.find(c => /back|rear|environment/i.test(c.label || '')) || list[list.length - 1] || list[0];
          const cameraId = preferred && preferred.id;
          if (!cameraId) throw err;
          await html5QrCode.start(
            cameraId,
            config,
            (decodedText) => { onScan(decodedText); },
            () => {}
          );
        } catch (err2) {
          console.error('QR start error', err2);
          toast.error('No se pudo iniciar la cámara. Revisa permisos del navegador.');
          if (typeof onError === 'function') onError(err2);
          throw err2;
        }
      }
    };

    startPromise = start()
      .then(() => {
        if (cancelled) return;
        applyVideoStyles();
      })
      .then(async () => {
        if (!cancelled) return;
        try { await html5QrCode.stop(); } catch {}
        try { await html5QrCode.clear(); } catch {}
        const el = document.getElementById(elementId);
        if (el) el.innerHTML = '';
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      const inst = instanceRef.current;
      instanceRef.current = null;
      if (!inst) return;
      const cleanup = async () => {
        try { await (startPromise || Promise.resolve()); } catch {}
        try { await inst.stop(); } catch {}
        try { await inst.clear(); } catch {}
        const el = document.getElementById(elementId);
        if (el) el.innerHTML = '';
      };
      cleanup();
    };
  }, [elementId, onError, onScan]);

  return <div id={elementId} style={{ width: '100%', minHeight: 280, background: 'var(--bg-elevated)', borderRadius: 12 }} />;
}

function StaffTokensPanel({ eventId }) {
  const [tokens, setTokens] = useState(null);
  const [loading, setLoading] = useState(false);
  const [label, setLabel] = useState('');
  const [created, setCreated] = useState(null);
  const [selectedToken, setSelectedToken] = useState(null);
  const [rotating, setRotating] = useState(false);
  const [tokenCache, setTokenCache] = useState(() => readStaffTokenCache());

  const cacheToken = useCallback((tokenId, token) => {
    if (!tokenId || !token) return;
    const key = `${eventId}:${tokenId}`;
    setTokenCache(prev => {
      const next = { ...(prev || {}), [key]: { token, updated_at: Date.now() } };
      writeStaffTokenCache(next);
      return next;
    });
  }, [eventId]);

  const load = useCallback(() => {
    api.events.staffTokens.list(eventId)
      .then(setTokens)
      .catch(() => setTokens([]));
  }, [eventId]);

  useEffect(() => { load(); }, [load]);

  const createToken = async (e) => {
    e.preventDefault();
    const value = label.trim();
    if (!value) {
      toast.error('Ingresa el nombre');
      return;
    }
    setLoading(true);
    try {
      const res = await api.events.staffTokens.create(eventId, { label: value });
      setCreated(res);
      cacheToken(res?.token_id, res?.token);
      setLabel('');
      toast.success('Token creado');
      load();
    } catch (err) {
      toast.error(err.message || 'Error');
    } finally {
      setLoading(false);
    }
  };

  const editLabel = async (token) => {
    const next = window.prompt('Nombre', token.label || '');
    if (next === null) return;
    const value = next.trim();
    if (!value) {
      toast.error('El nombre es obligatorio');
      return;
    }
    try {
      await api.events.staffTokens.update(eventId, token.id, { label: value });
      toast.success('Etiqueta actualizada');
      load();
    } catch (err) {
      toast.error(err.message || 'Error');
    }
  };

  const revoke = async (tokenId) => {
    const ok = window.confirm('¿Eliminar este token?');
    if (!ok) return;
    try {
      await api.events.staffTokens.revoke(eventId, tokenId);
      toast.success('Token eliminado');
      load();
    } catch (err) {
      toast.error(err.message || 'Error');
    }
  };

  const rotateToken = async (token) => {
    if (!token?.id) return;
    setRotating(true);
    try {
      const res = await api.events.staffTokens.rotate(eventId, token.id);
      setCreated(res);
      cacheToken(res?.token_id, res?.token);
      toast.success('Nuevo token generado');
      load();
    } catch (err) {
      toast.error(err.message || 'Error');
    } finally {
      setRotating(false);
    }
  };

  return (
    <div className="card" style={{ padding:16, marginBottom:16 }}>
      <div style={{ fontWeight:800, marginBottom:10 }}>Tokens de staff</div>

      {created?.token && (
        <div style={{ padding:12, border:'1px solid var(--border)', borderRadius:'var(--radius-md)', background:'var(--bg-elevated)', marginBottom:14 }}>
          <div style={{ fontWeight:700, fontSize:13, marginBottom:8 }}>Token de staff (cópialo ahora)</div>
          <div style={{ display:'flex', gap:10, flexWrap:'wrap', alignItems:'center' }}>
            <input className="input" style={{ flex:1, minWidth:260 }} readOnly value={created.token} />
            <button className="btn btn-secondary" onClick={() => {
              navigator.clipboard.writeText(created.token).then(() => toast.success('Token copiado'));
            }}>Copiar token</button>
          </div>
          <button className="btn btn-ghost btn-sm" style={{ marginTop:10 }} onClick={() => setCreated(null)}>Ocultar</button>
        </div>
      )}

      <form onSubmit={createToken} style={{ display:'grid', gridTemplateColumns:'1fr auto', gap:10, alignItems:'end', marginBottom:14 }}>
        <div className="input-group" style={{ margin:0 }}>
          <label className="label">Nombre *</label>
          <input className="input" value={label} onChange={e=>setLabel(e.target.value)} placeholder="Ej. Carlos / Entrada norte" />
        </div>
        <button className="btn btn-primary" disabled={loading || !label.trim()} type="submit">{loading ? 'Creando...' : 'Crear'}</button>
      </form>

      {tokens === null ? (
        <div className="skeleton" style={{ height:80, borderRadius:12 }} />
      ) : tokens.length === 0 ? (
        <div style={{ color:'var(--text-secondary)', fontSize:13 }}>Aún no hay tokens.</div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {tokens.map(t => (
            <div
              key={t.id}
              onClick={() => setSelectedToken(t)}
              style={{ display:'flex', gap:10, alignItems:'center', padding:'10px 12px', border:'1px solid var(--border)', borderRadius:'var(--radius-md)', background:'var(--bg-surface)', cursor:'pointer' }}
            >
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontWeight:700, fontSize:13, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{t.label || `Token #${t.id}`}</div>
                <div style={{ fontSize:12, color:'var(--text-muted)' }}>
                  {t.revoked_at ? 'Revocado' : 'Activo'}
                </div>
              </div>
              {!t.revoked_at && (
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={async (e) => {
                    e.stopPropagation();
                    const ok = window.confirm('Se generará un nuevo token para este staff y el anterior dejará de funcionar. ¿Quieres continuar?');
                    if (!ok) return;
                    await rotateToken(t);
                  }}
                >
                  Nuevo token
                </button>
              )}
              {!t.revoked_at && (
                <button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); editLabel(t); }}>Editar</button>
              )}
              {!t.revoked_at && (
                <button className="btn btn-danger btn-sm" onClick={(e) => { e.stopPropagation(); revoke(t.id); }}>Eliminar</button>
              )}
            </div>
          ))}
        </div>
      )}

      {selectedToken && (
        <ModalPortal>
          <div className="modal-overlay" onClick={() => { if (!rotating) setSelectedToken(null); }}>
            <div className="modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Token de staff</h2>
                <button className="btn btn-ghost btn-icon" onClick={() => { if (!rotating) setSelectedToken(null); }}>✕</button>
              </div>
              <div className="modal-body">
                <div style={{ fontWeight: 800, marginBottom: 6 }}>{selectedToken.label || `Token #${selectedToken.id}`}</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
                  Por seguridad, el token solo se muestra cuando se crea o cuando se genera uno nuevo.
                </div>

                {(() => {
                  const isCreated = created?.token && String(created?.token_id) === String(selectedToken.id);
                  const cached = tokenCache?.[`${eventId}:${selectedToken.id}`]?.token || null;
                  const tokenToShow = isCreated ? created.token : cached;
                  const subtitle = isCreated ? 'Token (cópialo ahora)' : cached ? 'Token (guardado en este navegador)' : null;

                  if (!tokenToShow) {
                    return (
                      <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                        No tienes el token disponible en este navegador. Genera uno nuevo para verlo y copiarlo.
                      </div>
                    );
                  }

                  return (
                    <div className="input-group">
                      <label className="label">{subtitle}</label>
                      <textarea className="input" rows={3} style={{ fontFamily: 'monospace' }} readOnly value={tokenToShow} />
                      <button className="btn btn-secondary" type="button" onClick={() => {
                        navigator.clipboard.writeText(tokenToShow).then(() => toast.success('Token copiado'));
                      }}>Copiar token</button>
                    </div>
                  );
                })()}
              </div>
              <div className="modal-footer" style={{ display: 'flex', gap: 10, justifyContent: 'space-between' }}>
                <button className="btn btn-secondary" type="button" onClick={() => setSelectedToken(null)} disabled={rotating}>Cerrar</button>
                {!selectedToken.revoked_at && (
                  <button
                    className="btn btn-primary"
                    type="button"
                    disabled={rotating}
                    onClick={async () => {
                      const ok = window.confirm('Se generará un nuevo token para este staff y el anterior dejará de funcionar. ¿Quieres continuar?');
                      if (!ok) return;
                      await rotateToken(selectedToken);
                    }}
                  >
                    {rotating ? 'Generando...' : 'Generar nuevo token'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}

function EventParticipants({ eventId, onChanged }) {
  const { user } = useAuthStore();
  const [participants, setParticipants] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [savingCancel, setSavingCancel] = useState(false);
  const [selectedParticipant, setSelectedParticipant] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    api.events.get(eventId)
      .then((data) => setParticipants(data.participants || []))
      .catch(() => setParticipants([]))
      .finally(() => setLoading(false));
  }, [eventId]);

  useEffect(() => { load(); }, [load]);

  const openCancelModal = (p) => {
    if (p.status === 'checked_in' && user?.role !== 'admin') {
      toast.error('No se puede cancelar después del check-in');
      return;
    }
    setCancelTarget(p);
    setCancelReason('');
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setSavingCancel(true);
    try {
      const res = await api.events.participants.cancel(eventId, cancelTarget.id, cancelReason.trim() || null);
      toast.success(res.message || 'Registro cancelado');
      setCancelTarget(null);
      setCancelReason('');
      load();
      onChanged?.();
    } catch (err) {
      toast.error(err.message || 'Error');
    } finally {
      setSavingCancel(false);
    }
  };

  if (loading && participants === null) {
    return <div className="skeleton" style={{ height:160, borderRadius:12 }} />;
  }

  if (!participants || participants.length === 0) {
    return (
      <div className="card" style={{ padding:20 }}>
        <div style={{ fontWeight:800, marginBottom:6 }}>Participantes</div>
        <div style={{ color:'var(--text-secondary)', fontSize:13 }}>Aún no hay participantes.</div>
      </div>
    );
  }

  return (
    <div style={{ position:'relative' }}>
      <div className="card" style={{ padding:20 }}>
        <div style={{ fontWeight:800, marginBottom:12 }}>Participantes</div>
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {participants.map(p => (
            <div 
              key={p.id} 
              style={{ display:'flex', gap:12, alignItems:'center', padding:'10px 12px', border:'1px solid var(--border)', borderRadius:'var(--radius-md)', background:'var(--bg-surface)', cursor:'pointer' }}
              onClick={() => setSelectedParticipant(p)}
            >
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontWeight:700, fontSize:13, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{p.user_name}</div>
                <div style={{ fontSize:12, color:'var(--text-muted)' }}>{p.make} {p.model} {p.year} · {p.category}</div>
                {p.status === 'cancelled' && p.cancel_reason && (
                  <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:4, whiteSpace:'pre-wrap' }}>{p.cancel_reason}</div>
                )}
              </div>
              <span className={`badge ${p.status === 'checked_in' ? 'badge-success' : p.status === 'cancelled' ? 'badge-danger' : 'badge-warning'}`}>
                {p.status === 'checked_in' ? 'Check-in' : p.status === 'cancelled' ? 'Cancelado' : 'Registrado'}
              </span>
              {p.status !== 'cancelled' && (
                <button 
                  className="btn btn-danger btn-sm" 
                  onClick={(e) => { e.stopPropagation(); openCancelModal(p); }} 
                  disabled={p.status === 'checked_in' && user?.role !== 'admin'}
                >
                  Cancelar
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {cancelTarget && (
        <ModalPortal>
          <div className="modal-overlay" onClick={() => { if (!savingCancel) { setCancelTarget(null); setCancelReason(''); } }}>
            <div className="modal" style={{ maxWidth:480 }} onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Cancelar registro</h2>
                <button className="btn btn-ghost btn-icon" onClick={() => { if (!savingCancel) { setCancelTarget(null); setCancelReason(''); } }}><X size={18}/></button>
              </div>
              <div className="modal-body">
                <p style={{ fontSize:14, color:'var(--text-secondary)', marginBottom:12 }}>
                  Estás a punto de cancelar el registro de <strong>{cancelTarget.user_name}</strong> para este evento.
                </p>
                <div className="input-group">
                  <label className="label">Motivo de cancelación (opcional)</label>
                  <textarea
                    className="input"
                    rows={3}
                    placeholder="Ej. No cumplió con las reglas, aviso previo, etc."
                    value={cancelReason}
                    onChange={e => setCancelReason(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { if (!savingCancel) { setCancelTarget(null); setCancelReason(''); } }}>
                  Volver
                </button>
                <button type="button" className="btn btn-danger" disabled={savingCancel} onClick={confirmCancel}>
                  {savingCancel ? 'Cancelando...' : 'Confirmar cancelación'}
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {selectedParticipant && (
        <ModalPortal>
          <div className="modal-overlay" onClick={() => setSelectedParticipant(null)}>
            <div className="modal" style={{ maxWidth:500 }} onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Detalles del participante</h2>
                <button className="btn btn-ghost btn-icon" onClick={() => setSelectedParticipant(null)}><X size={18}/></button>
              </div>
              <div className="modal-body">
                <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
                  <div style={{ display:'flex', gap:16, alignItems:'flex-start' }}>
                    {selectedParticipant.avatar_url && (
                      <img 
                        src={selectedParticipant.avatar_url} 
                        alt="Avatar"
                        style={{ width:64, height:64, borderRadius:'50%', objectFit:'cover', border:'2px solid var(--border)' }}
                      />
                    )}
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:12, color:'var(--text-muted)', marginBottom:4 }}>Nombre</div>
                      <div style={{ fontWeight:600, fontSize:15 }}>{selectedParticipant.user_name}</div>
                    </div>
                  </div>
                  
                  <div style={{ padding:'16px', background:'var(--bg-surface)', borderRadius:'var(--radius-md)', border:'1px solid var(--border)' }}>
                    <div style={{ fontWeight:700, marginBottom:12, display:'flex', alignItems:'center', gap:8 }}>
                      <Car size={16} style={{ color:'var(--accent)' }} />
                      Vehículo
                    </div>
                    {selectedParticipant.image_url && (
                      <img 
                        src={selectedParticipant.image_url} 
                        alt="Vehículo"
                        style={{ width:'100%', height:200, objectFit:'cover', borderRadius:'var(--radius-md)', marginBottom:12 }}
                      />
                    )}
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                      <div>
                        <div style={{ fontSize:12, color:'var(--text-muted)', marginBottom:4 }}>Marca</div>
                        <div style={{ fontWeight:600 }}>{selectedParticipant.make}</div>
                      </div>
                      <div>
                        <div style={{ fontSize:12, color:'var(--text-muted)', marginBottom:4 }}>Modelo</div>
                        <div style={{ fontWeight:600 }}>{selectedParticipant.model}</div>
                      </div>
                      <div>
                        <div style={{ fontSize:12, color:'var(--text-muted)', marginBottom:4 }}>Año</div>
                        <div style={{ fontWeight:600 }}>{selectedParticipant.year}</div>
                      </div>
                      <div>
                        <div style={{ fontSize:12, color:'var(--text-muted)', marginBottom:4 }}>Categoría</div>
                        <div style={{ fontWeight:600 }}>{selectedParticipant.category}</div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize:12, color:'var(--text-muted)', marginBottom:4 }}>Estado del registro</div>
                    <span className={`badge ${selectedParticipant.status === 'checked_in' ? 'badge-success' : selectedParticipant.status === 'cancelled' ? 'badge-danger' : 'badge-warning'}`}>
                      {selectedParticipant.status === 'checked_in' ? 'Check-in realizado' : selectedParticipant.status === 'cancelled' ? 'Cancelado' : 'Registrado'}
                    </span>
                  </div>

                  {selectedParticipant.status === 'cancelled' && selectedParticipant.cancel_reason && (
                    <div>
                      <div style={{ fontSize:12, color:'var(--text-muted)', marginBottom:4 }}>Motivo de cancelación</div>
                      <div style={{ fontSize:14, color:'var(--text-secondary)', whiteSpace:'pre-wrap' }}>{selectedParticipant.cancel_reason}</div>
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setSelectedParticipant(null)}>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

    </div>
  );
}

function EventFormModal({ initialData, onClose, onSuccess }) {
  const [form, setForm] = useState(() => (initialData ? {
    name: initialData.name ?? '',
    description: initialData.description ?? '',
    event_date: initialData.event_date ?? '',
    event_end_date: initialData.event_end_date ?? '',
    event_time: initialData.event_time ?? '',
    address: initialData.address ?? '',
    state: initialData.state ?? '',
    city: initialData.city ?? '',
    type: initialData.type ?? 'carmeet',
    max_capacity: Number(initialData.max_capacity ?? 100),
    is_public: initialData.is_public ? 1 : 0,
    rules: initialData.rules ?? '',
    banner_url: initialData.banner_url ?? '',
  } : {
    name:'', description:'', event_date:'', event_end_date:'', event_time:'',
    address:'', state:'', city:'', type:'carmeet', max_capacity:100, is_public:1, rules:'', banner_url:''
  }));
  const [loading, setLoading] = useState(false);
  const [estados, setEstados] = useState([]);
  const [municipios, setMunicipios] = useState([]);
  const [loadingEstados, setLoadingEstados] = useState(false);
  const [loadingMunicipios, setLoadingMunicipios] = useState(false);
  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  useEffect(() => {
    setLoadingEstados(true);
    api.municipios.estados()
      .then(setEstados)
      .catch(() => {})
      .finally(() => setLoadingEstados(false));
  }, []);

  useEffect(() => {
    if (form.state) {
      setLoadingMunicipios(true);
      api.municipios.porEstado(form.state)
        .then(setMunicipios)
        .catch(() => {})
        .finally(() => setLoadingMunicipios(false));
    } else {
      setMunicipios([]);
    }
  }, [form.state]);

  const today = new Date().toISOString().slice(0, 10);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.event_date || !form.event_time || !form.address || !form.state || !form.city) {
      toast.error('Completa los campos obligatorios');
      return;
    }

    if (!initialData?.id && String(form.event_date) < String(today)) {
      toast.error('La fecha del evento no puede ser pasada');
      return;
    }
    if (initialData?.id && form.event_date && initialData?.event_date && String(form.event_date) !== String(initialData.event_date) && String(form.event_date) < String(today)) {
      toast.error('La fecha del evento no puede ser pasada');
      return;
    }

    if (form.event_end_date && form.event_date && String(form.event_end_date) < String(form.event_date)) {
      toast.error('La fecha fin no puede ser menor a la fecha de inicio');
      return;
    }
    setLoading(true);
    try {
      if (initialData?.id) {
        await api.events.update(initialData.id, form);
        toast.success('Evento actualizado');
      } else {
        await api.events.create(form);
        toast.success('¡Evento creado!');
      }
      onSuccess();
    } catch (err) {
      toast.error(err.message || 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalPortal>
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal" style={{ maxWidth:600 }} onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h2 className="modal-title">{initialData ? 'Editar evento' : 'Crear nuevo evento'}</h2>
            <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18}/></button>
          </div>
          <div className="modal-body">
            <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <div className="input-group">
                <label className="label">Banner del evento</label>
                <input className="input" value={form.banner_url} onChange={e=>set('banner_url', e.target.value)} placeholder="https://..." />
                <input
                  type="file"
                  className="input"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files && e.target.files[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onloadend = () => set('banner_url', reader.result);
                    reader.readAsDataURL(file);
                  }}
                />
                {form.banner_url && (
                  <div style={{ marginTop:10, borderRadius:12, overflow:'hidden', border:'1px solid var(--border)' }}>
                    <img src={form.banner_url} style={{ width:'100%', height:160, objectFit:'cover', display:'block' }} />
                  </div>
                )}
              </div>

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
                <input type="date" className="input" value={form.event_date} min={!initialData?.id ? today : undefined} onChange={e=>set('event_date',e.target.value)} />
              </div>
              <div className="input-group">
                <label className="label">Fecha fin (opcional)</label>
                <input type="date" className="input" value={form.event_end_date} min={form.event_date || undefined} onChange={e=>set('event_end_date',e.target.value)} />
              </div>
            </div>
            <div className="input-group">
              <label className="label">Hora *</label>
              <input type="time" className="input" value={form.event_time} onChange={e=>set('event_time',e.target.value)} />
            </div>
            <div className="input-group">
              <label className="label">Dirección *</label>
              <input className="input" placeholder="Foro Sol, Ciudad de México" value={form.address} onChange={e=>set('address',e.target.value)} />
            </div>
            <div className="input-group">
              <label className="label">Estado *</label>
              <select className="input" value={form.state} onChange={e=>set('state',e.target.value)} disabled={loadingEstados}>
                <option value="">Selecciona el estado</option>
                {estados.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="label">Ciudad/Municipio *</label>
              <select className="input" value={form.city} onChange={e=>set('city',e.target.value)} disabled={!form.state || loadingMunicipios}>
                <option value="">Selecciona municipio</option>
                {municipios.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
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
                  {loading ? (initialData ? 'Guardando...' : 'Creando...') : (initialData ? <><Pencil size={16}/> Guardar cambios</> : <><Plus size={16}/> Crear evento</>)}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}

function EventStats({ eventId }) {
  const [stats, setStats] = useState(null);

  const load = useCallback(() => {
    api.checkins.stats(eventId).then(setStats).catch(()=>{});
  }, [eventId]);

  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);

  if (!stats) return <div className="skeleton" style={{ height:200, borderRadius:12 }} />;

  const totalRegistered = Number(stats.total_registered) || 0;
  const totalCheckedIn = Number(stats.total_checked_in) || 0;
  const totalPending = Number(stats.total_pending) || 0;
  const maxCapacity = Number(stats.max_capacity) || 0;
  const pct = Math.min(100, Math.max(0, Math.round((totalCheckedIn / Math.max(totalRegistered, 1)) * 100)));

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
      <div className="stats-grid">
        {[
          { label:'Registrados', value: totalRegistered, color:'var(--info)' },
          { label:'Check-ins',   value: totalCheckedIn, color:'var(--success)' },
          { label:'Pendientes',  value: totalPending,    color:'var(--warning)' },
          { label:'Capacidad',   value: maxCapacity,      color:'var(--text-muted)' },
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
                  <div style={{ height:'100%', width:`${(Number(c.total) / Math.max(totalRegistered, 1)) * 100}%`, background:'var(--accent)', borderRadius:99 }} />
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

function EventAccessControl({ event, onCheckinSuccess }) {
  const [tab, setTab] = useState('scanner');
  const [scanning, setScanning] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [manualQR, setManualQR] = useState('');
  const processingRef = useRef(false);

  const handleScan = useCallback(async (qrCode) => {
    if (processingRef.current) return;
    processingRef.current = true;
    setScanning(false);
    setProcessing(true);
    try {
      const normalized = normalizeQrCode(qrCode);
      const result = await api.checkins.checkin({ qr_code: normalized, event_id: event.id });
      if (result.warning) {
        toast('⚠️ ' + result.warning, { icon: '⚠️' });
        setLastResult({ ...result.participant, _warning: result.warning, _success: false });
      } else {
        toast.success(result.message);
        setLastResult({ ...result.participant, _success: true });
        onCheckinSuccess?.();
      }
    } catch (err) {
      toast.error(err.message || 'QR no válido');
      setLastResult({ _error: err.message || 'QR no encontrado', _success: false });
    } finally {
      setProcessing(false);
      processingRef.current = false;
    }
  }, [event.id]);

  const handleManual = async (e) => {
    e.preventDefault();
    if (!manualQR.trim()) return;
    await handleScan(normalizeQrCode(manualQR));
    setManualQR('');
  };

  if (event.status !== 'published') {
    return (
      <div className="card" style={{ padding:24, border:'1px solid var(--border)' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10 }}>
          <AlertCircle size={18} color="var(--warning)" />
          <div style={{ fontWeight:700 }}>Control de acceso no disponible</div>
        </div>
        <div style={{ color:'var(--text-secondary)', fontSize:14 }}>
          El evento debe estar en estado <strong>published</strong> para poder hacer check-in.
        </div>
      </div>
    );
  }

  const scannerId = `qr-reader-organizer-${event.id}`;

  return (
    <div style={{ display:'grid', gridTemplateColumns: lastResult ? '1fr 1fr' : '1fr', gap:24, maxWidth:1000 }}>
      <div>
        <div style={{ display:'flex', gap:10, marginBottom:14 }}>
          <button className={`btn btn-sm ${tab==='scanner' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setTab('scanner'); setLastResult(null); }}>
            <Camera size={14} /> Cámara
          </button>
          <button className={`btn btn-sm ${tab==='manual' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setTab('manual'); setLastResult(null); }}>
            <QrCode size={14} /> Manual
          </button>
        </div>

        {tab === 'scanner' && (
          <div className="card" style={{ overflow:'hidden' }}>
            <div style={{ padding:'20px 20px 0', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <h3 style={{ fontWeight:700 }}>Cámara QR</h3>
              <button
                className={`btn btn-sm ${scanning ? 'btn-danger' : 'btn-primary'}`}
                onClick={() => { setScanning(s => !s); setLastResult(null); }}
                disabled={processing}
              >
                {scanning ? <><X size={14}/> Detener</> : <><Camera size={14}/> Activar cámara</>}
              </button>
            </div>
            <div style={{ padding:20 }}>
              {scanning ? (
                <div style={{ borderRadius:12, overflow:'hidden' }}>
                  <ScannerComponent onScan={handleScan} onError={() => setScanning(false)} elementId={scannerId} />
                </div>
              ) : (
                <div style={{
                  height:280, background:'var(--bg-elevated)', borderRadius:12,
                  display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
                  gap:12, color:'var(--text-muted)', border:'2px dashed var(--border)'
                }}>
                  <Camera size={48} style={{ opacity:0.3 }} />
                  <p style={{ fontSize:14 }}>Activa la cámara para escanear</p>
                </div>
              )}
              {processing && (
                <div style={{ textAlign:'center', marginTop:16, color:'var(--text-secondary)', fontSize:14 }}>
                  <div className="animate-spin" style={{ display:'inline-block', marginRight:8 }}>⏳</div>
                  Verificando QR...
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'manual' && (
          <div className="card" style={{ padding:28 }}>
            <h3 style={{ fontWeight:700, marginBottom:16 }}>Ingresar QR manualmente</h3>
            <p style={{ fontSize:14, color:'var(--text-secondary)', marginBottom:20 }}>
              Ingresa el código QR del participante si la cámara no funciona.
            </p>
            <form onSubmit={handleManual} style={{ display:'flex', flexDirection:'column', gap:14 }}>
              <div className="input-group">
                <label className="label">Código QR</label>
                <input className="input" placeholder="Pega el código QR aquí..." value={manualQR}
                  onChange={e => setManualQR(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-primary" disabled={processing || !manualQR.trim()}>
                {processing ? 'Verificando...' : <><CheckCircle2 size={16} /> Validar check-in</>}
              </button>
            </form>
          </div>
        )}
      </div>

      {lastResult && (
        <div>
          <div className={`card`} style={{
            padding:24,
            border: `2px solid ${lastResult._success ? 'var(--success)' : lastResult._warning ? 'var(--warning)' : 'var(--danger)'}`,
          }}>
            {lastResult._error ? (
              <div style={{ textAlign:'center', padding:'20px 0' }}>
                <XCircle size={56} color="var(--danger)" style={{ margin:'0 auto 16px' }} />
                <h3 style={{ color:'var(--danger)', marginBottom:8 }}>QR Inválido</h3>
                <p style={{ color:'var(--text-secondary)', fontSize:14 }}>{lastResult._error}</p>
              </div>
            ) : (
              <div>
                <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:20 }}>
                  {lastResult._success
                    ? <CheckCircle2 size={28} color="var(--success)" />
                    : <AlertCircle size={28} color="var(--warning)" />
                  }
                  <div>
                    <div style={{ fontWeight:700, fontSize:16 }}>
                      {lastResult._success ? '✅ Check-in exitoso' : '⚠️ Ya registrado'}
                    </div>
                    {lastResult._warning && <div style={{ fontSize:12, color:'var(--text-muted)' }}>{lastResult._warning}</div>}
                  </div>
                </div>

                <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:12, background:'var(--bg-elevated)', borderRadius:'var(--radius-md)', padding:'12px 14px' }}>
                    <div className="avatar avatar-md" style={{ background:'var(--bg-overlay)' }}>
                      {lastResult.avatar_url ? <img src={lastResult.avatar_url} style={{ width:'100%',height:'100%',objectFit:'cover',borderRadius:'50%' }} /> : <User size={20} color="var(--text-muted)" />}
                    </div>
                    <div>
                      <div style={{ fontWeight:700 }}>{lastResult.user_name}</div>
                      {lastResult.instagram && <div style={{ fontSize:12, color:'var(--text-muted)' }}>{lastResult.instagram}</div>}
                    </div>
                  </div>

                  <div style={{ display:'flex', alignItems:'center', gap:12, background:'var(--bg-elevated)', borderRadius:'var(--radius-md)', padding:'12px 14px' }}>
                    <div style={{ width:52, height:52, borderRadius:8, overflow:'hidden', background:'var(--bg-overlay)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                      {lastResult.car_image ? <img src={lastResult.car_image} style={{ width:'100%',height:'100%',objectFit:'cover' }} /> : <Car size={22} color="var(--text-muted)" />}
                    </div>
                    <div>
                      <div style={{ fontWeight:700 }}>{lastResult.make} {lastResult.model} {lastResult.year}</div>
                      <span className="badge badge-accent" style={{ fontSize:10, marginTop:4 }}>{lastResult.category}</span>
                    </div>
                  </div>

                  <div style={{ display:'flex', gap:10, background:'var(--accent-subtle)', borderRadius:'var(--radius-md)', padding:'10px 14px', fontSize:13 }}>
                    <Clock size={14} color="var(--accent)" style={{ flexShrink:0, marginTop:2 }} />
                    <span style={{ color:'var(--text-secondary)' }}>{lastResult.event_name}</span>
                  </div>
                </div>

                <button className="btn btn-secondary w-full" style={{ marginTop:16 }} onClick={() => { setLastResult(null); setScanning(true); }}>
                  Escanear siguiente
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrganizerDashboard() {
  const { user, refreshUser, logout } = useAuthStore();
  const [tab, setTab] = useState('events');
  const [eventTab, setEventTab] = useState('stats');
  const [statsRefreshKey, setStatsRefreshKey] = useState(0);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEventModal, setShowEventModal] = useState(false);
  const [eventModalData, setEventModalData] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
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

  useEffect(() => {
    setLoadingEstados(true);
    api.municipios.estados()
      .then(setEstados)
      .catch(() => {})
      .finally(() => setLoadingEstados(false));
  }, []);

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

  const loadEvents = () => {
    setLoading(true);
    api.events.list({ mine: 1 }).then(d => {
      setEvents(d);
      setSelectedEvent(prev => prev ? (d.find(e => String(e.id) === String(prev.id)) || prev) : prev);
      setLoading(false);
    }).catch(()=>setLoading(false));
  };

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

  useEffect(() => { loadEvents(); }, []);

  const selectEvent = (ev) => { setSelectedEvent(ev); setTab('stats'); setEventTab('stats'); };

  const openCreate = () => {
    setEventModalData(null);
    setShowEventModal(true);
  };

  const openEdit = () => {
    if (!selectedEvent) return;
    setEventModalData(selectedEvent);
    setShowEventModal(true);
  };

  const cancelEvent = async () => {
    if (!selectedEvent) return;
    const ok = window.confirm('¿Cancelar este evento? Esta acción lo marcará como cancelled.');
    if (!ok) return;
    try {
      await api.events.delete(selectedEvent.id);
      toast.success('Evento cancelado');
      loadEvents();
    } catch (err) {
      toast.error(err.message || 'Error');
    }
  };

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
          { key:'profile',label:'Mi perfil',    icon:<User size={16}/> },
        ].map(t => (
          <button key={t.key} className={`sidebar-link ${tab===t.key?'active':''}`} onClick={()=>setTab(t.key)}>
            {t.icon} {t.label}
          </button>
        ))}
      </aside>

      <main className="dashboard-content">
        {/* Mobile Tabs */}
        <div className="mobile-tabs">
          {[
            { key:'events', label:'Mis eventos',  icon:<Calendar size={16}/> },
            { key:'stats',  label:'Estadísticas', icon:<BarChart3 size={16}/> },
            { key:'profile',label:'Mi perfil',    icon:<User size={16}/> },
          ].map(t => (
            <button key={t.key} className={`mobile-tab ${tab===t.key?'active':''}`} onClick={()=>setTab(t.key)}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {tab === 'events' && (
          <div>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:28 }}>
              <div>
                <h1 className="page-title">Mis eventos</h1>
                <p className="page-subtitle">Gestiona tus carmeets</p>
              </div>
              <button className="btn btn-primary" onClick={openCreate}><Plus size={16}/> Nuevo evento</button>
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
                <button className="btn btn-primary" onClick={openCreate}><Plus size={16}/> Crear evento</button>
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
              {selectedEvent && (
                <div style={{ marginLeft:'auto', display:'flex', gap:10, flexWrap:'wrap' }}>
                  <button className="btn btn-secondary btn-sm" onClick={openEdit}><Pencil size={14}/> Editar</button>
                  <button className="btn btn-danger btn-sm" onClick={cancelEvent} disabled={selectedEvent.status === 'cancelled'}><Ban size={14}/> Cancelar</button>
                </div>
              )}
            </div>

            {selectedEvent && Number(selectedEvent.is_public) !== 1 && (
              <div className="card" style={{ padding:16, marginBottom:16 }}>
                <div style={{ fontWeight:800, marginBottom:6 }}>Enlace de invitación</div>
                {selectedEvent.invite_token ? (
                  <div style={{ display:'flex', gap:10, flexWrap:'wrap', alignItems:'center' }}>
                    <input
                      className="input"
                      style={{ flex:1, minWidth:260 }}
                      readOnly
                      value={`${window.location.origin}/evento/${selectedEvent.id}?invite=${selectedEvent.invite_token}`}
                    />
                    <button className="btn btn-secondary" onClick={() => {
                      const link = `${window.location.origin}/evento/${selectedEvent.id}?invite=${selectedEvent.invite_token}`;
                      navigator.clipboard.writeText(link).then(() => toast.success('Enlace copiado'));
                    }}>Copiar</button>
                  </div>
                ) : (
                  <div style={{ color:'var(--text-secondary)', fontSize:13 }}>
                    Aún no hay enlace disponible. Guarda cambios para generarlo.
                  </div>
                )}
              </div>
            )}

            {selectedEvent && (
              <StaffTokensPanel key={`staff-tokens-${selectedEvent.id}`} eventId={selectedEvent.id} />
            )}
            {!selectedEvent ? (
              <div className="empty-state">
                <BarChart3 size={56}/>
                <h3>Selecciona un evento</h3>
                <button className="btn btn-secondary" onClick={()=>setTab('events')}>Ver mis eventos</button>
              </div>
            ) : (
              <div>
                <div style={{ display:'flex', gap:10, marginBottom:16, flexWrap:'wrap' }}>
                  <button className={`btn btn-sm ${eventTab==='stats' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setEventTab('stats')}>
                    <BarChart3 size={14}/> Estadísticas
                  </button>
                  <button className={`btn btn-sm ${eventTab==='participants' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setEventTab('participants')}>
                    <Users size={14}/> Participantes
                  </button>
                  <button className={`btn btn-sm ${eventTab==='access' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setEventTab('access')}>
                    <QrCode size={14}/> Control de acceso
                  </button>
                </div>
                {eventTab === 'stats' ? (
                  <EventStats key={`${selectedEvent.id}-${statsRefreshKey}`} eventId={selectedEvent.id} />
                ) : eventTab === 'participants' ? (
                  <EventParticipants eventId={selectedEvent.id} onChanged={() => { loadEvents(); setStatsRefreshKey(k => k + 1); }} />
                ) : (
                  <EventAccessControl event={selectedEvent} onCheckinSuccess={() => setStatsRefreshKey(k => k + 1)} />
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'profile' && (
          <div style={{ maxWidth: 560 }}>
            <div className="page-header" style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
              <h1 className="page-title">Mi perfil</h1>
              {!isEditingProfile && <button className="btn btn-secondary" onClick={handleEditProfile}><Edit2 size={16} /> Editar</button>}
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
                          if (file.size > 5 * 1024 * 1024) return toast.error('Imagen muy grande');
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
                    <textarea className="input" rows={3} placeholder="Cuéntanos un poco sobre ti y tus eventos..." value={profileForm.bio} onChange={e=>setProfileForm(f=>({...f,bio:e.target.value}))} />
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
                    <div className="avatar avatar-lg">
                      {user?.avatar_url ? <img src={user.avatar_url} style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'50%'}} /> : user?.name?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontSize: 20, fontWeight: 700 }}>{user?.name}</div>
                      <div style={{ color: 'var(--text-secondary)' }}>{user?.email}</div>
                      <span className="badge badge-warning" style={{ marginTop: 8 }}>Organizador</span>
                    </div>
                  </div>
                  <div className="divider" style={{ margin: '16px 0' }} />
                  <div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Ubicación</div>
                    <div style={{ fontWeight: 500 }}>{user?.state && user?.city ? `${user?.city}, ${user?.state}` : user?.state || user?.city || 'No especificado'}</div>
                  </div>
                  {user?.club && (
                    <div>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Club / Crew</div>
                      <div style={{ fontWeight: 500 }}>{user?.club}</div>
                    </div>
                  )}
                  {user?.bio && (
                    <div>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Bio</div>
                      <div style={{ fontWeight: 500 }}>{user?.bio}</div>
                    </div>
                  )}
                  <div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Redes Sociales</div>
                    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                      {user?.instagram && <span className="badge badge-accent">Instagram</span>}
                      {user?.tiktok && <span className="badge badge-accent">TikTok</span>}
                      {user?.facebook && <span className="badge badge-accent">Facebook</span>}
                      {!user?.instagram && !user?.tiktok && !user?.facebook && <span style={{ color: 'var(--text-muted)' }}>No especificado</span>}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {!isEditingProfile && (
              <div className="card" style={{ padding: 24, marginTop: 20 }}>
                <button 
                  className="btn btn-danger" 
                  style={{ width: '100%' }}
                  onClick={() => {
                    setShowDeleteModal(true);
                    setDeleteConfirmText('');
                  }}
                >
                  <Trash2 size={16} /> Eliminar mi cuenta
                </button>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8, textAlign: 'center' }}>
                  Esta acción no se puede deshacer. Toda tu información será eliminada permanentemente.
                </p>
              </div>
            )}
          </div>
        )}
      </main>

      {showEventModal && (
        <EventFormModal
          initialData={eventModalData}
          onClose={() => setShowEventModal(false)}
          onSuccess={() => { setShowEventModal(false); loadEvents(); }}
        />
      )}

      {/* Delete Account Modal */}
      {showDeleteModal && (
        <ModalPortal>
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
                    <li>Tus eventos creados</li>
                    <li>Tus tokens de staff</li>
                    <li>Tu historial de eventos</li>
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
        </ModalPortal>
      )}
    </div>
  );
}
