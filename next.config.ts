
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'static0.carbuzzimages.com',
      },
    ],
  },
  allowedDevOrigins: ["https://6000-firebase-studio-1754115837808.cluster-w5vd22whf5gmav2vgkomwtc4go.cloudworkstations.dev"],
};

export default nextConfig;
