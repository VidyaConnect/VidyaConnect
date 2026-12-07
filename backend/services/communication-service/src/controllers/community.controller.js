import { successResponse } from "@vidyaconnect/shared";
import * as community from "../services/community.service.js";
export const getCommunityClass = async (req, res) =>
  successResponse(
    res,
    await community.getCommunityClass(req.user, req.params.classId)
  );
export const getCommunityMembers = async (req, res) =>
  successResponse(
    res,
    await community.listCommunityMembers(req.user, req.params.classId)
  );
export const getCommunityMessages = async (req, res) =>
  successResponse(
    res,
    await community.listCommunityMessages(req.user, req.params.classId)
  );
export const sendCommunityMessage = async (req, res) => {
  const message = await community.sendCommunityMessage(
    req.user,
    req.params.classId,
    req.body?.body
  );
  res.status(201).json({
    success: true,
    message: "Community message sent",
    data: message,
  });
};
export const markCommunityMessageRead = async (req, res) =>
  successResponse(
    res,
    await community.markCommunityMessageRead(
      req.user,
      req.params.classId,
      req.params.messageId
    )
  );
export const markCommunityRead = async (req, res) =>
  successResponse(
    res,
    await community.markCommunityRead(req.user, req.params.classId)
  );
export const getCommunityUnreadCount = async (req, res) =>
  successResponse(
    res,
    await community.getCommunityUnreadCount(req.user, req.params.classId)
  );
export const getCommunityMessageReaders = async (req, res) =>
  successResponse(
    res,
    await community.getCommunityMessageReaders(
      req.user,
      req.params.classId,
      req.params.messageId
    )
  );
