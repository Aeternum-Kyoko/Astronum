# Astronum

A Vedic astrology site: free kundli (birth chart), kundli matching, daily Panchang and Moon-sign horoscopes, plus a
blog and consultation requests. Charts are computed from real ephemeris data (`astronomy-engine`) on the Lahiri
ayanamsa.

## Features

- **Kundli** (`/kundali`) — North/South Indian charts, 16 divisional charts, Vimshottari dasha to three levels,
  Ashtakavarga, Shadbala, yogas and doshas (Mangal Dosha from Lagna, Moon and Venus with classical cancellations),
  avakahada chakra and birth panchang. New chart links use a tab-local reference. Save a chart to reopen it on another device.
- **Kundli matching** (`/matching`) — 36-point Ashtakoota Guna Milan with a koota-by-koota breakdown and a Manglik
  comparison.
- **Panchang** (`/panchang`) — tithi, nakshatra, yoga and karana with end times, sunrise/sunset, Rahu Kaal,
  Yamaganda, Gulika, Abhijit and Choghadiya for any city and date.
- **Daily horoscope** (`/horoscope`, `/horoscope/[sign]`) — by Moon sign, from the Moon's transit with Jupiter and
  Saturn as the longer backdrop (including Sade Sati).
- **Festivals & muhurat** (`/festivals/[year]`, `/muhurat`) — festival, Ekadashi and vrat dates computed from the
  lunar calendar, and shubh muhurat shortlists for marriage, griha pravesh, vehicle, property and business.
- **Remedies** (kundli Remedies tab, `/learn/gemstones`) — life/lucky/fortune stones, and mantra, charity and rudraksha
  for weak planets and doshas. **Numerology** (`/numerology`) — Moolank, Bhagyank and Chaldean name number.
- **Hindi** (`/hi`, `/hi/horoscope`, `/hi/panchang`, `/hi/festivals`) — full Hindi versions with hreflang links;
  strings live in `src/lib/i18n/`.
- **Accounts** (`/signup`, `/login`, `/account`, password reset) — save charts and reopen them later.
- **Paid consultations** — Razorpay checkout with server-side signature verification and a webhook; off until keys
  are set. Bookings appear in `/admin`.
- **Learn** (`/learn/*`), **blog** with an admin editor (`/admin`), and a **consultation** request form.
- Light and dark themes, sitemap, robots.txt, Open Graph image and JSON-LD structured data.

## Palmistry

Open `/palmistry` or `/hi/palmistry`. The browser processes camera frames and uploads locally.
Compare keeps the first scan in memory until cleared or the page closes. Account history
requires explicit consent and stores up to 30 text readings per account, including any selected
Kundli interpretations. The browser print dialog can save a PDF with an optional photo.
Apply the Prisma migrations before starting an upgraded instance.

The four primary traces use crease detection and constrained path search. Manual corrections
replace the visible trace and carry no inferred depth. A lightweight logistic mask helps
propose eight secondary paths. These are experimental and require confirmation. To reproduce
the weights run `node scripts/train-palm.mjs` with Node 22.18 or newer. Training and held-out
samples are simulated folds. They measure synthetic pixel classification only. Real-world
performance across cameras, skin tones and lighting has not been established. User photos
are never used for training. The interpretations are traditional prompts for reflection.

## Getting started

```bash
npm install            # also generates the Prisma client
cp .env.example .env   # then fill in the values below
npx prisma migrate deploy --config prisma7.config.ts
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | SQLite connection string, e.g. `file:./dev.db` |
| `SESSION_SECRET` | Long random string used to sign admin and user session cookies |
| `ADMIN_PASSWORD_HASH` | bcrypt hash of the `/admin` password: `node -e "console.log(require('bcryptjs').hashSync('your-password', 10))"` |
| `RESEND_API_KEY`, `EMAIL_FROM` | Transactional email (password reset, booking confirmations). Without them, development logs emails to the console |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Paid consultations. Set your prices in `src/lib/consultationPlans.ts` first; point the webhook at `/api/razorpay/webhook` (event `payment.captured`) |
| `ADMIN_NOTIFY_EMAIL` | Receives a notification for each new booking |
| `NEXT_PUBLIC_SITE_URL` | Public origin (e.g. `https://astronum.in`) used for the sitemap, canonical URLs and share images. Defaults to `http://localhost:3000` |
| `CRON_SECRET` | Protects the daily email job at `/api/cron/daily`. `vercel.json` schedules it for 06:00 IST; on another host, call it daily with `Authorization: Bearer <CRON_SECRET>` |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Unit tests (Vitest) — the astrology engine is covered against known astronomical dates |
| `npm run lint` | ESLint |

## Database changes

The Prisma config lives in `prisma7.config.ts`, so pass it to Prisma commands:

```bash
npx prisma migrate dev --config prisma7.config.ts --name describe_change
```

## Notes

- User sessions are signed cookies (30 days) carrying a session version; a password reset bumps it and signs the
  account out everywhere. Rotate `SESSION_SECRET` to invalidate every session at once.
- Login rate limiting is in-memory, per server process. Back it with a shared store before running multiple instances.

## Configurable astrology API

- `GET /api/astrology` lists the supported ayanamsas, systems and calculation conventions.
- `POST /api/astrology` accepts `{ birth, settings?, at?, locale? }` or `{ chartId, settings?, at?, locale? }`. Access by chart ID requires the owner's session. Set an explicit ISO timestamp with offset for repeatable transit and dasha results.
- Settings use independent `ayanamsa` and `systems` fields. The defaults are `lahiri` and `["parashari"]`. An empty systems list returns the base chart and transit geometry. A second convention for the same chart can be inspected with a request override.
- Send `settings` with `POST /api/charts`, or update them with `PATCH /api/charts/:id`. Existing saved charts inherit the defaults and retain an unassessed birth time unless accuracy was recorded.
- Raman and Krishnamurti use published epoch anchors and this app's IAU 2006 precession polynomial. KP reports use the existing KP-specific offset and Placidus method. System outputs represent traditional astrology rules.

The frontend can also pass the chosen `ayanamsa` to these endpoints:

| Endpoint | Parameters |
| --- | --- |
| `POST /api/matching` | `boy`, `girl`, optional `type` and `ayanamsa` |
| `GET /api/panchang` | `date`, `latitude`, `longitude`, `timezone`, optional `ayanamsa` |
| `POST /api/kundali/annual` | `birth`, `year`, optional `at` and `ayanamsa` |
| `POST /api/kundali/sections` | `birth`, `sections`, optional `at`, `locale` and `ayanamsa` |
| `POST /api/kundali/pdf` | `birth`, optional `at` and `ayanamsa`. Returns the full report as a PDF. |
| `POST /api/astrology/compare` | `birth`, optional `at`. Compares all three ayanamsas. |

Module toggles apply to `POST /api/astrology`. The specialized routes return their own defined outputs. The legacy PDF GET route also supports the ayanamsa query parameter.
