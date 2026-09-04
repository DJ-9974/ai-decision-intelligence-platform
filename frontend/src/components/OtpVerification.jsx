import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { Mail, CheckCircle2, AlertCircle, RefreshCw, ArrowRight, KeyRound, Cpu } from 'lucide-react';
import PageTransition from './PageTransition';

export default function OtpVerification({ email, initialMessage, onVerificationSuccess, onSwitchToLogin }) {
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(initialMessage || null);
  const [cooldown, setCooldown] = useState(60);

  useEffect(() => {
    let timer;
    if (cooldown > 0) {
      timer = setInterval(() => setCooldown(prev => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!otp || otp.trim().length !== 6) {
      setError('Please enter the full 6-digit OTP code.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      await apiRequest('/api/auth/verify-email', 'POST', {
        email: email.trim(),
        otp: otp.trim()
      });
      setSuccessMsg('Email verified successfully! Redirecting to login...');
      setTimeout(() => {
        if (onVerificationSuccess) onVerificationSuccess();
        else if (onSwitchToLogin) onSwitchToLogin();
      }, 1500);
    } catch (err) {
      setError(err.message || 'OTP verification failed. Please check the code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;

    setError(null);
    setSuccessMsg(null);
    setResending(true);

    try {
      await apiRequest('/api/auth/resend-verification', 'POST', {
        email: email.trim()
      });
      setSuccessMsg('A new 6-digit OTP has been sent to your email.');
      setCooldown(60);
    } catch (err) {
      setError(err.message || 'Failed to resend verification OTP.');
    } finally {
      setResending(false);
    }
  };

  return (
    <PageTransition>
      <div style={{
        background: 'var(--bg-secondary)',
        border: '1px solid var(--border-violet)',
        boxShadow: '0 20px 60px rgba(139, 92, 246, 0.15)',
        borderRadius: 'var(--radius-md)',
        padding: '2.25rem',
        maxWidth: 460,
        width: '100%'
      }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
        <div style={{
          width: 44,
          height: 44,
          borderRadius: 'var(--radius-sm)',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-accent)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--accent-cyan)',
          marginBottom: '0.85rem'
        }}>
          <Mail size={22} />
        </div>
        <div className="section-tag" style={{ justifyContent: 'center', marginBottom: '0.25rem' }}>[EMAIL VERIFICATION PROTOCOL]</div>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 600 }}>Verify Operational Email</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.825rem', marginTop: '0.35rem', lineHeight: 1.5 }}>
          A 6-digit verification code was dispatched to:<br />
          <strong style={{ color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>{email}</strong>
        </p>
      </div>

      {error && (
        <div style={{ background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.3)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-rose)', marginBottom: '1.25rem', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {successMsg && (
        <div style={{ background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-emerald)', marginBottom: '1.25rem', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}

      <form onSubmit={handleVerify}>
        <div className="form-group" style={{ marginBottom: '1.25rem' }}>
          <label className="form-label" style={{ textAlign: 'center', display: 'block' }}>Enter 6-Digit OTP Code</label>
          <div style={{ position: 'relative', marginTop: '0.4rem' }}>
            <KeyRound size={18} style={{ position: 'absolute', left: 14, top: 12, color: 'var(--text-dim)' }} />
            <input
              type="text"
              maxLength={6}
              required
              className="form-input"
              style={{
                paddingLeft: '2.75rem',
                letterSpacing: '0.35em',
                fontSize: '1.2rem',
                fontWeight: 700,
                textAlign: 'center',
                fontFamily: 'var(--font-mono)'
              }}
              placeholder="000000"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || otp.length !== 6}
          className="btn btn-primary"
          style={{ width: '100%', padding: '0.75rem', fontSize: '0.9rem' }}
        >
          {loading ? 'VERIFYING CODE...' : 'VERIFY EMAIL CODE'} <ArrowRight size={16} />
        </button>
      </form>

      {/* Resend OTP & Countdown */}
      <div style={{ textAlign: 'center', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button
          type="button"
          onClick={onSwitchToLogin}
          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.8rem', fontFamily: 'var(--font-mono)', cursor: 'pointer' }}
        >
          Back to Sign In
        </button>

        <button
          type="button"
          onClick={handleResend}
          disabled={cooldown > 0 || resending}
          style={{
            background: 'none',
            border: 'none',
            color: cooldown > 0 ? 'var(--text-dim)' : 'var(--accent-cyan)',
            fontWeight: 600,
            fontSize: '0.775rem',
            fontFamily: 'var(--font-mono)',
            cursor: cooldown > 0 ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem'
          }}
        >
          <RefreshCw size={12} className={resending ? 'spin' : ''} />
          {resending ? 'Sending...' : cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
        </button>
      </div>
    </div>
  </PageTransition>
);
}
