import express from "express";
import pool from "../db.ts";

const router = express.Router();

// GET /api/ideas - Fetch ideas with proper filtering based on user role
router.get("/", async (req, res) => {
	try {
		const { created_by, user_id, user_role } = req.query;
		
		let query = `
			SELECT i.*, 
				u.name as created_by_name,
				pmo.name as assigned_pmo_name
			FROM ipms.ideas i
			JOIN ipms.users u ON i.created_by = u.id
			LEFT JOIN ipms.users pmo ON i.assigned_to_pmo = pmo.id
			WHERE 1=1
		`;
		const params: any[] = [];
		let paramCount = 0;

		// Filter by user if specified
		if (created_by) {
			paramCount++;
			query += ` AND i.created_by = $${paramCount}`;
			params.push(created_by);
		}

		// Role-based filtering with hierarchical support
		if (user_role === 'Sales Account Manager' && user_id) {
			paramCount++;
			query += ` AND i.created_by = $${paramCount}`;
			params.push(user_id);
		} else if (user_role === 'SAM Team Lead' && user_id) {
			paramCount++;
			query += ` AND i.sam_tl_id = $${paramCount}`;
			params.push(user_id);
		} else if (user_role === 'Business PMO' && user_id) {
			paramCount++;
			query += ` AND (i.assigned_to_pmo = $${paramCount} OR i.created_by = $${paramCount})`;
			params.push(user_id);
		} else if (user_role === 'Business PMO Team Lead' && user_id) {
			paramCount++;
			query += ` AND i.assigned_to_pmo_tl = $${paramCount}`;
			params.push(user_id);
		}
		// System Admin can see all ideas

		query += ` ORDER BY i.created_at DESC`;

		const result = await pool.query(query, params);
		res.json(result.rows);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to fetch ideas" });
	}
});

// GET /api/ideas/:id - Get single idea with full details
router.get("/:id", async (req, res) => {
	try {
		const { id } = req.params;
		
		const ideaResult = await pool.query(`
			SELECT i.*, 
				u.name as created_by_name,
				pmo.name as assigned_pmo_name
			FROM ipms.ideas i
			JOIN ipms.users u ON i.created_by = u.id
			LEFT JOIN ipms.users pmo ON i.assigned_to_pmo = pmo.id
			WHERE i.id = $1
		`, [id]);

		if (ideaResult.rows.length === 0) {
			return res.status(404).json({ error: 'Idea not found' });
		}

		// Get comments
		const commentsResult = await pool.query(`
			SELECT c.*, u.name as created_by_name
			FROM ipms.comments c
			JOIN ipms.users u ON c.created_by = u.id
			WHERE c.idea_id = $1
			ORDER BY c.created_at DESC
		`, [id]);

		// Get stage history
		const stageHistoryResult = await pool.query(`
			SELECT * FROM ipms.stage_history
			WHERE idea_id = $1
			ORDER BY created_at DESC
		`, [id]);

		// Get approval history
		const approvalHistoryResult = await pool.query(`
			SELECT ah.*, u.name as created_by_name
			FROM ipms.approval_history ah
			JOIN ipms.users u ON ah.created_by = u.id
			WHERE ah.idea_id = $1
			ORDER BY ah.created_at DESC
		`, [id]);

		const idea = ideaResult.rows[0];
		idea.comments = commentsResult.rows;
		idea.stage_history = stageHistoryResult.rows;
		idea.approval_history = approvalHistoryResult.rows;

		res.json(idea);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to fetch idea details" });
	}
});

