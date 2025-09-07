import express from "express";
import pool from "../db.ts";

const router = express.Router();

// GET /api/comments/:idea_id - Get comments for an idea
router.get("/:idea_id", async (req, res) => {
	try {
		const { idea_id } = req.params;
		const result = await pool.query(`
			SELECT c.*, u.name as created_by_name
			FROM ipms.comments c
			JOIN ipms.users u ON c.created_by = u.id
			WHERE c.idea_id = $1 
			ORDER BY c.created_at DESC
		`, [idea_id]);
		res.json(result.rows);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to fetch comments" });
	}
});

// POST /api/comments - Add a new comment
router.post("/", async (req, res) => {
	try {
		const { idea_id, text, created_by, type, is_internal } = req.body;
		
		if (!idea_id || !text || !created_by) {
			return res.status(400).json({ error: "idea_id, text, and created_by are required" });
		}

		const result = await pool.query(`
			INSERT INTO ipms.comments (idea_id, text, created_by, type, is_internal) 
			VALUES ($1, $2, $3, $4, $5) 
			RETURNING *
		`, [idea_id, text, created_by, type || 'comment', is_internal || false]);
		
		res.status(201).json(result.rows[0]);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to add comment" });
	}
});

// PUT /api/comments/:id - Update a comment
router.put("/:id", async (req, res) => {
	try {
		const { id } = req.params;
		const { text } = req.body;
		
		if (!text) {
			return res.status(400).json({ error: "text is required" });
		}

		const result = await pool.query(`
			UPDATE ipms.comments 
			SET text = $1, updated_at = CURRENT_TIMESTAMP
			WHERE id = $2 
			RETURNING *
		`, [text, id]);

		if (result.rows.length === 0) {
			return res.status(404).json({ error: 'Comment not found' });
		}

		res.json(result.rows[0]);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to update comment" });
	}
});

// DELETE /api/comments/:id - Delete a comment
router.delete("/:id", async (req, res) => {
	try {
		const { id } = req.params;
		
		const result = await pool.query(`
			DELETE FROM ipms.comments 
			WHERE id = $1 
			RETURNING id
		`, [id]);

		if (result.rows.length === 0) {
			return res.status(404).json({ error: 'Comment not found' });
		}

		res.json({ success: true });
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to delete comment" });
	}
});

export default router;