-- IPMS Stored Procedures for Enterprise Workflow Management

-- Procedure to create a new idea with hierarchical workflow support
CREATE OR REPLACE FUNCTION ipms.create_idea(
    p_title VARCHAR(500),
    p_category VARCHAR(100),
    p_partner_name VARCHAR(255),
    p_roi TEXT,
    p_roi_of_idea TEXT,
    p_expected_date_of_delivery DATE,
    p_expected_end_date DATE,
    p_created_by VARCHAR(50),
    p_special_notes TEXT DEFAULT NULL,
    p_freeze_point TEXT DEFAULT NULL
) RETURNS TABLE(
    id INTEGER,
    interaction_id VARCHAR(100),
    created_at TIMESTAMP
) AS $$
DECLARE
    v_interaction_id VARCHAR(100);
    v_idea_id INTEGER;
    v_created_at TIMESTAMP;
    v_sam_tl_id VARCHAR(50);
BEGIN
    -- Validate user exists and is SAM
    IF NOT EXISTS (SELECT 1 FROM ipms.users WHERE id = p_created_by AND role = 'Sales Account Manager' AND is_active = TRUE) THEN
        RAISE EXCEPTION 'User % is not a valid Sales Account Manager', p_created_by;
    END IF;
    
    -- Get the SAM TL for this user
    SELECT team_lead_id INTO v_sam_tl_id 
    FROM ipms.users 
    WHERE id = p_created_by AND is_active = TRUE;
    
    IF v_sam_tl_id IS NULL THEN
        RAISE EXCEPTION 'No Team Lead found for user %', p_created_by;
    END IF;
    
    -- Generate unique interaction ID
    v_interaction_id := 'INT-' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYYMMDD') || '-' || LPAD(nextval('ipms.ideas_id_seq')::TEXT, 4, '0');
    
    -- Insert new idea with SAM TL assignment
    INSERT INTO ipms.ideas (
        title, category, partner_name, roi, roi_of_idea, special_notes, 
        freeze_point, expected_date_of_delivery, expected_end_date, 
        created_by, sam_tl_id, interaction_id, status, current_stage,
        created_by_user, updated_by_user
    ) VALUES (
        p_title, p_category, p_partner_name, p_roi, p_roi_of_idea, p_special_notes,
        p_freeze_point, p_expected_date_of_delivery, p_expected_end_date,
        p_created_by, v_sam_tl_id, v_interaction_id, 'Ideas in Conceptualization', 'Idea Creation',
        p_created_by, p_created_by
    ) RETURNING id, interaction_id, created_at INTO v_idea_id, v_interaction_id, v_created_at;
    
    -- Insert initial stage history
    INSERT INTO ipms.stage_history (idea_id, stage_name, start_date, iteration_count, created_by, updated_by)
    VALUES (v_idea_id, 'Idea Creation', CURRENT_TIMESTAMP, 1, p_created_by, p_created_by);
    
    -- Insert status history
    INSERT INTO ipms.idea_status_history (idea_id, status, changed_by, notes, created_by, updated_by)
    VALUES (v_idea_id, 'Ideas in Conceptualization', p_created_by, 'Idea created and submitted', p_created_by, p_created_by);
    
    -- Create notification for SAM TL
    INSERT INTO ipms.notifications (user_id, title, message, type, interaction_id, action_url)
    VALUES (v_sam_tl_id, 'New Idea Submitted', 'A new idea "' || p_title || '" has been submitted for your approval.', 'idea_submitted', v_interaction_id, '/ideas/' || v_idea_id);
    
    RETURN QUERY SELECT v_idea_id, v_interaction_id, v_created_at;
END;
$$ LANGUAGE plpgsql;

