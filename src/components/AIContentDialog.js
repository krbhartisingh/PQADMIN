'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Separator } from './ui/separator';
import { 
  Sparkles, 
  Wand2, 
  Loader2, 
  Copy, 
  Check, 
  RefreshCw,
  Brain,
  FileText,
  List,
  HelpCircle,
  Target
} from 'lucide-react';
import aiService from '../services/aiService';
import { toast } from 'sonner';

const AIContentDialog = ({ 
  isOpen, 
  onClose, 
  onInsert, 
  currentContent = '' 
}) => {
  const [prompt, setPrompt] = useState('');
  const [topic, setTopic] = useState('');
  const [template, setTemplate] = useState('custom');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedContent, setGeneratedContent] = useState('');
  const [variations, setVariations] = useState([]);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [showVariations, setShowVariations] = useState(false);

  const templates = [
    { id: 'blog-intro', name: 'Blog Introduction', icon: FileText, description: 'Engaging opening paragraph' },
    { id: 'blog-conclusion', name: 'Blog Conclusion', icon: FileText, description: 'Compelling closing paragraph' },
    { id: 'blog-section', name: 'Blog Section', icon: FileText, description: 'Detailed content section' },
    { id: 'seo-description', name: 'SEO Description', icon: Target, description: 'Meta description (150-160 chars)' },
    { id: 'bullet-points', name: 'Bullet Points', icon: List, description: 'Key points list' },
    { id: 'faq', name: 'FAQ Section', icon: HelpCircle, description: 'Questions and answers' },
    { id: 'custom', name: 'Custom Content', icon: Brain, description: 'Free-form content generation' }
  ];

  const handleGenerate = async () => {
    if (!prompt.trim() && !topic.trim()) {
      toast.error('Please enter a prompt or topic');
      return;
    }

    setIsGenerating(true);
    setGeneratedContent('');
    setVariations([]);

    try {
      let fullPrompt = prompt;
      
      if (template !== 'custom' && topic.trim()) {
        const result = await aiService.generateWithTemplate(template, topic, {
          format: 'html',
          maxTokens: template === 'seo-description' ? 200 : 1000
        });
        
        if (result.success) {
          setGeneratedContent(result.content);
          if (template !== 'seo-description') {
            await generateVariations(result.content);
          }
        } else {
          toast.error(`Generation failed: ${result.error}`);
        }
      } else {
        const enhancedPrompt = `${fullPrompt}

IMPORTANT FORMATTING INSTRUCTIONS:
- Use proper HTML structure with headings (## for main headings, ### for subheadings)
- Use **bold** for emphasis and *italic* for important terms
- Use bullet points (*) for lists
- Write in clear, engaging paragraphs
- Do NOT wrap everything in paragraph tags
- Structure content with proper headings and sections
- Make it informative, engaging, and well-structured.`;

        const result = await aiService.generateContent(enhancedPrompt, {
          format: 'html',
          maxTokens: 1000
        });
        
        if (result.success) {
          setGeneratedContent(result.content);
          await generateVariations(result.content);
        } else {
          toast.error(`Generation failed: ${result.error}`);
        }
      }
    } catch (error) {
      toast.error(`Error: ${error.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const generateVariations = async (originalContent) => {
    try {
      const variations = await aiService.generateVariations(
        `Rewrite this content with a different style and approach while keeping the same key information:\n\n${originalContent}`,
        3,
        { format: 'html', maxTokens: 1000 }
      );
      setVariations(variations);
    } catch (error) {
      console.error('Error generating variations:', error);
    }
  };

  const handleCopy = async (content, index = null) => {
    try {
      await navigator.clipboard.writeText(content);
      if (index !== null) {
        setCopiedIndex(index);
        setTimeout(() => setCopiedIndex(null), 2000);
      } else {
        toast.success('Content copied to clipboard!');
      }
    } catch (error) {
      toast.error('Failed to copy content');
    }
  };

  const handleInsert = (content) => {
    onInsert(content);
    onClose();
    toast.success('Content inserted into editor!');
  };

  const handleTemplateChange = (value) => {
    setTemplate(value);
    // Clear generated content when template changes
    setGeneratedContent('');
    setVariations([]);
  };

  const resetDialog = () => {
    setPrompt('');
    setTopic('');
    setTemplate('custom');
    setGeneratedContent('');
    setVariations([]);
    setShowVariations(false);
  };

  const handleClose = () => {
    resetDialog();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-600" />
            AI Content Generator
          </DialogTitle>
          <DialogDescription>
            Generate high-quality content for your blog using AI. Choose a template or write a custom prompt.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-6">
          {/* Input Section */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Template Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Content Template</label>
                <Select value={template} onValueChange={handleTemplateChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a template" />
                  </SelectTrigger>
                  <SelectContent>
                    {templates.map((template) => (
                      <SelectItem key={template.id} value={template.id}>
                        <div className="flex items-center gap-2">
                          <template.icon className="h-4 w-4" />
                          <div>
                            <div className="font-medium">{template.name}</div>
                            <div className="text-xs text-gray-500">{template.description}</div>
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Topic Input */}
              {template !== 'custom' && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Topic</label>
                  <Input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Enter the topic for your content..."
                    className="w-full"
                  />
                </div>
              )}
            </div>

            {/* Custom Prompt */}
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {template === 'custom' ? 'Prompt' : 'Additional Instructions (Optional)'}
              </label>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={
                  template === 'custom' 
                    ? "Describe what content you want to generate..."
                    : "Add any specific instructions or requirements..."
                }
                className="min-h-[100px]"
              />
            </div>

            {/* Generate Button */}
            <div className="flex justify-end">
              <Button 
                onClick={handleGenerate} 
                disabled={isGenerating || (!prompt.trim() && !topic.trim())}
                className="bg-purple-600 hover:bg-purple-700"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Wand2 className="h-4 w-4 mr-2" />
                    Generate Content
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Generated Content */}
          {generatedContent && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Generated Content</h3>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(generatedContent)}
                  >
                    <Copy className="h-4 w-4 mr-1" />
                    Copy
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleInsert(generatedContent)}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    Insert
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* HTML Source */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">HTML Source</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4">
                    <pre className="text-xs bg-gray-100 p-3 rounded overflow-x-auto whitespace-pre-wrap font-mono">
                      {generatedContent}
                    </pre>
                  </CardContent>
                </Card>

                {/* Preview */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Preview</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4">
                    <div 
                      className="prose max-w-none text-sm"
                      dangerouslySetInnerHTML={{ __html: generatedContent }}
                    />
                  </CardContent>
                </Card>
              </div>

              {/* Variations */}
              {variations.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-md font-semibold">Content Variations</h4>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowVariations(!showVariations)}
                    >
                      <RefreshCw className="h-4 w-4 mr-1" />
                      {showVariations ? 'Hide' : 'Show'} Variations
                    </Button>
                  </div>

                  {showVariations && (
                    <div className="space-y-3">
                      {variations.map((variation, index) => (
                        <Card key={index}>
                          <CardHeader className="pb-2">
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-sm flex items-center gap-2">
                                <Badge variant="secondary">Variation {index + 1}</Badge>
                              </CardTitle>
                              <div className="flex gap-1">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleCopy(variation, index)}
                                >
                                  {copiedIndex === index ? (
                                    <Check className="h-3 w-3" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() => handleInsert(variation)}
                                  className="bg-green-600 hover:bg-green-700"
                                >
                                  Insert
                                </Button>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="pt-0">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div>
                                <h5 className="text-xs font-medium text-gray-600 mb-1">HTML Source</h5>
                                <pre className="text-xs bg-gray-50 p-2 rounded overflow-x-auto whitespace-pre-wrap font-mono">
                                  {variation}
                                </pre>
                              </div>
                              <div>
                                <h5 className="text-xs font-medium text-gray-600 mb-1">Preview</h5>
                                <div 
                                  className="prose max-w-none text-xs"
                                  dangerouslySetInnerHTML={{ __html: variation }}
                                />
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex-shrink-0 border-t pt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={handleClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AIContentDialog;
