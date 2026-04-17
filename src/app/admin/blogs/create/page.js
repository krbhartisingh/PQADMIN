'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../../components/ui/card';
import { Button } from '../../../../components/ui/button';
import { Input } from '../../../../components/ui/input';
import { Badge } from '../../../../components/ui/badge';
import { 
  ArrowLeft,
  Save,
  Eye,
  EyeOff,
  Star,
  Calendar,
  Clock,
  Sparkles,
  Wand2,
  Loader2
} from 'lucide-react';
import { useBlogActions, useBlogCategories } from '../../../../hooks/useBlog.js';
import { toast } from 'sonner';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
// import ClientSideCustomEditor from '../../../../components/ClientSideCustomEditor';
import TextEditor from '../../../../components/TextEditor';
import aiService from '../../../../services/aiService';
import ImageUpload from '../../../../components/ImageUpload.jsx';

export default function CreateBlogPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    excerpt: '',
    content: '',
    featuredImage: '',
    category: '',
    tags: [],
    metaTitle: '',
    metaDescription: '',
    keywords: [],
    status: 'draft',
    isFeatured: false,
    scheduledAt: ''
  });

  const { categories } = useBlogCategories({ isAdmin: true });
  const { createBlog } = useBlogActions();

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title || !formData.excerpt || !formData.content || !formData.category) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      await createBlog(formData);
      toast.success('Blog created successfully');
      router.push('/admin/blogs');
    } catch (error) {
      toast.error(error.message || 'Failed to create blog');
    } finally {
      setLoading(false);
    }
  };

  const handleTagsChange = (value) => {
    const tags = value.split(',').map(tag => tag.trim()).filter(tag => tag);
    setFormData(prevData => ({ ...prevData, tags }));
  };

  const handleKeywordsChange = (value) => {
    const keywords = value.split(',').map(keyword => keyword.trim()).filter(keyword => keyword);
    setFormData(prevData => ({ ...prevData, keywords }));
  };

  const extractPartialData = (response) => {
    try {
      // Try to extract individual fields using regex
      const excerptMatch = response.match(/"excerpt":\s*"([^"]*?)"/);
      const metaTitleMatch = response.match(/"metaTitle":\s*"([^"]*?)"/);
      const metaDescriptionMatch = response.match(/"metaDescription":\s*"([^"]*?)"/);
      const keywordsMatch = response.match(/"keywords":\s*\[(.*?)\]/);
      const tagsMatch = response.match(/"tags":\s*\[(.*?)\]/);
      const contentMatch = response.match(/"content":\s*"([^"]*?)"/);

      const partialData = {};
      
      if (excerptMatch) partialData.excerpt = excerptMatch[1];
      if (metaTitleMatch) partialData.metaTitle = metaTitleMatch[1];
      if (metaDescriptionMatch) partialData.metaDescription = metaDescriptionMatch[1];
      
      if (keywordsMatch) {
        try {
          partialData.keywords = JSON.parse(`[${keywordsMatch[1]}]`);
        } catch (e) {
          partialData.keywords = [];
        }
      }
      
      if (tagsMatch) {
        try {
          partialData.tags = JSON.parse(`[${tagsMatch[1]}]`);
        } catch (e) {
          partialData.tags = [];
        }
      }
      
      if (contentMatch) partialData.content = contentMatch[1];

      return Object.keys(partialData).length > 0 ? partialData : null;
    } catch (error) {
      console.error('Error extracting partial data:', error);
      return null;
    }
  };

  const handleAIContentGeneration = async () => {
    if (!formData.title.trim()) {
      toast.error('Please enter a title first');
      return;
    }

    setAiGenerating(true);
    try {
      // Use the enhanced blog content generation method
      const structureResult = await aiService.generateBlogContent(formData.title, {
        maxTokens: 6000,
        temperature: 0.7
      });

      if (structureResult.success) {
        try {
          console.log('Raw AI response:', structureResult.content);
          const blogData = JSON.parse(structureResult.content);
          console.log('Parsed blog data:', blogData);
          
          // Validate and clean the data
          const excerpt = blogData.excerpt || '';
          const metaTitle = blogData.metaTitle || '';
          const metaDescription = blogData.metaDescription || '';
          const keywords = Array.isArray(blogData.keywords) ? blogData.keywords : [];
          const tags = Array.isArray(blogData.tags) ? blogData.tags : [];
          const content = blogData.content || '';

          console.log('Extracted data:', {
            excerpt,
            metaTitle,
            metaDescription,
            keywords,
            tags,
            content: content.substring(0, 100) + '...'
          });

          // Update all fields with a single state update to prevent re-renders
          setFormData(prevData => {
            const newData = {
              ...prevData,
              excerpt: excerpt,
              content: content,
              metaTitle: metaTitle,
              metaDescription: metaDescription,
              keywords: keywords,
              tags: tags
            };
            console.log('Updating form data with:', newData);
            return newData;
          });
          
          toast.success('AI content generated successfully for all fields!');
        } catch (parseError) {
          console.error('JSON parsing error:', parseError);
          console.error('Raw response that failed to parse:', structureResult.content);
          
          // Try to extract partial data from the response
          try {
            const partialData = extractPartialData(structureResult.content);
            if (partialData) {
              setFormData(prevData => ({
                ...prevData,
                excerpt: partialData.excerpt || '',
                content: partialData.content || '',
                metaTitle: partialData.metaTitle || '',
                metaDescription: partialData.metaDescription || '',
                keywords: partialData.keywords || [],
                tags: partialData.tags || []
              }));
              toast.success('Partial content generated successfully!');
            } else {
              toast.error('Failed to parse AI response. Please try again.');
            }
          } catch (extractError) {
            console.error('Failed to extract partial data:', extractError);
            toast.error('Failed to parse AI response. Please try again.');
          }
        }
      } else {
        console.error('AI generation failed:', structureResult.error);
        toast.error('Failed to generate content. Please try again.');
      }
    } catch (error) {
      toast.error(`Error generating content: ${error.message}`);
    } finally {
      setAiGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/admin/blogs">
          <Button variant="outline" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Blogs
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Create New Blog</h1>
          <p className="text-gray-600 mt-1">Write and publish a new blog post</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle>Blog Content</CardTitle>
                <CardDescription>
                  Write your blog post content
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-gray-700">Title *</label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAIContentGeneration}
                      disabled={aiGenerating || !formData.title.trim()}
                      className="text-purple-600 border-purple-300 hover:bg-purple-50"
                    >
                      {aiGenerating ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4 mr-1" />
                          AI Generate
                        </>
                      )}
                    </Button>
                  </div>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData(prevData => ({ ...prevData, title: e.target.value }))}
                    placeholder="Enter blog title"
                    className="mt-1"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Enter a title and click "AI Generate" to automatically create excerpt, content, SEO fields, keywords, and tags
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">Excerpt *</label>
                  <textarea
                    value={formData.excerpt}
                    onChange={(e) => setFormData(prevData => ({ ...prevData, excerpt: e.target.value }))}
                    placeholder="Brief description of the blog post"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm mt-1"
                    rows={3}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {formData.excerpt.length}/300 characters
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">Content *</label>
                  <TextEditor
                    value={formData.content}
                    onChange={(content) => setFormData(prevData => ({ ...prevData, content }))}
                    placeholder="Write your blog content here..."
                    height="500px"
                    className="border border-gray-300 rounded-md"
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    Word count: {formData.content.replace(/<[^>]*>/g, '').split(/\s+/).filter(word => word).length} words
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">Featured Image</label>
                  <ImageUpload
                    value={formData.featuredImage}
                    onChange={(url) => setFormData(prevData => ({ ...prevData, featuredImage: url }))}
                    placeholder="Upload featured image"
                    className="mt-1"
                    maxSize={5 * 1024 * 1024} // 5MB
                    aspectRatio="16/9"
                    title={formData.title || 'blog'}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">Tags</label>
                  <Input
                    value={formData.tags.join(', ')}
                    onChange={(e) => handleTagsChange(e.target.value)}
                    placeholder="tag1, tag2, tag3"
                    className="mt-1"
                  />
                  <p className="text-xs text-gray-500 mt-1">Separate tags with commas</p>
                </div>
              </CardContent>
            </Card>

            {/* SEO Section */}
            <Card>
              <CardHeader>
                <CardTitle>SEO Settings</CardTitle>
                <CardDescription>
                  Optimize your blog for search engines
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Meta Title</label>
                  <Input
                    value={formData.metaTitle}
                    onChange={(e) => setFormData(prevData => ({ ...prevData, metaTitle: e.target.value }))}
                    placeholder="SEO meta title"
                    className="mt-1"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">Meta Description</label>
                  <textarea
                    value={formData.metaDescription}
                    onChange={(e) => setFormData(prevData => ({ ...prevData, metaDescription: e.target.value }))}
                    placeholder="SEO meta description"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm mt-1"
                    rows={3}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">Keywords</label>
                  <Input
                    value={formData.keywords.join(', ')}
                    onChange={(e) => handleKeywordsChange(e.target.value)}
                    placeholder="keyword1, keyword2, keyword3"
                    className="mt-1"
                  />
                  <p className="text-xs text-gray-500 mt-1">Separate keywords with commas</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Publish Settings */}
            <Card>
              <CardHeader>
                <CardTitle>Publish Settings</CardTitle>
                <CardDescription>
                  Control when and how your blog is published
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData(prevData => ({ ...prevData, category: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm mt-1"
                  >
                    <option value="">Select a category</option>
                    {categories.map((category) => (
                      <option key={category._id} value={category._id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData(prevData => ({ ...prevData, status: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm mt-1"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="isFeatured"
                    checked={formData.isFeatured}
                    onChange={(e) => setFormData(prevData => ({ ...prevData, isFeatured: e.target.checked }))}
                    className="rounded border-gray-300"
                  />
                  <label htmlFor="isFeatured" className="text-sm font-medium text-gray-700">
                    <Star className="inline w-4 h-4 mr-1" />
                    Featured Post
                  </label>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">Schedule Publish</label>
                  <Input
                    type="datetime-local"
                    value={formData.scheduledAt}
                    onChange={(e) => setFormData(prevData => ({ ...prevData, scheduledAt: e.target.value }))}
                    className="mt-1"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Preview */}
            <Card>
              <CardHeader>
                <CardTitle>Preview</CardTitle>
                <CardDescription>
                  How your blog will appear
                </CardDescription>
              </CardHeader>
              <CardContent>
                {formData.title && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-lg">{formData.title}</h3>
                    {formData.excerpt && (
                      <p className="text-sm text-gray-600">{formData.excerpt}</p>
                    )}
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {Math.ceil(formData.content.replace(/<[^>]*>/g, '').split(/\s+/).length / 200)} min read
                      </span>
                      {formData.isFeatured && (
                        <Badge variant="outline" className="text-xs">
                          <Star className="w-3 h-3 mr-1" />
                          Featured
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-4">
          <Link href="/admin/blogs">
            <Button variant="outline">Cancel</Button>
          </Link>
          <Button 
            type="submit" 
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {loading ? 'Creating...' : 'Create Blog'}
          </Button>
        </div>
      </form>
    </div>
  );
}