-- Procedure for SAM TL to approve/reject ideas
CREATE OR REPLACE FUNCTION ipms.sam_tl_approve_idea(
    p_idea_id INTEGER,
    p_action VARCHAR(20), -- 'approve' or 'reject'
    p_processed_by VARCHAR(50),
    p_comment TEXT DEFAULT NULL
) RETURNS TABLE(
    id INTEGER,
    interaction_id VARCHAR(100),
    status VARCHAR(50),
    current_stage VARCHAR(50)
) AS $$
DECLARE
    v_idea_id INTEGER;
    v_interaction_id VARCHAR(100);
    v_status VARCHAR(50);
    v_current_stage VARCHAR(50);
    v_pmo_tl_id VARCHAR(50);
BEGIN
    -- Validate user is SAM TL
    IF NOT EXISTS (SELECT 1 FROM ipms.users WHERE id = p_processed_by AND role = 'SAM Team Lead' AND is_active = TRUE) THEN
        RAISE EXCEPTION 'User % is not a valid SAM Team Lead', p_processed_by;
    END IF;
    
    -- Get idea details
    SELECT i.id, i.interaction_id, i.status, i.current_stage, i.assigned_to_pmo_tl
    INTO v_idea_id, v_interaction_id, v_status, v_current_stage, v_pmo_tl_id
    FROM ipms.ideas i
    WHERE i.id = p_idea_id AND i.sam_tl_id = p_processed_by;
    
    IF v_idea_id IS NULL THEN
        RAISE EXCEPTION 'Idea % not found or not assigned to user %', p_idea_id, p_processed_by;
    END IF;
    
    IF v_status != 'Ideas in Conceptualization' THEN
        RAISE EXCEPTION 'Idea % is not in the correct status for TL approval', p_idea_id;
    END IF;
    
    IF p_action = 'approve' THEN
        -- Update idea status and stage
        UPDATE ipms.ideas 
        SET status = 'Pending SAM TL Approval',
            current_stage = 'SAM TL Review',
            sam_tl_approved_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP,
            updated_by_user = p_processed_by
        WHERE id = p_idea_id;
        
        -- Insert status history
        INSERT INTO ipms.idea_status_history (idea_id, status, changed_by, notes, created_by, updated_by)
        VALUES (p_idea_id, 'Pending SAM TL Approval', p_processed_by, 'Approved by SAM TL: ' || COALESCE(p_comment, 'No comment'), p_processed_by, p_processed_by);
        
        -- Insert stage history
        INSERT INTO ipms.stage_history (idea_id, stage_name, start_date, iteration_count, created_by, updated_by)
        VALUES (p_idea_id, 'SAM TL Review', CURRENT_TIMESTAMP, 1, p_processed_by, p_processed_by);
        
        -- Close previous stage
        UPDATE ipms.stage_history 
        SET end_date = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP, updated_by = p_processed_by
        WHERE idea_id = p_idea_id AND stage_name = 'Idea Creation' AND end_date IS NULL;
        
        -- Get PMO TL for assignment
        SELECT id INTO v_pmo_tl_id FROM ipms.users WHERE role = 'Business PMO Team Lead' AND is_active = TRUE LIMIT 1;
        
        -- Assign to PMO TL
        UPDATE ipms.ideas 
        SET assigned_to_pmo_tl = v_pmo_tl_id,
            pmo_tl_assigned_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP,
            updated_by_user = p_processed_by
        WHERE id = p_idea_id;
        
        -- Create notification for PMO TL
        INSERT INTO ipms.notifications (user_id, title, message, type, interaction_id, action_url)
        VALUES (v_pmo_tl_id, 'Idea Approved by SAM TL', 'An idea has been approved by SAM TL and is ready for PMO assignment.', 'tl_approval_required', v_interaction_id, '/ideas/' || p_idea_id);
        
    ELSIF p_action = 'reject' THEN
        -- Update idea status to rework
        UPDATE ipms.ideas 
        SET status = 'Rework Required',
            current_stage = 'Idea Creation',
            updated_at = CURRENT_TIMESTAMP,
            updated_by_user = p_processed_by
        WHERE id = p_idea_id;
        
        -- Insert status history
        INSERT INTO ipms.idea_status_history (idea_id, status, changed_by, notes, created_by, updated_by)
        VALUES (p_idea_id, 'Rework Required', p_processed_by, 'Rejected by SAM TL: ' || COALESCE(p_comment, 'No comment'), p_processed_by, p_processed_by);
        
        -- Create notification for original creator
        INSERT INTO ipms.notifications (user_id, title, message, type, interaction_id, action_url)
        SELECT created_by, 'Idea Rejected by SAM TL', 'Your idea has been rejected by SAM TL and requires rework.', 'status_update', v_interaction_id, '/ideas/' || p_idea_id
        FROM ipms.ideas WHERE id = p_idea_id;
    ELSE
        RAISE EXCEPTION 'Invalid action. Must be approve or reject';
    END IF;
    
    -- Return updated idea details
    SELECT i.id, i.interaction_id, i.status, i.current_stage
    INTO v_idea_id, v_interaction_id, v_status, v_current_stage
    FROM ipms.ideas i WHERE i.id = p_idea_id;
    
    RETURN QUERY SELECT v_idea_id, v_interaction_id, v_status, v_current_stage;
