import { connectDB } from '../../../lib/mongodb.js';
import { BlogCategory } from '../../../models/index.js';

/**
 * GET /category-sitemap.xml
 * Sitemap for all blog categories
 * Public endpoint - no authentication required
 */
export async function GET(request) {
  try {
    await connectDB();

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://padhaq.com';

    // Get all active categories
    const categories = await BlogCategory.find({
      isActive: true
    })
    .select('slug updatedAt')
    .sort({ order: 1, name: 1 })
    .lean();

    // Generate XML
    const urls = categories.map(category => {
      const lastmod = (category.updatedAt || new Date()).toISOString();
      
      return `  <url>
    <loc>${baseUrl}/blog/category/${category.slug}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`;
    }).join('\n');

    // Add categories index page
    const categoriesIndexUrl = `  <url>
    <loc>${baseUrl}/blog/categories</loc>
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>`;

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${categoriesIndexUrl}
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
    console.error('Error generating category sitemap:', error);
    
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

