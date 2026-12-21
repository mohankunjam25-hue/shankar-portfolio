# Shankar Kashyap — Professional Video Editor Portfolio

A full-stack **MERN** portfolio website and admin CMS for **Shankar Kashyap**, a freelance video editor. Designed with a **Black + Navy Blue** visual system, dynamic MongoDB-backed portfolio/services/profile management, secure httpOnly cookie JWT authentication, and signed direct-to-Cloudinary media uploads.

---

## Features

### Public Website
- **Sticky responsive navbar** with smooth scrolling, active section tracking, mobile drawer, and Hire Me CTA.
- **Hero section** featuring Shankar's tagline (*"Turning Ideas Into Visual Stories."*), intro, profile photo frame (with editable placeholder until uploaded), CTAs, and dynamic social links.
- **About section** highlighting visual storytelling, **CapCut**, and working principles.
- **Dynamic Services section** managed from the admin dashboard (seeded with 6 default video editing services). Clicking a service pre-selects it in the contact form.
- **Portfolio showcase** with dynamic MongoDB loading, category filtering (`Instagram Reels`, `YouTube Shorts`, `YouTube Videos`, `Promotional Videos`, `Business Videos`, `Cinematic Videos`), featured filter, lazy-loaded thumbnails, and an on-demand **Video Preview Modal** (never autoplays with sound).
- **Why Work With Me** section focused on verifiable working principles.
- **Contact & Inquiry Form** connected to MongoDB with `react-hook-form` validation, Zod backend validation, honeypot spam protection, rate limiting, and direct WhatsApp (prefilled message), Instagram, and Email links.

### Admin Dashboard (`/admin`)
- **Secure Login** (`/admin/login`) — httpOnly cookie JWT authentication (no tokens stored in `localStorage`), bcrypt password hashing, no public registration.
- **Overview** — Real MongoDB counts (`totalProjects`, `publishedProjects`, `totalServices`, `newInquiries`), recent inquiries table, and Cloudinary configuration status.
- **Project Management** — Create, edit, delete, publish/unpublish, mark featured, upload video & thumbnail directly to Cloudinary via backend-signed uploads, and automatic Cloudinary asset cleanup on replace/delete.
- **Services Management** — Add, edit, delete, reorder, and activate/deactivate services.
- **Profile Management** — Update name, profession, tagline, intro, biography, profile image, editing software, Instagram URL, WhatsApp number, and email.
- **Inquiry Management** — Filter by status (`new`, `contacted`, `completed`), paginate, view full message, reply by email, update status, and delete spam.

---

## Folder Structure

```text
shankar-portfolio/
├── client/                  # React + Vite + Tailwind CSS v4
│   ├── public/              # favicon.svg, robots.txt, sitemap.xml
│   ├── src/
│   │   ├── components/      # common, layout, portfolio, admin
│   │   ├── context/         # AuthContext, ProfileContext
│   │   ├── hooks/           # useActiveSection
│   │   ├── layouts/         # PublicLayout, AdminLayout
│   │   ├── pages/           # Home, NotFound, admin/*
│   │   ├── services/        # apiClient, portfolioService, cloudinaryUpload
│   │   ├── utils/           # constants, contact, iconMap
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── vercel.json
│   └── vite.config.js
│
├── server/                  # Node.js + Express 5 + Mongoose 9
│   ├── config/              # db.js, cloudinary.js
│   ├── controllers/         # auth, profile, project, service, inquiry, upload, dashboard
│   ├── middleware/          # auth, validate, sanitize, rateLimiters, errorHandler
│   ├── models/              # Admin, Profile, Project, Service, Inquiry
│   ├── routes/              # REST API routers
│   ├── scripts/             # seedAdmin.js, seedDefaults.js
│   ├── services/            # cloudinaryService, defaultDataService
│   ├── tests/               # Automated API integration tests (node:test + supertest)
│   ├── utils/               # constants, validators, sanitize, AppError, response
│   ├── .env.example
│   ├── app.js
│   └── server.js
│
├── .gitignore
└── README.md
```

---

## Local Development Setup

### Prerequisites
- Node.js 20+ (tested on Node 24)
- MongoDB running locally or a MongoDB Atlas connection string
- (Optional for media uploads) A Cloudinary account

### 1. Configure Backend

```bash
cd server
npm install
cp .env.example .env
```

Edit `server/.env` and set `MONGO_URI`, a strong `JWT_SECRET` (32+ random characters), and your Cloudinary credentials (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).

### 2. Seed Default Data & Admin Account