END;
$$ LANGUAGE plpgsql;

-- Procedure to submit idea to PMO for approach note creation
CREATE OR REPLACE FUNCTION ipms.submit_to_pmo(
    p_idea_id INTEGER,
    p_submitted_by VARCHAR(50)
) RETURNS BOOLEAN AS $$
DECLARE
    v_idea_record RECORD;
    v_pmo_id VARCHAR(50);
BEGIN
    -- Get idea details
    SELECT * INTO v_idea_record FROM ipms.ideas WHERE id = p_idea_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Idea with ID % not found', p_idea_id;
    END IF;
    
    -- Validate user is the creator
    IF v_idea_record.created_by != p_submitted_by THEN
        RAISE EXCEPTION 'Only the idea creator can submit to PMO';
    END IF;
    
    -- Assign to available PMO (round-robin or first available)
    SELECT id INTO v_pmo_id 
    FROM ipms.users 
    WHERE role = 'Business PMO' AND is_active = TRUE 
    ORDER BY created_at 
    LIMIT 1;
    
    IF v_pmo_id IS NULL THEN
        RAISE EXCEPTION 'No active PMO users available';
    END IF;
    
    -- Update idea status and assignment
    UPDATE ipms.ideas 
    SET status = 'Approach Notes Awaited',
        current_stage = 'Review & Approach Note Creation',
        assigned_to_pmo = v_pmo_id,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_idea_id;
    
    -- End current stage and start new stage
    UPDATE ipms.stage_history 
    SET end_date = CURRENT_TIMESTAMP
    WHERE idea_id = p_idea_id AND stage_name = 'Idea Creation' AND end_date IS NULL;
    
    INSERT INTO ipms.stage_history (idea_id, stage_name, start_date, iteration_count)
    VALUES (p_idea_id, 'Review & Approach Note Creation', CURRENT_TIMESTAMP, 1);
    
    -- Insert status history
    INSERT INTO ipms.idea_status_history (idea_id, status, changed_by, notes, previous_status)
    VALUES (p_idea_id, 'Approach Notes Awaited', p_submitted_by, 'Idea submitted to PMO for approach note creation', 'Ideas in Conceptualization');
    
    -- Create notification for assigned PMO
    INSERT INTO ipms.notifications (user_id, title, message, type, interaction_id, action_url)
    VALUES (v_pmo_id, 'New Idea Assigned', 'You have been assigned to create approach note for idea: ' || v_idea_record.title, 'idea_submitted', v_idea_record.interaction_id, '/ideas/' || p_idea_id);
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Procedure to create approach note
CREATE OR REPLACE FUNCTION ipms.create_approach_note(
    p_idea_id INTEGER,
    p_approach_note TEXT,
    p_created_by VARCHAR(50)
) RETURNS BOOLEAN AS $$
DECLARE
    v_idea_record RECORD;
    v_new_version INTEGER;
