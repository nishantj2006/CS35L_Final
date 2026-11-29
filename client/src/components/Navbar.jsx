import { useState, useRef, useEffect } from 'react';
import { useHoops } from '../context/HoopsContext';

export default function Navbar({ onOpenCreate, onOpenNotifications, onOpenFriends, onOpenProfile }) {
  const { currentUser, logout, unreadCount } = useHoops();
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowAccountMenu(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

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

          <button className="btn btn-secondary" onClick={onOpenProfile} title="Edit Athlete Profile">
            Profile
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
          <div className="user-dropdown-container" ref={dropdownRef}>
            <button
              className="user-profile-btn"
              onClick={() => setShowAccountMenu(!showAccountMenu)}
              title="Account menu"
            >
              <div className="user-details">
                <span className="user-name">{currentUser?.name || 'Bruin Player'}</span>
                <span className="user-email">{currentUser?.email}</span>
              </div>
              <span className="dropdown-caret">▼</span>
            </button>

            {showAccountMenu && (
              <div className="dropdown-menu">
                <div className="dropdown-header">
                  <span className="dropdown-header-title">Signed in with UCLA Account</span>
                  <span className="dropdown-header-sub">{currentUser?.email}</span>
                </div>

                <div className="dropdown-footer">
                  <button
                    className="logout-btn"
                    onClick={() => {
                      setShowAccountMenu(false);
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
