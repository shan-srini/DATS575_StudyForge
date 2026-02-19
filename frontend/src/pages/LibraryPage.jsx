import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Library, FileText, Clock, Trash2, ChevronRight, Inbox } from 'lucide-react';
import './LibraryPage.css';

export default function LibraryPage() {
    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchQuizzes();
    }, []);

    const fetchQuizzes = async () => {
        try {
            const res = await fetch('/api/quiz');
            const data = await res.json();
            setQuizzes(data);
        } catch {
            console.error('Failed to load quizzes');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id, e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!confirm('Delete this quiz?')) return;
        try {
            await fetch(`/api/quiz/${id}`, { method: 'DELETE' });
            setQuizzes((prev) => prev.filter((q) => q.id !== id));
        } catch {
            console.error('Failed to delete');
        }
    };

    const formatDate = (timestamp) => {
        if (!timestamp) return '';
        const date = timestamp._seconds
            ? new Date(timestamp._seconds * 1000)
            : new Date(timestamp);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    if (loading) {
        return (
            <div className="container library-loading">
                <div className="loader"></div>
                <p>Loading your quizzes...</p>
            </div>
        );
    }

    return (
        <div className="container library-page animate-fade-in">
            <div className="library-header">
                <div>
                    <h1 className="library-title">
                        <Library size={24} /> Quiz Library
                    </h1>
                    <p className="library-subtitle">{quizzes.length} quiz{quizzes.length !== 1 ? 'zes' : ''} saved</p>
                </div>
                <Link to="/" className="btn-primary">+ New Quiz</Link>
            </div>

            {quizzes.length === 0 ? (
                <div className="empty-state">
                    <Inbox size={48} className="empty-icon" />
                    <h3>No quizzes yet</h3>
                    <p>Upload your first set of notes to get started!</p>
                    <Link to="/" className="btn-primary" style={{ marginTop: '16px' }}>
                        Generate Your First Quiz
                    </Link>
                </div>
            ) : (
                <div className="quiz-list">
                    {quizzes.map((q) => (
                        <Link key={q.id} to={`/quiz/${q.id}`} className="quiz-item">
                            <div className="quiz-item-icon">
                                <FileText size={20} />
                            </div>
                            <div className="quiz-item-info">
                                <h3 className="quiz-item-name">{q.fileName}</h3>
                                <div className="quiz-item-meta">
                                    <span>{q.numQuestions} questions</span>
                                    <span className="meta-dot">·</span>
                                    <span className="quiz-difficulty">{q.difficulty}</span>
                                    {q.createdAt && (
                                        <>
                                            <span className="meta-dot">·</span>
                                            <span><Clock size={12} /> {formatDate(q.createdAt)}</span>
                                        </>
                                    )}
                                </div>
                            </div>
                            <div className="quiz-item-actions">
                                <button className="delete-btn" onClick={(e) => handleDelete(q.id, e)}>
                                    <Trash2 size={15} />
                                </button>
                                <ChevronRight size={18} className="chevron" />
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
