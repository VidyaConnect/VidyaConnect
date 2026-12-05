import * as service from "../services/notification.service.js";
import asyncHandler from "../utils/asyncHandler.js";
import { successResponse } from "../utils/shared.js";
import { validateCreateBatch } from "../validators/notification.validator.js";

export const receiveEvents = asyncHandler(async (req, res) => {
  const items = validateCreateBatch(req.body);
  const data = await service.createBatch(items);
  return successResponse(res, data, "Notifications processed");
});