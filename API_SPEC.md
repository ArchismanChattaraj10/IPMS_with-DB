# IPMS API & Backend Specification

## Overview
This document details all API endpoints, backend routes, database connection logic, and major functionalities present in the IPMS project as of September 2025. It covers both server-side and client-side integration points, including authentication, dashboard data, idea management, approval workflows, and user management.

---

## 1. Database Connection
- **File:** `server/db.ts`
- **Technology:** Node.js, PostgreSQL
- **Connection:** Uses `pg` library to connect to PostgreSQL.
- **Example:**
```js
const { Pool } = require('pg');
const pool = new Pool({
  user: 'your_db_user',
  host: 'localhost',
  database: 'ipms',
  password: 'your_db_password',
  port: 5432,
});
module.exports = pool;
```

---

## 2. Authentication
### 2.1 Login
- **Route:** `POST /api/login`
- **File:** `server/routes/users.ts`
- **Request Body:** `{ userId: string, password: string }`
- **Response:** `{ user: { id, name, role, ... }, error? }`
- **Logic:** Validates user credentials against DB, returns user object on success.

---

## 3. Dashboard Data
### 3.1 User Dashboard
- **Route:** `GET /api/ideas/dashboard/:user_id`
- **File:** `server/routes/ideas.ts`
- **Response:** `{ dashboardData: {...} }`
- **Logic:** Fetches dashboard data for a user using SQL functions.

### 3.2 Team Leader Dashboard
- **Route:** `GET /api/ideas/team-dashboard/:user_id`
- **File:** `server/routes/ideas.ts`
- **Response:** `{ teamDashboardData: {...} }`
- **Logic:** Calls `get_team_dashboard_data(user_id TEXT)` SQL function.

---

## 4. Idea Management
### 4.1 Create Idea
- **Route:** `POST /api/ideas`
- **File:** `server/routes/ideas.ts`
- **Request Body:** `{ title, description, ... }`
- **Response:** `{ idea: {...}, error? }`

### 4.2 Edit Idea
- **Route:** `PUT /api/ideas/:idea_id`
- **File:** `server/routes/ideas.ts`
- **Request Body:** `{ title?, description?, ... }`
- **Response:** `{ idea: {...}, error? }`

### 4.3 Get Idea Details
- **Route:** `GET /api/ideas/:idea_id`
- **File:** `server/routes/ideas.ts`
- **Response:** `{ idea: {...} }`

---

## 5. Approval Workflow
### 5.1 Get Approval History
- **Route:** `GET /api/approval-history/:idea_id`
- **File:** `server/routes/approval-history.ts`
- **Response:** `{ history: [...] }`

### 5.2 Approve/Reject Idea
- **Route:** `POST /api/ideas/:idea_id/approve`
- **File:** `server/routes/ideas.ts`
- **Request Body:** `{ approved: boolean, comments? }`
- **Response:** `{ success: true, error? }`

---

## 6. Comments
### 6.1 Add Comment
- **Route:** `POST /api/comments`
- **File:** `server/routes/comments.ts`
- **Request Body:** `{ idea_id, user_id, comment }`
- **Response:** `{ comment: {...}, error? }`

### 6.2 Get Comments
- **Route:** `GET /api/comments/:idea_id`
- **File:** `server/routes/comments.ts`
- **Response:** `{ comments: [...] }`

---

## 7. OTP Verification
### 7.1 Send OTP
- **Route:** `POST /api/otp/send`
- **File:** `server/routes/users.ts`
- **Request Body:** `{ userId }`
- **Response:** `{ success: true, error? }`

### 7.2 Verify OTP
- **Route:** `POST /api/otp/verify`
- **File:** `server/routes/users.ts`
- **Request Body:** `{ userId, otp }`
- **Response:** `{ verified: true, error? }`

---

## 8. User Management
### 8.1 Get User Details
- **Route:** `GET /api/users/:user_id`
- **File:** `server/routes/users.ts`
- **Response:** `{ user: {...} }`

### 8.2 List Users
- **Route:** `GET /api/users`
- **File:** `server/routes/users.ts`
- **Response:** `{ users: [...] }`

---

## 9. Database Functions & Schema
- **File:** `server/db-schema.sql`
- **Functions:**
  - `get_team_dashboard_data(user_id TEXT)`
  - Other functions for idea, approval, comment management
- **Tables:**
  - `users`, `ideas`, `comments`, `approval_history`, `otp`, etc.

---

## 10. Demo Users
- **File:** `server/demo-users.sql`
- **Purpose:** Pre-populates DB with demo users for testing.
- **Default Password:** `demo123`

---

## 11. Error Handling
- All API routes return JSON with `error` field on failure.
- 404s and server errors return `{ error: "..." }`.

---

## 12. Frontend Integration
- **Login:** Uses `/api/login` via `AuthContext.tsx`.
- **Dashboard:** Fetches data from `/api/ideas/dashboard/:user_id` and `/api/ideas/team-dashboard/:user_id`.
- **Idea Management:** Uses corresponding API routes for CRUD operations.
- **Approval & Comments:** Integrated via respective endpoints.

---

## 13. Miscellaneous
- **Static Files:** Served from `public/`.
- **Client:** React app in `client/`.
- **Server:** Node.js/Express in `server/`.

---

## 14. Setup & Build
- **Build Command:** `pnpm run build`
- **Start Command:** `pnpm run start`
- **TypeScript Build:** `tsc -p server/tsconfig.json`

---

## 15. Additional Notes
- All endpoints require authentication except login and OTP routes.
- Role-based access enforced in backend routes.
- SQL functions must be present in DB for dashboard and workflow features.

---

## 16. File Index
- `server/db.ts`: DB connection
- `server/routes/`: API route handlers
- `server/db-schema.sql`: DB schema & functions
- `server/demo-users.sql`: Demo users
- `client/contexts/AuthContext.tsx`: Auth logic
- `client/pages/`: Frontend pages

---

## 17. Contact & Support
For further details, refer to `README.md` or contact the project maintainer.
