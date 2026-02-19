import { Link, useLocation } from 'react-router-dom';
import { BookOpen, Upload, Library } from 'lucide-react';
import './Navbar.css';

export default function Navbar() {
    const location = useLocation();

    return (
        <nav className="navbar">
            <div className="container navbar-inner">
                <Link to="/" className="navbar-brand">
                    <div className="navbar-logo">
                        <BookOpen size={22} />
                    </div>
                    <span className="navbar-title">StudyForge<span className="navbar-dot">AI</span></span>
                </Link>

                <div className="navbar-links">
                    <Link
                        to="/"
                        className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
                    >
                        <Upload size={16} />
                        <span>Generate</span>
                    </Link>
                    <Link
                        to="/library"
                        className={`nav-link ${location.pathname === '/library' ? 'active' : ''}`}
                    >
                        <Library size={16} />
                        <span>Library</span>
                    </Link>
                </div>
            </div>
        </nav>
    );
}
