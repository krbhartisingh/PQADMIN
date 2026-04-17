'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Search, 
  FileText, 
  FolderOpen, 
  Home, 
  Calendar,
  ExternalLink,
  ChevronRight,
  Layers
} from 'lucide-react';
import Link from 'next/link';

export default function SitemapPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [blogs, setBlogs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSitemapData();
  }, []);

  const fetchSitemapData = async () => {
    try {
      // Fetch blogs
      const blogsRes = await fetch('/api/public/blogs?status=published&limit=100');
      const blogsData = await blogsRes.json();
      if (blogsData.success) {
        setBlogs(blogsData.data.blogs || []);
      }

      // Fetch categories
      const categoriesRes = await fetch('/api/public/categories');
      const categoriesData = await categoriesRes.json();
      if (categoriesData.success) {
        setCategories(categoriesData.data.categories || []);
      }

      setLoading(false);
    } catch (error) {
      console.error('Error fetching sitemap data:', error);
      setLoading(false);
    }
  };

  const filteredBlogs = blogs.filter(blog =>
    blog.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    blog.excerpt?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredCategories = categories.filter(category =>
    category.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const mainPages = [
    { name: 'Home', path: '/', description: 'Homepage - Start your learning journey' },
    { name: 'Blog', path: '/blog', description: 'Latest articles and study tips' },
    { name: 'Categories', path: '/blog/categories', description: 'Browse all blog categories' },
    { name: 'About Us', path: '/about', description: 'Learn more about PadhaQ' },
    { name: 'Contact', path: '/contact', description: 'Get in touch with us' },
    { name: 'Privacy Policy', path: '/privacy', description: 'Our privacy policy' },
    { name: 'Terms of Service', path: '/terms', description: 'Terms and conditions' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-block p-3 bg-white/10 rounded-full mb-4">
              <Layers className="w-12 h-12" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Site Map
            </h1>
            <p className="text-xl text-blue-100 mb-8">
              Explore all pages and content on PadhaQ
            </p>
            
            {/* Search Bar */}
            <div className="relative max-w-2xl mx-auto">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                type="text"
                placeholder="Search pages, blogs, categories..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 pr-4 py-6 text-lg rounded-full shadow-lg border-0 bg-white"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-6xl mx-auto">
          <Tabs defaultValue="all" className="space-y-8">
            <TabsList className="grid w-full grid-cols-4 max-w-2xl mx-auto">
              <TabsTrigger value="all">All Pages</TabsTrigger>
              <TabsTrigger value="main">Main Pages</TabsTrigger>
              <TabsTrigger value="blogs">Blogs ({filteredBlogs.length})</TabsTrigger>
              <TabsTrigger value="categories">Categories ({filteredCategories.length})</TabsTrigger>
            </TabsList>

            {/* All Pages Tab */}
            <TabsContent value="all" className="space-y-8">
              {/* Main Pages */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Home className="w-5 h-5" />
                    Main Pages
                  </CardTitle>
                  <CardDescription>Essential pages and information</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-4">
                    {mainPages.map((page) => (
                      <Link 
                        key={page.path} 
                        href={page.path}
                        className="group flex items-center justify-between p-4 rounded-lg border hover:border-blue-500 hover:bg-blue-50 transition-all"
                      >
                        <div>
                          <h3 className="font-medium text-gray-900 group-hover:text-blue-600">
                            {page.name}
                          </h3>
                          <p className="text-sm text-gray-500">{page.description}</p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600" />
                      </Link>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Blog Posts */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    Recent Blog Posts
                  </CardTitle>
                  <CardDescription>Latest articles and study resources</CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-8 text-gray-500">Loading blogs...</div>
                  ) : filteredBlogs.length > 0 ? (
                    <div className="grid md:grid-cols-2 gap-4">
                      {filteredBlogs.slice(0, 10).map((blog) => (
                        <Link
                          key={blog._id}
                          href={`/blog/${blog.slug}`}
                          className="group p-4 rounded-lg border hover:border-blue-500 hover:bg-blue-50 transition-all"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1">
                              <h3 className="font-medium text-gray-900 group-hover:text-blue-600 mb-1">
                                {blog.title}
                              </h3>
                              <p className="text-sm text-gray-500 line-clamp-2">{blog.excerpt}</p>
                              {blog.publishedAt && (
                                <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                                  <Calendar className="w-3 h-3" />
                                  {new Date(blog.publishedAt).toLocaleDateString()}
                                </div>
                              )}
                            </div>
                            <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-blue-600 flex-shrink-0" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">No blogs found</div>
                  )}
                  {filteredBlogs.length > 10 && (
                    <div className="text-center mt-6">
                      <Button asChild variant="outline">
                        <Link href="/blog">View All Blogs</Link>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Categories */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FolderOpen className="w-5 h-5" />
                    Blog Categories
                  </CardTitle>
                  <CardDescription>Browse content by category</CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-8 text-gray-500">Loading categories...</div>
                  ) : filteredCategories.length > 0 ? (
                    <div className="flex flex-wrap gap-3">
                      {filteredCategories.map((category) => (
                        <Link
                          key={category._id}
                          href={`/blog/category/${category.slug}`}
                        >
                          <Badge 
                            variant="outline" 
                            className="px-4 py-2 text-sm hover:bg-blue-50 hover:border-blue-500 hover:text-blue-600 cursor-pointer transition-all"
                          >
                            {category.name}
                            {category.blogCount > 0 && (
                              <span className="ml-2 text-xs text-gray-500">
                                ({category.blogCount})
                              </span>
                            )}
                          </Badge>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">No categories found</div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Main Pages Tab */}
            <TabsContent value="main">
              <Card>
                <CardHeader>
                  <CardTitle>Main Pages</CardTitle>
                  <CardDescription>Essential pages and information</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-4">
                    {mainPages.map((page) => (
                      <Link 
                        key={page.path} 
                        href={page.path}
                        className="group flex items-center justify-between p-4 rounded-lg border hover:border-blue-500 hover:bg-blue-50 transition-all"
                      >
                        <div>
                          <h3 className="font-medium text-gray-900 group-hover:text-blue-600">
                            {page.name}
                          </h3>
                          <p className="text-sm text-gray-500">{page.description}</p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600" />
                      </Link>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Blogs Tab */}
            <TabsContent value="blogs">
              <Card>
                <CardHeader>
                  <CardTitle>All Blog Posts</CardTitle>
                  <CardDescription>
                    {filteredBlogs.length} article{filteredBlogs.length !== 1 ? 's' : ''} found
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-8 text-gray-500">Loading blogs...</div>
                  ) : filteredBlogs.length > 0 ? (
                    <div className="space-y-4">
                      {filteredBlogs.map((blog) => (
                        <Link
                          key={blog._id}
                          href={`/blog/${blog.slug}`}
                          className="group block p-4 rounded-lg border hover:border-blue-500 hover:bg-blue-50 transition-all"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1">
                              <h3 className="font-medium text-gray-900 group-hover:text-blue-600 mb-1">
                                {blog.title}
                              </h3>
                              <p className="text-sm text-gray-500 mb-2">{blog.excerpt}</p>
                              <div className="flex items-center gap-4 text-xs text-gray-400">
                                {blog.publishedAt && (
                                  <div className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {new Date(blog.publishedAt).toLocaleDateString()}
                                  </div>
                                )}
                                {blog.readingTime && (
                                  <span>{blog.readingTime} min read</span>
                                )}
                              </div>
                            </div>
                            <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-blue-600 flex-shrink-0 mt-1" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      {searchTerm ? 'No blogs match your search' : 'No blogs available'}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Categories Tab */}
            <TabsContent value="categories">
              <Card>
                <CardHeader>
                  <CardTitle>All Categories</CardTitle>
                  <CardDescription>
                    {filteredCategories.length} categor{filteredCategories.length !== 1 ? 'ies' : 'y'} found
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-8 text-gray-500">Loading categories...</div>
                  ) : filteredCategories.length > 0 ? (
                    <div className="grid md:grid-cols-3 gap-4">
                      {filteredCategories.map((category) => (
                        <Link
                          key={category._id}
                          href={`/blog/category/${category.slug}`}
                          className="group p-4 rounded-lg border hover:border-blue-500 hover:bg-blue-50 transition-all"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="font-medium text-gray-900 group-hover:text-blue-600">
                              {category.name}
                            </h3>
                            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600" />
                          </div>
                          {category.description && (
                            <p className="text-sm text-gray-500 mb-2">{category.description}</p>
                          )}
                          {category.blogCount > 0 && (
                            <Badge variant="secondary" className="text-xs">
                              {category.blogCount} article{category.blogCount !== 1 ? 's' : ''}
                            </Badge>
                          )}
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      {searchTerm ? 'No categories match your search' : 'No categories available'}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-gray-50 border-t py-8 mt-12">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto text-center">
            <h3 className="font-semibold text-gray-900 mb-2">Need the XML Sitemap?</h3>
            <p className="text-gray-600 mb-4">
              For search engines and SEO tools, use our XML sitemaps:
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <a 
                href="/sitemap.xml" 
                target="_blank"
                className="inline-flex items-center gap-2 px-4 py-2 bg-white border rounded-lg hover:border-blue-500 hover:text-blue-600 transition-colors"
              >
                <FileText className="w-4 h-4" />
                Main Sitemap
              </a>
              <a 
                href="/blog-sitemap.xml" 
                target="_blank"
                className="inline-flex items-center gap-2 px-4 py-2 bg-white border rounded-lg hover:border-blue-500 hover:text-blue-600 transition-colors"
              >
                <FileText className="w-4 h-4" />
                Blog Sitemap
              </a>
              <a 
                href="/category-sitemap.xml" 
                target="_blank"
                className="inline-flex items-center gap-2 px-4 py-2 bg-white border rounded-lg hover:border-blue-500 hover:text-blue-600 transition-colors"
              >
                <FileText className="w-4 h-4" />
                Category Sitemap
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

