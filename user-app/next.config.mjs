/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep build output separate from the editor-watched default `.next/types` directory on Windows.
  // Keep build output separate from the editor-watched default `.next/types` directory on Windows.
  distDir: '.next-build',
  images: {
    domains: ['localhost'],
  },
};

export default nextConfig;
