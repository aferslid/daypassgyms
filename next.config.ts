import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/gyms/united-arab-emirates/jeddah",
        destination: "/gyms/saudi-arabia/jeddah",
        permanent: true,
      },
      {
        source: "/gyms/united-states/des-moins",
        destination: "/gyms/united-states/des-moines",
        permanent: true,
      },
      {
        source: "/gyms/norway/trondelag",
        destination: "/gyms/norway",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;