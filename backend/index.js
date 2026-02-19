const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { Storage } = require('@google-cloud/storage');
const { VertexAI } = require('@google-cloud/vertexai');
const { Firestore } = require('@google-cloud/firestore');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

dotenv.config();

const app = express();
const port = process.env.PORT || 8080;

// Middleware
app.use(cors());
app.use(express.json());

// Google Cloud Clients
const storage = new Storage();
const firestore = new Firestore();
const vertexAIPojectId = process.env.GCP_PROJECT_ID;
const vertexAI = new VertexAI({ project: vertexAIPojectId, location: 'us-central1' });

// Multer Setup
const upload = multer({ dest: 'uploads/' });

// Routes
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

// 1. Upload File & Generate Quiz
app.post('/api/generate-quiz', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).send('No file uploaded.');
    }

    const filePath = req.file.path;
    const originalName = req.file.originalname;
    const fileContent = fs.readFileSync(filePath, 'utf8');
    
    // Clean up local file
    fs.unlinkSync(filePath);

    // Call Gemini to generate quiz
    const model = vertexAI.getGenerativeModel({ model: 'gemini-pro' });
    const prompt = `
      You are a helpful study assistant. 
      Analyze the following notes and generate a study quiz with 5-10 questions.
      Return the output strictly as a JSON array of objects, where each object has:
      - "question": string
      - "answer": string
      - "type": "flashcard"

      Notes:
      ${fileContent}
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.candidates[0].content.parts[0].text;
    
    // Clean up markdown code blocks if present
    const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const quizData = JSON.parse(cleanText);

    // Store in Firestore
    const docRef = await firestore.collection('quizzes').add({
      fileName: originalName,
      createdAt: new Date(),
      questions: quizData
    });

    res.json({ quizId: docRef.id, quiz: quizData });

  } catch (error) {
    console.error('Error generating quiz:', error);
    res.status(500).json({ error: error.message });
  }
});

// 2. Get Quiz by ID
app.get('/api/quiz/:id', async (req, res) => {
  try {
    const doc = await firestore.collection('quizzes').doc(req.params.id).get();
    if (!doc.exists) {
      return res.status(404).send('Quiz not found');
    }
    res.json(doc.data());
  } catch (error) {
    res.status(500).send(error.message);
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
