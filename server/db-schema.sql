-- IPMS Database Schema for Enterprise Use
CREATE SCHEMA IF NOT EXISTS ipms;

-- Users table for authentication and role management with hierarchical support
CREATE TABLE IF NOT EXISTS ipms.users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    user_id VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255),
    role VARCHAR(50) NOT NULL CHECK (role IN ('Sales Account Manager', 'Business PMO', 'System Admin', 'SAM Team Lead', 'Business PMO Team Lead')),
    department VARCHAR(100),
    team_lead_id VARCHAR(50) REFERENCES ipms.users(id), -- Self-referencing for team hierarchy
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP,
    created_by VARCHAR(50) REFERENCES ipms.users(id),
    updated_by VARCHAR(50) REFERENCES ipms.users(id)
);

-- Ideas table - main table for idea management
CREATE TABLE IF NOT EXISTS ipms.ideas (
    id SERIAL PRIMARY KEY,
    interaction_id VARCHAR(100) UNIQUE NOT NULL,
    title VARCHAR(500) NOT NULL,
    category VARCHAR(100) NOT NULL,
    partner_name VARCHAR(255) NOT NULL,
    roi TEXT NOT NULL,
    roi_of_idea TEXT NOT NULL,
    special_notes TEXT,
    freeze_point TEXT,
    expected_date_of_delivery DATE,
    expected_end_date DATE,
    
    status VARCHAR(50) DEFAULT 'Ideas in Conceptualization' CHECK (status IN (
        'Ideas in Conceptualization',
        'Pending SAM TL Approval',
        'Approach Notes Awaited', 
        'Approval Pending',
        'Conceptualization Completed',
        'Rework Required'
    )),
    current_stage VARCHAR(50) DEFAULT 'Idea Creation' CHECK (current_stage IN (
        'Idea Creation',
        'SAM TL Review',
        'Review & Approach Note Creation',
        'Signoff',
        'JIRA CR Creation',
        'CR Tracking'
    )),
    
    created_by VARCHAR(50) NOT NULL REFERENCES ipms.users(id),
    sam_tl_id VARCHAR(50) REFERENCES ipms.users(id), -- SAM Team Lead
    assigned_to_pmo_tl VARCHAR(50) REFERENCES ipms.users(id), -- Business PMO Team Lead
    assigned_to_pmo VARCHAR(50) REFERENCES ipms.users(id), -- Specific PMO team member
    assigned_by VARCHAR(50) REFERENCES ipms.users(id), -- Who assigned the idea
    
    -- Approach note details
    approach_note TEXT,
    approach_note_version INTEGER DEFAULT 1,
    approach_note_created_at TIMESTAMP,
    approach_note_created_by VARCHAR(50),
    
    -- JIRA integration
    jira_ticket_id VARCHAR(100),
    jira_status VARCHAR(50),
    jira_assignee VARCHAR(100),
    jira_create_date TIMESTAMP,
    
    -- Timestamps with time tracking
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by_user VARCHAR(50) REFERENCES ipms.users(id),
    updated_by_user VARCHAR(50) REFERENCES ipms.users(id),
    
    -- Time tracking for workflow stages
    sam_tl_approved_at TIMESTAMP,
    pmo_tl_assigned_at TIMESTAMP,
    pmo_assigned_at TIMESTAMP,
    approach_note_started_at TIMESTAMP,
    approach_note_completed_at TIMESTAMP,
    signoff_requested_at TIMESTAMP,
    signoff_completed_at TIMESTAMP,
    jira_cr_created_at TIMESTAMP,
    
    -- Foreign key constraints
    CONSTRAINT fk_ideas_created_by FOREIGN KEY (created_by) REFERENCES ipms.users(id),
    CONSTRAINT fk_ideas_sam_tl FOREIGN KEY (sam_tl_id) REFERENCES ipms.users(id),
    CONSTRAINT fk_ideas_pmo_tl FOREIGN KEY (assigned_to_pmo_tl) REFERENCES ipms.users(id),
    CONSTRAINT fk_ideas_assigned_pmo FOREIGN KEY (assigned_to_pmo) REFERENCES ipms.users(id),
    CONSTRAINT fk_ideas_assigned_by FOREIGN KEY (assigned_by) REFERENCES ipms.users(id)
);

