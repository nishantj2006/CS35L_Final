import { useState } from 'react';
import { useHoops } from '../context/HoopsContext';

function sameEmail(a, b) {
  return Boolean(a && b && a.toLowerCase() === b.toLowerCase());
}

export default function InviteFriendsModal({ match, onClose, onOpenFriends }) {
  const { currentUser, allUsers, friends, inviteFriendToMatch } = useHoops();
  const [searchTerm, setSearchTerm] = useState('');
  const [invitedEmails, setInvitedEmails] = useState([]);
  const [sendingEmail, setSendingEmail] = useState(null);
  const [inviteError, setInviteError] = useState('');
  const [copied, setCopied] = useState(false);

  if (!match) return null;

  const friendUsers = allUsers.filter(
    (u) => friends.some((f) => sameEmail(f, u.email)) && !sameEmail(u.email, currentUser?.email)
  );

  const displayedFriends = friendUsers.filter(
    (u) =>
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  async function handleInvite(friendEmail) {
    setInviteError('');
    setSendingEmail(friendEmail);
    try {
      await inviteFriendToMatch(match.id, friendEmail);
      setInvitedEmails((prev) =>
        prev.some((e) => sameEmail(e, friendEmail)) ? prev : [...prev, friendEmail]
      );
    } catch (err) {
      setInviteError(err.message || 'Could not send invite.');
    } finally {
      setSendingEmail(null);
    }
  }

  function handleCopyShare() {
    const textToCopy = `Join my UCLA pickup game: "${match.title}" at ${match.court} (${match.date} at ${match.time})! Code: ${match.inviteCode}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const persistedInvited = match.invitedEmails || [];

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
              <p>
                {friendUsers.length === 0
                  ? 'You have not added any UCLA friends yet. Use the Friends tab to add UCLA ballers to your network.'
                  : 'No matching friends found.'}
              </p>
              {onOpenFriends && (
                <button
                  type="button"
                  className="btn btn-primary-sm"
                  onClick={() => {
                    onClose();
                    onOpenFriends();
                  }}
                >
                  Find & Add UCLA Players
                </button>
              )}
            </div>
          ) : (
            displayedFriends.map((friend) => {
              const isAlreadyInMatch =
                match.confirmedPlayers.some((p) => sameEmail(p.email, friend.email)) ||
                match.waitlist.some((p) => sameEmail(p.email, friend.email));
              const isAlreadyInvited =
                persistedInvited.some((e) => sameEmail(e, friend.email)) ||
                invitedEmails.some((e) => sameEmail(e, friend.email));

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
                        disabled={sendingEmail === friend.email}
                        onClick={() => handleInvite(friend.email)}
                      >
                        {sendingEmail === friend.email ? 'Sending...' : 'Send Invite'}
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
