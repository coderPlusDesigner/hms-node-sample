# Tic-Tac Ledger

A tiny two-player tic-tac-toe game with a shared leaderboard. Built to be dead
simple to run locally and to deploy on cPanel's Node.js App feature.

- **Backend:** Express + Knex
- **Dev database:** SQLite (zero setup)
- **Prod database:** MySQL (cPanel's standard offering)
- **Frontend:** plain HTML/CSS/JS, no build step
- **Networking:** HTTP polling only — no WebSockets, so it works on any
  cPanel/Passenger setup without special configuration

## Local development

```bash
npm install
cp .env.example .env
npm run migrate     # creates dev.sqlite3 and runs the schema migrations
npm start            # http://localhost:3000
```

That's it — `dev.sqlite3` is created automatically in the project root on
first migration. No database server to install locally.

## Deploying to cPanel

### 1. Create the MySQL database

In cPanel → **MySQL® Databases**:
- Create a database (e.g. `youruser_tictactoe`)
- Create a database user and add it to the database with **All Privileges**
- Note the full database name, username, and password — cPanel prefixes
  them with your account username (e.g. `youruser_tictactoe`,
  `youruser_dbuser`)

### 2. Upload the project

Upload the whole project folder *except* `node_modules` and `dev.sqlite3`
(see `.gitignore`) to a directory outside `public_html` — e.g.
`~/apps/tictactoe`. You can zip it locally and extract via cPanel's File
Manager, or use Git if your cPanel has Git Version Control enabled.

### 3. Set up the Node.js App

In cPanel → **Setup Node.js App**:
- **Node.js version:** pick the latest available (18+)
- **Application mode:** Production
- **Application root:** the folder you uploaded (e.g. `apps/tictactoe`)
- **Application URL:** the domain/subdomain or subfolder you want this on
- **Application startup file:** `app.js`

Click **Create**. cPanel will set up a virtual environment and show you a
command to enter it

### 4. Set environment variables

Still in the Node.js App screen, add these **Environment variables** (the
exact values from step 1):

```
NODE_ENV=production
DB_HOST=localhost
DB_PORT=3306
DB_USER=youruser_dbuser
DB_PASSWORD=your_chosen_password
DB_NAME=youruser_tictactoe
```

Do **not** set `PORT` — Passenger injects that automatically.

### 5. Install dependencies and migrate

Use the **Run NPM Install** button in the cPanel Node.js App screen (this
runs `npm install` inside the correct virtual environment — important,
since `sqlite3` and `mysql2` are both native/compiled-ish packages and need
to build against the right Node version).

Then open the app's terminal (via the "Enter virtual environment" command
cPanel gives you, run from SSH) and run:

```bash
npm run migrate
```

This creates the `games` and `leaderboard` tables in your MySQL database
using the same migration files used in dev — no manual SQL needed.

### 6. Start the app

Back in the cPanel Node.js App screen, click **Restart**. Visit your
configured Application URL — you should see the game.