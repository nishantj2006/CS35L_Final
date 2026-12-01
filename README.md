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

## Tech stack

React and Vite on the front end, Node.js and Express on the back end, and PostgreSQL for the database. Logins use signed cookies (JWT), passwords are hashed with bcrypt, and the tests use Playwright.
