import { Firestore } from '@google-cloud/firestore';

const COLLECTION = 'quizzes';
const PROJECT_ID = process.env.GCP_PROJECT_ID;
let db;

function getFirestore() {
    if (!db) {
        db = new Firestore({ projectId: PROJECT_ID });
    }
    return db;
}

/**
 * Save a generated quiz to Firestore.
 * Returns the document ID.
 */
export async function saveQuiz({ fileName, gcsUri, questions, numQuestions, difficulty }) {
    const firestore = getFirestore();
    const docRef = await firestore.collection(COLLECTION).add({
        fileName,
        gcsUri,
        questions,
        numQuestions,
        difficulty,
        createdAt: Firestore.Timestamp.now(),
    });
    return docRef.id;
}

/**
 * Get a single quiz by ID.
 */
export async function getQuiz(quizId) {
    const firestore = getFirestore();
    const doc = await firestore.collection(COLLECTION).doc(quizId).get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() };
}

/**
 * List all quizzes, ordered by newest first.
 */
export async function listQuizzes(limit = 20) {
    const firestore = getFirestore();
    const snapshot = await firestore
        .collection(COLLECTION)
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get();
    return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    }));
}

/**
 * Delete a quiz by ID.
 */
export async function deleteQuiz(quizId) {
    const firestore = getFirestore();
    await firestore.collection(COLLECTION).doc(quizId).delete();
}
