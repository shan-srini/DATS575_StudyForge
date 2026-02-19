import { Router } from 'express';
import { getQuiz, listQuizzes, deleteQuiz } from '../services/firestore.js';

const router = Router();

/**
 * GET /api/quiz
 * List all quizzes.
 */
router.get('/', async (req, res) => {
    try {
        const quizzes = await listQuizzes();
        // Return quizzes without the full questions array for the list view
        const summaries = quizzes.map(({ questions, ...rest }) => ({
            ...rest,
            numQuestions: questions?.length ?? 0,
        }));
        res.json(summaries);
    } catch (err) {
        console.error('List quizzes error:', err);
        res.status(500).json({ error: 'Failed to list quizzes' });
    }
});

/**
 * GET /api/quiz/:id
 * Get a single quiz by ID (includes all questions).
 */
router.get('/:id', async (req, res) => {
    try {
        const quiz = await getQuiz(req.params.id);
        if (!quiz) {
            return res.status(404).json({ error: 'Quiz not found' });
        }
        res.json(quiz);
    } catch (err) {
        console.error('Get quiz error:', err);
        res.status(500).json({ error: 'Failed to get quiz' });
    }
});

/**
 * DELETE /api/quiz/:id
 * Delete a quiz.
 */
router.delete('/:id', async (req, res) => {
    try {
        await deleteQuiz(req.params.id);
        res.json({ success: true });
    } catch (err) {
        console.error('Delete quiz error:', err);
        res.status(500).json({ error: 'Failed to delete quiz' });
    }
});

export default router;
