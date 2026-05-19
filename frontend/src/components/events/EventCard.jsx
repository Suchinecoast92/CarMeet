import { MapPin, Calendar, Clock, Users, ArrowRight, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

const TYPE_LABELS = {
  carmeet: 'Car Meet',
  exposicion: 'Exposición',
  drift: 'Drift',
  rally: 'Rally',
  track: 'Track Day',
};

const CATEGORY_COLORS = {
  carmeet: 'var(--accent)',
  exposicion: 'var(--info)',
  drift: 'var(--warning)',
  rally: 'var(--success)',
  track: 'var(--danger)',
};

export default function EventCard({ event }) {
  const navigate = useNavigate();

  const formatDate = (dateStr) => {
    try { return format(parseISO(dateStr), "d 'de' MMMM", { locale: es }); }
    catch { return dateStr; }
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return '';
    const [h, m] = timeStr.split(':');
    const hour = parseInt(h);
    return `${hour > 12 ? hour - 12 : hour}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
  };

  const spotsLeft = event.max_capacity - (event.participant_count || 0);
  const isFull = spotsLeft <= 0;
  const isAlmostFull = spotsLeft > 0 && spotsLeft <= Math.ceil(event.max_capacity * 0.1);

  return (
    <div className="event-card" onClick={() => navigate(`/evento/${event.id}`)}>
      {/* Banner */}
      {event.banner_url
        ? <img src={event.banner_url} alt={event.name} className="event-card-img" />
        : (
          <div className="event-card-img-placeholder" style={{
            background: `linear-gradient(135deg, var(--bg-elevated), var(--bg-overlay))`,
            position: 'relative', overflow: 'hidden'
          }}>
            <div style={{
              position: 'absolute', inset: 0,
              background: `radial-gradient(circle at 30% 50%, ${CATEGORY_COLORS[event.type] || 'var(--accent)'}18, transparent 70%)`
            }} />
            <span style={{ fontSize: 48, opacity: 0.15 }}>🚗</span>
          </div>
        )
      }

      {/* Type badge */}
      <div style={{ padding: '12px 16px 0' }}>
        <span className="badge badge-accent">
          <Zap size={10} />
          {TYPE_LABELS[event.type] || event.type}
        </span>
      </div>

      <div className="event-card-body" style={{ paddingTop: 10 }}>
        <h3 className="event-card-title">{event.name}</h3>

        <div className="event-card-meta">
          <div className="event-card-meta-row">
            <MapPin size={13} color="var(--accent)" />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {event.address}
            </span>
          </div>
          <div className="event-card-meta-row">
            <Calendar size={13} color="var(--text-muted)" />
            <span>{formatDate(event.event_date)}</span>
            <span style={{ color: 'var(--text-muted)' }}>·</span>
            <Clock size={13} color="var(--text-muted)" />
            <span>{formatTime(event.event_time)}</span>
          </div>
        </div>

        <div className="event-card-footer">
          <div className="event-card-participants">
            <Users size={14} />
            <span>
              {event.participant_count || 0} / {event.max_capacity}
            </span>
            {isFull && <span className="badge badge-danger" style={{ fontSize: 10 }}>LLENO</span>}
            {isAlmostFull && <span className="badge badge-warning" style={{ fontSize: 10 }}>¡Últimos!</span>}
          </div>
          <button className="btn btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/evento/${event.id}`); }}>
            Ver evento <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
