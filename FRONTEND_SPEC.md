# IPMS Frontend Specification & UI Documentation

## Overview
This document describes all frontend pages, UI components, contexts, hooks, and their integration with backend APIs in the IPMS project. It covers the React app structure, navigation, major features, and user flows as of September 2025.

---

## 1. App Structure
- **Main Entry:** `client/main.tsx`, `client/App.tsx`
- **Routing:** Managed via React Router in `App.tsx`.
- **Global Styles:** `client/global.css`

---

## 2. Contexts
### 2.1 AuthContext
- **File:** `client/contexts/AuthContext.tsx`
- **Purpose:** Manages authentication state, user info, login/logout, session persistence.
- **Usage:** Used in login, protected routes, dashboard, etc.

### 2.2 DataContext
- **File:** `client/contexts/DataContext.tsx`
- **Purpose:** Provides global data (ideas, users, etc.) to components.

---

## 3. Hooks
- **use-mobile.tsx:** Detects mobile device for responsive UI.
- **use-toast.ts:** Displays toast notifications for actions/errors.

---

## 4. Pages
### 4.1 Login
- **File:** `client/pages/Login.tsx`
- **Features:** User login form, OTP option, error display.
- **API:** `POST /api/login`, `POST /api/otp/send`, `POST /api/otp/verify`

### 4.2 Dashboard
- **File:** `client/pages/Dashboard.tsx`
- **Features:** Shows user dashboard data, recent ideas, stats.
- **API:** `GET /api/ideas/dashboard/:user_id`

### 4.3 Team Leader Dashboard
- **File:** `client/pages/TLDashboard.tsx`
- **Features:** Team dashboard for TLs, aggregated team data.
- **API:** `GET /api/ideas/team-dashboard/:user_id`

### 4.4 Admin Dashboard
- **File:** `client/pages/AdminDashboard.tsx`
- **Features:** System admin controls, user management, stats.
- **API:** `GET /api/users`, `GET /api/ideas`

### 4.5 Create/Edit Idea
- **Files:** `client/pages/CreateIdea.tsx`, `client/pages/EditIdea.tsx`
- **Features:** Idea creation/editing forms, validation, file upload.
- **API:** `POST /api/ideas`, `PUT /api/ideas/:idea_id`

### 4.6 Idea Details
- **File:** `client/pages/IdeaDetails.tsx`
- **Features:** Shows full idea info, comments, approval history.
- **API:** `GET /api/ideas/:idea_id`, `GET /api/comments/:idea_id`, `GET /api/approval-history/:idea_id`

### 4.7 Approvals Pending
- **File:** `client/pages/ApprovalsPending.tsx`
- **Features:** List of ideas pending approval for current user.
- **API:** `GET /api/ideas/pending/:user_id`

### 4.8 My Ideas / Team Ideas
- **Files:** `client/pages/MyIdeas.tsx`, `client/pages/TeamIdeas.tsx`
- **Features:** Lists of ideas created by user or team.
- **API:** `GET /api/ideas/user/:user_id`, `GET /api/ideas/team/:user_id`

### 4.9 Profile
- **File:** `client/pages/Profile.tsx`
- **Features:** User profile info, password change, etc.
- **API:** `GET /api/users/:user_id`, `PUT /api/users/:user_id`

### 4.10 NotFound
- **File:** `client/pages/NotFound.tsx`
- **Features:** 404 page for invalid routes.

### 4.11 Other Pages
- **ApproachNotes.tsx, JiraTracking.tsx, SystemAdminDashboard.tsx, Index.tsx:** Specialized features, navigation, or admin tools.

---

## 5. UI Components
### 5.1 Common Components
- **Location:** `client/components/`
- **Examples:**
  - `ActivityTable.tsx`: Table of activities/ideas.
  - `ApprovalDialog.tsx`: Modal for approval actions.
  - `DocumentUpload.tsx`: File upload UI.
  - `ErrorBoundary.tsx`: Error handling wrapper.
  - `HelpChatbot.tsx`: Chatbot/help widget.
  - `Layout.tsx`: Main layout, navigation bar.
  - `LoadingSpinner.tsx`: Loading indicator.
  - `OTPStatus.tsx`, `OTPVerification.tsx`: OTP UI.
  - `RoleSwitcher.tsx`: Switch user roles.
  - `WorkflowHistory.tsx`: Shows workflow/approval history.

### 5.2 UI Library Components
- **Location:** `client/components/ui/`
- **Examples:**
  - `button.tsx`, `input.tsx`, `form.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, `calendar.tsx`, `avatar.tsx`, `badge.tsx`, `card.tsx`, `chart.tsx`, `checkbox.tsx`, `pagination.tsx`, etc.
- **Purpose:** Reusable UI primitives for forms, dialogs, navigation, etc.

---

## 6. Services
- **Location:** `client/services/`
- **Purpose:** API calls for ideas, comments, approvals, OTP, email, etc.
- **Examples:**
  - `ideaService.ts`: CRUD for ideas.
  - `commentService.ts`: Add/get comments.
  - `approvalHistoryService.ts`: Fetch approval history.
  - `otpService.ts`: OTP send/verify.
  - `emailService.ts`: Email notifications.
  - `dataService.ts`: General data fetches.

---

## 7. Utilities
- **Location:** `client/lib/`
- **Examples:**
  - `utils.ts`: Helper functions.
  - `validation.ts`: Form validation logic.

---

## 8. Styles
- **Global:** `client/global.css`
- **Tailwind:** Configured via `tailwind.config.ts`, used throughout UI components.
- **PostCSS:** Configured via `postcss.config.js`

---

## 9. Navigation & Routing
- **Main Routing:** Defined in `App.tsx`.
- **Protected Routes:** Require authentication via `AuthContext`.
- **Role-Based Routing:** TL/Admin/User dashboards shown based on user role.

---

## 10. Error Handling & Loading States
- **ErrorBoundary.tsx:** Catches and displays errors.
- **LoadingSpinner.tsx:** Shown during API calls/data fetches.
- **Toast Notifications:** Via `use-toast` hook.

---

## 11. Frontend-Backend Integration
- **API Calls:** All pages/services use fetch/axios to call backend endpoints as documented in `API_SPEC.md`.
- **Session:** User info stored in context/localStorage.
- **Data Flow:** Contexts/services provide data to pages/components.

---

## 12. File Index
- `client/pages/`: All main pages
- `client/components/`: Common components
- `client/components/ui/`: UI primitives
- `client/contexts/`: Context providers
- `client/services/`: API services
- `client/lib/`: Utilities
- `client/global.css`: Styles

---

## 13. User Flows
- **Login:** User enters credentials → AuthContext calls `/api/login` → On success, redirects to dashboard.
- **Dashboard:** Fetches user/team data → Displays stats, ideas, actions.
- **Idea Management:** Create/edit/view ideas → API calls → Updates dashboard.
- **Approval:** TL/Admin reviews ideas → Approves/rejects via dialog → Updates workflow history.
- **Comments:** Users add/view comments on ideas.
- **Profile:** View/edit user info.

---

## 14. Additional Notes
- All pages/components are responsive and use Tailwind for styling.
- Error/loading states are handled globally.
- Role-based UI ensures correct access and navigation.

---

## 15. Contact & Support
For further details, refer to `README.md` or contact the project maintainer.