BEGIN
    -- Get idea details
    SELECT * INTO v_idea_record FROM ipms.ideas WHERE id = p_idea_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Idea with ID % not found', p_idea_id;
    END IF;
    
    -- Validate user is assigned PMO
    IF v_idea_record.assigned_to_pmo != p_created_by THEN
        RAISE EXCEPTION 'Only the assigned PMO can create approach note';
    END IF;
    
    -- Get next version number
    v_new_version := COALESCE(v_idea_record.approach_note_version, 0) + 1;
    
    -- Update idea with approach note
    UPDATE ipms.ideas 
    SET approach_note = p_approach_note,
        approach_note_version = v_new_version,
        approach_note_created_at = CURRENT_TIMESTAMP,
        approach_note_created_by = p_created_by,
        status = 'Approval Pending',
        current_stage = 'Signoff',
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_idea_id;
    
    -- End current stage and start signoff stage
    UPDATE ipms.stage_history 
    SET end_date = CURRENT_TIMESTAMP
    WHERE idea_id = p_idea_id AND stage_name = 'Review & Approach Note Creation' AND end_date IS NULL;
    
    INSERT INTO ipms.stage_history (idea_id, stage_name, start_date, iteration_count)
    VALUES (p_idea_id, 'Signoff', CURRENT_TIMESTAMP, 1);
    
    -- Insert status history
    INSERT INTO ipms.idea_status_history (idea_id, status, changed_by, notes, previous_status)
    VALUES (p_idea_id, 'Approval Pending', p_created_by, 'Approach note created (version ' || v_new_version || ')', 'Approach Notes Awaited');
    
    -- Create notification for SAM
    INSERT INTO ipms.notifications (user_id, title, message, type, interaction_id, action_url)
    VALUES (v_idea_record.created_by, 'Approach Note Ready', 'Approach note is ready for your review: ' || v_idea_record.title, 'approach_note_prepared', v_idea_record.interaction_id, '/ideas/' || p_idea_id);
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Procedure to approve or request rework
CREATE OR REPLACE FUNCTION ipms.process_approval(
    p_idea_id INTEGER,
    p_action VARCHAR(20),
    p_comment TEXT DEFAULT NULL,
    p_rework_reason VARCHAR(50) DEFAULT NULL,
    p_rework_details TEXT DEFAULT NULL,
    p_processed_by VARCHAR(50)
) RETURNS BOOLEAN AS $$
DECLARE
    v_idea_record RECORD;
    v_new_status VARCHAR(50);
    v_new_stage VARCHAR(50);
