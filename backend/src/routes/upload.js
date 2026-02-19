import { Router } from 'express';
import multer from 'multer';
import { uploadFile } from '../services/storage.js';
import { generateQuiz, generateQuizMultimodal, isImageFile } from '../services/gemini.js';
import { saveQuiz } from '../services/firestore.js';

const router = Router();

const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic'];
const TEXT_EXTENSIONS = ['.txt', '.md'];
const ALL_ALLOWED = [...TEXT_EXTENSIONS, ...IMAGE_EXTENSIONS];

const MIME_MAP = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.heic': 'image/heic',
};

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB per file
    fileFilter: (req, file, cb) => {
        const ext = file.originalname.toLowerCase().slice(file.originalname.lastIndexOf('.'));
        if (ALL_ALLOWED.includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error(`Unsupported file type. Allowed: ${ALL_ALLOWED.join(', ')}`));
        }
    },
});

/**
 * POST /api/upload
 * Accepts one or more files (text and/or images), stores them in GCS,
 * generates a quiz with Gemini (multimodal if images are present),
 * saves the quiz to Firestore, and returns the quiz data.
 */
router.post('/', upload.array('files', 10), async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                error: 'No files uploaded. Please upload .txt, .md, or image files.',
            });
        }

        const numQuestions = parseInt(req.body.numQuestions) || 10;
        const difficulty = req.body.difficulty || 'medium';

        // Separate text files and image files
        const textFiles = [];
        const imageFiles = [];
        const gcsUris = [];
        const fileNames = [];

        for (const file of req.files) {
            const ext = file.originalname.toLowerCase().slice(file.originalname.lastIndexOf('.'));
            fileNames.push(file.originalname);

            // Upload each file to GCS
            const contentType = MIME_MAP[ext] || 'text/plain';
            const { gcsUri } = await uploadFile(file.buffer, file.originalname, contentType);
            gcsUris.push(gcsUri);

            if (IMAGE_EXTENSIONS.includes(ext)) {
                imageFiles.push({
                    type: 'image',
                    content: file.buffer,
                    mimeType: contentType,
                    filename: file.originalname,
                });
            } else {
                textFiles.push({
                    type: 'text',
                    content: file.buffer.toString('utf-8'),
                    filename: file.originalname,
                });
            }
        }

        // Generate quiz — use multimodal if any images are present
        let questions;
        const hasImages = imageFiles.length > 0;

        if (hasImages) {
            const allParts = [...textFiles, ...imageFiles];
            questions = await generateQuizMultimodal(allParts, { numQuestions, difficulty });
        } else {
            // Text only — combine all text
            const combinedText = textFiles.map((f) => f.content).join('\n\n---\n\n');
            questions = await generateQuiz(combinedText, { numQuestions, difficulty });
        }

        // Save to Firestore
        const displayName = fileNames.length === 1
            ? fileNames[0]
            : `${fileNames.length} files (${fileNames.join(', ')})`;

        const quizId = await saveQuiz({
            fileName: displayName,
            gcsUri: gcsUris.join(', '),
            questions,
            numQuestions,
            difficulty,
            hasImages,
            fileCount: req.files.length,
        });

        res.json({
            success: true,
            quizId,
            fileName: displayName,
            numQuestions: questions.length,
            questions,
        });
    } catch (err) {
        console.error('Upload/Generate error:', err);
        res.status(500).json({ error: err.message || 'Failed to process files' });
    }
});

export default router;
