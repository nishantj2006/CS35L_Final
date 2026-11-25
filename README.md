CS 35L Project - Basketball Game Finder


## Running locally

1. **Local Database Setup:** Install PostgreSQL, start the service (`sudo service postgresql start`), and create the database (`CREATE DATABASE cs35l_db;`).
2. **Environment Variables:** Copy `.env.example` to `.env`, fill in your local PostgreSQL password (`DB_PASSWORD`), and set `JWT_SECRET` to a long random string (generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`). The server will not start without `JWT_SECRET`.
3. **Load Schema:** Run `psql -h localhost -U postgres -d cs35l_db -f schema.sql` to create the tables[cite: 7].
4. **Backend:** `npm install` then `npm start` (runs on http://localhost:5001)[cite: 7]
5. **Frontend:** `cd client`, `npm install`, then `npm run dev`[cite: 7]
