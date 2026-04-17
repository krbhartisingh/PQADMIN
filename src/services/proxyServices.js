import { getConfigField } from '../lib/configService';

/**
 * Proxy Services - Server-side API calls using keys from database
 */

/**
 * Extract text from image using Google Cloud Vision API
 * @param {string} imageBase64 - Base64 encoded image
 * @param {string} environment - Environment (production/test/development)
 * @returns {Promise<object>} - Extracted text result
 */
export async function extractTextFromImageProxy(imageBase64, environment = 'production') {
  try {
    // Validate input
    if (!imageBase64 || typeof imageBase64 !== 'string' || imageBase64.trim().length === 0) {
      throw new Error('Image base64 data is required and must be a non-empty string');
    }

    // Get API key and base URL from config
    const apiKey = await getConfigField('vision', 'api_key');
    const baseUrl = await getConfigField('vision', 'base_url');
    
    if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length === 0) {
      throw new Error('Google Cloud Vision API key is not configured. Please configure it in the admin panel under Vision API settings.');
    }

    if (!baseUrl || typeof baseUrl !== 'string' || baseUrl.trim().length === 0) {
      throw new Error('Google Cloud Vision API base URL is not configured. Please configure it in the admin panel under Vision API settings.');
    }

    // Validate URL format
    try {
      new URL(baseUrl);
    } catch (urlError) {
      throw new Error(`Invalid Google Cloud Vision API base URL format: ${baseUrl}. Please check the configuration in the admin panel.`);
    }

    const url = `${baseUrl}?key=${encodeURIComponent(apiKey)}`;

    const requestBody = {
      requests: [
        {
          image: {
            content: imageBase64
          },
          features: [
            {
              type: 'TEXT_DETECTION'
            }
          ]
        }
      ]
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      let errorMessage = `Vision API request failed with status ${response.status}`;
      try {
        const errorData = await response.json();
        if (errorData.error?.message) {
          errorMessage = `Vision API Error: ${errorData.error.message}`;
        } else if (errorData.message) {
          errorMessage = `Vision API Error: ${errorData.message}`;
        }
      } catch (parseError) {
        errorMessage = `Vision API Error: ${response.statusText || 'Unknown error'}`;
      }
      throw new Error(errorMessage);
    }

    let data;
    try {
      data = await response.json();
    } catch (parseError) {
      throw new Error('Invalid JSON response from Vision API. Please check your API configuration.');
    }

    if (!data || !data.responses || !Array.isArray(data.responses) || data.responses.length === 0) {
      throw new Error('Vision API returned an empty or invalid response. Please verify your API configuration and image format.');
    }

    const visionResponse = data.responses[0];

    if (visionResponse.error) {
      const errorMsg = visionResponse.error.message || 'Unknown error from Vision API';
      throw new Error(`Vision API Error: ${errorMsg}`);
    }

    if (!visionResponse.textAnnotations || !Array.isArray(visionResponse.textAnnotations) || visionResponse.textAnnotations.length === 0) {
      throw new Error('No text detected in the image. Please ensure the image contains readable text and is of good quality.');
    }

    // Get full text (first annotation contains all text)
    const extractedText = visionResponse.textAnnotations[0].description;

    if (!extractedText || typeof extractedText !== 'string' || extractedText.trim().length === 0) {
      throw new Error('Vision API returned empty text. The image may not contain readable text, or the image quality may be too low.');
    }

    const wordCount = extractedText.trim().split(/\s+/).filter(word => word.length > 0).length;

    return {
      success: true,
      extractedText: extractedText.trim(),
      confidence: visionResponse.textAnnotations[0].confidence || null,
      wordCount
    };
  } catch (error) {
    console.error('Vision API proxy error:', error);
    throw error;
  }
}

/**
 * Generate quiz using OpenAI API
 * @param {string} extractedText - Text to generate quiz from
 * @param {object} options - Quiz generation options
 * @param {string} environment - Environment
 * @returns {Promise<object>} - Generated quiz
 */
