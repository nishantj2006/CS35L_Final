import { useState } from 'react';
import { useHoops } from '../context/HoopsContext';
import { sameEmail } from '../data/positions';
import PlayerAvatar from './PlayerAvatar';

export default function PlayerProfileModal({ player, onClose, onEditOwnProfile }) {
  const { currentUser, friends, addFriend } = useHoops();
  const [adding, setAdding] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!player) return null;

  const isSelf = sameEmail(player.email, currentUser?.email);
  const isFriend = friends.some((f) => sameEmail(f, player.email));

  async function handleAddFriend() {
    setAdding(true);
    setErrorMsg('');
    try {
      await addFriend(player.email);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to add friend.');
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content player-profile-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="modal-category">Athlete Profile Card</span>
            <h2 className="modal-title">{player.name}</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="player-profile-card">
          <PlayerAvatar user={player} size="lg" />
          <div className="player-profile-identity">
            <h3 className="player-profile-name">{player.name}</h3>
            <span className="player-profile-email">{player.email}</span>
            <div className="player-profile-badges">
              <span className="pill pill-format">
                {player.position || 'Position not set'}
              </span>
              <span className="pill pill-skill">
                {player.skillLevel || 'Intermediate'}
              </span>
            </div>
          </div>
        </div>

        <div className="player-profile-stats">
          <div className="profile-stat-item">
            <span className="profile-stat-label">Primary Position</span>
            <span className="profile-stat-value">{player.position || 'Not set yet'}</span>
          </div>
          <div className="profile-stat-item">
            <span className="profile-stat-label">Preferred Court</span>
            <span className="profile-stat-value">{player.preferredCourt || 'John Wooden Center'}</span>
          </div>
          <div className="profile-stat-item">
            <span className="profile-stat-label">Skill Level</span>
            <span className="profile-stat-value">{player.skillLevel || 'Intermediate'}</span>
          </div>
        </div>

        {errorMsg && <div className="modal-error-banner">{errorMsg}</div>}

        <div className="modal-actions-bar">
          {isSelf ? (
            onEditOwnProfile && (
              <button
                type="button"
                className="btn btn-gold"
                onClick={() => {
                  onClose();
                  onEditOwnProfile();
                }}
              >
                Edit My Profile
              </button>
            )
          ) : isFriend ? (
            <span className="friend-connected-tag">✓ Friend</span>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              disabled={adding}
              onClick={handleAddFriend}
            >
              {adding ? 'Adding...' : '+ Add Friend'}
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
