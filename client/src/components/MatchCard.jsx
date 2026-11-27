import { useHoops } from '../context/HoopsContext';

export default function MatchCard({ match, onSelectMatch, onOpenInvite }) {
  const { currentUser, joinMatch } = useHoops();

  const confirmedCount = match.confirmedPlayers.length;
  const isFull = confirmedCount >= match.maxPlayers;
  const isUserConfirmed = match.confirmedPlayers.some(p => p.email === currentUser?.email);
  const waitlistEntry = match.waitlist.find(p => p.email === currentUser?.email);
  const isHost = match.host.email === currentUser?.email;

  // Format percentage for capacity meter
  const fillPercentage = Math.min(100, Math.round((confirmedCount / match.maxPlayers) * 100));

  async function handleJoin() {
    try {
      await joinMatch(match.id);
    } catch (err) {
      window.alert(err.message);
    }
  }

  return (
    <div className={`match-card ${isUserConfirmed ? 'user-joined' : ''}`}>
      {/* Top badges */}
      <div className="card-top-bar">
        <div className="location-badge">
          <span className="location-text">{match.court}</span>
        </div>
        <div className="badge-group">
          {isFull && <span className="pill pill-full">Full</span>}
          {match.isPrivate && <span className="pill pill-private">Private</span>}
          <span className="pill pill-format">{match.format}</span>
          <span className="pill pill-skill">{match.skillLevel}</span>
        </div>
      </div>

      {/* Match title & time */}
      <h3 className="card-match-title">{match.title}</h3>

      <div className="match-time-row">
        <span className="time-text">{match.date} • {match.time}</span>
      </div>

      {match.notes && (
        <p className="match-notes">{match.notes}</p>
      )}

      {/* Capacity Bar & Counter */}
      <div className="capacity-section">
        <div className="capacity-header">
          <span className="capacity-label">Roster Status:</span>
          <span className="capacity-numbers">
            <strong>{confirmedCount}</strong> / {match.maxPlayers} Spots Confirmed
          </span>
        </div>
        <div className="capacity-bar-track">
          <div 
            className={`capacity-bar-fill ${isFull ? 'full' : ''}`}
            style={{ width: `${fillPercentage}%` }}
          />
        </div>
        {match.waitlist.length > 0 && (
          <div className="waitlist-indicator">
            ⏳ {match.waitlist.length} player{match.waitlist.length > 1 ? 's' : ''} on waitlist
          </div>
        )}
      </div>

      {/* User Status Tag */}
      {isUserConfirmed && (
        <div className="user-status-banner user-confirmed">
          ✓ You are confirmed on the roster {isHost && '(Host)'}
        </div>
      )}
      {waitlistEntry && (
        <div className="user-status-banner user-waitlisted">
          ⏳ You are in line: Waitlist #{waitlistEntry.position}
        </div>
      )}

      {/* Host and Footer Actions */}
      <div className="card-footer">
        <div className="host-info">
          <div className="host-text">
            <span className="host-label">Hosted by</span>
            <span className="host-name">{match.host.name}</span>
          </div>
        </div>

        <div className="card-btn-group">
          <button 
            className="btn btn-secondary-sm"
            onClick={() => onOpenInvite(match)}
            title="Invite friends to this match"
          >
            Invite
          </button>
          <button 
            className="btn btn-primary-sm"
            onClick={() => onSelectMatch(match)}
          >
            View Roster
          </button>
          {!isUserConfirmed && !waitlistEntry && (
            <button
              className="btn btn-primary-sm"
              onClick={handleJoin}
              disabled={isFull}
              title={isFull ? 'This game is full' : 'Join this game'}
            >
              {isFull ? 'Full' : 'Join'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

