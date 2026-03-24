# Edupulse

Empowering Education, Simplified

Multi-tenant school management platform built with Next.js + MongoDB.

## Role Model

- `SUPERADMIN`: creates schools and assigns principal credentials.
- `PRINCIPAL`: full access inside their own school.
- `TEACHER`: limited classroom access (subject attendance and assigned class students).
- `PARENT`: read-only attendance for their own child/children.

## Core SaaS Behavior

- Strict tenant isolation by `schoolId`.
- Server-side RBAC enforcement on every protected API route.
- Superadmin onboarding flow via `/api/schools`.
- JWT auth with httpOnly cookie.

## Tech Stack

- Next.js App Router
- MongoDB + Mongoose
- Tailwind CSS
- jose (JWT)

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure `.env`:

```env
MONGODB_URI=your_mongodb_uri
JWT_SECRET=strong_jwt_secret
SUPERADMIN_SETUP_KEY=strong_one_time_bootstrap_key
```

3. Seed demo data:

```bash
npm run seed
```

4. Run development server:

```bash
npm run dev
```

## Default Seed Credentials

- Superadmin: `9000000000 / 123456`
- Principal: `9000000001 / 123456`
- Teacher: `9000000002 / 123456`
- Parent: `9000000003 / 123456`

## Optional: First Superadmin Bootstrap API

If you do not seed, create first superadmin:

`POST /api/auth/bootstrap-superadmin`

```json
{
  "setupKey": "SUPERADMIN_SETUP_KEY value",
  "name": "Platform Owner",
  "phone": "9000000000",
  "email": "superadmin@saas.com",
  "password": "StrongPassword123"
}
```
