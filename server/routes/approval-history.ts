import express from "express";
import pool from "../db.ts";

const router = express.Router();

// GET /api/approval-history/:idea_id - Get approval history for an idea
router.get("/:idea_id", async (req, res) => {
	try {
		const { idea_id } = req.params;
		const result = await pool.query(`
			SELECT ah.*, u.name as created_by_name
			FROM ipms.approval_history ah
			JOIN ipms.users u ON ah.created_by = u.id
			WHERE ah.idea_id = $1 
			ORDER BY ah.created_at DESC
		`, [idea_id]);
		res.json(result.rows);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to fetch approval history" });
	}
});

// POST /api/approval-history - Add approval history entry
router.post("/", async (req, res) => {
	try {
		const { idea_id, action, comment, rework_reason, rework_details, created_by, approach_note_version } = req.body;
		
		if (!idea_id || !action || !created_by) {
			return res.status(400).json({ error: "idea_id, action, and created_by are required" });
		}

		const result = await pool.query(`
			INSERT INTO ipms.approval_history (idea_id, action, comment, rework_reason, rework_details, created_by, approach_note_version) 
			VALUES ($1, $2, $3, $4, $5, $6, $7) 
			RETURNING *
		`, [idea_id, action, comment, rework_reason, rework_details, created_by, approach_note_version || 1]);
		
		res.status(201).json(result.rows[0]);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to add approval history" });
	}
});

export default router;