# RealEstate Platform

RealEstate Platform is a full-stack web application for browsing residential, land, and commercial properties, managing property listings with cloud-hosted images, and scheduling viewing appointments. It serves both property seekers (buyers and tenants) and property owners or agents through a public catalog and a role-aware management dashboard. Developed as part of the Full Stack Developer Internship at **Sapphire IQ**.

---

## Live Demo & Deployment Links

| Resource | URL |
| :--- | :--- |
| **Live Frontend (Vercel)** | https://real-estate-platform-coral-three.vercel.app |
| **Backend API (Render)** | https://realestate-platform-api.onrender.com |
| **API Health Check** | https://realestate-platform-api.onrender.com/api/health |
| **GitHub Repository** | https://github.com/KalviinJoshua/RealEstate-Platform |

---

## Features

### User Authentication
- User registration with validation and optional phone number (`POST /api/auth/register`).
- Email and password login returning a signed JWT (`HS256`) and user profile.
- Password hashing with `bcryptjs` (12 salt rounds, 72-byte UTF-8 ceiling).
- Forgot-password and reset-password flows using SHA-256 hashed, 15-minute expiring email tokens.
- `tokenVersion` tracking on user records to invalidate existing JWTs upon password reset.
- Frontend route guards (`ProtectedRoute`, `GuestOnlyRoute`) and backend middleware (`authenticate`, `optionalAuthenticate`, `authorize`).

### Property Discovery & Search
- Public catalog (`/properties`) displaying only listings with status `available`.
- Buy (`sale`) and rent (`rent`) listing type filtering.
- Keyword search across title, description, and location fields with URL-synchronized query parameters.
- Filtering by location (`location`, `city`, `state`, `postalCode`), property type (`apartment`, `house`, `villa`, `land`, `commercial`), price range, area range (sq. ft.), minimum bedrooms/bathrooms, and up to 10 amenities.
- Server-side sorting (`newest`, `oldest`, `price_asc`, `price_desc`, `area_asc`, `area_desc`) and pagination (default `12`, max `50` per page).

### Property Details
- Dedicated detail view (`/properties/:id`) with specifications, amenities, and address details.
- Interactive photo gallery (up to 4 images) with an enlarged modal viewer and keyboard arrow navigation.
- Related properties section on property detail pages.

### Appointment Scheduling
- Viewing requests submitted directly from property detail pages by either guests or signed-in users.
- Duplicate active booking prevention for the same property, visitor email, and exact UTC timestamp.
- Lifecycle transitions: `pending` -> `confirmed` -> `completed`, plus `cancelled` (with optional reason) and rescheduling (resets `pending` or `confirmed` appointments back to `pending`).
- Email notifications via Nodemailer for booking, confirmation, cancellation, and rescheduling.

### User Dashboard
- Overview page (`/dashboard`) displaying listing and appointment counts.
- `My Properties` (`/dashboard/properties`): create, edit, deactivate (`inactive`), reactivate (`available`), and delete listings.
- Property image management: upload up to 4 images (JPEG, PNG, WebP; max 5 MB each), reorder gallery images, and delete images with ImageKit cleanup.
- `My Appointments` (`/dashboard/appointments`): track, reschedule, and cancel requested viewings.
- `Incoming Appointments` (`/dashboard/appointments/incoming`): confirm, complete, cancel, or reschedule requests for owned properties.
- Profile management (`/dashboard/profile`).

