# Project Management Tool

A collaborative tool similar to Trello/Asana: create projects, assign tasks, comment, and real-time updates.

## Stack

- **Frontend:** Next.js 14 (App Router), React
- **Backend:** Next.js API Routes, NextAuth (Credentials), Prisma
- **Database:** SQLite
- **Real-time:** Socket.io (custom server)

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Environment**
   - Copy `.env.example` to `.env`
   - Set `NEXTAUTH_SECRET` (e.g. `openssl rand -base64 32`)

3. **Database**
   ```bash
   npx prisma db push
   ```
   (Creates/updates SQLite DB at `prisma/dev.db`)

4. **Run**
   ```bash
   npm run dev
   ```
   App: http://localhost:3000

## Manual Verification Walkthrough

1. **Register** – Go to `/register`, create an account.
2. **Login** – Sign in at `/login`, redirect to Dashboard.
3. **Dashboard** – Create a project; see it in the list; click to open board.
4. **Project board** – Add tasks in TODO; drag tasks between TODO / IN_PROGRESS / DONE.
5. **Sign out** – Use “Sign out” on Dashboard, then log in again to confirm session.

## Scripts

- `npm run dev` – Custom server (Next + Socket.io)
- `npm run build` – Prisma generate + Next build
- `npm run start` – Production (set `NODE_ENV=production` on Windows if needed)
- `npm run db:push` – Apply Prisma schema to DB
- `npm run db:migrate` – Run migrations (optional)
