import { useState } from 'react';
import { useHoops } from '../context/HoopsContext';

export default function Navbar({ onOpenCreate, onOpenNotifications, onOpenFriends }) {
  const { isLiveDb, currentUser, allUsers, switchUser, logout, unreadCount } = useHoops();
  const [showSwitchMenu, setShowSwitchMenu] = useState(false);

  return (
    <header className="navbar">
      <div className="navbar-container">
        {/* Brand */}
        <div className="navbar-brand">
          <div>
            <h1 className="navbar-title">Bruin Hoops</h1>
            <span className="navbar-tagline">UCLA Pickup Basketball</span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="navbar-actions">
          <button className="btn btn-gold" onClick={onOpenCreate}>
            <span>+</span> Host a Match
          </button>

          <button className="btn btn-secondary" onClick={onOpenFriends} title="UCLA Friends Directory">
            Friends
          </button>

          <button
            className="btn btn-icon notification-btn"
            onClick={onOpenNotifications}
            title="Notifications & Invites"
          >
            Notifications
            {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
          </button>

          {/* User Profile & Account Menu */}
          <div className="user-dropdown-container">
            <button
              className="user-profile-btn"
              onClick={() => setShowSwitchMenu(!showSwitchMenu)}
              title="Account menu"
            >
              <div className="user-details">
                <span className="user-name">{currentUser?.name || 'Bruin Player'}</span>
                <span className="user-email">{currentUser?.email}</span>
              </div>
              <span className="dropdown-caret">▼</span>
            </button>

            {showSwitchMenu && (
              <div className="dropdown-menu">
                {!isLiveDb ? (
                  <>
                    <div className="dropdown-header">
                      <span className="dropdown-header-title">Switch UCLA Player (Demo Test)</span>
                      <span className="dropdown-header-sub">
                        Test sending and receiving invites offline
                      </span>
                    </div>
                    <div className="dropdown-users-list">
                      {allUsers.map((user) => (
                        <button
                          key={user.email}
                          className={`dropdown-user-item ${user.email === currentUser?.email ? 'active' : ''}`}
                          onClick={() => {
                            switchUser(user.email);
                            setShowSwitchMenu(false);
                          }}
                        >
                          <div className="item-info">
                            <span className="item-name">{user.name}</span>
                            <span className="item-email">{user.email}</span>
                          </div>
                          {user.email === currentUser?.email && <span className="item-check">✓</span>}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="dropdown-header">
                    <span className="dropdown-header-title">Signed in with UCLA Account</span>
                    <span className="dropdown-header-sub">{currentUser?.email}</span>
                  </div>
                )}

                <div className="dropdown-footer">
                  <button
                    className="logout-btn"
                    onClick={() => {
                      setShowSwitchMenu(false);
                      logout();
                    }}
                  >
                    Log Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