### Backend Functionality
- Express 5 REST API with `helmet` security headers, configurable `cors`, JSON body size limits (`1mb`), and `express-rate-limit` on auth, property mutation, image upload, and appointment endpoints.
- Multer memory storage with magic-byte signature verification for JPEG, PNG, and WebP uploads.
- Centralized `notFoundHandler` and `errorHandler` middleware.
- Route-level code splitting in the React frontend via `React.lazy` and `Suspense`, plus a top-level `ErrorBoundary`.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React (`^19.3.1`), TypeScript (`~6.0.3`), Vite (`^8.3.6`), Tailwind CSS (`^4.3.5`, `@tailwindcss/vite`), React Router (`^7.18.5`), Axios (`^1.21.1`), Lucide React (`^1.72.0`) |
| **Backend** | Node.js, Express.js (`^5.3.0`), TypeScript (`^7.0.2`), Mongoose (`^9.12.1`), Multer (`^2.5.0`), dotenv (`^18.0.10`) |
| **Database** | MongoDB Atlas |
| **Authentication & Security** | `jsonwebtoken` (`^9.0.3`), `bcryptjs` (`^3.0.3`), `helmet` (`^8.3.0`), `cors` (`^2.8.6`), `express-rate-limit` (`^8.7.4`) |
| **Cloud & Email Services** | ImageKit (`@imagekit/nodejs` `^7.15.0`), Nodemailer (`^10.5.0`, Gmail SMTP) |
| **Development & Tooling** | ESLint (`^10.14.0`), `tsx` (`^4.23.15`), Git, npm |
| **Deployment** | Vercel (Frontend SPA), Render (Backend API) |

---

## System Architecture

The frontend is a React single-page application (deployed on Vercel) that communicates with an Express REST API (deployed on Render) over HTTPS using Axios. The backend authenticates requests via JWT middleware, validates payloads, persists data in MongoDB Atlas through Mongoose, stores uploaded property images in ImageKit, and sends transactional emails through Gmail SMTP.

```mermaid
flowchart LR
    Browser["User Browser"]
    Frontend["React Frontend (Vercel)<br/>Vite + React Router + Axios"]
    API["Express Backend (Render)<br/>Helmet + CORS + Rate Limit"]
    AuthMW["Auth Middleware<br/>JWT & Role Checks"]
    Controllers["Controllers<br/>Auth / Property / Appointment"]
    Services["Services<br/>ImageKit / Email / Notifications"]
    Models["Mongoose Models<br/>User / Property / Appointment"]
    Mongo[("MongoDB Atlas")]
    ImageKit["ImageKit Cloud Storage"]
    SMTP["Gmail SMTP"]

    Browser -->|"HTTPS"| Frontend
    Frontend -->|"REST API over HTTPS"| API
    API --> AuthMW
    AuthMW --> Controllers
    Controllers --> Models
    Controllers --> Services
    Models --> Mongo
    Services --> ImageKit
    Services --> SMTP
```

---

## Project Structure

