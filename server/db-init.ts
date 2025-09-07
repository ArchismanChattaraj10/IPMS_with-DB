import "dotenv/config";
import fs from "fs";
import path from "path";
import { Client } from "pg";

async function run() {
  const host = process.env.PGHOST || "172.20.3.196";
  const port = process.env.PGPORT ? parseInt(process.env.PGPORT, 10) : 5432;
  const user = process.env.PGUSER || "archisman_chattaraji";
  const password = process.env.PGPASSWORD || "sdfpa$18372";
  const dbName = process.env.PGDATABASE || "act_db";

  // Connect to the default 'postgres' database to create the target DB if needed
  const adminClient = new Client({ host, port, user, password, database: 'postgres' });
  try {
    await adminClient.connect();
    const res = await adminClient.query(`SELECT 1 FROM pg_database WHERE datname = $1`, [dbName]);
    if (res.rowCount === 0) {
      console.log(`Creating database ${dbName}...`);
      await adminClient.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Database ${dbName} created.`);
    } else {
      console.log(`Database ${dbName} already exists.`);
    }
  } catch (err) {
    console.error('Error creating database:', err);
    process.exit(1);
  } finally {
    await adminClient.end();
  }

  // Now connect to the new database and run schema/procedures
  const client = new Client({ host, port, user, password, database: dbName });
  try {
    await client.connect();
    const schemaPath = path.join(process.cwd(), 'server', 'db-schema.sql');
    const procPath = path.join(process.cwd(), 'server', 'db-procedures.sql');

    for (const filePath of [schemaPath, procPath]) {
      if (!fs.existsSync(filePath)) {
        console.warn(`SQL file not found: ${filePath} - skipping`);
        continue;
      }
      const sql = fs.readFileSync(filePath, 'utf8');
      console.log(`Executing SQL file: ${filePath} ...`);
      // Split by semicolon to avoid very large single queries
      const statements = sql
        .split(/;\s*\n/)
        .map(s => s.trim())
        .filter(Boolean);
      for (const stmt of statements) {
        try {
          await client.query(stmt);
        } catch (err) {
          // Log and continue - some statements may be conditional or duplicate
          console.warn('SQL statement error (continuing):', err.message || err);
        }
      }
      console.log(`Finished ${filePath}`);
    }

    console.log('DB initialization complete.');
  } catch (err) {
    console.error('Error running SQL files:', err);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
