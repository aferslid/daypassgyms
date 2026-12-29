import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/gyms/czech-republic/:path*",
        destination: "/gyms/czechia/:path*",
        permanent: true,
      },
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
      {
        source: "/gyms/guyana/cayenne",
        destination: "/gyms/french-guiana/cayenne",
        permanent: true,
      },
      
    ];
  },
};

export default nextConfig;