```text
RealEstate-Platform/
|-- backend/
|   |-- src/
|   |   |-- config/
|   |   |   `-- db.ts
|   |   |-- controllers/
|   |   |   |-- appointmentController.ts
|   |   |   |-- authController.ts
|   |   |   `-- propertyController.ts
|   |   |-- middleware/
|   |   |   |-- authMiddleware.ts
|   |   |   |-- errorMiddleware.ts
|   |   |   `-- uploadMiddleware.ts
|   |   |-- models/
|   |   |   |-- Appointment.ts
|   |   |   |-- Property.ts
|   |   |   `-- User.ts
|   |   |-- routes/
|   |   |   |-- appointmentRoutes.ts
|   |   |   |-- authRoutes.ts
|   |   |   `-- propertyRoutes.ts
|   |   |-- services/
|   |   |   |-- appointmentNotificationService.ts
|   |   |   |-- emailService.ts
|   |   |   `-- imageKitService.ts
|   |   |-- utils/
|   |   |   |-- generateToken.ts
|   |   |   |-- propertyQuery.ts
|   |   |   `-- validators.ts
|   |   `-- server.ts
|   |-- .env.example
|   |-- package.json
|   `-- tsconfig.json
|-- frontend/
|   |-- public/
|   |   `-- favicon.svg
|   |-- src/
|   |   |-- components/
|   |   |   |-- appointment/
|   |   |   |-- auth/
|   |   |   |-- common/
|   |   |   `-- property/
|   |   |-- context/
|   |   |   `-- AuthContext.tsx
|   |   |-- hooks/
|   |   |   |-- useAuth.ts
|   |   |   `-- useDocumentTitle.ts
|   |   |-- layouts/
|   |   |   |-- AuthLayout.tsx
|   |   |   |-- DashboardLayout.tsx
|   |   |   `-- MainLayout.tsx
|   |   |-- pages/
|   |   |   |-- auth/
|   |   |   |-- dashboard/
|   |   |   |-- property/
|   |   |   `-- public/
|   |   |-- routes/
|   |   |   |-- AppRouter.tsx
|   |   |   |-- GuestOnlyRoute.tsx
|   |   |   `-- ProtectedRoute.tsx
|   |   |-- services/
|   |   |   |-- api.ts
|   |   |   |-- appointmentService.ts
|   |   |   |-- authService.ts
|   |   |   `-- propertyService.ts
|   |   |-- types/
|   |   |   |-- api.ts
|   |   |   |-- appointment.ts
|   |   |   |-- auth.ts
|   |   |   `-- property.ts
|   |   |-- utils/
|   |   |   |-- appointmentPermissions.ts
|   |   |   |-- appointmentQueryParams.ts
|   |   |   |-- appointmentValidation.ts
|   |   |   |-- authValidation.ts
|   |   |   |-- cn.ts
|   |   |   |-- propertyFormat.ts
|   |   |   |-- propertyQueryParams.ts
|   |   |   |-- propertyValidation.ts
|   |   |   `-- redirect.ts
|   |   |-- App.tsx
|   |   |-- index.css
|   |   `-- main.tsx
|   |-- .env.example
|   |-- index.html
|   |-- package.json
|   |-- tsconfig.json
|   |-- vercel.json
|   `-- vite.config.ts
|-- .gitignore
`-- README.md
```

---

## Database Models

### User (`backend/src/models/User.ts`)
Stores registered account credentials and profile metadata:
- `fullName` (2–100 chars), `email` (unique, lowercase), `password` (bcrypt hash, `select: false`), optional `phone`, `role` (`user | agent | admin`, default `user`).
- `tokenVersion` (default `0`, incremented on password reset), `passwordResetToken` (`select: false`), `passwordResetExpires` (`select: false`), and timestamps.

### Property (`backend/src/models/Property.ts`)
Stores property listings created by users:
- `title`, `description`, `propertyType` (`apartment | house | villa | land | commercial`), `listingType` (`sale | rent`), `price`, `area` (sq. ft.), optional `bedrooms` and `bathrooms`.
- Embedded `location` (`address`, `city`, `state`, `postalCode`), `amenities` (up to 50 items), `images` (up to 4 `{ url, fileId }` entries).
- `owner` (`ObjectId` ref `User`), `status` (`available | sold | rented | inactive`, default `available`), and timestamps.
- Indexed on owner/status, listing/property types, price, area, location fields, and creation date.

### Appointment (`backend/src/models/Appointment.ts`)
Stores viewing requests linked to properties and optionally to registered users:
- `property` (`ObjectId` ref `Property`), optional `user` (`ObjectId` ref `User` — omitted for guest bookings).
- `visitorName`, `visitorEmail`, `visitorPhone`, `appointmentDate` (validated as a future timestamp on creation or reschedule), optional `message`.
- `status` (`pending | confirmed | cancelled | completed`, default `pending`), optional `cancellationReason`, and timestamps.
- Partial unique index on `{ property, visitorEmail, appointmentDate }` for `pending` and `confirmed` appointments to prevent duplicate active bookings.

```mermaid
erDiagram
    USER ||--o{ PROPERTY : "owns"
    PROPERTY ||--o{ APPOINTMENT : "receives"
    USER |o--o{ APPOINTMENT : "optionally requests"

    USER {
        ObjectId _id PK
        string fullName
        string email UK
        string phone
        string role
        number tokenVersion
        date createdAt
    }

    PROPERTY {
        ObjectId _id PK
        ObjectId owner FK
        string title
        string propertyType
        string listingType
        number price
        number area
        string status
        date createdAt
    }

    APPOINTMENT {
        ObjectId _id PK
        ObjectId property FK
        ObjectId user FK
        string visitorName
        string visitorEmail
        string visitorPhone
        date appointmentDate
        string status
    }
```

