import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import PageTransition from './components/PageTransition';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';
import DatasetStudio from './pages/DatasetStudio';
import AnalysisView from './pages/AnalysisView';
import InsightsView from './pages/InsightsView';
import PredictionsView from './pages/PredictionsView';
import UserProfilePage from './pages/UserProfilePage';
import AdminConsole from './pages/AdminConsole';

export default function App() {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [authView, setAuthView] = useState('landing'); // 'landing', 'login', 'register', 'forgot-password', 'app'
  const [selectedDatasetId, setSelectedDatasetId] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Dynamic Browser Document Title updating
  useEffect(() => {
    if (authView === 'landing') {
      document.title = 'VYQOR — Intelligence Behind Every Decision';
    } else if (!user) {
      if (authView === 'register') document.title = 'VYQOR — Operator Enrollment';
      else if (authView === 'forgot-password') document.title = 'VYQOR — Reset Password';
      else document.title = 'VYQOR — System Access';
    } else {
      switch (currentPage) {
        case 'dashboard': document.title = 'VYQOR — Dashboard'; break;
        case 'datasets': document.title = 'VYQOR — Dataset Studio'; break;
        case 'analysis': document.title = 'VYQOR — Analysis'; break;
        case 'insights': document.title = 'VYQOR — Insights'; break;
        case 'predictions': document.title = 'VYQOR — Predictions'; break;
        case 'profile': document.title = 'VYQOR — Profile Settings'; break;
        case 'admin': document.title = 'VYQOR — Operations Control'; break;
        default: document.title = 'VYQOR — Intelligence Behind Every Decision'; break;
      }
    }
  }, [authView, currentPage, user]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)', color: '#fff' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--accent-cyan)', fontFamily: 'var(--font-display)', letterSpacing: '0.04em' }}>
            VYQOR
          </div>
          <div style={{ color: 'var(--accent-cyan)', fontSize: '0.825rem', fontFamily: 'var(--font-mono)', marginBottom: '0.5rem' }}>
            Intelligence Behind Every Decision
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Loading decision intelligence engines...</div>
        </div>
      </div>
    );
  }

  // 1. PUBLIC LANDING PAGE (Root Experience)
  if (authView === 'landing') {
    return (
      <LandingPage
        user={user}
        onNavigateToLogin={() => setAuthView('login')}
        onNavigateToRegister={() => setAuthView('register')}
        onNavigateToDashboard={() => {
          if (user) {
            setAuthView('app');
            setCurrentPage('dashboard');
          } else {
            setAuthView('login');
          }
        }}
      />
    );
  }

  // 2. UNAUTHENTICATED AUTH PAGES
  if (!user) {
    if (authView === 'register') {
      return (
        <Register
          onSwitchToLogin={() => setAuthView('login')}
        />
      );
    }
    if (authView === 'forgot-password') {
      return (
        <ForgotPassword
          onSwitchToLogin={() => setAuthView('login')}
        />
      );
    }
    // Default unauthenticated view is Login
    return (
      <Login
        onSwitchToRegister={() => setAuthView('register')}
        onSwitchToForgotPassword={() => setAuthView('forgot-password')}
      />
    );
  }

  // 3. AUTHENTICATED INTERNAL WORKSPACE
  const renderContent = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onNavigate={setCurrentPage} onSelectDataset={setSelectedDatasetId} />;
      case 'datasets':
        return <DatasetStudio onNavigate={setCurrentPage} onSelectDataset={setSelectedDatasetId} />;
      case 'analysis':
        return <AnalysisView selectedDatasetId={selectedDatasetId} onNavigate={setCurrentPage} />;
      case 'insights':
        return <InsightsView />;
      case 'predictions':
        return <PredictionsView />;
      case 'profile':
        return <UserProfilePage />;
      case 'admin':
        return user.role === 'ADMIN' ? <AdminConsole /> : <Dashboard onNavigate={setCurrentPage} onSelectDataset={setSelectedDatasetId} />;
      default:
        return <Dashboard onNavigate={setCurrentPage} onSelectDataset={setSelectedDatasetId} />;
    }
  };

  return (
    <div className="app-container">
      <Sidebar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
      />
      <div className="main-content app-content-wrapper">
        <Navbar
          onNavigate={setCurrentPage}
        />
        <main className="content-body">
          <PageTransition key={currentPage}>
            {renderContent()}
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
