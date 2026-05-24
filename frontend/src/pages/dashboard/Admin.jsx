import { useState, useEffect } from 'react';
import { Users, Shield, CheckCircle2, Ban, BarChart3, Calendar, Car, Search, X, Edit2, Trash2, Unlock, Check, Clock } from 'lucide-react';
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
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [userEvents, setUserEvents] = useState([]);
  const [userCars, setUserCars] = useState([]);
  const [loadingUserDetails, setLoadingUserDetails] = useState(false);

  const loadUsers = () => {
    setLoading(true);
    const params = {};
    if (searchTerm) params.search = searchTerm;
    if (roleFilter) params.role = roleFilter;
    if (statusFilter) params.status = statusFilter;
    
    api.users.all(params).then(d => { setUsers(d); setLoading(false); }).catch(() => setLoading(false));
  };

  useEffect(() => { loadUsers(); }, [searchTerm, roleFilter, statusFilter]);

  // Auto-refresh cada 30 segundos para actualizaciones en tiempo real
  useEffect(() => {
    const interval = setInterval(() => {
      loadUsers();
    }, 30000);
    return () => clearInterval(interval);
  }, [searchTerm, roleFilter, statusFilter]);

  const handleBlock = async (id, name) => {
    if (!confirm(`¿Bloquear a ${name}?`)) return;
    try { await api.users.block(id); toast.success('Usuario bloqueado'); loadUsers(); }
    catch (err) { toast.error(err.message); }
  };

  const handleUnblock = async (id, name) => {
    if (!confirm(`¿Desbloquear a ${name}?`)) return;
    try { await api.users.unblock(id); toast.success('Usuario desbloqueado'); loadUsers(); }
    catch (err) { toast.error(err.message); }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`¿Eliminar a ${name}? Esta acción no se puede deshacer.`)) return;
    try { await api.users.delete(id); toast.success('Usuario eliminado'); loadUsers(); }
    catch (err) { toast.error(err.message); }
  };

  const handleRoleChange = async (id, newRole) => {
    try { await api.users.changeRole(id, newRole); toast.success('Rol actualizado'); loadUsers(); }
    catch (err) { toast.error(err.message); }
  };

  const handleViewUser = async (id) => {
    try {
      setLoadingUserDetails(true);
      const userData = await api.users.get(id);
      setSelectedUser(userData);
      setEditForm(userData);
      setIsEditing(false);
      
      // Load events if organizer
      if (userData.role === 'organizer') {
        const events = await api.users.events(id);
        setUserEvents(events);
      } else {
        setUserEvents([]);
      }
      
      // Load cars if participant
      if (userData.role === 'participant') {
        const cars = await api.users.cars(id);
        setUserCars(cars);
      } else {
        setUserCars([]);
      }
    } catch (err) { 
      toast.error(err.message); 
    }
    finally { setLoadingUserDetails(false); }
  };

  const handleDeleteEvent = async (eventId, eventName) => {
    if (!confirm(`¿Eliminar el evento "${eventName}"? Esta acción no se puede deshacer.`)) return;
    try {
      await api.events.delete(eventId);
      toast.success('Evento eliminado');
      // Reload events
      if (selectedUser?.role === 'organizer') {
        const events = await api.users.events(selectedUser.id);
        setUserEvents(events);
      }
    } catch (err) { toast.error(err.message); }
  };

  const handleDeleteCar = async (carId, carName) => {
    if (!confirm(`¿Eliminar el auto "${carName}"? Esta acción no se puede deshacer.`)) return;
    try {
      await api.cars.delete(carId);
      toast.success('Auto eliminado');
      // Reload cars
      if (selectedUser?.role === 'participant') {
        const cars = await api.users.cars(selectedUser.id);
        setUserCars(cars);
      }
    } catch (err) { toast.error(err.message); }
  };

  const handleApproveOrganizer = async (id, name) => {
    try {
      await api.users.approve(id);
      toast.success('Organizador aprobado');
      loadUsers();
    } catch (err) { toast.error(err.message); }
  };

  const handleRejectOrganizer = async (id, name) => {
    if (!confirm(`¿Rechazar a ${name}?`)) return;
    try {
      await api.users.reject(id);
      toast.success('Organizador rechazado');
      loadUsers();
    } catch (err) { toast.error(err.message); }
  };

  const handleSaveUser = async () => {
    try {
      await api.users.update(selectedUser.id, editForm);
      toast.success('Usuario actualizado');
      setSelectedUser(null);
      loadUsers();
    } catch (err) { toast.error(err.message); }
  };

  const stats = {
    total:        users.length,
    admins:       users.filter(u => u.role === 'admin').length,
    organizers:   users.filter(u => u.role === 'organizer').length,
    pendingOrganizers: users.filter(u => u.role === 'organizer' && !u.is_approved).length,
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
          { key:'users',       label:'Usuarios',       icon:<Users size={16}/> },
          { key:'organizers', label:'Organizadores', icon:<Calendar size={16}/>, badge: stats.pendingOrganizers > 0 ? stats.pendingOrganizers : null },
          { key:'overview',   label:'Resumen',        icon:<BarChart3 size={16}/> },
        ].map(t => (
          <button key={t.key} className={`sidebar-link ${tab===t.key?'active':''}`} onClick={()=>setTab(t.key)} style={{ position: 'relative' }}>
            {t.icon} {t.label}
            {t.badge && (
              <span style={{
                position: 'absolute',
                right: 8,
                background: 'var(--danger)',
                color: 'white',
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 6px',
                borderRadius: 10,
                minWidth: 18,
                textAlign: 'center'
              }}>
                {t.badge}
              </span>
            )}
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

            {/* Filters */}
            <div className="card" style={{ padding: 16, marginBottom: 24 }}>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ position: 'relative' }}>
                    <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                      className="input"
                      placeholder="Buscar por nombre o email..."
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      style={{ paddingLeft: 40 }}
                    />
                    {searchTerm && (
                      <button
                        onClick={() => setSearchTerm('')}
                        style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                </div>
                <select
                  className="input"
                  value={roleFilter}
                  onChange={e => setRoleFilter(e.target.value)}
                  style={{ width: 150 }}
                >
                  <option value="">Todos los roles</option>
                  <option value="admin">Admin</option>
                  <option value="organizer">Organizador</option>
                  <option value="staff">Staff</option>
                  <option value="participant">Participante</option>
                </select>
                <select
                  className="input"
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  style={{ width: 150 }}
                >
                  <option value="">Todos los estados</option>
                  <option value="active">Activos</option>
                  <option value="blocked">Bloqueados</option>
                </select>
              </div>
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
                          <div style={{ display:'flex', alignItems:'center', gap:10, cursor: 'pointer' }} onClick={() => handleViewUser(u.id)}>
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
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => handleViewUser(u.id)} title="Ver detalles">
                              <Edit2 size={14} />
                            </button>
                            {u.is_active ? (
                              u.id !== user?.id && (
                                <button className="btn btn-danger btn-sm" onClick={()=>handleBlock(u.id, u.name)} title="Bloquear">
                                  <Ban size={12}/>
                                </button>
                              )
                            ) : (
                              <button className="btn btn-secondary btn-sm" onClick={()=>handleUnblock(u.id, u.name)} title="Desbloquear">
                                <Unlock size={12}/>
                              </button>
                            )}
                            {u.id !== user?.id && (
                              <button className="btn btn-danger btn-sm" onClick={()=>handleDelete(u.id, u.name)} title="Eliminar">
                                <Trash2 size={12}/>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Organizers Tab */}
        {tab === 'organizers' && (
          <div>
            <div className="page-header">
              <h1 className="page-title">Gestión de organizadores</h1>
              <p className="page-subtitle">{users.filter(u => u.role === 'organizer').length} organizadores registrados</p>
            </div>

            {/* Filters */}
            <div className="card" style={{ padding: 16, marginBottom: 24 }}>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ position: 'relative' }}>
                    <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                      className="input"
                      placeholder="Buscar por nombre o email..."
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      style={{ paddingLeft: 40 }}
                    />
                    {searchTerm && (
                      <button
                        onClick={() => setSearchTerm('')}
                        style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                </div>
                <select
                  className="input"
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  style={{ width: 150 }}
                >
                  <option value="">Todos los estados</option>
                  <option value="active">Activos</option>
                  <option value="blocked">Bloqueados</option>
                </select>
              </div>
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
                      <th>Organizador</th>
                      <th>Correo</th>
                      <th>Estado</th>
                      <th>Aprobación</th>
                      <th>Registro</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.filter(u => u.role === 'organizer').map(u => (
                      <tr key={u.id}>
                        <td>
                          <div style={{ display:'flex', alignItems:'center', gap:10, cursor: 'pointer' }} onClick={() => handleViewUser(u.id)}>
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
                          {u.is_active
                            ? <span className="badge badge-success"><CheckCircle2 size={10}/> Activo</span>
                            : <span className="badge badge-danger"><Ban size={10}/> Bloqueado</span>}
                        </td>
                        <td>
                          {u.is_approved
                            ? <span className="badge badge-success"><CheckCircle2 size={10}/> Aprobado</span>
                            : <span className="badge badge-warning"><Clock size={10}/> Pendiente</span>}
                        </td>
                        <td style={{ fontSize:12 }}>{new Date(u.created_at).toLocaleDateString('es-MX')}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => handleViewUser(u.id)} title="Ver detalles">
                              <Edit2 size={14} />
                            </button>
                            {!u.is_approved ? (
                              <button className="btn btn-success btn-sm" onClick={()=>handleApproveOrganizer(u.id, u.name)} title="Aprobar">
                                <Check size={12}/>
                              </button>
                            ) : (
                              <button className="btn btn-warning btn-sm" onClick={()=>handleRejectOrganizer(u.id, u.name)} title="Rechazar">
                                <X size={12}/>
                              </button>
                            )}
                            {u.is_active ? (
                              <button className="btn btn-danger btn-sm" onClick={()=>handleBlock(u.id, u.name)} title="Bloquear">
                                <Ban size={12}/>
                              </button>
                            ) : (
                              <button className="btn btn-secondary btn-sm" onClick={()=>handleUnblock(u.id, u.name)} title="Desbloquear">
                                <Unlock size={12}/>
                              </button>
                            )}
                            <button className="btn btn-danger btn-sm" onClick={()=>handleDelete(u.id, u.name)} title="Eliminar">
                              <Trash2 size={12}/>
                            </button>
                          </div>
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

      {/* User Details Modal */}
      {selectedUser && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="card" style={{ maxWidth: 600, width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700 }}>Detalles de usuario</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelectedUser(null)}>
                <X size={20} />
              </button>
            </div>

            {isEditing ? (
              <form onSubmit={e => { e.preventDefault(); handleSaveUser(); }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                  <div className="avatar avatar-lg">
                    {editForm.avatar_url ? <img src={editForm.avatar_url} style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'50%'}} /> : editForm.name?.[0]?.toUpperCase()}
                  </div>
                  <div className="input-group" style={{ flex: 1, margin: 0 }}>
                    <label className="label">Cambiar foto (URL)</label>
                    <input className="input" value={editForm.avatar_url || ''} onChange={e => setEditForm({...editForm, avatar_url: e.target.value})} />
                  </div>
                </div>
                
                <div className="input-group">
                  <label className="label">Nombre completo *</label>
                  <input className="input" value={editForm.name || ''} onChange={e => setEditForm({...editForm, name: e.target.value})} />
                </div>
                
                <div className="input-group">
                  <label className="label">Email *</label>
                  <input className="input" type="email" value={editForm.email || ''} onChange={e => setEditForm({...editForm, email: e.target.value})} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div className="input-group">
                    <label className="label">Estado (Ubicación)</label>
                    <input className="input" value={editForm.state || ''} onChange={e => setEditForm({...editForm, state: e.target.value})} />
                  </div>
                  <div className="input-group">
                    <label className="label">Ciudad o Municipio</label>
                    <input className="input" value={editForm.city || ''} onChange={e => setEditForm({...editForm, city: e.target.value})} />
                  </div>
                </div>
                
                <div className="input-group">
                  <label className="label">Club de Autos / Crew</label>
                  <input className="input" value={editForm.club || ''} onChange={e => setEditForm({...editForm, club: e.target.value})} />
                </div>
                
                <div className="input-group">
                  <label className="label">Bio / Sobre mí</label>
                  <textarea className="input" rows={3} value={editForm.bio || ''} onChange={e => setEditForm({...editForm, bio: e.target.value})} />
                </div>

                <div className="input-group">
                  <label className="label">Usuario de Instagram</label>
                  <input className="input" value={editForm.instagram || ''} onChange={e => setEditForm({...editForm, instagram: e.target.value})} />
                </div>
                <div className="input-group">
                  <label className="label">Usuario de TikTok</label>
                  <input className="input" value={editForm.tiktok || ''} onChange={e => setEditForm({...editForm, tiktok: e.target.value})} />
                </div>
                <div className="input-group">
                  <label className="label">Enlace de Facebook</label>
                  <input className="input" value={editForm.facebook || ''} onChange={e => setEditForm({...editForm, facebook: e.target.value})} />
                </div>

                <div className="input-group">
                  <label className="label">Estado de cuenta</label>
                  <select className="input" value={editForm.is_active ? '1' : '0'} onChange={e => setEditForm({...editForm, is_active: e.target.value === '1'})}>
                    <option value="1">Activo</option>
                    <option value="0">Bloqueado</option>
                  </select>
                </div>

                <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                  <button type="button" className="btn btn-secondary flex-1" onClick={() => setIsEditing(false)}>Cancelar</button>
                  <button type="submit" className="btn btn-primary flex-1">Guardar cambios</button>
                </div>
              </form>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
                  <div className="avatar avatar-lg">
                    {selectedUser.avatar_url ? <img src={selectedUser.avatar_url} style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'50%'}} /> : selectedUser.name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 700 }}>{selectedUser.name}</div>
                    <div style={{ color: 'var(--text-secondary)' }}>{selectedUser.email}</div>
                    <span className={`badge ${ROLE_BADGES[selectedUser.role] || 'badge-default'}`} style={{ marginTop: 8 }}>{selectedUser.role}</span>
                    {selectedUser.is_active
                      ? <span className="badge badge-success" style={{ marginLeft: 8 }}>Activo</span>
                      : <span className="badge badge-danger" style={{ marginLeft: 8 }}>Bloqueado</span>
                    }
                  </div>
                </div>
                <div className="divider" style={{ margin: '16px 0' }} />
                <div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>ID de usuario</div>
                  <div style={{ fontWeight: 500 }}>{selectedUser.id}</div>
                </div>
                <div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Fecha de registro</div>
                  <div style={{ fontWeight: 500 }}>{new Date(selectedUser.created_at).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
                </div>
                <div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Ubicación</div>
                  <div style={{ fontWeight: 500 }}>{selectedUser.state && selectedUser.city ? `${selectedUser.city}, ${selectedUser.state}` : selectedUser.state || selectedUser.city || 'No especificado'}</div>
                </div>
                {selectedUser.club && (
                  <div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Club / Crew</div>
                    <div style={{ fontWeight: 500 }}>{selectedUser.club}</div>
                  </div>
                )}
                {selectedUser.bio && (
                  <div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Bio</div>
                    <div style={{ fontWeight: 500 }}>{selectedUser.bio}</div>
                  </div>
                )}
                <div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Redes Sociales</div>
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    {selectedUser.instagram && <span className="badge badge-accent">Instagram: {selectedUser.instagram}</span>}
                    {selectedUser.tiktok && <span className="badge badge-accent">TikTok: {selectedUser.tiktok}</span>}
                    {selectedUser.facebook && <span className="badge badge-accent">Facebook</span>}
                    {!selectedUser.instagram && !selectedUser.tiktok && !selectedUser.facebook && <span style={{ color: 'var(--text-muted)' }}>No especificado</span>}
                  </div>
                </div>

                {/* Events Section for Organizers */}
                {selectedUser.role === 'organizer' && (
                  <div>
                    <div className="divider" style={{ margin: '16px 0' }} />
                    <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Eventos ({userEvents.length})</div>
                    {loadingUserDetails ? (
                      <div className="skeleton" style={{ height: 40, borderRadius: 8 }} />
                    ) : !Array.isArray(userEvents) || userEvents.length === 0 ? (
                      <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>No tiene eventos creados</div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {userEvents.map(ev => (
                          <div key={ev.id} className="card" style={{ padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 14 }}>{ev.name}</div>
                              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                                {new Date(ev.event_date).toLocaleDateString('es-MX')} • {ev.location}
                              </div>
                            </div>
                            <button 
                              className="btn btn-danger btn-sm" 
                              onClick={() => handleDeleteEvent(ev.id, ev.name)}
                              title="Eliminar evento"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Cars Section for Participants */}
                {selectedUser.role === 'participant' && (
                  <div>
                    <div className="divider" style={{ margin: '16px 0' }} />
                    <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Autos ({userCars.length})</div>
                    {loadingUserDetails ? (
                      <div className="skeleton" style={{ height: 40, borderRadius: 8 }} />
                    ) : !Array.isArray(userCars) || userCars.length === 0 ? (
                      <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>No tiene autos registrados</div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {userCars.map(car => (
                          <div key={car.id} className="card" style={{ padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                              {car.image_url && (
                                <img 
                                  src={car.image_url} 
                                  alt={car.model} 
                                  style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 8 }}
                                />
                              )}
                              <div>
                                <div style={{ fontWeight: 600, fontSize: 14 }}>{car.make} {car.model}</div>
                                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                                  {car.year} • {car.category}
                                </div>
                              </div>
                            </div>
                            <button 
                              className="btn btn-danger btn-sm" 
                              onClick={() => handleDeleteCar(car.id, `${car.make} ${car.model}`)}
                              title="Eliminar auto"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                  <button className="btn btn-primary flex-1" onClick={() => setIsEditing(true)}>
                    <Edit2 size={16} /> Editar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
