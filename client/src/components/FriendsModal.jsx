import { useState } from 'react';
import { useHoops } from '../context/HoopsContext';

function sameEmail(a, b) {
  return Boolean(a && b && a.toLowerCase() === b.toLowerCase());
}

export default function FriendsModal({ onClose }) {
  const { currentUser, allUsers, friends, addFriend } = useHoops();
  const [activeTab, setActiveTab] = useState('my-friends'); // 'my-friends' | 'find-ballers'
  const [searchTerm, setSearchTerm] = useState('');

  const myFriendUsers = allUsers.filter(
    (u) => friends.some((f) => sameEmail(f, u.email)) && !sameEmail(u.email, currentUser?.email)
  );

  const searchResults = allUsers.filter(
    (u) =>
      !sameEmail(u.email, currentUser?.email) &&
      (u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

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
                You haven't added any UCLA friends yet. Click "Find UCLA Players" to add ballers to your squad!
              </div>
            ) : (
              myFriendUsers.map((friend) => (
                <div key={friend.email} className="friend-card-row">
                  <div className="friend-avatar-badge">{(friend.name || '?').charAt(0).toUpperCase()}</div>
                  <div className="friend-details">
                    <span className="friend-name">{friend.name}</span>
                    <span className="friend-sub">{friend.email}</span>
                    <span className="friend-tags">
                      {friend.preferredCourt} • {friend.skillLevel}
                    </span>
                  </div>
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
              placeholder="Search UCLA students by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <div className="friends-list-container">
              {searchResults.length === 0 ? (
                <div className="empty-friends-msg">
                  No other registered UCLA players found yet.
                </div>
              ) : (
                searchResults.map((user) => {
                  const isFriend = friends.some((f) => sameEmail(f, user.email));
                  return (
                    <div key={user.email} className="friend-card-row">
                      <div className="friend-avatar-badge">{(user.name || '?').charAt(0).toUpperCase()}</div>
                      <div className="friend-details">
                        <span className="friend-name">{user.name}</span>
                        <span className="friend-sub">{user.email}</span>
                        <span className="friend-tags">
                          {user.preferredCourt} • {user.skillLevel}
                        </span>
                      </div>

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

