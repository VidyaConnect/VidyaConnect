import dotenv from "dotenv";
import app from "./app.js";
import { logger } from "@vidyaconnect/shared";

dotenv.config();

const PORT = process.env.PORT || 3007;

app.listen(PORT, (error) => {
  if (error) {
    logger.error("Failed to start", {
      service: "notification-service",
      port: PORT,
      reason: error.message
    });
    process.exit(1);
  }

  logger.info(
    "Server started",
    {
      service: "notification-service",
      port: PORT
    }
  );
});