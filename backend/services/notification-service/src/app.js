import express from "express";
import cors from "cors";
import notificationRoutes from "./routes/notification.routes.js";
import { errorHandler } from "../../shared/src/middleware/errorHandler.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "notification-service" });
});

app.use("/api/notifications", notificationRoutes);

app.use(errorHandler);

export default app;