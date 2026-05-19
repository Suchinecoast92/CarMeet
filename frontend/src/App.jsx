import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/authStore';

import Navbar from './components/layout/Navbar';
import Home from './pages/Home';
import EventDetail from './pages/EventDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import ParticipantDashboard from './pages/dashboard/Participant';
import OrganizerDashboard from './pages/dashboard/Organizer';
import StaffDashboard from './pages/dashboard/Staff';
import AdminDashboard from './pages/dashboard/Admin';

function PrivateRoute({ children, roles }) {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user?.role)) return <Navigate to="/" replace />;
  return children;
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
        <Route path="/staff" element={
          <PrivateRoute roles={['staff', 'organizer', 'admin']}>
            <StaffDashboard />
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
