import * as service from "../services/notification.service.js";
import { successResponse } from "../../../shared/src/utils/response.js";

// req.user.userId is set by shared/middleware/auth.js (the Keycloak user id).

export const list = async (req, res, next) => {
  try {
    const data = await service.listForUser(req.user.userId, req.query);
    return successResponse(res, data, "Notifications retrieved");
  } catch (error) {
    return next(error);
  }
};

export const unreadCount = async (req, res, next) => {
  try {
    const data = await service.getUnreadCount(req.user.userId);
    return successResponse(res, data, "Unread count retrieved");
  } catch (error) {
    return next(error);
  }
};

export const getOne = async (req, res, next) => {
  try {
    const data = await service.getById(req.params.id, req.user.userId);
    return successResponse(res, data, "Notification retrieved");
  } catch (error) {
    return next(error);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const data = await service.markAsRead(req.params.id, req.user.userId);
    return successResponse(res, data, "Notification marked as read");
  } catch (error) {
    return next(error);
  }
};

export const markAllAsRead = async (req, res, next) => {
  try {
    const data = await service.markAllAsRead(req.user.userId);
    return successResponse(res, data, "All notifications marked as read");
  } catch (error) {
    return next(error);
  }
};

export const remove = async (req, res, next) => {
  try {
    await service.remove(req.params.id, req.user.userId);
    return successResponse(res, null, "Notification deleted");
  } catch (error) {
    return next(error);
  }
};

// Events sent by other backend services (protected by serviceAuth, not a user token)
export const receiveEvents = async (req, res, next) => {
  try {
    const data = await service.receiveEvents(req.body);
    return successResponse(res, data, "Notifications processed");
  } catch (error) {
    return next(error);
  }
};