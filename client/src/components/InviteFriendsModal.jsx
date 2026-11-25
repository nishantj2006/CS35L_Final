import { useState } from 'react';
import { useHoops } from '../context/HoopsContext';

export default function InviteFriendsModal({ match, onClose }) {
  const { currentUser, allUsers, friends, inviteFriendToMatch } = useHoops();
  const [searchTerm, setSearchTerm] = useState('');
  const [invitedEmails, setInvitedEmails] = useState([]);
  const [inviteError, setInviteError] = useState('');
  const [copied, setCopied] = useState(false);

  if (!match) return null;

  // Filter friends
  const friendUsers = allUsers.filter(u => friends.includes(u.email) && u.email !== currentUser?.email);

  const displayedFriends = friendUsers.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  async function handleInvite(friendEmail) {
    setInviteError('');
    try {
      await inviteFriendToMatch(match.id, friendEmail);
      setInvitedEmails(prev => [...prev, friendEmail]);
    } catch (err) {
      setInviteError(err.message || 'Could not send invite.');
    }
  }

  function handleCopyShare() {
    const textToCopy = `Join my UCLA pickup game: "${match.title}" at ${match.court} (${match.date} at ${match.time})! Code: ${match.inviteCode}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="modal-category">Invite to Match</span>
            <h2 className="modal-title">{match.title}</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose}>✕</button>
        </div>

        {/* Share Link Banner */}
        <div className="invite-link-banner">
          <div>
            <strong>Quick Share Link / Code:</strong>
            <p className="invite-code-text">Match Code: <code>{match.inviteCode}</code></p>
          </div>
          <button className="btn btn-secondary-sm" onClick={handleCopyShare}>
            {copied ? '✓ Copied!' : 'Copy Link'}
          </button>
        </div>

        {inviteError && <div className="modal-error-banner">{inviteError}</div>}

        {/* Search */}
        <div className="invite-search-bar">
          <input
            type="text"
            className="form-input"
            placeholder="Search friends by name or UCLA email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Friends List */}
        <div className="invite-friends-list">
          {displayedFriends.length === 0 ? (
            <div className="empty-friends-msg">
              No matching friends found. Use the "Friends" tab on the navbar to add UCLA ballers to your network!
            </div>
          ) : (
            displayedFriends.map((friend) => {
              const isAlreadyInMatch = match.confirmedPlayers.some(p => p.email === friend.email) ||
                                       match.waitlist.some(p => p.email === friend.email);
              const isAlreadyInvited = invitedEmails.includes(friend.email);

              return (
                <div key={friend.email} className="invite-friend-item">
                  <div className="friend-avatar-badge">{(friend.name || '?').charAt(0).toUpperCase()}</div>
                  <div className="friend-details">
                    <span className="friend-name">{friend.name}</span>
                    <span className="friend-sub">{friend.email} • {friend.skillLevel}</span>
                  </div>

                  <div className="friend-action">
                    {isAlreadyInMatch ? (
                      <span className="status-badge-muted">Already in game</span>
                    ) : isAlreadyInvited ? (
                      <span className="status-badge-success">✓ Invite Sent</span>
                    ) : (
                      <button 
                        className="btn btn-primary-sm"
                        onClick={() => handleInvite(friend.email)}
                      >
                        Send Invite
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="modal-actions-bar">
          <button className="btn btn-secondary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

