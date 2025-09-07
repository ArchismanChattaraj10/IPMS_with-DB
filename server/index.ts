import "dotenv/config";
import express from "express";
import cors from "cors";
import ideasRouter from "./routes/ideas.ts";
import stageHistoryRouter from "./routes/stage-history.ts";
import commentsRouter from "./routes/comments.ts";
import approvalHistoryRouter from "./routes/approval-history.ts";
import usersRouter from "./routes/users.ts";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const createServer = () => {
  const app = express();

  // Middleware
  app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true
  }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Health check endpoint
  app.get("/api/health", (_req, res) => {
    res.json({ 
      status: "healthy", 
      timestamp: new Date().toISOString(),
      version: "1.0.0"
    });
  });

  // API routes
  app.use("/api/ideas", ideasRouter);
  app.use("/api/stage-history", stageHistoryRouter);
  app.use("/api/comments", commentsRouter);
  app.use("/api/approval-history", approvalHistoryRouter);
  app.use("/api/users", usersRouter);

  // Serve static files from React build (client/dist or client/build)
  const clientBuildPath = path.resolve(__dirname, "../client/dist");
  app.use(express.static(clientBuildPath));

  // SPA fallback: serve index.html for non-API routes that do not match a static file
  app.get(/^((?!\/api).)*$/, (req, res) => {
    res.sendFile(path.join(clientBuildPath, "index.html"));
  });

  // Error handling middleware
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Error:', err);
    res.status(500).json({ 
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
    });
  });

  // 404 handler for API routes only
  app.use((req, res) => {
    if (req.originalUrl.startsWith("/api")) {
      res.status(404).json({ error: 'Route not found', path: req.originalUrl });
    }
  });

  return app;
}
