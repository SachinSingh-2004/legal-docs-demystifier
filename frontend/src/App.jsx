import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { Sun, Moon, LogOut, User, Folder, UploadCloud, ArrowLeft, HelpCircle, GitCompare } from 'lucide-react';

// Import Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import UploadPage from './pages/UploadPage';
import AnalysisResultPage from './pages/AnalysisResultPage';
import ChatPage from './pages/ChatPage';
import WhatIfPage from './pages/WhatIfPage';
import SettingsPage from './pages/SettingsPage';
import LegalPage from './pages/LegalPage';
import ComparePage from './pages/ComparePage';
import Footer from './components/Footer';
import HelpWidget from './components/HelpWidget';
import BrandLogo from './components/BrandLogo';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[var(--bg)] text-[var(--text-primary)]">
        <div className="spinner mb-4"></div>
        <p className="font-semibold text-sm">Authenticating session...</p>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

// Global Toast Alert Handler
const ToastContainer = () => {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const handleToastEvent = (e) => {
      const { type, message } = e.detail;
      const id = Date.now();
      setToasts(prev => [...prev, { id, type, message }]);
      
      // Auto-remove toast after 4 seconds
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, 4000);
    };

    window.addEventListener('toast-alert', handleToastEvent);
    return () => window.removeEventListener('toast-alert', handleToastEvent);
  }, []);

  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.type}`}>
          <div className="flex items-center gap-2">
            <span className="font-semibold capitalize text-sm">{t.type}:</span>
            <span className="text-sm text-[var(--text-secondary)]">{t.message}</span>
          </div>
        </div>
      ))}
    </div>
  );
};

// Navigation Component
const Nav = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const showBackButton = location.pathname !== '/';

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(user ? '/dashboard' : '/');
    }
  };

  return (
    <nav className="nav no-print">
      <div className="nav-inner">
        <div className="flex items-center gap-2.5 sm:gap-3">
          {showBackButton && (
            <button
              onClick={handleBack}
              className="nav-btn flex items-center gap-1.5"
              aria-label="Go back"
              title="Go back"
            >
              <ArrowLeft size={16} /> <span className="hidden sm:inline">Back</span>
            </button>
          )}
          <Link to="/" className="nav-brand">
            <BrandLogo size={36} className="shrink-0 drop-shadow-sm" />
            <span className="nav-title font-display">Demystifier</span>
          </Link>
        </div>
        
        <div className="nav-actions">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('open-help-modal'))}
            className="nav-btn flex items-center gap-1.5"
            aria-label="Help & Support"
            title="Help & Support"
          >
            <HelpCircle size={17} /> <span className="hidden md:inline">Help</span>
          </button>
          <button onClick={toggleTheme} className="nav-btn btn-icon flex items-center justify-center" aria-label="Toggle theme">
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>

          {user ? (
            <>
              <Link to="/dashboard" className="nav-btn flex items-center gap-2">
                <Folder size={16} /> <span className="hidden sm:inline">Dashboard</span>
              </Link>
              <Link to="/upload" className="nav-btn flex items-center gap-2">
                <UploadCloud size={16} /> <span className="hidden sm:inline">Upload</span>
              </Link>
              <Link to="/compare" className="nav-btn flex items-center gap-2">
                <GitCompare size={16} /> <span className="hidden md:inline">Compare</span>
              </Link>
              <Link to="/settings" className="nav-btn flex items-center gap-2">
                <User size={16} /> <span className="hidden sm:inline">Profile</span>
              </Link>
              <button onClick={logout} className="nav-btn primary flex items-center gap-2">
                <LogOut size={16} /> <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-btn">Login</Link>
              <Link to="/register" className="nav-btn primary">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

const AppContent = () => {
  const location = useLocation();
  const isChatRoute = location.pathname.startsWith('/chat/');

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text-primary)] transition-colors duration-200">
      <Nav />
      <main className="flex-1 w-full">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/privacy" element={<LegalPage type="privacy" />} />
          <Route path="/terms" element={<LegalPage type="terms" />} />
          <Route path="/faq" element={<LegalPage type="faq" />} />

          <Route path="/dashboard" element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          } />
          <Route path="/upload" element={
            <ProtectedRoute>
              <UploadPage />
            </ProtectedRoute>
          } />
          <Route path="/compare" element={
            <ProtectedRoute>
              <ComparePage />
            </ProtectedRoute>
          } />
          <Route path="/analysis/:analysisId" element={
            <ProtectedRoute>
              <AnalysisResultPage />
            </ProtectedRoute>
          } />
          <Route path="/chat/:documentId" element={
            <ProtectedRoute>
              <ChatPage />
            </ProtectedRoute>
          } />
          <Route path="/whatif/:documentId" element={
            <ProtectedRoute>
              <WhatIfPage />
            </ProtectedRoute>
          } />
          <Route path="/settings" element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isChatRoute && <Footer />}
      <HelpWidget />
      <ToastContainer />
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <Router>
          <AppContent />
        </Router>
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;
