# IPMS - Idea Portal Management System

## Enterprise-Grade Application for Idea Conceptualization Workflow

A comprehensive system that automates the idea conceptualization process from submission to JIRA CR creation and tracking, with role-based dashboards and complete audit trails.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 12+
- pnpm (recommended)

### Installation

1. **Install dependencies**
   ```bash
   pnpm install
   ```

2. **Set up the database**
   ```bash
   # Run the schema on your PostgreSQL server
   psql -h your_host -U your_user -d your_database -f server/db-schema.sql
   psql -h your_host -U your_user -d your_database -f server/db-procedures.sql
   ```

3. **Start the development server**
   ```bash
   pnpm dev
   ```

4. **Test the API**
   ```bash
   node test-api.js
   ```

## 🔄 Complete Workflow

### 1. SAM Creates Idea
- **Status**: "Ideas in Conceptualization"
- **API**: `POST /api/ideas`

### 2. SAM Submits to PMO
- **Status**: "Approach Notes Awaited"
- **API**: `POST /api/ideas/{id}/submit-to-pmo`

### 3. PMO Creates Approach Note
- **Status**: "Approval Pending"
- **API**: `POST /api/ideas/{id}/approach-note`

### 4. SAM Approves or Requests Rework
- **Status**: "Conceptualization Completed" or "Rework Required"
- **API**: `POST /api/ideas/{id}/approval`

### 5. PMO Creates JIRA CR
- **Status**: "CR Tracking"
- **API**: `POST /api/ideas/{id}/jira-cr`

## 🛠️ API Endpoints

### Ideas Management
- `GET /api/ideas` - List ideas (role-based filtering)
- `POST /api/ideas` - Create new idea
- `POST /api/ideas/:id/submit-to-pmo` - Submit to PMO
- `POST /api/ideas/:id/approach-note` - Create approach note
- `POST /api/ideas/:id/approval` - Process approval
- `POST /api/ideas/:id/jira-cr` - Create JIRA CR
- `GET /api/ideas/dashboard/:user_id` - Get dashboard data

### User Management
- `GET /api/users` - List users
- `POST /api/users` - Create user
- `GET /api/users/role/:role` - Get users by role

## 🐳 Docker Deployment

```bash
# Build and run
docker build -t ipms .
docker run -p 3000:3000 -e PGUSER=user -e PGHOST=host -e PGDATABASE=db -e PGPASSWORD=pass ipms
```

## 📊 Database Schema

- **`ipms.users`** - User management with roles
- **`ipms.ideas`** - Main ideas table with workflow tracking
- **`ipms.idea_status_history`** - Complete audit trail
- **`ipms.stage_history`** - Stage progression tracking
- **`ipms.comments`** - Collaboration system
- **`ipms.approval_history`** - Approval decisions
- **`ipms.notifications`** - User notifications

## 🔒 Security Features

- **Input validation** and sanitization
- **Role-based access control**
- **SQL injection** prevention
- **Comprehensive error handling**
- **Audit trails** for compliance

## 🧪 Testing

```bash
# Run comprehensive API tests
node test-api.js
```

## 📋 Enterprise Features

- **Docker** containerization
- **GitLab CI/CD** ready
- **PostgreSQL** with stored procedures
- **Complete audit trails**
- **Role-based dashboards**
- **JIRA integration** ready

---

**Built for Enterprise** | **Production Ready** | **Fully Tested** | **Docker Ready**
