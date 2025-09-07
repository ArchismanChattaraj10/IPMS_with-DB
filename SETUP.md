# IPMS Setup Instructions

## Enterprise Database Setup

1. **Run the database schema** on your PostgreSQL server:
   ```sql
   -- Execute the contents of server/db-schema.sql
   ```

2. **Run the stored procedures**:
   ```sql
   -- Execute the contents of server/db-procedures.sql
   ```

3. **Configure environment variables**:
   ```bash
   # Create .env file with your database credentials
   PGUSER=your_db_user
   PGHOST=your_db_host
   PGDATABASE=your_db_name
   PGPASSWORD=your_db_password
   PGPORT=5432
   NODE_ENV=production
   FRONTEND_URL=http://localhost:3000
   ```

## Application Workflow

### Complete SAM to PMO to SAM Flow:

1. **SAM Creates Idea**:
   - POST `/api/ideas` - Creates idea with status "Ideas in Conceptualization"
   - Automatically assigns to available PMO

2. **SAM Submits to PMO**:
   - POST `/api/ideas/:id/submit-to-pmo` - Changes status to "Approach Notes Awaited"
   - PMO gets notification

3. **PMO Creates Approach Note**:
   - POST `/api/ideas/:id/approach-note` - Changes status to "Approval Pending"
   - SAM gets notification

4. **SAM Approves or Requests Rework**:
   - POST `/api/ideas/:id/approval` with action "approved" or "rework_requested"
   - If approved: status becomes "Conceptualization Completed"
   - If rework: status becomes "Rework Required", goes back to PMO

5. **PMO Creates JIRA CR**:
   - POST `/api/ideas/:id/jira-cr` - Creates JIRA ticket
   - Status becomes "CR Tracking"

## API Endpoints

### Ideas
- `GET /api/ideas` - List ideas (role-based filtering)
- `GET /api/ideas/:id` - Get idea details
- `POST /api/ideas` - Create new idea
- `PUT /api/ideas/:id` - Update idea
- `POST /api/ideas/:id/submit-to-pmo` - Submit to PMO
- `POST /api/ideas/:id/approach-note` - Create approach note
- `POST /api/ideas/:id/approval` - Process approval
- `POST /api/ideas/:id/jira-cr` - Create JIRA CR
- `GET /api/ideas/dashboard/:user_id` - Get dashboard data

### Comments
- `GET /api/comments/:idea_id` - Get comments for idea
- `POST /api/comments` - Add comment
- `PUT /api/comments/:id` - Update comment
- `DELETE /api/comments/:id` - Delete comment

### History
- `GET /api/stage-history/:idea_id` - Get stage history
- `POST /api/stage-history` - Add stage history
- `GET /api/approval-history/:idea_id` - Get approval history
- `POST /api/approval-history` - Add approval history

## Database Schema

The application uses a clean, enterprise-ready schema with:
- Proper foreign key constraints
- Indexes for performance
- Audit trails for all changes
- Role-based access control
- Notification system

## Clean Application Structure

- Removed all demo/test files
- Clean API endpoints with proper validation
- Enterprise-grade error handling
- Proper CORS configuration
- Health check endpoints
- Comprehensive logging
