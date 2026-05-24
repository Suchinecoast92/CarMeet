import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Car, Mail, Lock, User, Eye, EyeOff, ArrowRight, CheckCircle, Clock } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

export default function Register() {
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', role: searchParams.get('role') || 'participant' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [showPendingModal, setShowPendingModal] = useState(false);
  const { register } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    const roleParam = searchParams.get('role');
    if (roleParam && (roleParam === 'participant' || roleParam === 'organizer')) {
      setForm(f => ({ ...f, role: roleParam }));
    }
  }, [searchParams]);

  const validate = () => {
    const e = {};
    if (!form.name.trim())     e.name = 'El nombre es requerido';
    if (!form.email)           e.email = 'El correo es requerido';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Correo inválido';
    if (!form.password)        e.password = 'La contraseña es requerida';
    else if (form.password.length < 8) e.password = 'Mínimo 8 caracteres';
    else if (!/[A-Z]/.test(form.password)) e.password = 'Debe contener al menos una mayúscula';
    else if (!/[a-z]/.test(form.password)) e.password = 'Debe contener al menos una minúscula';
    else if (!/[0-9]/.test(form.password)) e.password = 'Debe contener al menos un número';
    if (form.password !== form.confirm) e.confirm = 'Las contraseñas no coinciden';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const data = await register(form.name.trim(), form.email, form.password, form.role);
      
      if (data.user?.role === 'organizer' && !data.user.is_approved) {
        setShowPendingModal(true);
      } else if (data.token) {
        toast.success(`¡Bienvenido a CarMeet MX, ${data.user.name.split(' ')[0]}!`);
        navigate('/dashboard');
      } else {
        toast.success('¡Registro exitoso!');
        navigate('/login');
      }
    } catch (err) {
      toast.error(err.message || 'Error al registrarse');
    } finally {
      setLoading(false);
    }
  };

  const passwordStrength = () => {
    const p = form.password;
    if (!p) return 0;
    let score = 0;
    if (p.length >= 8)   score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    return score;
  };

  const strength = passwordStrength();
  const strengthColors = ['', 'var(--danger)', 'var(--warning)', 'var(--info)', 'var(--success)'];
  const strengthLabels = ['', 'Débil', 'Regular', 'Buena', 'Fuerte'];


  return (
    <div className="auth-container" style={{
      minHeight: 'calc(100vh - 64px)', display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '40px 24px',
      background: 'radial-gradient(circle at 50% 0%, rgba(75,0,130,0.05), transparent 60%)'
    }}>
      <div style={{ width: '100%', maxWidth: 480 }}>
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <Car size={32} color="var(--accent)" />
          </div>
          <h1 className="auth-title" style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Crea tu cuenta</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>Únete a la comunidad automotriz de México</p>
        </div>

        <div className="card-glass auth-card" style={{ padding: 36 }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Role Selection */}
            <div className="input-group">
              <label className="label">¿Cómo quieres participar?</label>
              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  type="button"
                  className={`btn ${form.role === 'participant' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1, padding: 12 }}
                  onClick={() => setForm(f => ({ ...f, role: 'participant' }))}
                >
                  <Car size={16} style={{ marginRight: 8 }} />
                  Participante
                </button>
                <button
                  type="button"
                  className={`btn ${form.role === 'organizer' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1, padding: 12 }}
                  onClick={() => setForm(f => ({ ...f, role: 'organizer' }))}
                >
                  <CheckCircle size={16} style={{ marginRight: 8 }} />
                  Organizador
                </button>
              </div>
              {form.role === 'organizer' && (
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
                  ⚠️ Las cuentas de organizador requieren aprobación de un administrador antes de poder crear eventos.
                </p>
              )}
            </div>

            {/* Name */}
            <div className="input-group">
              <label className="label">Nombre completo</label>
              <div style={{ position: 'relative' }}>
                <User size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                <input type="text" className={`input ${errors.name ? 'input-error' : ''}`}
                  style={{ paddingLeft: 42 }} placeholder="Tu nombre"
                  value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              {errors.name && <span className="error-msg">{errors.name}</span>}
            </div>

            {/* Email */}
            <div className="input-group">
              <label className="label">Correo electrónico</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                <input type="email" className={`input ${errors.email ? 'input-error' : ''}`}
                  style={{ paddingLeft: 42 }} placeholder="tu@correo.com"
                  value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              {errors.email && <span className="error-msg">{errors.email}</span>}
            </div>

            {/* Password */}
            <div className="input-group">
              <label className="label">Contraseña</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                <input type={showPass ? 'text' : 'password'} className={`input ${errors.password ? 'input-error' : ''}`}
                  style={{ paddingLeft: 42, paddingRight: 44 }} placeholder="Mínimo 8 caracteres"
                  value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
                <button type="button" onClick={() => setShowPass(!showPass)} style={{
                  position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0
                }}>
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {form.password && (
                <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
                  {[1,2,3,4].map(i => (
                    <div key={i} style={{
                      flex: 1, height: 3, borderRadius: 2,
                      background: strength >= i ? strengthColors[strength] : 'var(--bg-overlay)',
                      transition: 'background 0.3s'
                    }} />
                  ))}
                  <span style={{ fontSize: 11, color: strengthColors[strength], marginLeft: 8, whiteSpace: 'nowrap' }}>
                    {strengthLabels[strength]}
                  </span>
                </div>
              )}
              {errors.password && <span className="error-msg">{errors.password}</span>}
            </div>

            {/* Confirm */}
            <div className="input-group">
              <label className="label">Confirmar contraseña</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                <input type={showPass ? 'text' : 'password'} className={`input ${errors.confirm ? 'input-error' : ''}`}
                  style={{ paddingLeft: 42 }} placeholder="Repite tu contraseña"
                  value={form.confirm} onChange={e => setForm(f => ({ ...f, confirm: e.target.value }))} />
              </div>
              {errors.confirm && <span className="error-msg">{errors.confirm}</span>}
            </div>

            <button type="submit" className="btn btn-primary" style={{ marginTop: 4 }} disabled={loading}>
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                  </svg>
                  Creando cuenta...
                </span>
              ) : <>Crear mi cuenta <ArrowRight size={16} /></>}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: 24, color: 'var(--text-secondary)', fontSize: 14 }}>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>Iniciar sesión</Link>
        </p>
      </div>

      {/* Pending Approval Modal */}
      {showPendingModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 20
        }}>
          <div style={{
            background: 'var(--bg-base)',
            borderRadius: 16,
            padding: 40,
            maxWidth: 500,
            width: '100%',
            textAlign: 'center',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)'
          }}>
            <div style={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: 'var(--warning-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 24px'
            }}>
              <Clock size={40} color="var(--warning)" />
            </div>
            <h2 style={{ fontSize: 28, fontWeight: 800, marginBottom: 16, color: 'var(--text-primary)' }}>
              ¡Registro Exitoso!
            </h2>
            <p style={{ fontSize: 16, color: 'var(--text-secondary)', marginBottom: 24, lineHeight: 1.6 }}>
              Tu cuenta de organizador ha sido creada correctamente. Sin embargo, requiere <strong>aprobación de un administrador</strong> antes de que puedas crear eventos.
            </p>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 32 }}>
              Recibirás una notificación cuando tu cuenta sea aprobada. Mientras tanto, puedes iniciar sesión para ver el estado de tu cuenta.
            </p>
            <button
              onClick={() => {
                setShowPendingModal(false);
                navigate('/login');
              }}
              className="btn btn-primary"
              style={{ width: '100%', padding: 14, fontSize: 16 }}
            >
              Entendido, ir a iniciar sesión
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
