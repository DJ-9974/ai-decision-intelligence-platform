import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, downloadUserDataExport } from '../api/client';
import { User, Mail, ShieldCheck, CheckCircle2, KeyRound, AlertCircle, Download, Trash2, ShieldAlert, RefreshCw } from 'lucide-react';
import PasswordInput from '../components/PasswordInput';
import PageTransition from '../components/PageTransition';

export default function UserProfilePage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('Account');

  // Change Password state with Email OTP
  const [step, setStep] = useState(1); // 1: Passwords, 2: OTP
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  // Download My Data state
  const [exportingData, setExportingData] = useState(false);
  const [exportError, setExportError] = useState(null);
  const [exportSuccess, setExportSuccess] = useState(false);

  const handleDownloadMyData = async () => {
    if (exportingData) return;
    setExportingData(true);
    setExportError(null);
    setExportSuccess(false);

    try {
      await downloadUserDataExport();
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 5000);
    } catch (err) {
      setExportError(err.message || 'Unable to export your data. Please try again.');
    } finally {
      setExportingData(false);
    }
  };


  const handleRequestOtp = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) return;
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const res = await apiRequest('/api/user/change-password/request-otp', 'POST', {
        currentPassword
      });
      setMessage(res.message || 'Verification OTP dispatched to your registered email.');
      setStep(2);
    } catch (err) {
      setError(err.message || 'Failed to dispatch verification OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndChangePassword = async (e) => {
    e.preventDefault();
    const otpCode = otp.join('');
    if (otpCode.length < 6) {
      setError('Please enter the full 6-digit OTP code.');
      return;
    }

    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const res = await apiRequest('/api/user/change-password/verify-otp', 'POST', {
        currentPassword,
        newPassword,
        otp: otpCode
      });
      setMessage(res.message || 'Password changed successfully!');
      setStep(1);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setOtp(['', '', '', '', '', '']);
    } catch (err) {
      setError(err.message || 'Failed to verify OTP or update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageTransition>
      <div>
        {/* Top Header matching Reference Page 12 */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div className="meta-label">OPERATOR PROFILE</div>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.85rem', fontWeight: 800, color: '#FFF' }}>
            Profile Settings
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            Manage your account and security
          </p>
        </div>

        {/* Sub-tabs matching Reference Page 12 */}
        <div className="vyqor-tabs-bar">
          {['Account', 'Security'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`vyqor-tab-item ${activeTab === tab ? 'active' : ''}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* 2-Column Layout matching Reference Page 12 */}
        <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
          {/* Left Column: Account Info & Password Change */}
          <div className="vyqor-panel shadow-panel">
            <div className="meta-label" style={{ marginBottom: '0.5rem' }}>ACCOUNT DETAILS</div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '1.25rem' }}>
              Account Information
            </h3>

            <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input type="text" readOnly className="form-input" value={user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Dheeraj K'} />
              </div>

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input type="text" readOnly className="form-input" value={user?.email || 'kollidheeraj22@gmail.com'} />
              </div>

              <div className="form-group">
                <label className="form-label">Role</label>
                <input type="text" readOnly className="form-input" value={user?.role || 'ADMIN'} />
              </div>

              <div className="form-group">
                <label className="form-label">Email Verified</label>
                <div style={{ padding: '0.65rem 0.85rem', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: 'var(--radius-sm)', color: 'var(--accent-emerald)', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <CheckCircle2 size={16} /> Verified
                </div>
              </div>
            </div>

            {/* Change Password Section with Email OTP */}
            <div style={{ paddingTop: '1.5rem', borderTop: '1px solid var(--border-subtle)' }}>
              <div className="meta-label" style={{ marginBottom: '0.5rem' }}>CREDENTIAL PROTECTION</div>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', fontWeight: 700, color: '#FFF', marginBottom: '1.25rem' }}>
                Change Password
              </h3>

              {message && (
                <div style={{ background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-emerald)', marginBottom: '1.25rem', fontSize: '0.825rem' }}>
                  <CheckCircle2 size={16} style={{ marginRight: '0.4rem' }} /> {message}
                </div>
              )}

              {error && (
                <div style={{ background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.3)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-rose)', marginBottom: '1.25rem', fontSize: '0.825rem' }}>
                  <ShieldAlert size={16} style={{ marginRight: '0.4rem' }} /> {error}
                </div>
              )}

              {step === 1 ? (
                <form onSubmit={handleRequestOtp}>
                  <div className="form-group">
                    <label className="form-label">Current Password</label>
                    <PasswordInput id="prof-curr" required value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="••••••••" />
                  </div>

                  <div className="form-group">
                    <label className="form-label">New Password</label>
                    <PasswordInput id="prof-new" required value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Minimum 6 characters" />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Confirm New Password</label>
                    <PasswordInput id="prof-conf" required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Confirm new password" />
                  </div>

                  <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', padding: '0.75rem', marginTop: '0.5rem' }}>
                    {loading ? 'DISPATCHING OTP...' : 'Send Verification Code'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyAndChangePassword}>
                  <div className="form-group">
                    <label className="form-label">Enter 6-Digit Email OTP</label>
                    <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'center', margin: '1rem 0' }}>
                      {otp.map((d, i) => (
                        <input
                          key={i}
                          id={`prof-otp-${i}`}
                          type="text"
                          maxLength={1}
                          className="form-input"
                          style={{ width: 44, height: 48, textAlign: 'center', fontSize: '1.2rem', fontFamily: 'var(--font-mono)', fontWeight: 700 }}
                          value={d}
                          onChange={e => {
                            const val = e.target.value.replace(/\D/g, '');
                            const newArr = [...otp];
                            newArr[i] = val;
                            setOtp(newArr);
                            if (val && i < 5) {
                              const nextEl = document.getElementById(`prof-otp-${i + 1}`);
                              if (nextEl) nextEl.focus();
                            }
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', padding: '0.75rem' }}>
                    {loading ? 'VERIFYING...' : 'Verify & Change Password'}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Right Column: Security Status & Account Actions matching Reference Page 12 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Card 1: Security Status */}
            <div className="vyqor-panel shadow-panel">
              <div className="meta-label" style={{ marginBottom: '0.5rem' }}>COMPLIANCE CHECK</div>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', fontWeight: 700, color: '#FFF', marginBottom: '1.25rem' }}>
                Security Status
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--accent-emerald)', fontSize: '0.85rem' }}>
                  <CheckCircle2 size={16} /> Your account is secure
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--accent-emerald)', fontSize: '0.85rem' }}>
                  <CheckCircle2 size={16} /> Email verified
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--accent-emerald)', fontSize: '0.85rem' }}>
                  <CheckCircle2 size={16} /> Two-factor enabled
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--accent-emerald)', fontSize: '0.85rem' }}>
                  <CheckCircle2 size={16} /> Role-based permissions
                </div>
              </div>
            </div>

            {/* Card 2: Account Actions */}
            <div className="vyqor-panel shadow-panel">
              <div className="meta-label" style={{ marginBottom: '0.5rem' }}>OPERATIONAL ACTIONS</div>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', fontWeight: 700, color: '#FFF', marginBottom: '1.25rem' }}>
                Account Actions
              </h3>

              {exportSuccess && (
                <div style={{ background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-emerald)', marginBottom: '0.85rem', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <CheckCircle2 size={16} /> Data export downloaded successfully.
                </div>
              )}

              {exportError && (
                <div style={{ background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.3)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-rose)', marginBottom: '0.85rem', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <ShieldAlert size={16} /> {exportError}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <button
                  onClick={handleDownloadMyData}
                  disabled={exportingData}
                  className="btn btn-secondary btn-full-mobile"
                  style={{ justifyContent: 'flex-start' }}
                >
                  {exportingData ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" style={{ marginRight: '0.4rem' }} />
                      Preparing Your Data...
                    </>
                  ) : (
                    <>
                      <Download size={16} /> Download My Data
                    </>
                  )}
                </button>

                <button className="btn btn-secondary btn-full-mobile" style={{ justifyContent: 'flex-start', color: 'var(--accent-rose)', border: '1px solid rgba(244, 63, 94, 0.3)' }}>
                  <Trash2 size={16} /> Delete Account
                </button>
              </div>
            </div>

          </div>
        </div>
      </div>
    </PageTransition>
  );
}
