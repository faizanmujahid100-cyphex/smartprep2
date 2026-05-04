# SmartPrep — Automated Examination Management System

SmartPrep is a full-stack web application built for Punjab University affiliated colleges. It automates question paper generation, manages examination workflows, and tracks student performance with AI-powered insights.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Environment Variables](#environment-variables)
- [Getting Started](#getting-started)
- [Database Setup](#database-setup)
- [Default Accounts](#default-accounts)
- [Project Structure](#project-structure)
- [User Roles & Permissions](#user-roles--permissions)
- [Pages & Routes](#pages--routes)
- [API Reference](#api-reference)
- [Database Schema](#database-schema)
- [Points System](#points-system)
- [AI Integration](#ai-integration)
- [Deployment](#deployment)
- [Scripts](#scripts)
- [Common Issues](#common-issues)

---

## Features

### For Administrators
- Manage users (create, activate/deactivate, adjust points)
- Approve or reject teacher-submitted questions
- Manage subjects and topics
- Access all dashboards and data

### For Teachers
- Submit questions (MCQ, Short Answer, Long Answer) to the question bank
- Generate question papers with a configurable mix of:
  - Questions from the database
  - AI-generated questions (via Google Gemini)
  - Past paper questions
- Export and download papers as PDF
- Earn points for approved questions; spend points to generate papers

### For Students
- Take timed mock tests — choose subject, topics, difficulty, and question count
- Attempt published question papers
- View detailed results: marks, accuracy, grade, topic-wise breakdown
- View AI-powered performance roadmap with personalised study recommendations
- Track test history and progress over time

### System-wide
- JWT-based authentication with role enforcement
- Real-time notifications (test results, question status, payments)
- Points economy — teachers earn and spend points
- Payment integration with JazzCash, card, and bank transfer
- Fully responsive — works on mobile and desktop

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.2.1 (App Router, Turbopack) |
| Language | TypeScript 5 |
| UI Library | React 19.2.4 |
| Styling | Tailwind CSS v4 + shadcn/ui (Base UI) |
| Icons | Lucide React 1.7.0 |
| Authentication | NextAuth.js 5.0.0-beta (JWT strategy) |
| ORM | Prisma 7.5.0 |
| Database | PostgreSQL |
| AI | Google Generative AI (Gemini) |
| Payments | JazzCash |
| Toast Notifications | Sonner 2.0.7 |
| Deployment | Vercel |

---

## Prerequisites

Make sure these are installed before you begin:

- **Node.js** v20.9 or later
- **npm** v10 or later
- **PostgreSQL** v14 or later (local or cloud — Neon, Supabase, Railway all work)
- **Git**

---

## Environment Variables

Create a `.env` file in the project root. All variables below are required for full functionality.

```env
# ─── Database ──────────────────────────────────────────────────────────────
# Pooled connection string — used by Prisma at runtime
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?sslmode=require"

# Direct connection string — used by Prisma migrations (bypasses pgBouncer)
DIRECT_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?sslmode=require"

# ─── Authentication ─────────────────────────────────────────────────────────
# Random secret for signing JWT tokens
# Generate with:  openssl rand -base64 32
AUTH_SECRET="your-random-secret-here"
NEXTAUTH_SECRET="your-random-secret-here"

# The full base URL of your app — no trailing slash
NEXTAUTH_URL="http://localhost:3000"

# ─── Google Gemini AI ────────────────────────────────────────────────────────
# Get a key at: https://makersuite.google.com/app/apikey
GEMINI_API_KEY="your-gemini-api-key"

# ─── JazzCash Payment Gateway ────────────────────────────────────────────────
JAZZCASH_MERCHANT_ID="your-merchant-id"
JAZZCASH_PASSWORD="your-jazzcash-password"
JAZZCASH_INTEGRITY_SALT="your-integrity-salt"
JAZZCASH_RETURN_URL="http://localhost:3000/api/payment/callback"
```

> **Tip:** `AUTH_SECRET` and `NEXTAUTH_SECRET` must be the same value. Both are required for NextAuth v5 compatibility.

---

## Getting Started

### 1. Clone the repository

```bash
git clone <repository-url>
cd smartprep
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Copy the example above into a `.env` file and fill in your values.

### 4. Push the database schema

```bash
npx prisma db push
```

### 5. Seed the database

```bash
npx prisma db seed
```

This creates default users, subjects, and topics so you can log in immediately.

### 6. Generate the Prisma client

```bash
npx prisma generate
```

> The `npm run build` command runs `prisma generate` automatically, but you need to run it manually for the first `npm run dev`.

### 7. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Log in with any of the [default accounts](#default-accounts).

---

## Database Setup

### Local PostgreSQL

1. Create a database:
   ```sql
   CREATE DATABASE smartprep;
   ```
2. Set both `DATABASE_URL` and `DIRECT_URL` to the same local connection string:
   ```
   postgresql://postgres:password@localhost:5432/smartprep
   ```

### Cloud PostgreSQL (Neon / Supabase / Railway)

These providers give you two URLs:
- A **pooled** URL (use for `DATABASE_URL`)
- A **direct** URL (use for `DIRECT_URL`)

### Applying schema changes during development

```bash
# Push schema directly — no migration files created (use during dev)
npx prisma db push

# Create a named migration (use when you want a migration history)
npx prisma migrate dev --name your-change-description
```

### Applying migrations in production

```bash
npx prisma migrate deploy
```

### Database GUI

```bash
npx prisma studio
```

Opens a browser-based interface at [http://localhost:5555](http://localhost:5555) where you can browse and edit data.

---

## Default Accounts

After running `npx prisma db seed`:

| Role | Email | Password | Starting Points |
|---|---|---|---|
| Admin | `admin@smartprep.com` | `Admin@1234` | 0 |
| Teacher | `teacher@smartprep.com` | `Teacher@1234` | 50 |
| Student | `student@smartprep.com` | `Student@1234` | 100 |

> Change these passwords immediately before deploying to production.

The seed also creates three subjects and their topics:
- **Data Structures** (CS201)
- **Object Oriented Programming** (CS202)
- **Database Systems** (CS301)

---

## Project Structure

```
smartprep/
├── prisma/
│   ├── schema.prisma          # All database models and relations
│   ├── seed.ts                # Sample data (users, subjects, topics)
│   └── migrations/            # Prisma migration history
│
├── public/                    # Static files served at root
│
├── scripts/
│   └── test-gemini.mjs        # Tests your Gemini API key
│
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Root layout — Navbar, SessionProvider, Toaster
│   │   ├── globals.css        # Global CSS and Tailwind imports
│   │   ├── page.tsx           # Landing page (/)
│   │   │
│   │   ├── login/             # /login
│   │   ├── register/          # /register
│   │   ├── profile/           # /profile  (auth required)
│   │   ├── settings/          # /settings (redirects to /profile)
│   │   ├── signout/           # /signout
│   │   ├── unauthorized/      # /unauthorized
│   │   │
│   │   ├── admin/             # Admin pages (ADMIN role only)
│   │   │   ├── page.tsx       # /admin — dashboard
│   │   │   ├── users/         # /admin/users
│   │   │   ├── subjects/      # /admin/subjects
│   │   │   └── questions/     # /admin/questions
│   │   │
│   │   ├── teacher/           # Teacher pages (TEACHER / ADMIN)
│   │   │   ├── page.tsx       # /teacher — dashboard
│   │   │   ├── questions/     # /teacher/questions
│   │   │   │   └── new/       # /teacher/questions/new
│   │   │   └── papers/
│   │   │       └── new/       # /teacher/papers/new
│   │   │
│   │   ├── student/           # Student pages (STUDENT / ADMIN)
│   │   │   ├── page.tsx       # /student — dashboard
│   │   │   ├── mock-test/     # Mock test flow
│   │   │   │   ├── page.tsx   # /student/mock-test — configure test
│   │   │   │   ├── history/   # /student/mock-test/history
│   │   │   │   └── [attemptId]/
│   │   │   │       ├── page.tsx  # /student/mock-test/[id] — take test
│   │   │   │       └── result/   # /student/mock-test/[id]/result
│   │   │   ├── results/       # /student/results
│   │   │   │   └── [attemptId]/ # /student/results/[id]
│   │   │   ├── test/
│   │   │   │   └── [attemptId]/ # /student/test/[id] — published paper test
│   │   │   └── papers/        # Blocked for STUDENT role by proxy
│   │   │
│   │   └── api/               # API route handlers
│   │       ├── auth/
│   │       │   ├── [...nextauth]/  # NextAuth routes
│   │       │   └── register/       # Registration
│   │       ├── profile/
│   │       ├── notifications/
│   │       ├── questions/
│   │       ├── papers/
│   │       ├── tests/
│   │       ├── student/mock-test/
│   │       ├── subjects/
│   │       ├── topics/
│   │       ├── admin/
│   │       ├── health/
│   │       └── cron/
│   │
│   ├── auth.ts                # Full NextAuth config (Node.js runtime)
│   ├── auth.config.ts         # Edge-safe auth config (used by proxy.ts)
│   ├── proxy.ts               # Route protection middleware (Next.js 16)
│   │
│   ├── components/
│   │   ├── layout/
│   │   │   └── Navbar.tsx     # Top navigation — links, notifications, user menu
│   │   ├── providers/
│   │   │   └── SessionProvider.tsx
│   │   └── ui/                # Base UI / shadcn components
│   │
│   ├── lib/
│   │   ├── prisma.ts          # Prisma client singleton
│   │   └── utils.ts           # cn() — clsx + tailwind-merge
│   │
│   └── types/
│       └── next-auth.d.ts     # Extends Session with id, role, points
│
├── .env                       # Your environment variables (never commit)
├── next.config.ts             # Next.js config (React Compiler enabled)
├── prisma.config.ts           # Prisma config (schema path, seed command)
├── vercel.json                # Vercel build config
└── tsconfig.json              # TypeScript config
```

---

## User Roles & Permissions

### ADMIN

Unrestricted access to everything. Admins inherit teacher and student permissions on top of their own.

| Capability | Where |
|---|---|
| List / create / update / delete users | `/admin/users`, `/api/admin/users` |
| Adjust any user's points balance | `/api/admin/users/[id]/points` |
| Approve or reject questions | `/admin/questions`, `/api/questions/[id]/approve` |
| Manage subjects and topics | `/admin/subjects` |
| Generate question papers | `/teacher/papers/new` |
| Take mock tests | `/student/mock-test` |

### TEACHER

Content creators. Earn points when questions are approved; spend points to generate papers.

| Capability | Where |
|---|---|
| Submit questions for review | `/teacher/questions/new` |
| View own questions | `/teacher/questions` |
| Generate question papers | `/teacher/papers/new` |
| Download / export papers as PDF | Paper detail page |
| View teacher dashboard | `/teacher` |

**Question types supported:**
- **MCQ** — Multiple choice with one correct option
- **Short Answer** — Brief written response
- **Long Answer** — Extended written response

**Question fields:**
- Topic, difficulty (Easy / Medium / Hard), marks (1–10)
- Source: Database, AI-Generated, or Past Paper
- Optional: correct answer, year posted, board session

**Paper generation cost:** `5 + ⌊totalQuestions ÷ 10⌋` points deducted on success.

### STUDENT

Test-takers. Cannot access admin or teacher areas. Cannot see `/student/papers` (papers are confidential — viewing them before a test would be cheating).

| Capability | Where |
|---|---|
| Configure and start a mock test | `/student/mock-test` |
| Take a timed mock test | `/student/mock-test/[attemptId]` |
| View mock test results and analysis | `/student/mock-test/[attemptId]/result` |
| Browse mock test history | `/student/mock-test/history` |
| Take a published question paper | `/student/test/[attemptId]` |
| View all results | `/student/results` |
| View detailed result with AI roadmap | `/student/results/[attemptId]` |

**Mock test configuration options:**
- Subject selection
- Topic selection (one or more)
- Difficulty: Easy, Medium, Hard, or Mixed
- Question count: 5, 10, 15, 20, 30, or 50

---

## Pages & Routes

### Public — no login required

| Route | Description |
|---|---|
| `/` | Landing page with feature overview |
| `/login` | Sign in with email and password |
| `/register` | Create a new account |
| `/unauthorized` | Displayed when a role tries to access a forbidden route |
| `/signout` | Clears session and redirects to `/login` |

### Authenticated — any logged-in user

| Route | Description |
|---|---|
| `/profile` | View your account info; change your password |
| `/settings` | Redirects to `/profile` |

### Admin (`/admin/*`)

| Route | Description |
|---|---|
| `/admin` | Dashboard overview |
| `/admin/users` | Full user management — list, create, edit, deactivate, adjust points |
| `/admin/subjects` | Add and manage subjects (course codes, descriptions) |
| `/admin/questions` | Review pending questions — approve or reject with notes |

### Teacher (`/teacher/*`)

| Route | Description |
|---|---|
| `/teacher` | Dashboard — recent questions, generated papers, point balance |
| `/teacher/questions` | All questions you've submitted |
| `/teacher/questions/new` | Submit a new question to the bank |
| `/teacher/papers/new` | Configure and generate a question paper |

### Student (`/student/*`)

| Route | Description |
|---|---|
| `/student` | Dashboard — recent attempts, stats, quick start |
| `/student/mock-test` | Choose subject, topics, difficulty, and count — then start |
| `/student/mock-test/[attemptId]` | Timed test interface with answer saving |
| `/student/mock-test/[attemptId]/result` | Full result: score, grade, topic breakdown, AI recommendations |
| `/student/mock-test/history` | All past mock tests with scores |
| `/student/results` | All test results (mock + published papers) |
| `/student/results/[attemptId]` | Detailed result for one attempt |
| `/student/test/[attemptId]` | Take a published question paper |

---

## API Reference

All routes require authentication (via session cookie) unless marked otherwise.

### Auth

| Method | Route | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | None | Register new user |
| `GET/POST` | `/api/auth/[...nextauth]` | None | NextAuth session handlers |

### Profile

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/profile` | Get current user's profile from database |
| `PATCH` | `/api/profile` | Change password (requires `currentPassword` + `newPassword`) |

### Notifications

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/notifications` | List notifications — supports `?limit=10` and `?unreadOnly=true` |
| `POST` | `/api/notifications/[id]/read` | Mark one notification as read |
| `POST` | `/api/notifications/read-all` | Mark all notifications as read |

### Questions

| Method | Route | Role | Description |
|---|---|---|---|
| `GET` | `/api/questions` | Any | List questions with filters: `topicId`, `difficulty`, `type`, `source`, `isApproved` |
| `POST` | `/api/questions` | Teacher / Admin | Submit a question |
| `GET` | `/api/questions/[id]` | Any | Get question with options and topic |
| `PUT` | `/api/questions/[id]` | Teacher / Admin | Edit question |
| `DELETE` | `/api/questions/[id]` | Teacher / Admin | Delete question |
| `POST` | `/api/questions/[id]/approve` | Admin | Approve or reject with optional notes |
| `POST` | `/api/questions/validate` | Teacher / Admin | Check for duplicates using AI |
| `POST` | `/api/questions/generate` | Teacher / Admin | Generate questions via Gemini AI |

### Papers

| Method | Route | Role | Description |
|---|---|---|---|
| `GET` | `/api/papers` | Teacher / Admin | List all papers |
| `POST` | `/api/papers` | Teacher / Admin | Create paper manually |
| `GET` | `/api/papers/published` | Student / Admin | List papers available for testing |
| `GET` | `/api/papers/[id]` | Teacher / Admin | Paper details with all questions |
| `PUT` | `/api/papers/[id]` | Teacher / Admin | Update paper |
| `DELETE` | `/api/papers/[id]` | Teacher / Admin | Delete paper |
| `POST` | `/api/papers/generate` | Teacher / Admin | Auto-generate paper (deducts points) |
| `GET` | `/api/papers/[id]/download` | Teacher / Admin | Download paper content |
| `POST` | `/api/papers/[id]/export` | Teacher / Admin | Export paper data |
| `POST` | `/api/papers/[id]/generate-pdf` | Teacher / Admin | Generate printable PDF |

**Paper generation request body:**
```json
{
  "title": "Mid-Term Data Structures",
  "subjectId": "...",
  "topicIds": ["...", "..."],
  "totalQuestions": 30,
  "totalMarks": 60,
  "durationMinutes": 90,
  "mixDbPercentage": 70,
  "mixAiPercentage": 20,
  "mixPastPaperPercentage": 10,
  "difficulty": "MEDIUM"
}
```

### Tests (Published Papers)

| Method | Route | Description |
|---|---|---|
| `POST` | `/api/tests/start` | Start a published paper test session |
| `GET` | `/api/tests/history` | All test attempts for current user |
| `POST` | `/api/tests/[attemptId]/answer` | Save or update a single answer |
| `GET` | `/api/tests/[attemptId]/details` | Get all questions and current answers |
| `POST` | `/api/tests/[attemptId]/submit` | Submit test and trigger grading |
| `GET` | `/api/tests/[attemptId]/result` | Get graded result with analytics |
| `GET` | `/api/tests/[attemptId]/review` | Review all answers with correct answers |
| `GET` | `/api/tests/[attemptId]/roadmap` | AI-generated study roadmap |

### Mock Tests

| Method | Route | Description |
|---|---|---|
| `POST` | `/api/student/mock-test/create` | Create a new mock test session |
| `POST` | `/api/student/mock-test/answer` | Save an answer during the test |
| `POST` | `/api/student/mock-test/submit` | Submit mock test and auto-grade |
| `GET` | `/api/student/mock-test/history` | History of all mock tests |
| `GET` | `/api/student/mock-test/topics` | Available topics for a subject (`?subjectId=...`) |

### Subjects & Topics

| Method | Route | Role | Description |
|---|---|---|---|
| `GET` | `/api/subjects` | Any | List all subjects |
| `POST` | `/api/subjects` | Admin | Create a subject |
| `GET` | `/api/subjects/[id]` | Any | Subject details with topics |
| `PUT` | `/api/subjects/[id]` | Admin | Update subject |
| `DELETE` | `/api/subjects/[id]` | Admin | Delete subject (cascades to topics) |
| `GET` | `/api/topics` | Any | List topics, filter with `?subjectId=...` |
| `POST` | `/api/topics` | Admin | Create a topic |
| `GET` | `/api/topics/[id]` | Any | Topic details |
| `PUT` | `/api/topics/[id]` | Admin | Update topic |
| `DELETE` | `/api/topics/[id]` | Admin | Delete topic |

### Admin

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/admin/users` | List all users with filters |
| `POST` | `/api/admin/users` | Create a user account |
| `GET` | `/api/admin/users/[id]` | Get user details |
| `PUT` | `/api/admin/users/[id]` | Update user (name, role, isActive) |
| `DELETE` | `/api/admin/users/[id]` | Delete user account |
| `POST` | `/api/admin/users/[id]/points` | Add or deduct points — body: `{ "amount": 50, "reason": "..." }` |

### Utility

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/health` | Returns `{ status: "ok" }` |
| `POST` | `/api/cron/cleanup-papers` | Deletes papers past their `expiresAt` date |

---

## Database Schema

### Models overview

| Model | Table | Purpose |
|---|---|---|
| `User` | `users` | All user accounts (admin, teacher, student) |
| `Subject` | `subjects` | Course subjects (e.g. Data Structures) |
| `Topic` | `topics` | Sub-topics within a subject |
| `Question` | `questions` | All questions in the bank |
| `QuestionOption` | `question_options` | MCQ answer choices |
| `AIValidation` | `ai_validations` | Duplicate detection results per question |
| `QuestionPaper` | `question_papers` | Generated exam papers |
| `QuestionPaperItem` | `question_paper_items` | Questions included in a paper |
| `TestAttempt` | `test_attempts` | A student's attempt at a paper |
| `TestResponse` | `test_responses` | Individual answers within an attempt |
| `Result` | `results` | Graded result for a completed attempt |
| `Payment` | `payments` | Point purchase transactions |
| `Transaction` | `transactions` | Full audit log of point changes |
| `Notification` | `notifications` | In-app notifications per user |

### Enums

| Enum | Values |
|---|---|
| `Role` | `ADMIN` `TEACHER` `STUDENT` |
| `QuestionType` | `MCQ` `SHORT_ANSWER` `LONG_ANSWER` |
| `Difficulty` | `EASY` `MEDIUM` `HARD` |
| `Source` | `DATABASE` `AI_GENERATED` `PAST_PAPER` |
| `AttemptStatus` | `IN_PROGRESS` `SUBMITTED` `GRADED` |
| `ValidationStatus` | `PENDING` `APPROVED` `REJECTED` `FLAGGED` |
| `PaymentMethod` | `JAZZCASH` `CARD` `BANK_TRANSFER` |
| `PaymentStatus` | `PENDING` `SUCCESS` `FAILED` `CANCELLED` |
| `TransactionType` | `EARN` `DEDUCT` `REFUND` `TOP_UP` |
| `NotificationType` | `SYSTEM` `PAYMENT` `TEST` `QUESTION` `ACHIEVEMENT` |

---

## Points System

SmartPrep has a points economy that incentivises teachers to contribute quality questions.

### Earning points
- Admin manually credits points via the Users panel
- Points awarded automatically when a submitted question is approved by admin

### Spending points
Paper generation deducts points from the generating teacher's account:

```
cost = 5 + floor(totalQuestions / 10)
```

| Paper Size | Cost |
|---|---|
| 10 questions | 6 points |
| 20 questions | 7 points |
| 30 questions | 8 points |
| 50 questions | 10 points |

### Audit trail
Every point change (earn, deduct, refund, top-up) is recorded in the `transactions` table with `balanceBefore` and `balanceAfter` for full auditability.

---

## AI Integration

SmartPrep uses **Google Gemini** for two features:

### 1. Question Generation
Teachers can auto-generate MCQ questions for a chosen topic and difficulty level. Gemini produces question text, answer options, and marks the correct answer.

**Required env var:** `GEMINI_API_KEY`

**API:** `POST /api/questions/generate`

### 2. Duplicate Detection
When a teacher submits a question, the system optionally validates it against existing questions using AI similarity scoring. Results are stored in `AIValidation` with a `similarityScore` and `validationStatus`.

**API:** `POST /api/questions/validate`

### 3. Performance Roadmap
After completing a test, students can view an AI-generated study roadmap based on their topic-wise performance. Weak topics get targeted recommendations.

**API:** `GET /api/tests/[attemptId]/roadmap`

### Testing the Gemini connection

```bash
node scripts/test-gemini.mjs
```

Lists available Gemini models and confirms your key works before you start the app.

---

## Deployment

### Vercel (recommended)

1. Push the project to GitHub.
2. Import in [Vercel](https://vercel.com/new).
3. Add all environment variables in the Vercel dashboard under **Settings → Environment Variables**.
4. Vercel runs `prisma generate && next build` automatically.

After the first deploy, run migrations:

```bash
npx prisma migrate deploy
```

Or push the schema directly for a clean start:

```bash
npx prisma db push
```

### Manual (VPS / Docker)

```bash
# Install
npm install

# Build (generates Prisma client + Next.js build)
npm run build

# Start production server
npm start
```

The app listens on port 3000 by default. Put Nginx or a similar reverse proxy in front of it.

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server with Turbopack hot-reload |
| `npm run build` | `prisma generate` then `next build` |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |
| `npx prisma db push` | Sync schema to DB without migration files (dev) |
| `npx prisma db seed` | Seed database with default users, subjects, topics |
| `npx prisma migrate dev` | Create and apply a new migration |
| `npx prisma migrate deploy` | Apply pending migrations (production) |
| `npx prisma studio` | Open database GUI at localhost:5555 |
| `npx prisma generate` | Regenerate Prisma client after schema changes |
| `node scripts/test-gemini.mjs` | Verify Gemini API key and list models |

---

## Common Issues

### `PrismaClient is not exported from @prisma/client`
The Prisma client hasn't been generated yet. Run:
```bash
npx prisma generate
```

### Login fails / AUTH_SECRET errors
Ensure `AUTH_SECRET` and `NEXTAUTH_SECRET` are set in `.env` and contain the same value. Generate one with:
```bash
openssl rand -base64 32
```

### `NEXTAUTH_URL` callback mismatch in production
Set `NEXTAUTH_URL` to your exact production domain including the protocol:
```
NEXTAUTH_URL="https://yourapp.vercel.app"
```

### Database connection refused
- Check `DATABASE_URL` is correct.
- For Neon / Supabase: use the **pooled** URL for `DATABASE_URL` and the **direct** URL for `DIRECT_URL`.
- Ensure `?sslmode=require` is appended for cloud databases.

### Paper generation fails — "insufficient points"
The teacher needs enough points. Use the admin panel (`/admin/users`) to add points, or run:
```sql
UPDATE users SET points = points + 100 WHERE email = 'teacher@smartprep.com';
```

### TypeScript errors after pulling changes
If the schema changed, regenerate the Prisma client:
```bash
npx prisma generate
```

### Build fails with "webpack configuration found"
Next.js 16 uses Turbopack by default and will fail if a `webpack` config is detected. If you don't intentionally have one, check if an installed package is adding one and consider using `npm run build -- --turbopack` explicitly.

---

## License

This project is developed for academic purposes — Semester 8 Final Year Project at Government Islamia Graduate College of Commerce Lahore (GIGCCL), affiliated with the University of the Punjab.
