import { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCcw, Eye, EyeOff, Lightbulb, ArrowLeft, Trophy, CheckCircle2, XCircle } from 'lucide-react';
import './QuizPage.css';

export default function QuizPage() {
    const { id } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const [quiz, setQuiz] = useState(location.state?.quiz || null);
    const [loading, setLoading] = useState(!quiz);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [showAnswer, setShowAnswer] = useState(false);
    const [showHint, setShowHint] = useState(false);
    const [results, setResults] = useState({}); // { index: 'correct' | 'wrong' }
    const [completed, setCompleted] = useState(false);

    useEffect(() => {
        if (!quiz) {
            fetch(`/api/quiz/${id}`)
                .then((r) => r.json())
                .then((data) => {
                    setQuiz(data);
                    setLoading(false);
                })
                .catch(() => setLoading(false));
        }
    }, [id, quiz]);

    if (loading) {
        return (
            <div className="container quiz-loading">
                <div className="loader"></div>
                <p>Loading quiz...</p>
            </div>
        );
    }

    if (!quiz || !quiz.questions) {
        return (
            <div className="container quiz-error">
                <p>Quiz not found.</p>
                <Link to="/" className="back-link">← Go back</Link>
            </div>
        );
    }

    const questions = quiz.questions;
    const total = questions.length;
    const current = questions[currentIndex];
    const progress = ((currentIndex + 1) / total) * 100;
    const correctCount = Object.values(results).filter((v) => v === 'correct').length;
    const wrongCount = Object.values(results).filter((v) => v === 'wrong').length;

    const goNext = () => {
        if (currentIndex < total - 1) {
            setCurrentIndex((i) => i + 1);
            setShowAnswer(false);
            setShowHint(false);
        } else {
            setCompleted(true);
        }
    };

    const goPrev = () => {
        if (currentIndex > 0) {
            setCurrentIndex((i) => i - 1);
            setShowAnswer(false);
            setShowHint(false);
        }
    };

    const markResult = (result) => {
        setResults((prev) => ({ ...prev, [currentIndex]: result }));
        goNext();
    };

    const restart = () => {
        setCurrentIndex(0);
        setShowAnswer(false);
        setShowHint(false);
        setResults({});
        setCompleted(false);
    };

    if (completed) {
        const score = Math.round((correctCount / total) * 100);
        return (
            <div className="container quiz-page animate-fade-in">
                <div className="results-card">
                    <Trophy size={56} className="trophy-icon" />
                    <h2 className="results-title">Quiz Complete!</h2>
                    <p className="results-file">{quiz.fileName}</p>
                    <div className="results-score">
                        <div className="score-circle">
                            <span className="score-number">{score}%</span>
                        </div>
                    </div>
                    <div className="results-stats">
                        <div className="stat stat-correct">
                            <CheckCircle2 size={18} />
                            <span>{correctCount} Correct</span>
                        </div>
                        <div className="stat stat-wrong">
                            <XCircle size={18} />
                            <span>{wrongCount} Incorrect</span>
                        </div>
                        <div className="stat">
                            <span>{total - correctCount - wrongCount} Skipped</span>
                        </div>
                    </div>
                    <div className="results-actions">
                        <button className="btn-secondary" onClick={restart}>
                            <RotateCcw size={16} /> Try Again
                        </button>
                        <button className="btn-primary" onClick={() => navigate('/')}>
                            New Quiz
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="container quiz-page animate-fade-in">
            {/* Header */}
            <div className="quiz-header">
                <Link to="/library" className="back-link">
                    <ArrowLeft size={16} /> Library
                </Link>
                <span className="quiz-file-name">{quiz.fileName}</span>
                <span className="quiz-counter">{currentIndex + 1} / {total}</span>
            </div>

            {/* Progress */}
            <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${progress}%` }}></div>
            </div>

            {/* Flashcard */}
            <div className="flashcard-wrapper">
                <div className={`flashcard ${showAnswer ? 'flipped' : ''}`} onClick={() => setShowAnswer(!showAnswer)}>
                    <div className="flashcard-front">
                        <span className="card-label">Question</span>
                        <p className="card-text">{current.question}</p>
                        <span className="card-tap-hint">Tap to reveal answer</span>
                    </div>
                    <div className="flashcard-back">
                        <span className="card-label">Answer</span>
                        <p className="card-text">{current.answer}</p>
                    </div>
                </div>
            </div>

            {/* Hint */}
            {current.hint && (
                <div className="hint-section">
                    <button className="hint-toggle" onClick={() => setShowHint(!showHint)}>
                        <Lightbulb size={14} />
                        {showHint ? 'Hide Hint' : 'Show Hint'}
                    </button>
                    {showHint && <p className="hint-text">{current.hint}</p>}
                </div>
            )}

            {/* Controls */}
            <div className="quiz-controls">
                <button className="ctrl-btn" onClick={goPrev} disabled={currentIndex === 0}>
                    <ChevronLeft size={20} />
                </button>

                {showAnswer && (
                    <div className="mark-buttons">
                        <button className="mark-btn mark-wrong" onClick={() => markResult('wrong')}>
                            <XCircle size={16} /> Didn't Know
                        </button>
                        <button className="mark-btn mark-correct" onClick={() => markResult('correct')}>
                            <CheckCircle2 size={16} /> Got It
                        </button>
                    </div>
                )}

                {!showAnswer && (
                    <button className="reveal-btn" onClick={() => setShowAnswer(true)}>
                        <Eye size={16} /> Reveal Answer
                    </button>
                )}

                <button className="ctrl-btn" onClick={goNext} disabled={currentIndex === total - 1 && !showAnswer}>
                    <ChevronRight size={20} />
                </button>
            </div>
        </div>
    );
}