// POST /api/ideas - Create new idea using stored procedure
router.post("/", async (req, res) => {
	try {
	const {
		title,
			category,
			partner_name,
		roi,
		roi_of_idea,
		special_notes,
		freeze_point,
		expected_date_of_delivery,
		expected_end_date,
			created_by
	} = req.body;

		// Enhanced validation
		if (!title || title.trim().length < 5) {
			return res.status(400).json({ error: "Title is required and must be at least 5 characters" });
		}
		if (!category || !partner_name || !roi || !roi_of_idea || !created_by) {
			return res.status(400).json({ error: "Missing required fields: category, partner_name, roi, roi_of_idea, created_by" });
		}
		if (roi.trim().length < 20) {
			return res.status(400).json({ error: "ROI description must be at least 20 characters" });
		}
		if (roi_of_idea.trim().length < 20) {
			return res.status(400).json({ error: "ROI of idea must be at least 20 characters" });
		}

		// Validate user exists
		const userCheck = await pool.query(`
			SELECT id, role FROM ipms.users WHERE id = $1 AND is_active = TRUE
		`, [created_by]);

		if (userCheck.rows.length === 0) {
			return res.status(400).json({ error: "Invalid user ID" });
		}

		if (userCheck.rows[0].role !== 'Sales Account Manager') {
			return res.status(403).json({ error: "Only Sales Account Managers can create ideas" });
		}

		const result = await pool.query(`
			SELECT * FROM ipms.create_idea($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
		`, [
			title.trim(),
			category,
			partner_name.trim(),
			roi.trim(),
			roi_of_idea.trim(),
			special_notes?.trim() || null,
			freeze_point?.trim() || null,
			expected_date_of_delivery,
			expected_end_date,
			created_by
		]);

		// Get the created idea with full details
		const ideaResult = await pool.query(`
			SELECT i.*, 
				u.name as created_by_name,
				pmo.name as assigned_pmo_name
			FROM ipms.ideas i
			JOIN ipms.users u ON i.created_by = u.id
			LEFT JOIN ipms.users pmo ON i.assigned_to_pmo = pmo.id
			WHERE i.id = $1
		`, [result.rows[0].id]);

		res.status(201).json(ideaResult.rows[0]);
	} catch (error) {
		console.error('Create idea error:', error);
		if (error.code === '23505') { // Unique constraint violation
			res.status(409).json({ error: "Idea with this interaction ID already exists" });
		} else if (error.code === '23503') { // Foreign key constraint violation
			res.status(400).json({ error: "Invalid user or reference data" });
		} else {
			res.status(500).json({ error: "Failed to create idea", details: process.env.NODE_ENV === 'development' ? error.message : undefined });
		}
	}
});

// POST /api/ideas/:id/submit-to-pmo - Submit idea to PMO
router.post("/:id/submit-to-pmo", async (req, res) => {
	try {
		const { id } = req.params;
		const { submitted_by } = req.body;

		if (!submitted_by) {
			return res.status(400).json({ error: "submitted_by is required" });
		}

		// Validate idea exists and user has permission
		const ideaCheck = await pool.query(`
			SELECT i.*, u.role as user_role
			FROM ipms.ideas i
			JOIN ipms.users u ON i.created_by = u.id
			WHERE i.id = $1 AND i.created_by = $2
		`, [id, submitted_by]);

		if (ideaCheck.rows.length === 0) {
			return res.status(404).json({ error: "Idea not found or you don't have permission to submit it" });
		}

		const idea = ideaCheck.rows[0];
		if (idea.status !== 'Ideas in Conceptualization') {
			return res.status(400).json({ error: "Idea can only be submitted when status is 'Ideas in Conceptualization'" });
		}

		const result = await pool.query(`
			SELECT ipms.submit_to_pmo($1, $2) as success
		`, [id, submitted_by]);

		// Get updated idea details
		const updatedIdea = await pool.query(`
			SELECT i.*, 
				u.name as created_by_name,
				pmo.name as assigned_pmo_name
			FROM ipms.ideas i
			JOIN ipms.users u ON i.created_by = u.id
			LEFT JOIN ipms.users pmo ON i.assigned_to_pmo = pmo.id
			WHERE i.id = $1
		`, [id]);

		res.json({ 
			success: result.rows[0].success,
			idea: updatedIdea.rows[0]
		});
	} catch (error) {
		console.error('Submit to PMO error:', error);
		res.status(500).json({ error: "Failed to submit idea to PMO", details: process.env.NODE_ENV === 'development' ? error.message : undefined });
	}
});

// POST /api/ideas/:id/approach-note - Create approach note
router.post("/:id/approach-note", async (req, res) => {
	try {
		const { id } = req.params;
		const { approach_note, created_by } = req.body;

		if (!approach_note || !created_by) {
			return res.status(400).json({ error: "approach_note and created_by are required" });
		}

		if (approach_note.trim().length < 50) {
			return res.status(400).json({ error: "Approach note must be at least 50 characters" });
		}

		// Validate idea exists and user is assigned PMO
		const ideaCheck = await pool.query(`
			SELECT i.*, u.role as user_role
			FROM ipms.ideas i
			JOIN ipms.users u ON i.assigned_to_pmo = u.id
			WHERE i.id = $1 AND i.assigned_to_pmo = $2
		`, [id, created_by]);

		if (ideaCheck.rows.length === 0) {
			return res.status(404).json({ error: "Idea not found or you are not the assigned PMO" });
		}

		const idea = ideaCheck.rows[0];
		if (idea.status !== 'Approach Notes Awaited') {
			return res.status(400).json({ error: "Approach note can only be created when status is 'Approach Notes Awaited'" });
		}

		const result = await pool.query(`
			SELECT ipms.create_approach_note($1, $2, $3) as success
		`, [id, approach_note.trim(), created_by]);

		// Get updated idea details
		const updatedIdea = await pool.query(`
			SELECT i.*, 
				u.name as created_by_name,
				pmo.name as assigned_pmo_name
			FROM ipms.ideas i
			JOIN ipms.users u ON i.created_by = u.id
			LEFT JOIN ipms.users pmo ON i.assigned_to_pmo = pmo.id
			WHERE i.id = $1
		`, [id]);

		res.json({ 
			success: result.rows[0].success,
			idea: updatedIdea.rows[0]
		});
	} catch (error) {
		console.error('Create approach note error:', error);
		res.status(500).json({ error: "Failed to create approach note", details: process.env.NODE_ENV === 'development' ? error.message : undefined });
	}
});

