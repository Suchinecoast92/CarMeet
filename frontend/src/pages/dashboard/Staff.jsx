import { useState, useEffect, useRef } from 'react';
import { Camera, CheckCircle2, XCircle, User, Car, Clock, QrCode, X, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import toast from 'react-hot-toast';
import { Html5QrcodeScanner } from 'html5-qrcode';

function ScannerComponent({ onScan }) {
  const scannerRef = useRef(null);
  const instanceRef = useRef(null);

  useEffect(() => {
    if (!scannerRef.current) return;
    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1 },
      false
    );
    instanceRef.current = scanner;
    scanner.render(
      (text) => { onScan(text); },
      (err)  => {}
    );
    return () => { instanceRef.current?.clear().catch(() => {}); };
  }, []);

  return <div id="qr-reader" ref={scannerRef} style={{ width: '100%' }} />;
}

export default function StaffDashboard() {
  const { user } = useAuthStore();
  const [tab, setTab] = useState('scanner');
  const [scanning, setScanning] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [manualQR, setManualQR] = useState('');

  const handleScan = async (qrCode) => {
    if (processing) return;
    setScanning(false);
    setProcessing(true);
    try {
      const result = await api.checkins.checkin({ qr_code: qrCode });
      if (result.warning) {
        toast('⚠️ ' + result.warning, { icon: '⚠️' });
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
    }
  };

  const handleManual = async (e) => {
    e.preventDefault();
    if (!manualQR.trim()) return;
    await handleScan(manualQR.trim());
    setManualQR('');
  };

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div style={{ padding:'0 12px 16px', borderBottom:'1px solid var(--border)', marginBottom:8 }}>
          <div className="avatar avatar-md" style={{ marginBottom:10 }}>
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div style={{ fontWeight:700, fontSize:15 }}>{user?.name}</div>
          <span className="badge badge-info" style={{ marginTop:8 }}>Staff</span>
        </div>
        <span className="sidebar-label">Herramientas</span>
        {[
          { key: 'scanner', label: 'Escáner QR', icon: <Camera size={16} /> },
          { key: 'manual',  label: 'QR Manual',  icon: <QrCode size={16} /> },
        ].map(t => (
          <button key={t.key} className={`sidebar-link ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
            {t.icon} {t.label}
          </button>
        ))}
      </aside>

      <main className="dashboard-content">
        <div className="page-header">
          <h1 className="page-title">Control de acceso</h1>
          <p className="page-subtitle">Escanea los QR de los participantes para registrar su ingreso</p>
        </div>

        <div style={{ display:'grid', gridTemplateColumns: lastResult ? '1fr 1fr' : '1fr', gap:24, maxWidth:900 }}>
          {/* Scanner */}
          <div>
            {tab === 'scanner' && (
              <div className="card" style={{ overflow:'hidden' }}>
                <div style={{ padding:'20px 20px 0', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <h3 style={{ fontWeight:700 }}>Cámara QR</h3>
                  <button
                    className={`btn btn-sm ${scanning ? 'btn-danger' : 'btn-primary'}`}
                    onClick={() => { setScanning(!scanning); setLastResult(null); }}
                    disabled={processing}
                  >
                    {scanning ? <><X size={14}/> Detener</> : <><Camera size={14}/> Activar cámara</>}
                  </button>
                </div>
                <div style={{ padding:20 }}>
                  {scanning ? (
                    <div style={{ borderRadius:12, overflow:'hidden' }}>
                      <ScannerComponent onScan={handleScan} />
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

          {/* Result */}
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
                      {/* Participant */}
                      <div style={{ display:'flex', alignItems:'center', gap:12, background:'var(--bg-elevated)', borderRadius:'var(--radius-md)', padding:'12px 14px' }}>
                        <div className="avatar avatar-md" style={{ background:'var(--bg-overlay)' }}>
                          {lastResult.avatar_url ? <img src={lastResult.avatar_url} style={{ width:'100%',height:'100%',objectFit:'cover',borderRadius:'50%' }} /> : <User size={20} color="var(--text-muted)" />}
                        </div>
                        <div>
                          <div style={{ fontWeight:700 }}>{lastResult.user_name}</div>
                          {lastResult.instagram && <div style={{ fontSize:12, color:'var(--text-muted)' }}>@{lastResult.instagram}</div>}
                        </div>
                      </div>

                      {/* Car */}
                      <div style={{ display:'flex', alignItems:'center', gap:12, background:'var(--bg-elevated)', borderRadius:'var(--radius-md)', padding:'12px 14px' }}>
                        <div style={{ width:52, height:52, borderRadius:8, overflow:'hidden', background:'var(--bg-overlay)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                          {lastResult.car_image ? <img src={lastResult.car_image} style={{ width:'100%',height:'100%',objectFit:'cover' }} /> : <Car size={22} color="var(--text-muted)" />}
                        </div>
                        <div>
                          <div style={{ fontWeight:700 }}>{lastResult.make} {lastResult.model} {lastResult.year}</div>
                          <span className="badge badge-accent" style={{ fontSize:10, marginTop:4 }}>{lastResult.category}</span>
                        </div>
                      </div>

                      {/* Event */}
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
      </main>
    </div>
  );
}