---

## API Reference

Base URL: `https://realestate-platform-api.onrender.com/api` (Local: `http://localhost:5000/api`)

### Health & Authentication

| Method | Endpoint | Authentication | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Service health check returning status and timestamp |
| `POST` | `/api/auth/register` | Public (Rate limited) | Register a new user account and return JWT + user |
| `POST` | `/api/auth/login` | Public (Rate limited) | Authenticate credentials and return JWT + user |
| `POST` | `/api/auth/forgot-password` | Public (Rate limited) | Request a 15-minute password reset email |
| `POST` | `/api/auth/reset-password` | Public (Rate limited) | Reset password with token and invalidate prior JWTs |
| `GET` | `/api/auth/me` | Bearer JWT | Retrieve the currently authenticated user profile |

### Properties & Images

| Method | Endpoint | Authentication | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/properties` | Public | Search and paginate `available` public listings |
| `GET` | `/api/properties/filters` | Public | Fetch distinct cities, states, and price/area bounds |
| `GET` | `/api/properties/:id` | Public | Fetch a single `available` public property by ID |
| `GET` | `/api/properties/my-properties` | Bearer JWT | List properties owned by the authenticated user |
| `GET` | `/api/properties/my-properties/:id` | Owner / Admin | Fetch a specific owned property (any status) |
| `POST` | `/api/properties` | Bearer JWT (`user`, `agent`, `admin`) | Create a new property listing |
| `PATCH` | `/api/properties/:id` | Owner / Admin | Update property details or status |
| `DELETE` | `/api/properties/:id` | Owner / Admin | Deactivate (`inactive`) or delete property listing |
| `POST` | `/api/properties/:id/images` | Owner / Admin | Upload up to 4 images (`images` multipart field) |
| `PATCH` | `/api/properties/:id/images/reorder` | Owner / Admin | Reorder gallery images (`fileIds` array) |
| `DELETE` | `/api/properties/:id/images/:fileId` | Owner / Admin | Delete an image from the listing and ImageKit |

**Public Search Query Parameters (`GET /api/properties`)**:
`search`, `location`, `city`, `state`, `postalCode`, `propertyType`, `listingType`, `minPrice`, `maxPrice`, `minArea`, `maxArea`, `bedrooms`, `bathrooms`, `amenities` (comma-separated, max 10), `sort` (`newest`, `oldest`, `price_asc`, `price_desc`, `area_asc`, `area_desc`), `page`, `limit` (default `12`, max `50`).

### Appointments & Dashboard

| Method | Endpoint | Authentication | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/appointments` | Public / Optional JWT | Book a viewing appointment (guest or signed-in) |
| `GET` | `/api/appointments/my-appointments` | Bearer JWT | List appointments requested by the signed-in user |
| `GET` | `/api/appointments/incoming` | Bearer JWT | List appointments for properties owned by the user |
| `GET` | `/api/appointments/dashboard` | Bearer JWT | Retrieve requester and incoming appointment status counts |
| `GET` | `/api/appointments/:id` | Requester / Owner / Admin | View appointment details |
| `PATCH` | `/api/appointments/:id/status` | Owner / Admin | Confirm (`confirmed`) or complete (`completed`) viewing |
| `PATCH` | `/api/appointments/:id/cancel` | Requester / Owner / Admin | Cancel a `pending` or `confirmed` appointment |
| `PATCH` | `/api/appointments/:id/reschedule` | Requester / Owner / Admin | Reschedule appointment date (resets status to `pending`) |

**Example Request & Response (`POST /api/appointments`)**:

```json
{
  "propertyId": "65f1a2b3c4d5e6f7a8b9c0d1",
  "visitorName": "Jordan Lee",
  "visitorEmail": "jordan.lee@example.com",
  "visitorPhone": "+1 555 014 8899",
  "appointmentDate": "2026-12-20T10:30:00.000Z",
  "message": "Interested in viewing the living area and parking space."
}
```

