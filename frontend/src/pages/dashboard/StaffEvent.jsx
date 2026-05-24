import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Camera, CheckCircle2, XCircle, User, Car, Clock, QrCode, X, AlertCircle, ChevronLeft } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import { useAuthStore } from '../../store/authStore';

const normalizeQrCode = (value) => {
  const s = String(value ?? '').trim();
  const m = s.match(/[a-f0-9]{64}/i);
  return m ? m[0].toLowerCase() : s;
};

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

export default function StaffEventDashboard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [event, setEvent] = useState(null);
  const [loadingEvent, setLoadingEvent] = useState(true);

  const [tab, setTab] = useState('scanner');
  const [scanning, setScanning] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [manualQR, setManualQR] = useState('');

  const processingRef = useRef(false);

  const isTokenStaff = user?.role === 'staff_event';
  const scopedEventId = isTokenStaff ? user?.event_id : null;

  useEffect(() => {
    if (isTokenStaff && scopedEventId && String(scopedEventId) !== String(id)) {
      setLoadingEvent(false);
      setEvent(null);
      return;
    }

    setLoadingEvent(true);
    api.events.get(id)
      .then((data) => setEvent(data))
      .catch(() => setEvent(null))
      .finally(() => setLoadingEvent(false));
  }, [id, isTokenStaff, scopedEventId]);

  const handleScan = useCallback(async (qrCode) => {
    if (processingRef.current) return;
    processingRef.current = true;
    setScanning(false);
    setProcessing(true);
    try {
      const normalized = normalizeQrCode(qrCode);
      const result = await api.checkins.checkin({ qr_code: normalized, ...(scopedEventId ? { event_id: scopedEventId } : { event_id: Number(id) }) });
      if (result.warning) {
        toast(result.warning);
        setLastResult({ ...result.participant, _warning: result.warning, _success: false });
      } else {
        toast.success(result.message);
        setLastResult({ ...result.participant, _success: true });
      }
    } catch (err) {
      toast.error(err.message || 'QR no válido');
      setLastResult({ _error: err.message || 'QR no encontrado', _success: false });
    } finally {
      setProcessing(false);
      processingRef.current = false;
    }
  }, [id, scopedEventId]);

  const handleManual = async (e) => {
    e.preventDefault();
    if (!manualQR.trim()) return;
    await handleScan(normalizeQrCode(manualQR));
    setManualQR('');
  };

  if (loadingEvent) {
    return (
      <div style={{ padding: '80px 24px', maxWidth: 900, margin: '0 auto' }}>
        <div className="skeleton" style={{ height: 220, borderRadius: 16 }} />
      </div>
    );
  }

  if (!event) {
    return (
      <div style={{ padding: '80px 24px', maxWidth: 900, margin: '0 auto' }}>
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <AlertCircle size={18} color="var(--danger)" />
            <div style={{ fontWeight: 800 }}>Acceso no disponible</div>
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 16 }}>
            No tienes acceso a este evento.
          </div>
          <button className="btn btn-secondary" onClick={() => navigate('/')}>Volver</button>
        </div>
      </div>
    );
  }

  const scannerId = `qr-reader-staff-${event.id}`;

  return (
    <div style={{ padding: '24px 24px 80px', maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>
          <ChevronLeft size={16} /> Volver
        </button>
        <div>
          <h1 className="page-title" style={{ marginBottom: 2 }}>{event.name}</h1>
          <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{event.address}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
        <button className={`btn btn-sm ${tab === 'scanner' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setTab('scanner'); setLastResult(null); }}>
          <Camera size={14} /> Cámara
        </button>
        <button className={`btn btn-sm ${tab === 'manual' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setTab('manual'); setLastResult(null); }}>
          <QrCode size={14} /> Manual
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: lastResult ? '1fr 1fr' : '1fr', gap: 24 }}>
        <div>
          {tab === 'scanner' && (
            <div className="card" style={{ overflow: 'hidden' }}>
              <div style={{ padding: '20px 20px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontWeight: 800 }}>Cámara QR</h3>
                <button
                  className={`btn btn-sm ${scanning ? 'btn-danger' : 'btn-primary'}`}
                  onClick={() => { setScanning(s => !s); setLastResult(null); }}
                  disabled={processing}
                >
                  {scanning ? <><X size={14} /> Detener</> : <><Camera size={14} /> Activar cámara</>}
                </button>
              </div>
              <div style={{ padding: 20 }}>
                {scanning ? (
                  <div style={{ borderRadius: 12, overflow: 'hidden' }}>
                    <ScannerComponent onScan={handleScan} onError={() => setScanning(false)} elementId={scannerId} />
                  </div>
                ) : (
                  <div style={{
                    height: 280, background: 'var(--bg-elevated)', borderRadius: 12,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    gap: 12, color: 'var(--text-muted)', border: '2px dashed var(--border)'
                  }}>
                    <Camera size={48} style={{ opacity: 0.3 }} />
                    <p style={{ fontSize: 14 }}>Activa la cámara para escanear</p>
                  </div>
                )}
                {processing && (
                  <div style={{ textAlign: 'center', marginTop: 16, color: 'var(--text-secondary)', fontSize: 14 }}>
                    Verificando QR...
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'manual' && (
            <div className="card" style={{ padding: 28 }}>
              <h3 style={{ fontWeight: 800, marginBottom: 16 }}>Ingresar QR manualmente</h3>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 20 }}>
                Ingresa el código QR del participante si la cámara no funciona.
              </p>
              <form onSubmit={handleManual} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="input-group">
                  <label className="label">Código QR</label>
                  <input
                    className="input"
                    placeholder="Pega el código QR aquí..."
                    value={manualQR}
                    onChange={e => setManualQR(e.target.value)}
                  />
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
            <div className="card" style={{
              padding: 24,
              border: `2px solid ${lastResult._success ? 'var(--success)' : lastResult._warning ? 'var(--warning)' : 'var(--danger)'}`,
            }}>
              {lastResult._error ? (
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <XCircle size={56} color="var(--danger)" style={{ margin: '0 auto 16px' }} />
                  <h3 style={{ color: 'var(--danger)', marginBottom: 8 }}>QR Inválido</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{lastResult._error}</p>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                    {lastResult._success
                      ? <CheckCircle2 size={28} color="var(--success)" />
                      : <AlertCircle size={28} color="var(--warning)" />
                    }
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 16 }}>
                        {lastResult._success ? 'Check-in exitoso' : 'Ya registrado'}
                      </div>
                      {lastResult._warning && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{lastResult._warning}</div>}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', padding: '12px 14px' }}>
                      <div className="avatar avatar-md" style={{ background: 'var(--bg-overlay)' }}>
                        {lastResult.avatar_url
                          ? <img src={lastResult.avatar_url} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                          : <User size={20} color="var(--text-muted)" />
                        }
                      </div>
                      <div>
                        <div style={{ fontWeight: 800 }}>{lastResult.user_name}</div>
                        {lastResult.instagram && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{lastResult.instagram}</div>}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', padding: '12px 14px' }}>
                      <div style={{ width: 52, height: 52, borderRadius: 8, overflow: 'hidden', background: 'var(--bg-overlay)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {lastResult.car_image
                          ? <img src={lastResult.car_image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          : <Car size={22} color="var(--text-muted)" />
                        }
                      </div>
                      <div>
                        <div style={{ fontWeight: 800 }}>{lastResult.make} {lastResult.model} {lastResult.year}</div>
                        <span className="badge badge-accent" style={{ fontSize: 10, marginTop: 4 }}>{lastResult.category}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 10, background: 'var(--accent-subtle)', borderRadius: 'var(--radius-md)', padding: '10px 14px', fontSize: 13 }}>
                      <Clock size={14} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
                      <span style={{ color: 'var(--text-secondary)' }}>{lastResult.event_name}</span>
                    </div>
                  </div>

                  <button className="btn btn-secondary w-full" style={{ marginTop: 16 }} onClick={() => { setLastResult(null); setScanning(true); }}>
                    Escanear siguiente
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
