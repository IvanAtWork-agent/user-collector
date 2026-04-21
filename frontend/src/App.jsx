import { useState, useCallback } from 'react';
import RegistrationForm from './components/RegistrationForm.jsx';
import UserDashboard from './components/UserDashboard.jsx';

export default function App() {
  // Tracks which tab is currently visible.
  const [activeTab, setActiveTab] = useState('register');

  // Incrementing this forces UserDashboard to remount and re-fetch
  // after a new registration is submitted.
  const [refreshKey, setRefreshKey] = useState(0);

  // useCallback ensures this function reference stays stable across re-renders,
  // so RegistrationForm won't re-render just because App re-renders.
  const handleSuccess = useCallback(() => {
    setRefreshKey(k => k + 1);
  }, []);

  return (
    <div className="app">
      {/* Decorative animated gradient orbs — pure CSS, no JS */}
      <div className="bg-orbs" aria-hidden="true">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </div>

      <div className="app-container">
        <header className="app-header">
          <div className="logo">
            <span className="logo-icon">✦</span>
            <span className="logo-text">Nexus</span>
          </div>
          <p className="tagline">Connect · Collect · Grow</p>

          <nav className="tab-nav">
            <button
              className={`tab-btn${activeTab === 'register' ? ' active' : ''}`}
              onClick={() => setActiveTab('register')}
            >
              <span>📝</span> Register
            </button>
            <button
              className={`tab-btn${activeTab === 'dashboard' ? ' active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              <span>📊</span> Dashboard
            </button>
          </nav>
        </header>

        <main>
          {/* Conditionally render the active tab.
              The `key` prop on UserDashboard tells React to treat it as a
              brand-new component whenever refreshKey changes, triggering a fresh fetch. */}
          {activeTab === 'register'
            ? <RegistrationForm onSuccess={handleSuccess} />
            : <UserDashboard key={refreshKey} />
          }
        </main>

        <footer className="app-footer">
          Built with React + Node.js + JSON
        </footer>
      </div>
    </div>
  );
}
