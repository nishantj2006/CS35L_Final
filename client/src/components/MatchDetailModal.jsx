import { useState } from 'react';
import { useHoops } from '../context/HoopsContext';
import { sameEmail } from '../data/positions';

export default function MatchDetailModal({ match, onClose, onOpenInvite, onSelectPlayer }) {
  const { currentUser, allUsers, joinMatch, leaveMatch, cancelMatch } = useHoops();
  const [copiedCode, setCopiedCode] = useState(false);

  if (!match) return null;

  function handleViewPlayer(player) {
    if (!onSelectPlayer) return;
    const fullUser = allUsers.find((u) => sameEmail(u.email, player.email));
    onSelectPlayer(fullUser || { email: player.email, name: player.name });
  }

  function renderPlayerName(player, extraClass = 'player-name') {
    const label = `${player.name} ${sameEmail(player.email, currentUser?.email) ? '(You)' : ''}`;
    if (!onSelectPlayer) {
      return <span className={extraClass}>{label}</span>;
    }
    return (
      <button
        type="button"
        className={`${extraClass} player-name-btn`}
        onClick={() => handleViewPlayer(player)}
        title={`View ${player.name}'s Athlete Profile`}
      >
        {label}
      </button>
    );
  }

  const confirmedCount = match.confirmedPlayers.length;
  const isFull = confirmedCount >= match.maxPlayers;
  const isUserConfirmed = match.confirmedPlayers.some(p => sameEmail(p.email, currentUser?.email));
  const waitlistEntry = match.waitlist.find(p => sameEmail(p.email, currentUser?.email));
  const isHost = sameEmail(match.host.email, currentUser?.email);

  const isTeamFormat =
    match.format.includes('5v5') || match.format.includes('3v3') || match.format.includes('4v4');
  const teamA = match.confirmedPlayers.filter(p => p.team === 'Team A');
  const teamB = match.confirmedPlayers.filter(p => p.team === 'Team B');
  const unassigned = match.confirmedPlayers.filter(p => p.team !== 'Team A' && p.team !== 'Team B');

  async function handleJoin() {
    try {
      await joinMatch(match.id);
    } catch (err) {
      window.alert(err.message);
    }
  }

  async function handleLeave() {
    if (window.confirm('Are you sure you want to leave this game? If there is a waitlist, the next player will automatically take your spot.')) {
      try {
        await leaveMatch(match.id);
      } catch (err) {
        window.alert(err.message);
      }
    }
  }

  async function handleCancelMatch() {
    if (window.confirm('Cancel this entire match? All participants will be removed.')) {
      try {
        await cancelMatch(match.id);
        onClose();
      } catch (err) {
        window.alert(err.message);
      }
    }
  }

  function handleCopyShare() {
    const textToCopy = `UCLA Pickup Basketball Game: "${match.title}"\nCourt: ${match.court}\nWhen: ${match.date} at ${match.time}\nFormat: ${match.format}\nJoin code: ${match.inviteCode}`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div>
            <div className="modal-category">{match.court}</div>
            <h2 className="modal-title">{match.title}</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose}>✕</button>
        </div>

        {/* Details row */}
        <div className="modal-tags-row">
          <span className="pill pill-format">{match.format}</span>
          <span className="pill pill-skill">{match.skillLevel}</span>
          <span className="pill pill-time">{match.date} • {match.time}</span>
          {match.isPrivate && <span className="pill pill-private">Private Match</span>}
        </div>

        {match.notes && (
          <div className="modal-notes-box">
            <strong>Host Notes:</strong> {match.notes}
          </div>
        )}

        {/* Share Bar */}
        <div className="share-bar">
          <div className="share-code-group">
            <span className="share-label">Match Code:</span>
            <code className="share-code">{match.inviteCode}</code>
          </div>
          <div className="share-actions">
            <button className="btn btn-secondary-sm" onClick={handleCopyShare}>
              {copiedCode ? '✓ Copied to Clipboard!' : 'Copy Share Info'}
            </button>
            <button className="btn btn-gold-sm" onClick={() => onOpenInvite(match)}>
              Invite Friends
            </button>
          </div>
        </div>

        {/* Rosters Section */}
        <div className="roster-section">
          <div className="roster-header">
            <h3>Confirmed Roster ({confirmedCount}/{match.maxPlayers})</h3>
            <span className={`status-pill ${isFull ? 'status-full' : 'status-open'}`}>
              {isFull ? 'Full Game' : `${match.maxPlayers - confirmedCount} Spots Left`}
            </span>
          </div>

          {/* Teams breakdown for 5v5 / 3v3 / 4v4, unified roster for 1v1 / Shootaround */}
          {isTeamFormat ? (
            <>
              <div className="teams-grid">
                <div className="team-column">
                  <div className="team-column-header team-a">
                    <span>Team A</span>
                    <span>{teamA.length} players</span>
                  </div>
                  <div className="player-list">
                    {teamA.length === 0 && <div className="empty-slot-msg">No players yet</div>}
                    {teamA.map((player, idx) => (
                      <div key={player.email} className="player-row">
                        <span className="player-num">#{idx + 1}</span>
                        {renderPlayerName(player)}
                        {player.isHost && <span className="host-tag">Host</span>}
                        {player.promotedFromWaitlist && <span className="promoted-tag">Waitlist Auto-Bumped</span>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="team-column">
                  <div className="team-column-header team-b">
                    <span>Team B</span>
                    <span>{teamB.length} players</span>
                  </div>
                  <div className="player-list">
                    {teamB.length === 0 && <div className="empty-slot-msg">No players yet</div>}
                    {teamB.map((player, idx) => (
                      <div key={player.email} className="player-row">
                        <span className="player-num">#{idx + 1}</span>
                        {renderPlayerName(player)}
                        {player.isHost && <span className="host-tag">Host</span>}
                        {player.promotedFromWaitlist && <span className="promoted-tag">Waitlist Auto-Bumped</span>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {unassigned.length > 0 && (
                <div className="unassigned-list">
                  <h4>Open Roster</h4>
                  {unassigned.map((player, idx) => (
                    <div key={player.email} className="player-row">
                      <span className="player-num">#{idx + 1}</span>
                      {renderPlayerName(player)}
                      {player.isHost && <span className="host-tag">Host</span>}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="player-list">
              {match.confirmedPlayers.length === 0 && (
                <div className="empty-slot-msg">No confirmed players yet</div>
              )}
              {match.confirmedPlayers.map((player, idx) => (
                <div key={player.email} className="player-row">
                  <span className="player-num">#{idx + 1}</span>
                  {renderPlayerName(player)}
                  {player.isHost && <span className="host-tag">Host</span>}
                  {player.promotedFromWaitlist && <span className="promoted-tag">Waitlist Auto-Bumped</span>}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Waitlist Queue */}
        <div className="waitlist-section">
          <div className="waitlist-header">
            <h4>⏳ FIFO Waitlist Queue ({match.waitlist.length})</h4>
            <span className="waitlist-sub">
              {match.waitlist.length === 0 
                ? 'No one currently on waitlist.' 
                : 'Players automatically get promoted in order if a confirmed player drops.'}
            </span>
          </div>

          {match.waitlist.length > 0 && (
            <div className="waitlist-list">
              {match.waitlist.map((waiter) => (
                <div key={waiter.email} className="waitlist-row">
                  <span className="waitlist-pos">Waitlist #{waiter.position}</span>
                  {renderPlayerName(waiter, 'waitlist-name')}
                  <span className="waitlist-time">Joined {waiter.joinedAt}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="modal-actions-bar">
          {/* If already in match */}
          {isUserConfirmed && (
            <button className="btn btn-danger" onClick={handleLeave}>
              Leave Match
            </button>
          )}

          {/* If already on waitlist */}
          {waitlistEntry && (
            <button className="btn btn-warning" onClick={handleLeave}>
              Leave Waitlist (#{waitlistEntry.position})
            </button>
          )}

          {/* If not in match and slots are available */}
          {!isUserConfirmed && !waitlistEntry && !isFull && (
            <button className="btn btn-primary" onClick={handleJoin}>
              Join Game (Open Spot)
            </button>
          )}

          {/* If not in match and game is full */}
          {!isUserConfirmed && !waitlistEntry && isFull && (
            <button className="btn btn-primary" disabled>
              Game Full
            </button>
          )}

          {/* Host cancellation */}
          {isHost && (
            <button className="btn btn-outline-danger" onClick={handleCancelMatch}>
              Cancel Match
            </button>
          )}

          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

