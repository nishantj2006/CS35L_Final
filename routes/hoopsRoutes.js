const express = require('express');
const crypto = require('crypto');
const pool = require('../db');
const { verifySessionCookie } = require('../middleware/auth');

// Routes anyone can call (no login needed)
const publicRouter = express.Router();
// Routes mounted behind requireAuth in server.js; req.user is the logged-in user
const router = express.Router();

function formatDisplayName(email) {
  const prefix = (email || '').split('@')[0];
  return prefix
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ') || 'Bruin Player';
}

// Keep in sync with client/src/data/uclaCourts.js
const SUPPORTED_COURTS = {
  'John Wooden Center - Collins Court 1': 'John Wooden Center',
  'John Wooden Center - Collins Court 2': 'John Wooden Center',
  'John Wooden Center - Collins Court 3': 'John Wooden Center',
  'Hitch Basketball Courts - Court 1': 'Hitch Courts',
  'Hitch Basketball Courts - Court 2': 'Hitch Courts',
  'Student Activities Center (SAC Gym)': 'SAC Gym',
  'Sunset Canyon Recreation Center': 'Sunset Rec',
};

const SKILL_LEVELS = [
  'All Levels Welcome',
  'Casual / Beginner',
  'Intermediate',
  'Competitive / Club',
];

function asTrimmedString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Returns a list of problems with a create-match request; empty means valid.
function validateMatchInput({ title, court, date, time, startsAt, skillLevel }) {
  const errors = [];
  if (!asTrimmedString(title)) errors.push('title');
  if (!asTrimmedString(court)) {
    errors.push('location');
  } else if (!SUPPORTED_COURTS[court]) {
    errors.push('a supported UCLA court');
  }
  if (!asTrimmedString(date) || !asTrimmedString(time)) {
    errors.push('date and time');
  } else {
    const start = new Date(startsAt);
    if (!startsAt || Number.isNaN(start.getTime())) {
      errors.push('a valid start date and time');
    } else if (start.getTime() <= Date.now()) {
      errors.push('a start time in the future');
    }
  }
  if (!asTrimmedString(skillLevel)) {
    errors.push('skill level');
  } else if (!SKILL_LEVELS.includes(skillLevel)) {
    errors.push('a valid skill level');
  }
  return errors;
}

function generateInviteCode() {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

function resolveDisplayName(profileName, email) {
  if (profileName && profileName.trim()) return profileName.trim();
  return formatDisplayName(email);
}

async function getUserByEmail(db, email) {
  if (!email) return null;
  const result = await db.query(
    `SELECT u.id,
            u.email,
            p.display_name AS raw_name,
            COALESCE(p.skill_level, 'Intermediate') AS "skillLevel",
            COALESCE(p.preferred_court, 'John Wooden Center') AS "preferredCourt",
            COALESCE(p.avatar, '') AS avatar,
            COALESCE(p.position, '') AS position
     FROM users u
     LEFT JOIN user_profiles p ON p.user_id = u.id
     WHERE LOWER(u.email) = LOWER($1)`,
    [email.trim()]
  );
  const row = result.rows[0];
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: resolveDisplayName(row.raw_name, row.email),
    skillLevel: row.skillLevel,
    preferredCourt: row.preferredCourt,
    avatar: row.avatar,
    position: row.position
  };
}

async function ensureProfile(db, user) {
  await db.query(
    `INSERT INTO user_profiles (user_id, display_name)
     VALUES ($1, $2)
     ON CONFLICT (user_id) DO NOTHING`,
    [user.id, formatDisplayName(user.email)]
  );
}

