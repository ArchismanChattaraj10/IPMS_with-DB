import express from "express";
import pool from "../db.ts";

const router = express.Router();

// GET /api/stage-history/:idea_id - Get stage history for an idea
router.get("/:idea_id", async (req, res) => {
	try {
		const { idea_id } = req.params;
		const result = await pool.query(`
			SELECT * FROM ipms.stage_history
			WHERE idea_id = $1 
			ORDER BY created_at DESC
		`, [idea_id]);
		res.json(result.rows);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to fetch stage history" });
	}
});

// POST /api/stage-history - Add stage history entry
router.post("/", async (req, res) => {
	try {
		const { idea_id, stage_name, start_date, end_date, iteration_count } = req.body;
		
		if (!idea_id || !stage_name || !start_date) {
			return res.status(400).json({ error: "idea_id, stage_name, and start_date are required" });
		}

		const result = await pool.query(`
			INSERT INTO ipms.stage_history (idea_id, stage_name, start_date, end_date, iteration_count) 
			VALUES ($1, $2, $3, $4, $5) 
			RETURNING *
		`, [idea_id, stage_name, start_date, end_date, iteration_count || 1]);
		
		res.status(201).json(result.rows[0]);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to add stage history" });
	}
});

// PUT /api/stage-history/:id - Update stage history entry
router.put("/:id", async (req, res) => {
	try {
		const { id } = req.params;
		const { end_date } = req.body;
		
		const result = await pool.query(`
			UPDATE ipms.stage_history 
			SET end_date = $1
			WHERE id = $2 
			RETURNING *
		`, [end_date, id]);

		if (result.rows.length === 0) {
			return res.status(404).json({ error: 'Stage history entry not found' });
		}

		res.json(result.rows[0]);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to update stage history" });
	}
});

export default router;