BEGIN
    -- Get idea details
    SELECT * INTO v_idea_record FROM ipms.ideas WHERE id = p_idea_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Idea with ID % not found', p_idea_id;
    END IF;
    
    -- Validate user is the creator
    IF v_idea_record.created_by != p_processed_by THEN
        RAISE EXCEPTION 'Only the idea creator can process approval';
    END IF;
    
    -- Determine new status and stage based on action
    IF p_action = 'approved' THEN
        v_new_status := 'Conceptualization Completed';
        v_new_stage := 'JIRA CR Creation';
    ELSIF p_action = 'rework_requested' THEN
        v_new_status := 'Rework Required';
        v_new_stage := 'Review & Approach Note Creation';
    ELSE
        RAISE EXCEPTION 'Invalid action: %', p_action;
    END IF;
    
    -- Update idea
    UPDATE ipms.ideas 
    SET status = v_new_status,
        current_stage = v_new_stage,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_idea_id;
    
    -- End current stage and start new stage
    UPDATE ipms.stage_history 
    SET end_date = CURRENT_TIMESTAMP
    WHERE idea_id = p_idea_id AND stage_name = 'Signoff' AND end_date IS NULL;
    
    INSERT INTO ipms.stage_history (idea_id, stage_name, start_date, iteration_count)
    VALUES (p_idea_id, v_new_stage, CURRENT_TIMESTAMP, 
            CASE WHEN p_action = 'rework_requested' THEN 
                (SELECT COALESCE(MAX(iteration_count), 0) + 1 FROM ipms.stage_history WHERE idea_id = p_idea_id AND stage_name = v_new_stage)
            ELSE 1 END);
    
    -- Insert approval history
    INSERT INTO ipms.approval_history (idea_id, action, comment, rework_reason, rework_details, created_by, approach_note_version)
    VALUES (p_idea_id, p_action, p_comment, p_rework_reason, p_rework_details, p_processed_by, v_idea_record.approach_note_version);
    
    -- Insert status history
    INSERT INTO ipms.idea_status_history (idea_id, status, changed_by, notes, previous_status)
    VALUES (p_idea_id, v_new_status, p_processed_by, 
            CASE WHEN p_action = 'approved' THEN 'Idea approved, ready for JIRA CR creation'
                 ELSE 'Rework requested: ' || COALESCE(p_rework_reason, 'Not specified') END,
            'Approval Pending');
    
    -- Create notification for PMO
    INSERT INTO ipms.notifications (user_id, title, message, type, interaction_id, action_url)
    VALUES (v_idea_record.assigned_to_pmo, 
            CASE WHEN p_action = 'approved' THEN 'Idea Approved' ELSE 'Rework Required' END,
            CASE WHEN p_action = 'approved' THEN 'Idea "' || v_idea_record.title || '" has been approved'
                 ELSE 'Rework required for idea "' || v_idea_record.title || '"' END,
            CASE WHEN p_action = 'approved' THEN 'jira_cr_creation' ELSE 'status_update' END,
            v_idea_record.interaction_id, '/ideas/' || p_idea_id);
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Procedure to create JIRA CR
CREATE OR REPLACE FUNCTION ipms.create_jira_cr(
    p_idea_id INTEGER,
    p_jira_ticket_id VARCHAR(100),
    p_jira_assignee VARCHAR(100),
    p_created_by VARCHAR(50)
) RETURNS BOOLEAN AS $$
DECLARE
    v_idea_record RECORD;
BEGIN
    -- Get idea details
    SELECT * INTO v_idea_record FROM ipms.ideas WHERE id = p_idea_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Idea with ID % not found', p_idea_id;
    END IF;
    
    -- Validate user is assigned PMO
    IF v_idea_record.assigned_to_pmo != p_created_by THEN
        RAISE EXCEPTION 'Only the assigned PMO can create JIRA CR';
    END IF;
    
    -- Update idea with JIRA details
    UPDATE ipms.ideas 
    SET jira_ticket_id = p_jira_ticket_id,
        jira_assignee = p_jira_assignee,
        jira_create_date = CURRENT_TIMESTAMP,
        jira_status = 'BRD Walkthrough',
        current_stage = 'CR Tracking',
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_idea_id;
    
    -- End current stage and start CR tracking stage
    UPDATE ipms.stage_history 
    SET end_date = CURRENT_TIMESTAMP
    WHERE idea_id = p_idea_id AND stage_name = 'JIRA CR Creation' AND end_date IS NULL;
    
    INSERT INTO ipms.stage_history (idea_id, stage_name, start_date, iteration_count)
    VALUES (p_idea_id, 'CR Tracking', CURRENT_TIMESTAMP, 1);
    
    -- Insert status history
    INSERT INTO ipms.idea_status_history (idea_id, status, changed_by, notes, previous_status)
    VALUES (p_idea_id, 'Conceptualization Completed', p_created_by, 'JIRA CR created: ' || p_jira_ticket_id, 'Conceptualization Completed');
    
    -- Create notification for SAM
    INSERT INTO ipms.notifications (user_id, title, message, type, interaction_id, action_url)
    VALUES (v_idea_record.created_by, 'JIRA CR Created', 'JIRA CR has been created for idea: ' || v_idea_record.title || ' (Ticket: ' || p_jira_ticket_id || ')', 'jira_cr_creation', v_idea_record.interaction_id, '/jira-tracking');
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Procedure to get dashboard data for a user
CREATE OR REPLACE FUNCTION ipms.get_dashboard_data(p_user_id VARCHAR(50))
RETURNS TABLE(
    ideas_in_conceptualization JSON,
    approach_notes_awaited JSON,
    approval_pending JSON,
    conceptualization_completed JSON,
    recent_activity JSON
) AS $$
DECLARE
    v_user_role VARCHAR(50);
