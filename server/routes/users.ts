import express from "express";
import pool from "../db.ts";

const router = express.Router();

// GET /api/users - Get all users (for admin)
router.get("/", async (req, res) => {
	try {
		const { role, is_active } = req.query;
		
		let query = `
			SELECT id, name, email, user_id, role, department, is_active, created_at
			FROM ipms.users
			WHERE 1=1
		`;
		const params: any[] = [];
		let paramCount = 0;

		if (role) {
			paramCount++;
			query += ` AND role = $${paramCount}`;
			params.push(role);
		}

		if (is_active !== undefined) {
			paramCount++;
			query += ` AND is_active = $${paramCount}`;
			params.push(is_active === 'true');
		}

		query += ` ORDER BY name ASC`;

		const result = await pool.query(query, params);
		res.json(result.rows);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to fetch users" });
	}
});

// GET /api/users/:id - Get single user
router.get("/:id", async (req, res) => {
	try {
		const { id } = req.params;
		
		const result = await pool.query(`
			SELECT id, name, email, user_id, role, department, is_active, created_at
			FROM ipms.users
			WHERE id = $1
		`, [id]);

		if (result.rows.length === 0) {
			return res.status(404).json({ error: 'User not found' });
		}

		res.json(result.rows[0]);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to fetch user" });
	}
});

// POST /api/users - Create new user (admin only)
router.post("/", async (req, res) => {
	try {
		const { name, email, user_id, role, department } = req.body;
		
		if (!name || !email || !user_id || !role) {
			return res.status(400).json({ error: "name, email, user_id, and role are required" });
		}

		// Validate role
		if (!['Sales Account Manager', 'Business PMO', 'System Admin'].includes(role)) {
			return res.status(400).json({ error: "Invalid role. Must be one of: Sales Account Manager, Business PMO, System Admin" });
		}

		// Validate email format
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!emailRegex.test(email)) {
			return res.status(400).json({ error: "Invalid email format" });
		}

		const result = await pool.query(`
			INSERT INTO ipms.users (name, email, user_id, role, department, is_active)
			VALUES ($1, $2, $3, $4, $5, $6)
			RETURNING id, name, email, user_id, role, department, is_active, created_at
		`, [name.trim(), email.trim().toLowerCase(), user_id.trim(), role, department?.trim() || null, true]);

		res.status(201).json(result.rows[0]);
	} catch (error) {
		console.error('Create user error:', error);
		if (error.code === '23505') { // Unique constraint violation
			res.status(409).json({ error: "User with this email or user_id already exists" });
		} else {
			res.status(500).json({ error: "Failed to create user", details: process.env.NODE_ENV === 'development' ? error.message : undefined });
		}
	}
});

// PUT /api/users/:id - Update user
router.put("/:id", async (req, res) => {
	try {
		const { id } = req.params;
		const { name, email, role, department, is_active } = req.body;
		
		// Validate role if provided
		if (role && !['Sales Account Manager', 'Business PMO', 'System Admin'].includes(role)) {
			return res.status(400).json({ error: "Invalid role. Must be one of: Sales Account Manager, Business PMO, System Admin" });
		}

		// Validate email format if provided
		if (email) {
			const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
			if (!emailRegex.test(email)) {
				return res.status(400).json({ error: "Invalid email format" });
			}
		}

		const result = await pool.query(`
			UPDATE ipms.users SET
				name = COALESCE($1, name),
				email = COALESCE($2, email),
				role = COALESCE($3, role),
				department = COALESCE($4, department),
				is_active = COALESCE($5, is_active),
				updated_at = CURRENT_TIMESTAMP
			WHERE id = $6
			RETURNING id, name, email, user_id, role, department, is_active, created_at
		`, [
			name?.trim() || null,
			email?.trim().toLowerCase() || null,
			role || null,
			department?.trim() || null,
			is_active !== undefined ? is_active : null,
			id
		]);

		if (result.rows.length === 0) {
			return res.status(404).json({ error: 'User not found' });
		}

		res.json(result.rows[0]);
	} catch (error) {
		console.error('Update user error:', error);
		if (error.code === '23505') { // Unique constraint violation
			res.status(409).json({ error: "User with this email already exists" });
		} else {
			res.status(500).json({ error: "Failed to update user", details: process.env.NODE_ENV === 'development' ? error.message : undefined });
		}
	}
});

// GET /api/users/role/:role - Get users by role
router.get("/role/:role", async (req, res) => {
	try {
		const { role } = req.params;
		
		if (!['Sales Account Manager', 'Business PMO', 'System Admin'].includes(role)) {
			return res.status(400).json({ error: "Invalid role" });
		}

		const result = await pool.query(`
			SELECT id, name, email, user_id, role, department, is_active, created_at
			FROM ipms.users
			WHERE role = $1 AND is_active = TRUE
			ORDER BY name ASC
		`, [role]);

		res.json(result.rows);
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: "Failed to fetch users by role" });
	}
});

// POST /api/login - Authenticate user
router.post("/login", async (req, res) => {
  try {
    const { user_id, password } = req.body;
    if (!user_id || !password) {
      return res.status(400).json({ error: "User ID and password are required" });
    }
    const result = await pool.query(
      `SELECT id, name, email, user_id, role, department, is_active, password
       FROM ipms.users
       WHERE user_id = $1`,
      [user_id.trim()]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ error: "Invalid credentials or user account is not active" });
    }
    const user = result.rows[0];
    if (!user.is_active) {
      return res.status(401).json({ error: "Invalid credentials or user account is not active" });
    }
    if (user.password !== password) {
      return res.status(401).json({ error: "Invalid credentials or user account is not active" });
    }
    // Remove password from response
    delete user.password;
    res.json(user);
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Failed to authenticate user" });
  }
});

export default router;