// With no matchIdFilter this returns the feed: upcoming games only, soonest first.
// start_time holds UTC wall-clock time, so compare against NOW() in UTC.
// Private matches are only visible to the host, confirmed/waitlisted players, or invitees.
async function fetchFullMatches(db, matchIdFilter = null, viewerUserId = null) {
  const params = [];
  let whereClause = `WHERE m.status <> 'cancelled'`;
  if (matchIdFilter !== null) {
    params.push(matchIdFilter);
    whereClause += ` AND m.id = $${params.length}`;
  } else {
    whereClause += ` AND m.start_time > (NOW() AT TIME ZONE 'UTC')`;
    if (viewerUserId !== null) {
      params.push(viewerUserId);
      const v = `$${params.length}`;
      whereClause += ` AND (
        m.is_private = FALSE
        OR m.host_id = ${v}
        OR EXISTS (
          SELECT 1 FROM match_participants mp
          WHERE mp.match_id = m.id AND mp.user_id = ${v} AND mp.status IN ('confirmed', 'waitlist')
        )
        OR EXISTS (
          SELECT 1 FROM match_invites mi
          WHERE mi.match_id = m.id AND mi.invitee_id = ${v}
        )
      )`;
    } else {
      whereClause += ` AND m.is_private = FALSE`;
    }
  }

  const matchesResult = await db.query(
    `SELECT m.*,
            u.email AS host_email,
            p.display_name AS raw_host_name,
            COALESCE(p.avatar, '') AS host_avatar
     FROM matches m
     JOIN users u ON u.id = m.host_id
     LEFT JOIN user_profiles p ON p.user_id = u.id
     ${whereClause}
     ORDER BY m.start_time ASC NULLS LAST, m.created_at DESC`,
    params
  );

  if (matchesResult.rows.length === 0) {
    return [];
  }

  const matchIds = matchesResult.rows.map((r) => r.id);
  const [participantsResult, invitesResult] = await Promise.all([
    db.query(
      `SELECT mp.match_id,
              mp.team,
              mp.status,
              mp.waitlist_position,
              mp.promoted_from_waitlist,
              mp.joined_at,
              u.id AS user_id,
              u.email,
              p.display_name AS raw_name
       FROM match_participants mp
       JOIN users u ON u.id = mp.user_id
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE mp.match_id = ANY($1::int[])
         AND mp.status IN ('confirmed', 'waitlist')
       ORDER BY mp.waitlist_position ASC NULLS LAST, mp.joined_at ASC`,
      [matchIds]
    ),
    db.query(
      `SELECT mi.match_id, u.email
       FROM match_invites mi
       JOIN users u ON u.id = mi.invitee_id
       WHERE mi.match_id = ANY($1::int[])
         AND mi.status = 'pending'`,
      [matchIds]
    ),
  ]);

  const byMatch = new Map();
  for (const row of matchesResult.rows) {
    byMatch.set(row.id, {
      id: String(row.id),
      title: row.title,
      court: row.court,
      locationCategory: row.location_category,
      date: row.match_date,
      time: row.time_window,
      format: row.format,
      maxPlayers: row.max_players,
      skillLevel: row.skill_level,
      notes: row.description,
      isPrivate: row.is_private,
      inviteCode: row.invite_code,
      createdAt: row.created_at,
      host: {
        email: row.host_email,
        name: resolveDisplayName(row.raw_host_name, row.host_email),
        avatar: row.host_avatar,
      },
      confirmedPlayers: [],
      waitlist: [],
      invitedEmails: [],
    });
  }

  for (const p of participantsResult.rows) {
    const match = byMatch.get(p.match_id);
    if (!match) continue;

    const playerName = resolveDisplayName(p.raw_name, p.email);
    const joinedTime = new Date(p.joined_at).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (p.status === 'confirmed') {
      match.confirmedPlayers.push({
        email: p.email,
        name: playerName,
        team: p.team,
        isHost: p.email.toLowerCase() === match.host.email.toLowerCase(),
        promotedFromWaitlist: p.promoted_from_waitlist,
        joinedAt: joinedTime,
      });
    } else if (p.status === 'waitlist') {
      match.waitlist.push({
        email: p.email,
        name: playerName,
        position: p.waitlist_position,
        joinedAt: joinedTime,
      });
    }
  }

  for (const inv of invitesResult.rows) {
    const match = byMatch.get(inv.match_id);
    if (match && !match.invitedEmails.includes(inv.email)) {
      match.invitedEmails.push(inv.email);
    }
  }

  return Array.from(byMatch.values());
}