BEGIN
    -- Get user role
    SELECT role INTO v_user_role FROM ipms.users WHERE id = p_user_id;
    
    -- Return dashboard data based on user role
    RETURN QUERY
    SELECT 
        -- Ideas in Conceptualization
        (SELECT json_agg(row_to_json(t)) FROM (
            SELECT i.*, u.name as created_by_name
            FROM ipms.ideas i
            JOIN ipms.users u ON i.created_by = u.id
            WHERE i.status = 'Ideas in Conceptualization'
            AND (v_user_role = 'System Admin' OR i.created_by = p_user_id)
            ORDER BY i.created_at DESC
        ) t) as ideas_in_conceptualization,
        
        -- Approach Notes Awaited
        (SELECT json_agg(row_to_json(t)) FROM (
            SELECT i.*, u.name as created_by_name, pmo.name as assigned_pmo_name
            FROM ipms.ideas i
            JOIN ipms.users u ON i.created_by = u.id
            LEFT JOIN ipms.users pmo ON i.assigned_to_pmo = pmo.id
            WHERE i.status = 'Approach Notes Awaited'
            AND (v_user_role = 'System Admin' OR i.created_by = p_user_id OR i.assigned_to_pmo = p_user_id)
            ORDER BY i.created_at DESC
        ) t) as approach_notes_awaited,
        
        -- Approval Pending
        (SELECT json_agg(row_to_json(t)) FROM (
            SELECT i.*, u.name as created_by_name, pmo.name as assigned_pmo_name
            FROM ipms.ideas i
            JOIN ipms.users u ON i.created_by = u.id
            LEFT JOIN ipms.users pmo ON i.assigned_to_pmo = pmo.id
            WHERE i.status = 'Approval Pending'
            AND (v_user_role = 'System Admin' OR i.created_by = p_user_id OR i.assigned_to_pmo = p_user_id)
            ORDER BY i.created_at DESC
        ) t) as approval_pending,
        
        -- Conceptualization Completed
        (SELECT json_agg(row_to_json(t)) FROM (
            SELECT i.*, u.name as created_by_name, pmo.name as assigned_pmo_name
            FROM ipms.ideas i
            JOIN ipms.users u ON i.created_by = u.id
            LEFT JOIN ipms.users pmo ON i.assigned_to_pmo = pmo.id
            WHERE i.status = 'Conceptualization Completed'
            AND (v_user_role = 'System Admin' OR i.created_by = p_user_id OR i.assigned_to_pmo = p_user_id)
            ORDER BY i.created_at DESC
        ) t) as conceptualization_completed,
        
        -- Recent Activity
        (SELECT json_agg(row_to_json(t)) FROM (
            SELECT 
                ish.id,
                i.interaction_id,
                i.title,
                ish.status as action,
                ish.changed_at as timestamp,
                i.current_stage as stage,
                i.status,
                u.name as changed_by_name
            FROM ipms.idea_status_history ish
            JOIN ipms.ideas i ON ish.idea_id = i.id
            JOIN ipms.users u ON ish.changed_by = u.id
            WHERE (v_user_role = 'System Admin' OR i.created_by = p_user_id OR i.assigned_to_pmo = p_user_id)
            ORDER BY ish.changed_at DESC
            LIMIT 5
        ) t) as recent_activity;
END;
$$ LANGUAGE plpgsql;

