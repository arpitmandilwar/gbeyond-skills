# GBeyond Skills

**Learn. Build. Grow.**

GBeyond Skills is an EdTech and CareerTech platform for college students. It brings online courses, internships and fresher jobs together in one place, with separate experiences for students, employers and admins.

## Technology stack

- Frontend: React, Vite, JavaScript, Tailwind CSS, React Router, Axios, Lucide React
- Backend: Node.js, Express, Mongoose, JSON Web Tokens in an HTTP-only cookie, bcryptjs, Nodemailer (optional email)
- Database: MongoDB Atlas
- Planned hosting: Vercel (frontend), Render (backend). See [DEPLOYMENT.md](DEPLOYMENT.md).

## Features

**Students**
- Register, log in, view and edit a profile and a dashboard.
- Browse courses, enroll for free, study lessons and track progress.
- Generate and download a completion certificate (PDF). Anyone can verify it at `/verify-certificate/:id`.
- Browse jobs and internships, apply inside the platform, track and withdraw applications.
- In-app notifications and optional email for application and certificate events.

**Employers**
- Register a company, then manage the company profile.
- Create, edit, submit and close job and internship listings.
- Review applications and set their status (under review, shortlisted, rejected).

**Admins**
- Manage users and verify or reject companies.
- Moderate jobs and internships (approve, reject, publish, close) and view all applications.
- Create and edit courses, publish them, and revoke certificates.

Only approved, published and open jobs and internships are public. The site shows an honest empty state until real listings exist, and it contains no demonstration data.

## Project structure

```
GBeyond Skills/
  README.md
  DEPLOYMENT.md
  .gitignore
  client/                 React + Vite frontend
    index.html
    vite.config.js
    vercel.json           makes page refreshes work on Vercel
    .env.example
    src/
      App.jsx, main.jsx
      components/  pages/  layouts/  hooks/  services/  utils/  data/  config/
  server/                 Express + Mongoose API
    server.js, app.js
    .env.example
    config/  controllers/  middleware/  models/  routes/
    services/  utils/  validators/  scripts/  data/
```

Frontend `services/` holds the Axios calls. Backend `services/` holds the email and notification services. The brand name and tagline live in `client/src/config/brand.js`.

## Local setup

Requires Node.js 20.19 or newer and a MongoDB Atlas database.

```bash
# backend
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
# fill in MONGODB_URI and JWT_SECRET, then:
npm run dev

# frontend (second terminal)
cd client
npm install
cp .env.example .env
npm run dev
```

The frontend runs at http://localhost:5173 and the API at http://localhost:5000. Restart a server after editing its `.env`.

### Environment variables

**Backend (`server/.env`)**

| Variable | Example | Description |
| --- | --- | --- |
| `PORT` | `5000` | Port the API listens on |
| `CLIENT_URL` | `http://localhost:5173` | Allowed frontend origin(s), comma-separated, never `*`. Required in production. |
| `NODE_ENV` | `development` | `production` hides error details and makes the login cookie HTTPS-only |
| `MONGODB_URI` | `mongodb+srv://<user>:<password>@<host>/skillorbit?...` | Atlas connection string |
| `JWT_SECRET` | random, 32+ characters | Signs login tokens. The server will not start without it. |
| `JWT_EXPIRES_IN` | `7d` | Login length, a number plus `s`, `m`, `h` or `d` |
| `COOKIE_SAMESITE` | `lax` | `lax`, `strict` or `none` (production only, for cross-site hosting) |
| `EMAIL_ENABLED` | `false` | Email is only sent when `true` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | | SMTP account for email |
| `EMAIL_FROM` | `GBeyond Skills <no-reply@example.com>` | Sender shown on emails |
| `APP_URL` | `http://localhost:5173` | Public website address used in email links |

**Frontend (`client/.env`)**

| Variable | Example | Description |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:5000` | Backend address. Unset in production means the same address as the website. |

Generate a secret with `node -p "crypto.randomBytes(48).toString('hex')"`. Never commit `.env`. Only the `.env.example` files are committed, and they hold placeholders only. No Cloudinary or other external storage is used.

The database is named `skillorbit` in the connection string.

### Atlas setup

1. Create a free cluster at https://cloud.mongodb.com.
2. Database Access: add a user with read and write access.
3. Network Access: add your current IP address.
4. Copy the connection string, add the database name before the `?`, and URL-encode special characters in the password.
5. Check the connection: `cd server && npm run db:verify`.

## Development commands

| Where | Command | What it does |
| --- | --- | --- |
| `server` | `npm run dev` | API with automatic restart |
| `server` | `npm start` | API without restart (production start) |
| `server` | `npm run db:verify` | Connects and pings the database, writes nothing |
| `server` | `npm run admin:create` | Creates or promotes the first admin (interactive) |
| `server` | `npm run lessons:ids` | One-time: gives old lessons permanent IDs |
| `server` | `npm run cleanup:demo` | Dry run: lists demo courses; add `--confirm` via `node scripts/cleanupDemoData.js --confirm` to delete |
| `server` | `npm run seed:courses` | Refuses to run unless you pass `--demo`. For throwaway databases only. |
| `client` | `npm run dev` | Frontend with hot reload |
| `client` | `npm run build` | Production build into `dist` |
| `client` | `npm run preview` | Serves the production build locally |
| `client` | `npm run lint` | ESLint |

## Production build

```bash
cd client && npm run build      # static files in client/dist
cd server && npm start          # API
```

Check `GET /api/health`. It returns 200 with `"database": "connected"`, or 503 when the database is down.

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for the Vercel, Render and Atlas plan, environment variables, cookie options, free-tier limits and the Day 30 steps. Do not commit real credentials.

## Authentication

Login sets an HTTP-only cookie named `gbeyond_token` with a signed token. It is never kept in `localStorage`. Roles are `student`, `employer` and `admin`, and the API checks the role on every request. Public registration always creates a student, employers register through a separate form, and admins are created only with `npm run admin:create`. In production the cookie is `Secure`, so the site must be served over HTTPS.

## API overview

All routes start with `/api`. See `server/routes/` for the full list.

| Prefix | Purpose |
| --- | --- |
| `/health` | Health check |
| `/auth`, `/users` | Register, login, logout, current user, profile |
| `/courses`, `/enrollments`, `/learning`, `/certificates` | Courses, enrollment, lessons and progress, certificates |
| `/jobs`, `/internships` | Public listings |
| `/applications`, `/internship-applications` | Student applications |
| `/employer` | Employer company, listings and applications |
| `/notifications` | Student, employer and admin notifications |
| `/admin/...` | Admin courses, users, companies, moderation, applications, certificates |

## Known limitations

- No rate limiting yet, including on login.
- Admin actions are recorded in an action log, but there is no admin audit page.
- There is no payment system. All published courses are free.
- Lessons use video links, not uploaded video.
- A completed lesson cannot be un-completed.
- Notifications are not deleted automatically.