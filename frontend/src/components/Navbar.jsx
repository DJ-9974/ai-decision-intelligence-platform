import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Shield, User, LogOut, Cpu } from 'lucide-react';

export default function Navbar({ onNavigate }) {
  const { user, logout } = useAuth();

  return (
    <header className="vyqor-navbar">
      {/* Left: VYQOR Brand Logo */}
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <div
          onClick={() => onNavigate('dashboard')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}
        >
          <div style={{
            width: 28,
            height: 28,
            borderRadius: 'var(--radius-sm)',
            background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-cyan))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFF'
          }}>
            <Cpu size={16} />
          </div>
          <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '1.1rem', color: '#FFF', letterSpacing: '0.02em' }}>
            VYQOR
          </span>
        </div>
      </div>

      {/* Right: Operator Session Controls */}
      <div className="navbar-user-controls" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="badge badge-primary" style={{ fontSize: '0.7rem' }}>
          {user?.role === 'ADMIN' && <Shield size={12} style={{ marginRight: 4 }} />}
          {user?.role || 'OPERATOR'}
        </div>

        <button
          onClick={() => onNavigate('profile')}
          className="btn btn-secondary"
          style={{ padding: '0.4rem 0.75rem', fontSize: '0.775rem', minHeight: 38, display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          title="Operator Profile"
        >
          <User size={14} color="var(--accent-cyan)" />
          <span className="desktop-only">{user?.firstName || 'Operator'}</span>
        </button>

        <button
          onClick={logout}
          className="btn btn-secondary"
          style={{ padding: '0.4rem 0.65rem', fontSize: '0.775rem', minHeight: 38, display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          title="Exit Session"
        >
          <LogOut size={14} />
          <span className="desktop-only">Logout</span>
        </button>
      </div>
    </header>
  );
}