-- Idea status history for audit trail with time tracking
CREATE TABLE IF NOT EXISTS ipms.idea_status_history (
    id SERIAL PRIMARY KEY,
    idea_id INTEGER NOT NULL REFERENCES ipms.ideas(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL,
    changed_by VARCHAR(50) NOT NULL REFERENCES ipms.users(id),
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    previous_status VARCHAR(50),
    time_spent_minutes INTEGER DEFAULT 0, -- Time spent in previous status
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Stage history for workflow tracking with proper date management and time tracking
CREATE TABLE IF NOT EXISTS ipms.stage_history (
    id SERIAL PRIMARY KEY,
    idea_id INTEGER NOT NULL REFERENCES ipms.ideas(id) ON DELETE CASCADE,
    stage_name VARCHAR(50) NOT NULL,
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP,
    iteration_count INTEGER DEFAULT 1,
    time_spent_minutes INTEGER DEFAULT 0, -- Time spent in this stage
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50) REFERENCES ipms.users(id),
    updated_by VARCHAR(50) REFERENCES ipms.users(id),
    
    -- Ensure only one active stage per idea
    UNIQUE(idea_id, stage_name, iteration_count)
);

CREATE TABLE IF NOT EXISTS ipms.comments (
    id SERIAL PRIMARY KEY,
    idea_id INTEGER NOT NULL REFERENCES ipms.ideas(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    created_by VARCHAR(50) NOT NULL REFERENCES ipms.users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    type VARCHAR(20) DEFAULT 'comment' CHECK (type IN ('comment', 'system_update', 'stage_change', 'tl_approval', 'assignment')),
    is_internal BOOLEAN DEFAULT FALSE,
    edited_at TIMESTAMP,
    edited_by VARCHAR(50) REFERENCES ipms.users(id)
);

-- Approval history for workflow decisions with time tracking
CREATE TABLE IF NOT EXISTS ipms.approval_history (
    id SERIAL PRIMARY KEY,
    idea_id INTEGER NOT NULL REFERENCES ipms.ideas(id) ON DELETE CASCADE,
    action VARCHAR(20) NOT NULL CHECK (action IN ('approved', 'rework_requested', 'tl_approved', 'tl_rejected')),
    comment TEXT,
    rework_reason VARCHAR(50) CHECK (rework_reason IN (
        'Missing Details',
        'Incorrect Data', 
        'Scope Clarification Needed',
        'Others'
    )),
    rework_details TEXT,
    created_by VARCHAR(50) NOT NULL REFERENCES ipms.users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    approach_note_version INTEGER DEFAULT 1,
    approval_level VARCHAR(20) DEFAULT 'user' CHECK (approval_level IN ('user', 'tl', 'pmo_tl')),
    time_to_approve_minutes INTEGER DEFAULT 0
);

-- Team assignments table for PMO team member assignments
CREATE TABLE IF NOT EXISTS ipms.team_assignments (
    id SERIAL PRIMARY KEY,
    idea_id INTEGER NOT NULL REFERENCES ipms.ideas(id) ON DELETE CASCADE,
    assigned_to VARCHAR(50) NOT NULL REFERENCES ipms.users(id),
    assigned_by VARCHAR(50) NOT NULL REFERENCES ipms.users(id),
    assignment_type VARCHAR(20) DEFAULT 'approach_note' CHECK (assignment_type IN ('approach_note', 'review', 'follow_up')),
    status VARCHAR(20) DEFAULT 'assigned' CHECK (status IN ('assigned', 'accepted', 'in_progress', 'completed', 'rejected')),
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    accepted_at TIMESTAMP,
    completed_at TIMESTAMP,
    notes TEXT,
    priority VARCHAR(10) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    due_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notifications table for user alerts with time tracking
CREATE TABLE IF NOT EXISTS ipms.notifications (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(50) NOT NULL REFERENCES ipms.users(id),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN (
        'idea_submitted',
        'approach_note_prepared',
        'signoff_request',
        'jira_cr_creation',
        'status_update',
        'team_assignment',
        'info'
    )),
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP,
    interaction_id VARCHAR(100),
    action_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_ideas_status ON ipms.ideas(status);
CREATE INDEX IF NOT EXISTS idx_ideas_created_by ON ipms.ideas(created_by);
CREATE INDEX IF NOT EXISTS idx_ideas_sam_tl ON ipms.ideas(sam_tl_id);
CREATE INDEX IF NOT EXISTS idx_ideas_pmo_tl ON ipms.ideas(assigned_to_pmo_tl);
CREATE INDEX IF NOT EXISTS idx_ideas_assigned_pmo ON ipms.ideas(assigned_to_pmo);
CREATE INDEX IF NOT EXISTS idx_ideas_interaction_id ON ipms.ideas(interaction_id);
CREATE INDEX IF NOT EXISTS idx_ideas_created_at ON ipms.ideas(created_at);

CREATE INDEX IF NOT EXISTS idx_users_team_lead ON ipms.users(team_lead_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON ipms.users(role);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON ipms.users(is_active);

CREATE INDEX IF NOT EXISTS idx_status_history_idea_id ON ipms.idea_status_history(idea_id);
CREATE INDEX IF NOT EXISTS idx_status_history_changed_at ON ipms.idea_status_history(changed_at);

CREATE INDEX IF NOT EXISTS idx_stage_history_idea_id ON ipms.stage_history(idea_id);
CREATE INDEX IF NOT EXISTS idx_stage_history_stage_name ON ipms.stage_history(stage_name);

CREATE INDEX IF NOT EXISTS idx_comments_idea_id ON ipms.comments(idea_id);
CREATE INDEX IF NOT EXISTS idx_comments_created_at ON ipms.comments(created_at);

CREATE INDEX IF NOT EXISTS idx_approval_history_idea_id ON ipms.approval_history(idea_id);
CREATE INDEX IF NOT EXISTS idx_approval_history_created_at ON ipms.approval_history(created_at);

CREATE INDEX IF NOT EXISTS idx_team_assignments_idea_id ON ipms.team_assignments(idea_id);
CREATE INDEX IF NOT EXISTS idx_team_assignments_assigned_to ON ipms.team_assignments(assigned_to);
CREATE INDEX IF NOT EXISTS idx_team_assignments_status ON ipms.team_assignments(status);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON ipms.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON ipms.notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON ipms.notifications(created_at);
