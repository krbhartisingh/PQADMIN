/** @type {import('next').NextConfig} */
const nextConfig = {
  // Increase body size limit for APK uploads (100MB)
  experimental: {
    serverActions: {
      bodySizeLimit: '100mb',
    },
  },
  
  async rewrites() {
    return [
      {
        // Serve app-ads.txt from root for AdMob verification
        source: '/app-ads.txt',
        destination: '/api/app-ads.txt',
      },
      {
        // Serve ads.txt from root for web monetization
        source: '/ads.txt',
        destination: '/api/ads.txt',
      },
      {
        // Serve main sitemap from root
        source: '/sitemap.xml',
        destination: '/api/sitemap.xml',
      },
      {
        // Serve blog sitemap from root
        source: '/blog-sitemap.xml',
        destination: '/api/blog-sitemap.xml',
      },
      {
        // Serve category sitemap from root
        source: '/category-sitemap.xml',
        destination: '/api/category-sitemap.xml',
      },
    ];
  },
};

export default nextConfig;
