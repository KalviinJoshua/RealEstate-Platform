<div align="center">

# RealEstate Platform

**Discover Properties. Connect with Owners. Schedule Viewings.**

[![React](https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logo=react&logoColor=0F172A)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5%2F6%2F7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-Express_5.3-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-5.3-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas_%2F_Mongoose_9-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![JWT](https://img.shields.io/badge/Auth-JWT_%2B_bcryptjs-0F172A?style=flat-square&logo=jsonwebtokens&logoColor=white)](https://jwt.io/)
[![ImageKit](https://img.shields.io/badge/Media-ImageKit-2563EB?style=flat-square)](https://imagekit.io/)
[![Vercel](https://img.shields.io/badge/Frontend-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com/)
[![Render](https://img.shields.io/badge/Backend-Render-46E3B7?style=flat-square&logo=render&logoColor=0F172A)](https://render.com/)

[Live Demo](https://real-estate-platform-coral-three.vercel.app) ·
[Backend API](https://realestate-platform-api.onrender.com) ·
[API Health Check](https://realestate-platform-api.onrender.com/api/health) ·
[GitHub Repository](https://github.com/KalviinJoshua/RealEstate-Platform)

</div>

---

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Application Workflows](#application-workflows)
- [Application Screenshots](#application-screenshots)
- [Project Structure](#project-structure)
- [Database Design](#database-design)
- [API Documentation](#api-documentation)
- [Local Development Setup](#local-development-setup)
- [Environment Variables](#environment-variables)
- [Security Implementation](#security-implementation)
- [Performance Optimization](#performance-optimization)
- [Deployment](#deployment)
- [Future Enhancements](#future-enhancements)
- [Author](#author)
- [Acknowledgements](#acknowledgements)

---

## Project Overview

**RealEstate Platform** is a full-stack web marketplace for browsing available residential, land, and commercial properties, managing property listings with cloud-hosted photography, and coordinating viewing appointments between prospective buyers or tenants and property owners.

### Problem Solved & Target Users

- **Property Seekers (Buyers & Tenants)**: Often face fragmented search experiences and unclear listing availability. The platform provides structured filtering, explicit availability visibility (only listings marked `available` appear in public search), detailed specifications, and direct viewing appointment requests—either as a guest or with an account.
- **Property Owners & Agents**: Need a centralized workspace to publish listings, maintain photo galleries, control listing status (`available`, `sold`, `rented`, `inactive`), and manage incoming viewing requests through an auditable status workflow.

### Architecture Summary

The application separates a **React + TypeScript + Vite** single-page frontend (deployed on **Vercel**) from a **Node.js + Express + TypeScript** REST API (deployed on **Render**), backed by **MongoDB Atlas** via Mongoose, **ImageKit** for property image storage, and **Nodemailer (Gmail SMTP)** for password reset and appointment notification emails.

Developed as part of the **Full Stack Developer Internship at Sapphire IQ**.

---

## Key Features

### Authentication and Account Management
- User registration with input validation and optional phone number
- Secure login with email and password verification
- Stateless JWT authentication (`HS256`) with `tokenVersion` revocation checks
- Password hashing using `bcryptjs` (12 salt rounds, 72-byte ceiling validation)
- Password recovery flow (`/forgot-password`) with generic non-enumerating responses
- Email-based password reset (`/reset-password`) using SHA-256 hashed 15-minute tokens and `no-referrer` header protection
- Protected frontend routes (`ProtectedRoute`, `GuestOnlyRoute`) and backend middleware (`authenticate`, `optionalAuthenticate`, `authorize`)
- Authenticated user profile page with session refresh

### Property Discovery
- Browse active (`available`) properties on the homepage and dedicated `/properties` catalog
- Buy (`sale`) and rent (`rent`) listing type toggles
- Keyword search across title, description, and location fields with URL-synchronized query parameters
- Location filtering by combined location query, city, state, and postal code
- Minimum and maximum price range filtering
- Property type filtering (`apartment`, `house`, `villa`, `land`, `commercial`)
- Minimum and maximum area (sq. ft.) filtering
- Minimum bedroom and bathroom count filtering
- Amenities filtering (up to 10 amenities)
- Server-side sorting (`newest`, `oldest`, `price_asc`, `price_desc`, `area_asc`, `area_desc`) and pagination
- Dedicated property details page (`/properties/:id`) with specifications, amenities, and address details
- Interactive photo gallery (up to 4 images) with enlarged modal viewer and keyboard arrow navigation
- Related properties section on property detail pages

### Property Owner Management
- Unified owner dashboard (`/dashboard`) with listing and appointment summaries
- Create property listings (`/dashboard/properties/new`) with staged image upload
- Edit property listings (`/dashboard/properties/:id/edit`), including status updates (`available`, `sold`, `rented`, `inactive`)
- Deactivate (`inactive`) and reactivate (`available`) listings from `My Properties` without deleting historical records
- Upload up to 4 property images (JPEG, PNG, WebP; max 5 MB each)
- Reorder gallery images (setting the cover photo as index `0`)
- Delete individual images with ImageKit cloud cleanup
- ImageKit cloud storage integration for uploaded property media

### Appointment Management
- Guest appointment booking directly on available property detail pages
- Authenticated appointment booking linked to the signed-in user account
- `My Appointments` dashboard (`/dashboard/appointments`) for tracking, rescheduling, and cancelling requested viewings
- `Incoming Appointments` dashboard (`/dashboard/appointments/incoming`) for property owners to manage viewing requests
- Appointment confirmation (`pending` -> `confirmed`) by the property owner
- Cancellation (`pending` or `confirmed` -> `cancelled`) by the requester or property owner with optional reason
- Rescheduling (returns `confirmed` or `pending` appointments to `pending` for re-confirmation)
- Completion (`confirmed` -> `completed`) by the property owner
- Appointment statistics summary endpoint (`GET /api/appointments/dashboard`)
- Email notifications for appointment booking, confirmation, cancellation, and rescheduling via Nodemailer

### User Experience
- Responsive layout across mobile, tablet, and desktop breakpoints (`overflow-x-hidden`, fluid grids, responsive typography)
- Accessible mobile navigation drawer and dashboard sidebar with `Escape` key and focus handling
- Loading skeletons and spinner states during async fetches and route transitions
- Dedicated `EmptyState` and `ErrorState` components with retry controls
- Form validation with accessible labels, error summaries, and password visibility toggles
- Top-level `ErrorBoundary` that hides internal error details and stack traces
- Custom `NotFoundPage` (404) with navigation back to Home, Properties, and Support
- Route-level lazy loading with `React.lazy` and `Suspense`

---

## Technology Stack

| Layer | Technologies & Verified Versions |
| :--- | :--- |
| **Frontend** | React (`^19.3.1`), TypeScript (`~6.0.3`), Vite (`^8.3.6`), Tailwind CSS (`^4.3.5`, `@tailwindcss/vite`), React Router (`^7.18.5`), Axios (`^1.21.1`), Lucide React (`^1.72.0`) |
| **Backend** | Node.js, Express.js (`^5.3.0`), TypeScript (`^7.0.2`), Mongoose (`^9.12.1`), Multer (`^2.5.0`), dotenv (`^18.0.10`) |
| **Database** | MongoDB Atlas |
| **Authentication & Security** | `jsonwebtoken` (`^9.0.3`), `bcryptjs` (`^3.0.3`), `helmet` (`^8.3.0`), `cors` (`^2.8.6`), `express-rate-limit` (`^8.7.4`) |
| **Cloud Services** | ImageKit (`@imagekit/nodejs` `^7.15.0`), Nodemailer (`^10.5.0`), Gmail SMTP |
| **Deployment** | Vercel (Frontend SPA), Render (Backend Node.js API) |
| **Development Tools** | Git, GitHub, npm, VS Code, `tsx` (`^4.23.15`) |

---

## System Architecture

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

## Application Workflows

### A. Authentication Workflow

```mermaid
flowchart LR
    A["Register / Login Form"] --> B["Client & Server Validation"]
    B --> C["Verify Password (bcryptjs)"]
    C --> D["Generate JWT (sub, role, tokenVersion)"]
    D --> E["Store Session in Frontend AuthContext"]
    E --> F["Send Bearer Token on Protected API Requests"]
    F --> G["Middleware Verifies JWT & DB tokenVersion"]
```

### B. Property Listing Workflow

```mermaid
flowchart LR
    A["Owner Logs In"] --> B["Create Property (/dashboard/properties/new)"]
    B --> C["POST /api/properties"]
    C --> D["Upload up to 4 Images (ImageKit)"]
    D --> E["Published as Available in Public Search"]
    E --> F["Edit Details, Reorder Photos, or Deactivate"]
```

### C. Appointment Lifecycle

```mermaid
stateDiagram-v2
    [*] --> pending : "Booking submitted (Guest or Authenticated)"
    pending --> confirmed : "Owner confirms"
    pending --> cancelled : "Requester or Owner cancels"
    confirmed --> completed : "Owner marks completed"
    confirmed --> cancelled : "Requester or Owner cancels"
    pending --> pending : "Rescheduled to new future date"
    confirmed --> pending : "Rescheduled (requires re-confirmation)"
```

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

## Database Design

### Mongoose Models

- **User (`User.ts`)**: Stores `fullName` (2–100 chars), `email` (unique, lowercase), `password` (bcrypt hash, `select: false`), optional `phone`, `role` (`"user" | "agent" | "admin"`, default `"user"`), `tokenVersion` (default `0`, incremented on password reset), `passwordResetToken` (`select: false`), `passwordResetExpires` (`select: false`), and timestamps.
- **Property (`Property.ts`)**: Stores `title`, `description`, `propertyType` (`apartment | house | villa | land | commercial`), `listingType` (`sale | rent`), `price`, embedded `location` (`address`, `city`, `state`, `postalCode`), `area` (sq. ft.), optional `bedrooms` and `bathrooms`, `amenities` (up to 50 items), `images` (up to 4 `{ url, fileId }` entries), `owner` (`ObjectId` ref `User`), `status` (`available | sold | rented | inactive`, default `available`), and timestamps. Indexed on owner/status, type/listingType/status, price, area, location fields, and creation date.
- **Appointment (`Appointment.ts`)**: Stores `property` (`ObjectId` ref `Property`), optional `user` (`ObjectId` ref `User` — omitted for guest bookings), `visitorName`, `visitorEmail`, `visitorPhone`, `appointmentDate` (validated as a future timestamp on creation/reschedule), optional `message`, `status` (`pending | confirmed | cancelled | completed`, default `pending`), optional `cancellationReason`, and timestamps. Includes a partial unique index on `{ property, visitorEmail, appointmentDate }` where `status` is `pending` or `confirmed` to prevent duplicate active bookings.

### Entity-Relationship Diagram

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

## API Documentation

Base URL: `https://realestate-platform-api.onrender.com/api` (Local: `http://localhost:5000/api`)

### Health

| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check returning status and timestamp | Public |

### Authentication

| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new user account and return JWT + user | Public (Rate limited) |
| `POST` | `/api/auth/login` | Authenticate user credentials and return JWT + user | Public (Rate limited) |
| `POST` | `/api/auth/forgot-password` | Request a 15-minute password reset email | Public (Rate limited) |
| `POST` | `/api/auth/reset-password` | Reset password with token and invalidate prior JWTs | Public (Rate limited) |
| `GET` | `/api/auth/me` | Retrieve the currently authenticated user profile | Authenticated |

### Properties

| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/properties` | Search and paginate `available` public listings | Public |
| `GET` | `/api/properties/filters` | Fetch distinct cities, states, and price/area bounds | Public |
| `GET` | `/api/properties/:id` | Fetch a single `available` public property by ID | Public |
| `GET` | `/api/properties/my-properties` | List properties owned by the authenticated user | Authenticated |
| `GET` | `/api/properties/my-properties/:id` | Fetch a specific owned property (any status) | Owner / Admin |
| `POST` | `/api/properties` | Create a new property listing | Authenticated (`user`, `agent`, `admin`) |
| `PATCH` | `/api/properties/:id` | Update property details or status | Owner / Admin |
| `DELETE` | `/api/properties/:id` | Deactivate (`inactive`) or delete property listing | Owner / Admin |

**Public Search Query Parameters (`GET /api/properties`)**:
- `search`: Keyword match across title, description, and location
- `location`, `city`, `state`, `postalCode`: Location filters
- `propertyType`: `apartment`, `house`, `villa`, `land`, or `commercial`
- `listingType`: `sale` or `rent`
- `minPrice`, `maxPrice`: Price range bounds
- `minArea`, `maxArea`: Area range bounds (sq. ft.)
- `bedrooms`, `bathrooms`: Minimum counts
- `amenities`: Comma-separated list (up to 10)
- `sort`: `newest`, `oldest`, `price_asc`, `price_desc`, `area_asc`, `area_desc`
- `page`, `limit`: Pagination controls (default limit `12`, max `50`)

### Property Images

| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/properties/:id/images` | Upload up to 4 images (`images` multipart field) | Owner / Admin |
| `PATCH` | `/api/properties/:id/images/reorder` | Reorder existing gallery images (`fileIds` array) | Owner / Admin |
| `DELETE` | `/api/properties/:id/images/:fileId` | Delete an image from the listing and ImageKit | Owner / Admin |

### Appointments

| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/appointments` | Book a viewing appointment (guest or signed-in) | Public / Optional Auth |
| `GET` | `/api/appointments/my-appointments` | List appointments requested by the signed-in user | Authenticated |
| `GET` | `/api/appointments/incoming` | List appointments for properties owned by the user | Authenticated |
| `GET` | `/api/appointments/:id` | View appointment details | Requester / Property Owner / Admin |
| `PATCH` | `/api/appointments/:id/status` | Confirm (`confirmed`) or complete (`completed`) viewing | Property Owner / Admin |
| `PATCH` | `/api/appointments/:id/cancel` | Cancel a `pending` or `confirmed` appointment | Requester / Property Owner / Admin |
| `PATCH` | `/api/appointments/:id/reschedule` | Reschedule appointment date (resets status to `pending`) | Requester / Property Owner / Admin |

### Dashboard Statistics

| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/appointments/dashboard` | Retrieve requester and incoming appointment status counts | Authenticated |

### Example Requests & Responses

**Create Appointment (`POST /api/appointments`)**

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

## Local Development Setup

### Prerequisites

- **Node.js** (LTS recommended) and **npm**
- **Git**
- **MongoDB Atlas** cluster (or MongoDB connection string)
- **ImageKit** account (public key, private key, URL endpoint)
- **SMTP credentials** (e.g., Gmail App Password) for email notifications and password resets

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

### 3. Configure Environment Files

Copy the example environment templates to `.env` in both `backend/` and `frontend/` (do not commit `.env` files):

```powershell
Copy-Item ..\backend\.env.example ..\backend\.env
Copy-Item .env.example .env
```

Fill in the required values in `backend/.env` and `frontend/.env`.

### 4. Start Development Servers (Separate Terminals)

**Terminal 1 — Backend (`http://localhost:5000`)**:

```powershell
cd backend
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:5173`)**:

```powershell
cd frontend
npm run dev
```

- Local Frontend: `http://localhost:5173`
- Local Backend: `http://localhost:5000`
- Health Check: `http://localhost:5000/api/health`

### 5. Production Build Commands

```powershell
npm --prefix backend run build
npm --prefix frontend run build
```

---

## Environment Variables

### Backend (`backend/.env.example`)

| Variable | Purpose | Required / Optional |
| :--- | :--- | :--- |
| `PORT` | Port for the Express HTTP server (default `5000`) | Optional |
| `NODE_ENV` | Runtime environment (`development` or `production`) | Required |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma-separated in production | Required in production |
| `TRUST_PROXY` | Reverse proxy hop count (e.g. `1` for Render; defaults to `1` in production) | Optional |
| `MONGODB_URI` | MongoDB Atlas connection string | Required |
| `MONGODB_DNS_SERVERS` | Development-only DNS override (e.g. `8.8.8.8,8.8.4.4`) for local SRV lookup issues | Optional (Dev only) |
| `JWT_SECRET` | Secret key used to sign and verify JWT access tokens | Required |
| `JWT_EXPIRES_IN` | JWT expiration duration (e.g. `1d`) | Optional |
| `FRONTEND_URL` | Frontend base URL used in password reset email links | Required |
| `SMTP_HOST` | SMTP server hostname (e.g. `smtp.gmail.com`) | Required for email |
| `SMTP_PORT` | SMTP port (e.g. `465`) | Required for email |
| `SMTP_SECURE` | Use TLS (`true` for port `465`) | Required for email |
| `SMTP_USER` | SMTP account username | Required for email |
| `SMTP_PASS` | SMTP account password or app password | Required for email |
| `SMTP_FROM` | Sender address for outgoing emails | Required for email |
| `APPOINTMENT_EMAIL_NOTIFICATIONS_ENABLED` | Toggle appointment notification emails (`true` / `false`) | Optional |
| `APPOINTMENT_EMAIL_TIMEZONE` | Display timezone for email timestamps (e.g. `Asia/Kolkata`) | Optional |
| `IMAGEKIT_PUBLIC_KEY` | ImageKit public API key | Required for uploads |
| `IMAGEKIT_PRIVATE_KEY` | ImageKit private API key | Required for uploads |
| `IMAGEKIT_URL_ENDPOINT` | ImageKit account URL endpoint | Required for uploads |

> **Development DNS Note**: `MONGODB_DNS_SERVERS=8.8.8.8,8.8.4.4` is applied via `node:dns` **only** when `NODE_ENV` is `"development"` (or unset) and `MONGODB_DNS_SERVERS` is explicitly configured. Each IP is validated with `node:net` before use, leaving production DNS behavior unchanged.

### Frontend (`frontend/.env.example`)

| Variable | Purpose | Required / Optional |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Base URL for backend API requests (e.g. `http://localhost:5000/api`) | Required |

---

## Security Implementation

The application incorporates practical web security controls across authentication, authorization, and request handling (note: this is an internship project and has not undergone formal penetration testing or a third-party security audit):

- **bcrypt Password Hashing**: Passwords are salted and hashed with `bcryptjs` (12 salt rounds) and bounded to bcrypt's 72-byte UTF-8 limit.
- **JWT Verification & Expiration**: Access tokens are signed and verified using `HS256` with configurable expiration (`JWT_EXPIRES_IN`).
- **Password Reset Token Hashing**: Reset tokens are hashed with SHA-256 before storage and expire after 15 minutes.
- **Token Invalidation on Password Reset**: Completing a password reset increments `tokenVersion` on the user document, invalidating prior JWTs.
- **Role-Based & Ownership Authorization**: Protected routes verify user roles (`authorize`) and enforce property ownership or appointment participant checks in controllers.
- **Request Validation**: Input lengths, types, enums, email/phone formats, and MongoDB ObjectIds are validated before database operations.
- **Helmet Security Headers**: `helmet()` sets standard HTTP security headers on Express responses.
- **Configurable CORS**: Production mode restricts cross-origin requests to explicitly configured `CORS_ORIGIN` entries.
- **Rate Limiting**: `express-rate-limit` throttles authentication, property write/upload, and appointment booking/mutation endpoints, with configurable `TRUST_PROXY` support for Render.
- **Image Upload Size & Type Validation**: Multer enforces a 5 MB file limit and max 4 files per upload, backed by magic-byte signature verification (`JPEG`, `PNG`, `WebP`).
- **MongoDB Query Validation**: Search and filter queries whitelist allowed keys, escape regex metacharacters (`escapeRegex`), and cap pagination offsets (`MAX_SKIP`).
- **Environment Variable Protection**: Secrets are loaded via `.env` and excluded from Git via `.gitignore`.

---

## Performance Optimization

- **Route-Level React Lazy Loading & Code Splitting**: Secondary public, property, authentication, and dashboard pages are loaded on demand via `React.lazy` and `Suspense` in `AppRouter.tsx`.
- **Build-Size Measurement**: Route-level code splitting reduced the initial production JavaScript entry chunk (`dist/assets/index-*.js`) from **623.70 kB** (`169.83 kB` gzip) to **329.25 kB** (`94.27 kB` gzip)—an approximate **47.2%** reduction in initial JS bundle size. *(Note: This is a static Vite build-size measurement, not a runtime page-load speed benchmark.)*
- **Server-Side Pagination**: Public and dashboard property/appointment endpoints paginate results in MongoDB with capped `limit` and `skip` bounds.
- **Database Indexes**: Compound and single-field Mongoose indexes support public search filters, sorting, owner queries, and duplicate-booking prevention.
- **Request Cancellation & Stale-Response Protection**: Frontend fetches pass `AbortController` signals and track request sequence refs to discard canceled or out-of-order responses.
- **ImageKit Cloud Storage**: Property photography is offloaded to ImageKit CDN URLs rather than stored on the application server.

---

## Deployment

### Frontend (Vercel)

- **Root Directory**: `frontend`
- **Framework Preset**: Vite
- **Install Command**: `npm ci`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **SPA Routing**: Configured via [frontend/vercel.json](frontend/vercel.json) (`/(.*) -> /index.html`) so React Router routes resolve on refresh.
- **Environment Variable**: Set `VITE_API_BASE_URL` to `https://realestate-platform-api.onrender.com/api`.

### Backend (Render)

- **Root Directory**: `backend`
- **Runtime**: Node
- **Build Command**: `npm ci --include=dev && npm run build`
- **Start Command**: `npm start` (`node dist/server.js`)
- **Health Check Path**: `/api/health`
- **Environment Variables**: Configure `NODE_ENV=production`, `CORS_ORIGIN`, `FRONTEND_URL`, `MONGODB_URI`, `JWT_SECRET`, `IMAGEKIT_*`, and `SMTP_*`.
  - `CORS_ORIGIN` must match the deployed Vercel origin (`https://real-estate-platform-coral-three.vercel.app`).
  - `FRONTEND_URL` must match the Vercel origin so password reset links point to the live frontend.

### Hosting & Operational Considerations

- **MongoDB Atlas Network Access**: Allow Render's outbound IP ranges (or configure Atlas Network Access appropriately) so the backend can connect to the cluster.
- **Free-Tier Cold Starts & SMTP**: Free hosting tiers on Render may sleep after inactivity, causing initial cold-start latency, and outbound SMTP connections may be throttled or restricted depending on provider policies.

---

## Future Enhancements

The following ideas are potential future improvements and are **not** currently implemented:

- Saved properties and user favorites list
- Interactive map view for property locations
- Side-by-side property comparison
- Expanded owner analytics for listing views and appointment trends
- More reliable transactional email delivery via a dedicated email API provider

---

## Author

**D Kalviin Joshua**
B.Tech Computer Science and Engineering (Core)
SRM Institute of Science and Technology

**Project**: Full Stack Developer Internship at **Sapphire IQ**
**GitHub**: [https://github.com/KalviinJoshua](https://github.com/KalviinJoshua)

---

## Acknowledgements

- **Sapphire IQ** for the Full Stack Developer Internship opportunity, project guidance, and structured milestone reviews.
- The open-source maintainers behind React, TypeScript, Vite, Tailwind CSS, Express.js, Mongoose, Lucide React, and the supporting ecosystem tools used throughout this project.
