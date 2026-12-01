import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ['192.168.101.9', 'localhost', '127.0.0.1'],
  async headers() {
    return [{
      source: '/:path*',
      // Omit external referrers on media requests, including after client-side navigation.
      // YouTube iframes set their own policy because YouTube requires a referrer.
      headers: [{ key: 'Referrer-Policy', value: 'same-origin' }],
    }];
  },
};

export default nextConfig;
