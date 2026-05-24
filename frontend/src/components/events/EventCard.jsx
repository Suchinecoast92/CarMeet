import { useState } from 'react';
import { MapPin, Calendar, Clock, Users, ArrowRight, Zap, Flame, Heart, Share2 } from 'lucide-react';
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
  const [liked, setLiked] = useState(false);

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
  const isHot = (event.participant_count || 0) >= event.max_capacity * 0.7;

  const handleShare = async (e) => {
    e.stopPropagation();
    if (navigator.share) {
      try {
        await navigator.share({
          title: event.name,
          text: `¡Ven al ${event.name}!`,
          url: window.location.origin + `/evento/${event.id}`
        });
      } catch (err) {
        console.log('Share cancelled');
      }
    }
  };

  return (
    <div className="event-card" onClick={() => navigate(`/evento/${event.id}`)}>
      {/* Banner */}
      {event.banner_url
        ? <img src={event.banner_url} alt={event.name} className="event-card-img" loading="lazy" />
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

      {/* Hot badge */}
      {isHot && (
        <div style={{
          position: 'absolute', top: 12, right: 12,
          background: 'linear-gradient(135deg, #ff6b6b, #ff8e53)',
          color: 'white', padding: '4px 10px', borderRadius: 20,
          fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4,
          boxShadow: '0 2px 8px rgba(255,107,107,0.4)'
        }}>
          <Flame size={10} fill="currentColor" /> 🔥 Trending
        </div>
      )}

      {/* Type badge */}
      <div style={{ padding: '12px 16px 0' }}>
        <span className="badge" style={{
          background: `${CATEGORY_COLORS[event.type] || 'var(--accent)'}15`,
          color: CATEGORY_COLORS[event.type] || 'var(--accent)',
          border: `1px solid ${CATEGORY_COLORS[event.type] || 'var(--accent)'}30`
        }}>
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
              {event.state && <span style={{ fontWeight: 600 }}>{event.state}</span>}
              {event.state && event.address && <span> · </span>}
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
          <div style={{ display: 'flex', gap: 8 }}>
            <button 
              className="btn btn-ghost btn-sm" 
              onClick={(e) => { e.stopPropagation(); setLiked(!liked); }}
              style={{ color: liked ? '#ff6b6b' : 'var(--text-muted)' }}
            >
              <Heart size={14} fill={liked ? 'currentColor' : 'none'} />
            </button>
            <button className="btn btn-ghost btn-sm" onClick={handleShare}>
              <Share2 size={14} />
            </button>
            <button className="btn btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/evento/${event.id}`); }}>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
