import { getSchoolAnnouncementReach } from "../services/report.service.js";

export const schoolAnnouncementReach = async (req, res) => {
  try {
    return res.json(await getSchoolAnnouncementReach(req.user, req.headers.authorization));
  } catch (error) {
    console.error("Announcement report error:", error);
    return res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message || "Could not load announcement report" });
  }
};