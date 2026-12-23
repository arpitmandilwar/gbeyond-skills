# GBeyond Skills deployment plan

This is a plan. Nothing has been deployed. Platform details change, so check each linked page before you buy or launch.

## Services

| Part | Service | Folder | Build | Start |
| --- | --- | --- | --- | --- |
| Frontend | Vercel | `client` | `npm run build` (output `dist`) | none (static files) |
| Backend | Render web service | `server` | `npm install` | `npm start` |
| Database | MongoDB Atlas | n/a | n/a | n/a |

Use Node 20.19 or newer on both. Both `package.json` files declare it. Render health check path: `/api/health`.

## Login cookies: choose one option before deploying

The login cookie is `gbeyond_token`, HTTP-only, and `secure` in production. Vercel (`*.vercel.app`) and Render (`*.onrender.com`) are different sites, so a direct browser call from one to the other is cross-site.

| Option | How it works | Settings | Trade-off |
| --- | --- | --- | --- |
| A. Vercel forwards `/api` to Render | The browser only talks to the Vercel address, so the cookie is first-party | `COOKIE_SAMESITE=lax`, leave `VITE_API_URL` unset, add one rewrite to `client/vercel.json` | Vercel's fair-use guidelines list "Proxies and VPNs" as never fair use. A rewrite to your own backend is a normal feature, but confirm with Vercel's terms. Test that the cookie survives. |
| B. Browser calls Render directly | Cross-site cookie | `COOKIE_SAMESITE=none`, `VITE_API_URL=https://<service>.onrender.com`, `CLIENT_URL=<vercel address>` | Some browsers block third-party cookies, so logins can fail for those users. Add CSRF protection. |
| C. Own domain, for example `www.example.com` and `api.example.com` | Same site | `COOKIE_SAMESITE=lax`, `VITE_API_URL=https://api.example.com` | Needs a domain (a purchase, not part of Day 29). Best long term. |

Recommended: **A for a first launch on free addresses, then C once you own a domain.**

Option A rewrite, to add to `client/vercel.json` on Day 30 once you know the Render address. It must come **before** the catch-all rewrite:
```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://YOUR-SERVICE.onrender.com/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

## Environment variables

### Render (backend)

| Variable | Value | Secret |
| --- | --- | --- |
| `NODE_ENV` | `production` | no |
| `CLIENT_URL` | exact frontend origin, for example `https://your-app.vercel.app` (no trailing slash, no path) | no |
| `MONGODB_URI` | Atlas connection string | **yes** |
| `JWT_SECRET` | random, 32+ characters, different from your local one | **yes** |
| `JWT_EXPIRES_IN` | `7d` | no |
| `COOKIE_SAMESITE` | `lax` (A or C) or `none` (B) | no |
| `EMAIL_ENABLED` | `false` until you choose an email provider | no |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | only if email is on | `SMTP_PASS` is secret |
| `APP_URL` | public frontend address | no |

`PORT` is provided by Render, and the server already reads it. The server refuses to start in production without `CLIENT_URL` and a valid `JWT_SECRET`.

### Vercel (frontend)

| Variable | Value |
| --- | --- |
| `VITE_API_URL` | Option A: leave unset. Options B and C: the backend address with no trailing slash. |

Vite bakes this value in at build time. After changing it, redeploy. Never put a secret in a `VITE_` variable.

## Deployment order (Day 30)

1. Put the project in a private GitHub repository (the root `.gitignore` keeps `.env` out).
2. Atlas: choose the production database, create a database user and set network access (see below).
3. Create the first admin account locally against that database (see below).
4. Render: create the web service and set the variables. Deploy, then check `/api/health`.
5. Vercel: import the repository with root `client`. Set the variables, add the Option A rewrite if you chose it, and deploy.
6. Set Render's `CLIENT_URL` to the final Vercel address and redeploy the backend.
7. Run the test list at the end of this file.

## MongoDB Atlas

- Create a **separate production database** (for example `gbeyond_prod`) instead of reusing your development `skillorbit` database, which holds test accounts. This is your decision. Reusing it works, but it publishes all existing data.
- Database user: read and write on that database only.
- Network access: Render's free instances come with no fixed outbound address that I could confirm, so plan on allowing `0.0.0.0/0`. That is less safe, so use a long random database password. A paid Render plan may allow a tighter list, so check Render's current docs.
- Atlas M0 limits: 0.5 GB storage, 100 operations per second, 500 connections, 10 GB in and out per rolling 7 days. Atlas pauses an M0 after 30 days with no connections. Backups are only a private preview. See [Atlas free cluster limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/).

### First admin

Render's free tier has no shell. Run this on your computer with `MONGODB_URI` in `server/.env` temporarily pointing at the production database, then restore it:
```bash
cd server
npm run admin:create
```
Never paste the production connection string into chat or commit it.

## Costs and free-tier limits (checked 23 Dec 2026)

- **Render free web service:** spins down after 15 minutes without traffic. The next request takes about a minute. 750 free instance hours per month. Filesystem is not kept. **Outbound ports 25, 465 and 587 are blocked.** Render says free instances should not be used for production. Source: [Render free tier](https://render.com/docs/free).
- **Vercel Hobby:** free, with 100 GB Fast Data Transfer, 1M function invocations and 100 deployments per day. Usage over the limit can pause the account. Pro seats cost $20 per user per month. Check Vercel's terms on commercial use of Hobby before launching. Sources: [Hobby plan](https://vercel.com/docs/plans/hobby), [fair use](https://vercel.com/docs/limits/fair-use-guidelines).
- **Atlas M0:** free, limits above.

What this means for you:
- The first request after a quiet period will fail on the client's 15-second timeout while Render wakes up. A paid Render instance avoids this.
- **Email cannot use port 587 on Render free.** Keep `EMAIL_ENABLED=false`, or pick a provider that supports another SMTP port or an HTTP API.

## After deploying: test list

1. `/api/health` returns 200 with `"database": "connected"`.
2. A visitor opens `/courses`, then refreshes `/my-learning` and `/admin/courses`. No 404.
3. Register, log in and log out as a student, an employer and an admin. Refresh while logged in: still logged in.
4. An admin publishes a job and it shows on `/jobs`.
5. A student downloads a certificate PDF.
6. In the browser dev tools, the `gbeyond_token` cookie is `HttpOnly` and `Secure`.
7. An error response in production has no stack trace.

## Before a public launch (not blockers for Day 30)

- There is no rate limiting, including on login.
- Pick a paid backend instance, since free instances are not meant for production.
- Choose an email provider before turning email on.