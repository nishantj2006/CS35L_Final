# Bruin Hoops

Finding a pickup basketball game at UCLA usually means showing up at Wooden and hoping there's a run going. Bruin Hoops fixes that. Students can post a game at a campus court, browse what's coming up, and grab a spot before it fills.

Built for CS 35L.

## What you can do

- **Sign up with your UCLA email.** Only `@ucla.edu` and `@g.ucla.edu` addresses can make an account.
- **Host a game** at Wooden, Hitch, the SAC, or Sunset Rec. Pick the date, time, skill level, and how many players you want.
- **Browse upcoming games.** The feed shows games that haven't started yet, soonest first, and you can filter by court or search by title, court, or host.
- **Join a game** with one click. Teams are balanced automatically, and full games are clearly marked.
- **Add friends and invite them** to your games. Invites show up in their notifications.
- **Make a game private** so only the people you invite can see it.
- **Set up your profile** with a display name, position, and photo.

## What you'll need

- **Node.js 20 or newer.** We've been using Node 23. Check yours with `node -v`.
- **PostgreSQL** (we use version 17). This is the database where users and games are stored.

### Installing PostgreSQL

If you don't have it yet:

- **Mac:** the easiest route is the installer from [postgresql.org/download](https://www.postgresql.org/download/macosx/), or `brew install postgresql@17` followed by `brew services start postgresql@17` if you use Homebrew.
- **Windows:** use the installer from [postgresql.org/download](https://www.postgresql.org/download/windows/).
- **Linux:** `sudo apt install postgresql`, then `sudo service postgresql start`.

The installer will ask you to set a password for the `postgres` user. Write it down, because you'll need it in a minute.

## Getting it running

You only have to do steps 1 through 4 once.

### 1. Get the code

```bash
git clone https://github.com/nishantj2006/CS35L_Final.git
cd CS35L_Final
```

### 2. Create the database

Open `psql` (or the SQL Shell that came with PostgreSQL) and run:

```sql
CREATE DATABASE cs35l_db;
```

Then load the tables from inside the project folder:

```bash
psql -h localhost -U postgres -d cs35l_db -f schema.sql
```

> **Mac tip:** if your terminal says `psql: command not found` and you used the official installer, it lives at `/Library/PostgreSQL/17/bin/psql`. You can run it with that full path.

### 3. Set up your `.env` file

The server reads its settings from a `.env` file in the project folder. There's a template you can copy:

```bash
cp .env.example .env
```

Open `.env` and change two things:

- `DB_PASSWORD`: the postgres password you set when installing.
- `JWT_SECRET`: any long random string. This is what keeps logins secure. Here's a quick way to make one:

  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

The other values (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`) should already work if you used the defaults.

Don't commit your `.env` file. It's already in `.gitignore`.

### 4. Install dependencies

The server and the website have their own packages, so install both:

```bash
npm install
cd client && npm install && cd ..
```

### 5. Start the app

You'll need **two terminal windows**, one for the server and one for the website.

**Terminal 1, the server:**

```bash
npm start
```

You should see `Server running on http://localhost:5001`.

**Terminal 2, the website:**

```bash
cd client
npm run dev
```

Now open **http://localhost:5173** in your browser. That's the app.

## Trying it out

The database starts out empty, so here's a quick way to see everything working:

1. Click **Need an account? Register** and sign up with any UCLA-style email, like `joe.bruin@g.ucla.edu`. Passwords need at least 8 characters, with an uppercase letter, a lowercase letter, and a number or symbol.
2. Log in and click **+ Host a Match** to create a game.
3. Open a private/incognito window, register a second account, and you'll see the first account's game in the feed. Hit **Join**.

The feed refreshes every 10 seconds, so changes from the other account show up on their own.

## Running the tests

We have end-to-end tests that open a real browser and click through the app: registering, creating a game, and joining someone else's game.

The first time, install the browser that Playwright uses:

```bash
npx playwright install chromium
```

After that, just run:

```bash
npm run test:e2e
```

That's it. The tests start the server and the website for you (or reuse them if they're already running). PostgreSQL does need to be running, though.

The tests create a few throwaway accounts (emails starting with `e2e` or `dupe`) each time they run. They're harmless, but you can clear them out whenever you like.

## When something goes wrong

**`JWT_SECRET is not set`**
The server won't start without it. Make sure you created `.env` (step 3) and filled in `JWT_SECRET`.

**`password authentication failed for user "postgres"`**
The `DB_PASSWORD` in `.env` doesn't match your postgres password.

**`database "cs35l_db" does not exist`**
You skipped creating the database. Go back to step 2.

**`relation "users" does not exist`**
The database exists but the tables don't. Run the `psql ... -f schema.sql` command from step 2.

**`EADDRINUSE` / port already in use**
Something is already running on port 5001 or 5173, usually an old copy of the app in another terminal. Close it and try again. On Mac you can find it with `lsof -i :5001`.

**The page loads but you can't log in, or nothing shows up**
Make sure the server (Terminal 1) is still running. The website can't do anything without it.

**I pulled new changes and something broke**
Run `npm install` in both the project folder and `client/`, then restart both terminals. If anyone changed the database tables, the server updates them automatically when it starts, so you shouldn't need to reset anything.

## How the project is laid out

```
├── server.js            Starts the server, handles sign-up, login, and logout
├── middleware/auth.js   Checks the login cookie on every request
├── routes/hoopsRoutes.js  Everything else: games, friends, invites, notifications, profiles
├── db.js                Connects to PostgreSQL
├── schema.sql           The database tables
├── endtoend/            Playwright end-to-end tests
└── client/              The React website
    └── src/
        ├── App.jsx          The main page and feed
        ├── api.js           Every request to the server goes through here
        ├── context/         Shared app state (who's logged in, the list of games, ...)
        └── components/      The pieces of the page: navbar, game cards, pop-ups
```

## Architecture

Bruin Hoops has three pieces: a React website that runs in your browser, an Express server, and a PostgreSQL database. The three diagrams below show how those pieces connect, what the database stores, and what actually happens when someone joins a game. They use the same names as the code, so you can follow along in the files.

### 1. How the pieces fit together

This is a component diagram. Every arrow is a real call in the code.

```mermaid
flowchart LR
    subgraph Browser["Browser (React + Vite, port 5173)"]
        UI["Components<br/>MatchCard, CreateMatchModal,<br/>FriendsModal, ProfileModal, ..."]
        Ctx["HoopsContext<br/>shared app state<br/>refreshes every 10 s"]
        Api["api.js<br/>apiFetch()"]
        UI --> Ctx
        Ctx --> Api
    end

    subgraph Server["Express server (server.js, port 5001)"]
        AuthRoutes["/register, /login, /logout"]
        Public["publicRouter<br/>/api/session, /api/health"]
        Guard["requireAuth<br/>middleware/auth.js"]
        Routes["router (routes/hoopsRoutes.js)<br/>matches, friends, invites,<br/>notifications, profiles"]
        Guard --> Routes
    end

    DB[("PostgreSQL<br/>cs35l_db<br/>(db.js connection pool)")]

    Api -- "JSON over HTTP<br/>+ session cookie" --> AuthRoutes
    Api --> Public
    Api --> Guard
    AuthRoutes -- "bcrypt check,<br/>sets JWT cookie" --> DB
    Public --> DB
    Routes -- "SQL queries<br/>and transactions" --> DB
```

**What to notice:**

- **One way in.** Every request from the website goes through `apiFetch()` in `api.js`. It sends the login cookie along and turns any server error into a message the page can show.
- **A guard in front of almost everything.** Only signing up, logging in, logging out, `/api/session` and `/api/health` are open to everyone. Every other `/api` route sits behind `requireAuth`, which checks the signed cookie and tells the route who you are (`req.user`). The website never gets to say who you are.
- **The database is the source of truth.** The website doesn't keep its own copy of games. `HoopsContext` asks the server for fresh data when you log in and every 10 seconds after that, so everyone sees the same feed.

### 2. What the database stores

This is an entity-relationship diagram of `schema.sql`.

```mermaid
erDiagram
    users ||--o| user_profiles : "has"
    users ||--o{ matches : "hosts"
    users ||--o{ match_participants : "plays in"
    matches ||--o{ match_participants : "roster of"
    users ||--o{ friendships : "adds"
    users ||--o{ friendships : "is added by"
    matches ||--o{ match_invites : "invites to"
    users ||--o{ match_invites : "sends"
    users ||--o{ match_invites : "receives"
    users ||--o{ notifications : "gets"
    matches |o--o{ notifications : "about"
    match_invites |o--o{ notifications : "about"

    users {
        int id PK
        string email UK "UCLA emails only"
        string password "bcrypt hash"
    }
    user_profiles {
        int user_id PK, FK
        string display_name
        string position
        string skill_level
        text avatar
    }
    matches {
        int id PK
        int host_id FK
        string title
        string court
        string format
        timestamp start_time "UTC, used to hide past games"
        int max_players "2 to 30"
        boolean is_private
        string status "scheduled, in_progress, completed, cancelled"
    }
    match_participants {
        int match_id FK
        int user_id FK
        string team "Team A or Team B"
        string status "confirmed, waitlist, dropped"
        int waitlist_position
    }
    friendships {
        int user_id FK
        int friend_id FK
        string status
    }
    match_invites {
        int id PK
        int match_id FK
        int inviter_id FK
        int invitee_id FK
        string status "pending, accepted, declined"
    }
    notifications {
        int id PK
        int user_id FK
        int match_id FK
        int invite_id FK
        string type
        boolean is_read
    }
```

**What to notice:**

- **Login data and profile data are separate.** `users` holds only what's needed to log in. Everything you can edit about yourself lives in `user_profiles`, so changing your profile never touches your password.
- **The roster is its own table.** `match_participants` links players to games and records which team each player is on. A database rule (`UNIQUE (match_id, user_id)`) makes it impossible to be on the same game twice.
- **Deleting cleans up after itself.** Every link uses `ON DELETE CASCADE`, so deleting a user or game removes their roster spots, invites and notifications too.
- **Only part of each table is shown.** The diagram leaves out timestamps and a few display fields to stay readable. `schema.sql` has every column.

### 3. What happens when you click Join

This is a sequence diagram. It follows one click through the whole system, and it shows the two safety checks: you have to be logged in, and you can't join a full game.

```mermaid
sequenceDiagram
    actor Player
    participant Card as MatchCard.jsx
    participant Ctx as HoopsContext
    participant Auth as requireAuth
    participant Route as POST /api/matches/:id/join
    participant DB as PostgreSQL

    Player->>Card: clicks Join
    Note over Card: Button is already disabled<br/>if the game looks full
    Card->>Ctx: joinMatch(matchId)
    Ctx->>Auth: apiFetch sends the request with the session cookie
    Auth->>Auth: verify the JWT signature
    Auth->>DB: SELECT the user from the id in the token
    alt no cookie, or it expired
        Auth-->>Ctx: 401 Please log in
        Ctx-->>Player: signed out, back to the login screen
    else valid session
        Auth->>Route: next() with req.user set
        Route->>DB: BEGIN
        Route->>DB: SELECT the match FOR UPDATE (locks the row)
        Route->>DB: count confirmed players
        alt a spot is open
            Route->>DB: INSERT into match_participants on the smaller team
            Route->>DB: COMMIT
            Route->>DB: reload the match with its roster
            Route-->>Ctx: 200 with the updated match
            Ctx-->>Card: replaceMatch() shows the new roster
        else the game is full
            Route->>DB: ROLLBACK
            Route-->>Ctx: 409 This game is full
            Ctx-->>Card: throws the error
            Card-->>Player: pop-up says This game is full
        end
    end
```

**What to notice:**

- **The full-game rule is checked twice, on purpose.** The disabled button is just for convenience. The real check happens on the server, because anyone can send a request without using our page.
- **The lock prevents a race.** `FOR UPDATE` locks the game's row until the transaction finishes. If two people click Join on the last spot at the same moment, the second request waits, sees the game is now full, and gets a 409. The game can't end up overfilled.
- **Teams balance automatically.** A new player goes onto whichever team has fewer people (`joinMatchInTx` in `routes/hoopsRoutes.js`).

### How the diagrams fit together

All three describe the same system from different angles:

- **Diagram 1** shows which parts of the code talk to each other.
- **Diagram 2** shows the tables that the routes in diagram 1 read and write.
- **Diagram 3** zooms in on a single request. It goes through `HoopsContext` and `requireAuth` from diagram 1 and writes to the `matches` and `match_participants` tables from diagram 2.

## Tech stack

React and Vite on the front end, Node.js and Express on the back end, and PostgreSQL for the database. Logins use signed cookies (JWT), passwords are hashed with bcrypt, and the tests use Playwright.