// POST /api/ideas/:id/approval - Process approval (approve or request rework)
router.post("/:id/approval", async (req, res) => {
	try {
		const { id } = req.params;
		const { 
			action, 
			comment, 
			rework_reason, 
			rework_details, 
			processed_by 
		} = req.body;

		if (!action || !processed_by) {
			return res.status(400).json({ error: "action and processed_by are required" });
		}

		if (!['approved', 'rework_requested'].includes(action)) {
			return res.status(400).json({ error: "action must be 'approved' or 'rework_requested'" });
		}

		if (action === 'rework_requested') {
			if (!rework_reason) {
				return res.status(400).json({ error: "rework_reason is required for rework requests" });
			}
			if (!rework_details || rework_details.trim().length < 10) {
				return res.status(400).json({ error: "rework_details is required and must be at least 10 characters" });
			}
		}

		// Validate idea exists and user has permission
		const ideaCheck = await pool.query(`
			SELECT i.*, u.role as user_role
			FROM ipms.ideas i
			JOIN ipms.users u ON i.created_by = u.id
			WHERE i.id = $1 AND i.created_by = $2
		`, [id, processed_by]);

		if (ideaCheck.rows.length === 0) {
			return res.status(404).json({ error: "Idea not found or you don't have permission to process approval" });
		}

		const idea = ideaCheck.rows[0];
		if (idea.status !== 'Approval Pending') {
			return res.status(400).json({ error: "Approval can only be processed when status is 'Approval Pending'" });
		}

		const result = await pool.query(`
			SELECT ipms.process_approval($1, $2, $3, $4, $5, $6) as success
		`, [id, action, comment?.trim() || null, rework_reason, rework_details?.trim() || null, processed_by]);

		// Get updated idea details
		const updatedIdea = await pool.query(`
			SELECT i.*, 
				u.name as created_by_name,
				pmo.name as assigned_pmo_name
			FROM ipms.ideas i
			JOIN ipms.users u ON i.created_by = u.id
			LEFT JOIN ipms.users pmo ON i.assigned_to_pmo = pmo.id
			WHERE i.id = $1
		`, [id]);

		res.json({ 
			success: result.rows[0].success,
			idea: updatedIdea.rows[0]
		});
	} catch (error) {
		console.error('Process approval error:', error);
		res.status(500).json({ error: "Failed to process approval", details: process.env.NODE_ENV === 'development' ? error.message : undefined });
	}
});

// POST /api/ideas/:id/jira-cr - Create JIRA CR
router.post("/:id/jira-cr", async (req, res) => {
	try {
		const { id } = req.params;
		const { jira_ticket_id, jira_assignee, created_by } = req.body;

		if (!jira_ticket_id || !created_by) {
			return res.status(400).json({ error: "jira_ticket_id and created_by are required" });
		}

		// Validate JIRA ticket ID format
		if (!/^[A-Z]+-\d+$/.test(jira_ticket_id)) {
			return res.status(400).json({ error: "Invalid JIRA ticket ID format. Expected format: PROJECT-123" });
		}

		// Validate idea exists and user is assigned PMO
		const ideaCheck = await pool.query(`
			SELECT i.*, u.role as user_role
			FROM ipms.ideas i
			JOIN ipms.users u ON i.assigned_to_pmo = u.id
			WHERE i.id = $1 AND i.assigned_to_pmo = $2
		`, [id, created_by]);

		if (ideaCheck.rows.length === 0) {
			return res.status(404).json({ error: "Idea not found or you are not the assigned PMO" });
		}

		const idea = ideaCheck.rows[0];
		if (idea.status !== 'Conceptualization Completed') {
			return res.status(400).json({ error: "JIRA CR can only be created when status is 'Conceptualization Completed'" });
		}

		// Check if JIRA ticket already exists
		const existingJira = await pool.query(`
			SELECT id FROM ipms.ideas WHERE jira_ticket_id = $1 AND id != $2
		`, [jira_ticket_id, id]);

		if (existingJira.rows.length > 0) {
			return res.status(409).json({ error: "JIRA ticket ID already exists for another idea" });
		}

		const result = await pool.query(`
			SELECT ipms.create_jira_cr($1, $2, $3, $4) as success
		`, [id, jira_ticket_id, jira_assignee?.trim() || null, created_by]);

		// Get updated idea details
		const updatedIdea = await pool.query(`
			SELECT i.*, 
				u.name as created_by_name,
				pmo.name as assigned_pmo_name
			FROM ipms.ideas i
			JOIN ipms.users u ON i.created_by = u.id
			LEFT JOIN ipms.users pmo ON i.assigned_to_pmo = pmo.id
			WHERE i.id = $1
		`, [id]);

		res.json({ 
			success: result.rows[0].success,
			idea: updatedIdea.rows[0]
		});
	} catch (error) {
		console.error('Create JIRA CR error:', error);
		res.status(500).json({ error: "Failed to create JIRA CR", details: process.env.NODE_ENV === 'development' ? error.message : undefined });
	}
});

