import { useHoops } from '../context/HoopsContext';

export default function NotificationModal({ onClose, onSelectMatchById }) {
  const { notifications, respondToInvite, markAllNotificationsRead } = useHoops();

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="modal-category">Your Inbox</span>
            <h2 className="modal-title">Notifications & Match Invites</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="notifications-list">
          {notifications.length === 0 ? (
            <div className="empty-notifications-msg">
              <span className="empty-icon">📭</span>
              <p>You have no new notifications or invites.</p>
            </div>
          ) : (
            notifications.map((notif) => (
              <div 
                key={notif.id} 
                className={`notification-item ${!notif.isRead ? 'unread' : ''}`}
              >
                <div className="notification-icon">
                  {notif.type === 'match_invite' ? '✉️' : notif.type === 'waitlist_promoted' ? '🎉' : '📢'}
                </div>

                <div className="notification-body">
                  <div className="notification-title-row">
                    <h4 className="notification-title">{notif.title}</h4>
                    <span className="notification-date">{notif.date}</span>
                  </div>
                  <p className="notification-message">{notif.message}</p>

                  {/* Actions for match invite */}
                  {notif.type === 'match_invite' && (
                    <div className="notification-invite-actions">
                      {notif.status === 'accepted' ? (
                        <span className="invite-accepted-badge">✓ Invite Accepted</span>
                      ) : notif.status === 'declined' ? (
                        <span className="invite-declined-badge">✕ Invite Declined</span>
                      ) : (
                        <div className="btn-group-sm">
                          <button
                            className="btn btn-primary-sm"
                            onClick={async () => {
                              await respondToInvite(notif.id, true);
                              if (onSelectMatchById && notif.matchId) {
                                onSelectMatchById(notif.matchId);
                              }
                            }}
                          >
                            🏀 Accept & Join
                          </button>
                          <button
                            className="btn btn-secondary-sm"
                            onClick={async () => {
                              await respondToInvite(notif.id, false);
                            }}
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Actions for waitlist promotion */}
                  {notif.type === 'waitlist_promoted' && notif.matchId && (
                    <button
                      className="btn btn-gold-sm"
                      onClick={() => {
                        if (onSelectMatchById) {
                          onSelectMatchById(notif.matchId);
                          onClose();
                        }
                      }}
                    >
                      View Confirmed Match Roster
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="modal-actions-bar">
          {notifications.length > 0 && (
            <button className="btn btn-secondary" onClick={markAllNotificationsRead}>
              Mark All as Read
            </button>
          )}
          <button className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