-- Procedure for PMO TL to assign ideas to team members
CREATE OR REPLACE FUNCTION ipms.pmo_tl_assign_idea(
    p_idea_id INTEGER,
    p_assigned_to VARCHAR(50),
    p_assigned_by VARCHAR(50),
    p_notes TEXT DEFAULT NULL,
    p_priority VARCHAR(10) DEFAULT 'medium',
    p_due_date TIMESTAMP DEFAULT NULL
) RETURNS TABLE(
    id INTEGER,
    interaction_id VARCHAR(100),
    status VARCHAR(50),
    assigned_to VARCHAR(50)
) AS $$
DECLARE
    v_idea_id INTEGER;
    v_interaction_id VARCHAR(100);
    v_status VARCHAR(50);
    v_assigned_to VARCHAR(50);
BEGIN
    -- Validate user is PMO TL
    IF NOT EXISTS (SELECT 1 FROM ipms.users WHERE id = p_assigned_by AND role = 'Business PMO Team Lead' AND is_active = TRUE) THEN
        RAISE EXCEPTION 'User % is not a valid Business PMO Team Lead', p_assigned_by;
    END IF;
    
    -- Validate assigned user is PMO team member
    IF NOT EXISTS (SELECT 1 FROM ipms.users WHERE id = p_assigned_to AND role = 'Business PMO' AND team_lead_id = p_assigned_by AND is_active = TRUE) THEN
        RAISE EXCEPTION 'User % is not a valid PMO team member under %', p_assigned_to, p_assigned_by;
    END IF;
    
    -- Get idea details
    SELECT i.id, i.interaction_id, i.status
    INTO v_idea_id, v_interaction_id, v_status
    FROM ipms.ideas i
    WHERE i.id = p_idea_id AND i.assigned_to_pmo_tl = p_assigned_by;
    
    IF v_idea_id IS NULL THEN
        RAISE EXCEPTION 'Idea % not found or not assigned to PMO TL %', p_idea_id, p_assigned_by;
    END IF;
    
    IF v_status != 'Pending SAM TL Approval' THEN
        RAISE EXCEPTION 'Idea % is not in the correct status for PMO assignment', p_idea_id;
    END IF;
    
    -- Update idea with PMO assignment
    UPDATE ipms.ideas 
    SET assigned_to_pmo = p_assigned_to,
        assigned_by = p_assigned_by,
        pmo_assigned_at = CURRENT_TIMESTAMP,
        status = 'Approach Notes Awaited',
        current_stage = 'Review & Approach Note Creation',
        updated_at = CURRENT_TIMESTAMP,
        updated_by_user = p_assigned_by
    WHERE id = p_idea_id;
    
    -- Insert status history
    INSERT INTO ipms.idea_status_history (idea_id, status, changed_by, notes, created_by, updated_by)
    VALUES (p_idea_id, 'Approach Notes Awaited', p_assigned_by, 'Assigned to PMO team member: ' || p_assigned_to, p_assigned_by, p_assigned_by);
    
    -- Insert stage history
    INSERT INTO ipms.stage_history (idea_id, stage_name, start_date, iteration_count, created_by, updated_by)
    VALUES (p_idea_id, 'Review & Approach Note Creation', CURRENT_TIMESTAMP, 1, p_assigned_by, p_assigned_by);
    
    -- Create team assignment record
    INSERT INTO ipms.team_assignments (idea_id, assigned_to, assigned_by, assignment_type, status, notes, priority, due_date, created_by, updated_by)
    VALUES (p_idea_id, p_assigned_to, p_assigned_by, 'approach_note', 'assigned', p_notes, p_priority, p_due_date, p_assigned_by, p_assigned_by);
    
    -- Create notification for assigned PMO team member
    INSERT INTO ipms.notifications (user_id, title, message, type, interaction_id, action_url)
    VALUES (p_assigned_to, 'New Idea Assignment', 'You have been assigned a new idea for approach note creation.', 'team_assignment', v_interaction_id, '/ideas/' || p_idea_id);
    
    -- Return updated idea details
    SELECT i.id, i.interaction_id, i.status, i.assigned_to_pmo
    INTO v_idea_id, v_interaction_id, v_status, v_assigned_to
    FROM ipms.ideas i WHERE i.id = p_idea_id;
    
    RETURN QUERY SELECT v_idea_id, v_interaction_id, v_status, v_assigned_to;
