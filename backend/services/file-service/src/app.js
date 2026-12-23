import express from "express";
import healthRoutes from "./routes/health.routes.js";
import s3TestRoutes from "./routes/s3-test.routes.js";
import fileRoutes from "./routes/file.routes.js";

const app = express();

app.use(express.json());

app.use("/health", healthRoutes);
app.use("/s3-test", s3TestRoutes);
app.use("/api/files", fileRoutes);
app.use("/", fileRoutes);

export default app;