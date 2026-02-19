import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, Image, Sparkles, Zap, Brain, Loader2, X } from 'lucide-react';
import './HomePage.css';

const TEXT_EXTENSIONS = ['.txt', '.md'];
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic'];
const ALL_ALLOWED = [...TEXT_EXTENSIONS, ...IMAGE_EXTENSIONS];
const ACCEPT_STRING = '.txt,.md,.jpg,.jpeg,.png,.webp,.gif,.heic';

function isImage(file) {
    return file.type.startsWith('image/') ||
        IMAGE_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext));
}

export default function HomePage() {
    const [files, setFiles] = useState([]);
    const [numQuestions, setNumQuestions] = useState(10);
    const [difficulty, setDifficulty] = useState('medium');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [dragActive, setDragActive] = useState(false);
    const fileInputRef = useRef(null);
    const navigate = useNavigate();

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
        else if (e.type === 'dragleave') setDragActive(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files) {
            addFiles(Array.from(e.dataTransfer.files));
        }
    };

    const addFiles = (newFiles) => {
        setError('');
        const validated = [];
        for (const f of newFiles) {
            const ext = f.name.toLowerCase().slice(f.name.lastIndexOf('.'));
            if (!ALL_ALLOWED.includes(ext)) {
                setError(`Unsupported file: ${f.name}. Allowed: txt, md, jpg, png, webp, gif`);
                return;
            }
            if (f.size > 10 * 1024 * 1024) {
                setError(`${f.name} exceeds 10MB limit`);
                return;
            }
            validated.push(f);
        }
        setFiles((prev) => {
            const combined = [...prev, ...validated];
            if (combined.length > 10) {
                setError('Maximum 10 files allowed');
                return prev;
            }
            return combined;
        });
    };

    const removeFile = (index) => {
        setFiles((prev) => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async () => {
        if (files.length === 0) return;
        setLoading(true);
        setError('');

        try {
            const formData = new FormData();
            files.forEach((f) => formData.append('files', f));
            formData.append('numQuestions', numQuestions);
            formData.append('difficulty', difficulty);

            const res = await fetch('/api/upload', { method: 'POST', body: formData });
            const data = await res.json();

            if (!res.ok) throw new Error(data.error || 'Upload failed');

            navigate(`/quiz/${data.quizId}`, { state: { quiz: data } });
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const imageCount = files.filter(isImage).length;
    const textCount = files.length - imageCount;

    return (
        <div className="container home-page">
            {/* Hero */}
            <section className="hero animate-fade-in">
                <div className="hero-badge">
                    <Sparkles size={14} />
                    <span>AI-Powered Study Tools</span>
                </div>
                <h1 className="hero-title">
                    Transform your notes into
                    <span className="hero-gradient"> interactive quizzes</span>
                </h1>
                <p className="hero-subtitle">
                    Upload text notes or photos of handwritten notes, slides, and diagrams — Gemini AI analyzes everything.
                </p>
            </section>

            {/* Upload Card */}
            <section className="upload-section animate-slide-up">
                <div className="upload-card">
                    <div
                        className={`drop-zone ${dragActive ? 'drag-active' : ''} ${files.length > 0 ? 'has-file' : ''}`}
                        onDragEnter={handleDrag}
                        onDragLeave={handleDrag}
                        onDragOver={handleDrag}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept={ACCEPT_STRING}
                            multiple
                            onChange={(e) => {
                                if (e.target.files) addFiles(Array.from(e.target.files));
                                e.target.value = '';
                            }}
                            hidden
                        />
                        {files.length > 0 ? (
                            <div className="files-preview" onClick={(e) => e.stopPropagation()}>
                                <div className="files-grid">
                                    {files.map((f, i) => (
                                        <div key={`${f.name}-${i}`} className="file-chip">
                                            {isImage(f) ? (
                                                <img
                                                    src={URL.createObjectURL(f)}
                                                    alt={f.name}
                                                    className="file-thumb"
                                                />
                                            ) : (
                                                <FileText size={18} className="file-chip-icon" />
                                            )}
                                            <div className="file-chip-info">
                                                <span className="file-chip-name">{f.name}</span>
                                                <span className="file-chip-size">
                                                    {(f.size / 1024).toFixed(0)} KB
                                                </span>
                                            </div>
                                            <button
                                                className="file-chip-remove"
                                                onClick={(e) => { e.stopPropagation(); removeFile(i); }}
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                <button
                                    className="add-more-btn"
                                    onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                                >
                                    + Add more files
                                </button>
                                <div className="files-summary">
                                    {textCount > 0 && <span>{textCount} text file{textCount !== 1 ? 's' : ''}</span>}
                                    {textCount > 0 && imageCount > 0 && <span className="meta-dot">·</span>}
                                    {imageCount > 0 && <span>{imageCount} image{imageCount !== 1 ? 's' : ''}</span>}
                                </div>
                            </div>
                        ) : (
                            <div className="drop-zone-content">
                                <div className="drop-icons">
                                    <FileText size={28} className="drop-icon-text" />
                                    <Upload size={40} className="drop-icon" />
                                    <Image size={28} className="drop-icon-img" />
                                </div>
                                <p className="drop-text">Drop your notes or images here</p>
                                <p className="drop-hint">Text (.txt, .md) and images (.jpg, .png, .webp) up to 10MB each</p>
                            </div>
                        )}
                    </div>

                    {/* Options */}
                    <div className="options-row">
                        <div className="option-group">
                            <label className="option-label">Questions</label>
                            <div className="option-pills">
                                {[5, 10, 15, 20].map((n) => (
                                    <button
                                        key={n}
                                        className={`pill ${numQuestions === n ? 'pill-active' : ''}`}
                                        onClick={() => setNumQuestions(n)}
                                    >
                                        {n}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="option-group">
                            <label className="option-label">Difficulty</label>
                            <div className="option-pills">
                                {['easy', 'medium', 'hard'].map((d) => (
                                    <button
                                        key={d}
                                        className={`pill ${difficulty === d ? 'pill-active' : ''}`}
                                        onClick={() => setDifficulty(d)}
                                    >
                                        {d.charAt(0).toUpperCase() + d.slice(1)}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {error && <div className="error-message">{error}</div>}

                    <button
                        className="generate-btn"
                        disabled={files.length === 0 || loading}
                        onClick={handleSubmit}
                    >
                        {loading ? (
                            <>
                                <Loader2 size={18} className="spin" />
                                {imageCount > 0 ? 'Analyzing images & generating quiz...' : 'Generating quiz...'}
                            </>
                        ) : (
                            <>
                                <Zap size={18} />
                                Generate Quiz
                            </>
                        )}
                    </button>
                </div>
            </section>

            {/* Feature cards */}
            <section className="features animate-slide-up" style={{ animationDelay: '0.2s' }}>
                {[
                    { icon: Upload, title: 'Upload Notes', desc: 'Text files, photos of handwritten notes, slides' },
                    { icon: Brain, title: 'Multimodal AI', desc: 'Gemini reads text and images to find key concepts' },
                    { icon: Sparkles, title: 'Study Smarter', desc: 'Interactive flashcards for active recall' },
                ].map(({ icon: Icon, title, desc }) => (
                    <div className="feature-card" key={title}>
                        <div className="feature-icon"><Icon size={22} /></div>
                        <h3 className="feature-title">{title}</h3>
                        <p className="feature-desc">{desc}</p>
                    </div>
                ))}
            </section>
        </div>
    );
}