export async function generateQuizWithOpenAIProxy(extractedText, options = {}, environment = 'production') {
  try {
    // Validate input
    if (!extractedText || typeof extractedText !== 'string' || extractedText.trim().length < 20) {
      throw new Error('Extracted text is required and must be at least 20 characters long to generate meaningful quiz questions');
    }

    // Validate options
    const {
      numQuestions = 5,
      language = 'english',
      difficulty = 'medium',
      aiProvider = 'openai'
    } = options;

    if (![5, 10, 15, 20].includes(numQuestions)) {
      throw new Error(`Invalid number of questions: ${numQuestions}. Must be 5, 10, 15, or 20`);
    }

    if (!['english', 'hindi'].includes(language)) {
      throw new Error(`Invalid language: ${language}. Must be 'english' or 'hindi'`);
    }

    if (!['easy', 'medium', 'hard'].includes(difficulty)) {
      throw new Error(`Invalid difficulty: ${difficulty}. Must be 'easy', 'medium', or 'hard'`);
    }

    // Get API key, base URL, and model from config
    const apiKey = await getConfigField('ai_apis', 'openai.api_key');
    const baseUrl = await getConfigField('ai_apis', 'openai.base_url');
    const model = await getConfigField('ai_apis', 'openai.model');
    
    if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length === 0) {
      throw new Error('OpenAI API key is not configured. Please configure it in the admin panel under AI APIs > OpenAI settings.');
    }

    if (!baseUrl || typeof baseUrl !== 'string' || baseUrl.trim().length === 0) {
      throw new Error('OpenAI API base URL is not configured. Please configure it in the admin panel under AI APIs > OpenAI settings.');
    }

    if (!model || typeof model !== 'string' || model.trim().length === 0) {
      throw new Error('OpenAI model name is not configured. Please configure it in the admin panel under AI APIs > OpenAI settings.');
    }

    // Validate URL format
    try {
      new URL(baseUrl);
    } catch (urlError) {
      throw new Error(`Invalid OpenAI API base URL format: ${baseUrl}. Please check the configuration in the admin panel.`);
    }

    // Create prompt
    const prompt = createQuizPrompt(extractedText, { numQuestions, language, difficulty });

    const requestBody = {
      model: model.trim(),
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 2000,
      temperature: 0.7
    };

    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      let errorMessage = `OpenAI API request failed with status ${response.status}`;
      try {
        const errorData = await response.json();
        if (errorData.error?.message) {
          errorMessage = `OpenAI API Error: ${errorData.error.message}`;
        } else if (errorData.message) {
          errorMessage = `OpenAI API Error: ${errorData.message}`;
        }
      } catch (parseError) {
        errorMessage = `OpenAI API Error: ${response.statusText || 'Unknown error'}`;
      }
      throw new Error(errorMessage);
    }

    let data;
    try {
      data = await response.json();
    } catch (parseError) {
      throw new Error('Invalid JSON response from OpenAI API. Please check your API configuration.');
    }

    if (!data || !data.choices || !Array.isArray(data.choices) || data.choices.length === 0) {
      throw new Error('OpenAI API returned no choices. Please verify your API key, model, and request parameters.');
    }

    if (!data.choices[0] || !data.choices[0].message || !data.choices[0].message.content) {
      throw new Error('OpenAI API returned an invalid response format. The response does not contain valid quiz content.');
    }

    const generatedText = data.choices[0].message.content.trim();
    
    if (!generatedText || generatedText.length === 0) {
      throw new Error('OpenAI API returned empty content. Please try again or check your prompt configuration.');
    }

    let quiz;
    try {
      quiz = parseQuizResponse(generatedText);
    } catch (parseError) {
      console.error('Failed to parse OpenAI response:', parseError);
      throw new Error(`Failed to parse quiz response from OpenAI: ${parseError.message}. The AI may have returned an unexpected format.`);
    }

    // Validate usage data exists
    const usage = data.usage || {};
    if (!usage.prompt_tokens || !usage.completion_tokens || !usage.total_tokens) {
      console.warn('OpenAI API response missing usage data');
    }

    return {
      success: true,
      quiz,
      usage: {
        promptTokens: usage.prompt_tokens || 0,
        completionTokens: usage.completion_tokens || 0,
        totalTokens: usage.total_tokens || 0
      }
    };
  } catch (error) {
    console.error('OpenAI API proxy error:', error);
    throw error;
  }
}

/**
 * Generate quiz using Gemini API
 * @param {string} extractedText - Text to generate quiz from
 * @param {object} options - Quiz generation options
 * @param {string} environment - Environment
 * @returns {Promise<object>} - Generated quiz
 */