```json
{
  "success": true,
  "message": "Appointment request submitted successfully",
  "data": {
    "appointment": {
      "_id": "65f2b3c4d5e6f7a8b9c0d2e3",
      "status": "pending",
      "appointmentDate": "2026-12-20T10:30:00.000Z"
    }
  }
}
```

---

## Getting Started / Local Development

### Prerequisites
- Node.js (LTS) and npm
- Git
- MongoDB Atlas cluster (with network access configured for your IP)
- ImageKit account (public key, private key, URL endpoint)
- SMTP credentials (e.g., Gmail App Password) for password resets and appointment emails

### 1. Clone the Repository

```powershell
git clone https://github.com/KalviinJoshua/RealEstate-Platform.git
cd RealEstate-Platform
```

### 2. Install Dependencies

```powershell
cd backend
npm ci

cd ..\frontend
npm ci
```

### 3. Configure Environment Variables

Copy the example templates into `.env` files in both directories and populate your values (never commit `.env` files):

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

### 4. Run Development Servers

Run the backend and frontend in separate terminals:

```powershell
# Terminal 1 — Backend (http://localhost:5000)
cd backend
npm run dev
```

```powershell
# Terminal 2 — Frontend (http://localhost:5173)
cd frontend
npm run dev
```

### 5. Create Production Builds

```powershell
npm --prefix backend run build
npm --prefix frontend run build
```

---

## Environment Variables

### Backend (`backend/.env.example`)

| Variable | Purpose | Required | Example Format |
| :--- | :--- | :--- | :--- |
| `PORT` | Express server port (default `5000`) | Optional | `5000` |
| `NODE_ENV` | Runtime environment (`development` or `production`) | Required | `development` |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma-separated in production | Required in production | `http://localhost:5173` |
| `TRUST_PROXY` | Reverse proxy hop count (defaults to `1` in production) | Optional | `1` |
| `MONGODB_URI` | MongoDB Atlas connection string | Required | `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/<db>` |
| `MONGODB_DNS_SERVERS` | Development-only DNS override for local SRV lookup issues | Optional (Dev only) | `8.8.8.8,8.8.4.4` |
| `JWT_SECRET` | Secret key used to sign and verify JWT tokens | Required | `<random-secret-string>` |
| `JWT_EXPIRES_IN` | JWT expiration duration | Optional | `1d` |
| `FRONTEND_URL` | Frontend base URL for password reset links | Required | `http://localhost:5173` |
| `SMTP_HOST` | SMTP server hostname | Required for email | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP port | Required for email | `465` |
| `SMTP_SECURE` | Use TLS (`true` for port `465`) | Required for email | `true` |
| `SMTP_USER` | SMTP account username | Required for email | `user@example.com` |
| `SMTP_PASS` | SMTP password or app password | Required for email | `<app-password>` |
| `SMTP_FROM` | Sender address for outgoing emails | Required for email | `user@example.com` |
| `APPOINTMENT_EMAIL_NOTIFICATIONS_ENABLED` | Toggle appointment notification emails | Optional | `true` |
| `APPOINTMENT_EMAIL_TIMEZONE` | Display timezone for email timestamps | Optional | `Asia/Kolkata` |
| `IMAGEKIT_PUBLIC_KEY` | ImageKit public API key | Required for uploads | `<public-key>` |
| `IMAGEKIT_PRIVATE_KEY` | ImageKit private API key | Required for uploads | `<private-key>` |
| `IMAGEKIT_URL_ENDPOINT` | ImageKit account URL endpoint | Required for uploads | `https://ik.imagekit.io/<id>` |

### Frontend (`frontend/.env.example`)

| Variable | Purpose | Required | Example Format |
| :--- | :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Base URL for backend API requests | Required | `http://localhost:5000/api` |

---

## Deployment

