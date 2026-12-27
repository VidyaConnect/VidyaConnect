import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: "/api/announcements/:path*",
        destination: "http://announcement-service:3002/api/announcements/:path*",
      },
      {
        source: "/api/attendance/:path*",
        destination: "http://attendance-service:3003/api/attendance/:path*",
      },
      {
        source: "/api/consent-forms/:path*",
        destination: "http://consent-form-service:3005/api/consent-forms/:path*",
      },
      {
        source: "/api/files/:path*",
        destination: "http://file-service:3006/api/files/:path*",
      },
      {
        source: "/api/notifications/:path*",
        destination: "http://notification-service:3007/api/notifications/:path*",
      },

      {
        source: "/api/assignment-classes",
        destination: "http://assignment-service:3004/classes",
      },
      {
        source: "/api/assignments",
        destination: "http://assignment-service:3004/assignments",
      },
      {
        source: "/api/assignments/:path*",
        destination: "http://assignment-service:3004/assignments/:path*",
      },
      // general fallback, must stay last
      {
        source: "/api/:path*",
        destination: "http://school-user-service:3001/api/:path*",
      },
    ];
  },
};

export default nextConfig;