/**
 * Atomically adds a user to a match (confirmed roster or FIFO waitlist).
 * Must be called inside an open DB transaction with the match row locked or lockable.
 * With allowWaitlist false, joining a full match is refused instead of waitlisting.
 */
async function joinMatchInTx(client, matchId, user, { allowWaitlist = true } = {}) {
  const matchRes = await client.query(
    `SELECT id, max_players, status FROM matches WHERE id = $1 FOR UPDATE`,
    [matchId]
  );
  if (matchRes.rows.length === 0 || matchRes.rows[0].status === 'cancelled') {
    return { error: 'Match not found or cancelled.', httpStatus: 404 };
  }

  const maxPlayers = matchRes.rows[0].max_players;
  const existingRes = await client.query(
    `SELECT status FROM match_participants WHERE match_id = $1 AND user_id = $2`,
    [matchId, user.id]
  );

  if (existingRes.rows.length > 0) {
    const currentStatus = existingRes.rows[0].status;
    if (currentStatus === 'confirmed' || currentStatus === 'waitlist') {
      return { status: currentStatus, alreadyJoined: true };
    }
  }

  const confirmedRes = await client.query(
    `SELECT team FROM match_participants WHERE match_id = $1 AND status = 'confirmed'`,
    [matchId]
  );

  if (confirmedRes.rows.length < maxPlayers) {
    const teamA = confirmedRes.rows.filter((r) => r.team === 'Team A').length;
    const teamB = confirmedRes.rows.filter((r) => r.team === 'Team B').length;
    const assignedTeam = teamA <= teamB ? 'Team A' : 'Team B';

    await client.query(
      `INSERT INTO match_participants (match_id, user_id, team, status, waitlist_position, promoted_from_waitlist, joined_at)
       VALUES ($1, $2, $3, 'confirmed', NULL, FALSE, NOW())
       ON CONFLICT (match_id, user_id)
       DO UPDATE SET team = EXCLUDED.team,
                     status = 'confirmed',
                     waitlist_position = NULL,
                     promoted_from_waitlist = FALSE,
                     joined_at = NOW()`,
      [matchId, user.id, assignedTeam]
    );
    return { status: 'confirmed', alreadyJoined: false };
  }

  if (!allowWaitlist) {
    return { error: 'This game is full.', httpStatus: 409 };
  }

  const posRes = await client.query(
    `SELECT COALESCE(MAX(waitlist_position), 0) + 1 AS next_pos
     FROM match_participants
     WHERE match_id = $1 AND status = 'waitlist'`,
    [matchId]
  );
  const nextPos = posRes.rows[0].next_pos;

  await client.query(
    `INSERT INTO match_participants (match_id, user_id, team, status, waitlist_position, promoted_from_waitlist, joined_at)
     VALUES ($1, $2, 'unassigned', 'waitlist', $3, FALSE, NOW())
     ON CONFLICT (match_id, user_id)
     DO UPDATE SET team = 'unassigned',
                   status = 'waitlist',
                   waitlist_position = EXCLUDED.waitlist_position,
                   promoted_from_waitlist = FALSE,
                   joined_at = NOW()`,
    [matchId, user.id, nextPos]
  );

  return { status: 'waitlist', position: nextPos, alreadyJoined: false };
}

async function renumberWaitlist(client, matchId) {
  await client.query(
    `WITH ordered AS (
       SELECT id, ROW_NUMBER() OVER (ORDER BY waitlist_position ASC NULLS LAST, joined_at ASC) AS new_pos
       FROM match_participants
       WHERE match_id = $1 AND status = 'waitlist'
     )
     UPDATE match_participants mp
     SET waitlist_position = ordered.new_pos
     FROM ordered
     WHERE mp.id = ordered.id`,
    [matchId]
  );
}