// PUT /api/ideas/:id - Update idea (basic fields only)
router.put("/:id", async (req, res) => {
	try {
		const { id } = req.params;
	const {
		title,
			category,
			partner_name,
		roi,
		roi_of_idea,
		special_notes,
		freeze_point,
		expected_date_of_delivery,
			expected_end_date
	} = req.body;

		const result = await pool.query(`
			UPDATE ipms.ideas SET
				title = COALESCE($1, title),
				category = COALESCE($2, category),
				partner_name = COALESCE($3, partner_name),
				roi = COALESCE($4, roi),
				roi_of_idea = COALESCE($5, roi_of_idea),
				special_notes = COALESCE($6, special_notes),
				freeze_point = COALESCE($7, freeze_point),
				expected_date_of_delivery = COALESCE($8, expected_date_of_delivery),
				expected_end_date = COALESCE($9, expected_end_date),
				updated_at = CURRENT_TIMESTAMP
			WHERE id = $10
			RETURNING *
		`, [
			title, category, partner_name, roi, roi_of_idea,
			special_notes, freeze_point, expected_date_of_delivery, expected_end_date, id
		]);

		if (result.rows.length === 0) {
			return res.status(404).json({ error: 'Idea not found' });
		}

		res.json(result.rows[0]);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to update idea" });
	}
});

// POST /api/ideas/:id/sam-tl-approve - SAM TL approve/reject idea
router.post("/:id/sam-tl-approve", async (req, res) => {
	try {
		const { id } = req.params;
		const { action, processed_by, comment } = req.body;

		if (!action || !processed_by) {
			return res.status(400).json({ error: 'Action and processed_by are required' });
		}

		if (!['approve', 'reject'].includes(action)) {
			return res.status(400).json({ error: 'Action must be approve or reject' });
		}

		const result = await pool.query(`
			SELECT * FROM ipms.sam_tl_approve_idea($1, $2, $3, $4)
		`, [id, action, processed_by, comment]);

		if (result.rows.length === 0) {
			return res.status(404).json({ error: 'Idea not found or not accessible' });
		}

		res.json(result.rows[0]);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to process SAM TL approval" });
	}
});

// POST /api/ideas/:id/pmo-tl-assign - PMO TL assign idea to team member
router.post("/:id/pmo-tl-assign", async (req, res) => {
	try {
		const { id } = req.params;
		const { assigned_to, assigned_by, notes, priority, due_date } = req.body;

		if (!assigned_to || !assigned_by) {
			return res.status(400).json({ error: 'assigned_to and assigned_by are required' });
		}

		const result = await pool.query(`
			SELECT * FROM ipms.pmo_tl_assign_idea($1, $2, $3, $4, $5, $6)
		`, [id, assigned_to, assigned_by, notes, priority, due_date]);

		if (result.rows.length === 0) {
			return res.status(404).json({ error: 'Idea not found or not accessible' });
		}

		res.json(result.rows[0]);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to assign idea to team member" });
	}
});

// GET /api/ideas/team-dashboard/:user_id - Get team dashboard data for TLs
router.get("/team-dashboard/:user_id", async (req, res) => {
	try {
		const { user_id } = req.params;

		const result = await pool.query(`
			SELECT * FROM ipms.get_team_dashboard_data($1)
		`, [user_id]);

		res.json(result.rows[0]);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to fetch team dashboard data" });
	}
});

// GET /api/ideas/dashboard/:user_id - Get dashboard data
router.get("/dashboard/:user_id", async (req, res) => {
	try {
		const { user_id } = req.params;

		const result = await pool.query(`
			SELECT * FROM ipms.get_dashboard_data($1)
		`, [user_id]);

		res.json(result.rows[0]);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to fetch dashboard data" });
	}
});

export default router;