END;
$$ LANGUAGE plpgsql;

-- Procedure to get team dashboard data for TLs
CREATE OR REPLACE FUNCTION ipms.get_team_dashboard_data(p_user_id VARCHAR(50))
RETURNS TABLE(
    team_members JSON,
    total_ideas INTEGER,
    ideas_by_status JSON,
    recent_assignments JSON
) AS $$
DECLARE
    v_user_role VARCHAR(50);
    v_team_lead_id VARCHAR(50);
BEGIN
    -- Get user role and team lead info
    SELECT role, team_lead_id INTO v_user_role, v_team_lead_id
    FROM ipms.users WHERE id = p_user_id AND is_active = TRUE;
    
    IF v_user_role NOT IN ('SAM Team Lead', 'Business PMO Team Lead') THEN
        RAISE EXCEPTION 'User % is not a Team Lead', p_user_id;
    END IF;
    
    -- If user is a team lead, get their team members
    IF v_team_lead_id IS NULL THEN
        v_team_lead_id := p_user_id;
    END IF;
    
    RETURN QUERY
    SELECT 
        -- Team members with their idea counts
        (SELECT json_agg(row_to_json(t)) FROM (
            SELECT 
                u.id,
                u.name,
                u.email,
                u.role,
                u.is_active,
                u.last_login_at,
                COUNT(i.id) as total_ideas,
                COUNT(CASE WHEN i.status = 'Ideas in Conceptualization' THEN 1 END) as conceptualization_count,
                COUNT(CASE WHEN i.status = 'Approach Notes Awaited' THEN 1 END) as approach_notes_count,
                COUNT(CASE WHEN i.status = 'Approval Pending' THEN 1 END) as approval_pending_count,
                COUNT(CASE WHEN i.status = 'Conceptualization Completed' THEN 1 END) as completed_count
            FROM ipms.users u
            LEFT JOIN ipms.ideas i ON u.id = i.created_by OR u.id = i.assigned_to_pmo
            WHERE u.team_lead_id = v_team_lead_id AND u.is_active = TRUE
            GROUP BY u.id, u.name, u.email, u.role, u.is_active, u.last_login_at
            ORDER BY u.name
        ) t) as team_members,
        
        -- Total ideas count
        (SELECT COUNT(*)::INTEGER FROM ipms.ideas i
         JOIN ipms.users u ON i.created_by = u.id OR i.assigned_to_pmo = u.id
         WHERE u.team_lead_id = v_team_lead_id) as total_ideas,
        
        -- Ideas by status
        (SELECT json_agg(row_to_json(t)) FROM (
            SELECT 
                i.status,
                COUNT(*) as count,
                ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentage
            FROM ipms.ideas i
            JOIN ipms.users u ON i.created_by = u.id OR i.assigned_to_pmo = u.id
            WHERE u.team_lead_id = v_team_lead_id
            GROUP BY i.status
            ORDER BY count DESC
        ) t) as ideas_by_status,
        
        -- Recent assignments
        (SELECT json_agg(row_to_json(t)) FROM (
            SELECT 
                ta.id,
                i.interaction_id,
                i.title,
                u1.name as assigned_to_name,
                u2.name as assigned_by_name,
                ta.status,
                ta.priority,
                ta.assigned_at,
                ta.due_date
            FROM ipms.team_assignments ta
            JOIN ipms.ideas i ON ta.idea_id = i.id
            JOIN ipms.users u1 ON ta.assigned_to = u1.id
            JOIN ipms.users u2 ON ta.assigned_by = u2.id
            WHERE u1.team_lead_id = v_team_lead_id OR u2.team_lead_id = v_team_lead_id
            ORDER BY ta.assigned_at DESC
            LIMIT 10
        ) t) as recent_assignments;
END;
$$ LANGUAGE plpgsql;