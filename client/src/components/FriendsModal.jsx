import { useState } from 'react';
import { useHoops } from '../context/HoopsContext';
import { BASKETBALL_POSITIONS, sameEmail } from '../data/positions';
import PlayerAvatar from './PlayerAvatar';

export default function FriendsModal({ onClose, onSelectPlayer }) {
  const { currentUser, allUsers, friends, addFriend } = useHoops();
  const [activeTab, setActiveTab] = useState('my-friends'); // 'my-friends' | 'find-ballers'
  const [searchTerm, setSearchTerm] = useState('');
  const [positionFilter, setPositionFilter] = useState('All');

  const myFriendUsers = allUsers.filter(
    (u) => friends.some((f) => sameEmail(f, u.email)) && !sameEmail(u.email, currentUser?.email)
  );

  const searchResults = allUsers.filter((u) => {
    if (sameEmail(u.email, currentUser?.email)) return false;

    if (positionFilter !== 'All' && u.position !== positionFilter) {
      return false;
    }

    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;

    return (
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.position || '').toLowerCase().includes(q)
    );
  });

  function renderPlayerInfo(user) {
    return (
      <button
        type="button"
        className="clickable-player-info"
        onClick={() => onSelectPlayer && onSelectPlayer(user)}
        title={`View ${user.name}'s Athlete Profile`}
      >
        <PlayerAvatar user={user} />
        <div className="friend-details">
          <span className="friend-name">{user.name}</span>
          <span className="friend-sub">{user.email}</span>
          <span className="friend-tags">
            {user.position ? `${user.position} • ` : ''}
            {user.preferredCourt} • {user.skillLevel}
          </span>
        </div>
      </button>
    );
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="modal-category">UCLA Basketball Network</span>
            <h2 className="modal-title">Friends & Ballers</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose}>✕</button>
        </div>

        {/* Tabs */}
        <div className="friends-tab-bar">
          <button
            className={`tab-btn ${activeTab === 'my-friends' ? 'active' : ''}`}
            onClick={() => setActiveTab('my-friends')}
          >
            My Friends ({myFriendUsers.length})
          </button>
          <button
            className={`tab-btn ${activeTab === 'find-ballers' ? 'active' : ''}`}
            onClick={() => setActiveTab('find-ballers')}
          >
            Find UCLA Players
          </button>
        </div>

        {/* Tab 1: My Friends */}
        {activeTab === 'my-friends' && (
          <div className="friends-list-container">
            {myFriendUsers.length === 0 ? (
              <div className="empty-friends-msg">
                You haven&apos;t added any UCLA friends yet. Click &quot;Find UCLA Players&quot; to add ballers to your squad!
              </div>
            ) : (
              myFriendUsers.map((friend) => (
                <div key={friend.email} className="friend-card-row">
                  {renderPlayerInfo(friend)}
                  <span className="friend-connected-tag">✓ Friend</span>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 2: Find UCLA Players */}
        {activeTab === 'find-ballers' && (
          <div className="find-ballers-container">
            <input
              type="text"
              className="form-input search-input"
              placeholder="Search UCLA students by name, email, or position..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <div className="position-filter-pills">
              <span className="sub-court-label">Position:</span>
              <button
                type="button"
                className={`pill-button pill-sm ${positionFilter === 'All' ? 'active' : ''}`}
                onClick={() => setPositionFilter('All')}
              >
                All
              </button>
              {BASKETBALL_POSITIONS.map((pos) => (
                <button
                  key={pos.value}
                  type="button"
                  className={`pill-button pill-sm ${positionFilter === pos.value ? 'active' : ''}`}
                  onClick={() => setPositionFilter(pos.value)}
                >
                  {pos.shortLabel}
                </button>
              ))}
            </div>

            <div className="friends-list-container">
              {searchResults.length === 0 ? (
                <div className="empty-friends-msg">
                  {positionFilter === 'All' && !searchTerm.trim()
                    ? 'No other registered UCLA players found yet.'
                    : 'No matching UCLA players found for this filter.'}
                </div>
              ) : (
                searchResults.map((user) => {
                  const isFriend = friends.some((f) => sameEmail(f, user.email));
                  return (
                    <div key={user.email} className="friend-card-row">
                      {renderPlayerInfo(user)}

                      <div>
                        {isFriend ? (
                          <span className="friend-connected-tag">✓ Friend</span>
                        ) : (
                          <button
                            className="btn btn-secondary-sm"
                            onClick={() => addFriend(user.email).catch((err) => window.alert(err.message))}
                          >
                            + Add Friend
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        <div className="modal-actions-bar">
          <button className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
