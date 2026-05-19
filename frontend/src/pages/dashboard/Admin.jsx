import { useState, useEffect } from 'react';
import { Users, Shield, CheckCircle2, Ban, BarChart3, Calendar, Car } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import toast from 'react-hot-toast';

const ROLE_BADGES = {
  admin:       'badge-danger',
  organizer:   'badge-warning',
  staff:       'badge-info',
  participant: 'badge-default',
};

export default function AdminDashboard() {
  const { user } = useAuthStore();
  const [tab, setTab]     = useState('users');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadUsers = () => {
    setLoading(true);
    api.users.all().then(d => { setUsers(d); setLoading(false); }).catch(() => setLoading(false));
  };

  useEffect(() => { loadUsers(); }, []);

  const handleBlock = async (id, name) => {
    if (!confirm(`¿Bloquear a ${name}?`)) return;
    try { await api.users.block(id); toast.success('Usuario bloqueado'); loadUsers(); }
    catch (err) { toast.error(err.message); }
  };

  const handleRoleChange = async (id, newRole) => {
    try { await api.users.changeRole(id, newRole); toast.success('Rol actualizado'); loadUsers(); }
    catch (err) { toast.error(err.message); }
  };

  const stats = {
    total:        users.length,
    admins:       users.filter(u => u.role === 'admin').length,
    organizers:   users.filter(u => u.role === 'organizer').length,
    staff:        users.filter(u => u.role === 'staff').length,
    participants: users.filter(u => u.role === 'participant').length,
    blocked:      users.filter(u => !u.is_active).length,
  };

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div style={{ padding:'0 12px 16px', borderBottom:'1px solid var(--border)', marginBottom:8 }}>
          <div className="avatar avatar-md" style={{ marginBottom:10 }}>{user?.name?.[0]?.toUpperCase()}</div>
          <div style={{ fontWeight:700, fontSize:15 }}>{user?.name}</div>
          <span className="badge badge-danger" style={{ marginTop:8 }}>Admin</span>
        </div>
        <span className="sidebar-label">Administración</span>
        {[
          { key:'users',   label:'Usuarios',    icon:<Users size={16}/> },
          { key:'overview',label:'Resumen',     icon:<BarChart3 size={16}/> },
        ].map(t => (
          <button key={t.key} className={`sidebar-link ${tab===t.key?'active':''}`} onClick={()=>setTab(t.key)}>
            {t.icon} {t.label}
          </button>
        ))}
      </aside>

      <main className="dashboard-content">
        {/* Overview Tab */}
        {tab === 'overview' && (
          <div>
            <div className="page-header">
              <h1 className="page-title">Resumen global</h1>
              <p className="page-subtitle">Estadísticas de la plataforma</p>
            </div>
            <div className="stats-grid" style={{ marginBottom:32 }}>
              {[
                { label:'Usuarios totales',  value: stats.total,        icon:<Users size={20}/>,    color:'var(--info)',    bg:'var(--info-subtle)' },
                { label:'Organizadores',     value: stats.organizers,   icon:<Calendar size={20}/>, color:'var(--warning)', bg:'var(--warning-subtle)' },
                { label:'Staff activo',      value: stats.staff,        icon:<Shield size={20}/>,   color:'var(--accent)',  bg:'var(--accent-subtle)' },
                { label:'Participantes',     value: stats.participants, icon:<Car size={20}/>,      color:'var(--success)', bg:'var(--success-subtle)' },
                { label:'Bloqueados',        value: stats.blocked,      icon:<Ban size={20}/>,      color:'var(--danger)',  bg:'var(--danger-subtle)' },
              ].map((s,i) => (
                <div key={i} className="stat-card">
                  <div className="stat-icon" style={{ background:s.bg, color:s.color }}>{s.icon}</div>
                  <div className="stat-value" style={{ color:s.color }}>{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              ))}
            </div>
            <div className="card" style={{ padding:24 }}>
              <h3 style={{ fontWeight:700, marginBottom:16 }}>Distribución de roles</h3>
              {['participant','organizer','staff','admin'].map(role => {
                const count = users.filter(u=>u.role===role).length;
                const pct   = stats.total ? Math.round((count/stats.total)*100) : 0;
                return (
                  <div key={role} style={{ marginBottom:14 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                      <span style={{ fontSize:13, textTransform:'capitalize', color:'var(--text-secondary)' }}>{role}</span>
                      <span style={{ fontSize:13, fontWeight:700 }}>{count} ({pct}%)</span>
                    </div>
                    <div style={{ height:6, background:'var(--bg-overlay)', borderRadius:99 }}>
                      <div style={{ height:'100%', width:`${pct}%`, background:'var(--gradient-accent)', borderRadius:99, transition:'width 0.8s' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Users Tab */}
        {tab === 'users' && (
          <div>
            <div className="page-header">
              <h1 className="page-title">Gestión de usuarios</h1>
              <p className="page-subtitle">{users.length} usuarios registrados</p>
            </div>

            {loading ? (
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {[1,2,3,4,5].map(i=><div key={i} className="skeleton" style={{ height:64, borderRadius:10 }}/>)}
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Usuario</th>
                      <th>Correo</th>
                      <th>Rol</th>
                      <th>Estado</th>
                      <th>Registro</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.id}>
                        <td>
                          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                            <div className="avatar avatar-sm" style={{ width:34,height:34,fontSize:13 }}>
                              {u.avatar_url
                                ? <img src={u.avatar_url} style={{ width:'100%',height:'100%',objectFit:'cover',borderRadius:'50%' }}/>
                                : u.name[0].toUpperCase()}
                            </div>
                            <span style={{ fontWeight:600, fontSize:14, color:'var(--text-primary)' }}>{u.name}</span>
                          </div>
                        </td>
                        <td style={{ fontSize:13 }}>{u.email}</td>
                        <td>
                          <select
                            value={u.role}
                            onChange={e => handleRoleChange(u.id, e.target.value)}
                            style={{ background:'var(--bg-elevated)', border:'1px solid var(--border)', color:'var(--text-primary)', padding:'4px 8px', borderRadius:6, fontSize:12, cursor:'pointer' }}
                          >
                            {['participant','organizer','staff','admin'].map(r=><option key={r}>{r}</option>)}
                          </select>
                        </td>
                        <td>
                          {u.is_active
                            ? <span className="badge badge-success"><CheckCircle2 size={10}/> Activo</span>
                            : <span className="badge badge-danger"><Ban size={10}/> Bloqueado</span>}
                        </td>
                        <td style={{ fontSize:12 }}>{new Date(u.created_at).toLocaleDateString('es-MX')}</td>
                        <td>
                          {u.is_active && u.id !== user?.id && (
                            <button className="btn btn-danger btn-sm" onClick={()=>handleBlock(u.id, u.name)}>
                              <Ban size={12}/> Bloquear
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
