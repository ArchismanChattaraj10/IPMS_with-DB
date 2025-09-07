-- Demo Users for IPMS with Hierarchical Structure
-- This file creates demo users for testing the application

-- Insert Team Leads first (they don't have team_lead_id)
INSERT INTO ipms.users (id, name, email, user_id, password, role, department, is_active, created_at, updated_at) VALUES
-- SAM Team Lead
('user-sam-tl-1', 'Ram Kumar', 'ram.kumar@company.com', 'RAM001', 'demo123', 'SAM Team Lead', 'Sales', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

-- Business PMO Team Lead  
('user-pmo-tl-1', 'Ayushi Sharma', 'ayushi.sharma@company.com', 'AYU001', 'demo123', 'Business PMO Team Lead', 'PMO', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

-- System Admin
('user-admin-1', 'System Administrator', 'admin@company.com', 'ADM001', 'demo123', 'System Admin', 'IT', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Insert SAM Team Members (under Ram)
INSERT INTO ipms.users (id, name, email, user_id, password, role, department, team_lead_id, is_active, created_at, updated_at, created_by) VALUES
('user-sam-1', 'Archisman Chattaraji', 'archisman.chattaraji@company.com', 'ARC001', 'demo123', 'Sales Account Manager', 'Sales', 'user-sam-tl-1', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'user-admin-1'),
('user-sam-2', 'Priya Singh', 'priya.singh@company.com', 'PRI001', 'demo123', 'Sales Account Manager', 'Sales', 'user-sam-tl-1', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'user-admin-1'),
('user-sam-3', 'Rajesh Kumar', 'rajesh.kumar@company.com', 'RAJ001', 'demo123', 'Sales Account Manager', 'Sales', 'user-sam-tl-1', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'user-admin-1'),
('user-sam-4', 'Sneha Patel', 'sneha.patel@company.com', 'SNE001', 'demo123', 'Sales Account Manager', 'Sales', 'user-sam-tl-1', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'user-admin-1');

-- Insert Business PMO Team Members (under Ayushi)
INSERT INTO ipms.users (id, name, email, user_id, password, role, department, team_lead_id, is_active, created_at, updated_at, created_by) VALUES
('user-pmo-1', 'Mayur Desai', 'mayur.desai@company.com', 'MAY001', 'demo123', 'Business PMO', 'PMO', 'user-pmo-tl-1', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'user-admin-1'),
('user-pmo-2', 'Anita Verma', 'anita.verma@company.com', 'ANI001', 'demo123', 'Business PMO', 'PMO', 'user-pmo-tl-1', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'user-admin-1'),
('user-pmo-3', 'Vikram Joshi', 'vikram.joshi@company.com', 'VIK001', 'demo123', 'Business PMO', 'PMO', 'user-pmo-tl-1', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'user-admin-1'),
('user-pmo-4', 'Deepika Reddy', 'deepika.reddy@company.com', 'DEE001', 'demo123', 'Business PMO', 'PMO', 'user-pmo-tl-1', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'user-admin-1');

-- Update team_lead_id for team leads to reference themselves (for consistency)
UPDATE ipms.users SET team_lead_id = id WHERE role IN ('SAM Team Lead', 'Business PMO Team Lead');

-- Create some sample notifications for testing
INSERT INTO ipms.notifications (user_id, title, message, type, is_read, created_at) VALUES
('user-sam-tl-1', 'New Idea Submitted', 'A new idea has been submitted and requires your approval', 'idea_submitted', false, CURRENT_TIMESTAMP),
('user-pmo-tl-1', 'Idea Approved by SAM TL', 'An idea has been approved by SAM TL and is ready for PMO assignment', 'tl_approval_required', false, CURRENT_TIMESTAMP);
