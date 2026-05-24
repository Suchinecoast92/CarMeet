import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/authStore';
import { api } from './services/api';
import toast from 'react-hot-toast';

import Navbar from './components/layout/Navbar';
import Home from './pages/Home';
import Carmeets from './pages/Carmeets';
import EventDetail from './pages/EventDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import ParticipantDashboard from './pages/dashboard/Participant';
import OrganizerDashboard from './pages/dashboard/Organizer';
import StaffDashboard from './pages/dashboard/Staff';
import StaffEventDashboard from './pages/dashboard/StaffEvent';
import AdminDashboard from './pages/dashboard/Admin';

function PrivateRoute({ children, roles }) {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user?.role)) return <Navigate to="/" replace />;
  return children;
}

function StaffEntry() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user, setSession, logout } = useAuthStore();

  const tokenParam = searchParams.get('token') || '';
  const [tokenInput, setTokenInput] = useState(tokenParam);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const allowedRoles = ['staff', 'organizer', 'admin', 'staff_event'];
  const hasAccess = isAuthenticated && allowedRoles.includes(user?.role);

  const redeem = async (token) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.staff.redeem({ token });
      setSession({
        token: res.token,
        user: {
          role: 'staff_event',
          name: res.staff?.label || 'Staff',
          event_id: res.staff?.event_id,
          event_name: res.staff?.event_name,
          token_id: res.staff?.token_id,
        },
      });
      toast.success('Acceso de staff activado');
      navigate(`/staff/evento/${res.staff?.event_id}`, { replace: true });
    } catch (err) {
      if (user?.role === 'staff_event') logout();
      setError(err.message || 'Token inválido');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tokenParam && !hasAccess) redeem(tokenParam);
  }, [tokenParam]);

  if (hasAccess) {
    if (user?.role === 'staff_event' && user?.event_id) {
      return <Navigate to={`/staff/evento/${user.event_id}`} replace />;
    }
    return <StaffDashboard />;
  }

  return (
    <div style={{ padding: '80px 24px', maxWidth: 560, margin: '0 auto' }}>
      <div className="card" style={{ padding: 24 }}>
        <h1 className="page-title" style={{ marginBottom: 8 }}>Acceso Staff</h1>
        <p className="page-subtitle" style={{ marginBottom: 18 }}>
          Ingresa tu token para habilitar el escáner de acceso.
        </p>

        <form onSubmit={(e) => { e.preventDefault(); if (!tokenInput.trim()) return; redeem(tokenInput.trim()); }} style={{ display:'flex', flexDirection:'column', gap:12 }}>
          <div className="input-group">
            <label className="label">Token</label>
            <input className="input" value={tokenInput} onChange={e => setTokenInput(e.target.value)} placeholder="Pega tu token aquí..." />
          </div>

          {error && (
            <div style={{ color:'var(--danger)', fontSize: 13 }}>
              {error}
            </div>
          )}

          <button className="btn btn-primary" disabled={loading || !tokenInput.trim()} type="submit">
            {loading ? 'Validando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1A1A26',
            color: '#F0F0F8',
            border: '1px solid rgba(255,255,255,0.07)',
            borderRadius: '12px',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#00D26A', secondary: '#1A1A26' } },
          error:   { iconTheme: { primary: '#FF3B5C', secondary: '#1A1A26' } },
        }}
      />
      <Navbar />
      <Routes>
        <Route path="/"        element={<Home />} />
        <Route path="/carmeets" element={<Carmeets />} />
        <Route path="/evento/:id" element={<EventDetail />} />
        <Route path="/login"   element={<Login />} />
        <Route path="/registro" element={<Register />} />

        <Route path="/dashboard" element={
          <PrivateRoute roles={['participant']}>
            <ParticipantDashboard />
          </PrivateRoute>
        } />
        <Route path="/organizador" element={
          <PrivateRoute roles={['organizer', 'admin']}>
            <OrganizerDashboard />
          </PrivateRoute>
        } />
        <Route path="/staff" element={<StaffEntry />} />
        <Route path="/staff/evento/:id" element={
          <PrivateRoute roles={['staff_event', 'staff', 'organizer', 'admin']}>
            <StaffEventDashboard />
          </PrivateRoute>
        } />
        <Route path="/admin" element={
          <PrivateRoute roles={['admin']}>
            <AdminDashboard />
          </PrivateRoute>
        } />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
