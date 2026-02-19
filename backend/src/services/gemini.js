import { VertexAI } from '@google-cloud/vertexai';

const PROJECT_ID = process.env.GCP_PROJECT_ID;
const LOCATION = process.env.GCP_LOCATION || 'us-central1';
const MODEL_ID = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

let vertexAI;
let generativeModel;

function getModel() {
    if (!generativeModel) {
        if (!PROJECT_ID) throw new Error('GCP_PROJECT_ID environment variable is required');
        vertexAI = new VertexAI({ project: PROJECT_ID, location: LOCATION });
        generativeModel = vertexAI.getGenerativeModel({
            model: MODEL_ID,
            generationConfig: {
                temperature: 0.7,
                topP: 0.9,
                maxOutputTokens: 8192,
            },
        });
    }
    return generativeModel;
}

/**
 * Build the common prompt for quiz generation.
 */
function buildPrompt(numQuestions, difficulty) {
    return `You are an expert educator and quiz creator. Analyze the following study materials (which may include text notes, images of handwritten notes, diagrams, slides, or screenshots) and generate a quiz to help the student master the material.

**Instructions:**
- Create exactly ${numQuestions} question-answer pairs.
- Difficulty level: ${difficulty}.
- Focus on the most important concepts, definitions, and relationships in the material.
- If images are provided, extract text, concepts, diagrams, and any visual information from them.
- Include a mix of factual recall, conceptual understanding, and application questions.
- Provide a short, helpful hint for each question.
- Return **ONLY** valid JSON — no markdown fences, no extra text.

**Output Format (JSON array):**
[
  {
    "question": "Clear, concise question text",
    "answer": "Complete, accurate answer",
    "hint": "A brief clue to help recall the answer"
  }
]`;
}

/**
 * Parse the model response into a quiz JSON array.
 */
function parseQuizResponse(response) {
    const text = response.candidates[0].content.parts[0].text;
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    try {
        const quiz = JSON.parse(cleaned);
        if (!Array.isArray(quiz)) throw new Error('Expected an array');
        return quiz;
    } catch (err) {
        console.error('Failed to parse Gemini response:', text);
        throw new Error('AI returned invalid quiz format. Please try again.');
    }
}

/**
 * MIME type mapping for images.
 */
const IMAGE_MIME_MAP = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.heic': 'image/heic',
};

/**
 * Check if a filename is an image.
 */
export function isImageFile(filename) {
    const ext = filename.toLowerCase().slice(filename.lastIndexOf('.'));
    return ext in IMAGE_MIME_MAP;
}

/**
 * Takes raw note content (text/markdown) and generates a quiz as JSON.
 * Returns an array of { question, answer, hint? } objects.
 */
export async function generateQuiz(noteContent, options = {}) {
    const { numQuestions = 10, difficulty = 'medium' } = options;

    const prompt = buildPrompt(numQuestions, difficulty) + `\n\n**Study Notes:**\n${noteContent}`;

    const model = getModel();
    const result = await model.generateContent(prompt);
    return parseQuizResponse(result.response);
}

/**
 * Multimodal quiz generation — accepts a mix of text and image files.
 * @param {Array<{ type: 'text'|'image', content: string|Buffer, mimeType?: string, filename?: string }>} parts
 * @param {Object} options
 */
export async function generateQuizMultimodal(parts, options = {}) {
    const { numQuestions = 10, difficulty = 'medium' } = options;

    const prompt = buildPrompt(numQuestions, difficulty);

    // Build Gemini content parts: text prompt + inline images + text files
    const contentParts = [{ text: prompt }];

    for (const part of parts) {
        if (part.type === 'image') {
            contentParts.push({
                inlineData: {
                    data: part.content.toString('base64'),
                    mimeType: part.mimeType,
                },
            });
        } else if (part.type === 'text') {
            contentParts.push({
                text: `\n\n**Notes from ${part.filename}:**\n${part.content}`,
            });
        }
    }

    const model = getModel();
    const result = await model.generateContent({ contents: [{ role: 'user', parts: contentParts }] });
    return parseQuizResponse(result.response);
}
