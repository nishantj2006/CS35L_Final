import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../api';

const HoopsContext = createContext();

const REFRESH_INTERVAL_MS = 10000;

export function HoopsProvider({ children }) {
  // null = logged out; authChecked stays false until we've asked the server
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [allUsers, setAllUsers] = useState([]);
  const [matches, setMatches] = useState([]);
  const [friends, setFriends] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const clearSessionState = useCallback(() => {
    setCurrentUser(null);
    setAllUsers([]);
    setMatches([]);
    setFriends([]);
    setNotifications([]);
  }, []);

  // Runs an API call; if the server says the session is gone (401), log out locally.
  const callApi = useCallback(
    async (path, options) => {
      try {
        return await apiFetch(path, options);
      } catch (err) {
        if (err.status === 401) clearSessionState();
        throw err;
      }
    },
    [clearSessionState]
  );

  const loadAppData = useCallback(async () => {
    // Confirms the session cookie is still valid before loading everything else
    const me = await callApi('/api/users/me');
    const [matchData, userData, friendData, notifData] = await Promise.all([
      callApi('/api/matches'),
      callApi('/api/users'),
      callApi('/api/friends'),
      callApi('/api/notifications'),
    ]);
    setCurrentUser(me.user);
    setMatches(matchData.matches || []);
    setAllUsers(userData.users || []);
    setFriends(friendData.friends || []);
    setNotifications(notifData.notifications || []);
  }, [callApi]);

  // On first load, restore the session from the cookie if there is one
  useEffect(() => {
    apiFetch('/api/session')
      .then((data) => (data.authenticated ? loadAppData() : null))
      .catch(() => {})
      .finally(() => setAuthChecked(true));
  }, [loadAppData]);

  // Keep data in sync with other players while logged in
  useEffect(() => {
    if (!currentUser) return;
    const timer = setInterval(() => {
      loadAppData().catch(() => {});
    }, REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [currentUser?.email, loadAppData]);

  async function login(email, password) {
    await apiFetch('/login', { method: 'POST', body: { email, password } });
    await loadAppData();
  }
  async function verifyEmail(email, code){
    await apiFetch('/verify-email', { method: 'POST', body: { email, code } });
    await loadAppData();
  }
  async function logout() {
    try {
      await apiFetch('/logout', { method: 'POST' });
    } finally {
      clearSessionState();
    }
  }

  function replaceMatch(updatedMatch) {
    setMatches((prev) => prev.map((m) => (m.id === updatedMatch.id ? updatedMatch : m)));
  }

  async function createMatch(formData) {
    const data = await callApi('/api/matches', { method: 'POST', body: formData });
    setMatches((prev) => [data.match, ...prev]);
    return data.match;
  }

  async function joinMatch(matchId) {
    const data = await callApi(`/api/matches/${matchId}/join`, { method: 'POST' });
    replaceMatch(data.match);
    return data;
  }

  async function leaveMatch(matchId) {
    const data = await callApi(`/api/matches/${matchId}/leave`, { method: 'POST' });
    replaceMatch(data.match);
    return data;
  }

  async function cancelMatch(matchId) {
    await callApi(`/api/matches/${matchId}`, { method: 'DELETE' });
    setMatches((prev) => prev.filter((m) => m.id !== String(matchId)));
  }

  async function inviteFriendToMatch(matchId, friendEmail) {
    const data = await callApi(`/api/matches/${matchId}/invite`, {
      method: 'POST',
      body: { inviteeEmail: friendEmail },
    });
    setMatches((prev) =>
      prev.map((m) => {
        if (m.id !== String(matchId)) return m;
        const existing = m.invitedEmails || [];
        if (existing.some((e) => e.toLowerCase() === friendEmail.toLowerCase())) return m;
        return { ...m, invitedEmails: [...existing, friendEmail] };
      })
    );
    return data;
  }

  async function respondToInvite(notificationId, accept) {
    const data = await callApi(`/api/invites/${notificationId}/respond`, {
      method: 'POST',
      body: { accept },
    });
    if (data.matches) setMatches(data.matches);
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, isRead: true, status: data.status } : n))
    );
  }

  async function addFriend(friendEmail) {
    await callApi('/api/friends', { method: 'POST', body: { friendEmail } });
    setFriends((prev) => (prev.includes(friendEmail) ? prev : [...prev, friendEmail]));
  }

  async function markAllNotificationsRead() {
    await callApi('/api/notifications/read', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }
  async function updateProfile(profileData) {
    const data = await callApi('/api/users/me', {
      method: 'PUT',
      body: profileData,
    });
    setCurrentUser(data.user);
    setAllUsers((prev) =>
      prev.map((u) => (u.email === data.user.email ? data.user : u))
    );
    return data.user;
  }


  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <HoopsContext.Provider
      value={{
        authChecked,
        currentUser,
        allUsers,
        matches,
        friends,
        notifications,
        unreadCount,
        login,
        verifyEmail,
        logout,
        createMatch,
        joinMatch,
        leaveMatch,
        cancelMatch,
        inviteFriendToMatch,
        respondToInvite,
        addFriend,
        updateProfile,
        markAllNotificationsRead,
        refreshAppData: loadAppData,
      }}
    >
      {children}
    </HoopsContext.Provider>
  );
}

export function useHoops() {
  const context = useContext(HoopsContext);
  if (!context) {
    throw new Error('useHoops must be used within a HoopsProvider');
  }
  return context;
}