export async function generateQuizWithGeminiProxy(extractedText, options = {}, environment = 'production') {
  try {
    // Validate input
    if (!extractedText || typeof extractedText !== 'string' || extractedText.trim().length < 20) {
      throw new Error('Extracted text is required and must be at least 20 characters long to generate meaningful quiz questions');
    }

    // Validate options
    const {
      numQuestions = 5,
      language = 'english',
      difficulty = 'medium'
    } = options;

    if (![5, 10, 15, 20].includes(numQuestions)) {
      throw new Error(`Invalid number of questions: ${numQuestions}. Must be 5, 10, 15, or 20`);
    }

    if (!['english', 'hindi'].includes(language)) {
      throw new Error(`Invalid language: ${language}. Must be 'english' or 'hindi'`);
    }

    if (!['easy', 'medium', 'hard'].includes(difficulty)) {
      throw new Error(`Invalid difficulty: ${difficulty}. Must be 'easy', 'medium', or 'hard'`);
    }

    // Get API key, base URL, and model from config
    const apiKey = await getConfigField('ai_apis', 'gemini.api_key');
    const baseUrl = await getConfigField('ai_apis', 'gemini.base_url');
    const model = await getConfigField('ai_apis', 'gemini.model');
    
    if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length === 0) {
      throw new Error('Gemini API key is not configured. Please configure it in the admin panel under AI APIs > Gemini settings.');
    }

    if (!baseUrl || typeof baseUrl !== 'string' || baseUrl.trim().length === 0) {
      throw new Error('Gemini API base URL is not configured. Please configure it in the admin panel under AI APIs > Gemini settings.');
    }

    if (!model || typeof model !== 'string' || model.trim().length === 0) {
      throw new Error('Gemini model name is not configured. Please configure it in the admin panel under AI APIs > Gemini settings.');
    }

    // Validate URL format
    try {
      new URL(baseUrl);
    } catch (urlError) {
      throw new Error(`Invalid Gemini API base URL format: ${baseUrl}. Please check the configuration in the admin panel.`);
    }

    // Create prompt
    const prompt = createQuizPrompt(extractedText, { numQuestions, language, difficulty });

    const requestBody = {
      contents: [
        {
          parts: [
            {
              text: prompt
            }
          ]
        }
      ],
      generationConfig: {
        maxOutputTokens: 2000,
        temperature: 0.7,
        topP: 0.8,
        topK: 10
      }
    };

    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': apiKey
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      let errorMessage = `Gemini API request failed with status ${response.status}`;
      try {
        const errorData = await response.json();
        if (errorData.error?.message) {
          errorMessage = `Gemini API Error: ${errorData.error.message}`;
        } else if (errorData.message) {
          errorMessage = `Gemini API Error: ${errorData.message}`;
        }
      } catch (parseError) {
        errorMessage = `Gemini API Error: ${response.statusText || 'Unknown error'}`;
      }
      throw new Error(errorMessage);
    }

    let data;
    try {
      data = await response.json();
    } catch (parseError) {
      throw new Error('Invalid JSON response from Gemini API. Please check your API configuration.');
    }

    if (!data || !data.candidates || !Array.isArray(data.candidates) || data.candidates.length === 0) {
      throw new Error('Gemini API returned no candidates. Please verify your API key, model, and request parameters.');
    }

    if (!data.candidates[0] || !data.candidates[0].content || !data.candidates[0].content.parts || !Array.isArray(data.candidates[0].content.parts) || data.candidates[0].content.parts.length === 0) {
      throw new Error('Gemini API returned an invalid response format. The response does not contain valid quiz content.');
    }

    const generatedText = data.candidates[0].content.parts[0].text?.trim();
    
    if (!generatedText || generatedText.length === 0) {
      throw new Error('Gemini API returned empty content. Please try again or check your prompt configuration.');
    }

    let quiz;
    try {
      quiz = parseQuizResponse(generatedText);
    } catch (parseError) {
      console.error('Failed to parse Gemini response:', parseError);
      throw new Error(`Failed to parse quiz response from Gemini: ${parseError.message}. The AI may have returned an unexpected format.`);
    }

    // Validate usage data exists
    const usageMetadata = data.usageMetadata || {};
    if (!usageMetadata.promptTokenCount && !usageMetadata.totalTokenCount) {
      console.warn('Gemini API response missing usage metadata');
    }

    return {
      success: true,
      quiz,
      usage: {
        promptTokens: usageMetadata.promptTokenCount || 0,
        candidatesTokens: usageMetadata.candidatesTokenCount || 0,
        totalTokens: usageMetadata.totalTokenCount || 0
      }
    };
  } catch (error) {
    console.error('Gemini API proxy error:', error);
    throw error;
  }
}

/**
 * Create quiz prompt (shared between OpenAI and Gemini)
 */
