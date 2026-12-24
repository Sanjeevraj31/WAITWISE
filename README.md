# WAITWISE — Smart Queue Intelligence & Waiting-Time Prediction

An explainable waiting-time estimation and dynamic patient queue orchestration system for outpatient healthcare facilities.

> **Note:** WAITWISE is a browser-based academic prototype using client-side Web Storage (`localStorage`) with no external backend, database, or paid SMS gateway. The SMS notification card is simulated locally in the browser for demonstration purposes.

## Features

- **Nurse Command Station** (`/nurse/dashboard`, `/nurse/register`, `/nurse/queue`, `/nurse/requests`, `/nurse/history`)
  - Outpatient registration with sequential token generation (`A001`–`A100`) and daily capacity guard
  - Scannable SVG QR code generation using the active browser origin
  - Simulated SMS notification card with masked phone numbers (`******3210`)
  - Queue orchestration: `CALL NEXT`, `PATIENT ARRIVED`, `START SERVICE`, `COMPLETE`, and `REQUEUE`
  - 5-minute grace period countdown with automatic transition to `MISSED` on expiry
  - Reschedule request approval/rejection workflow and consultation duration audit history
- **Patient Remote Tracking Pass** (`/track/:trackingId`)
  - Zero-login mobile-first tracker showing current serving token, queue position, dynamic wait range, and confidence badge
  - Variance-scaled explainable ETA calculation: $n \times \mu \pm \sqrt{n} \times \sigma$ with Coefficient of Variation confidence (`HIGH`, `MODERATE`, `LOW`)
  - Progressive alert stages and contextual **"What Changed?"** updates
  - Interactive **"I'm Coming"** confirmation and **"I Cannot Attend"** reschedule request modal
  - Self-contained URL-safe tracking IDs (non-sensitive metadata only) so QR links work across devices without a backend

## Project Structure

The codebase is organized into three separated layers while remaining a single browser-based Vite application (no separate backend server or external database required):

```text
WAITWISE/
├── frontend/                  # UI layer (React, TypeScript, Tailwind CSS)
│   ├── index.html
│   ├── public/                # SPA fallback configs (_redirects, 200.html)
│   └── src/
│       ├── components/        # common/, nurse/, patient/ UI components
│       ├── context/           # QueueContext state & cross-tab sync
│       ├── pages/             # Home, Nurse Station, Patient Tracking pages
│       ├── utils/             # Display/formatting helpers (formatters.ts)
│       ├── App.tsx
│       ├── index.css
│       └── main.tsx
├── backend/                   # Domain & business logic layer (TypeScript modules)
│   ├── services/
│   │   ├── alertService.ts        # Progressive alert stages
│   │   ├── predictionService.ts   # Waiting-time range & confidence math
│   │   ├── queueService.ts        # Token, grace period & queue orchestration
│   │   └── rescheduleService.ts   # Reschedule requests & approvals
│   └── utils/
│       └── idGenerator.ts         # Token & self-contained tracking ID helpers
├── database/                  # Data schema & persistence layer (localStorage)
│   ├── storageService.ts      # Browser Web Storage repository adapter
│   └── types/
│       └── queue.ts           # Data models & TypeScript interfaces
├── netlify.toml
├── vercel.json
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
└── vite.config.ts
```

## Tech Stack

- React 18 & TypeScript
- Vite 6
- Tailwind CSS 3
- React Router DOM 6
- Lucide React
- `qrcode.react`

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:5173/` in your browser.

### Production Build

```bash
npm run build
npm run preview
```

## Main Routes

| Route | Description |
| :--- | :--- |
| `/` | Home portal & token lookup |
| `/nurse/dashboard` | Nurse station dashboard |
| `/nurse/register` | Patient registration, QR code & simulated SMS |
| `/nurse/queue` | Live queue management & grace timer controls |
| `/nurse/patients/:id` | Patient details & event timeline |
| `/nurse/requests` | Reschedule requests review |
| `/nurse/history` | Completed consultation history & duration stats |
| `/track/:trackingId` | Mobile patient remote tracking pass |

## Deployment

Includes SPA fallback configurations for both **Netlify** (`netlify.toml`, `public/_redirects`) and **Vercel** (`vercel.json`).