The server automatically creates the default editable profile and 6 video editing services if the database is empty. You can also run:

```bash
npm run seed:defaults
```

To create your initial admin login (credentials are never hardcoded):

```bash
ADMIN_NAME="Shankar Kashyap" \
ADMIN_EMAIL="you@example.com" \
ADMIN_PASSWORD="YourStrongPassword123!" \
npm run seed:admin
```

### 3. Run Backend & Frontend

In one terminal:
```bash
cd server
npm run dev
```

In a second terminal:
```bash
cd client
npm install
npm run dev
```

- Public website: `http://localhost:5173`
- Admin dashboard: `http://localhost:5173/admin`
- Backend health check: `http://localhost:5000/api/health`

During local development, Vite proxies `/api` requests to `http://localhost:5000` so httpOnly cookies work seamlessly.

---

## Running Automated Tests

Ensure MongoDB is running locally, then run:

```bash
cd server
npm test
```

Tests run against an isolated temporary database (`shankar-portfolio-test`) and drop it when finished.

---

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/auth/login` | Public (rate-limited) | Admin login, sets httpOnly cookie |
| `POST` | `/api/auth/logout` | Public | Clears session cookie |
| `GET` | `/api/auth/me` | Admin | Current authenticated admin |
| `GET` | `/api/profile` | Public | Get profile & contact channels |
| `PUT` | `/api/profile` | Admin | Update profile & remove old photo asset |
| `GET` | `/api/projects` | Public / Admin | List published projects (admins can pass `?includeAll=true`) |
| `GET` | `/api/projects/:id` | Public / Admin | Single project (drafts hidden from public) |
| `POST` | `/api/projects` | Admin | Create project |
| `PUT` | `/api/projects/:id` | Admin | Update project & clean replaced Cloudinary assets |
| `DELETE` | `/api/projects/:id` | Admin | Delete project & clean linked Cloudinary assets |
| `GET` | `/api/services` | Public / Admin | List active services (admins can pass `?includeAll=true`) |
| `POST` | `/api/services` | Admin | Create service |
| `PUT` | `/api/services/:id` | Admin | Update service |
| `DELETE` | `/api/services/:id` | Admin | Delete service |
| `POST` | `/api/inquiries` | Public (rate-limited) | Submit contact inquiry (honeypot protected) |
| `GET` | `/api/inquiries` | Admin | Paginated & filterable inquiries |
| `PATCH` | `/api/inquiries/:id` | Admin | Update inquiry status |
| `DELETE` | `/api/inquiries/:id` | Admin | Delete inquiry |
| `GET` | `/api/upload/status` | Admin | Check Cloudinary configuration status |
| `POST` | `/api/upload/signature` | Admin (rate-limited) | Generate signed Cloudinary upload params |
| `GET` | `/api/admin/overview` | Admin | Real MongoDB dashboard counts & recent inquiries |

---

## Production Deployment

### 1. MongoDB Atlas
1. Create a cluster in MongoDB Atlas and a database user.
2. Allow network access from Render (or `0.0.0.0/0` if dynamic IPs are required).
3. Copy the connection string for `MONGO_URI`.

### 2. Cloudinary
1. Create a Cloudinary account and copy `Cloud name`, `API Key`, and `API Secret`.
2. Add them only to the **backend** (Render) environment variables. Never put `CLOUDINARY_API_SECRET` in the frontend.

### 3. Backend on Render
1. Create a new **Web Service** pointing to the `server/` root directory.
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Health Check Path: `/api/health`
5. Environment Variables:
   - `NODE_ENV=production`
   - `MONGO_URI=<atlas-connection-string>`
   - `JWT_SECRET=<strong-32+-char-secret>`
   - `CLIENT_URL=https://your-vercel-domain.vercel.app`
   - `COOKIE_SECURE=true`
   - `COOKIE_SAME_SITE=none`
   - `CLOUDINARY_CLOUD_NAME=<cloud-name>`
   - `CLOUDINARY_API_KEY=<api-key>`
   - `CLOUDINARY_API_SECRET=<api-secret>`
6. After first deploy, run `npm run seed:admin` via Render Shell (passing `ADMIN_EMAIL` and `ADMIN_PASSWORD`) to create your admin login.

### 4. Frontend on Vercel
1. Import the repository and set **Root Directory** to `client`.
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. Environment Variable: `VITE_API_URL=https://your-render-service.onrender.com`
5. `client/vercel.json` is already included for React Router SPA rewrites (`/admin`, etc.).
6. After deploying, update `client/public/robots.txt` and `client/public/sitemap.xml` with your live domain URL.
