import { connectDB } from '../../../lib/mongodb.js';
import { Blog } from '../../../models/index.js';

/**
 * GET /blog-sitemap.xml
 * Sitemap for all published blog posts
 * Public endpoint - no authentication required
 */
export async function GET(request) {
  try {
    await connectDB();

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://app.padhaq.com';

    // Get all published and active blogs
    const blogs = await Blog.find({
      status: 'published',
      isActive: true
    })
    .select('slug updatedAt publishedAt')
    .sort({ publishedAt: -1 })
    .lean();

    // Generate XML
    const urls = blogs.map(blog => {
      const lastmod = (blog.updatedAt || blog.publishedAt || new Date()).toISOString();
      
      return `  <url>
    <loc>${baseUrl}/blog/${blog.slug}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
    }).join('\n');

    // Add blog index page
    const blogIndexUrl = `  <url>
    <loc>${baseUrl}/blog</loc>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>`;

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:mobile="http://www.google.com/schemas/sitemap-mobile/1.0"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${blogIndexUrl}
${urls}
</urlset>`;

    return new Response(sitemap, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600', // Cache for 1 hour
      },
    });

  } catch (error) {
    console.error('Error generating blog sitemap:', error);
    
    // Return empty sitemap on error
    const emptySitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
</urlset>`;

    return new Response(emptySitemap, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml',
      },
    });
  }
}