### Frontend (Vercel)
- **Live URL**: https://real-estate-platform-coral-three.vercel.app
- **Root Directory**: `frontend` (Vite preset)
- **Install / Build Command**: `npm ci` / `npm run build` (output: `dist`)
- **SPA Routing**: Configured in `frontend/vercel.json` (`/(.*) -> /index.html`).
- **Environment Variable**: `VITE_API_BASE_URL=https://realestate-platform-api.onrender.com/api`

### Backend (Render) & MongoDB Atlas
- **Live URL**: https://realestate-platform-api.onrender.com
- **Root Directory**: `backend` (Node runtime)
- **Build / Start Command**: `npm ci --include=dev && npm run build` / `npm start` (`node dist/server.js`)
- **Health Check Path**: `/api/health`
- **Environment Variables**: Configure `NODE_ENV=production`, `CORS_ORIGIN` (`https://real-estate-platform-coral-three.vercel.app`), `FRONTEND_URL` (`https://real-estate-platform-coral-three.vercel.app`), `MONGODB_URI`, `JWT_SECRET`, `IMAGEKIT_*`, and `SMTP_*`.
- **MongoDB Atlas**: Allow Render outbound IP ranges in Atlas Network Access so the backend can connect to the cluster.

---

## Application Screenshots

Screenshot image assets are not currently committed in the repository. Once captured, place them under `docs/screenshots/` and uncomment the table below:

<!--
| View | Preview |
| :--- | :--- |
| Homepage | ![Homepage](docs/screenshots/homepage.png) |
| Property Listings | ![Property Listings](docs/screenshots/properties.png) |
| Property Details | ![Property Details](docs/screenshots/property-details.png) |
| Login Page | ![Login Page](docs/screenshots/login.png) |
| Owner Dashboard | ![Owner Dashboard](docs/screenshots/dashboard.png) |
| Create Property Page | ![Create Property](docs/screenshots/create-property.png) |
| My Properties Page | ![My Properties](docs/screenshots/my-properties.png) |
| My Appointments Page | ![My Appointments](docs/screenshots/my-appointments.png) |
| Incoming Appointments Page | ![Incoming Appointments](docs/screenshots/incoming-appointments.png) |
| Mobile Responsive View | ![Mobile View](docs/screenshots/mobile-view.png) |
-->

---

## Testing

### Automated Checks
No automated unit or integration test suite is currently configured in `backend/package.json` or `frontend/package.json`. Code quality and type safety are verified using the project's lint and TypeScript build scripts:

```powershell
# Frontend linting
npm --prefix frontend run lint

# Type-checking and production builds
npm --prefix backend run build
npm --prefix frontend run build
```

### Manual Functional Testing
The deployed application and local environment were manually verified across:
- **Health Check**: `GET /api/health` returning HTTP `200` with status and timestamp.
- **Authentication**: Registration, login, protected route access, forgot-password email flow, and password reset token invalidation.
- **Properties**: Public search, multi-filter queries, pagination, property creation, editing, deactivation/reactivation, and ImageKit image upload/reorder/deletion.
- **Appointments**: Guest and authenticated booking, duplicate booking prevention, confirmation, completion, cancellation, rescheduling, and email notifications.

---

## Known Limitations

- **No Automated Test Suite**: Verification relies on TypeScript compilation, ESLint, and manual end-to-end testing.
- **Hosting Cold Starts**: Render free-tier services sleep after inactivity, which can cause initial request latency.
- **SMTP Delivery Constraints**: Outbound Gmail SMTP connections may be throttled or restricted depending on hosting provider policies.
- **Search Indexing**: Case-insensitive `$regex` text filters do not use dedicated full-text search indexes.
- **Feature Scope**: Property galleries are capped at 4 images, and interactive map views, saved favorites, and side-by-side property comparisons are not implemented.

---

## Developer Information

**D Kalviin Joshua**
B.Tech Computer Science and Engineering (Core)
SRM Institute of Science and Technology

- **Internship**: Full Stack Developer Internship at **Sapphire IQ**
- **GitHub**: https://github.com/KalviinJoshua
