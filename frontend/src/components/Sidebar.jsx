import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Cpu, Database, BarChart2, Sparkles, TrendingUp, Shield, User, LogOut, LayoutDashboard, X } from 'lucide-react';

export default function Sidebar({ currentPage, onNavigate, mobileOpen, setMobileOpen }) {
  const { user, logout } = useAuth();
  const [desktopOpen, setDesktopOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const closeTimerRef = useRef(null);
  const isHoveredRef = useRef(false);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, [mobileOpen]);

  const handleMouseEnter = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    isHoveredRef.current = true;
    setDesktopOpen(true);
  };

  const handleMouseLeave = () => {
    isHoveredRef.current = false;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = setTimeout(() => {
      if (!isHoveredRef.current) {
        setDesktopOpen(false);
      }
    }, 300);
  };

  const handleNavClick = (id) => {
    onNavigate(id);
    if (setMobileOpen) setMobileOpen(false);
  };

  const mainNav = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'datasets', label: 'Datasets', icon: Database },
    { id: 'analysis', label: 'Analyze', icon: BarChart2 },
    { id: 'insights', label: 'Insights', icon: Sparkles },
    { id: 'predictions', label: 'Predict', icon: TrendingUp },
  ];

  const secondaryNav = [
    { id: 'profile', label: 'Profile', icon: User },
  ];

  if (user?.role === 'ADMIN') {
    secondaryNav.unshift({ id: 'admin', label: 'Admin', icon: Shield });
  }

  const allNavItems = [...mainNav, ...secondaryNav];

  return (
    <>
      {/* DESKTOP INVISIBLE EDGE HOVER ACTIVATION ZONE (18px left edge trigger) */}
      <div
        className="desktop-edge-hover-zone"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        aria-hidden="true"
      />

      {/* DESKTOP AUTO-HIDE OVERLAY SIDEBAR */}
      <aside
        className={`desktop-vyqor-rail ${desktopOpen || isFocused ? 'desktop-open' : ''}`}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={() => setIsFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setIsFocused(false);
          }
        }}
        style={{
          width: 240,
          background: '#07090F',
          borderRight: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          height: '100vh',
          position: 'fixed',
          top: 0,
          left: 0,
          zIndex: 100
        }}
      >
        <div>
          {/* Brand Header */}
          <div style={{
            height: 64,
            padding: '0 1.25rem',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem'
          }}>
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
            <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '1.15rem', color: '#FFF', letterSpacing: '0.02em' }}>
              VYQOR
            </span>
          </div>

          {/* Primary Navigation Section */}
          <div style={{ padding: '1rem 0.75rem 0.5rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              {mainNav.map((item) => {
                const isActive = currentPage === item.id;
                const Icon = item.icon;

                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.65rem 0.85rem',
                      borderRadius: 'var(--radius-sm)',
                      background: isActive ? 'rgba(37, 99, 235, 0.15)' : 'transparent',
                      border: '1px solid ' + (isActive ? 'rgba(6, 182, 212, 0.3)' : 'transparent'),
                      color: isActive ? 'var(--accent-cyan)' : 'var(--text-muted)',
                      fontWeight: isActive ? 600 : 500,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      width: '100%',
                      textAlign: 'left'
                    }}
                  >
                    <Icon size={18} color={isActive ? 'var(--accent-cyan)' : 'var(--text-muted)'} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Divider */}
          <div style={{ height: 1, background: 'var(--border-subtle)', margin: '0.5rem 1rem' }} />

          {/* Secondary Navigation Section */}
          <div style={{ padding: '0.5rem 0.75rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              {secondaryNav.map((item) => {
                const isActive = currentPage === item.id;
                const Icon = item.icon;

                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.65rem 0.85rem',
                      borderRadius: 'var(--radius-sm)',
                      background: isActive ? 'rgba(37, 99, 235, 0.15)' : 'transparent',
                      border: '1px solid ' + (isActive ? 'rgba(6, 182, 212, 0.3)' : 'transparent'),
                      color: isActive ? 'var(--accent-cyan)' : 'var(--text-muted)',
                      fontWeight: isActive ? 600 : 500,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      width: '100%',
                      textAlign: 'left'
                    }}
                  >
                    <Icon size={18} color={isActive ? 'var(--accent-cyan)' : 'var(--text-muted)'} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Logout Button */}
        <div style={{ padding: '1rem 0.75rem', borderTop: '1px solid var(--border-subtle)' }}>
          <button
            onClick={logout}
            className="btn btn-secondary"
            style={{ width: '100%', padding: '0.55rem', fontSize: '0.8rem', justifyContent: 'flex-start', color: 'var(--text-muted)' }}
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      {/* MOBILE BOTTOM DOCK (Single Navigation System on Mobile) */}
      <nav className="mobile-vyqor-dock">
        {mainNav.map((item) => {
          const isActive = currentPage === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              style={{
                background: 'none',
                border: 'none',
                color: isActive ? 'var(--accent-cyan)' : 'var(--text-muted)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.2rem',
                fontSize: '0.65rem',
                cursor: 'pointer',
                minHeight: 44,
                justifyContent: 'center'
              }}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}

