import React, { useState, useEffect } from 'react';
import { Cpu, Mail, ArrowRight, ArrowLeft, CheckCircle2, ShieldAlert, RefreshCw, Lock, Check } from 'lucide-react';
import { apiRequest } from '../api/client';
import PasswordInput from '../components/PasswordInput';
import PageTransition from '../components/PageTransition';

export default function ForgotPassword({ onSwitchToLogin }) {
  const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: New Password, 4: Success
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const handleSendResetCode = async (e) => {
    e.preventDefault();
    if (!email) return;

    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const res = await apiRequest('/api/auth/forgot-password', 'POST', { email: email.trim() });
      setMessage(res.message || 'Password reset code has been sent to your email.');
      setStep(2);
    } catch (err) {
      setError(err.message || 'Failed to process request. Please check email address.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const otpCode = otp.join('');
    if (otpCode.length < 6) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }

    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const res = await apiRequest('/api/auth/verify-reset-otp', 'POST', { email: email.trim(), otp: otpCode });
      setMessage(res.message || 'Code verified successfully.');
      setStep(3);
    } catch (err) {
      setError(err.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      await apiRequest('/api/auth/reset-password', 'POST', {
        email: email.trim(),
        otp: otp.join(''),
        newPassword,
      });
      setStep(4);
    } catch (err) {
      setError(err.message || 'Failed to reset password.');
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
        padding: '2rem 1.5rem'
      }}>
        <div className="auth-card-container" style={{
          maxWidth: 960,
          width: '100%',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          border: '1px solid var(--border-violet)',
          boxShadow: '0 20px 60px rgba(139, 92, 246, 0.2)',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          background: 'var(--bg-secondary)'
        }}>
          {/* Left Side: Form matching Reference Page 04/05/06 */}
          <div className="auth-form-panel" style={{ padding: '3rem 2.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.5rem' }}>
              <div style={{
                width: 30,
                height: 30,
                borderRadius: 'var(--radius-sm)',
                background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-cyan))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFF'
              }}>
                <Cpu size={16} />
              </div>
              <span style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 800, color: '#FFF' }}>
                VYQOR
              </span>
            </div>

            {step === 1 && (
              <>
                <div style={{ marginBottom: '1.75rem' }}>
                  <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 700, color: '#FFF', marginBottom: '0.35rem' }}>
                    Reset your email
                  </h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                    Enter your email address and we'll send you a code to reset your password.
                  </p>
                </div>

                {error && (
                  <div style={{ background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.3)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-rose)', marginBottom: '1.5rem', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <ShieldAlert size={16} /> {error}
                  </div>
                )}

                <form onSubmit={handleSendResetCode}>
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

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn btn-primary"
                    style={{ width: '100%', padding: '0.8rem', fontSize: '0.9rem', marginTop: '0.5rem' }}
                  >
                    {loading ? 'SENDING CODE...' : 'Send Reset Code'}
                  </button>
                </form>
              </>
            )}

            {step === 2 && (
              <>
                <div style={{ marginBottom: '1.75rem' }}>
                  <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 700, color: '#FFF', marginBottom: '0.35rem' }}>
                    Verify Reset OTP
                  </h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Enter the 6-digit code sent to <strong style={{ color: 'var(--accent-cyan)' }}>{email}</strong>
                  </p>
                </div>

                {error && (
                  <div style={{ background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.3)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-rose)', marginBottom: '1.5rem', fontSize: '0.825rem' }}>
                    {error}
                  </div>
                )}

                <form onSubmit={handleVerifyOtp}>
                  <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'center', margin: '1.5rem 0' }}>
                    {otp.map((digit, idx) => (
                      <input
                        key={idx}
                        id={`otp-box-${idx}`}
                        type="text"
                        maxLength={1}
                        className="form-input"
                        style={{ width: 44, height: 48, textAlign: 'center', fontSize: '1.2rem', fontFamily: 'var(--font-mono)', fontWeight: 700 }}
                        value={digit}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, '');
                          const newArr = [...otp];
                          newArr[idx] = val;
                          setOtp(newArr);
                          if (val && idx < 5) {
                            const nextEl = document.getElementById(`otp-box-${idx + 1}`);
                            if (nextEl) nextEl.focus();
                          }
                        }}
                      />
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn btn-primary"
                    style={{ width: '100%', padding: '0.8rem', fontSize: '0.9rem' }}
                  >
                    {loading ? 'VERIFYING...' : 'Verify Reset Code'}
                  </button>
                </form>
              </>
            )}

            {step === 3 && (
              <>
                <div style={{ marginBottom: '1.75rem' }}>
                  <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 700, color: '#FFF', marginBottom: '0.35rem' }}>
                    Create new password
                  </h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Enter your new password below.
                  </p>
                </div>

                {error && (
                  <div style={{ background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.3)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-rose)', marginBottom: '1.5rem', fontSize: '0.825rem' }}>
                    {error}
                  </div>
                )}

                <form onSubmit={handleResetPassword}>
                  <div className="form-group">
                    <label className="form-label">New Password</label>
                    <PasswordInput
                      id="reset-new-p"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Confirm Password</label>
                    <PasswordInput
                      id="reset-conf-p"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn btn-primary"
                    style={{ width: '100%', padding: '0.8rem', fontSize: '0.9rem', marginTop: '0.5rem' }}
                  >
                    {loading ? 'RESETTING...' : 'Reset Password'}
                  </button>
                </form>
              </>
            )}

            {step === 4 && (
              <div style={{ textAlign: 'center', padding: '1rem 0' }}>
                <div style={{ width: 54, height: 54, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.4)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-emerald)', marginBottom: '1rem' }}>
                  <CheckCircle2 size={28} />
                </div>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.5rem', fontWeight: 700, color: '#FFF', marginBottom: '0.5rem' }}>
                  Password Updated!
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                  Your password has been successfully updated. You can now sign in with your new password.
                </p>
                <button onClick={onSwitchToLogin} className="btn btn-primary" style={{ width: '100%', padding: '0.8rem' }}>
                  Sign In Now
                </button>
              </div>
            )}

            {step < 4 && (
              <div style={{ textAlign: 'center', marginTop: '2rem' }}>
                <button
                  type="button"
                  onClick={onSwitchToLogin}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.825rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  Remember your password? <span style={{ color: 'var(--accent-cyan)' }}>Sign In</span>
                </button>
              </div>
            )}
          </div>

          {/* Right Side: Glowing Envelope Graphic matching Reference Page 04/05/06 */}
          <div className="auth-branding-panel" style={{
            padding: '3rem 2.5rem',
            background: 'radial-gradient(circle at 50% 50%, rgba(139, 92, 246, 0.2), transparent 70%), #07090F',
            borderLeft: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative'
          }}>
            {step === 4 ? (
              <div className="vyqor-panel highlight-border" style={{ textAlign: 'center', padding: '2rem', maxWidth: 320 }}>
                <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.2)', color: 'var(--accent-emerald)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                  <Check size={24} />
                </div>
                <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: '1.1rem', color: '#FFF', marginBottom: '0.5rem' }}>
                  Password Updated!
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  Your password has been successfully updated. You can now sign in with your new password.
                </div>
              </div>
            ) : (
              <div style={{ textCenter: 'center', position: 'relative' }}>
                <div style={{
                  width: 140,
                  height: 140,
                  borderRadius: 'var(--radius-lg)',
                  background: 'rgba(139, 92, 246, 0.1)',
                  border: '1px solid rgba(139, 92, 246, 0.4)',
                  boxShadow: '0 0 40px rgba(139, 92, 246, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-violet)',
                  margin: '0 auto'
                }}>
                  <Mail size={64} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
