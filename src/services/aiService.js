class AIService {
  constructor() {
    // Set GEMINI_API_KEY or NEXT_PUBLIC_GEMINI_API_KEY in .env.local — never commit real keys
    this.apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';
    this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
  }

  async generateContent(prompt, options = {}) {
    try {
      if (!this.apiKey) {
        return {
          success: false,
          error: 'Gemini API key not configured. Set NEXT_PUBLIC_GEMINI_API_KEY or GEMINI_API_KEY in .env.local.',
          content: null,
        };
      }
      const {
        maxTokens = 1000,
        temperature = 0.7,
        format = 'html' // 'html', 'text', or 'json'
      } = options;

      // Enhanced prompt for better JSON generation
      let enhancedPrompt = prompt;
      if (format === 'json') {
        enhancedPrompt = `${prompt}

IMPORTANT: You must respond with ONLY a valid JSON object. Do not include any explanations, markdown formatting, or additional text. The response should be parseable JSON that can be directly used in JavaScript.`;
      }

      const requestBody = {
        contents: [
          {
            parts: [
              {
                text: enhancedPrompt
              }
            ]
          }
        ],
        generationConfig: {
          maxOutputTokens: maxTokens,
          temperature: temperature,
          topP: 0.8,
          topK: 10
        }
      };

      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-goog-api-key': this.apiKey
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`AI API Error: ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
        throw new Error('No content generated');
      }

      let generatedText = data.candidates[0].content.parts[0].text;

      // Clean up the response based on format
      if (format === 'json') {
        console.log('Raw JSON response before cleaning:', generatedText);
        // Clean JSON response - remove any markdown formatting or extra text
        generatedText = this.cleanJsonResponse(generatedText);
        console.log('Cleaned JSON response:', generatedText);
      } else if (format === 'html') {
        generatedText = this.formatAsHTML(generatedText);
      }

      return {
        success: true,
        content: generatedText,
        usage: {
          promptTokens: data.usageMetadata?.promptTokenCount || 0,
          candidatesTokens: data.usageMetadata?.candidatesTokenCount || 0,
          totalTokens: data.usageMetadata?.totalTokenCount || 0
        }
      };

    } catch (error) {
      console.error('AI Content Generation Error:', error);
      return {
        success: false,
        error: error.message,
        content: null
      };
    }
  }

  cleanJsonResponse(text) {
    // Remove markdown code blocks
    text = text.replace(/```json\s*/g, '').replace(/```\s*/g, '');
    
    // Remove any text before the first {
    const firstBrace = text.indexOf('{');
    if (firstBrace > 0) {
      text = text.substring(firstBrace);
    }
    
    // Find the last complete closing brace
    let lastBrace = text.lastIndexOf('}');
    let braceCount = 0;
    let validEnd = -1;
    
    // Count braces to find the last complete JSON object
    for (let i = 0; i < text.length; i++) {
      if (text[i] === '{') {
        braceCount++;
      } else if (text[i] === '}') {
        braceCount--;
        if (braceCount === 0) {
          validEnd = i;
        }
      }
    }
    
    // If we found a complete JSON object, use that
    if (validEnd > 0) {
      text = text.substring(0, validEnd + 1);
    } else if (lastBrace > 0) {
      // Fallback to last brace
      text = text.substring(0, lastBrace + 1);
    }
    
    // Clean up any remaining whitespace
    text = text.trim();
    
    return text;
  }

  formatAsHTML(text) {
    // Enhanced HTML formatting for better structure
    let html = text
      // Clean up any existing HTML tags first
      .replace(/<[^>]*>/g, '')
      // Convert markdown headers to HTML
      .replace(/^### (.*$)/gm, '<h3>$1</h3>')
      .replace(/^## (.*$)/gm, '<h2>$1</h2>')
      .replace(/^# (.*$)/gm, '<h1>$1</h1>')
      // Convert markdown bold to HTML bold
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      // Convert markdown italic to HTML italic
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      // Convert markdown bullet points to HTML lists
      .replace(/^\* (.*$)/gm, '<li>$1</li>')
      // Convert markdown numbered lists
      .replace(/^\d+\. (.*$)/gm, '<li>$1</li>')
      // Convert double line breaks to paragraph breaks
      .replace(/\n\s*\n/g, '|||PARAGRAPH_BREAK|||')
      // Convert single line breaks to <br>
      .replace(/\n/g, '<br>')
      // Split by paragraph breaks
      .split('|||PARAGRAPH_BREAK|||')
      // Process each section
      .map(section => {
        section = section.trim();
        if (!section) return '';
        
        // Check if section is a header
        if (section.startsWith('<h1>') || section.startsWith('<h2>') || section.startsWith('<h3>')) {
          return section;
        }
        
        // Check if section contains list items
        if (section.includes('<li>')) {
          // Group consecutive list items
          const listItems = section.split('<br>').filter(item => item.trim().startsWith('<li>'));
          if (listItems.length > 0) {
            const listHTML = `<ul>${listItems.join('')}</ul>`;
            return listHTML;
          }
        }
        
        // Regular paragraph
        return `<p>${section}</p>`;
      })
      .filter(section => section.length > 0)
      .join('\n');

    // If no paragraphs were created, wrap the whole thing
    if (!html.includes('<p>') && !html.includes('<h')) {
      html = `<p>${html}</p>`;
    }

    // Clean up any remaining markdown syntax
    html = html
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/## (.*?)(?=<|$)/g, '<h2>$1</h2>')
      .replace(/# (.*?)(?=<|$)/g, '<h1>$1</h1>');

    // Add proper spacing between elements
    html = html
      .replace(/<\/p><p>/g, '</p>\n\n<p>')
      .replace(/<\/h[1-6]><p>/g, '</h$1>\n\n<p>')
      .replace(/<\/p><h[1-6]>/g, '</p>\n\n<h$1>')
      .replace(/<\/ul><p>/g, '</ul>\n\n<p>')
      .replace(/<\/p><ul>/g, '</p>\n\n<ul>');

    return html;
  }

  // Predefined prompts for common content types
  getPredefinedPrompts() {
    return {
      'blog-intro': 'Write an engaging introduction paragraph for a blog post about: ',
      'blog-conclusion': 'Write a compelling conclusion paragraph for a blog post about: ',
      'blog-section': 'Write a detailed section for a blog post about: ',
      'seo-description': 'Write an SEO-friendly meta description (150-160 characters) for a blog post about: ',
      'bullet-points': 'Create 5-7 key bullet points about: ',
      'faq': 'Create 3-5 frequently asked questions and answers about: ',
      'custom': 'Write content about: '
    };
  }

  async generateWithTemplate(template, topic, options = {}) {
    const prompts = this.getPredefinedPrompts();
    const basePrompt = prompts[template] || prompts['custom'];
    
    const fullPrompt = `${basePrompt}${topic}. 

IMPORTANT FORMATTING INSTRUCTIONS:
- Use proper HTML structure with headings (## for main headings, ### for subheadings)
- Use **bold** for emphasis and *italic* for important terms
- Use bullet points (*) for lists
- Write in clear, engaging paragraphs
- Do NOT wrap everything in paragraph tags
- Structure content with proper headings and sections
- Make it informative, engaging, and well-structured.`;
    
    return await this.generateContent(fullPrompt, options);
  }

  // Generate multiple content variations
  async generateVariations(prompt, count = 3, options = {}) {
    const variations = [];
    
    for (let i = 0; i < count; i++) {
      const variationPrompt = `${prompt}\n\nPlease provide a different variation (${i + 1}/${count}).`;
      const result = await this.generateContent(variationPrompt, options);
      if (result.success) {
        variations.push(result.content);
      }
    }
    
    return variations;
  }

  // Enhanced blog content generation with better prompts
  async generateBlogContent(title, options = {}) {
    const blogPrompt = `You are an expert content writer and SEO specialist. Create a comprehensive blog post about "${title}".

Your task is to generate a complete blog post with all necessary elements for a professional website.

Please respond with a JSON object containing:

{
  "excerpt": "A compelling 150-200 character excerpt that hooks readers and summarizes the main value proposition",
  "metaTitle": "SEO-optimized meta title (50-60 characters) that includes primary keywords and is click-worthy",
  "metaDescription": "SEO-optimized meta description (150-160 characters) that includes keywords and encourages clicks",
  "keywords": ["primary keyword", "secondary keyword", "long-tail keyword", "related keyword", "LSI keyword"],
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "content": "Complete HTML content with proper structure. Include: 1) Engaging introduction (100-150 words), 2) 3-4 main sections with h2 headings, 3) Subheadings with h3 tags, 4) Practical examples and actionable advice, 5) Proper HTML formatting with p, ul, ol, strong, em, blockquote tags, 6) Compelling conclusion (100-150 words). Total: 800-1200 words."
}

Content Requirements:
- Write in a conversational but professional tone
- Include practical examples and real-world applications
- Make it informative and valuable to readers
- Use proper HTML structure with semantic elements
- Include relevant keywords naturally throughout the content
- Ensure the content is engaging and easy to read
- Add actionable insights and practical tips
- Structure content with clear headings and subheadings
- Include at least 3-4 main sections with detailed explanations
- Use proper HTML formatting for all elements

SEO Requirements:
- Include primary and secondary keywords naturally
- Use long-tail keywords where appropriate
- Ensure meta title and description are optimized
- Include relevant tags for categorization
- Make content comprehensive and valuable

Return ONLY the JSON object, no additional text or explanations.`;

    return await this.generateContent(blogPrompt, {
      format: 'json',
      maxTokens: 6000, // Increased token limit to prevent truncation
      temperature: 0.7,
      ...options
    });
  }
}

// Create singleton instance
const aiService = new AIService();

export default aiService;
