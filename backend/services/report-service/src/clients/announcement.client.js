import { getJson } from "./upstream.js";

const baseUrl = () => process.env.ANNOUNCEMENT_SERVICE_URL || "http://announcement-service:3002";

export function fetchAnnouncementReach(authHeader) {
  return getJson(`${baseUrl()}/api/announcements/reports/school-summary`, authHeader);
}