function createQuizPrompt(text, options) {
  const { numQuestions = 5, language = 'english', difficulty = 'medium' } = options;
  
  const difficultyInstructions = {
    easy: 'Questions should be straightforward with clear answers',
    medium: 'Questions should require moderate understanding and application',
    hard: 'Questions should be challenging, requiring deep understanding and analysis'
  };

  const languageInstructions = language === 'hindi'
    ? 'All questions, options, and explanations must be in Hindi. Use proper Hindi grammar and vocabulary.'
    : 'All questions, options, and explanations must be in English.';

  const timePerQuestion = 30;
  const totalTime = numQuestions * timePerQuestion;

  return `You are an expert quiz generator. Create ${numQuestions} high-quality multiple-choice questions (MCQ) with exactly 4 options each from the given text.

**Requirements:**
1. **Number of Questions**: Create exactly ${numQuestions} questions
2. **Question Format**: Each question must have exactly 4 options (A, B, C, D)
3. **Language**: ${languageInstructions}
4. **Time Limit**: Total time is ${totalTime} seconds (${timePerQuestion} seconds per question)
5. **Difficulty**: ${difficultyInstructions[difficulty] || difficultyInstructions.medium}
6. Questions should test understanding and application, not just memorization

**CRITICAL QUESTION QUALITY RULES:**
- NEVER start questions with "According to the text/data/passage, what is..."
- NEVER use phrases like "Based on the given information..." or "From the text above..."
- Create questions that test UNDERSTANDING and APPLICATION, not just memorization
- Make questions sound like they came from real exam papers
- Test concepts, principles, relationships, and problem-solving skills
- Use direct, confident question phrasing

**Response Format:**
Subject: <Subject Name>
Topic: <Detected Topic Name>
Quiz:
Q1. <Question text>
A) <Option A>
B) <Option B>
C) <Option C>
D) <Option D>
Answer: <Correct Option Letter>

Q2. <Question text>
A) <Option A>
B) <Option B>
C) <Option C>
D) <Option D>
Answer: <Correct Option Letter>

... (continue for all ${numQuestions} questions)

Now process the following text:

"""
${text}
"""`;
}

/**
 * Parse quiz response (shared parser for OpenAI and Gemini)
 */
function parseQuizResponse(responseText) {
  try {
    const lines = responseText.split('\n').map(line => line.trim()).filter(line => line);
    
    let subject = 'General';
    let topic = 'General';
    const questions = [];
    let currentQuestion = null;
    let currentOptions = [];
    let currentAnswer = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Extract subject
      if (line.toLowerCase().startsWith('subject:')) {
        subject = line.substring(8).trim();
        continue;
      }

      // Extract topic
      if (line.toLowerCase().startsWith('topic:')) {
        topic = line.substring(6).trim();
        continue;
      }

      // Extract question
      const questionMatch = line.match(/^Q\d+\.\s*(.+)$/i);
      if (questionMatch) {
        // Save previous question if exists
        if (currentQuestion && currentOptions.length === 4 && currentAnswer) {
          questions.push({
            question: currentQuestion,
            options: currentOptions,
            correctAnswer: currentAnswer,
            explanation: ''
          });
        }

        currentQuestion = questionMatch[1];
        currentOptions = [];
        currentAnswer = null;
        continue;
      }

      // Extract option
      const optionMatch = line.match(/^([A-D])\)\s*(.+)$/i);
      if (optionMatch) {
        currentOptions.push(optionMatch[2].trim());
        continue;
      }

      // Extract answer
      const answerMatch = line.match(/^Answer:\s*([A-D])/i);
      if (answerMatch) {
        currentAnswer = answerMatch[1].toUpperCase();
      }
    }

    // Save last question
    if (currentQuestion && currentOptions.length === 4 && currentAnswer) {
      questions.push({
        question: currentQuestion,
        options: currentOptions,
        correctAnswer: currentAnswer,
        explanation: ''
      });
    }

    if (questions.length === 0) {
      throw new Error('No valid questions found in AI response. The response format may not match the expected quiz structure. Please check the AI model configuration and try again.');
    }

    // Validate that all questions have complete data
    const invalidQuestions = questions.filter(q => 
      !q.question || 
      typeof q.question !== 'string' ||
      q.question.trim().length === 0 ||
      !q.options || 
      !Array.isArray(q.options) ||
      q.options.length !== 4 || 
      q.options.some(opt => !opt || typeof opt !== 'string' || opt.trim().length === 0) ||
      !q.correctAnswer || 
      typeof q.correctAnswer !== 'string' ||
      !['A', 'B', 'C', 'D'].includes(q.correctAnswer.trim().toUpperCase())
    );

    if (invalidQuestions.length > 0) {
      throw new Error(`Found ${invalidQuestions.length} invalid question(s) in the AI response. Each question must have a valid question text, exactly 4 non-empty options, and a valid correct answer (A, B, C, or D).`);
    }

    return {
      subject: subject.trim() || 'General',
      topic: topic.trim() || 'General',
      questions: questions.map(q => ({
        question: q.question.trim(),
        options: q.options.map(opt => opt.trim()),
        correctAnswer: q.correctAnswer.trim().toUpperCase(),
        explanation: q.explanation ? q.explanation.trim() : ''
      })),
      totalQuestions: questions.length
    };
  } catch (error) {
    console.error('Error parsing quiz response:', error);
    if (error.message.startsWith('Found') || error.message.startsWith('No valid')) {
      // Re-throw validation errors as-is
      throw error;
    }
    throw new Error(`Failed to parse quiz response: ${error.message}`);
  }
}

