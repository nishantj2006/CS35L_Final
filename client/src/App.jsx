import { useState } from 'react';
import { HoopsProvider, useHoops } from './context/HoopsContext';
import Navbar from './components/Navbar';
import CourtFilter from './components/CourtFilter';
import MatchCard from './components/MatchCard';
import MatchDetailModal from './components/MatchDetailModal';
import CreateMatchModal from './components/CreateMatchModal';
import InviteFriendsModal from './components/InviteFriendsModal';
import NotificationModal from './components/NotificationModal';
import FriendsModal from './components/FriendsModal';
import AuthForm from './components/AuthForm';
import './App.css';
import ProfileModal from './components/ProfileModal';
import PlayerProfileModal from './components/PlayerProfileModal';
import { sameEmail } from './data/positions';

function HoopsDashboard() {
  const { currentUser, allUsers, matches } = useHoops();

  // Filters & Search
  const [selectedCategory, setSelectedCategory] = useState('All Courts');
  const [selectedCourt, setSelectedCourt] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [openOnly, setOpenOnly] = useState(false);

  // Modals state
  const [activeMatch, setActiveMatch] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showInviteModalMatch, setShowInviteModalMatch] = useState(null);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  function handleSelectCategory(cat) {
    setSelectedCategory(cat);
    setSelectedCourt('All');
  }

  const visibleMatches = matches.filter((match) => {
    if (!match.isPrivate) return true;
    return (
      sameEmail(match.host.email, currentUser?.email) ||
      match.confirmedPlayers.some((p) => sameEmail(p.email, currentUser?.email)) ||
      match.waitlist.some((p) => sameEmail(p.email, currentUser?.email)) ||
      (match.invitedEmails || []).some((email) => sameEmail(email, currentUser?.email))
    );
  });

  // Filter logic
  const filteredMatches = visibleMatches.filter((match) => {
    if (selectedCategory !== 'All Courts' && match.locationCategory !== selectedCategory) {
      return false;
    }

    if (selectedCourt !== 'All' && match.court !== selectedCourt) {
      return false;
    }

    if (openOnly && match.confirmedPlayers.length >= match.maxPlayers) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = match.title.toLowerCase();
      const matchCourt = match.court.toLowerCase();
      const hostName = match.host.name.toLowerCase();
      if (!matchTitle.includes(q) && !matchCourt.includes(q) && !hostName.includes(q)) {
        return false;
      }
    }

    return true;
  });

  return (
    <div className="hoops-app">
      <Navbar
        onOpenCreate={() => setShowCreateModal(true)}
        onOpenNotifications={() => setShowNotificationModal(true)}
        onOpenFriends={() => setShowFriendsModal(true)}
        onOpenProfile={() => setShowProfileModal(true)}
      />

      <main className="hoops-container">
        <div className="hero-banner">
          <div className="hero-content">
            <h2 className="hero-title">Welcome back, {currentUser?.name || 'Bruin'}!</h2>
            <p className="hero-subtitle">
              Join live pickup runs across 3 Wooden Center courts, 2 Hitch courts, SAC, and Sunset Rec, or host your own match and invite friends.
            </p>
          </div>
          <div className="hero-stats">
            <div className="stat-card">
              <span className="stat-num">{visibleMatches.length}</span>
              <span className="stat-label">Active Runs</span>
            </div>
            <div className="stat-card">
              <span className="stat-num">
                {visibleMatches.reduce((acc, m) => acc + m.confirmedPlayers.length, 0)}
              </span>
              <span className="stat-label">Ballers Playing</span>
            </div>
          </div>
        </div>

        <CourtFilter
          selectedCategory={selectedCategory}
          onSelectCategory={handleSelectCategory}
          selectedCourt={selectedCourt}
          onSelectCourt={setSelectedCourt}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          openOnly={openOnly}
          onToggleOpenOnly={setOpenOnly}
        />

        <div className="matches-feed-header">
          <h3 className="section-title">
            Upcoming Pickup Games ({filteredMatches.length})
          </h3>
          <span className="court-filter-indicator">
            Filtering: <strong>{selectedCourt !== 'All' ? selectedCourt : selectedCategory}</strong>
          </span>
        </div>

        {filteredMatches.length === 0 ? (
          <div className="empty-matches-card">
            <h3>No pickup games match your current filter.</h3>
            <p>Be the captain and set up the first run for your squad!</p>
            <button className="btn btn-gold" onClick={() => setShowCreateModal(true)}>
              + Host a Match at this Court
            </button>
          </div>
        ) : (
          <div className="matches-grid">
            {filteredMatches.map((match) => (
              <MatchCard
                key={match.id}
                match={match}
                onSelectMatch={(m) => setActiveMatch(m)}
                onOpenInvite={(m) => setShowInviteModalMatch(m)}
              />
            ))}
          </div>
        )}
      </main>

      {activeMatch && matches.find((m) => m.id === activeMatch.id) && (
        <MatchDetailModal
          match={matches.find((m) => m.id === activeMatch.id)}
          onClose={() => setActiveMatch(null)}
          onOpenInvite={(m) => setShowInviteModalMatch(m)}
          onSelectPlayer={(player) => setSelectedPlayer(player)}
        />
      )}

      {showCreateModal && (
        <CreateMatchModal
          onClose={() => setShowCreateModal(false)}
          onCreated={(newMatch) => setActiveMatch(newMatch)}
        />
      )}

      {showInviteModalMatch && matches.find((m) => m.id === showInviteModalMatch.id) && (
        <InviteFriendsModal
          match={matches.find((m) => m.id === showInviteModalMatch.id)}
          onClose={() => setShowInviteModalMatch(null)}
          onOpenFriends={() => setShowFriendsModal(true)}
        />
      )}

      {showNotificationModal && (
        <NotificationModal
          onClose={() => setShowNotificationModal(false)}
          onSelectMatchById={(matchId) => {
            setActiveMatch({ id: String(matchId) });
          }}
        />
      )}

      {showFriendsModal && (
        <FriendsModal
          onClose={() => setShowFriendsModal(false)}
          onSelectPlayer={(player) => setSelectedPlayer(player)}
        />
      )}
      {showProfileModal && (
        <ProfileModal onClose={() => setShowProfileModal(false)} />
      )}
      {selectedPlayer && (
        <PlayerProfileModal
          player={
            allUsers.find((u) => sameEmail(u.email, selectedPlayer.email)) ||
            selectedPlayer
          }
          onClose={() => setSelectedPlayer(null)}
          onEditOwnProfile={() => setShowProfileModal(true)}
        />
      )}
    </div>
  );
}

function AuthScreen() {
  const [mode, setMode] = useState('login');

  return (
    <div className="page">
      <div className="card">
        <h1 className="title">Bruin Hoops</h1>
        <p className="subtitle">Pickup basketball for UCLA students</p>
        <AuthForm key={mode} mode={mode} />
        <button
          className="link-button"
          onClick={() => setMode(mode === 'register' ? 'login' : 'register')}
        >
          {mode === 'register'
            ? 'Already have an account? Log in'
            : 'Need an account? Register'}
        </button>
      </div>
    </div>
  );
}

function AppContent() {
  const { currentUser, authChecked } = useHoops();

  // Avoid flashing the login screen while we check for an existing session
  if (!authChecked) {
    return null;
  }

  if (!currentUser) {
    return <AuthScreen />;
  }

  return <HoopsDashboard />;
}

export default function App() {
  return (
    <HoopsProvider>
      <AppContent />
    </HoopsProvider>
  );
}
