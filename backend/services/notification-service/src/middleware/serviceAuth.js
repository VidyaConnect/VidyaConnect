import crypto from "crypto";

// Lets other backend services (assignment, attendance, school user) call the
// events endpoint with a shared secret instead of a user token.
export function serviceAuth(req, res, next) {
  const expected = process.env.INTERNAL_SERVICE_KEY;
  const provided = req.header("x-service-key") || "";

  const a = Buffer.from(provided);
  const b = Buffer.from(expected || "");

  if (!expected || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ success: false, message: "Invalid service key" });
  }
  return next();
}