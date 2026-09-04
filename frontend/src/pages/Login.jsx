import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Cpu, Mail, ShieldAlert, ArrowRight } from 'lucide-react';
import PasswordInput from '../components/PasswordInput';
import BackgroundCanvas from '../components/BackgroundCanvas';
import PageTransition from '../components/PageTransition';

export default function Login({ onSwitchToRegister, onSwitchToForgotPassword }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) return;

    setError(null);
    setLoading(true);

    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err.message || 'Invalid operational credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageTransition>
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-primary)',
        padding: '2rem 1.5rem',
        position: 'relative'
      }}>
        <BackgroundCanvas />

        <div className="auth-card-container" style={{
          maxWidth: 960,
          width: '100%',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          border: '1px solid var(--border-violet)',
          boxShadow: '0 20px 60px rgba(139, 92, 246, 0.2)',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          background: 'var(--bg-secondary)',
          position: 'relative',
          zIndex: 10
        }}>
          {/* Left Side: Refined Decision Intelligence System Visualization */}
          <div className="auth-branding-panel" style={{
            padding: '3rem 2.5rem',
            background: 'radial-gradient(circle at 50% 50%, rgba(6, 182, 212, 0.08), transparent 70%), #07090F',
            borderRight: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Top Brand Logo */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div style={{
                width: 32,
                height: 32,
                borderRadius: 'var(--radius-sm)',
                background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-cyan))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFF'
              }}>
                <Cpu size={18} />
              </div>
              <span style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 800, color: '#FFF' }}>
                VYQOR
              </span>
            </div>

            {/* Center Visualization: Decision Intelligence System Pipeline */}
            <div style={{ margin: '2rem 0', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div
                style={{
                  position: 'relative',
                  padding: '1.5rem 1.25rem',
                  background: 'rgba(6, 182, 212, 0.02)',
                  border: '1px solid rgba(6, 182, 212, 0.18)',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: 'inset 0 0 30px rgba(6, 182, 212, 0.03)',
                  overflow: 'hidden'
                }}
              >
                {/* Header Tag */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: 'var(--accent-cyan)',
                      boxShadow: '0 0 8px var(--accent-cyan)'
                    }}
                  />
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.7rem',
                      color: 'var(--accent-cyan)',
                      letterSpacing: '0.12em',
                      fontWeight: 600
                    }}
                  >
                    DECISION INTELLIGENCE SYSTEM
                  </span>
                </div>

                {/* Graphical Vertical Node Pipeline */}
                <div style={{ position: 'relative', paddingLeft: '0.25rem' }}>
                  {/* Thin Technical Vertical Connecting Line */}
                  <div
                    style={{
                      position: 'absolute',
                      left: '1.15rem',
                      top: '0.65rem',
                      bottom: '0.65rem',
                      width: '1px',
                      background: 'linear-gradient(180deg, rgba(37,99,235,0.5), rgba(6,182,212,0.5), rgba(139,92,246,0.5), rgba(16,185,129,0.5), rgba(245,158,11,0.5))'
                    }}
                  />

                  {/* 5 Connected System Nodes */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', position: 'relative', zIndex: 2 }}>
                    {[
                      { step: '01', label: 'DATA', desc: 'CSV Schema & Ingestion', color: 'var(--accent-blue)' },
                      { step: '02', label: 'ANALYSIS', desc: 'Pearson Correlation Matrix', color: 'var(--accent-cyan)' },
                      { step: '03', label: 'INSIGHT', desc: 'Signal & Drag Detection', color: 'var(--accent-violet)' },
                      { step: '04', label: 'PREDICTION', desc: 'OLS Linear Regression', color: 'var(--accent-emerald)' },
                      { step: '05', label: 'DECISION', desc: 'Empirical Recommendation', color: 'var(--accent-amber)' }
                    ].map((node, idx) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                        {/* Data Node Marker */}
                        <div
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: '50%',
                            background: '#07090F',
                            border: `1.5px solid ${node.color}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            boxShadow: `0 0 8px ${node.color}44`,
                            position: 'relative'
                          }}
                        >
                          <span
                            style={{
                              width: 5,
                              height: 5,
                              borderRadius: '50%',
                              background: node.color
                            }}
                          />
                        </div>

                        {/* Node Metadata & Label */}
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.675rem', color: 'var(--text-dim)', letterSpacing: '0.04em' }}>
                              {node.step}
                            </span>
                            <span style={{ fontFamily: 'var(--font-heading)', fontSize: '0.85rem', fontWeight: 700, color: '#FFFFFF', letterSpacing: '0.04em' }}>
                              {node.label}
                            </span>
                          </div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                            {node.desc}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Supporting Brand Statement */}
                <div
                  style={{
                    marginTop: '1.5rem',
                    paddingTop: '0.85rem',
                    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                    fontFamily: 'var(--font-heading)',
                    fontSize: '0.825rem',
                    fontWeight: 600,
                    color: 'var(--text-muted)',
                    textAlign: 'center'
                  }}
                >
                  Intelligence Behind Every Decision
                </div>
              </div>
            </div>

            {/* Bottom Copyright Notice */}
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              © 2026 VYQOR Inc. Enterprise AI Platform.
            </div>
          </div>

          {/* Right Side: Sign In Form (Preserved Unchanged) */}
          <div className="auth-form-panel" style={{ padding: '3rem 2.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ marginBottom: '2rem' }}>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 700, color: '#FFF', marginBottom: '0.35rem' }}>
                Welcome back!
              </h2>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                Sign in to continue to your workspace.
              </p>
            </div>

            {error && (
              <div style={{
                background: 'rgba(244, 63, 94, 0.12)',
                border: '1px solid rgba(244, 63, 94, 0.3)',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--accent-rose)',
                marginBottom: '1.5rem',
                fontSize: '0.825rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <ShieldAlert size={16} /> {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-dim)' }} />
                  <input
                    type="email"
                    required
                    className="form-input"
                    style={{ paddingLeft: '2.4rem' }}
                    placeholder="kollidheeraj22@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <PasswordInput
                  id="login-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', fontSize: '0.825rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    style={{ accentColor: 'var(--accent-cyan)' }}
                  />
                  Remember me
                </label>

                <button
                  type="button"
                  onClick={onSwitchToForgotPassword}
                  style={{ background: 'none', border: 'none', color: 'var(--accent-cyan)', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: '0.825rem' }}
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary"
                style={{ width: '100%', padding: '0.75rem', fontSize: '0.9rem', marginTop: '0.5rem' }}
              >
                {loading ? 'Authenticating...' : 'Sign In'}
              </button>
            </form>

            <div style={{ textAlign: 'center', fontSize: '0.825rem', color: 'var(--text-muted)' }}>
              Don't have an account?{' '}
              <button
                type="button"
                onClick={onSwitchToRegister}
                style={{ background: 'none', border: 'none', color: 'var(--accent-cyan)', fontWeight: 600, cursor: 'pointer' }}
              >
                Create Account
              </button>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