// Silent session probe so logged-out visitors don't trigger a 401 console error
publicRouter.get('/session', async (req, res) => {
  try {
    const outcome = await verifySessionCookie(req, res);
    res.json({ authenticated: Boolean(outcome.user) });
  } catch (err) {
    console.error('Session check failed:', err);
    res.status(500).json({ authenticated: false });
  }
});

// Health check confirming PostgreSQL connectivity & match schema tables
publicRouter.get('/health', async (req, res) => {
  try {
    const result = await pool.query(`SELECT to_regclass('public.matches') AS matches_table`);
    res.json({
      ok: true,
      database: 'postgresql',
      schemaReady: Boolean(result.rows[0].matches_table),
    });
  } catch (err) {
    console.error('Database health check failed:', err.message);
    res.status(503).json({ ok: false, schemaReady: false, message: 'Database unavailable' });
  }
});

// List all registered UCLA users (without passwords)
router.get('/users', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id,
              u.email,
              p.display_name AS raw_name,
              COALESCE(p.skill_level, 'Intermediate') AS "skillLevel",
              COALESCE(p.preferred_court, 'John Wooden Center') AS "preferredCourt",
              COALESCE(p.avatar, '') AS avatar,
              COALESCE(p.position, '') AS position
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       ORDER BY u.id ASC`
    );
    const users = result.rows.map((u) => ({
      id: u.id,
      email: u.email,
      name: resolveDisplayName(u.raw_name, u.email),
      skillLevel: u.skillLevel,
      preferredCourt: u.preferredCourt,
      avatar: u.avatar,
      position: u.position,
    }));
    res.json({ users });
  } catch (err) {
    console.error('Error listing users:', err);
    res.status(500).json({ message: 'Failed to load UCLA players.' });
  }
});

// Profile of the logged-in user
router.get('/users/me', async (req, res) => {
  try {
    const user = await getUserByEmail(pool, req.user.email);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    await ensureProfile(pool, user);
    res.json({ user });
  } catch (err) {
    console.error('Error fetching profile:', err);
    res.status(500).json({ message: 'Failed to fetch user profile.' });
  }
});
const VALID_POSITIONS = [
  'Point Guard (PG)',
  'Shooting Guard (SG)',
  'Small Forward (SF)',
  'Power Forward (PF)',
  'Center (C)',
];
// Create or update athlete profile (Story #4)
router.put('/users/me', async (req, res) => {
  const displayName = asTrimmedString(req.body.displayName);
  const position = asTrimmedString(req.body.position);
  const avatar = asTrimmedString(req.body.avatar);

  if (!displayName || !position || !avatar) {
    return res.status(400).json({ message: 'Please fill out all the criteria.' });
  }
  if (!VALID_POSITIONS.includes(position)) {
    return res.status(400).json({ message: 'Please select a valid basketball position.' });
  }
  if (!avatar.startsWith('data:image/')) {
    return res.status(400).json({ message: 'Please upload a valid image file.' });
  }

  try {
    const existing = await getUserByEmail(pool, req.user.email);
    if (!existing) {
      return res.status(404).json({ message: 'User not found.' });
    }

    await pool.query(
      `INSERT INTO user_profiles (user_id, display_name, position, avatar, updated_at)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (user_id)
       DO UPDATE SET display_name = EXCLUDED.display_name,
                     position = EXCLUDED.position,
                     avatar = EXCLUDED.avatar,
                     updated_at = NOW()`,
      [existing.id, displayName, position, avatar]
    );

    const updatedUser = await getUserByEmail(pool, req.user.email);
    res.json({ user: updatedUser });
  } catch (err) {
    console.error('Error updating athlete profile:', err);
    res.status(500).json({ message: 'Failed to save athlete profile.' });
  }
});
// List upcoming matches visible to the logged-in user
router.get('/matches', async (req, res) => {
  try {
    const matches = await fetchFullMatches(pool, null, req.user.id);
    res.json({ matches });
  } catch (err) {
    console.error('Error fetching matches:', err);
    res.status(500).json({ message: 'Failed to load matches.' });
  }
});

// Create a new match and auto-join host on Team A
router.post('/matches', async (req, res) => {
  const {
    title,
    court,
    format,
    maxPlayers,
    date,
    time,
    startsAt,
    skillLevel,
    notes,
    isPrivate,
  } = req.body;

  const missing = validateMatchInput(req.body);
  if (missing.length > 0) {
    return res.status(400).json({
      message: `Please provide ${missing.join(', ')}.`,
      missing,
    });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const host = await getUserByEmail(client, req.user.email);
    if (!host) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Registered host user not found.' });
    }
    await ensureProfile(client, host);

    const inviteCode = generateInviteCode();
    const insertMatch = await client.query(
      `INSERT INTO matches (
         host_id, title, description, court, location_category,
         format, skill_level, match_date, time_window, max_players,
         is_private, invite_code, start_time
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
               ($13::timestamptz AT TIME ZONE 'UTC'))
       RETURNING id`,
      [
        host.id,
        title.trim(),
        (notes || '').trim(),
        court,
        SUPPORTED_COURTS[court],
        format || '5v5 Full-court',
        skillLevel,
        date.trim(),
        time.trim(),
        Math.min(30, Math.max(2, Number(maxPlayers) || 10)),
        Boolean(isPrivate),
        inviteCode,
        new Date(startsAt).toISOString(),
      ]
    );

    const matchId = insertMatch.rows[0].id;
    await client.query(
      `INSERT INTO match_participants (match_id, user_id, team, status)
       VALUES ($1, $2, 'Team A', 'confirmed')`,
      [matchId, host.id]
    );

    await client.query('COMMIT');
    const [createdMatch] = await fetchFullMatches(pool, matchId);
    res.status(201).json({ match: createdMatch });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error creating match:', err);
    res.status(500).json({ message: 'Failed to create match.' });
  } finally {
    client.release();
  }
});

// Join a match; refused with 409 when the game is full
router.post('/matches/:id/join', async (req, res) => {
  const matchId = Number(req.params.id);
  const { email } = req.user;
  if (!Number.isInteger(matchId)) {
    return res.status(400).json({ message: 'Valid match ID is required.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const user = await getUserByEmail(client, email);
    if (!user) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Registered user not found.' });
    }
    await ensureProfile(client, user);

    const outcome = await joinMatchInTx(client, matchId, user, { allowWaitlist: false });
    if (outcome.error) {
      await client.query('ROLLBACK');
      return res.status(outcome.httpStatus || 400).json({ message: outcome.error });
    }

    await client.query('COMMIT');
    const [updatedMatch] = await fetchFullMatches(pool, matchId);
    res.json({ success: true, ...outcome, match: updatedMatch });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error joining match:', err);
    res.status(500).json({ message: 'Failed to join match.' });
  } finally {
    client.release();
  }
});

// Leave a match and automatically promote the #1 waitlist player if applicable
router.post('/matches/:id/leave', async (req, res) => {
  const matchId = Number(req.params.id);
  const { email } = req.user;
  if (!Number.isInteger(matchId)) {
    return res.status(400).json({ message: 'Valid match ID is required.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const matchRes = await client.query(
      `SELECT id, title, court FROM matches WHERE id = $1 FOR UPDATE`,
      [matchId]
    );
    if (matchRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Match not found.' });
    }
    const matchRow = matchRes.rows[0];

    const user = await getUserByEmail(client, email);
    if (!user) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'User not found.' });
    }

    const existingRes = await client.query(
      `SELECT status FROM match_participants WHERE match_id = $1 AND user_id = $2`,
      [matchId, user.id]
    );
    if (existingRes.rows.length === 0) {
      await client.query('ROLLBACK');
      const [match] = await fetchFullMatches(pool, matchId);
      return res.json({ success: true, match });
    }

    const prevStatus = existingRes.rows[0].status;
    await client.query(
      `UPDATE match_participants
       SET status = 'dropped', waitlist_position = NULL, team = 'unassigned'
       WHERE match_id = $1 AND user_id = $2`,
      [matchId, user.id]
    );

    let promotedEmail = null;
    if (prevStatus === 'confirmed') {
      const nextWaiterRes = await client.query(
        `SELECT mp.id, mp.user_id, u.email
         FROM match_participants mp
         JOIN users u ON u.id = mp.user_id
         WHERE mp.match_id = $1 AND mp.status = 'waitlist'
         ORDER BY mp.waitlist_position ASC NULLS LAST, mp.joined_at ASC
         LIMIT 1`,
        [matchId]
      );

      if (nextWaiterRes.rows.length > 0) {
        const waiter = nextWaiterRes.rows[0];
        promotedEmail = waiter.email;

        const remainingConfirmed = await client.query(
          `SELECT team FROM match_participants WHERE match_id = $1 AND status = 'confirmed'`,
          [matchId]
        );
        const teamA = remainingConfirmed.rows.filter((r) => r.team === 'Team A').length;
        const teamB = remainingConfirmed.rows.filter((r) => r.team === 'Team B').length;
        const assignedTeam = teamA <= teamB ? 'Team A' : 'Team B';

        await client.query(
          `UPDATE match_participants
           SET status = 'confirmed',
               team = $1,
               waitlist_position = NULL,
               promoted_from_waitlist = TRUE,
               joined_at = NOW()
           WHERE id = $2`,
          [assignedTeam, waiter.id]
        );

        await client.query(
          `INSERT INTO notifications (user_id, type, title, message, match_id)
           VALUES ($1, 'waitlist_promoted', $2, $3, $4)`,
          [
            waiter.user_id,
            'You got off the waitlist!',
            `A spot opened up! You are now confirmed to play in "${matchRow.title}" at ${matchRow.court}.`,
            matchId,
          ]
        );
      }
    }

    await renumberWaitlist(client, matchId);
    await client.query('COMMIT');

    const [updatedMatch] = await fetchFullMatches(pool, matchId);
    res.json({ success: true, promotedEmail, match: updatedMatch });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error leaving match:', err);
    res.status(500).json({ message: 'Failed to leave match.' });
  } finally {
    client.release();
  }
});

// Host cancels a match
router.delete('/matches/:id', async (req, res) => {
  const matchId = Number(req.params.id);
  const { email } = req.user;
  if (!Number.isInteger(matchId)) {
    return res.status(400).json({ message: 'Valid match ID is required.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const user = await getUserByEmail(client, email);
    if (!user) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'User not found.' });
    }

    const matchRes = await client.query(
      `SELECT id, host_id, title, court FROM matches WHERE id = $1 FOR UPDATE`,
      [matchId]
    );
    if (matchRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Match not found.' });
    }
    const matchRow = matchRes.rows[0];
    if (matchRow.host_id !== user.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({ message: 'Only the host can cancel this match.' });
    }

    await client.query(`UPDATE matches SET status = 'cancelled' WHERE id = $1`, [matchId]);
    await client.query(
      `INSERT INTO notifications (user_id, type, title, message, match_id)
       SELECT mp.user_id,
              'match_cancelled',
              'Match Cancelled',
              $2,
              $1
       FROM match_participants mp
       WHERE mp.match_id = $1
         AND mp.user_id <> $3
         AND mp.status IN ('confirmed', 'waitlist')`,
      [matchId, `"${matchRow.title}" at ${matchRow.court} was cancelled by the host.`, user.id]
    );

    await client.query('COMMIT');
    res.json({ success: true });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error cancelling match:', err);
    res.status(500).json({ message: 'Failed to cancel match.' });
  } finally {
    client.release();
  }
});

// Get accepted friends of the logged-in user
router.get('/friends', async (req, res) => {
  try {
    const user = await getUserByEmail(pool, req.user.email);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const result = await pool.query(
      `SELECT DISTINCT u.email
       FROM friendships f
       JOIN users u ON u.id = CASE WHEN f.user_id = $1 THEN f.friend_id ELSE f.user_id END
       WHERE (f.user_id = $1 OR f.friend_id = $1)
         AND f.status = 'accepted'`,
      [user.id]
    );
    res.json({ friends: result.rows.map((r) => r.email) });
  } catch (err) {
    console.error('Error fetching friends:', err);
    res.status(500).json({ message: 'Failed to load friends.' });
  }
});

// Add a UCLA player as a friend
router.post('/friends', async (req, res) => {
  const userEmail = req.user.email;
  const friendEmail = (req.body.friendEmail || '').trim().toLowerCase();
  if (!userEmail || !friendEmail || userEmail === friendEmail) {
    return res.status(400).json({ message: 'Valid user and friend emails are required.' });
  }

  try {
    const user = await getUserByEmail(pool, userEmail);
    const friend = await getUserByEmail(pool, friendEmail);
    if (!user || !friend) {
      return res.status(404).json({ message: 'User not found.' });
    }

    await pool.query(
      `INSERT INTO friendships (user_id, friend_id, status)
       VALUES ($1, $2, 'accepted')
       ON CONFLICT (user_id, friend_id)
       DO UPDATE SET status = 'accepted'`,
      [user.id, friend.id]
    );
    res.status(201).json({ success: true, friendEmail: friend.email });
  } catch (err) {
    console.error('Error adding friend:', err);
    res.status(500).json({ message: 'Failed to add friend.' });
  }
});

// Invite a friend to a match and send them a notification
router.post('/matches/:id/invite', async (req, res) => {
  const matchId = Number(req.params.id);
  const inviterEmail = req.user.email;
  const inviteeEmail = (req.body.inviteeEmail || '').trim().toLowerCase();

  if (!Number.isInteger(matchId) || !inviterEmail || !inviteeEmail || inviterEmail === inviteeEmail) {
    return res.status(400).json({ message: 'Valid match, inviter, and invitee are required.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const inviter = await getUserByEmail(client, inviterEmail);
    const invitee = await getUserByEmail(client, inviteeEmail);
    if (!inviter || !invitee) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Inviter or invitee not found.' });
    }

    const matchRes = await client.query(
      `SELECT id, title, court, match_date, time_window, status FROM matches WHERE id = $1`,
      [matchId]
    );
    if (matchRes.rows.length === 0 || matchRes.rows[0].status === 'cancelled') {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Match not found.' });
    }
    const matchRow = matchRes.rows[0];

    const alreadyRes = await client.query(
      `SELECT status FROM match_participants WHERE match_id = $1 AND user_id = $2`,
      [matchId, invitee.id]
    );
    if (alreadyRes.rows.length > 0 && ['confirmed', 'waitlist'].includes(alreadyRes.rows[0].status)) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: `${invitee.name} is already in this match.` });
    }

    const inviteRes = await client.query(
      `INSERT INTO match_invites (match_id, inviter_id, invitee_id, status)
       VALUES ($1, $2, $3, 'pending')
       ON CONFLICT (match_id, invitee_id)
       DO UPDATE SET inviter_id = EXCLUDED.inviter_id, status = 'pending', created_at = NOW()
       RETURNING id`,
      [matchId, inviter.id, invitee.id]
    );
    const inviteId = inviteRes.rows[0].id;

    // Retire older unread notifications for this invite before inserting a fresh one
    await client.query(
      `UPDATE notifications SET is_read = TRUE WHERE invite_id = $1 AND user_id = $2`,
      [inviteId, invitee.id]
    );

    await client.query(
      `INSERT INTO notifications (user_id, type, title, message, match_id, invite_id)
       VALUES ($1, 'match_invite', $2, $3, $4, $5)`,
      [
        invitee.id,
        `${inviter.name} invited you to play!`,
        `Pickup game: "${matchRow.title}" at ${matchRow.court} (${matchRow.match_date} @ ${matchRow.time_window}).`,
        matchId,
        inviteId,
      ]
    );

    await client.query('COMMIT');
    res.status(201).json({ success: true, recipient: invitee.name });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error sending match invite:', err);
    res.status(500).json({ message: 'Failed to send invite.' });
  } finally {
    client.release();
  }
});

// Respond to a match invite notification (Accept auto-joins the match)
router.post('/invites/:notificationId/respond', async (req, res) => {
  const notificationId = Number(req.params.notificationId);
  const { email } = req.user;
  const accept = Boolean(req.body.accept);

  if (!Number.isInteger(notificationId)) {
    return res.status(400).json({ message: 'Valid notification ID is required.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const user = await getUserByEmail(client, email);
    if (!user) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'User not found.' });
    }

    const notifRes = await client.query(
      `SELECT id, match_id, invite_id FROM notifications WHERE id = $1 AND user_id = $2`,
      [notificationId, user.id]
    );
    if (notifRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Notification not found.' });
    }
    const { match_id: matchId, invite_id: inviteId } = notifRes.rows[0];

    const newStatus = accept ? 'accepted' : 'declined';
    let joinResult = null;
    if (accept && matchId) {
      joinResult = await joinMatchInTx(client, matchId, user, { allowWaitlist: false });
      if (joinResult.error) {
        await client.query('ROLLBACK');
        return res.status(joinResult.httpStatus || 400).json({ message: joinResult.error });
      }
    }

    if (inviteId) {
      await client.query(`UPDATE match_invites SET status = $1 WHERE id = $2`, [newStatus, inviteId]);
    }
    await client.query(`UPDATE notifications SET is_read = TRUE WHERE id = $1`, [notificationId]);

    await client.query('COMMIT');
    const matches = await fetchFullMatches(pool, null, user.id);
    res.json({ success: true, status: newStatus, joinResult, matches });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error responding to invite:', err);
    res.status(500).json({ message: 'Failed to respond to invite.' });
  } finally {
    client.release();
  }
});

// Get notifications for the logged-in user
router.get('/notifications', async (req, res) => {
  try {
    const user = await getUserByEmail(pool, req.user.email);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const result = await pool.query(
      `SELECT n.id,
              n.type,
              n.title,
              n.message,
              n.match_id,
              n.invite_id,
              n.is_read,
              n.created_at,
              mi.status AS invite_status
       FROM notifications n
       LEFT JOIN match_invites mi ON mi.id = n.invite_id
       WHERE n.user_id = $1
       ORDER BY n.created_at DESC
       LIMIT 50`,
      [user.id]
    );

    const notifications = result.rows.map((r) => ({
      id: r.id,
      recipientEmail: user.email,
      type: r.type,
      title: r.title,
      message: r.message,
      matchId: r.match_id ? String(r.match_id) : null,
      status: r.invite_status || null,
      isRead: r.is_read,
      date: new Date(r.created_at).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    }));

    res.json({ notifications });
  } catch (err) {
    console.error('Error loading notifications:', err);
    res.status(500).json({ message: 'Failed to load notifications.' });
  }
});

// Mark all of the logged-in user's notifications as read
router.post('/notifications/read', async (req, res) => {
  try {
    const user = await getUserByEmail(pool, req.user.email);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    await pool.query(`UPDATE notifications SET is_read = TRUE WHERE user_id = $1`, [user.id]);
    res.json({ success: true });
  } catch (err) {
    console.error('Error marking notifications read:', err);
    res.status(500).json({ message: 'Failed to mark notifications read.' });
  }
});

module.exports = { router, publicRouter };
