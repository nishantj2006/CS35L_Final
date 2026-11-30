CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS email_verification_codes (
    user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    code_hash VARCHAR(64) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    attempts INT NOT NULL DEFAULT 0
);
-- Optional player profile details kept separate so the users auth table stays untouched
CREATE TABLE IF NOT EXISTS user_profiles (
    user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    display_name VARCHAR(100) NOT NULL,
    position VARCHAR(50) NOT NULL DEFAULT '',
    skill_level VARCHAR(50) NOT NULL DEFAULT 'Intermediate',
    preferred_court VARCHAR(100) NOT NULL DEFAULT 'John Wooden Center',
    avatar TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Keep existing user_profiles tables compatible across schema revisions
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS position VARCHAR(50) NOT NULL DEFAULT '';
ALTER TABLE user_profiles ALTER COLUMN avatar TYPE TEXT;

-- Friendships / connections between UCLA players
CREATE TABLE IF NOT EXISTS friendships (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    friend_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'blocked')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_friendship UNIQUE (user_id, friend_id),
    CONSTRAINT check_no_self_friendship CHECK (user_id <> friend_id)
);

-- Pickup basketball matches
CREATE TABLE IF NOT EXISTS matches (
    id SERIAL PRIMARY KEY,
    host_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(100) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    court VARCHAR(100) NOT NULL,
    location_category VARCHAR(50) NOT NULL,
    format VARCHAR(50) NOT NULL,
    skill_level VARCHAR(50) NOT NULL DEFAULT 'All Levels Welcome',
    match_date VARCHAR(50) NOT NULL,
    time_window VARCHAR(50) NOT NULL,
    start_time TIMESTAMP,
    max_players INT NOT NULL DEFAULT 10 CHECK (max_players >= 2 AND max_players <= 30),
    is_private BOOLEAN NOT NULL DEFAULT FALSE,
    invite_code VARCHAR(32) UNIQUE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'cancelled')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Match confirmed roster and FIFO waitlist queue
CREATE TABLE IF NOT EXISTS match_participants (
    id SERIAL PRIMARY KEY,
    match_id INT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    team VARCHAR(20) NOT NULL DEFAULT 'unassigned' CHECK (team IN ('Team A', 'Team B', 'unassigned')),
    status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'waitlist', 'dropped')),
    waitlist_position INT,
    promoted_from_waitlist BOOLEAN NOT NULL DEFAULT FALSE,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_match_participant UNIQUE (match_id, user_id)
);

-- Direct match invitations between friends/players
CREATE TABLE IF NOT EXISTS match_invites (
    id SERIAL PRIMARY KEY,
    match_id INT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    inviter_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    invitee_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_match_invite UNIQUE (match_id, invitee_id),
    CONSTRAINT check_no_self_invite CHECK (inviter_id <> invitee_id)
);

-- In-app notifications for invites, waitlist promotions, and match updates
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(30) NOT NULL CHECK (type IN ('match_invite', 'waitlist_promoted', 'match_cancelled', 'match_updated', 'friend_request', 'system')),
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    match_id INT REFERENCES matches(id) ON DELETE CASCADE,
    invite_id INT REFERENCES match_invites(id) ON DELETE CASCADE,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for match filtering, roster lookup, and notification badges
CREATE INDEX IF NOT EXISTS idx_matches_status_category ON matches(status, location_category);
CREATE INDEX IF NOT EXISTS idx_matches_host ON matches(host_id);
CREATE INDEX IF NOT EXISTS idx_participants_match_status ON match_participants(match_id, status, waitlist_position);
CREATE INDEX IF NOT EXISTS idx_friendships_user_status ON friendships(user_id, status);
CREATE INDEX IF NOT EXISTS idx_invites_invitee_status ON match_invites(invitee_id, status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read, created_at DESC);
