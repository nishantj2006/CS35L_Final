import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { INITIAL_USERS, INITIAL_MATCHES } from '../data/initialData';

const API_BASE = 'http://localhost:5001/api';
const HoopsContext = createContext();

function readLocalJson(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

export function HoopsProvider({ children }) {
  const [isLiveDb, setIsLiveDb] = useState(false);
  const [dbStatus, setDbStatus] = useState('checking'); // 'checking' | 'connected' | 'offline' | 'schema-missing'

  const [currentUser, setCurrentUser] = useState(() => readLocalJson('bruin_hoops_user', null));
  const [allUsers, setAllUsers] = useState(() => readLocalJson('bruin_hoops_all_users', INITIAL_USERS));
  const [matches, setMatches] = useState(() => readLocalJson('bruin_hoops_matches', INITIAL_MATCHES));
  const [friends, setFriends] = useState(() =>
    readLocalJson('bruin_hoops_friends', [
      'alex.chen@g.ucla.edu',
      'sarah.w@ucla.edu',
      'marcus.j@g.ucla.edu',
      'david.kim@ucla.edu',
    ])
  );
  const [notifications, setNotifications] = useState(() =>
    readLocalJson('bruin_hoops_notifications', [
      {
        id: 'notif-welcome',
        recipientEmail: 'joebruin@g.ucla.edu',
        type: 'system',
        title: 'Welcome to Bruin Hoops! 🏀',
        message: 'Find and organize pickup basketball games across UCLA campus.',
        date: 'Just now',
        isRead: false,
      },
    ])
  );

  const fetchLiveState = useCallback(async (userEmail) => {
    const [matchesRes, usersRes] = await Promise.all([
      fetch(`${API_BASE}/matches`),
      fetch(`${API_BASE}/users`),
    ]);

    if (matchesRes.ok) {
      const mData = await matchesRes.json();
      setMatches(mData.matches || []);
    }
    if (usersRes.ok) {
      const uData = await usersRes.json();
      setAllUsers(uData.users || []);
    }

    if (userEmail) {
      const encoded = encodeURIComponent(userEmail);
      const [meRes, friendsRes, notifRes] = await Promise.all([
        fetch(`${API_BASE}/users/me?email=${encoded}`),
        fetch(`${API_BASE}/friends?email=${encoded}`),
        fetch(`${API_BASE}/notifications?email=${encoded}`),
      ]);

      if (meRes.status === 404) {
        // Stale offline demo user not registered in PostgreSQL
        setCurrentUser(null);
        localStorage.removeItem('bruin_hoops_user');
        setFriends([]);
        setNotifications([]);
        return;
      }

      if (meRes.ok) {
        const meData = await meRes.json();
        setCurrentUser(meData.user);
      }
      if (friendsRes.ok) {
        const fData = await friendsRes.json();
        setFriends(fData.friends || []);
      }
      if (notifRes.ok) {
        const nData = await notifRes.json();
        setNotifications(nData.notifications || []);
      }
    }
  }, []);

  // Probe backend API & PostgreSQL schema on mount
  useEffect(() => {
    let active = true;

    async function initConnection() {
      try {
        const res = await fetch(`${API_BASE}/health`);
        if (!res.ok) throw new Error('Health check failed');
        const health = await res.json();
        if (!active) return;

        if (health.ok && health.schemaReady) {
          setIsLiveDb(true);
          setDbStatus('connected');
          await fetchLiveState(currentUser?.email);
        } else {
          setIsLiveDb(false);
          setDbStatus('schema-missing');
        }
      } catch {
        if (!active) return;
        setIsLiveDb(false);
        setDbStatus('offline');
      }
    }

    initConnection();
    return () => {
      active = false;
    };
  }, [fetchLiveState]);

  // Keep live DB state synced across players every 10s
  useEffect(() => {
    if (!isLiveDb) return;
    const timer = setInterval(() => {
      fetchLiveState(currentUser?.email).catch(() => {});
    }, 10000);
    return () => clearInterval(timer);
  }, [isLiveDb, currentUser?.email, fetchLiveState]);

  // Persist current user session
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('bruin_hoops_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('bruin_hoops_user');
    }
  }, [currentUser]);

  // Persist offline mode data to localStorage only when not using live PostgreSQL
  useEffect(() => {
    if (!isLiveDb) {
      localStorage.setItem('bruin_hoops_matches', JSON.stringify(matches));
    }
  }, [matches, isLiveDb]);

  useEffect(() => {
    if (!isLiveDb) {
      localStorage.setItem('bruin_hoops_all_users', JSON.stringify(allUsers));
    }
  }, [allUsers, isLiveDb]);

  useEffect(() => {
    if (!isLiveDb) {
      localStorage.setItem('bruin_hoops_friends', JSON.stringify(friends));
    }
  }, [friends, isLiveDb]);

  useEffect(() => {
    if (!isLiveDb) {
      localStorage.setItem('bruin_hoops_notifications', JSON.stringify(notifications));
    }
  }, [notifications, isLiveDb]);

  async function login(userData) {
    const email = userData.email.toLowerCase().trim();
    if (isLiveDb) {
      const meRes = await fetch(`${API_BASE}/users/me?email=${encodeURIComponent(email)}`);
      if (meRes.ok) {
        const { user } = await meRes.json();
        setCurrentUser(user);
        await fetchLiveState(user.email);
        return;
      }
    }

    let existing = allUsers.find((u) => u.email.toLowerCase() === email);
    if (!existing) {
      const defaultName = email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (l) => l.toUpperCase());
      existing = {
        email,
        name: defaultName,
        skillLevel: 'Intermediate',
        preferredCourt: 'John Wooden Center',
        avatar: '🏀',
      };
      setAllUsers((prev) => [...prev, existing]);
    }
    setCurrentUser(existing);
  }

  function logout() {
    setCurrentUser(null);
    localStorage.removeItem('bruin_hoops_user');
    if (isLiveDb) {
      setFriends([]);
      setNotifications([]);
    }
  }

  function switchUser(email) {
    if (isLiveDb) return;
    const found = allUsers.find((u) => u.email === email);
    if (found) {
      setCurrentUser(found);
    }
  }

  async function createMatch(formData) {
    if (isLiveDb) {
      const res = await fetch(`${API_BASE}/matches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hostEmail: currentUser.email,
          ...formData,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to create match.');
      }
      setMatches((prev) => [data.match, ...prev]);
      return data.match;
    }

    const newMatch = {
      id: `match-${Date.now()}`,
      title: formData.title,
      court: formData.court,
      locationCategory: formData.locationCategory || 'John Wooden Center',
      date: formData.date || 'Today',
      time: formData.time || '6:00 PM',
      format: formData.format || '5v5 Full-court',
      maxPlayers: Number(formData.maxPlayers) || 10,
      skillLevel: formData.skillLevel || 'All Levels Welcome',
      notes: formData.notes || '',
      host: {
        email: currentUser.email,
        name: currentUser.name,
        avatar: currentUser.avatar,
      },
      confirmedPlayers: [
        {
          email: currentUser.email,
          name: currentUser.name,
          team: 'Team A',
          isHost: true,
          joinedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
      waitlist: [],
      isPrivate: Boolean(formData.isPrivate),
      inviteCode: Math.random().toString(36).substring(2, 8).toUpperCase(),
      createdAt: new Date().toISOString(),
    };

    setMatches((prev) => [newMatch, ...prev]);
    return newMatch;
  }

  async function joinMatch(matchId, customUser = currentUser) {
    if (!customUser) return { success: false, reason: 'Must be logged in' };

    if (isLiveDb) {
      const res = await fetch(`${API_BASE}/matches/${matchId}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: customUser.email }),
      });
      const data = await res.json();
      if (res.ok && data.match) {
        setMatches((prev) => prev.map((m) => (m.id === String(matchId) ? data.match : m)));
        return { success: true, status: data.status };
      }
      return { success: false, reason: data.message };
    }

    let resultStatus = 'confirmed';
    setMatches((prev) =>
      prev.map((match) => {
        if (match.id !== matchId) return match;
        const inConfirmed = match.confirmedPlayers.some((p) => p.email === customUser.email);
        const inWaitlist = match.waitlist.some((p) => p.email === customUser.email);
        if (inConfirmed || inWaitlist) return match;

        if (match.confirmedPlayers.length < match.maxPlayers) {
          const teamA = match.confirmedPlayers.filter((p) => p.team === 'Team A').length;
          const teamB = match.confirmedPlayers.filter((p) => p.team === 'Team B').length;
          const assignedTeam = teamA <= teamB ? 'Team A' : 'Team B';
          resultStatus = 'confirmed';
          return {
            ...match,
            confirmedPlayers: [
              ...match.confirmedPlayers,
              {
                email: customUser.email,
                name: customUser.name,
                team: assignedTeam,
                joinedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              },
            ],
          };
        }

        resultStatus = 'waitlist';
        const position = match.waitlist.length + 1;
        return {
          ...match,
          waitlist: [
            ...match.waitlist,
            {
              email: customUser.email,
              name: customUser.name,
              position,
              joinedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
          ],
        };
      })
    );

    return { success: true, status: resultStatus };
  }

  async function leaveMatch(matchId, userEmail = currentUser?.email) {
    if (!userEmail) return;

    if (isLiveDb) {
      const res = await fetch(`${API_BASE}/matches/${matchId}/leave`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail }),
      });
      const data = await res.json();
      if (res.ok && data.match) {
        setMatches((prev) => prev.map((m) => (m.id === String(matchId) ? data.match : m)));
        await fetchLiveState(currentUser?.email);
      }
      return;
    }

    let promotedPlayer = null;
    let matchTitle = '';
    let matchCourt = '';

    setMatches((prev) =>
      prev.map((match) => {
        if (match.id !== matchId) return match;

        matchTitle = match.title;
        matchCourt = match.court;

        const wasConfirmed = match.confirmedPlayers.some((p) => p.email === userEmail);
        const wasWaitlisted = match.waitlist.some((p) => p.email === userEmail);
        if (!wasConfirmed && !wasWaitlisted) return match;

        const newConfirmed = match.confirmedPlayers.filter((p) => p.email !== userEmail);
        let newWaitlist = [...match.waitlist];

        if (wasConfirmed && newWaitlist.length > 0) {
          promotedPlayer = newWaitlist.shift();
          const teamA = newConfirmed.filter((p) => p.team === 'Team A').length;
          const teamB = newConfirmed.filter((p) => p.team === 'Team B').length;

          newConfirmed.push({
            email: promotedPlayer.email,
            name: promotedPlayer.name,
            team: teamA <= teamB ? 'Team A' : 'Team B',
            joinedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            promotedFromWaitlist: true,
          });
          newWaitlist = newWaitlist.map((p, idx) => ({ ...p, position: idx + 1 }));
        } else if (wasWaitlisted) {
          newWaitlist = newWaitlist
            .filter((p) => p.email !== userEmail)
            .map((p, idx) => ({ ...p, position: idx + 1 }));
        }

        return {
          ...match,
          confirmedPlayers: newConfirmed,
          waitlist: newWaitlist,
        };
      })
    );

    if (promotedPlayer) {
      setNotifications((prev) => [
        {
          id: `notif-promo-${Date.now()}`,
          recipientEmail: promotedPlayer.email,
          type: 'waitlist_promoted',
          title: 'You got off the waitlist! 🏀🎉',
          message: `A spot opened up! You are now confirmed to play in "${matchTitle}" at ${matchCourt}.`,
          matchId,
          date: 'Just now',
          isRead: false,
        },
        ...prev,
      ]);
    }
  }

  async function cancelMatch(matchId) {
    if (isLiveDb) {
      const res = await fetch(`${API_BASE}/matches/${matchId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: currentUser.email }),
      });
      if (res.ok) {
        setMatches((prev) => prev.filter((m) => m.id !== String(matchId)));
      }
      return;
    }

    setMatches((prev) => prev.filter((m) => m.id !== matchId));
  }

  async function inviteFriendToMatch(matchId, friendEmail) {
    if (isLiveDb) {
      const res = await fetch(`${API_BASE}/matches/${matchId}/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inviterEmail: currentUser.email,
          inviteeEmail: friendEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to send invite.');
      }
      return data;
    }

    const match = matches.find((m) => m.id === matchId);
    if (!match) return;

    const friend = allUsers.find((u) => u.email === friendEmail);
    const friendName = friend ? friend.name : friendEmail;

    const newNotif = {
      id: `invite-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      recipientEmail: friendEmail,
      senderEmail: currentUser.email,
      senderName: currentUser.name,
      type: 'match_invite',
      title: `${currentUser.name} invited you to play! 🏀`,
      message: `Pickup game: "${match.title}" at ${match.court} (${match.date} @ ${match.time}).`,
      matchId,
      status: 'pending',
      date: 'Just now',
      isRead: false,
    };

    setNotifications((prev) => [newNotif, ...prev]);
    return { success: true, recipient: friendName };
  }

  async function respondToInvite(notificationId, accept) {
    if (isLiveDb) {
      const res = await fetch(`${API_BASE}/invites/${notificationId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: currentUser.email, accept }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.matches) setMatches(data.matches);
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === notificationId ? { ...n, isRead: true, status: data.status } : n
          )
        );
      }
      return;
    }

    const notif = notifications.find((n) => n.id === notificationId);
    if (!notif) return;

    if (accept && notif.matchId) {
      await joinMatch(notif.matchId, currentUser);
    }

    setNotifications((prev) =>
      prev.map((n) => {
        if (n.id !== notificationId) return n;
        return {
          ...n,
          isRead: true,
          status: accept ? 'accepted' : 'declined',
        };
      })
    );
  }

  async function addFriend(friendEmail) {
    if (isLiveDb) {
      const res = await fetch(`${API_BASE}/friends`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userEmail: currentUser.email,
          friendEmail,
        }),
      });
      if (res.ok) {
        setFriends((prev) => (prev.includes(friendEmail) ? prev : [...prev, friendEmail]));
      }
      return;
    }

    if (!friends.includes(friendEmail)) {
      setFriends((prev) => [...prev, friendEmail]);
    }
  }

  async function markAllNotificationsRead() {
    if (isLiveDb && currentUser?.email) {
      await fetch(`${API_BASE}/notifications/read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: currentUser.email }),
      });
    }

    setNotifications((prev) =>
      prev.map((n) =>
        n.recipientEmail?.toLowerCase() === currentUser?.email?.toLowerCase()
          ? { ...n, isRead: true }
          : n
      )
    );
  }

  const userNotifications = isLiveDb
    ? notifications
    : notifications.filter(
        (n) => n.recipientEmail?.toLowerCase() === currentUser?.email?.toLowerCase()
      );
  const unreadCount = userNotifications.filter((n) => !n.isRead).length;

  return (
    <HoopsContext.Provider
      value={{
        isLiveDb,
        dbStatus,
        currentUser,
        allUsers,
        matches,
        friends,
        notifications: userNotifications,
        unreadCount,
        login,
        logout,
        switchUser,
        createMatch,
        joinMatch,
        leaveMatch,
        cancelMatch,
        inviteFriendToMatch,
        respondToInvite,
        addFriend,
        markAllNotificationsRead,
        refreshLiveState: () => isLiveDb && fetchLiveState(currentUser?.email),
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
